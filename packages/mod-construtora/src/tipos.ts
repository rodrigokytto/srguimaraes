import { z } from "zod";
import type { ComponentesBdi, SistemaAmortizacao } from "./financeiro.ts";
import type { Desoneracao, TipoSinapi } from "./sinapi.ts";

/** Erro de regra da construtora: a mensagem é segura para mostrar na tela (sem dado pessoal). */
export class ErroConstrutora extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroConstrutora";
  }
}

export const uuid = z.string().uuid();
export const data = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Data inválida (AAAA-MM-DD).");
export const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido (AAAA-MM).");
export const motivo = z.string().trim().min(5, "Explique o motivo (5 caracteres ou mais).").max(500);
export const chave = z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/, "Chave de idempotência inválida.");
const centavos = z.number().int().nonnegative().max(100_000_000_000);
const textoCurto = (min: number, max: number) => z.string().trim().min(min).max(max);

export const UFS = [
  "AC",
  "AL",
  "AM",
  "AP",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MG",
  "MS",
  "MT",
  "PA",
  "PB",
  "PE",
  "PI",
  "PR",
  "RJ",
  "RN",
  "RO",
  "RR",
  "RS",
  "SC",
  "SE",
  "SP",
  "TO",
] as const;
export const uf = z.enum(UFS);

// ---------- Obras ----------

export const TIPOS_OBRA = ["casa_venda", "encomenda"] as const;
export const STATUS_OBRA = ["planejada", "em_andamento", "paralisada", "concluida", "entregue"] as const;
export type TipoObra = (typeof TIPOS_OBRA)[number];
export type StatusObra = (typeof STATUS_OBRA)[number];
/** Transições permitidas do status da obra. */
export const TRANSICOES_OBRA: Record<StatusObra, StatusObra[]> = {
  planejada: ["em_andamento"],
  em_andamento: ["paralisada", "concluida"],
  paralisada: ["em_andamento"],
  concluida: ["entregue"],
  entregue: [],
};

export const obraEntrada = z
  .object({
    id: uuid.optional(),
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/, "Código: 2 a 20 letras, números ou hífen."),
    nome: textoCurto(3, 120),
    tipo: z.enum(TIPOS_OBRA),
    endereco: z
      .object({
        logradouro: textoCurto(3, 120),
        numero: textoCurto(1, 20),
        bairro: textoCurto(2, 80),
        cidade: textoCurto(2, 80),
        uf,
        cep: z
          .string()
          .regex(/^\d{5}-?\d{3}$/)
          .optional(),
      })
      .strict(),
    /** Referência ao cadastro do módulo pessoas (Cliente 360). A construtora não lê aquela tabela. */
    clientePessoaId: uuid.nullable().default(null),
    inicioPrevisto: data,
    fimPrevisto: data,
    responsavelTecnico: z.object({ nome: textoCurto(2, 120), registro: textoCurto(3, 40) }).strict(),
    areaConstruidaM2: z.number().positive().max(1_000_000).nullable().default(null),
    /** Controle orçamentário: alerta a partir de alertaPct do orçado; bloqueio de estouro é opcional. */
    controleOrcamento: z
      .object({ alertaPct: z.number().int().min(50).max(100), bloquearEstouro: z.boolean() })
      .strict()
      .optional(),
    /** Obrigatório ao mudar datas previstas de uma obra já cadastrada. */
    motivoPrazo: motivo.optional(),
  })
  .strict()
  .refine((o) => o.fimPrevisto > o.inicioPrevisto, "O fim previsto precisa ser depois do início.")
  .refine((o) => o.tipo !== "encomenda" || !!o.clientePessoaId, "Obra por encomenda precisa do cliente.");

export interface MudancaStatus {
  de: StatusObra;
  para: StatusObra;
  em: string;
  autor: string;
  motivo: string | null;
}
export type Obra = Omit<z.output<typeof obraEntrada>, "id" | "motivoPrazo"> & {
  id: string;
  empresaId: string;
  status: StatusObra;
  inicioReal: string | null;
  fimReal: string | null;
  entregueEm: string | null;
  historicoStatus: MudancaStatus[];
  autor: string;
  atualizadaEm: string;
};

// ---------- Orçamento ----------

export const ETAPAS_PADRAO = [
  "Serviços preliminares",
  "Fundação",
  "Estrutura",
  "Alvenaria",
  "Cobertura",
  "Instalações",
  "Revestimentos",
  "Pintura e acabamentos",
] as const;

