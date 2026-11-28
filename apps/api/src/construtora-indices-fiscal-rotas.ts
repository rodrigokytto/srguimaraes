/**
 * Construtora: monitor de índices (INCC e IPCA pelo SGS do Banco Central; CUB-MT e SINAPI-MT por carga
 * mensal da equipe) e reajuste calculado só com os índices gravados. Suprimentos em MT: DIFAL com alíquota
 * interna gravada (vigência e norma), frete só da cotação e CND estadual do fornecedor enviada pela equipe
 * (a SEFAZ-MT não oferece consulta pública por API sem captcha).
 * Rotas da equipe: 401 sem sessão, 403 sem permissão; tudo por tenant e empresa da construtora.
 */
import {
  type EntradaAliquota,
  type EntradaCargaIndice,
  type EntradaCertidao,
  ErroArquivoCertidao,
  type ServicoIndicesConstrucao,
  type ServicoSuprimentosFiscaisMt,
} from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

const LER = "construtora.ler";
const GRAVAR = "construtora.orcar";

class ErroHttp extends Error {
  status: number;
  constructor(status: number, m: string) {
    super(m);
    this.status = status;
  }
}

export interface DepsConstrutoraIndicesFiscal {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  /** Empresa construtora do tenant da sessão. */
  empresa: (tenant: string) => Promise<{ id: string }>;
  indices: ServicoIndicesConstrucao;
  fiscal: ServicoSuprimentosFiscaisMt;
}

type Escopo = { tenantId: string; empresaId: string; usuarioId: string };

const INDICES = ["INCC", "IPCA", "CUB-MT", "SINAPI-MT"] as const;
const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês no formato AAAA-MM.");

export async function registrarConstrutoraIndicesFiscal(app: FastifyInstance, deps: DepsConstrutoraIndicesFiscal) {
  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const e = await deps.empresa(s.tenantId);
    return { tenantId: s.tenantId, empresaId: e.id, usuarioId: s.usuarioId };
  };
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(await escopo(req, permissao), req, reply);
      } catch (e) {
        if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        if (e instanceof ErroArquivoCertidao) return reply.code(400).send({ ok: false, erro: e.message });
        throw e;
      }
    };

  // ------------------------------------------------------------------ índices
  app.get(
    "/api/construtora/indices",
    rota(LER, async (e) => ({ ok: true, ...(await deps.indices.monitor(e.tenantId, e.empresaId)) })),
  );
  app.get(
    "/api/construtora/indices/leituras",
    rota(LER, async (e, req) => {
      const { indice } = z.object({ indice: z.enum(INDICES).optional() }).parse(req.query ?? {});
      return { ok: true, leituras: await deps.indices.leituras(e.tenantId, e.empresaId, indice) };
    }),
  );
  app.post(
    "/api/construtora/indices/atualizar-bcb",
    rota(GRAVAR, async (e) => ({ ok: true, resultado: await deps.indices.atualizarBcb(e.tenantId, e.empresaId) })),
  );
  app.post(
    "/api/construtora/indices/carga",
    rota(GRAVAR, async (e, req) => {
      // Quem registrou é sempre o usuário da sessão, nunca o que vier no corpo (o serviço valida o resto).
      const corpo = (req.body ?? {}) as EntradaCargaIndice;
      const leitura = await deps.indices.registrarCarga(e.tenantId, e.empresaId, {
        ...corpo,
        registradoPor: e.usuarioId,
      });
      return { ok: true, leitura };
    }),
  );
  app.post(
    "/api/construtora/indices/reajuste",
    rota(LER, async (e, req) => {
      const p = z
        .object({
          indice: z.enum(INDICES),
          mesBase: mes,
          mesReajuste: mes,
          valorCentavos: z.number().int().positive(),
          detalhe: z.string().trim().max(40).optional(),
        })
        .parse(req.body ?? {});
      return { ok: true, ...(await deps.indices.reajuste(e.tenantId, e.empresaId, p)) };
    }),
  );

  // ------------------------------------------------------- DIFAL, frete e CND
  app.get(
    "/api/construtora/fiscal/aliquotas-icms",
    rota(LER, async (e) => ({ ok: true, aliquotas: await deps.fiscal.aliquotas(e.tenantId, e.empresaId) })),
  );
  app.post(
    "/api/construtora/fiscal/aliquotas-icms",
    rota(GRAVAR, async (e, req) => {
      const corpo = (req.body ?? {}) as EntradaAliquota;
      const aliquota = await deps.fiscal.registrarAliquota(e.tenantId, e.empresaId, {
        ...corpo,
        registradoPor: e.usuarioId,
      });
      return { ok: true, aliquota };
    }),
  );
  app.post(
    "/api/construtora/suprimentos/difal-frete",
    rota(LER, async (e, req) => {
      const p = z
        .object({
          fornecedorCnpj: z.string().trim().max(20).optional(),
          ufOrigem: z.string().trim().length(2, "Informe a UF de origem."),
          valorMercadoriaCentavos: z.number().int().positive("Informe o valor da mercadoria."),
          importado: z.boolean().optional(),
          valorFreteCentavos: z.number().int().min(0).optional(),
        })
        .parse(req.body ?? {});
      const calculo = await deps.fiscal.difalFrete(e.tenantId, e.empresaId, p);
      const cndEstadual = p.fornecedorCnpj
        ? await deps.fiscal.situacaoFornecedor(e.tenantId, e.empresaId, p.fornecedorCnpj)
        : null;
      return { ok: true, ...calculo, cndEstadual };
    }),
  );
  app.get(
    "/api/construtora/certidoes",
    rota(LER, async (e) => ({ ok: true, certidoes: await deps.fiscal.certidoes(e.tenantId, e.empresaId) })),
  );
  app.get(
    "/api/construtora/fornecedores/:cnpj/certidoes",
    rota(LER, async (e, req) => {
      const cnpj = String((req.params as { cnpj: string }).cnpj);
      const [situacao, certidoes] = await Promise.all([
        deps.fiscal.situacaoFornecedor(e.tenantId, e.empresaId, cnpj),
        deps.fiscal.certidoes(e.tenantId, e.empresaId, cnpj),
      ]);
      return { ok: true, ...situacao, certidoes };
    }),
  );
  app.post(
    "/api/construtora/fornecedores/:cnpj/certidoes",
    { bodyLimit: 5 * 1024 * 1024 },
    rota(GRAVAR, async (e, req) => {
      const corpo = (req.body ?? {}) as Omit<EntradaCertidao, "fornecedorCnpj" | "registradaPor">;
      const certidao = await deps.fiscal.registrarCertidao(e.tenantId, e.empresaId, {
        ...corpo,
        fornecedorCnpj: String((req.params as { cnpj: string }).cnpj),
        registradaPor: e.usuarioId,
      });
      return { ok: true, certidao };
    }),
  );
  app.get(
    "/api/construtora/certidoes/:id/arquivo",
    rota(LER, async (e, req, reply) => {
      const id = String((req.params as { id: string }).id);
      const arquivo = await deps.fiscal.arquivoCertidao(e.tenantId, e.empresaId, id);
      if (!arquivo) throw new ErroHttp(404, "Certidão não encontrada.");
      return reply
        .header("content-type", arquivo.mime)
        .header(
          "content-disposition",
          `inline; filename="certidao-${id}.${arquivo.mime === "application/pdf" ? "pdf" : "img"}"`,
        )
        .header("cache-control", "private, no-store")
        .send(Buffer.from(arquivo.conteudoBase64, "base64"));
    }),
  );
}
