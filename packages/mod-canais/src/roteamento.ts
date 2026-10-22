/**
 * Roteamento do webhook: a Meta manda só o phone_number_id; aqui se descobre o tenant dono do número.
 * Guarda apenas número técnico → tenant/canal (sem dado pessoal, sem segredo).
 */
import { type Banco, comTenant } from "@plataforma/db";
import { sql } from "drizzle-orm";

export interface Roteamento {
  tenantDoNumero(phoneNumberId: string): Promise<{ tenantId: string; canalId: string } | null>;
  registrar(tenantId: string, phoneNumberId: string, canalId: string): Promise<void>;
}

export class RoteamentoMemoria implements Roteamento {
  private readonly mapa = new Map<string, { tenantId: string; canalId: string }>();
  async tenantDoNumero(phoneNumberId: string) {
    return this.mapa.get(phoneNumberId) ?? null;
  }
  async registrar(tenantId: string, phoneNumberId: string, canalId: string) {
    const atual = this.mapa.get(phoneNumberId);
    if (atual && atual.tenantId !== tenantId) throw new Error("Número já cadastrado em outra instalação.");
    // Um canal que trocou de número deixa de receber pelo número antigo.
    for (const [numero, r] of this.mapa)
      if (r.canalId === canalId && numero !== phoneNumberId) this.mapa.delete(numero);
    this.mapa.set(phoneNumberId, { tenantId, canalId });
  }
}

export class RoteamentoPostgres implements Roteamento {
  private readonly banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }
  async tenantDoNumero(phoneNumberId: string) {
    return this.banco.transaction(async (tx) => {
      // Só nesta transação a política de leitura do webhook vale; a consulta filtra pelo número recebido.
      await tx.execute(sql`select set_config('app.canais_roteamento', 'webhook', true)`);
      const r = await tx.execute(
        sql`select tenant_id, canal_id from canais.roteamento where phone_number_id = ${phoneNumberId}`,
      );
      const l = r.rows[0] as { tenant_id: string; canal_id: string } | undefined;
      return l ? { tenantId: String(l.tenant_id), canalId: String(l.canal_id) } : null;
    });
  }
  async registrar(tenantId: string, phoneNumberId: string, canalId: string) {
    await comTenant(this.banco, tenantId, async (tx) => {
      await tx.execute(
        sql`delete from canais.roteamento where canal_id = ${canalId}::uuid and phone_number_id <> ${phoneNumberId}`,
      );
      // Número de outro tenant fica invisível (RLS): o insert não faz nada e a conferência abaixo recusa.
      await tx.execute(
        sql`insert into canais.roteamento (phone_number_id, tenant_id, canal_id) values (${phoneNumberId}, ${tenantId}::uuid, ${canalId}::uuid) on conflict (phone_number_id) do nothing`,
      );
      const r = await tx.execute(sql`select canal_id from canais.roteamento where phone_number_id = ${phoneNumberId}`);
      const atual = r.rows[0] as { canal_id: string } | undefined;
      if (!atual) throw new Error("Número já cadastrado em outra instalação.");
      if (String(atual.canal_id) !== canalId)
        await tx.execute(
          sql`update canais.roteamento set canal_id = ${canalId}::uuid, atualizado_em = now() where phone_number_id = ${phoneNumberId}`,
        );
    });
  }
}
