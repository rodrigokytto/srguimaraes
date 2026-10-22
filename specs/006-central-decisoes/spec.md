# Central de decisões operacionais

## Pedido e objetivo
Evoluir a tela Hoje preservando módulos e frente paralela. Tornar os dados acionáveis, inspirado nas jornadas documentadas de Kenlo, Follow Up Boss e Palantir. Esta etapa entrega prioridades determinísticas, não previsão de conversão nem atendimento externo automático.

## Cenários e aceite
1. Equipe vê pedidos novos além de duas horas antes dos novos recentes, com evidência temporal e responsável cadastrado ou “Sem responsável”.
2. Proposta sem atualização há 48 horas e visita ainda não confirmada recebem ação contextual. Um pedido gera apenas uma prioridade principal.
3. Pedidos ganhos/perdidos não entram. Sem pendências, mostrar estado vazio sem criar dados fictícios.
4. Filtros por urgência e atribuição não alteram registros. A ação abre o pedido existente pelo ID, sem dados pessoais na URL.
5. Dados isolados por tenant/empresa; fila exige leitura de leads. Contas sem essa permissão recebem indicação de acesso restrito, sem contagem nem prioridades.
6. A fila informa horário de cálculo, quantidade total e limite de exibição. Não usa LLM, não envia contato nem altera status.

## Entidade derivada
Prioridade: pedido, protocolo, regra, urgência, motivo, evidência, referência temporal, responsável e ação recomendada. Sem persistência nova.

## Limites
Prazos de 2h e 48h são regras operacionais desta versão, corridas e não horário comercial; não representam contrato de SLA. Atualização do cadastro não comprova conversa. Visita é preferência do cliente, não horário confirmado. Resultado comercial só pode ser medido após registrar eventos reais.
