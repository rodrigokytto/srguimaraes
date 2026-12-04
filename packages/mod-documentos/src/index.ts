import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ContextoPlataforma,
  coletaDocumentoSchema,
  definirModulo,
  NOME_SERVICO_ASSINATURA_CAPTACAO,
  NOME_SERVICO_ASSINATURA_CONTRATOS,
  NOME_SERVICO_DOSSIE_CAPTACAO,
  procedimentoComPermissao,
  procedimentoTenant,
  router,
  type ServicoAssinaturaCaptacao,
  type ServicoAssinaturaContratos,
  type ServicoDossieCaptacao,
  type SituacaoSeloIcp,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Antivirus, ArmazenamentoDocumentos, ExtratorDocumentos } from "./adaptadores.ts";
import { ErroAssinatura } from "./assinatura.ts";
import { type DependenciasAssinatura, ServicoAssinaturas } from "./assinatura-servico.ts";
import { type CofreSegredos, LIMITE_PFX_BYTES, ServicoCertificados } from "./certificado-servico.ts";
import {
  CHECKLIST,
  ESTADOS_CIVIS,
  ESTADOS_DOSSIE,
  FORMAS_PAGAMENTO,
  GARANTIAS,
  JORNADAS,
  PAPEIS,
  REGIMES_BENS,
  ROTULO_JORNADA,
  ROTULO_PAPEL,
  sugerirClassificacao,
} from "./dossie.ts";
import { ServicoDossies } from "./dossie-servico.ts";
import { carregarExemploDocumentos, carregarExemploDossie } from "./exemplo.ts";
import { ErroCertificado } from "./selo-icp.ts";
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

export { PDFDocument, type PDFFont, rgb, StandardFonts } from "pdf-lib";
export * from "./adaptadores.ts";
export * from "./assinatura.ts";
export * from "./assinatura-pdf.ts";
export * from "./assinatura-servico.ts";
export * from "./autenticidade.ts";
export * from "./certificado-servico.ts";
export * from "./dossie.ts";
export * from "./dossie-servico.ts";
export { PESSOA_EXEMPLO } from "./exemplo.ts";
export * from "./extrator-visao.ts";
export * from "./preenchimento.ts";
export * from "./selo-icp.ts";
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
export const EVENTOS_DOCUMENTOS = [
  "documentos.documento.recebido",
  "documentos.documento.revisado",
  "documentos.dossie.decidido",
  "documentos.certificado.atualizado",
] as const;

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
  /** Nome e CRECI da imobiliária na minuta da autorização. */
  imobiliaria?: { nome: string; creci: string };
  /**
   * Cofre para o certificado ICP-Brasil enviado pela tela (AES-256-GCM com o segredo do serviço). Com ele, o
   * certificado da empresa é enviado e trocado pela própria plataforma; sem ele, só vale o do ambiente.
   */
  cofreCertificado?: CofreSegredos;
  /** Aceitar certificado fora da cadeia ICP-Brasil (só testes e homologação). */
  certificadoTeste?: boolean;
  /** Assinatura eletrônica própria (sem isto, o envio para assinatura fica desligado). */
  assinatura?: Omit<DependenciasAssinatura, "repositorio" | "armazenamento" | "documentos" | "agora">;
}

const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
/** Pertencimento confirmado pelo Core, antes de gravar arquivo, numeração ou dossiê. */
async function autorizarEmpresa(ctx: ContextoPlataforma, empresaId?: string | null): Promise<void> {
  // Legados sem atribuição não recebem empresa por suposição; sua classificação é uma etapa própria.
  if (empresaId == null) return;
  const empresas = ctx.servicos.existe("core.empresas")
    ? ctx.servicos.obter<{ pertenceAoTenant(tenantId: string, empresaId: string): Promise<boolean> }>("core.empresas")
    : null;
  if (!ctx.tenantId || !empresas || !(await empresas.pertenceAoTenant(ctx.tenantId, empresaId)))
    throw new TRPCError({ code: "FORBIDDEN", message: "Empresa não disponível neste contexto." });
}
async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroAssinatura || e instanceof ErroCertificado)
      throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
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

const texto = (max: number) => z.string().trim().max(max);
const numeroOuNulo = z.number().finite().nonnegative().nullable();
const esquemaParte = z
  .object({
    id: uuid,
    papel: z.enum(PAPEIS),
    pessoaId: uuid.nullable(),
    nome: texto(160),
    cpf: texto(20),
    rg: texto(30),
    estadoCivil: z.enum(ESTADOS_CIVIS).nullable(),
    regimeBens: z.enum(REGIMES_BENS).nullable(),
    profissao: texto(80),
    telefone: texto(30),
    email: texto(120),
    endereco: texto(240),
    pep: z.boolean().nullable(),
  })
  .strict();
