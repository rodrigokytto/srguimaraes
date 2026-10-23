import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import type { RepositorioImobiliaria } from "./repositorio.ts";

export async function reprocessarEventosPedidos(
  repo: RepositorioImobiliaria,
  barramento: BarramentoEventos,
  tenant: string,
  limite = 50,
) {
  const pendentes = await repo.listarEventosPendentes(tenant, limite);
  let entregues = 0;
  let falhas = 0;
  for (const { evento } of pendentes) {
    try {
      await barramento.publicar(evento.tipo, tenant, evento.dados, evento);
      await repo.confirmarEvento(tenant, evento.id);
      entregues++;
    } catch {
      falhas++;
    }
  }
  return { selecionados: pendentes.length, entregues, falhas };
}
