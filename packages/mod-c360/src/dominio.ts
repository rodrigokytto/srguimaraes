/** Tipos do Cliente 360. Os nomes de campo seguem as colunas do schema `c360`. */
import type { ChavesRegistro } from "./normalizacao.ts";

/** Confiança de cada tipo de fonte na sobrevivência dos campos (maior vence; empate: mais recente). */
export const CONFIANCA_FONTE = {
  cadastro_verificado: 5,
  contrato: 4,
  venda: 3,
  importacao: 2,
  lead_site: 1,
  visitante: 0,
} as const;
export type TipoFonte = keyof typeof CONFIANCA_FONTE;
export const TIPOS_FONTE = Object.keys(CONFIANCA_FONTE) as TipoFonte[];

export const PAPEIS = [
  "cliente",
  "cliente_otica",
  "locatario",
  "proprietario",
  "fiador",
  "comprador",
  "comprador_unidade",
  "lead",
  "fornecedor",
] as const;
export type Papel = (typeof PAPEIS)[number];

/** Cadastro bruto de um sistema de uma empresa, com as chaves normalizadas. */
export interface RegistroFonte {
  id: string;
  empresaId: string;
  sistema: string;
  idExterno: string;
  tipoFonte: TipoFonte;
  nome: string;
  documento: string | null;
  nascimento: string | null;
  emails: string[];
  telefones: string[];
  endereco: string | null;
  chaves: ChavesRegistro;
  /** Pessoa à qual o registro está atribuído hoje (muda com unificar/separar/desfazer). */
  pessoaId: string | null;
  recebidoEm: string;
  atualizadoEm: string;
}

export type TipoIdentidade = "documento" | "email" | "telefone";
export type ForcaIdentidade = "forte" | "media" | "fraca";
export interface Identidade {
  registroId: string;
  tipo: TipoIdentidade;
  valor: string;
  forca: ForcaIdentidade;
  verificada: boolean;
}

export interface Origem {
  registroId: string;
  empresaId: string;
  sistema: string;
  tipoFonte: TipoFonte;
  em: string;
}
export interface CampoConsolidado<T> {
  valor: T;
  origem: Origem;
}
export interface Consolidado {
  nome: CampoConsolidado<string> | null;
  documento: CampoConsolidado<string> | null;
  tipoPessoa: "PF" | "PJ" | null;
  nascimento: CampoConsolidado<string> | null;
  endereco: CampoConsolidado<string> | null;
  emails: CampoConsolidado<string>[];
  telefones: CampoConsolidado<string>[];
}

export type StatusPessoa = "ativa" | "unificada" | "aposentada";
export interface Pessoa {
  id: string;
  status: StatusPessoa;
  /** Quando unificada: a pessoa que ficou com os registros. */
  unificadaEm: string | null;
  consolidado: Consolidado;
  /** 0–100: documento, e-mail forte, telefone, nascimento e endereço. */
  qualidade: number;
  criadaEm: string;
  atualizadaEm: string;
}

export type DecisaoPar = "mesma" | "nao_e" | "incerto";
export type OrigemJulgamento = "regra" | "modelo" | "splink" | "humano";
export interface JulgamentoPar {
  id: string;
  /** Sempre registroA < registroB. */
  registroA: string;
  registroB: string;
  decisao: DecisaoPar;
  origem: OrigemJulgamento;
  probabilidade: number | null;
  motivo: string;
  autor: string;
  em: string;
}

export type TipoEventoUnificacao = "unir" | "separar" | "reatribuir";
export interface EventoUnificacao {
  id: string;
  tipo: TipoEventoUnificacao;
  pessoaId: string;
  pessoasAnteriores: string[];
  registros: string[];
  /** Julgamentos que ligaram os lados (o primeiro é o causador usado no desfazer). */
  julgamentos: string[];
  motivo: string;
  autor: string;
  em: string;
}

/** Item da linha do tempo, sempre preso ao registro de origem (segue o registro no desfazer). */
export interface EventoLinhaDoTempo {
  id: string;
  registroId: string;
  empresaId: string;
  /** identify | track | alias */
  contrato: "identify" | "track" | "alias";
  tipo: string;
  titulo: string;
  propriedades: Record<string, unknown>;
  valorCentavos: number | null;
  em: string;
}

export const FINALIDADES = [
  "atendimento",
  "marketing_proprio",
  "compartilhamento_grupo",
  "analise_credito",
  "pesquisa_satisfacao",
] as const;
export type FinalidadeC360 = (typeof FINALIDADES)[number];
export const CANAIS = ["whatsapp", "email", "sms", "telefone", "presencial"] as const;
export type Canal = (typeof CANAIS)[number];

/** Recibo de consentimento no espírito da ISO/IEC TS 27560 e do W3C DPV. */
export interface ReciboConsentimento {
  versaoTexto: string;
  hashTexto: string;
  origem: string;
  coletadoEm: string;
  coletadoPor: string;
}
export interface Consentimento {
  id: string;
  registroId: string;
  empresaId: string;
  finalidade: FinalidadeC360;
  canal: Canal;
  status: "concedido" | "revogado";
  recibo: ReciboConsentimento;
  em: string;
}

export interface Vinculo {
  registroId: string;
  empresaId: string;
  papel: Papel;
  desde: string;
}

export const TIPOS_RELACIONAMENTO = ["conjuge", "dependente", "fiador_de", "socio"] as const;
export type TipoRelacionamento = (typeof TIPOS_RELACIONAMENTO)[number];
export interface Relacionamento {
  id: string;
  /** Presos aos registros: seguem os registros quando pessoas se unem ou se separam. */
  registroOrigem: string;
  registroDestino: string;
  tipo: TipoRelacionamento;
  fonte: string;
  em: string;
}

export interface Segmento {
  id: string;
  nome: string;
  descricao: string;
  regra: unknown;
  atualizadoEm: string;
  autor: string;
}

export interface Score {
  pessoaId: string;
  tipo: string;
  valor: number;
  rotulo: string;
  /** Sempre exatamente 3 motivos legíveis. */
  motivos: [string, string, string];
  calculadoEm: string;
}

/** Erro de regra de negócio (vira BAD_REQUEST no router). */
export class ErroC360 extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroC360";
  }
}

/** Campos e tipos que denunciam receita oftalmológica (dado de saúde, fica na ótica). */
const CAMPOS_RECEITA = /receita|olho_?(direito|esquerdo)|esferic|cilindric|\beixo\b|adicao|\bdnp\b|grau|prescri/i;

/** Recusa qualquer tentativa de trazer receita para o Cliente 360 (procura em todas as chaves). */
export function garantirSemReceita(tipo: string, valor: unknown): void {
  if (CAMPOS_RECEITA.test(tipo)) throw new ErroC360("Receita oftalmológica não entra no Cliente 360.");
  const visitar = (v: unknown, prof: number) => {
    if (prof > 6 || v === null || typeof v !== "object") return;
    for (const [k, filho] of Object.entries(v as Record<string, unknown>)) {
      if (CAMPOS_RECEITA.test(k)) throw new ErroC360("Receita oftalmológica não entra no Cliente 360.");
      visitar(filho, prof + 1);
    }
  };
  visitar(valor, 0);
}
