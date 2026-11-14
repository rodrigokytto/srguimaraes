# Agenda operacional Casa Nova

Substituir a demonstração da rota agenda por compromissos persistidos, sem registros de exemplo ou fallback inventado. Preservar visitas do CRM existentes. Criar, editar, cancelar com motivo, concluir e reabrir compromissos, com versão e histórico. Vincular cliente e responsável reais da empresa. Validar intervalo e conflitos do responsável; isolamento por tenant, empresa e escopo individual/equipe. Datas exibidas em America/Cuiaba. Pagamento ocorre pelo módulo financeiro existente, com suas permissões e confirmação, nunca por status da agenda.

## Validação
Testar persistência entre instâncias, ausência de exemplos, conflitos, cancelamento, concorrência, tenant/empresa e permissões. Conferir tela responsiva, navegação por teclado e erro recuperável. Nenhum cadastro de teste em produção, nenhuma transação financeira real durante QA.
