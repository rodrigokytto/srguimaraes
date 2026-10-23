# Contratos
`portal.fechamento.obter(tenant,empresa,contrato)` → contratoId, clienteId, pessoaId, confirmado, receitaLiquidaCentavos. Sem texto contratual/contatos.
`crm.fechamento.vincular/resumo`: permissões crm.oportunidade.gravar/crm.ler, IDs validados, mesma pessoa canônica e empresa.
`RepositorioImobiliaria.criarPedidoComEvento`: retorno anterior idempotente; conflito de dados rejeitado.
`reprocessarEventosPedidos`: publicação idempotente no barramento; só confirma origem se publicação completa.
