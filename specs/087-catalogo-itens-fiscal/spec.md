# Catálogo persistente de produtos, materiais e serviços

Solicitação de Rodrigo em 18/11/2026 para `/plataforma/erp?area=loja_online&tab=catalogo_produtos`.

O botão Novo Item deve abrir formulário, não apenas emitir toast. Produto, material e serviço possuem identificação, SKU único, descrição, categoria, marca, fabricante, modelo, referência, características, dados comerciais e logísticos, fornecedor, unidades e informações específicas de serviço. Salvar depende de confirmação do servidor; cancelar não grava. Consultar, editar, inativar e excluir devem refletir o cadastro persistente, com erro explícito em caso de falha.

Duplicar abre um novo cadastro ainda não salvo para modificar características, marcas e outros dados. A cópia preserva parâmetros úteis, mas não identidade, SKU/GTIN, saldos, aprovação fiscal nem publicação. Excluir exige confirmação e mantém histórico por exclusão lógica. Saldo de estoque não pode ser sobrescrito pelo formulário do item.

O cadastro inclui parâmetros fiscais próprios de mercadoria e de serviço, impostos e retenções, unidade tributável e conversão, IBS/CBS e classificação tributária. Campos ausentes não viram códigos ou alíquotas inventados. Pendências são visíveis e a revisão contábil é explícita. A autorização da nota depende do emitente, regime, operação, data, tabelas oficiais e emissor homologado; este cadastro não realiza emissão.

A sessão resolve tenant e empresa operacional reais. Não é permitido escolher empresa arbitrária pelo payload, gravar no consolidado nem acessar item de outro tenant. A API controla versão concorrente, unicidade e auditoria em transação. A loja recebe somente itens ativos explicitamente publicados e projeção comercial sem custo ou dados fiscais privados; o PDV utiliza itens de mercadoria explicitamente disponibilizados e não simula autorização SEFAZ.

Entrega por PR, CI e revisão humana. Não fazer self-merge ou publicar automaticamente. Testes usam dados fictícios e infraestrutura local, sem movimentações de produção.
