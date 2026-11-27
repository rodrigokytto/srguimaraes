/** Tipos e erro compartilhados pelas rotas da operação da Imobiliária (sem dependência entre os módulos de rota). */

/** Locação vista pela régua e pela DIMOB, montada a partir do portal (contratos, cobranças e baixas). */
export interface ContratoCarteira {
  contratoId: string;
  referencia: string;
  inicio: string;
  imovelId: string | null;
  imovelCodigo: string | null;
  locatarioNome: string;
  /** Cobranças de aluguel (natureza "receber"). */
  cobrancas: {
    id: string;
    clienteId?: string;
    vencimento: string;
    valor: number;
    pago: boolean;
    pagoEm: string | null;
  }[];
  /** Repasses ao proprietário (natureza "repasse"); clienteId é o proprietário no Portal. */
  repasses: {
    id: string;
    clienteId?: string;
    vencimento: string;
    valor: number;
    pago: boolean;
    pagoEm: string | null;
  }[];
  /** Termos do contrato de locação no Portal, para o reajuste anual. */
  termos?: {
    aluguelCentavos: number | null;
    indice: "IGPM" | "IPCA" | "FIXO" | null;
    mesReajuste: number | null;
    fim: string | null;
  };
  /** Taxa de administração cobrada no período, por mês "AAAA-MM", em reais. */
  taxaAdministracaoPorMes: Record<string, number>;
}

export interface Escopo {
  tenantId: string;
  empresaId: string;
  usuarioId: string;
  site: string;
  permissoes: ReadonlySet<string>;
  gestor: boolean;
}

export class ErroHttp extends Error {
  readonly status: number;
  readonly extra: Record<string, unknown>;
  constructor(status: number, mensagem: string, extra: Record<string, unknown> = {}) {
    super(mensagem);
    this.status = status;
    this.extra = extra;
  }
  /** O tratador de erros do servidor lê statusCode: sem isso, um 401/403 lançado fora de `rota` virava 500. */
  get statusCode(): number {
    return this.status;
  }
}
