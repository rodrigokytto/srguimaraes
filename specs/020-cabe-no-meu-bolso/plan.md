# Plano

Módulos participantes: imobiliaria,construtora,otica,portal,integracoes,crm. Consumir contratos existentes; não consultar tabelas alheias. Modelar estado e idempotência no módulo responsável, com RLS forçado e migration nova somente se necessária. Nenhuma alteração em migration aplicada.

Desenvolver primeiro regra determinística e testes de fronteira, depois serviço autorizado, fila persistente e interface. IA permanece opcional, rastreada e avaliada contra exemplos fictícios, sem incluir dado restrito. Instrumentar métricas agregadas com janela e denominador; liberar por empresa com capacidade de desabilitar e conservar histórico.

Validar Postgres real com papel restrito, isolamento entre tenants, reentrega, revogação concorrente, falha externa, limites de contato e acesso sem permissão. Homologar desktop/celular antes de candidata sem tráfego e promoção exata com backup e reversão.
