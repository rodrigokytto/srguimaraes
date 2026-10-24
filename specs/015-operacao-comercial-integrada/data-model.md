# Dados
- `crm.oportunidade.pedido_id`: UUID opcional; único tenant/empresa/pedido.
- `crm.funil.entrada_site`: booleano, um funil de entrada por empresa/tenant.
- `crm.contato_reserva`: id UUID, tenant/pessoa/empresa, chave textual única tenant, canal, estado (reservado/confirmado/cancelado), ocorrido_em, atualizado_em. Sem conteúdo de mensagem.
- `core.consentimentos.empresa_id`: UUID opcional para compatibilidade; marketing próprio sem empresa não concede autorização às novas consultas com empresa.
- Decisão normalizada: finalidade, empresa, situação, base legal, instante. Identidade interna: pessoa canônica e IDs associados.

Transições: reservado→confirmado/cancelado; confirmado imutável; cancelado pode ser novamente reservado sob validação da cota. Nunca reutilizar chave com outra pessoa/empresa/canal.
