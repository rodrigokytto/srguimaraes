/** Alteração operacional explícita, restrita ao endereço principal aprovado da Guimarães. */
export const URL_PRINCIPAL = "https://nossaguimaraes.kytto.com.br";
interface Consulta {
  query(sql: string, valores?: string[]): Promise<{ rows: unknown[] }>;
}
export async function atualizarUrlPublica(db: Consulta) {
  // Uma única instrução: trava a linha e modifica apenas a chave, sem sobrescrever marca, contatos ou tokens.
  const r = await db.query(
    `update imobiliaria.site set config=jsonb_set(config,'{urlPublica}',to_jsonb($1::text)), atualizado_em=now()
     where chave='guimaraes' and tenant_id='00000000-0000-4000-8000-000000000001'
       and empresa_id='00000000-0000-4000-8000-0000000000c1'
       and config->>'urlPublica' in ('https://guimaraes.kytto.com.br',$1)
     returning chave`,
    [URL_PRINCIPAL],
  );
  if (r.rows.length !== 1)
    throw new Error("Endereço atual não autorizado ou site ausente; nenhuma configuração substituída.");
}
