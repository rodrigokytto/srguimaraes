/**
 * Funções exclusivas da Imobiliária (segunda leva), gravadas no servidor:
 * - E1 dossiê de due diligence do imóvel: matrícula e certidões (arquivo no armazenamento de documentos, ou só
 *   metadados + SHA-256 quando não há armazenamento), leitura assistida pelo leitor de documentos da plataforma
 *   (sem leitor, preenchimento manual marcado `origem: "manual"`), checklist de certidões com validade, semáforo
 *   e relatório versionado com SHA-256 do conteúdo;
 * - E6 "Casa nova, vida nova" (pós-chave): na entrega das chaves, checklist de mudança para o cliente por link
 *   público (token guardado só como hash), lembretes de manutenção com o limite de contato do grupo e oferta
 *   da Resolve só com consentimento `compartilhamento_grupo`, abrindo a ordem pela mesma função da loja.
 */
import { randomBytes, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { ArmazenamentoDocumentos } from "@plataforma/mod-documentos";
import type { Imovel, Lead, RepositorioImobiliaria, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { armazenamentoGcs } from "./documentos-gcs.ts";
import {
  type Certidao,
  checklistCertidoes,
  conteudoRelatorio,
  type DadosMatricula,
  type DocumentoDossie,
  decidirEnvioLembrete,
  htmlRelatorio,
  INSTRUCAO_LEITURA_CERTIDAO,
  INSTRUCAO_LEITURA_MATRICULA,
  type ItemMudanca,
  interpretarLeituraCertidao,
  interpretarLeituraMatricula,
  jsonCanonico,
  type LembreteManutencao,
  lembretesManutencao,
  montarChecklistMudanca,
  podeOferecerResolve,
  semaforoDossie,
  sha256,
  TIPOS_CERTIDAO,
  TIPOS_ONUS,
  type TipoCertidao,
} from "./imobiliaria-exclusivas-2-regras.ts";

const TIPO = {
  dossie: "imob_dossie",
  relatorio: "imob_dossie_relatorio",
  posChave: "imob_pos_chave",
  tokenPosChave: "imob_pos_chave_token",
  lembreteEnviado: "imob_pos_chave_lembrete",
};
/** Contatos ativos do CRM (mesmo registro que o atendimento WhatsApp usa para o limite do grupo). */
const TIPO_CONTATO_CRM = "crm_contatos_ativos";
const LER = "imobiliaria.lead.ler";
const GRAVAR = "imobiliaria.lead.gravar";
const MIMES = ["application/pdf", "image/jpeg", "image/png"] as const;
const LIMITE_BYTES = 8 * 1024 * 1024;

class ErroHttp extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, m: string, extra?: Record<string, unknown>) {
    super(m);
    this.status = status;
    this.extra = extra;
  }
}

/** Leitor de documentos da plataforma (mesmo contrato do `LeitorImagem` de @plataforma/mod-ia). */
interface LeitorDocumentos {
  readonly descricao: string;
  ler(instrucao: string, dados: Uint8Array, mime: string, opcoes?: { maxTokens?: number }): Promise<string>;
}

export interface DepsExclusivas2 {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  imobiliaria: RepositorioImobiliaria;
  registros: RepositorioRegistros;
  /** Onde os arquivos do dossiê ficam. Sem armazenamento, grava só metadados e SHA-256 (sem o conteúdo). */
  armazenamento?: ArmazenamentoDocumentos;
  /** Leitor de documentos (DOCUMENTOS_LEITOR). Sem ele, a equipe preenche os campos à mão. */
  leitorDocumentos?: LeitorDocumentos | null;
  /**
   * Consentimento `compartilhamento_grupo` do cliente do lead. Sem esta função, a oferta da Resolve não aparece.
   */
  consentimentoGrupo?: (tenantId: string, empresaId: string, lead: Lead) => Promise<boolean>;
  /**
   * Registros do CRM com os contatos ativos do grupo (`crm_contatos_ativos`). Com eles, o limite considera todos
   * os contatos do grupo e o lembrete enviado entra na mesma contagem; sem eles, conta só os lembretes daqui.
   */
  contatosCrm?: RepositorioRegistros;
  /** Envio automático do lembrete por um canal da plataforma. Sem ele, a equipe envia e registra o canal usado. */
  enviarLembrete?: (tenantId: string, empresaId: string, lead: Lead, texto: string) => Promise<{ canal: string }>;
  /** Catálogo e abertura de ordem da Resolve: a mesma função usada pela rota pública da loja. */
  resolve?: {
    catalogo: (
      tenant: string,
      empresa: string,
      soAtivos: boolean,
    ) => Promise<{ codigo: string; nome: string; categoria: string; precoCentavos: number | null; unidade?: string }[]>;
    abrirPedido: (dados: unknown, origem: "imobiliaria", autor: string) => Promise<{ protocolo: string }>;
    site: string;
  };
  urlPublica?: string;
  agora?: () => Date;
}

