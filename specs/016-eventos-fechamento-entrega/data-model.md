# Dados
- imobiliaria.evento_pedido: tenant_id, id textual, empresa_id, evento JSONB, entregue boolean.
- RegistroOutbox: consumidores esperados e consumidoresConfirmados opcionais para compatibilidade.
- Cliente portal: pessoaId opcional, vínculo canônico explícito.
- Contrato portal: confirmação com data/evidência/autor; publicado sem confirmação não é assinado.
- Cobrança portal: classificação opcional comissao/taxa/terceiros; ausência não conta receita.
- crm.fechamento: tenant_id, oportunidade_id único, empresa_id, contrato_id único por empresa, autor, criado_em.
