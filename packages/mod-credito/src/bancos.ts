import type { Operacao, ValoresDossie } from "./calculos.ts";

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
 * Adaptador por banco ou correspondente (Caixa/SIOPI via CCA, BB, Sicredi, Sicoob, Inter, plataformas multibanco).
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

/** Catálogo padrão: todos desconectados; a referência de credencial vem do ambiente (ex.: CREDITO_CAIXA_CREDENCIAL_REF). */
export function bancosPadrao(env: Record<string, string | undefined> = {}): AdaptadorBanco[] {
  return BANCOS_CONHECIDOS.map(
    (b) => new BancoDesconectado(b.codigo, b.nome, env[`CREDITO_${b.codigo.toUpperCase()}_CREDENCIAL_REF`] ?? null),
  );
}

// ---------- Consultas (SCR, birô, Open Finance, vínculo empregatício) ----------

export const TIPOS_CONSULTA = ["scr", "biro", "open_finance", "vinculo_empregaticio"] as const;
export type TipoConsulta = (typeof TIPOS_CONSULTA)[number];
/** Finalidade de consentimento exigida em core.consentimentos antes de cada consulta. */
export const FINALIDADE_CONSULTA = {
  scr: "analise_credito",
  biro: "analise_credito",
  open_finance: "open_finance",
  vinculo_empregaticio: "analise_credito",
} as const satisfies Record<TipoConsulta, "analise_credito" | "open_finance">;

/** Fonte de consulta (birô via contrato, SCR via IF parceira, Open Finance via receptora). Nenhuma ligada nesta versão. */
export interface FonteConsulta {
  readonly tipo: TipoConsulta;
  readonly nome: string;
  consultar(tenantId: string, pessoaId: string): Promise<{ resumo: Record<string, string | number | boolean> }>;
}