export const origemItem = z.discriminatedUnion("tipo", [
  z
    .object({
      tipo: z.literal("sinapi"),
      uf,
      mes,
      desoneracao: z.enum(["desonerado", "nao_desonerado"]),
      codigo: textoCurto(1, 20),
    })
    .strict(),
  z.object({ tipo: z.literal("cotacao"), fornecedor: textoCurto(2, 120), data }).strict(),
]);
export const itemEntrada = z
  .object({
    id: uuid.optional(),
    tipo: z.enum(["insumo", "composicao"]),
    codigo: z.string().trim().max(30).optional(),
    descricao: textoCurto(2, 500),
    unidade: textoCurto(1, 20),
    quantidade: z.number().positive().max(1_000_000_000),
    precoUnitarioCentavos: centavos,
    origem: origemItem,
  })
  .strict();
const percentualBdi = z.number().min(0).max(50);
export const bdiEntrada = z
  .object({
    administracao: percentualBdi,
    seguro: percentualBdi,
    garantia: percentualBdi,
    risco: percentualBdi,
    despesasFinanceiras: percentualBdi,
    tributos: percentualBdi,
    lucro: percentualBdi,
  })
  .strict();
export const rascunhoEntrada = z
  .object({
    orcamentoId: uuid,
    bdi: bdiEntrada,
    etapas: z
      .array(z.object({ id: uuid.optional(), nome: textoCurto(2, 80), itens: z.array(itemEntrada).max(500) }).strict())
      .min(1)
      .max(60),
  })
  .strict();

export interface ItemOrcamento {
  id: string;
  tipo: TipoSinapi;
  codigo: string | null;
  descricao: string;
  unidade: string;
  quantidade: number;
  precoUnitarioCentavos: number;
  totalCentavos: number;
  origem: z.output<typeof origemItem>;
}
export interface EtapaOrcamento {
  id: string;
  nome: string;
  ordem: number;
  itens: ItemOrcamento[];
  totalCentavos: number;
}
export type StatusOrcamento = "rascunho" | "aprovado" | "substituido";
export interface Orcamento {
  id: string;
  obraId: string;
  versao: number;
  status: StatusOrcamento;
  bdi: ComponentesBdi;
  bdiPercentual: number;
  etapas: EtapaOrcamento[];
  custoDiretoCentavos: number;
  precoVendaCentavos: number;
  autor: string;
  criadoEm: string;
  atualizadoEm: string;
  aprovadoPor: string | null;
  aprovadoEm: string | null;
}

// ---------- Cronograma ----------

export const tarefaEntrada = z
  .object({
    obraId: uuid,
    id: uuid.optional(),
    nome: textoCurto(2, 120),
    etapaId: uuid.nullable().default(null),
    duracaoDias: z.number().int().min(0).max(3650),
    predecessoras: z.array(uuid).max(30).default([]),
    /** Obrigatório depois de definida a linha de base. */
    motivo: motivo.optional(),
  })
  .strict();
export const progressoEntrada = z
  .object({
    obraId: uuid,
    tarefaId: uuid,
    percentual: z.number().min(0).max(100),
    inicioReal: data.nullable().optional(),
    fimReal: data.nullable().optional(),
  })
  .strict();

export interface Tarefa {
  id: string;
  nome: string;
  etapaId: string | null;
  duracaoDias: number;
  predecessoras: string[];
  percentual: number;
  inicioReal: string | null;
  fimReal: string | null;
}
export interface TarefaLinhaBase {
  id: string;
  etapaId: string | null;
  inicio: string;
  fim: string;
  duracao: number;
}
export interface LinhaBase {
  definidaEm: string;
  autor: string;
  inicio: string;
  fim: string;
  tarefas: TarefaLinhaBase[];
}
export type TipoMudancaPrazo = "obra" | "tarefa" | "remocao" | "linha_base";
export interface MudancaPrazo {
  id: string;
  em: string;
  autor: string;
  motivo: string;
  tipo: TipoMudancaPrazo;
  tarefaId: string | null;
  descricao: string;
  fimAntes: string | null;
  fimDepois: string | null;
}
export interface Cronograma {
  obraId: string;
  tarefas: Tarefa[];
  linhaBase: LinhaBase | null;
  historico: MudancaPrazo[];
}

