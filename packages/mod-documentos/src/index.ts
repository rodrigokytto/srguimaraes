import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ContextoPlataforma,
  coletaDocumentoSchema,
  definirModulo,
  procedimentoComPermissao,
  procedimentoTenant,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Antivirus, ArmazenamentoDocumentos, ExtratorDocumentos } from "./adaptadores.ts";
import { carregarExemploDocumentos } from "./exemplo.ts";
import {
  type Documento,
  ErroDocumentos,
  ESTADOS_DOCUMENTO,
  podeAbrir,
  type ResumoDocumento,
  resumir,
  ServicoDocumentos,
} from "./servico.ts";
import { DEFINICAO_TIPO, LIMITE_BYTES, MIMES, PROCESSOS, TIPOS_DOCUMENTO } from "./tipos.ts";

export * from "./adaptadores.ts";
export { PESSOA_EXEMPLO } from "./exemplo.ts";
export * from "./servico.ts";
export * from "./tipos.ts";
export * from "./validacao.ts";

export const PERMISSOES_DOCUMENTOS = [
  "documentos.ler",
  "documentos.enviar",
  "documentos.revisar",
  "documentos.administrar",
] as const;
/** Eventos levam só ids e o estado — nunca nome, CPF ou valor de campo. */
export const EVENTOS_DOCUMENTOS = ["documentos.documento.recebido", "documentos.documento.revisado"] as const;

/** Serviço para outros módulos (mesa de crédito): situação dos documentos, sem valores de campos. */
export const NOME_SERVICO_DOCUMENTOS = "documentos.situacao";
export interface ServicoSituacaoDocumentos {
  daPessoa(tenantId: string, pessoaId: string): Promise<ResumoDocumento[]>;
}

export interface ConfigDocumentos {
  repositorio: RepositorioRegistros;
  armazenamento: ArmazenamentoDocumentos;
  /** Sem antivírus, os arquivos ficam "não verificados" e não podem ser aprovados para uso decisivo. */
  antivirus?: Antivirus;
  /** Sem extrator, os campos são digitados na revisão. */
  extrator?: ExtratorDocumentos;
  /** Carrega exemplos identificados no primeiro acesso (só com repositório e armazenamento em memória). */
  exemplo?: boolean;
  agora?: () => Date;
}

const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroDocumentos) {
      const code =
        e.codigo === "negado"
          ? "FORBIDDEN"
          : e.codigo === "nao_encontrado"
            ? "NOT_FOUND"
            : e.codigo === "conflito"
              ? "CONFLICT"
              : "BAD_REQUEST";
      throw new TRPCError({ code, message: e.message });
    }
    throw e;
  }
}

const uuid = z.string().uuid();
const base64 = z
  .string()
  .max(Math.ceil((LIMITE_BYTES * 4) / 3) + 8, "Arquivo acima do limite.")
  .regex(/^[A-Za-z0-9+/]*={0,2}$/, "Conteúdo inválido.");
const entradaEnvio = z
  .object({
    coleta: coletaDocumentoSchema.optional(),
    pessoaId: uuid,
    empresaId: uuid.nullable().optional(),
    tipo: z.enum(TIPOS_DOCUMENTO),
    descricao: z.string().trim().max(200).optional(),
    processo: z
      .object({ tipo: z.enum(PROCESSOS), id: z.string().trim().min(1).max(80) })
      .strict()
      .nullable()
      .optional(),
    nomeArquivo: z.string().trim().min(1).max(160),
    mime: z.enum(MIMES),
    conteudoBase64: base64,
    substitui: uuid.optional(),
  })
  .strict();

/** Visão do documento para a tela de revisão (sem a chave interna do armazenamento). */
function visao(d: Documento) {
  return { ...d, versoes: d.versoes.map(({ chave, ...v }) => ({ ...v, arquivoDisponivel: !!chave })) };
}

