# Especificação: crédito multimodal e automação assistida

**Branch**: codex/credito-multimodal-20261022 · **Data**: 2026-10-22 · **Status**: aprovado para implementação

## Cenários de usuário e testes

### US1 — Simular empréstimos (P1)
A equipe calcula empréstimo pessoal, capital de giro e consignado sem cadastrar cliente nem transmitir dados pessoais. Informa valor líquido, juros mensais, prazo e custos financiados. Recebe parcela Price, total, taxa anual equivalente, margem e cenários de renda e juros.
Aceite: R$ 12 mil sem juros em 12 meses resulta em R$ 1 mil; custos financiados aumentam o principal; parcela incompatível gera ajuste quantificado. Consignado exige conferência da margem pela instituição.

### US2 — Automatizar a preparação (P1)
Ao selecionar dossiê, a equipe recebe automaticamente diagnóstico de pendências e próxima ação, sem mudar aprovação. Produtos incluem empréstimo pessoal, capital de giro e consignado; documentação do bem é dispensada apenas para modalidades sem garantia, com evidência auditada no cadastro.
Aceite: documentos pendentes impedem encaminhamento sugerido; aprovação mantém revisão independente; dossiês encerrados não são reabertos.

### US3 — Conectar recebimentos (P2)
A equipe vincula pagamentos Mercado Pago e consulta a liquidação confirmada, além do Asaas existente. Conexão configurada não equivale a homologação bancária ou concessão de crédito.
Aceite: provedor, ambiente, valor, vencimento e cliente precisam coincidir; estorno parcial e estado desconhecido exigem conferência; redirecionamentos não recebem credenciais.

## Requisitos funcionais
FR1 Valores em centavos, limites explícitos e dados estritos. FR2 Separar juros mensais de anuais e não apresentar taxa aproximada como CET. FR3 Análises não concedem ou recusam crédito. FR4 Consultas financeiras exigem permissão e isolamento de empresa/tenant. FR5 Nenhum segredo no navegador. FR6 Preservar versões e revisão independente. FR7 Novas modalidades usam a fila e o histórico existentes. FR8 Mostrar exigências de convênio e homologação dos conectores de crédito pesquisados.

## Entidades
Simulação de empréstimo transitória; dossiê existente com novas modalidades; conexão bancária existente; diagnóstico transitório por versão do dossiê.

## Casos extremos
Juros zero, orçamento esgotado, custos muito altos, datas inconsistentes, pagamento parcial/estorno parcial, respostas divergentes, token ausente, conexão de outro tenant e edição durante requisição.

## Critérios de sucesso
100% das simulações exibem natureza estimativa e custos; todas as ações continuam separando pré-análise de concessão; nenhuma requisição sem permissão obtém dados financeiros; jornada completa disponível em computador e celular.

## Premissas e dependências
Credenciais e contratos serão cadastrados pelo titular posteriormente. Não executar concessões, desembolsos nem consultas reais de clientes nesta entrega. Integrações de crédito Celcoin/FitBank dependem de onboarding e contrato técnico vigente. Esta entrega implementa cálculo e preparo automático, modalidades e consulta/conciliação Mercado Pago; originação bancária fica explicitamente indisponível até homologação, sem simular resposta de aprovação.
