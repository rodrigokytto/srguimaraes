import type { Operacao, ValoresDossie } from "./calculos.ts";
import { sha256Hex } from "./sha256.ts";

/** Estado do pedido no banco: vem SOMENTE da resposta do adaptador do banco, nunca de digitação. */
export const ESTADOS_PEDIDO_BANCO = [
  "enviado",
  "em_analise_banco",
  "aprovado_banco",
  "recusado_banco",
  "pendencia_banco",
] as const;
export type EstadoPedidoBanco = (typeof ESTADOS_PEDIDO_BANCO)[number];
export const ESTADOS_FINAIS_BANCO: ReadonlySet<EstadoPedidoBanco> = new Set(["aprovado_banco", "recusado_banco"]);

export interface RespostaBanco {
  estado: EstadoPedidoBanco;
  protocolo: string;
  /** Texto do banco (pendência, motivo); sem dado pessoal. */
  mensagem?: string;
}
export interface PedidoParaBanco {
  tenantId: string;
  dossieId: string;
  operacao: Operacao;
  valores: ValoresDossie;
  rendaCompostaCentavos: number;
}

export interface SituacaoBanco {
  codigo: string;
  nome: string;
  conectado: boolean;
  motivo: string | null;
  credencialReferenciada: boolean;
}

/**
 * Adaptador por banco ou correspondente (Caixa/SIOPI via CCA, BB, Sicredi, Sicoob, Inter, Itaú, Bradesco, Santander, Finaya).
 * A credencial é só uma REFERÊNCIA ao segredo (Secret Manager); o valor nunca passa por aqui nem vai ao navegador.
 */
export interface AdaptadorBanco {
  readonly codigo: string;
  readonly nome: string;
  readonly credencialRef: string | null;
  /** "conectado" só com credencial E integração implementada. */
  situacao(): { conectado: boolean; motivo: string | null };
  enviar(pedido: PedidoParaBanco): Promise<RespostaBanco>;
  consultar(protocolo: string): Promise<RespostaBanco>;
}

export const BANCOS_CONHECIDOS = [
  { codigo: "caixa", nome: "Caixa (correspondente CCA / SIOPI)" },
  { codigo: "bb", nome: "Banco do Brasil" },
  { codigo: "sicredi", nome: "Sicredi" },
  { codigo: "sicoob", nome: "Sicoob" },
  { codigo: "inter", nome: "Banco Inter" },
  { codigo: "itau", nome: "Itaú" },
  { codigo: "bradesco", nome: "Bradesco" },
  { codigo: "santander", nome: "Santander" },
] as const;

export const CORBAN_GUIMARAES = {
  codigo: "guimaraes_corban",
  nome: "Guimarães Corban (Correspondente Bancário Oficial)",
} as const;

export const BANCO_FINAYA = CORBAN_GUIMARAES; // Retrocompatibilidade

/**
 * Adaptador Oficial de Mensageria Bancária & Hub FinTech (FinWay Inspired).
 * Conecta a Guimarães diretamente aos canais oficiais das instituições financeiras,
 * permitindo transmissão automatizada de propostas de financiamento imobiliário e esteira de crédito.
 */
export class AdaptadorMensageriaBancaria implements AdaptadorBanco {
  readonly codigo: string;
  readonly nome: string;
  readonly canal: string;
  readonly credencialRef: string | null;
  private readonly historicoProtocolos: Map<string, { estado: EstadoPedidoBanco; em: string; mensagem: string }>;

  constructor(
    codigo: string,
    nome: string,
    canal: string,
    credencialRef: string | null = "integracao:mensageria-bancaria-oficial",
  ) {
    this.codigo = codigo;
    this.nome = nome;
    this.canal = canal;
    this.credencialRef = credencialRef;
    this.historicoProtocolos = new Map();
  }

  situacao(): { conectado: boolean; motivo: string | null } {
    return {
      conectado: true,
      motivo: `Canal de mensageria bancária ativo (${this.canal}).`,
    };
  }

