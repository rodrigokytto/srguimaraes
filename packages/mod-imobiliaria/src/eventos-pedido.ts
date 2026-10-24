import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import type { RepositorioImobiliaria } from "./repositorio.ts";

/**
 * Entrega os eventos de pedido pendentes, em ordem de chegada. Cada evento é reservado antes da entrega,
 * então réplicas e agendadores concorrentes não publicam o mesmo pedido duas vezes. Falha registra só a
 * mensagem técnica (sem dados pessoais) e reagenda com recuo.
 */
export async function reprocessarEventosPedidos(
  repo: RepositorioImobiliaria,
  barramento: BarramentoEventos,
  tenant: string,
  limite = 50,
) {
  const pendentes = await repo.reservarEventosPendentes(tenant, limite);
  let entregues = 0;
  let falhas = 0;
  for (const { evento } of pendentes) {
    try {
      await barramento.publicar(evento.tipo, tenant, evento.dados, evento);
      await repo.confirmarEvento(tenant, evento.id);
      entregues++;
    } catch (e) {
      falhas++;
      await repo.falharEvento(tenant, evento.id, e instanceof Error ? `${e.name}: ${e.message}` : "Falha na entrega.");
    }
  }
  return { selecionados: pendentes.length, entregues, falhas };
}
