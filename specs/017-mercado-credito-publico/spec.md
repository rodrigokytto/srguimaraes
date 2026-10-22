# Mercado de crédito público
## Objetivo
A equipe financeira consulta taxas por instituição sem convênio, credenciais ou envio de dados de clientes.
## Cenários e requisitos
- Selecionar crédito pessoal prefixado ou financiamento imobiliário separado por mercado/regulado e prefixado/TR/IPCA.
- Exibir instituição, taxa mensal e anual, período, fonte e momento de consulta.
- Comparar somente registros da mesma modalidade e período mais recente, nunca como oferta, CET ou aprovação.
- Recusar fonte indisponível, resposta inválida, período futuro ou com mais de 90 dias; não inventar taxas.
- Não expor consulta sem autenticação e permissão financeira.
- Home equity permanece sem referência específica nesta fonte; não substituir por aquisição de imóvel.
## Critérios de sucesso
Consulta real sem credenciais; testes cobrem filtros, período e respostas incompatíveis; nenhuma proposta ou transação criada.
