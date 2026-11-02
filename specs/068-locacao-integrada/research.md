# Pesquisa e decisões

A inspeção local encontrou contratos, cobrança interna, conciliação, adaptadores Asaas/MP, assinatura própria e cálculo de repasse. Não há evidência de ativação dessas integrações em produção. Evitar outro cadastro financeiro paralelo.

Decisão: competências geradas manualmente após prévia; sem cron, juros, reajuste ou proporcionalidade inferidos. Chave por contrato/competência; comparação do conteúdo existente impede duplicação e divergência. Transação por tenant protege lote e concorrência. Revisão do contrato protege contra prévia obsoleta.

Conta digital depende de parceiro contratado; pergunta ao usuário pendente, mas isso não impede US1 interna. Banco Central: https://www.bcb.gov.br/estabilidadefinanceira/instituicaopagamento .
DIMOB requer operações e valores mensais rastreáveis; não implementar leiaute antes da definição fiscal do exercício. Receita: https://www.gov.br/pt-br/servicos/declarar-atividades-imobiliarias . Exportação não comprova transmissão.
Preços e rankings do anexo não verificados; manter como proposta, sem alteração da tabela comercial.

Usuário informou Mercado Pago, InfinitePay e outros como parceiros existentes. Serviços contratados e habilitados ainda não confirmados. Documentação oficial consultada em 02/11/2026: Mercado Pago oferece meios Pix/boleto no Checkout, mas código local atual é consulta; InfinitePay documenta link de checkout e confirmação por payment_check. Não deduzir suporte a boleto, conta de terceiros ou repasse automático apenas da existência de checkout.
https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/introduction
https://www.infinitepay.io/checkout-documentacao

## Matriz da auditoria local

| Item | Base existente | Lacuna identificada |
| --- | --- | --- |
| Contrato | mod-portal/index.ts: revisão, versões e confirmação | vínculo operacional ao dossiê, imóvel e proprietários |
| Boleto/Pix | mod-portal/bancos.ts e emissao.ts: Asaas emite; Mercado Pago consulta | ampliar parceiro escolhido e homologar acesso real |
| Repasse | mod-imobiliaria/repasse.ts: cálculo conservando centavos | fechamento por competência e execução pelo parceiro |
| Conta digital | conexões bancárias e referências de credencial | abertura, KYC, saldo e transferência não encontrados |
| Garantia | mod-documentos/dossie.ts: modalidade declarada | documentos, vigência, contratação e acompanhamento |
| Assinatura | mod-documentos/assinatura-servico.ts: envelope e evidências | ligar resultado/versionamento ao contrato operacional |
| DIMOB | implementação não encontrada em apps/packages | apuração, leiaute, validação e recibo |
| Recorrência | cálculos isolados em mod-imobiliaria/locacao.ts | nova parcela US1 conecta contrato e competências |

Código encontrado não prova habilitação em produção. Auditoria somente leitura; nenhum dado real consultado para afirmar cobertura.