/** Armazenamento do ambiente (mesmo bucket privado da central de documentos), se configurado. */
export const armazenamentoDossieDoAmbiente = (): ArmazenamentoDocumentos | undefined =>
  process.env.DOCUMENTOS_GCS ? armazenamentoGcs(process.env.DOCUMENTOS_GCS) : undefined;

type Escopo = { tenantId: string; empresaId: string; usuarioId: string; site: string };

interface Dossie {
  codigo: string;
  matricula: DadosMatricula | null;
  certidoes: Partial<Record<TipoCertidao, Certidao>>;
  documentos: (DocumentoDossie & { chaveArquivo: string | null })[];
  relatorios: { versao: number; sha256: string; geradoEm: string; geradoPor: string; cor: string }[];
}

interface PosChave {
  id: string;
  leadId: string;
  imovelCodigo: string;
  imovelTitulo: string;
  bairro: string;
  cidade: string;
  tipoNegocio: "venda" | "locacao";
  entregaEm: string;
  itens: ItemMudanca[];
  lembretes: (LembreteManutencao & { enviadoEm: string | null; canal: string | null })[];
  pedidosResolve: { protocolo: string; em: string }[];
  tokenHash: string;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
}

const soDigitos = (s: string) => s.replace(/\D/g, "");
const mesmoTelefone = (a: string, b: string) => {
  const x = soDigitos(a);
  const y = soDigitos(b);
  return x.length >= 10 && y.length >= 10 && x.slice(-10) === y.slice(-10);
};

