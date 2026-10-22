# Pesquisa — 22/10/2026
- Inter: https://developers.inter.co/docs/introducao/nossas-apis — cobrança, pagamentos e extrato exigem chaves e certificados; não implica API de concessão.
- Celcoin: https://developers.celcoin.com.br/reference/cel-credit-simulacoes-de-credito — preview por produto, IOF, desembolso, vencimento e custos; não basta taxa e prazo.
- Autenticação Celcoin: https://developers.celcoin.com.br/reference/autenticacao-1 — atualização de 15/10/2026 exige V5, mTLS e validação de IP; contrato precisa ser homologado antes de ativar.
- FitBank: https://dev.fitbank.com.br/openapi/ — SCD tem contrato próprio.
- Mercado Pago: https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api-payments/get-payment/get — consulta autenticada de pagamento.
- Git público avaliado: https://github.com/pericles-luz/inter-pix (MIT), Go/Pix; não adotado porque não implementa originação de crédito e adicionaria runtime desnecessário. Nenhum código de terceiros copiado.
Decisão: implementar recebimentos Mercado Pago em contrato existente e automação interna verificável; não inventar integração bancária de crédito com documentação/credenciais ausentes.
