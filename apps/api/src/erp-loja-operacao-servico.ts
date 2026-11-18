import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type {
  CupomLoja,
  DadosCupomLoja,
  DadosFreteLoja,
  FreteLoja,
  MetadadosOperacaoLoja,
  ResultadoSimulacaoCupomLoja,
} from "./erp-loja-operacao-modelo.ts";

export const TIPO_REGISTRO_CUPOM_LOJA = "erp_loja_cupom";
export const TIPO_REGISTRO_FRETE_LOJA = "erp_loja_frete";

const MAX_CENTAVOS = 1_000_000_000_000;
const MAX_QUANTIDADE = 1_000_000_000;
const MAX_KM = 1_000_000;
const MAX_PESO = 1_000_000;

const texto = (max: number) => z.string().trim().max(max);
const textoObrigatorio = (max: number) => texto(max).min(1, "Campo obrigatório.");
const finito = (min: number, max: number) =>
  z
    .number()
    .refine(Number.isFinite, "Número deve ser finito.")
    .min(min, "Número abaixo do limite.")
    .max(max, "Número acima do limite.");
const inteiro = (min: number, max: number) => finito(min, max).int("Número deve ser inteiro.");
const cents = inteiro(0, MAX_CENTAVOS);
const dataIso = z
  .string()
  .trim()
  .refine((value) => {
    const partes = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
    if (!partes) return false;
    const ano = Number(partes[1]);
    const mes = Number(partes[2]);
    const dia = Number(partes[3]);
    const calendario = new Date(Date.UTC(ano, mes - 1, dia));
    if (calendario.getUTCFullYear() !== ano || calendario.getUTCMonth() !== mes - 1 || calendario.getUTCDate() !== dia)
      return false;
    const time = Date.parse(value);
    return Number.isFinite(time);
  }, "Data deve ser um ISO válido.");
const dataIsoOpcional = dataIso.nullable();
const listaTexto = (maxItem: number, maxItens = 500) => z.array(textoObrigatorio(maxItem)).max(maxItens);
const uuid = z.string().uuid("Identificador inválido.");

export const regrasCupomLojaSchema = z
  .object({
    valorMinimoPedidoCentavos: cents,
    valorMaximoDescontoCentavos: cents.nullable(),
    limiteUsoGlobal: inteiro(0, MAX_QUANTIDADE),
    limitePorCpf: inteiro(0, MAX_QUANTIDADE),
    apenasPrimeiraCompra: z.boolean(),
    bairrosPermitidos: listaTexto(160),
    categoriasPermitidas: listaTexto(160),
    dataInicioIso: dataIso,
    dataFimIso: dataIso,
  })
  .strict()
  .superRefine((regras, ctx) => {
    if (Date.parse(regras.dataInicioIso) > Date.parse(regras.dataFimIso)) {
      ctx.addIssue({
        code: "custom",
        path: ["dataFimIso"],
        message: "Data de início deve ser anterior ou igual ao fim.",
      });
    }
  });

export const dadosCupomLojaSchema = z
  .object({
    codigo: textoObrigatorio(80),
    titulo: textoObrigatorio(180),
    descricao: texto(4_000),
    tipoDesconto: z.enum(["porcentagem", "valor_fixo", "frete_gratis", "brinde_servico"]),
    valorDesconto: finito(0, MAX_CENTAVOS),
    status: z.enum(["rascunho", "ativo", "pausado"]),
    regras: regrasCupomLojaSchema,
    canaisDivulgacao: z
      .array(z.enum(["loja_resolve", "balcao_pdv", "whatsapp_waha", "meta_ads", "panfleto_qr"]))
      .max(5),
    copyWhatsappSugerida: texto(4_000),
  })
  .strict()
  .superRefine((dados, ctx) => {
    if (dados.tipoDesconto === "valor_fixo") {
      if (!Number.isInteger(dados.valorDesconto) || dados.valorDesconto <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["valorDesconto"],
          message: "Valor fixo deve ser inteiro positivo em centavos.",
        });
      }
    } else if (dados.tipoDesconto === "porcentagem" && dados.valorDesconto > 100) {
      ctx.addIssue({ code: "custom", path: ["valorDesconto"], message: "Percentual deve estar entre 0 e 100." });
    } else if (dados.tipoDesconto === "frete_gratis" && dados.valorDesconto !== 0) {
      ctx.addIssue({ code: "custom", path: ["valorDesconto"], message: "Frete grátis deve usar valor zero." });
    }
    if (new Set(dados.canaisDivulgacao).size !== dados.canaisDivulgacao.length) {
      ctx.addIssue({ code: "custom", path: ["canaisDivulgacao"], message: "Canais não podem se repetir." });
    }
  });

