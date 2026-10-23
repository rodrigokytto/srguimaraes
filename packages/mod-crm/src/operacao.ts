import { type Banco, comTenant } from "@plataforma/db";
import type { DependenciasModulo, EventoDominio } from "@plataforma/modulo-sdk";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { funis, oportunidades } from "./schema.ts";

const pedidoIdentificado = z.object({
  leadId: z.string().uuid(),
  pessoaId: z.string().uuid(),
  registroId: z.string().uuid(),
  empresaId: z.string().uuid(),
  tipo: z.string().min(1).max(40),
});
export const etapasEntrada = [
  { chave: "entrada", nome: "Entrada", tipo: "aberta" },
  { chave: "atendimento", nome: "Em atendimento", tipo: "aberta" },
  { chave: "ganha", nome: "Ganha", tipo: "ganha" },
  { chave: "perdida", nome: "Perdida", tipo: "perdida" },
];

export async function receberPedido(deps: DependenciasModulo, evento: EventoDominio) {
  const d = pedidoIdentificado.parse(evento.dados);
  const oportunidade = await comTenant(deps.db as Banco, evento.tenantId, async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`crm:pedido:${evento.tenantId}:${d.empresaId}`},0))`,
    );
    const [anterior] = await tx
      .select()
      .from(oportunidades)
      .where(and(eq(oportunidades.empresaId, d.empresaId), eq(oportunidades.pedidoId, d.leadId)));
    if (anterior) return anterior;
    let [funil] = await tx
      .select()
      .from(funis)
      .where(and(eq(funis.empresaId, d.empresaId), eq(funis.entradaSite, true)));
    if (!funil)
      [funil] = await tx
        .insert(funis)
        .values({
          tenantId: evento.tenantId,
          empresaId: d.empresaId,
          nome: "Pedidos do site",
          entradaSite: true,
          etapas: etapasEntrada,
        })
        .returning();
    if (!funil) throw new Error("Falha ao criar funil de entrada.");
    const [criada] = await tx
      .insert(oportunidades)
      .values({
        tenantId: evento.tenantId,
        empresaId: d.empresaId,
        pessoaId: d.pessoaId,
        pedidoId: d.leadId,
        funilId: funil.id,
        etapa: "entrada",
        titulo: `Pedido do site — ${d.tipo}`,
        origem: "site",
        itemRef: `imobiliaria:pedido:${d.leadId}`,
        proximaAcao: "Responder pedido do site",
        proximaAcaoEm: new Date(evento.ocorridoEm),
      })
      .returning();
    if (!criada) throw new Error("Falha ao criar oportunidade do pedido.");
    return criada;
  });
  // Mesmo ID permite recuperar falha de publicação sem criar outra oportunidade.
  await deps.eventos.publicar(
    "crm.oportunidade.criada",
    evento.tenantId,
    {
      oportunidadeId: oportunidade.id,
      pessoaId: oportunidade.pessoaId,
      empresaId: oportunidade.empresaId,
      origem: oportunidade.origem,
    },
    { id: `crm:pedido:${d.empresaId}:${d.leadId}`, aggregateId: oportunidade.id, causationId: evento.id },
  );
  return oportunidade;
}