export async function registrarExclusivasImobiliaria2(app: FastifyInstance, deps: DepsExclusivas2) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;
  const url = deps.urlPublica ?? "https://casanova.kytto.com.br";

  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, site: s.site };
  };
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message, ...e.extra });
      if (e instanceof z.ZodError)
        return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    (req: FastifyRequest, reply: FastifyReply) =>
      tratar(reply, async () => fn(await escopo(req, permissao), req, reply));
  const param = (req: FastifyRequest, nome: string) => String((req.params as Record<string, string>)[nome] ?? "");

  const imovel = async (e: Escopo, codigo: string): Promise<Imovel> => {
    const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, codigo);
    if (!i || i.empresaId !== e.empresaId) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
    return i;
  };

  // ======================================================================== E1 — dossiê de due diligence
  const chaveDossie = (e: Escopo, codigo: string) => `${e.empresaId}:${codigo}`;
  const lerDossie = async (e: Escopo, codigo: string): Promise<Dossie> =>
    (await repo.transacao(e.tenantId, (tx) => tx.obter<Dossie>(TIPO.dossie, chaveDossie(e, codigo)))) ?? {
      codigo,
      matricula: null,
      certidoes: {},
      documentos: [],
      relatorios: [],
    };
  const salvarDossie = (e: Escopo, d: Dossie) =>
    repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.dossie, chaveDossie(e, d.codigo), e.empresaId, d));
  const visaoDossie = (d: Dossie, i: Imovel) => ({
    imovel: { codigo: i.codigo, titulo: i.titulo, bairro: i.bairro, cidade: i.cidade, status: i.status },
    semaforo: semaforoDossie(d.matricula, d.certidoes, agora()),
    matricula: d.matricula,
    checklist: checklistCertidoes(d.certidoes, agora()),
    documentos: d.documentos.map(({ chaveArquivo: _c, ...doc }) => doc),
    relatorios: [...d.relatorios].sort((a, b) => b.versao - a.versao),
  });
  const configuracao = () => ({
    leitorDocumentos: deps.leitorDocumentos ? deps.leitorDocumentos.descricao : null,
    armazenamento: deps.armazenamento?.tipo ?? "somente_metadados",
  });

  app.get(
    "/api/imobiliaria/dossies",
    rota(LER, async (e) => {
      const [imoveis, dossies] = await Promise.all([
        deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId),
        repo.transacao(e.tenantId, (tx) => tx.listar<Dossie>(TIPO.dossie, e.empresaId)),
      ]);
      const porCodigo = new Map(dossies.map((d) => [d.codigo, d]));
      return {
        ok: true,
        configuracao: configuracao(),
        imoveis: imoveis
          .filter((i) => i.empresaId === e.empresaId)
          .map((i) => {
            const d = porCodigo.get(i.codigo);
            return {
              codigo: i.codigo,
              titulo: i.titulo,
              bairro: i.bairro,
              status: i.status,
              temDossie: !!d,
              documentos: d?.documentos.length ?? 0,
              semaforo: d ? semaforoDossie(d.matricula, d.certidoes, agora()).cor : null,
              ultimoRelatorio: d?.relatorios.at(-1)?.geradoEm ?? null,
            };
          }),
      };
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      return { ok: true, configuracao: configuracao(), dossie: visaoDossie(await lerDossie(e, i.codigo), i) };
    }),
  );

  app.post(
    "/api/imobiliaria/dossies/:codigo/documentos",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          categoria: z.enum(["matricula", "certidao"]),
          tipoCertidao: z.enum(TIPOS_CERTIDAO).optional(),
          nomeArquivo: z
            .string()
            .trim()
            .min(1)
            .max(120)
            .transform((n) => n.replace(/[^\p{L}\p{N} ._-]/gu, "_")),
          mime: z.enum(MIMES),
          arquivoBase64: z
            .string()
            .min(8)
            .max(Math.ceil((LIMITE_BYTES * 4) / 3) + 8),
          lerAutomaticamente: z.boolean().default(true),
        })
        .parse(req.body);
      if (b.categoria === "certidao" && !b.tipoCertidao && !(b.lerAutomaticamente && deps.leitorDocumentos))
        throw new ErroHttp(400, "Informe o tipo da certidão.");
      const i = await imovel(e, param(req, "codigo"));
      const bytes = new Uint8Array(Buffer.from(b.arquivoBase64, "base64"));
      if (bytes.length === 0 || bytes.length > LIMITE_BYTES) throw new ErroHttp(413, "Arquivo vazio ou acima de 8 MB.");
      const id = randomUUID();
      let chaveArquivo: string | null = null;
      if (deps.armazenamento) {
        chaveArquivo = `${e.empresaId}/dossie-${id}`;
        await deps.armazenamento.gravar(chaveArquivo, bytes, b.mime);
      }
      const em = agora().toISOString();
      const doc: Dossie["documentos"][number] = {
        id,
        categoria: b.categoria,
        tipoCertidao: b.tipoCertidao ?? null,
        nomeArquivo: b.nomeArquivo,
        mime: b.mime,
        bytes: bytes.length,
        sha256: sha256(bytes),
        guardado: deps.armazenamento ? deps.armazenamento.tipo : "somente_metadados",
        enviadoPor: e.usuarioId,
        enviadoEm: em,
        chaveArquivo,
      };
      const d = await lerDossie(e, i.codigo);
      // Leitura assistida: só com leitor configurado; falha da leitura não perde o arquivo.
      let leitura: { origem: "leitor" | "manual"; aviso: string | null } = {
        origem: "manual",
        aviso: deps.leitorDocumentos ? null : "Leitor de documentos não configurado: preencha os campos à mão.",
      };
      if (deps.leitorDocumentos && b.lerAutomaticamente) {
        try {
          if (b.categoria === "matricula") {
            const r = interpretarLeituraMatricula(
              await deps.leitorDocumentos.ler(INSTRUCAO_LEITURA_MATRICULA, bytes, b.mime, { maxTokens: 2000 }),
            );
            if (r) {
              d.matricula = {
                ...r,
                proprietarioConfere: d.matricula?.proprietarioConfere ?? null,
                origem: "leitor",
                atualizadoEm: em,
              };
              leitura = { origem: "leitor", aviso: "Campos lidos do documento: revise antes de usar." };
            } else leitura.aviso = "O leitor não devolveu campos reconhecíveis: preencha à mão.";
          } else {
            const r = interpretarLeituraCertidao(
              await deps.leitorDocumentos.ler(INSTRUCAO_LEITURA_CERTIDAO, bytes, b.mime, { maxTokens: 500 }),
            );
            const tipo = b.tipoCertidao ?? r?.tipo ?? null;
            if (r && tipo) {
              doc.tipoCertidao = tipo;
              d.certidoes[tipo] = {
                tipo,
                validaAte: r.validaAte,
                resultado: r.resultado,
                origem: "leitor",
                atualizadoEm: em,
              };
              leitura = { origem: "leitor", aviso: "Validade lida do documento: revise antes de usar." };
            } else leitura.aviso = "O leitor não identificou a certidão: informe tipo e validade à mão.";
          }
        } catch {
          leitura.aviso = "Falha na leitura assistida: preencha os campos à mão.";
        }
      }
      if (b.categoria === "certidao" && !doc.tipoCertidao) throw new ErroHttp(400, "Informe o tipo da certidão.");
      d.documentos.push(doc);
      await salvarDossie(e, d);
      const { chaveArquivo: _c, ...publico } = doc;
      return reply.code(201).send({ ok: true, documento: publico, leitura, dossie: visaoDossie(d, i) });
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo/documentos/:id/arquivo",
    rota(LER, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      const doc = (await lerDossie(e, i.codigo)).documentos.find((x) => x.id === param(req, "id"));
      if (!doc) throw new ErroHttp(404, "Documento não encontrado.");
      if (!doc.chaveArquivo || !deps.armazenamento)
        throw new ErroHttp(404, "Só os metadados e o SHA-256 deste documento foram guardados (sem armazenamento).");
      const conteudo = await deps.armazenamento.ler(doc.chaveArquivo);
      if (!conteudo) throw new ErroHttp(404, "Arquivo não encontrado no armazenamento.");
      return reply
        .header("content-type", doc.mime)
        .header("content-disposition", `attachment; filename="${doc.nomeArquivo.replace(/"/g, "")}"`)
        .header("cache-control", "private, no-store")
        .send(Buffer.from(conteudo));
    }),
  );

  app.put(
    "/api/imobiliaria/dossies/:codigo/matricula",
    rota(GRAVAR, async (e, req) => {
      const b = z
        .object({
          numero: z.string().trim().min(1).max(40).nullable(),
          cartorio: z.string().trim().min(2).max(160).nullable(),
          areaM2: z.number().positive().max(100_000_000).nullable(),
          onus: z
            .array(
              z.object({
                tipo: z.enum(TIPOS_ONUS),
                descricao: z.string().trim().max(300).default(""),
                ativo: z.boolean(),
                quitado: z.boolean().default(false),
              }),
            )
            .max(30),
          proprietarioConfere: z.boolean().nullable(),
        })
        .strict()
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      d.matricula = { ...b, origem: "manual", atualizadoEm: agora().toISOString() };
      await salvarDossie(e, d);
      return { ok: true, dossie: visaoDossie(d, i) };
    }),
  );

  app.put(
    "/api/imobiliaria/dossies/:codigo/certidoes/:tipo",
    rota(GRAVAR, async (e, req) => {
      const tipo = z.enum(TIPOS_CERTIDAO).parse(param(req, "tipo"));
      const b = z
        .object({
          validaAte: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Validade no formato AAAA-MM-DD.")
            .nullable(),
          resultado: z.enum(["negativa", "positiva", "positiva_efeito_negativa"]).nullable(),
        })
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      d.certidoes[tipo] = { tipo, ...b, origem: "manual", atualizadoEm: agora().toISOString() };
      await salvarDossie(e, d);
      return { ok: true, dossie: visaoDossie(d, i) };
    }),
  );

  app.post(
    "/api/imobiliaria/dossies/:codigo/relatorio",
    rota(GRAVAR, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      const d = await lerDossie(e, i.codigo);
      const conteudo = conteudoRelatorio(i, d.matricula, d.certidoes, d.documentos, agora());
      const hash = sha256(jsonCanonico(conteudo));
      const geradoEm = agora().toISOString();
      const versao = (d.relatorios.at(-1)?.versao ?? 0) + 1;
      const html = htmlRelatorio(conteudo, hash, geradoEm, versao);
      d.relatorios.push({ versao, sha256: hash, geradoEm, geradoPor: e.usuarioId, cor: conteudo.semaforo.cor });
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.dossie, chaveDossie(e, i.codigo), e.empresaId, d);
        await tx.salvar(TIPO.relatorio, `${e.empresaId}:${i.codigo}:${versao}`, e.empresaId, {
          versao,
          sha256: hash,
          geradoEm,
          conteudo,
          html,
        });
      });
      return reply.code(201).send({ ok: true, relatorio: { versao, sha256: hash, geradoEm, conteudo, html } });
    }),
  );

  app.get(
    "/api/imobiliaria/dossies/:codigo/relatorios/:versao",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      const versao = Number(param(req, "versao"));
      if (!Number.isInteger(versao) || versao < 1) throw new ErroHttp(400, "Versão inválida.");
      const r = await repo.transacao(e.tenantId, (tx) =>
        tx.obter(TIPO.relatorio, `${e.empresaId}:${i.codigo}:${versao}`),
      );
      if (!r) throw new ErroHttp(404, "Versão do relatório não encontrada.");
      return { ok: true, relatorio: r };
    }),
  );

  // ======================================================================== E6 — pós-chave
  const lead = async (e: Escopo, id: string) => {
    const l = await deps.imobiliaria.obterLead(e.tenantId, id);
    if (!l || l.empresaId !== e.empresaId) throw new ErroHttp(404, "Lead não encontrado.");
    return l;
  };
  const consentido = async (tenant: string, empresa: string, l: Lead | null) =>
    !!l && !!deps.consentimentoGrupo && podeOferecerResolve(await deps.consentimentoGrupo(tenant, empresa, l));
  const semToken = ({ tokenHash: _t, ...p }: PosChave) => p;
  const resolveLigada = async () => {
    if (!deps.resolve) return null;
    const s = await deps.site(deps.resolve.site);
    return s ? { ...deps.resolve, tenantId: s.tenantId, empresaId: s.empresaId } : null;
  };

  app.post(
    "/api/imobiliaria/pos-chave",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          leadId: z.string().uuid(),
          imovelCodigo: z.string().trim().min(2).max(30).optional(),
          tipoNegocio: z.enum(["venda", "locacao"]),
          entregaEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data da entrega no formato AAAA-MM-DD."),
          vistoriaLink: z
            .string()
            .trim()
            .url()
            .max(400)
            .refine((u) => u.startsWith("https://"), "O link da vistoria precisa ser https.")
            .optional(),
        })
        .parse(req.body);
      const l = await lead(e, b.leadId);
      const codigo = b.imovelCodigo ?? l.imovelCodigo;
      if (!codigo) throw new ErroHttp(422, "Informe o imóvel entregue (o lead não está ligado a um imóvel).");
      const i = await imovel(e, codigo);
      const token = randomBytes(24).toString("base64url");
      const em = agora().toISOString();
      const p: PosChave = {
        id: randomUUID(),
        leadId: l.id,
        imovelCodigo: i.codigo,
        imovelTitulo: i.titulo,
        bairro: i.bairro,
        cidade: i.cidade,
        tipoNegocio: b.tipoNegocio,
        entregaEm: b.entregaEm,
        itens: montarChecklistMudanca({
          entregaEm: b.entregaEm,
          tipoNegocio: b.tipoNegocio,
          vistoriaLink: b.vistoriaLink ?? null,
        }),
        lembretes: lembretesManutencao(b.entregaEm).map((x) => ({ ...x, enviadoEm: null, canal: null })),
        pedidosResolve: [],
        tokenHash: sha256(token),
        criadoPor: e.usuarioId,
        criadoEm: em,
        atualizadoEm: em,
      };
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.posChave, `${e.empresaId}:${p.id}`, e.empresaId, p);
        await tx.salvar(TIPO.tokenPosChave, p.tokenHash, e.empresaId, { posChaveId: p.id, empresaId: e.empresaId });
      });
      return reply.code(201).send({
        ok: true,
        posChave: semToken(p),
        ofertaResolve: await consentido(e.tenantId, e.empresaId, l),
        // O link aparece só aqui, uma vez; o servidor guarda apenas o hash.
        link: `${url}/casa-nova/${token}?site=${encodeURIComponent(e.site)}`,
      });
    }),
  );

  app.get(
    "/api/imobiliaria/pos-chave",
    rota(LER, async (e) => {
      const lista = await repo.transacao(e.tenantId, (tx) => tx.listar<PosChave>(TIPO.posChave, e.empresaId));
      return {
        ok: true,
        configuracao: {
          consentimento: !!deps.consentimentoGrupo,
          resolve: !!(await resolveLigada()),
          contatosGrupo: !!deps.contatosCrm,
          envioAutomatico: !!deps.enviarLembrete,
        },
        checklists: lista
          .map((p) => ({
            ...semToken(p),
            feitos: p.itens.filter((x) => x.feito).length,
            total: p.itens.length,
          }))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      };
    }),
  );

  /** Negócios ganhos ou em proposta, ligados a um imóvel: de onde a equipe escolhe a entrega das chaves. */
  app.get(
    "/api/imobiliaria/pos-chave/candidatos",
    rota(LER, async (e) => ({
      ok: true,
      leads: (await deps.imobiliaria.listarLeads(e.tenantId, e.empresaId, { status: ["ganho", "proposta"] }))
        .filter((l) => l.empresaId === e.empresaId && l.imovelCodigo)
        .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
        .slice(0, 200)
        .map((l) => ({ id: l.id, nome: l.nome, imovelCodigo: l.imovelCodigo, status: l.status })),
    })),
  );

  /** Datas dos contatos ativos com o cliente: do CRM do grupo (todas as empresas do tenant) ou só os daqui. */
  const historicoContatos = async (e: Escopo, l: Lead): Promise<Date[]> => {
    if (deps.contatosCrm)
      return (
        await deps.contatosCrm.transacao(e.tenantId, (tx) =>
          tx.listar<{ pessoaId: string; ocorridaEm: string }>(TIPO_CONTATO_CRM),
        )
      )
        .filter((c) => c.pessoaId === l.id || mesmoTelefone(String(c.pessoaId ?? ""), l.telefone ?? ""))
        .map((c) => new Date(c.ocorridaEm));
    return (
      await repo.transacao(e.tenantId, (tx) =>
        tx.listar<{ leadId: string; em: string }>(TIPO.lembreteEnviado, e.empresaId),
      )
    )
      .filter((c) => c.leadId === l.id)
      .map((c) => new Date(c.em));
  };

  app.post(
    "/api/imobiliaria/pos-chave/:id/lembretes/:lembrete/enviar",
    rota(GRAVAR, async (e, req) => {
      const b = z
        .object({ canal: z.enum(["whatsapp", "email", "telefone", "presencial"]).optional() })
        .parse(req.body ?? {});
      const p = await repo.transacao(e.tenantId, (tx) =>
        tx.obter<PosChave>(TIPO.posChave, `${e.empresaId}:${param(req, "id")}`),
      );
      if (!p) throw new ErroHttp(404, "Checklist pós-chave não encontrado.");
      const lem = p.lembretes.find((x) => x.id === param(req, "lembrete"));
      if (!lem) throw new ErroHttp(404, "Lembrete não encontrado.");
      if (lem.enviadoEm) throw new ErroHttp(409, "Este lembrete já foi enviado.");
      const l = await lead(e, p.leadId);
      const momento = agora();
      const decisao = decidirEnvioLembrete(await historicoContatos(e, l), momento);
      if (!decisao.permitido)
        throw new ErroHttp(409, decisao.motivo ?? "Limite de contato do grupo atingido.", {
          liberadoEm: decisao.liberadoEm?.toISOString() ?? null,
        });
      const texto = `${lem.titulo}: ${lem.texto} (${p.imovelTitulo})`;
      let canal: string;
      let origem: "automatico" | "manual";
      if (deps.enviarLembrete) {
        canal = (await deps.enviarLembrete(e.tenantId, e.empresaId, l, texto)).canal;
        origem = "automatico";
      } else {
        if (!b.canal)
          throw new ErroHttp(
            503,
            "Envio automático de lembretes não configurado: envie pelo seu canal e informe qual foi usado.",
            { texto },
          );
        canal = b.canal;
        origem = "manual";
      }
      const em = momento.toISOString();
      lem.enviadoEm = em;
      lem.canal = canal;
      p.atualizadoEm = em;
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.posChave, `${e.empresaId}:${p.id}`, e.empresaId, p);
        await tx.salvar(TIPO.lembreteEnviado, randomUUID(), e.empresaId, {
          leadId: l.id,
          posChaveId: p.id,
          lembreteId: lem.id,
          canal,
          origem,
          autor: e.usuarioId,
          em,
        });
      });
      if (deps.contatosCrm)
        await deps.contatosCrm.transacao(e.tenantId, (tx) =>
          tx.salvar(TIPO_CONTATO_CRM, randomUUID(), e.empresaId, {
            pessoaId: l.telefone ? soDigitos(l.telefone) : l.id,
            ocorridaEm: em,
            canal,
          }),
        );
      return { ok: true, lembrete: lem, origem, texto };
    }),
  );

  // ------------------------------------------------------------ link público do cliente
  const porToken = async (token: string, chaveSite: string) => {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) throw new ErroHttp(404, "Link inválido ou expirado.");
    const h = sha256(token);
    const site = await deps.site(chaveSite);
    if (!site) throw new ErroHttp(404, "Link inválido ou expirado.");
    const ref = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<{ posChaveId: string; empresaId: string }>(TIPO.tokenPosChave, h),
    );
    if (!ref) throw new ErroHttp(404, "Link inválido ou expirado.");
    const p = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<PosChave>(TIPO.posChave, `${ref.empresaId}:${ref.posChaveId}`),
    );
    if (!p || p.tokenHash !== h) throw new ErroHttp(404, "Link inválido ou expirado.");
    return { p, tenant: site.tenantId, empresa: ref.empresaId };
  };
  const tokenDe = (req: FastifyRequest) => ({
    token: param(req, "token"),
    site: String((req.query as { site?: string }).site ?? "casanova"),
  });
  /** Consentimento lido na hora: revogação vale de imediato. */
  const ofertaPublica = async (tenant: string, empresa: string, p: PosChave) => {
    const l = await deps.imobiliaria.obterLead(tenant, p.leadId);
    if (!(await consentido(tenant, empresa, l && l.empresaId === empresa ? l : null))) return null;
    const r = await resolveLigada();
    if (!r) return null;
    const categorias = new Set(p.lembretes.map((x) => x.categoriaResolve.toLowerCase()));
    const catalogo = await r.catalogo(r.tenantId, r.empresaId, true);
    return {
      servicos: catalogo
        .filter((c) => categorias.has(c.categoria.toLowerCase()))
        .slice(0, 12)
        .map((c) => ({ codigo: c.codigo, nome: c.nome, categoria: c.categoria, precoCentavos: c.precoCentavos })),
    };
  };
  const visaoPublica = async (tenant: string, empresa: string, p: PosChave) => ({
    imovel: { titulo: p.imovelTitulo, bairro: p.bairro, cidade: p.cidade },
    tipoNegocio: p.tipoNegocio,
    entregaEm: p.entregaEm,
    itens: p.itens,
    lembretes: p.lembretes.map(({ enviadoEm: _e, canal: _c, ...x }) => x),
    pedidosResolve: p.pedidosResolve,
    ofertaResolve: await ofertaPublica(tenant, empresa, p),
    aviso:
      "Orientações gerais. Documentos, prazos e taxas das concessionárias são os informados nos canais oficiais de cada uma.",
  });

  app.get("/api/publico/pos-chave/:token", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      return { ok: true, checklist: await visaoPublica(tenant, empresa, p) };
    }),
  );

  app.post("/api/publico/pos-chave/:token/itens/:item", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      const b = z.object({ feito: z.boolean() }).parse(req.body);
      const item = p.itens.find((x) => x.id === param(req, "item"));
      if (!item) throw new ErroHttp(404, "Item não encontrado.");
      const em = agora().toISOString();
      item.feito = b.feito;
      item.feitoEm = b.feito ? em : null;
      p.atualizadoEm = em;
      await repo.transacao(tenant, (tx) => tx.salvar(TIPO.posChave, `${empresa}:${p.id}`, empresa, p));
      return { ok: true, checklist: await visaoPublica(tenant, empresa, p) };
    }),
  );

  app.post("/api/publico/pos-chave/:token/resolve", (req, reply) =>
    tratar(reply, async () => {
      const t = tokenDe(req);
      const { p, tenant, empresa } = await porToken(t.token, t.site);
      const oferta = await ofertaPublica(tenant, empresa, p);
      if (!oferta) throw new ErroHttp(403, "Serviços da Resolve indisponíveis para este link.");
      const r = await resolveLigada();
      if (!r) throw new ErroHttp(503, "Resolve não ligada a esta plataforma.");
      const b = z
        .object({
          nome: z.string().trim().min(2).max(120),
          telefone: z.string().trim().min(10).max(20),
          endereco: z.string().trim().min(5).max(200),
          servicos: z
            .array(z.object({ codigo: z.string().min(1).max(40), quantidade: z.number().int().min(1).max(50) }))
            .min(1)
            .max(10),
          observacao: z.string().trim().max(500).default(""),
          consentimento: z.literal(true, { message: "É preciso autorizar o contato da Resolve." }),
        })
        .parse(req.body);
      const desde = agora().getTime() - 86_400_000;
      if (p.pedidosResolve.filter((x) => new Date(x.em).getTime() > desde).length >= 3)
        throw new ErroHttp(429, "Limite de pedidos por dia neste link atingido. Tente amanhã.");
      const nomes = new Map(oferta.servicos.map((s) => [s.codigo, s.nome]));
      for (const s of b.servicos)
        if (!nomes.has(s.codigo)) throw new ErroHttp(400, `Serviço ${s.codigo} não está na oferta.`);
      // Mesma função da rota pública /api/publico/resolve/ordens: regra, protocolo e aviso à equipe ficam lá.
      const ordem = await r.abrirPedido(
        {
          site: r.site,
          nome: b.nome,
          telefone: b.telefone,
          endereco: b.endereco,
          bairro: p.bairro,
          cidade: p.cidade,
          servicos: b.servicos.map((s) => ({
            codigo: s.codigo,
            descricao: nomes.get(s.codigo),
            quantidade: s.quantidade,
          })),
          observacao: [`Pós-chave Casa Nova (${p.imovelCodigo}).`, b.observacao].filter(Boolean).join(" "),
          consentimento: true,
        },
        "imobiliaria",
        "cliente-pos-chave",
      );
      const em = agora().toISOString();
      p.pedidosResolve.push({ protocolo: ordem.protocolo, em });
      p.atualizadoEm = em;
      await repo.transacao(tenant, (tx) => tx.salvar(TIPO.posChave, `${empresa}:${p.id}`, empresa, p));
      return reply.code(201).send({ ok: true, protocolo: ordem.protocolo });
    }),
  );
}
