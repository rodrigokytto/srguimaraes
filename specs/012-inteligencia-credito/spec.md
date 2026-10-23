# Mesa de crédito: inteligência explicável

## Objetivo
Responder o que impede a operação de caber no orçamento e qual ajuste mensurável resolve a limitação. A mesa atual apenas organiza registros; esta entrega adiciona análise calculada, cenários de imprevistos e um plano documental, com revisão humana.

## Histórias e aceite
- US1 (P1): mesmo sem clientes, o analista informa valores e premissas e compara SAC e Price. Vê primeira/última parcela, juros, folga mensal, renda mínima e entrada adicional necessária. Os valores exibidos devem ser reproduzíveis em centavos.
- US2 (P1): ao selecionar um dossiê, a análise usa os dados gravados e mostra documentos pendentes, prazo e próxima ação. A análise é inválida para outra empresa ou tenant; mudanças no dossiê invalidam o resultado exibido.
- US3 (P2): o analista testa queda de renda e aumento da taxa e vê seu efeito no orçamento, sem criar proposta, mudar o dossiê ou executar concessão.

## Requisitos
Comparar dois sistemas e três cenários (base, queda de renda, taxa maior). Explicar cada indicador e as exclusões do cálculo. Não inventar taxas de bancos, CET, conexão externa, probabilidade de aprovação, leitura de PDF ou inteligência generativa. Não usar atributos protegidos ou dados de saúde. Informar premissas e versão do motor. O plano de ação considera documentos dispensados como pontos de conferência, não como prova. Dossiês encerrados não recebem recomendação de reabertura. Nenhuma análise decide concessão.

## Sucesso
Em uma única tela, obter duas alternativas, três cenários e ajustes de renda/entrada verificáveis. Interface funcional em computador e celular. Testes exigidos para juros zero, limites, cenários desfavoráveis, isolamento e navegação. Sem regressão dos fluxos publicados do Claude.

## Premissas e limites
Taxas e limite de comprometimento são hipóteses informadas pelo analista, não políticas dos bancos. Sem seguros, correção e tarifas recorrentes; custos iniciais são exibidos separadamente. Uma renda maior deve representar renda comprovável, não fabricação de documentos. Documentos são avaliados pelo estado de conferência, sem extração do conteúdo. A pesquisa não sustenta alegação de exclusividade mundial.