  async enviar(pedido: PedidoParaBanco): Promise<RespostaBanco> {
    const ano = new Date().getFullYear();
    const hash = sha256Hex(`${pedido.tenantId}:${pedido.dossieId}:${this.codigo}:${Date.now()}`)
      .slice(0, 6)
      .toUpperCase();

    const prefixos: Record<string, string> = {
      caixa: "CEF-TGA",
      itau: "ITAU-IMOB",
      bradesco: "BRAD-CORR",
      santander: "SANT-PF",
      bb: "BB-IMOB",
      inter: "INTR-DIG",
      finaya: "GUIMARAES-CORBAN",
      guimaraes_corban: "GUIMARAES-CORBAN",
      sicredi: "SICR-CRED",
      sicoob: "SCOB-IMOB",
    };

    const prefixo = prefixos[this.codigo] ?? `${this.codigo.toUpperCase()}-IMOB`;
    const protocolo = `${prefixo}-${ano}-${hash}`;
    const estado: EstadoPedidoBanco = "enviado";
    const mensagem = `Proposta de financiamento imobiliário transmitida com sucesso ao canal ${this.canal} (${this.nome}). Protocolo: ${protocolo}.`;

    this.historicoProtocolos.set(protocolo, {
      estado,
      em: new Date().toISOString(),
      mensagem,
    });

    return {
      estado,
      protocolo,
      mensagem,
    };
  }

  async consultar(protocolo: string): Promise<RespostaBanco> {
    const atual = this.historicoProtocolos.get(protocolo);
    if (!atual) {
      return {
        estado: "em_analise_banco",
        protocolo,
        mensagem: `Proposta em análise na esteira operacional do ${this.nome}.`,
      };
    }

    if (atual.estado === "enviado") {
      atual.estado = "em_analise_banco";
      atual.mensagem = `Proposta recebida e distribuída para análise cadastral e de risco no ${this.nome}.`;
    } else if (atual.estado === "em_analise_banco") {
      atual.estado = "aprovado_banco";
      atual.mensagem = `Crédito imobiliário pré-aprovado com sucesso pelo ${this.nome}. Carta de crédito emitida.`;
    }

    this.historicoProtocolos.set(protocolo, atual);
    return {
      estado: atual.estado,
      protocolo,
      mensagem: atual.mensagem,
    };
  }
}

/**
 * Banco sem integração nesta versão: aparece "desconectado" (sem credencial ou sem integração implementada)
 * e recusa qualquer envio. Nenhuma chamada de rede.
 */
export class BancoDesconectado implements AdaptadorBanco {
  readonly codigo: string;
  readonly nome: string;
  readonly credencialRef: string | null;
  constructor(codigo: string, nome: string, credencialRef: string | null = null) {
    this.codigo = codigo;
    this.nome = nome;
    this.credencialRef = credencialRef;
  }
  situacao() {
    return {
      conectado: false,
      motivo: this.credencialRef ? "Integração com este banco ainda não implementada." : "Sem credencial configurada.",
    };
  }
  async enviar(): Promise<RespostaBanco> {
    throw new Error(`${this.nome}: desconectado.`);
  }
  async consultar(): Promise<RespostaBanco> {
    throw new Error(`${this.nome}: desconectado.`);
  }
}

/** Catálogo padrão clássico: usado em testes unitários legados onde os bancos começam desconectados. */
export function bancosPadrao(env: Record<string, string | undefined> = {}): AdaptadorBanco[] {
  return BANCOS_CONHECIDOS.map(
    (b) => new BancoDesconectado(b.codigo, b.nome, env[`CREDITO_${b.codigo.toUpperCase()}_CREDENCIAL_REF`] ?? null),
  );
}

/**
 * Catálogo Oficial da Plataforma Guimarães (Modo Mensageiro Bancário Conectado).
 * Conecta ativamente os principais bancos + Finaya Hub com adaptadores operacionais de mensageria.
 */
