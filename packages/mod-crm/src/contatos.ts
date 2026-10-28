import { type Banco, comTenant } from "@plataforma/db";
import { NOME_SERVICO_IDENTIDADE, type ServicoIdentidade } from "@plataforma/mod-core";
import type { RegistroServicos } from "@plataforma/modulo-sdk";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { type ContatoAtivo, respeitaLimiteContato } from "./regras.ts";
import { atividades, reservasContato } from "./schema.ts";

export const NOME_SERVICO_CONTATOS = "crm.contatos";
/**
 * Reserva sem desfecho (operador esqueceu, processo caiu) bloqueia o grupo por até 24 h. Depois disso passa a
 * contar como contato feito: a pessoa não fica travada para sempre e a cota continua respeitada.
 */
export const PRAZO_PENDENCIA_MS = 24 * 3_600_000;
export const NOME_HISTORICO_CANAIS = "canais.contatos";
export interface HistoricoContato extends ContatoAtivo {
  chave: string;
  pendente?: boolean;
}
export interface HistoricoCanais {
  listar(tenantId: string, pessoas: string[]): Promise<HistoricoContato[]>;
}
export interface PedidoContato {
  pessoaId: string;
  empresaId: string;
  chave: string;
  canal: string;
}
export interface ResultadoContato {
  permitido: boolean;
  motivo?: string;
  liberadoEm?: Date;
  estado?: "reservado" | "confirmado" | "cancelado";
}
export interface ServicoContatos {
  consultar(tenantId: string, pessoaId: string): Promise<ResultadoContato>;
  reservar(tenantId: string, pedido: PedidoContato): Promise<ResultadoContato>;
  confirmar(tenantId: string, chave: string): Promise<void>;
  cancelar(tenantId: string, chave: string): Promise<void>;
}
export const entradaContato = z.object({
  pessoaId: z.string().uuid(),
  empresaId: z.string().uuid(),
  chave: z.string().min(8).max(180),
  canal: z.string().min(2).max(40),
});