// ---------- Diário de obra ----------

export const CLIMAS = ["bom", "nublado", "chuva", "impraticavel"] as const;
export const diarioEntrada = z
  .object({
    obraId: uuid,
    data,
    clima: z.object({ manha: z.enum(CLIMAS), tarde: z.enum(CLIMAS) }).strict(),
    equipe: z
      .array(z.object({ funcao: textoCurto(2, 60), quantidade: z.number().int().min(1).max(500) }).strict())
      .max(40),
    atividades: textoCurto(3, 4000),
    ocorrencias: z.string().trim().max(4000).default(""),
    /** Só a referência do arquivo; o envio real fica com o módulo de documentos. */
    fotos: z
      .array(
        z
          .object({
            url: z
              .string()
              .trim()
              .max(500)
              .regex(/^(https:\/\/|gs:\/\/|documentos:\/\/)/, "Use um endereço https, gs:// ou documentos://."),
            legenda: z.string().trim().max(200).default(""),
          })
          .strict(),
      )
      .max(30)
      .default([]),
  })
  .strict();
export interface Diario extends Omit<z.output<typeof diarioEntrada>, never> {
  id: string;
  status: "rascunho" | "assinado";
  autor: string;
  atualizadoEm: string;
  assinatura: { usuario: string; responsavelNome: string; responsavelRegistro: string; em: string } | null;
}

// ---------- Medições ----------

export const medicaoEntrada = z
  .object({
    obraId: uuid,
    /** Informado para editar um rascunho. */
    id: uuid.optional(),
    periodoInicio: data,
    periodoFim: data,
    itens: z
      .array(z.object({ itemId: uuid, percentualAcumulado: z.number().min(0).max(100) }).strict())
      .min(1)
      .max(1000),
  })
  .strict()
  .refine((m) => m.periodoFim >= m.periodoInicio, "O fim do período precisa ser igual ou depois do início.");
export type StatusMedicao = "rascunho" | "enviada" | "aprovada" | "paga";
export interface ItemMedicao {
  itemId: string;
  etapaId: string;
  descricao: string;
  unidade: string;
  quantidadeOrcada: number;
  precoUnitarioCentavos: number;
  percentualAnterior: number;
  percentualAcumulado: number;
  percentualPeriodo: number;
  valorCentavos: number;
}
export interface Medicao {
  id: string;
  obraId: string;
  numero: number;
  orcamentoId: string;
  periodoInicio: string;
  periodoFim: string;
  itens: ItemMedicao[];
  valorCentavos: number;
  valorComBdiCentavos: number;
  status: StatusMedicao;
  medidoPor: string;
  criadaEm: string;
  enviadaEm: string | null;
  aprovadaPor: string | null;
  aprovadaEm: string | null;
  pagaPor: string | null;
  pagaEm: string | null;
  referenciaPagamento: string | null;
  devolucoes: { em: string; autor: string; motivo: string }[];
}

// ---------- Compras e custos ----------

export const TIPOS_DOCUMENTO = ["nf", "nfse", "recibo", "contrato", "outro"] as const;
export const documentoEntrada = z
  .object({
    tipo: z.enum(TIPOS_DOCUMENTO),
    numero: textoCurto(1, 60),
    url: z
      .string()
      .trim()
      .max(500)
      .regex(/^(https:\/\/|gs:\/\/|documentos:\/\/)/)
      .nullable()
      .default(null),
  })
  .strict();
export const compraEntrada = z
  .object({
    chave,
    obraId: uuid,
    etapaId: uuid,
    itemId: uuid.nullable().default(null),
    fornecedor: z
      .object({ nome: textoCurto(2, 120).nullable().default(null), pessoaId: uuid.nullable().default(null) })
      .strict()
      .refine((f) => !!f.nome || !!f.pessoaId, "Informe o fornecedor (nome ou cadastro)."),
    descricao: textoCurto(3, 300),
    valorCentavos: z.number().int().positive().max(100_000_000_000),
    data,
    /** Sem documento a compra fica como pedido e não conta como custo. */
    documento: documentoEntrada.nullable().default(null),
    recebida: z.boolean().default(false),
    /** Previsão de entrega do material (só para pedido; compra já recebida ignora). */
    entregaPrevista: data.nullable().default(null),
    /** Exigida quando a compra estoura a etapa numa obra com bloqueio de estouro ligado. */
    justificativaEstouro: textoCurto(10, 300).optional(),
  })
  .strict()
  .refine((c) => !c.recebida || !!c.documento, "Custo lançado precisa de documento (nota, recibo ou contrato).");