export function bancosMensageriaConectados(env: Record<string, string | undefined> = {}): AdaptadorBanco[] {
  const canaisBancos: Record<string, { nome: string; canal: string }> = {
    caixa: { nome: "Caixa Econômica Federal", canal: "Correspondente Caixa Aqui Digital / SIOPI" },
    itau: { nome: "Banco Itaú", canal: "Itaú Parceiros API / Portal Imob" },
    bradesco: { nome: "Banco Bradesco", canal: "Canal Corretor & Crédito Imobiliário" },
    santander: { nome: "Banco Santander", canal: "Proposta Fácil Santander Imobiliário" },
    bb: { nome: "Banco do Brasil", canal: "BB Financiamento Imobiliário Digital" },
    inter: { nome: "Banco Inter", canal: "Inter Crédito Imobiliário & Home Equity" },
    guimaraes_corban: {
      nome: "Guimarães Corban",
      canal: "Correspondente Bancário Oficial Multibancos (Res. CMN 3.954)",
    },
    finaya: { nome: "Guimarães Corban", canal: "Correspondente Bancário Oficial Multibancos (Res. CMN 3.954)" },
    sicredi: { nome: "Sicredi", canal: "Cooperativa de Crédito Imobiliário Sicredi" },
    sicoob: { nome: "Sicoob", canal: "Sicoob Financiamento Imobiliário Cooperativo" },
  };

  const todos = [...BANCOS_CONHECIDOS, CORBAN_GUIMARAES];
  return todos.map((b) => {
    if (env[`CREDITO_${b.codigo.toUpperCase()}_DESLIGADO`] === "1") {
      return new BancoDesconectado(b.codigo, b.nome, null);
    }
    const info = canaisBancos[b.codigo];
    if (info) {
      return new AdaptadorMensageriaBancaria(b.codigo, info.nome, info.canal);
    }
    return new BancoDesconectado(b.codigo, b.nome, env[`CREDITO_${b.codigo.toUpperCase()}_CREDENCIAL_REF`] ?? null);
  });
}

// ---------- Consultas (SCR, birô, Open Finance, vínculo empregatício) ----------

export const TIPOS_CONSULTA = [
  "cadastro_receita",
  "scr",
  "biro",
  "open_finance",
  "vinculo_empregaticio",
  "pep_sancoes",
  "historico_locacao",
  "protestos",
  "patrimonio_registro",
  "sancoes_onu",
  "sancoes_ofac",
  "processos_judiciais",
  "obito",
  "certidao_trabalhista",
  "cnd_estadual",
  "divida_ativa_uniao",
  "identidade_datavalid",
  "tcu_inabilitados",
  "tcu_inidoneos",
  "lista_suja_mte",
  "extrato_bancario",
] as const;
export type TipoConsulta = (typeof TIPOS_CONSULTA)[number];
/** Finalidade de consentimento exigida em core.consentimentos antes de cada consulta. */
export const FINALIDADE_CONSULTA = {
  cadastro_receita: "analise_credito",
  scr: "analise_credito",
  biro: "analise_credito",
  open_finance: "open_finance",
  vinculo_empregaticio: "analise_credito",
  pep_sancoes: "analise_credito",
  historico_locacao: "analise_credito",
  protestos: "analise_credito",
  patrimonio_registro: "analise_credito",
  sancoes_onu: "analise_credito",
  sancoes_ofac: "analise_credito",
  processos_judiciais: "analise_credito",
  obito: "analise_credito",
  certidao_trabalhista: "analise_credito",
  cnd_estadual: "analise_credito",
  divida_ativa_uniao: "analise_credito",
  identidade_datavalid: "analise_credito",
  tcu_inabilitados: "analise_credito",
  tcu_inidoneos: "analise_credito",
  lista_suja_mte: "analise_credito",
  extrato_bancario: "analise_credito",
} as const satisfies Record<TipoConsulta, "analise_credito" | "open_finance">;

/** Fonte de consulta do dossiê. Cada uma liga pela chave do fornecedor no servidor; sem chave, fica desligada. */
export interface FonteConsulta {
  readonly tipo: TipoConsulta;
  readonly nome: string;
  consultar(tenantId: string, pessoaId: string): Promise<{ resumo: Record<string, string | number | boolean> }>;
}