/** Único diário de reservas do grupo. Trava por pessoa canônica, sem rede dentro da transação. */
export function criarServicoContatos(db: Banco, servicos: RegistroServicos, agora = () => new Date()): ServicoContatos {
  async function identidade(t: string, p: string) {
    const r = servicos.existe(NOME_SERVICO_IDENTIDADE)
      ? await servicos.obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE).resolver(t, p)
      : null;
    return r ?? { pessoaId: p, aliases: [p] };
  }
  async function decidir(t: string, pessoaId: string, pedido?: PedidoContato): Promise<ResultadoContato> {
    const pessoa = await identidade(t, pessoaId);
    const registrosFicha = servicos.existe("crm.fichas.contatos")
      ? await servicos.obter<HistoricoCanais>("crm.fichas.contatos").listar(t, pessoa.aliases)
      : [];
    const externo = servicos.existe(NOME_HISTORICO_CANAIS)
      ? await servicos.obter<HistoricoCanais>(NOME_HISTORICO_CANAIS).listar(t, pessoa.aliases)
      : [];
    externo.push(...registrosFicha);
    return comTenant(db, t, async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`crm:contato:${t}:${pessoa.pessoaId}`},0))`);
      const [anterior] = pedido
        ? await tx.select().from(reservasContato).where(eq(reservasContato.chave, pedido.chave))
        : [];
      if (
        anterior &&
        (anterior.empresaId !== pedido!.empresaId ||
          !pessoa.aliases.includes(anterior.pessoaId) ||
          anterior.canal !== pedido!.canal)
      )
        throw new Error("Chave de contato já utilizada por outra pessoa, empresa ou canal.");
      if (anterior?.estado === "confirmado") return { permitido: true, estado: "confirmado" };
      const reservas = await tx.select().from(reservasContato).where(inArray(reservasContato.pessoaId, pessoa.aliases));
      const antigas = await tx
        .select()
        .from(atividades)
        .where(and(inArray(atividades.pessoaId, pessoa.aliases), eq(atividades.ativa, true)));
      const confirmadosExternos = externo.filter((r) => !r.pendente);
      const chavesConfirmadasExternas = new Set(confirmadosExternos.map((r) => r.chave));
      const chaves = new Set(reservas.filter((r) => !chavesConfirmadasExternas.has(r.chave)).map((r) => r.chave));
      const outras = reservas.filter(
        (r) => r.chave !== pedido?.chave && r.estado !== "cancelado" && !chavesConfirmadasExternas.has(r.chave),
      );
      if (pedido && chavesConfirmadasExternas.has(pedido.chave)) return { permitido: true, estado: "confirmado" };
      const externos = externo.filter((r) => r.chave !== pedido?.chave && !chaves.has(r.chave));
      const recente = (r: { ocorridaEm: Date | string }) =>
        agora().getTime() - new Date(r.ocorridaEm).getTime() < PRAZO_PENDENCIA_MS;
      if (outras.some((r) => r.estado === "reservado" && recente(r)) || externos.some((r) => r.pendente && recente(r)))
        return {
          permitido: false,
          motivo: "Existe contato reservado ou com resultado incerto no grupo. Concilie antes de outra abordagem.",
        };
      const historico = [...outras, ...antigas, ...externos].map((r) => ({
        pessoaId: pessoa.pessoaId,
        empresaId: r.empresaId,
        ocorridaEm: new Date(r.ocorridaEm),
      }));
      const decisao = respeitaLimiteContato(historico, pessoa.pessoaId, agora());
      if (!decisao.permitido || !pedido) return decisao;
      if (anterior)
        await tx
          .update(reservasContato)
          .set({ estado: "reservado", ocorridaEm: agora(), atualizadoEm: agora() })
          .where(eq(reservasContato.id, anterior.id));
      else
        await tx.insert(reservasContato).values({
          tenantId: t,
          ...pedido,
          pessoaId: pessoa.pessoaId,
          estado: "reservado",
          ocorridaEm: agora(),
          atualizadoEm: agora(),
        });
      return { permitido: true, estado: "reservado" };
    });
  }
  async function concluir(t: string, chave: string, estado: "confirmado" | "cancelado") {
    const [registro] = await comTenant(db, t, (tx) =>
      tx.select().from(reservasContato).where(eq(reservasContato.chave, chave)),
    );
    // Envios anteriores à migração permanecem no histórico do módulo de origem.
    if (!registro && chave.startsWith("canais:")) return;
    if (!registro) throw new Error("Reserva de contato não encontrada.");
    // Nada a mudar: evita resolver identidade e travar a pessoa à toa (recuperação chama isso com frequência).
    if (registro.estado === "confirmado" || registro.estado === estado) return;
    // Trava pela pessoa canônica de agora: após unificar cadastros, reserva e confirmação disputam a mesma chave.
    const pessoa = await identidade(t, registro.pessoaId);
    await comTenant(db, t, async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`crm:contato:${t}:${pessoa.pessoaId}`},0))`);
      const [atual] = await tx.select().from(reservasContato).where(eq(reservasContato.chave, chave));
      if (!atual) return;
      // Confirmação tardia prevalece sobre cancelamento; confirmação nunca é apagada.
      await tx
        .update(reservasContato)
        .set({ estado, atualizadoEm: agora(), ...(estado === "confirmado" ? { ocorridaEm: agora() } : {}) })
        .where(and(eq(reservasContato.id, atual.id), sql`${reservasContato.estado} <> 'confirmado'`));
    });
  }
  return {
    consultar: (t, p) => decidir(t, p),
    reservar: (t, p) => {
      const d = entradaContato.parse(p);
      return decidir(t, d.pessoaId, d);
    },
    confirmar: (t, chave) => concluir(t, chave, "confirmado"),
    cancelar: (t, chave) => concluir(t, chave, "cancelado"),
  };
}
