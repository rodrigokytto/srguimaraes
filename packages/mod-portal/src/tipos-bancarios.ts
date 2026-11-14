import { z } from "zod";
export type EscopoPortal = { tenant: string; empresa: string; ator: string };
export type CobrancaExterna = {
  id: string;
  cliente: string;
  valorCentavos: number;
  vencimento: string;
  situacao: "aberta" | "paga" | "cancelada" | "estornada";
  pagoEm?: string;
  boletoUrl?: string;
  comprovanteUrl?: string;
  faturaUrl?: string;
  linhaDigitavel?: string;
  pix?: string;
  ambiente: "homologacao" | "producao";
};
export const entradaEmissao = z.object({
  cobrancaId: z.string().uuid(),
  conexaoId: z.string().uuid(),
  clienteExterno: z.string().regex(/^cus_[a-zA-Z0-9_]{3,100}$/),
  forma: z.enum(["BOLETO", "PIX"]),
  valorCentavos: z.number().int().positive().max(1_000_000_000_000),
  vencimento: z.string().date(),
  descricao: z.string().min(2).max(500),
});
export type PedidoEmissao = z.infer<typeof entradaEmissao>;
export interface EmissorCobranca {
  emitir(pedido: PedidoEmissao, referencia: string): Promise<CobrancaExterna>;
  recuperar(referencia: string): Promise<CobrancaExterna | null>;
}
