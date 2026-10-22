# Contratos
POST /api/gestao-portal/credito/emprestimos/analisar: entrada financeira estrita, exige portal.financeiro, somente leitura.
GET /api/gestao-portal/credito/:id/diagnostico: escopo financeiro, usa dossiê persistido, retorna versão/plano e restrições de encaminhamento.
Mercado Pago: GET https://api.mercadopago.com/v1/payments/{id}, Bearer, redirect:error e timeout; sem criação de operação.

POST /api/gestao-portal/credito/:id/emprestimos/analisar: somente premissas (taxaMensal, prazoMeses, custosFinanciadosCentavos); valores financeiros vêm do dossiê, retorna versão. Entrada zero obrigatória para modalidades sem garantia. Simulação imobiliária rejeita essas modalidades.