const faixaCepSchema = z
  .object({
    inicio: z
      .string()
      .trim()
      .regex(/^\d{8}$/, "CEP inicial deve ter oito dígitos."),
    fim: z
      .string()
      .trim()
      .regex(/^\d{8}$/, "CEP final deve ter oito dígitos."),
  })
  .strict()
  .superRefine((faixa, ctx) => {
    if (faixa.inicio > faixa.fim) ctx.addIssue({ code: "custom", path: ["fim"], message: "Faixa de CEP inválida." });
  });

export const dadosFreteLojaSchema = z
  .object({
    codigo: textoObrigatorio(80),
    nome: textoObrigatorio(180),
    municipio: textoObrigatorio(160),
    uf: z.literal("MT"),
    codigoIbge: z.literal("5107958"),
    regiao: z.enum(["central", "norte", "sul", "leste", "oeste", "rural", "personalizada"]),
    bairros: listaTexto(160),
    localidades: listaTexto(160),
    faixasCep: z.array(faixaCepSchema).max(100),
    descricaoCobertura: texto(2_000),
    modalidade: z.enum(["entrega_material", "deslocamento_tecnico", "ambos"]),
    tipoCalculo: z.enum(["fixo", "por_km", "fixo_mais_km", "sob_consulta"]),
    valorFixoCentavos: cents.nullable(),
    valorKmCentavos: cents.nullable(),
    distanciaMinKm: finito(0, MAX_KM),
    distanciaMaxKm: finito(0, MAX_KM).nullable(),
    kmInclusos: finito(0, MAX_KM),
    cobrarRetorno: z.boolean(),
    pedidoMinimoCentavos: cents,
    freteGratisAcimaCentavos: cents.nullable(),
    pesoMaxKg: finito(0, MAX_PESO).nullable(),
    prazoMinHoras: inteiro(0, MAX_QUANTIDADE).nullable(),
    prazoMaxHoras: inteiro(0, MAX_QUANTIDADE).nullable(),
    diasAtendimento: z.array(inteiro(0, 6)).max(7),
    janelaAtendimento: texto(120),
    veiculo: texto(160),
    prioridade: inteiro(-1_000_000, 1_000_000),
    inicioVigencia: dataIsoOpcional,
    fimVigencia: dataIsoOpcional,
    status: z.enum(["rascunho", "ativo", "pausado"]),
    fonteReferencia: texto(2_000),
    coberturaConferida: z.boolean(),
    observacoes: texto(4_000),
  })
  .strict()
  .superRefine((dados, ctx) => {
    if (dados.distanciaMaxKm !== null && dados.distanciaMaxKm < dados.distanciaMinKm) {
      ctx.addIssue({
        code: "custom",
        path: ["distanciaMaxKm"],
        message: "Distância máxima deve ser maior ou igual à mínima.",
      });
    }
    if (dados.prazoMinHoras !== null && dados.prazoMaxHoras !== null && dados.prazoMaxHoras < dados.prazoMinHoras) {
      ctx.addIssue({
        code: "custom",
        path: ["prazoMaxHoras"],
        message: "Prazo máximo deve ser maior ou igual ao mínimo.",
      });
    }
    if (dados.inicioVigencia && dados.fimVigencia && Date.parse(dados.inicioVigencia) > Date.parse(dados.fimVigencia)) {
      ctx.addIssue({
        code: "custom",
        path: ["fimVigencia"],
        message: "Início da vigência deve ser anterior ou igual ao fim.",
      });
    }
    if (new Set(dados.diasAtendimento).size !== dados.diasAtendimento.length) {
      ctx.addIssue({ code: "custom", path: ["diasAtendimento"], message: "Dias de atendimento não podem se repetir." });
    }
    if (dados.status === "ativo" && dados.tipoCalculo === "fixo" && dados.valorFixoCentavos === null) {
      ctx.addIssue({ code: "custom", path: ["valorFixoCentavos"], message: "Tarifa fixa deve ser configurada." });
    }
    if (dados.status === "ativo" && dados.tipoCalculo === "por_km" && dados.valorKmCentavos === null) {
      ctx.addIssue({
        code: "custom",
        path: ["valorKmCentavos"],
        message: "Tarifa por quilômetro deve ser configurada.",
      });
    }
    if (
      dados.status === "ativo" &&
      dados.tipoCalculo === "fixo_mais_km" &&
      (dados.valorFixoCentavos === null || dados.valorKmCentavos === null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["tipoCalculo"],
        message: "As tarifas fixa e por quilômetro devem ser configuradas.",
      });
    }
    const temCobertura = dados.bairros.length > 0 || dados.localidades.length > 0 || dados.faixasCep.length > 0;
    if (dados.status === "ativo" && (!dados.coberturaConferida || !temCobertura)) {
      ctx.addIssue({
        code: "custom",
        path: ["coberturaConferida"],
        message: "Frete ativo exige cobertura conferida e cobertura informada.",
      });
    }
    if (dados.status === "ativo" && dados.diasAtendimento.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["diasAtendimento"],
        message: "Frete ativo exige dias de atendimento configurados.",
      });
    }
  });

