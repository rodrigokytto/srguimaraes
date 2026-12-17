import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type CobrancaExterna,
  type EmissorCobranca,
  type EscopoPortal,
  entradaEmissao,
  type PedidoEmissao,
} from "./tipos-bancarios.ts";

export type Emissao = {
  id: string;
  empresa: string;
  assinatura: string;
  referencia: string;
  situacao: "reservada" | "incerta" | "emitida";
  pagamento?: CobrancaExterna;
  atualizadaEm: string;
};
/** Reserva durável: falha ou timeout nunca autorizam repetir um POST bancário. */
export class EmissoesCobranca {
  private repo: RepositorioRegistros;
  private producao: boolean;
  constructor(repo: RepositorioRegistros, producao: boolean) {
    this.repo = repo;
    this.producao = producao;
  }
  async executar(e: EscopoPortal, entrada: PedidoEmissao, a: EmissorCobranca): Promise<Emissao> {
    if (this.producao && this.repo.modo !== "postgres") throw new Error("Emissão exige Postgres em produção.");
    const d = entradaEmissao.parse(entrada),
      assinatura = createHash("sha256").update(JSON.stringify(d)).digest("hex");
    const reserva = await this.repo.transacao(e.tenant, async (tx) => {
      const existente = await tx.obter<Emissao>("emissao", d.cobrancaId);
      if (existente) {
        if (existente.empresa !== e.empresa || existente.assinatura !== assinatura)
          throw new Error("Emissão existente possui dados diferentes.");
        return { registro: existente, nova: false };
      }
      const cobranca = await tx.obter<{
        empresa: string;
        natureza: string;
        cancelada: boolean;
        externa?: unknown;
        valorCentavos: number;
        vencimento: string;
      }>("cobranca", d.cobrancaId);
      if (
        !cobranca ||
        cobranca.empresa !== e.empresa ||
        cobranca.natureza !== "receber" ||
        cobranca.cancelada ||
        cobranca.externa ||
        cobranca.valorCentavos !== d.valorCentavos ||
        cobranca.vencimento !== d.vencimento ||
        (await tx.listar<{ cobrancaId: string }>("movimento", e.empresa)).some((m) => m.cobrancaId === d.cobrancaId)
      )
        throw new Error("Emita somente cobrança aberta, sem movimentos e da mesma empresa.");
      const registro: Emissao = {
        id: d.cobrancaId,
        empresa: e.empresa,
        assinatura,
        referencia: `nossaguimaraes-${createHash("sha256").update(`${e.tenant}:${e.empresa}:${d.cobrancaId}`).digest("hex")}`,
        situacao: "reservada",
        atualizadaEm: new Date().toISOString(),
      };
      await tx.salvar("emissao", registro.id, e.empresa, registro);
      return { registro, nova: true };
    });
    if (reserva.registro.situacao === "emitida") return reserva.registro;
    let pagamento: CobrancaExterna | null = null;
    try {
      pagamento = await a.recuperar(reserva.registro.referencia);
      if (!pagamento && reserva.nova) pagamento = await a.emitir(d, reserva.registro.referencia);
      if (
        pagamento &&
        (pagamento.cliente !== d.clienteExterno ||
          pagamento.valorCentavos !== d.valorCentavos ||
          pagamento.vencimento !== d.vencimento ||
          ["cancelada", "estornada"].includes(pagamento.situacao))
      )
        throw new Error("Resposta divergente do provedor.");
    } catch {
      pagamento = null;
    }
    return this.repo.transacao(e.tenant, async (tx) => {
      const atual = (await tx.obter<Emissao>("emissao", d.cobrancaId))!;
      if (atual.situacao === "emitida") return atual;
      if (pagamento) {
        const lista = await tx.listar<{ id: string; externa?: { conexaoId: string; id: string } }>(
          "cobranca",
          e.empresa,
        );
        if (
          lista.some(
            (c) => c.id !== d.cobrancaId && c.externa?.conexaoId === d.conexaoId && c.externa.id === pagamento.id,
          )
        )
          throw new Error("Pagamento já vinculado a outra cobrança.");
        const c = await tx.obter<Record<string, unknown>>("cobranca", d.cobrancaId);
        await tx.salvar("cobranca", d.cobrancaId, e.empresa, {
          ...c,
          externa: { conexaoId: d.conexaoId, id: pagamento.id, clienteExterno: d.clienteExterno },
        });
      }
      atual.situacao = pagamento ? "emitida" : "incerta";
      atual.pagamento = pagamento ?? undefined;
      atual.atualizadaEm = new Date().toISOString();
      await tx.salvar("emissao", atual.id, e.empresa, atual);
      await tx.salvar("auditoria", randomUUID(), e.empresa, {
        ator: e.ator,
        acao: `emissao.${atual.situacao}`,
        alvo: atual.id,
        em: atual.atualizadaEm,
      });
      return atual;
    });
  }
}