const esquemaAlteracao = z
  .object({
    titulo: texto(160).optional(),
    imovelId: z.string().trim().max(80).nullable().optional(),
    negocioId: z.string().trim().max(80).nullable().optional(),
    partes: z.array(esquemaParte).max(12).optional(),
    imovel: z
      .object({
        codigoImovel: texto(40),
        origem: z.enum(["terceiro", "construtora"]),
        matricula: texto(40),
        cartorio: texto(160),
        endereco: texto(240),
        cep: texto(12),
        areaTerreno: numeroOuNulo,
        areaConstruida: numeroOuNulo,
        inscricaoIptu: texto(40),
        ucEnergia: texto(40),
        ucAgua: texto(40),
        valorCondominio: numeroOuNulo,
        descricao: texto(500),
      })
      .partial()
      .strict()
      .optional(),
    condicoes: z
      .object({
        valor: numeroOuNulo,
        formaPagamento: z.enum(FORMAS_PAGAMENTO).nullable(),
        comissaoPct: numeroOuNulo,
        aluguel: numeroOuNulo,
        pctPrimeiroAluguel: numeroOuNulo,
        pctAdministracao: numeroOuNulo,
        pctRenovacao: numeroOuNulo,
        iptuPor: z.enum(["proprietario", "inquilino"]).nullable(),
        pinturaRegra: texto(300),
        garantia: z.enum(GARANTIAS).nullable(),
        captadoPor: texto(120),
        observacoes: texto(1000),
      })
      .partial()
      .strict()
      .optional(),
    bancario: z
      .object({ banco: texto(80), agencia: texto(20), conta: texto(30), pix: texto(120), titularCpf: texto(20) })
      .partial()
      .strict()
      .optional(),
  })
  .strict();
const versao = z.number().int().nonnegative();

/** Visão do documento para a tela de revisão (sem a chave interna do armazenamento). */
function visao(d: Documento, antivirusAtivo: boolean) {
  return {
    ...d,
    versoes: d.versoes.map(({ chave, chaveQuarentena: _chaveQuarentena, ...v }) => ({
      ...v,
      arquivoDisponivel:
        !!chave && v.antivirus.situacao !== "infectado" && (!antivirusAtivo || v.antivirus.situacao === "limpo"),
    })),
  };
}