export function criarModuloDocumentos(config: ConfigDocumentos) {
  const agora = config.agora ?? (() => new Date());
  const servico = new ServicoDocumentos({ ...config, agora });
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria" && config.armazenamento.tipo === "memoria";
  const carregados = new Map<string, Promise<void>>();
  const preparar = async (tenant: string) => {
    if (!exemplo) return;
    let p = carregados.get(tenant);
    if (!p) {
      p = servico
        .listar(tenant)
        .then((l) => (l.length ? undefined : carregarExemploDocumentos(servico, tenant, agora())));
      carregados.set(tenant, p);
    }
    await p;
  };

  const documentosRouter = router({
    resumo: procedimentoComPermissao("documentos.ler").query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        armazenamento: config.armazenamento.tipo,
        exemplo,
        antivirus: servico.antivirus?.nome ?? null,
        extrator: servico.extrator?.nome ?? null,
        limiteBytes: LIMITE_BYTES,
        tipos: TIPOS_DOCUMENTO.map((t) => ({ tipo: t, ...DEFINICAO_TIPO[t] })),
        processos: PROCESSOS,
        estados: ESTADOS_DOCUMENTO,
        permissoes: {
          enviar: tem(ctx, "documentos.enviar"),
          revisar: tem(ctx, "documentos.revisar"),
          administrar: tem(ctx, "documentos.administrar"),
          financeiro: tem(ctx, "documentos.revisar") || tem(ctx, "credito.analisar"),
        },
      };
    }),
    listar: procedimentoComPermissao("documentos.ler")
      .input(
        z
          .object({
            pessoaId: uuid.optional(),
            estado: z.enum(ESTADOS_DOCUMENTO).optional(),
            processoId: z.string().max(80).optional(),
            revisao: z.boolean().optional(),
          })
          .optional(),
      )
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return servico.listar(ctx.tenantId, input ?? {});
      }),
    enviar: procedimentoComPermissao("documentos.enviar")
      .input(entradaEnvio)
      .mutation(async ({ ctx, input }) => {
        if (input.processo && ["venda", "locacao"].includes(input.processo.tipo) && !input.coleta)
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Confirme a localização para registrar a coleta do documento.",
          });
        const { conteudoBase64, ...dados } = input;
        const r = await regra(() =>
          servico.enviar(ctx.tenantId, autor(ctx), dados, new Uint8Array(Buffer.from(conteudoBase64, "base64"))),
        );
        if (!r.duplicado)
          await ctx.eventos.publicar("documentos.documento.recebido", ctx.tenantId, {
            documentoId: r.documento.id,
            estado: r.documento.estado,
          });
        return { documento: resumir(r.documento), duplicado: r.duplicado };
      }),
    /** Sem `procedimentoComPermissao`: a negação também precisa ficar na trilha de acesso. */
    detalhar: procedimentoTenant.input(z.object({ id: uuid })).query(async ({ ctx, input }) => {
      const r = await regra(() => servico.abrir(ctx.tenantId, autor(ctx), ctx.permissoes, input.id, "detalhar"));
      return visao(r.documento);
    }),
    baixar: procedimentoTenant.input(z.object({ id: uuid })).mutation(async ({ ctx, input }) => {
      const r = await regra(() => servico.abrir(ctx.tenantId, autor(ctx), ctx.permissoes, input.id, "baixar"));
      const v = r.documento.versoes[r.documento.versoes.length - 1];
      return {
        nomeArquivo: v?.nomeArquivo ?? "documento",
        mime: v?.mime ?? "application/pdf",
        conteudoBase64: Buffer.from(r.conteudo ?? new Uint8Array()).toString("base64"),
      };
    }),
    extrair: procedimentoComPermissao("documentos.revisar")
      .input(z.object({ id: uuid }))
      .mutation(async ({ ctx, input }) => {
        const d = await regra(() => servico.extrair(ctx.tenantId, autor(ctx), input.id));
        return visao(d);
      }),
    revisar: procedimentoComPermissao("documentos.revisar")
      .input(
        z
          .object({
            id: uuid,
            versaoRegistro: z.number().int().nonnegative(),
            decisao: z.enum(["aprovado", "rejeitado"]),
            motivo: z.string().trim().max(500).optional(),
            campos: z
              .array(
                z
                  .object({
                    nome: z
                      .string()
                      .trim()
                      .regex(/^[a-z][a-z0-9_]{1,59}$/),
                    valor: z.string().max(500),
                  })
                  .strict(),
              )
              .max(40),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const doc = await regra(() => servico.obter(ctx.tenantId, input.id));
        if (!podeAbrir(ctx.permissoes, doc.tipo).ok)
          throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado a este documento." });
        const d = await regra(() => servico.revisar(ctx.tenantId, autor(ctx), input));
        await ctx.eventos.publicar("documentos.documento.revisado", ctx.tenantId, {
          documentoId: d.id,
          estado: d.estado,
        });
        return visao(d);
      }),
    acessos: procedimentoComPermissao("documentos.administrar")
      .input(z.object({ documentoId: uuid.optional() }).optional())
      .query(({ ctx, input }) => servico.acessos(ctx.tenantId, input?.documentoId)),
    retencao: router({
      vencidos: procedimentoComPermissao("documentos.administrar").query(({ ctx }) => servico.vencidos(ctx.tenantId)),
      descartar: procedimentoComPermissao("documentos.administrar")
        .input(z.object({ id: uuid }))
        .mutation(async ({ ctx, input }) =>
          resumir(await regra(() => servico.descartar(ctx.tenantId, autor(ctx), input.id))),
        ),
      suspender: procedimentoComPermissao("documentos.administrar")
        .input(z.object({ id: uuid, suspensa: z.boolean(), motivo: z.string().trim().min(5).max(300) }))
        .mutation(async ({ ctx, input }) =>
          resumir(
            await regra(() =>
              servico.suspenderDescarte(ctx.tenantId, autor(ctx), input.id, input.suspensa, input.motivo),
            ),
          ),
        ),
    }),
    assinaturas: router({
      solicitar: procedimentoComPermissao("documentos.revisar")
        .input(
          z
            .object({
              id: uuid,
              modalidade: z.enum(["avancada", "qualificada_icp"]),
              paraRegistro: z.boolean().default(false),
              signatarios: z
                .array(z.object({ papel: z.string().trim().min(2).max(40), pessoaId: uuid }).strict())
                .min(1)
                .max(10),
            })
            .strict(),
        )
        .mutation(({ ctx, input }) => regra(() => servico.solicitarAssinatura(ctx.tenantId, autor(ctx), input))),
      cancelar: procedimentoComPermissao("documentos.revisar")
        .input(z.object({ id: uuid, pedidoId: uuid, motivo: z.string().trim().min(5).max(300) }))
        .mutation(({ ctx, input }) =>
          regra(() => servico.cancelarAssinatura(ctx.tenantId, autor(ctx), input.id, input.pedidoId, input.motivo)),
        ),
    }),
  });

  const situacao: ServicoSituacaoDocumentos = {
    async daPessoa(tenantId, pessoaId) {
      await preparar(tenantId);
      return servico.listar(tenantId, { pessoaId });
    },
  };

  return {
    servico,
    situacao,
    router: documentosRouter,
    modulo: definirModulo({
      nome: "documentos",
      versao: "0.1.0",
      descricao:
        "Central de documentos: upload privado, antivírus, extração com fonte e confiança, revisão humana, versões, retenção e pedidos de assinatura",
      dependeDe: ["core"],
      permissoes: [...PERMISSOES_DOCUMENTOS],
      eventosPublicados: [...EVENTOS_DOCUMENTOS],
      router: documentosRouter,
      iniciar({ servicos }) {
        if (!servicos.existe(NOME_SERVICO_DOCUMENTOS)) servicos.registrar(NOME_SERVICO_DOCUMENTOS, situacao);
      },
    }),
  };
}