export type StatusCompra = "pedido" | "recebido" | "cancelado";
export interface Compra {
  id: string;
  chave: string;
  obraId: string;
  numero: number;
  etapaId: string;
  itemId: string | null;
  fornecedor: { nome: string | null; pessoaId: string | null };
  descricao: string;
  valorCentavos: number;
  data: string;
  documento: z.output<typeof documentoEntrada> | null;
  status: StatusCompra;
  autor: string;
  criadaEm: string;
  recebidaEm: string | null;
  canceladaEm: string | null;
  motivoCancelamento: string | null;
  /** Previsão de entrega do material e o dia em que chegou. Ausentes em compras antigas. */
  entregaPrevista?: string | null;
  recebidaNaData?: string | null;
  reprogramacoesEntrega?: { de: string | null; para: string; motivo: string; autor: string; em: string }[];
  /** Como a etapa ficou com esta compra (registrado no lançamento). Ausente em compras antigas. */
  orcamento?: {
    situacao: "ok" | "alerta" | "estourado";
    consumoPct: number | null;
    excedenteCentavos: number;
    justificativaEstouro: string | null;
  };
}

// ---------- Vendas na planta ----------

export const unidadeEntrada = z
  .object({
    id: uuid.optional(),
    obraId: uuid,
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9 ./-]{1,20}$/, "Código da unidade: até 20 letras, números, espaço, ponto, barra ou hífen."),
    descricao: textoCurto(3, 200),
    areaM2: z.number().positive().max(100_000),
    precoTabelaCentavos: z.number().int().positive().max(100_000_000_000),
    /** Mês do INCC em que o preço de tabela está expresso. */
    mesBaseIncc: mes,
  })
  .strict();
export type StatusUnidade = "disponivel" | "reservada" | "vendida";
export type Unidade = Omit<z.output<typeof unidadeEntrada>, "id"> & {
  id: string;
  status: StatusUnidade;
  autor: string;
  atualizadaEm: string;
};
export const inccEntrada = z.object({ mes, indice: z.number().positive().max(1_000_000) }).strict();
export interface Incc {
  mes: string;
  indice: number;
  autor: string;
  em: string;
}

export const financiamentoEntrada = z
  .object({
    sistema: z.enum(["sac", "price"]),
    taxaAnualPercentual: z.number().min(0).max(40),
    prazoMeses: z.number().int().min(1).max(420),
  })
  .strict();
export const condicoesEntrada = z
  .object({
    valorCentavos: z.number().int().positive().max(100_000_000_000),
    entradaCentavos: centavos,
    entradaVencimento: data,
    parcelas: z
      .object({
        quantidade: z.number().int().min(0).max(120),
        valorCentavos: centavos,
        primeiroVencimento: data,
      })
      .strict(),
    /** Saldo restante na entrega das chaves (normalmente financiado no banco). */
    vencimentoChaves: data,
    financiamento: financiamentoEntrada.nullable().default(null),
  })
  .strict();
export const propostaEntrada = z
  .object({
    chave,
    unidadeId: uuid,
    pessoaId: uuid,
    condicoes: condicoesEntrada,
    reservaHoras: z.number().int().min(1).max(168).default(24),
  })
  .strict();
export type StatusProposta = "aberta" | "aprovada" | "recusada" | "expirada";
export interface Proposta {
  id: string;
  chave: string;
  numero: number;
  unidadeId: string;
  obraId: string;
  pessoaId: string;
  condicoes: z.output<typeof condicoesEntrada>;
  saldoChavesCentavos: number;
  mesBaseIncc: string;
  status: StatusProposta;
  autor: string;
  criadaEm: string;
  decididaPor: string | null;
  decididaEm: string | null;
  motivoRecusa: string | null;
  reservaAte?: string;
}
export type TipoRecebivel = "entrada" | "parcela" | "chaves";
export interface Recebivel {
  id: string;
  propostaId: string;
  unidadeId: string;
  obraId: string;
  tipo: TipoRecebivel;
  numero: number;
  vencimento: string;
  valorBaseCentavos: number;
  mesBaseIncc: string;
  status: "aberto";
}

export type { Desoneracao, SistemaAmortizacao };