export const corpoCriarCupomLojaSchema = z
  .object({ dados: dadosCupomLojaSchema, duplicadoDe: uuid.optional() })
  .strict();
export const corpoAtualizarCupomLojaSchema = z
  .object({ dados: dadosCupomLojaSchema, versao: z.number().int().positive() })
  .strict();
export const corpoExcluirCupomLojaSchema = z.object({ versao: z.number().int().positive() }).strict();
export const corpoCriarFreteLojaSchema = z
  .object({ dados: dadosFreteLojaSchema, duplicadoDe: uuid.optional() })
  .strict();
export const corpoAtualizarFreteLojaSchema = z
  .object({ dados: dadosFreteLojaSchema, versao: z.number().int().positive() })
  .strict();
export const corpoExcluirFreteLojaSchema = z.object({ versao: z.number().int().positive() }).strict();

export const entradaSimulacaoCupomLojaSchema = z
  .object({
    codigo: textoObrigatorio(80),
    valorPedidoCentavos: cents,
    freteCentavos: cents,
    bairro: textoObrigatorio(160).optional(),
    categorias: listaTexto(160).optional(),
  })
  .strict();

export const entradaSimulacaoFreteLojaSchema = z
  .object({
    freteId: uuid,
    bairro: textoObrigatorio(160).optional(),
    localidade: textoObrigatorio(160).optional(),
    cep: z
      .string()
      .trim()
      .regex(/^\d{8}$/, "CEP deve ter oito dígitos.")
      .optional(),
    modalidade: z.enum(["entrega_material", "deslocamento_tecnico"]),
    distanciaKm: finito(0, MAX_KM).optional(),
    pesoKg: finito(0, MAX_PESO).optional(),
    valorPedidoCentavos: cents,
  })
  .strict();

export type ContextoOperacaoLoja = {
  tenantId: string;
  empresaId: string;
  empresaNome: string;
  ator: string;
};
export type DraftCupomLoja = DadosCupomLoja & { duplicadoDe: string };
export type DraftFreteLoja = DadosFreteLoja & { duplicadoDe: string };
export type FreteLojaPublico = Pick<
  DadosFreteLoja,
  "nome" | "codigo" | "regiao" | "bairros" | "localidades" | "faixasCep" | "modalidade" | "prioridade"
> & { id: string; versao: number };