export function criarModuloDocumentos(config: ConfigDocumentos) {
  const agora = config.agora ?? (() => new Date());
  const servico = new ServicoDocumentos({ ...config, agora });
  const dossies = new ServicoDossies({ repositorio: config.repositorio, documentos: servico, agora });
  const certificados = config.cofreCertificado
    ? new ServicoCertificados({
        repositorio: config.repositorio,
        cofre: config.cofreCertificado,
        ambiente: (tenant) => config.assinatura?.certificado?.(tenant) ?? null,
        exigirIcp: !config.certificadoTeste,
        agora,
      })
    : null;
  const assinaturas = config.assinatura
    ? new ServicoAssinaturas({
        ...config.assinatura,
        // Certificado enviado pela plataforma primeiro; sem ele, o do ambiente.
        certificado: certificados ? (tenant) => certificados.carregar(tenant) : config.assinatura.certificado,
        repositorio: config.repositorio,
        armazenamento: config.armazenamento,
        documentos: servico,
        agora,
      })
    : null;
  const comAssinatura = () => {
    if (!assinaturas)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Assinatura eletrônica não configurada." });
    return assinaturas;
  };
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria" && config.armazenamento.tipo === "memoria";
  const carregados = new Map<string, Promise<void>>();
  const preparar = async (tenant: string) => {
    if (!exemplo) return;
    let p = carregados.get(tenant);
    if (!p) {
      p = servico.listar(tenant).then(async (l) => {
        if (l.length) return;
        const criados = await carregarExemploDocumentos(servico, tenant, agora());
        await carregarExemploDossie(dossies, tenant, agora(), criados);
      });
      carregados.set(tenant, p);
    }
    await p;
  };

  const acessoFinanceiro = (ctx: ContextoPlataforma) => podeAbrir(ctx.permissoes, "comprovante_bancario").ok;
  const autorizarDossieFinanceiro = async (ctx: ContextoPlataforma & { tenantId: string }, id: string) => {
    if (!tem(ctx, "documentos.ler"))
      throw new TRPCError({ code: "FORBIDDEN", message: "Acesso exige documentos.ler." });
    if (acessoFinanceiro(ctx)) return;
    const r = await regra(() => dossies.obter(ctx.tenantId, id));
    if (
      Object.values(r.dossie.ficha.bancario).some((valor) => valor.trim()) ||
      r.documentos.some((doc) => !podeAbrir(ctx.permissoes, doc.tipo).ok)
    )
      throw new TRPCError({
        code: "FORBIDDEN",
        message:
          "Este dossiê contém dados financeiros. Acesso exige revisão documental ou análise de crédito, como nos arquivos financeiros.",
      });
  };
  const procedimentoDossie = (permissao: string) =>
    procedimentoComPermissao(permissao).use(async ({ ctx, getRawInput, next }) => {
      if (!acessoFinanceiro(ctx)) {
        const raw = await getRawInput();
        if (raw && typeof raw === "object") {
          const input = raw as { id?: unknown; alteracao?: { bancario?: unknown } };
          if (
            input.alteracao?.bancario &&
            typeof input.alteracao.bancario === "object" &&
            Object.values(input.alteracao.bancario).some((v) => typeof v === "string" && v.trim())
          )
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "Dados financeiros exigem revisão documental ou análise de crédito.",
            });
          if (uuid.safeParse(input.id).success) await autorizarDossieFinanceiro(ctx, input.id as string);
        }
      }
      return next();
    });

  const dossiesRouter = router({
    pendenciasHoje: procedimentoDossie("documentos.ler").query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return dossies.pendenciasHoje(ctx.tenantId);
    }),
    numeracao: procedimentoDossie("documentos.ler").query(({ ctx }) => regra(() => dossies.numeracao(ctx.tenantId))),
    continuarNumeracao: procedimentoComPermissao("documentos.administrar")
      .input(
        z
          .object({
            ultimoNumero: z
              .number()
              .int()
              .nonnegative()
              .max(Number.MAX_SAFE_INTEGER - 1),
            referencia: z.string().trim().min(5).max(240),
            empresaId: uuid.nullable().optional(),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        await autorizarEmpresa(ctx, input.empresaId);
        return regra(() => dossies.continuarNumeracao(ctx.tenantId, autor(ctx), input));
      }),
    catalogo: procedimentoDossie("documentos.ler").query(() => ({
      jornadas: JORNADAS.map((j) => ({ jornada: j, rotulo: ROTULO_JORNADA[j] })),
      papeis: PAPEIS.map((p) => ({ papel: p, rotulo: ROTULO_PAPEL[p] })),
      estados: ESTADOS_DOSSIE,
      checklist: Object.fromEntries(
        JORNADAS.map((j) => [
          j,
          CHECKLIST[j].map((i) => ({
            chave: i.chave,
            rotulo: i.rotulo,
            alvo: i.alvo,
            tipos: i.tipos,
            porque: i.porque,
          })),
        ]),
      ),
    })),
    listar: procedimentoDossie("documentos.ler")
      .input(
        z
          .object({
            jornada: z.enum(JORNADAS).optional(),
            estado: z.enum(ESTADOS_DOSSIE).optional(),
            incluirArquivados: z.boolean().optional(),
          })
          .optional(),
      )
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return dossies.listar(ctx.tenantId, input ?? {});
      }),
    detalhar: procedimentoDossie("documentos.ler")
      .input(z.object({ id: uuid }))
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        const r = await regra(() => dossies.obter(ctx.tenantId, input.id));
        // Documentos financeiros só aparecem com nome do arquivo para quem não pode abri-los.
        return {
          ...r,
          documentos: r.documentos.map((d) => ({ ...resumir(d), podeAbrir: podeAbrir(ctx.permissoes, d.tipo).ok })),
        };
      }),
    criar: procedimentoDossie("documentos.enviar")
      .input(
        z
          .object({
            jornada: z.enum(JORNADAS),
            titulo: texto(160),
            empresaId: uuid.nullable().optional(),
            imovelId: z.string().trim().max(80).nullable().optional(),
            negocioId: z.string().trim().max(80).nullable().optional(),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        await autorizarEmpresa(ctx, input.empresaId);
        return regra(() => dossies.criar(ctx.tenantId, autor(ctx), input));
      }),
    salvar: procedimentoDossie("documentos.enviar")
      .input(z.object({ id: uuid, versaoRegistro: versao, alteracao: esquemaAlteracao }).strict())
      .mutation(({ ctx, input }) =>
        regra(() => dossies.salvar(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro, input.alteracao)),
      ),
    vincular: procedimentoDossie("documentos.enviar")
      .input(
        z
          .object({
            id: uuid,
            versaoRegistro: versao,
            documentoId: uuid,
            item: z.string().trim().min(2).max(40),
            parteId: uuid.nullable(),
          })
          .strict(),
      )
      .mutation(({ ctx, input }) => {
        const { id, versaoRegistro, ...v } = input;
        return regra(() => dossies.vincular(ctx.tenantId, autor(ctx), id, versaoRegistro, v));
      }),
    desvincular: procedimentoDossie("documentos.enviar")
      .input(z.object({ id: uuid, versaoRegistro: versao, documentoId: uuid, item: z.string().max(40) }).strict())
      .mutation(({ ctx, input }) =>
        regra(() =>
          dossies.desvincular(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro, input.documentoId, input.item),
        ),
      ),
    sugerir: procedimentoDossie("documentos.ler")
      .input(z.object({ jornada: z.enum(JORNADAS), nomes: z.array(z.string().max(160)).max(100) }))
      .query(({ input }) =>
        input.nomes.map((n) => ({ nomeArquivo: n, sugestao: sugerirClassificacao(n, input.jornada) })),
      ),
    importar: procedimentoDossie("documentos.enviar")
      .input(
        z
          .object({
            id: uuid,
            arquivos: z
              .array(
                z
                  .object({
                    nomeArquivo: z.string().trim().min(1).max(160),
                    mime: z.enum(MIMES),
                    conteudoBase64: base64,
                    coleta: coletaDocumentoSchema,
                    item: z.string().trim().max(40).optional(),
                    tipo: z.enum(TIPOS_DOCUMENTO).optional(),
                    parteId: uuid.nullable().optional(),
                  })
                  .strict(),
              )
              .min(1)
              .max(10),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() =>
          dossies.importar(
            ctx.tenantId,
            autor(ctx),
            input.id,
            input.arquivos.map(({ conteudoBase64, ...a }) => ({
              ...a,
              conteudo: new Uint8Array(Buffer.from(conteudoBase64, "base64")),
            })),
          ),
        );
        for (const a of r)
          if (a.documentoId && a.situacao === "importado")
            await ctx.eventos.publicar("documentos.documento.recebido", ctx.tenantId, {
              documentoId: a.documentoId,
              estado: "recebido",
            });
        return r;
      }),
    analisarAutenticidade: procedimentoDossie("documentos.revisar")
      .input(z.object({ id: uuid, documentoId: uuid }))
      .mutation(({ ctx, input }) =>
        regra(() => dossies.analisarAutenticidade(ctx.tenantId, autor(ctx), input.id, input.documentoId)),
      ),
    conferir: procedimentoDossie("documentos.revisar")
      .input(
        z
          .object({
            id: uuid,
            versaoRegistro: versao,
            chave: z.string().trim().min(3).max(80),
            situacao: z.enum(["pendente", "conferido", "divergente", "dispensado"]),
            observacao: z.string().trim().max(500).optional(),
          })
          .strict(),
      )
      .mutation(({ ctx, input }) => {
        const { id, versaoRegistro, ...c } = input;
        return regra(() => dossies.registrarConferencia(ctx.tenantId, autor(ctx), id, versaoRegistro, c));
      }),
    decidir: procedimentoDossie("documentos.revisar")
      .input(
        z
          .object({
            id: uuid,
            versaoRegistro: versao,
            decisao: z.enum(["aprovado", "aprovado_ressalvas", "reprovado"]),
            justificativa: z.string().trim().max(1000).optional(),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const { id, versaoRegistro, ...e } = input;
        const d = await regra(() => dossies.decidir(ctx.tenantId, autor(ctx), id, versaoRegistro, e));
        await ctx.eventos.publicar("documentos.dossie.decidido", ctx.tenantId, { dossieId: d.id, estado: d.estado });
        return d;
      }),
    arquivar: procedimentoDossie("documentos.enviar")
      .input(z.object({ id: uuid, versaoRegistro: versao, motivo: z.string().trim().max(300) }).strict())
      .mutation(({ ctx, input }) =>
        regra(() => dossies.arquivar(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro, input.motivo)),
      ),
    reabrir: procedimentoDossie("documentos.enviar")
      .input(z.object({ id: uuid, versaoRegistro: versao }).strict())
      .mutation(({ ctx, input }) =>
        regra(() => dossies.reabrir(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro)),
      ),
    preenchimento: procedimentoDossie("documentos.ler")
      .input(z.object({ id: uuid }))
      .query(({ ctx, input }) => regra(() => dossies.preenchimento(ctx.tenantId, input.id))),
    aplicarPreenchimento: procedimentoDossie("documentos.enviar")
      .input(
        z
          .object({
            id: uuid,
            versaoRegistro: versao,
            caminhos: z.union([z.literal("vazios"), z.array(z.string().max(120)).min(1).max(120)]),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() =>
          dossies.aplicarPreenchimento(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro, input.caminhos),
        );
        return { aplicados: r.aplicados, versaoRegistro: r.dossie.versaoRegistro };
      }),
    minuta: procedimentoDossie("documentos.ler")
      .input(z.object({ id: uuid }))
      .query(({ ctx, input }) =>
        regra(() =>
          dossies.minuta(
            ctx.tenantId,
            input.id,
            config.imobiliaria ?? { nome: "Casa Nova Imóveis", creci: "CRECI J 6949" },
          ),
        ),
      ),
  });

  const signatario = z
    .object({
      nome: texto(160).min(3),
      cpf: texto(20),
      papel: texto(60),
      canal: z.enum(["email", "presencial"]),
      email: z.string().trim().max(200).nullable().optional(),
    })
    .strict();
  const autorizarEnvelope = async (ctx: ContextoPlataforma & { tenantId: string }, id: string) => {
    if (!tem(ctx, "documentos.ler"))
      throw new TRPCError({ code: "FORBIDDEN", message: "Acesso exige documentos.ler." });
    const env = await regra(() => comAssinatura().detalhar(ctx.tenantId, id));
    if (env.origemCaptacao) await autorizarEmpresa(ctx, env.origemCaptacao.empresaId);
    if (env.origemCampo) {
      await autorizarEmpresa(ctx, env.origemCampo.empresaId);
      if (env.criadoPor !== ctx.usuarioId && !tem(ctx, "documentos.administrar"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito à assinatura desta ficha de campo." });
    }
    if (acessoFinanceiro(ctx)) return;
    if (env.sigilosoFinanceiro === true)
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Envelope financeiro exige revisão documental ou análise de crédito.",
      });
    if (env.documentoId) {
      const doc = await regra(() => servico.obter(ctx.tenantId, env.documentoId as string));
      if (!podeAbrir(ctx.permissoes, doc.tipo).ok)
        throw new TRPCError({ code: "FORBIDDEN", message: "Envelope financeiro com acesso restrito." });
    }
    if (env.dossieId) {
      await autorizarDossieFinanceiro(ctx, env.dossieId);
      if (
        env.sigilosoFinanceiro === undefined &&
        (await dossies.obter(ctx.tenantId, env.dossieId)).dossie.jornada === "captacao_locacao"
      )
        throw new TRPCError({ code: "FORBIDDEN", message: "Envelope legado de locação exige revisão financeira." });
    }
  };
  const procedimentoEnvelope = (permissao: string) =>
    procedimentoComPermissao(permissao).use(async ({ ctx, getRawInput, next }) => {
      const raw = await getRawInput();
      if (raw && typeof raw === "object" && "id" in raw && uuid.safeParse(raw.id).success)
        await autorizarEnvelope(ctx, raw.id as string);
      return next();
    });

  const envelopesRouter = router({
    situacao: procedimentoEnvelope("documentos.ler").query(async ({ ctx }) => ({
      ligada: !!assinaturas,
      novosEnvelopesHabilitados: !!assinaturas?.novosEnvelopesHabilitados,
      envioPorEmail: assinaturas ? await assinaturas.envioPorEmail(ctx.tenantId) : false,
      certificado: assinaturas ? await assinaturas.certificadoInfo(ctx.tenantId) : null,
      carimboTempoConfigurado: assinaturas?.carimboTempoConfigurado ?? false,
    })),
    listar: procedimentoEnvelope("documentos.ler")
      .input(z.object({ dossieId: uuid.optional() }).optional())
      .query(async ({ ctx, input }) => {
        const todos = await regra(() => comAssinatura().listar(ctx.tenantId, input ?? {}));
        const visiveis = await Promise.all(
          todos.map(async (env) => {
            const origem = env.origemCampo ?? env.origemCaptacao;
            if (!origem) return true;
            if (env.origemCampo && env.criadoPor !== ctx.usuarioId && !tem(ctx, "documentos.administrar")) return false;
            try {
              await autorizarEmpresa(ctx, origem.empresaId);
              return true;
            } catch {
              return false;
            }
          }),
        );
        return todos.filter((_, i) => visiveis[i]);
      }),
    detalhar: procedimentoEnvelope("documentos.ler")
      .input(z.object({ id: uuid }))
      .query(({ ctx, input }) => regra(() => comAssinatura().detalhar(ctx.tenantId, input.id))),
    criar: procedimentoEnvelope("documentos.enviar")
      .input(
        z
          .object({
            titulo: texto(160),
            dossieId: uuid.nullable().optional(),
            documentoId: uuid.nullable().optional(),
            usarMinuta: z.boolean().optional(),
            texto: z.string().trim().min(10).max(250_000).nullable().optional(),
            empresaNome: z.string().trim().min(2).max(160).optional(),
            ordem: z.enum(["paralela", "sequencial"]).optional(),
            prazoDias: z.number().int().min(1).max(90).optional(),
            signatarios: z.array(signatario).min(1).max(12),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        if (!tem(ctx, "documentos.ler"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Acesso exige documentos.ler." });
        const { usarMinuta, texto: textoDireto, empresaNome, ...e } = input;
        if (textoDireto && (usarMinuta || e.documentoId || e.dossieId))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Use texto avulso ou um documento de origem." });
        let textoMinuta: string | null = textoDireto ?? null;
        let sigilosoFinanceiro = false;
        if (usarMinuta) {
          if (!e.dossieId) throw new TRPCError({ code: "BAD_REQUEST", message: "A minuta vem de um dossiê." });
          await autorizarDossieFinanceiro(ctx, e.dossieId);
          const m = await regra(() =>
            dossies.minuta(
              ctx.tenantId,
              e.dossieId as string,
              config.imobiliaria ?? { nome: "Casa Nova Imóveis", creci: "CRECI J 6949" },
            ),
          );
          textoMinuta = m.texto;
          const origem = await dossies.obter(ctx.tenantId, e.dossieId as string);
          sigilosoFinanceiro = Object.values(origem.dossie.ficha.bancario).some((valor) => valor.trim());
        }
        if (e.documentoId) {
          const doc = await regra(() => servico.obter(ctx.tenantId, e.documentoId as string));
          if (!podeAbrir(ctx.permissoes, doc.tipo).ok)
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado a este documento." });
        }
        return regra(() =>
          comAssinatura().criar(ctx.tenantId, autor(ctx), {
            ...e,
            texto: textoMinuta,
            empresaNome: empresaNome ?? config.imobiliaria?.nome,
            sigilosoFinanceiro,
          }),
        );
      }),
    criarEAssinar: procedimentoEnvelope("documentos.enviar")
      .input(
        z
          .object({
            titulo: texto(160),
            dossieId: uuid.nullable().optional(),
            documentoId: uuid.nullable().optional(),
            usarMinuta: z.boolean().optional(),
            texto: z.string().trim().min(10).max(250_000).nullable().optional(),
            empresaNome: z.string().trim().min(2).max(160).optional(),
            ordem: z.enum(["paralela", "sequencial"]).optional(),
            prazoDias: z.number().int().min(1).max(90).optional(),
            signatarios: z.array(signatario).min(1).max(12),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        if (!tem(ctx, "documentos.ler"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Acesso exige documentos.ler." });
        const { usarMinuta, texto: textoDireto, empresaNome, ...e } = input;
        let textoMinuta: string | null = textoDireto ?? null;
        let sigilosoFinanceiro = false;
        if (usarMinuta) {
          if (!e.dossieId) throw new TRPCError({ code: "BAD_REQUEST", message: "A minuta vem de um dossiê." });
          await autorizarDossieFinanceiro(ctx, e.dossieId);
          const m = await regra(() =>
            dossies.minuta(
              ctx.tenantId,
              e.dossieId as string,
              config.imobiliaria ?? { nome: "Casa Nova Imóveis", creci: "CRECI J 6949" },
            ),
          );
          textoMinuta = m.texto;
          const origem = await dossies.obter(ctx.tenantId, e.dossieId as string);
          sigilosoFinanceiro = Object.values(origem.dossie.ficha.bancario).some((valor) => valor.trim());
        }
        if (e.documentoId) {
          const doc = await regra(() => servico.obter(ctx.tenantId, e.documentoId as string));
          if (!podeAbrir(ctx.permissoes, doc.tipo).ok)
            throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado a este documento." });
        }
        return regra(() =>
          comAssinatura().criarEAssinarDireto(ctx.tenantId, autor(ctx), {
            ...e,
            texto: textoMinuta,
            empresaNome: empresaNome ?? config.imobiliaria?.nome,
            sigilosoFinanceiro,
          }),
        );
      }),
    assinarInterno: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid, signatarioId: uuid.optional() }))
      .mutation(({ ctx, input }) =>
        regra(() => comAssinatura().assinarDiretoInterno(ctx.tenantId, autor(ctx), input.id, input.signatarioId)),
      ),
    novoLink: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid, signatarioId: uuid }))
      .mutation(({ ctx, input }) =>
        regra(() => comAssinatura().novoLink(ctx.tenantId, autor(ctx), input.id, input.signatarioId)),
      ),
    codigoPresencial: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid, signatarioId: uuid }))
      .mutation(({ ctx, input }) =>
        regra(() => comAssinatura().codigoPresencial(ctx.tenantId, autor(ctx), input.id, input.signatarioId)),
      ),
    cancelar: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid, motivo: z.string().trim().max(300) }))
      .mutation(({ ctx, input }) =>
        regra(() => comAssinatura().cancelar(ctx.tenantId, autor(ctx), input.id, input.motivo)),
      ),
    finalizar: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid }))
      .mutation(({ ctx, input }) => regra(() => comAssinatura().finalizar(ctx.tenantId, input.id))),
    carimbarPdfFinal: procedimentoEnvelope("documentos.enviar")
      .input(z.object({ id: uuid }).strict())
      .mutation(({ ctx, input }) => regra(() => comAssinatura().carimbarPdfFinal(ctx.tenantId, autor(ctx), input.id))),
    baixar: procedimentoEnvelope("documentos.ler")
      .input(z.object({ id: uuid, qual: z.enum(["original", "final"]) }))
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() => comAssinatura().arquivoInterno(ctx.tenantId, input.id, input.qual));
        return {
          nomeArquivo: r.nomeArquivo,
          mime: "application/pdf",
          conteudoBase64: Buffer.from(r.bytes).toString("base64"),
        };
      }),
  });

  const comCertificados = () => {
    if (!certificados)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Cofre de certificados não configurado." });
    return certificados;
  };
  const certificadoRouter = router({
    situacao: procedimentoComPermissao("documentos.ler").query(async ({ ctx }) =>
      certificados
        ? { ligado: true, ...(await certificados.situacao(ctx.tenantId)) }
        : { ligado: false, origem: null, certificado: null, situacao: "ausente" as const, historico: [] },
    ),
    enviar: procedimentoComPermissao("documentos.administrar")
      .input(
        z
          .object({
            nomeArquivo: z
              .string()
              .trim()
              .regex(/\.(pfx|p12)$/i, "Envie o arquivo .pfx ou .p12."),
            conteudoBase64: z
              .string()
              .max(Math.ceil((LIMITE_PFX_BYTES * 4) / 3) + 8)
              .regex(/^[A-Za-z0-9+/]*={0,2}$/),
            senha: z.string().min(1).max(200),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const info = await regra(() =>
          comCertificados().enviar(
            ctx.tenantId,
            autor(ctx),
            new Uint8Array(Buffer.from(input.conteudoBase64, "base64")),
            input.senha,
          ),
        );
        await ctx.eventos.publicar("documentos.certificado.atualizado", ctx.tenantId, { validoAte: info.validoAte });
        return info;
      }),
    remover: procedimentoComPermissao("documentos.administrar")
      .input(z.object({ motivo: z.string().trim().max(300) }).strict())
      .mutation(({ ctx, input }) => regra(() => comCertificados().remover(ctx.tenantId, autor(ctx), input.motivo))),
  });

  const documentosRouter = router({
    certificado: certificadoRouter,
    dossies: dossiesRouter,
    envelopes: envelopesRouter,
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
        const alvo = input.substitui ? await regra(() => servico.obter(ctx.tenantId, input.substitui!)) : null;
        await autorizarEmpresa(ctx, alvo ? alvo.empresaId : input.empresaId);
        const processo = alvo ? alvo.processo : input.processo;
        if (processo && ["venda", "locacao"].includes(processo.tipo) && !input.coleta)
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Confirme a localização para registrar a coleta do documento.",
          });
        const { conteudoBase64, ...dados } = input;
        const r = await regra(() =>
          servico.enviar(
            ctx.tenantId,
            autor(ctx),
            dados,
            new Uint8Array(Buffer.from(conteudoBase64, "base64")),
            ctx.permissoes,
          ),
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
      return visao(r.documento, !!servico.antivirus);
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
    reverificar: procedimentoComPermissao("documentos.revisar")
      .input(z.object({ id: uuid, versaoRegistro: z.number().int().nonnegative() }))
      .mutation(async ({ ctx, input }) => {
        const documento = await regra(() => servico.obter(ctx.tenantId, input.id));
        if (!podeAbrir(ctx.permissoes, documento.tipo).ok)
          throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado a este documento." });
        await autorizarEmpresa(ctx, documento.empresaId);
        const d = await regra(() => servico.reverificar(ctx.tenantId, autor(ctx), input.id, input.versaoRegistro));
        return visao(d, !!servico.antivirus);
      }),
    extrair: procedimentoComPermissao("documentos.revisar")
      .input(z.object({ id: uuid }))
      .mutation(async ({ ctx, input }) => {
        const documento = await regra(() => servico.obter(ctx.tenantId, input.id));
        if (!podeAbrir(ctx.permissoes, documento.tipo).ok)
          throw new TRPCError({ code: "FORBIDDEN", message: "Acesso negado a este documento." });
        const d = await regra(() => servico.extrair(ctx.tenantId, autor(ctx), input.id));
        return visao(d, !!servico.antivirus);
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
        return visao(d, !!servico.antivirus);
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
    dossies,
    /** Serviço das rotas públicas de assinatura e verificação (a API liga em /assinar e /verificar-assinatura). */
    assinaturas,
    certificados,
    situacao,
    router: documentosRouter,
    modulo: definirModulo({
      nome: "documentos",
      versao: "0.1.0",
      descricao:
        "Central de documentos: upload privado, antivírus, extração com fonte e confiança, revisão humana, versões, retenção, pedidos de assinatura e dossiê imobiliário com validação em camadas",
      dependeDe: ["core"],
      permissoes: [...PERMISSOES_DOCUMENTOS],
      eventosPublicados: [...EVENTOS_DOCUMENTOS],
      router: documentosRouter,
      iniciar({ servicos }) {
        if (!servicos.existe(NOME_SERVICO_DOCUMENTOS)) servicos.registrar(NOME_SERVICO_DOCUMENTOS, situacao);
        if (!servicos.existe(NOME_SERVICO_ASSINATURA_CAPTACAO)) {
          const conferir = async (ctx: ContextoPlataforma, empresaId: string, gravar: boolean) => {
            if (
              !ctx.tenantId ||
              !ctx.usuarioId ||
              ![
                "crm.comercial.ler",
                "documentos.ler",
                ...(gravar ? ["crm.comercial.gravar", "documentos.enviar"] : []),
              ].every((p) => ctx.permissoes.has("*") || ctx.permissoes.has(p))
            )
              throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para assinatura da captação." });
            await autorizarEmpresa(ctx, empresaId);
            return ctx.tenantId;
          };
          servicos.registrar<ServicoAssinaturaCaptacao>(NOME_SERVICO_ASSINATURA_CAPTACAO, {
            async listar(ctx, origem) {
              const tenant = await conferir(ctx, origem.empresaId, false);
              if (!assinaturas) return [];
              return (await assinaturas.listar(tenant))
                .filter(
                  (e) =>
                    e.origemCaptacao?.fichaId === origem.fichaId &&
                    e.origemCaptacao.empresaId === origem.empresaId &&
                    [origem.pessoaId, ...(origem.aliasesPessoa ?? [])].includes(e.origemCaptacao.pessoaId),
                )
                .map((e) => ({
                  id: e.id,
                  codigo: e.codigo,
                  estado: e.estado,
                  versao: e.origemCaptacao!.versao,
                  pdfPronto: e.pdfPronto,
                  finalizacaoPendente: e.finalizacaoPendente,
                  expiraEm: e.expiraEm,
                  signatarios: e.signatarios.flatMap((s) => (s.canal === "whatsapp" ? [] : [{ ...s, canal: s.canal }])),
                }));
            },
            async criar(ctx, entrada) {
              const tenant = await conferir(ctx, entrada.origem.empresaId, true);
              const r = await regra(() =>
                comAssinatura().criar(
                  tenant,
                  ctx.usuarioId!,
                  {
                    titulo: entrada.titulo,
                    empresaNome: entrada.empresaNome,
                    texto: entrada.texto,
                    origemCaptacao: entrada.origem,
                    signatarios: entrada.signatarios,
                  },
                  entrada.origem.empresaId,
                ),
              );
              return { id: r.envelope.id, links: r.links };
            },
          });
        }
        if (!servicos.existe(NOME_SERVICO_ASSINATURA_CONTRATOS)) {
          const exigir = (ctx: ContextoPlataforma, gravar: boolean) => {
            if (
              !ctx.tenantId ||
              !ctx.usuarioId ||
              !tem(ctx, "documentos.ler") ||
              (gravar && !tem(ctx, "documentos.enviar"))
            )
              throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para assinatura de contratos." });
            return ctx.tenantId;
          };
          const situacaoSelo = async (tenant: string): Promise<SituacaoSeloIcp> => {
            const cert = certificados ? await certificados.situacao(tenant).catch(() => null) : null;
            const info = cert?.certificado ?? (assinaturas ? await assinaturas.certificadoInfo(tenant) : null);
            const dias = info ? Math.floor((Date.parse(info.validoAte) - agora().getTime()) / 86_400_000) : null;
            return {
              certificadoConfigurado: cert ? cert.utilizavel : !!info,
              origem: cert?.origem ?? (info ? "ambiente" : null),
              titular: info?.titular ?? null,
              emissor: info?.emissor ?? null,
              validoAte: info?.validoAte ?? null,
              diasParaVencer: dias,
              situacao: cert?.situacao ?? (!info ? "ausente" : dias !== null && dias < 0 ? "vencido" : "valido"),
              cadeiaIcpBrasilVerificada: cert?.cadeiaIcpVerificada ?? false,
              carimboTempoConfigurado: assinaturas?.carimboTempoConfigurado ?? false,
              assinaturaDisponivel: !!assinaturas?.novosEnvelopesHabilitados,
            };
          };
          const resumir = async (tenant: string, id: string) => {
            const e = await comAssinatura().detalhar(tenant, id);
            return {
              id: e.id,
              codigo: e.codigo,
              estado: e.estado,
              pdfPronto: e.pdfPronto,
              sha256Final: e.sha256Final,
              seloIcp: e.seloIcp
                ? { titular: e.seloIcp.titular, emissor: e.seloIcp.emissor, validoAte: e.seloIcp.validoAte }
                : null,
              carimboTempoEm: e.carimboTempoEm,
              urlVerificacao: await comAssinatura().enderecoVerificacao(tenant, e.codigo),
              signatarios: e.signatarios.map((s) => ({
                nome: s.nome,
                papel: s.papel,
                estado: s.estado,
                assinadoEm: s.assinadoEm,
              })),
            };
          };
          servicos.registrar<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS, {
            situacao: (ctx) => situacaoSelo(exigir(ctx, false)),
            async criar(ctx, entrada) {
              const tenant = exigir(ctx, true);
              const r = await regra(() =>
                comAssinatura().criar(tenant, ctx.usuarioId!, {
                  titulo: entrada.titulo,
                  texto: entrada.texto,
                  empresaNome: entrada.empresaNome,
                  prazoDias: entrada.prazoDias,
                  signatarios: entrada.signatarios,
                }),
              );
              return {
                id: r.envelope.id,
                codigo: r.envelope.codigo,
                links: r.links.map((l) => ({ nome: l.nome, link: l.link })),
                urlVerificacao: await comAssinatura().enderecoVerificacao(tenant, r.envelope.codigo),
              };
            },
            consultar: (ctx, id) => regra(() => resumir(exigir(ctx, false), id)),
            async carimbar(ctx, id) {
              const tenant = exigir(ctx, true);
              await regra(() => comAssinatura().carimbarPdfFinal(tenant, ctx.usuarioId!, id));
              return regra(() => resumir(tenant, id));
            },
          });
        }
        if (!servicos.existe(NOME_SERVICO_DOSSIE_CAPTACAO)) {
          servicos.registrar<ServicoDossieCaptacao>(NOME_SERVICO_DOSSIE_CAPTACAO, {
            async abrir(ctx, origem) {
              if (
                !ctx.tenantId ||
                !ctx.usuarioId ||
                !["documentos.enviar", "documentos.ler", "crm.comercial.gravar"].every(
                  (p) => ctx.permissoes.has("*") || ctx.permissoes.has(p),
                )
              )
                throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para continuar no dossiê." });
              await autorizarEmpresa(ctx, origem.empresaId);
              return dossies.abrirCaptacao(ctx.tenantId, ctx.usuarioId, origem);
            },
          });
        }
      },
    }),
  };
}

export { validarArquivoColetado } from "./qualidade-arquivo.ts";