export class ErroOperacaoLoja extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly detalhes?: unknown;
  constructor(mensagem: string, status = 400, codigo = "operacao_loja_invalida", detalhes?: unknown) {
    super(mensagem);
    this.name = "ErroOperacaoLoja";
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

export function normalizarOperacaoLoja(value: string): string {
  return value.normalize("NFKC").trim().toLocaleLowerCase("pt-BR");
}

function clone<T>(value: T): T {
  return structuredClone(value);
}
function agoraIso(agora: () => Date): string {
  return agora().toISOString();
}
function estaNaVigencia(inicio: string | null, fim: string | null, agora: number): boolean {
  if (inicio && agora < Date.parse(inicio)) return false;
  if (fim && agora > Date.parse(fim)) return false;
  return true;
}
function coberturaPreenchida(frete: DadosFreteLoja): boolean {
  return frete.bairros.length > 0 || frete.localidades.length > 0 || frete.faixasCep.length > 0;
}
function dadosCupom(cupom: CupomLoja): DadosCupomLoja {
  const {
    id: _id,
    tenantId: _tenantId,
    empresaId: _empresaId,
    versao: _versao,
    criadoEmIso: _criado,
    atualizadoEmIso: _atualizado,
    excluidoEmIso: _excluido,
    duplicadoDe: _duplicado,
    usosAtuais: _usos,
    totalEconomizadoCentavos: _economizado,
    totalVendasGeradasCentavos: _vendas,
    ...dados
  } = cupom;
  return dados;
}
function dadosFrete(frete: FreteLoja): DadosFreteLoja {
  const {
    id: _id,
    tenantId: _tenantId,
    empresaId: _empresaId,
    versao: _versao,
    criadoEmIso: _criado,
    atualizadoEmIso: _atualizado,
    excluidoEmIso: _excluido,
    duplicadoDe: _duplicado,
    ...dados
  } = frete;
  return dados;
}

function respostaCupomInvalido(
  valorPedidoCentavos: number,
  freteCentavos: number,
  motivoRecusa: string,
): ResultadoSimulacaoCupomLoja {
  return {
    valido: false,
    motivoRecusa,
    valorDescontoCentavos: 0,
    valorFinalCentavos: valorPedidoCentavos + freteCentavos,
    descontoFreteCentavos: 0,
    simulacao: true,
  };
}

export class ServicoErpLojaOperacao {
  readonly repositorio: RepositorioRegistros;
  private readonly agora: () => Date;

  constructor(repositorio: RepositorioRegistros, agora = () => new Date()) {
    this.repositorio = repositorio;
    this.agora = agora;
  }

  get modo(): "postgres" | "memoria" {
    return this.repositorio.modo === "postgres" ? "postgres" : "memoria";
  }

  private async auditar(
    tx: TransacaoRegistros,
    contexto: ContextoOperacaoLoja,
    acao: string,
    alvo: string,
    extra: Record<string, unknown> = {},
  ) {
    await tx.salvar("auditoria", randomUUID(), contexto.empresaId, {
      empresa: contexto.empresaId,
      empresaId: contexto.empresaId,
      ator: contexto.ator,
      acao,
      alvo,
      em: agoraIso(this.agora),
      ...extra,
    });
  }

  private async verificarCodigo<T extends { id: string; codigo: string; excluidoEmIso: string | null }>(
    tx: TransacaoRegistros,
    tipo: string,
    empresaId: string,
    codigo: string,
    ignorarId?: string,
  ) {
    const procurado = normalizarOperacaoLoja(codigo);
    const existente = (await tx.listar<T>(tipo, empresaId)).find(
      (item) => item.id !== ignorarId && normalizarOperacaoLoja(item.codigo) === procurado,
    );
    if (existente) throw new ErroOperacaoLoja("Código já cadastrado nesta empresa.", 409, "codigo_duplicado");
  }

  async listarCupons(contexto: ContextoOperacaoLoja): Promise<CupomLoja[]> {
    return this.repositorio.transacao(contexto.tenantId, async (tx) =>
      (await tx.listar<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, contexto.empresaId)).filter((item) => !item.excluidoEmIso),
    );
  }

  async obterCupom(contexto: ContextoOperacaoLoja, id: string, incluirExcluido = false): Promise<CupomLoja> {
    const cupom = await this.repositorio.transacao(contexto.tenantId, (tx) =>
      tx.obter<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, id, contexto.empresaId),
    );
    if (!cupom || (!incluirExcluido && cupom.excluidoEmIso))
      throw new ErroOperacaoLoja("Cupom não encontrado.", 404, "nao_encontrado");
    return cupom;
  }

  async criarCupom(contexto: ContextoOperacaoLoja, entrada: DadosCupomLoja, duplicadoDe?: string): Promise<CupomLoja> {
    const dados = dadosCupomLojaSchema.parse(entrada) as DadosCupomLoja;
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      let origem: CupomLoja | null = null;
      if (duplicadoDe) {
        origem = await tx.obter<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, duplicadoDe, contexto.empresaId);
        if (!origem || origem.excluidoEmIso)
          throw new ErroOperacaoLoja("Cupom de origem não encontrado nesta empresa.", 404, "origem_nao_encontrada");
      }
      await this.verificarCodigo<CupomLoja>(tx, TIPO_REGISTRO_CUPOM_LOJA, contexto.empresaId, dados.codigo);
      const cupom: CupomLoja = {
        ...clone(dados),
        ...(duplicadoDe ? { status: "rascunho" as const } : {}),
        id: randomUUID(),
        tenantId: contexto.tenantId,
        empresaId: contexto.empresaId,
        versao: 1,
        criadoEmIso: agora,
        atualizadoEmIso: agora,
        excluidoEmIso: null,
        duplicadoDe: origem?.id ?? null,
        usosAtuais: 0,
        totalEconomizadoCentavos: 0,
        totalVendasGeradasCentavos: 0,
      };
      await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, cupom.id, contexto.empresaId, cupom);
      await this.auditar(tx, contexto, "erp.loja.cupom.criado", cupom.id, {
        versaoAnterior: null,
        versaoNova: 1,
        duplicadoDe: cupom.duplicadoDe,
      });
      return cupom;
    });
  }

  async atualizarCupom(
    contexto: ContextoOperacaoLoja,
    id: string,
    entrada: DadosCupomLoja,
    versao: number,
  ): Promise<CupomLoja> {
    const dados = dadosCupomLojaSchema.parse(entrada) as DadosCupomLoja;
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, id, contexto.empresaId);
      if (!atual || atual.excluidoEmIso) throw new ErroOperacaoLoja("Cupom não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroOperacaoLoja(
          "Cupom alterado por outra pessoa. Atualize a lista antes de editar.",
          409,
          "versao_conflitante",
          { versaoAtual: atual.versao },
        );
      await this.verificarCodigo<CupomLoja>(tx, TIPO_REGISTRO_CUPOM_LOJA, contexto.empresaId, dados.codigo, id);
      const cupom: CupomLoja = {
        ...clone(dados),
        id: atual.id,
        tenantId: atual.tenantId,
        empresaId: atual.empresaId,
        versao: atual.versao + 1,
        criadoEmIso: atual.criadoEmIso,
        atualizadoEmIso: agora,
        excluidoEmIso: null,
        duplicadoDe: atual.duplicadoDe,
        usosAtuais: atual.usosAtuais,
        totalEconomizadoCentavos: atual.totalEconomizadoCentavos,
        totalVendasGeradasCentavos: atual.totalVendasGeradasCentavos,
      };
      await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, id, contexto.empresaId, cupom);
      await this.auditar(tx, contexto, "erp.loja.cupom.atualizado", id, {
        versaoAnterior: atual.versao,
        versaoNova: cupom.versao,
      });
      return cupom;
    });
  }

  async excluirCupom(contexto: ContextoOperacaoLoja, id: string, versao: number): Promise<void> {
    const agora = agoraIso(this.agora);
    await this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, id, contexto.empresaId);
      if (!atual || atual.excluidoEmIso) throw new ErroOperacaoLoja("Cupom não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroOperacaoLoja(
          "Cupom alterado por outra pessoa. Atualize a lista antes de excluir.",
          409,
          "versao_conflitante",
          { versaoAtual: atual.versao },
        );
      const excluido: CupomLoja = {
        ...atual,
        status: "pausado",
        versao: atual.versao + 1,
        atualizadoEmIso: agora,
        excluidoEmIso: agora,
      };
      await tx.salvar(TIPO_REGISTRO_CUPOM_LOJA, id, contexto.empresaId, excluido);
      await this.auditar(tx, contexto, "erp.loja.cupom.excluido", id, {
        versaoAnterior: atual.versao,
        versaoNova: excluido.versao,
        exclusaoLogica: true,
      });
    });
  }

  async duplicarCupom(contexto: ContextoOperacaoLoja, id: string): Promise<DraftCupomLoja> {
    const origem = await this.obterCupom(contexto, id);
    const dados = dadosCupom(origem);
    return { ...clone(dados), codigo: "", status: "rascunho", duplicadoDe: origem.id };
  }

  async listarFretes(contexto: ContextoOperacaoLoja): Promise<FreteLoja[]> {
    return this.repositorio.transacao(contexto.tenantId, async (tx) =>
      (await tx.listar<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, contexto.empresaId)).filter((item) => !item.excluidoEmIso),
    );
  }

  async obterFrete(contexto: ContextoOperacaoLoja, id: string, incluirExcluido = false): Promise<FreteLoja> {
    const frete = await this.repositorio.transacao(contexto.tenantId, (tx) =>
      tx.obter<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, id, contexto.empresaId),
    );
    if (!frete || (!incluirExcluido && frete.excluidoEmIso))
      throw new ErroOperacaoLoja("Frete não encontrado.", 404, "nao_encontrado");
    return frete;
  }

  async criarFrete(contexto: ContextoOperacaoLoja, entrada: DadosFreteLoja, duplicadoDe?: string): Promise<FreteLoja> {
    const dados = dadosFreteLojaSchema.parse(entrada) as DadosFreteLoja;
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      let origem: FreteLoja | null = null;
      if (duplicadoDe) {
        origem = await tx.obter<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, duplicadoDe, contexto.empresaId);
        if (!origem || origem.excluidoEmIso)
          throw new ErroOperacaoLoja("Frete de origem não encontrado nesta empresa.", 404, "origem_nao_encontrada");
      }
      await this.verificarCodigo<FreteLoja>(tx, TIPO_REGISTRO_FRETE_LOJA, contexto.empresaId, dados.codigo);
      const frete: FreteLoja = {
        ...clone(dados),
        ...(duplicadoDe ? { status: "rascunho" as const, coberturaConferida: false } : {}),
        id: randomUUID(),
        tenantId: contexto.tenantId,
        empresaId: contexto.empresaId,
        versao: 1,
        criadoEmIso: agora,
        atualizadoEmIso: agora,
        excluidoEmIso: null,
        duplicadoDe: origem?.id ?? null,
      };
      await tx.salvar(TIPO_REGISTRO_FRETE_LOJA, frete.id, contexto.empresaId, frete);
      await this.auditar(tx, contexto, "erp.loja.frete.criado", frete.id, {
        versaoAnterior: null,
        versaoNova: 1,
        duplicadoDe: frete.duplicadoDe,
      });
      return frete;
    });
  }

  async atualizarFrete(
    contexto: ContextoOperacaoLoja,
    id: string,
    entrada: DadosFreteLoja,
    versao: number,
  ): Promise<FreteLoja> {
    const dados = dadosFreteLojaSchema.parse(entrada) as DadosFreteLoja;
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, id, contexto.empresaId);
      if (!atual || atual.excluidoEmIso) throw new ErroOperacaoLoja("Frete não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroOperacaoLoja(
          "Frete alterado por outra pessoa. Atualize a lista antes de editar.",
          409,
          "versao_conflitante",
          { versaoAtual: atual.versao },
        );
      await this.verificarCodigo<FreteLoja>(tx, TIPO_REGISTRO_FRETE_LOJA, contexto.empresaId, dados.codigo, id);
      const frete: FreteLoja = {
        ...clone(dados),
        id: atual.id,
        tenantId: atual.tenantId,
        empresaId: atual.empresaId,
        versao: atual.versao + 1,
        criadoEmIso: atual.criadoEmIso,
        atualizadoEmIso: agora,
        excluidoEmIso: null,
        duplicadoDe: atual.duplicadoDe,
      };
      await tx.salvar(TIPO_REGISTRO_FRETE_LOJA, id, contexto.empresaId, frete);
      await this.auditar(tx, contexto, "erp.loja.frete.atualizado", id, {
        versaoAnterior: atual.versao,
        versaoNova: frete.versao,
      });
      return frete;
    });
  }

  async excluirFrete(contexto: ContextoOperacaoLoja, id: string, versao: number): Promise<void> {
    const agora = agoraIso(this.agora);
    await this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, id, contexto.empresaId);
      if (!atual || atual.excluidoEmIso) throw new ErroOperacaoLoja("Frete não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroOperacaoLoja(
          "Frete alterado por outra pessoa. Atualize a lista antes de excluir.",
          409,
          "versao_conflitante",
          { versaoAtual: atual.versao },
        );
      const excluido: FreteLoja = {
        ...atual,
        status: "pausado",
        versao: atual.versao + 1,
        atualizadoEmIso: agora,
        excluidoEmIso: agora,
      };
      await tx.salvar(TIPO_REGISTRO_FRETE_LOJA, id, contexto.empresaId, excluido);
      await this.auditar(tx, contexto, "erp.loja.frete.excluido", id, {
        versaoAnterior: atual.versao,
        versaoNova: excluido.versao,
        exclusaoLogica: true,
      });
    });
  }

  async duplicarFrete(contexto: ContextoOperacaoLoja, id: string): Promise<DraftFreteLoja> {
    const origem = await this.obterFrete(contexto, id);
    const dados = dadosFrete(origem);
    return { ...clone(dados), codigo: "", status: "rascunho", coberturaConferida: false, duplicadoDe: origem.id };
  }

  async listarFretesPublicos(tenantId: string, empresaId: string): Promise<FreteLojaPublico[]> {
    return this.repositorio.transacao(tenantId, async (tx) =>
      (await tx.listar<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, empresaId))
        .filter((frete) => !frete.excluidoEmIso && frete.status === "ativo")
        .map((frete) => ({
          id: frete.id,
          versao: frete.versao,
          nome: frete.nome,
          codigo: frete.codigo,
          regiao: frete.regiao,
          bairros: clone(frete.bairros),
          localidades: clone(frete.localidades),
          faixasCep: clone(frete.faixasCep),
          modalidade: frete.modalidade,
          prioridade: frete.prioridade,
        })),
    );
  }

  async simularCupom(tenantId: string, empresaId: string, entrada: unknown): Promise<ResultadoSimulacaoCupomLoja> {
    const input = entradaSimulacaoCupomLojaSchema.parse(entrada);
    const agora = this.agora().getTime();
    return this.repositorio.transacao(tenantId, async (tx) => {
      const cupons = await tx.listar<CupomLoja>(TIPO_REGISTRO_CUPOM_LOJA, empresaId);
      const codigoNormalizado = normalizarOperacaoLoja(input.codigo);
      const cupom = cupons.find(
        (item) => !item.excluidoEmIso && normalizarOperacaoLoja(item.codigo) === codigoNormalizado,
      );
      const invalido = (motivo: string) =>
        respostaCupomInvalido(input.valorPedidoCentavos, input.freteCentavos, motivo);
      if (!cupom) return invalido("Cupom não encontrado.");
      if (cupom.status !== "ativo") return invalido("Cupom não está ativo.");
      if (!cupom.canaisDivulgacao.includes("loja_resolve")) return invalido("Cupom não está disponível neste canal.");
      if (!estaNaVigencia(cupom.regras.dataInicioIso, cupom.regras.dataFimIso, agora))
        return invalido("Cupom fora da vigência.");
      if (cupom.regras.limiteUsoGlobal > 0 && cupom.usosAtuais >= cupom.regras.limiteUsoGlobal)
        return invalido("Limite global do cupom atingido.");
      if (cupom.regras.apenasPrimeiraCompra)
        return invalido("Não é possível comprovar a primeira compra sem uma identidade autoritativa.");
      if (cupom.regras.limitePorCpf > 0)
        return invalido("Não é possível aplicar limite por CPF sem uma identidade autoritativa.");
      if (input.valorPedidoCentavos < cupom.regras.valorMinimoPedidoCentavos)
        return invalido("Pedido abaixo do mínimo para este cupom.");
      if (
        cupom.regras.bairrosPermitidos.length > 0 &&
        (!input.bairro ||
          !cupom.regras.bairrosPermitidos.some(
            (bairro) => normalizarOperacaoLoja(bairro) === normalizarOperacaoLoja(input.bairro!),
          ))
      )
        return invalido("Cupom não atende este bairro.");
      if (
        cupom.regras.categoriasPermitidas.length > 0 &&
        (!(input.categorias ?? []).length ||
          !(input.categorias ?? []).some((categoria) =>
            cupom.regras.categoriasPermitidas.some(
              (permitida) => normalizarOperacaoLoja(permitida) === normalizarOperacaoLoja(categoria),
            ),
          ))
      )
        return invalido("Cupom não atende as categorias informadas.");

      let desconto = 0;
      let descontoFrete = 0;
      if (cupom.tipoDesconto === "porcentagem")
        desconto = Math.floor((input.valorPedidoCentavos * cupom.valorDesconto) / 100);
      if (cupom.tipoDesconto === "valor_fixo") desconto = cupom.valorDesconto;
      if (cupom.tipoDesconto === "frete_gratis") descontoFrete = input.freteCentavos;
      if (cupom.regras.valorMaximoDescontoCentavos !== null)
        desconto = Math.min(desconto, cupom.regras.valorMaximoDescontoCentavos);
      desconto = Math.min(desconto, input.valorPedidoCentavos);
      return {
        valido: true,
        valorDescontoCentavos: desconto,
        valorFinalCentavos: input.valorPedidoCentavos - desconto + input.freteCentavos - descontoFrete,
        descontoFreteCentavos: descontoFrete,
        tipoDesconto: cupom.tipoDesconto,
        cupom: {
          id: cupom.id,
          codigo: cupom.codigo,
          titulo: cupom.titulo,
          tipoDesconto: cupom.tipoDesconto,
          valorDesconto: cupom.valorDesconto,
          regras: clone(cupom.regras),
          versao: cupom.versao,
        },
        simulacao: true,
      };
    });
  }

  async simularFrete(
    tenantId: string,
    empresaId: string,
    entrada: unknown,
  ): Promise<{
    disponivel: boolean;
    motivo?: string;
    valorFreteCentavos: number | null;
    simulacao: true;
    freteId: string;
    versao: number;
  }> {
    const input = entradaSimulacaoFreteLojaSchema.parse(entrada);
    return this.repositorio.transacao(tenantId, async (tx) => {
      const frete = await tx.obter<FreteLoja>(TIPO_REGISTRO_FRETE_LOJA, input.freteId, empresaId);
      if (!frete || frete.excluidoEmIso) throw new ErroOperacaoLoja("Frete não encontrado.", 404, "nao_encontrado");
      const indisponivel = (motivo: string) => ({
        disponivel: false,
        motivo,
        valorFreteCentavos: null,
        simulacao: true as const,
        freteId: frete.id,
        versao: frete.versao,
      });
      if (frete.status !== "ativo") return indisponivel("Frete não está ativo.");
      if (!frete.coberturaConferida || !coberturaPreenchida(frete))
        return indisponivel("Cobertura ainda não foi conferida.");
      const instante = this.agora().getTime();
      if (!estaNaVigencia(frete.inicioVigencia, frete.fimVigencia, instante))
        return indisponivel("Frete fora da vigência.");
      if (frete.modalidade !== "ambos" && frete.modalidade !== input.modalidade)
        return indisponivel("Frete não atende esta modalidade.");
      if (input.valorPedidoCentavos < frete.pedidoMinimoCentavos)
        return indisponivel("Pedido abaixo do mínimo para este frete.");
      const bairros = frete.bairros.map(normalizarOperacaoLoja);
      const localidades = frete.localidades.map(normalizarOperacaoLoja);
      const bairroCoberto =
        bairros.length > 0 && !!input.bairro && bairros.includes(normalizarOperacaoLoja(input.bairro));
      const localidadeCoberta =
        localidades.length > 0 && !!input.localidade && localidades.includes(normalizarOperacaoLoja(input.localidade));
      const cepCoberto =
        frete.faixasCep.length > 0 &&
        !!input.cep &&
        frete.faixasCep.some((faixa) => input.cep! >= faixa.inicio && input.cep! <= faixa.fim);
      if (!bairroCoberto && !localidadeCoberta && !cepCoberto) {
        if (bairros.length > 0 && localidades.length === 0 && frete.faixasCep.length === 0)
          return indisponivel("Bairro fora da cobertura.");
        if (localidades.length > 0 && bairros.length === 0 && frete.faixasCep.length === 0)
          return indisponivel("Localidade fora da cobertura.");
        if (frete.faixasCep.length > 0 && bairros.length === 0 && localidades.length === 0)
          return indisponivel("CEP fora da cobertura.");
        return indisponivel("Endereço fora da cobertura.");
      }
      if (frete.pesoMaxKg !== null && (input.pesoKg === undefined || input.pesoKg > frete.pesoMaxKg))
        return indisponivel("Peso ausente ou acima do limite do frete.");
      const exigeDistancia =
        frete.tipoCalculo === "por_km" ||
        frete.tipoCalculo === "fixo_mais_km" ||
        frete.distanciaMinKm > 0 ||
        frete.distanciaMaxKm !== null ||
        frete.cobrarRetorno;
      if (exigeDistancia && input.distanciaKm === undefined)
        return indisponivel("Distância declarada é necessária para esta regra.");
      if (
        input.distanciaKm !== undefined &&
        (input.distanciaKm < frete.distanciaMinKm ||
          (frete.distanciaMaxKm !== null && input.distanciaKm > frete.distanciaMaxKm))
      )
        return indisponivel("Distância fora dos limites do frete.");
      if (frete.tipoCalculo === "sob_consulta")
        return indisponivel("Frete sob consulta: cotação indisponível nesta simulação.");

      const distancia = input.distanciaKm ?? 0;
      const kmCobrados = Math.max(0, distancia - frete.kmInclusos);
      const fatorRetorno = frete.cobrarRetorno ? 2 : 1;
      let valor = 0;
      if (frete.tipoCalculo === "fixo") valor = frete.valorFixoCentavos ?? 0;
      if (frete.tipoCalculo === "por_km") valor = Math.round(kmCobrados * (frete.valorKmCentavos ?? 0) * fatorRetorno);
      if (frete.tipoCalculo === "fixo_mais_km") {
        valor = Math.round(((frete.valorFixoCentavos ?? 0) + kmCobrados * (frete.valorKmCentavos ?? 0)) * fatorRetorno);
      }
      if (frete.freteGratisAcimaCentavos !== null && input.valorPedidoCentavos >= frete.freteGratisAcimaCentavos)
        valor = 0;
      return {
        disponivel: true,
        valorFreteCentavos: valor,
        simulacao: true as const,
        freteId: frete.id,
        versao: frete.versao,
      };
    });
  }
}

export function criarServicoErpLojaOperacao(repositorio: RepositorioRegistros, agora?: () => Date) {
  return new ServicoErpLojaOperacao(repositorio, agora);
}

export type { CupomLoja, DadosCupomLoja, DadosFreteLoja, FreteLoja, MetadadosOperacaoLoja };
