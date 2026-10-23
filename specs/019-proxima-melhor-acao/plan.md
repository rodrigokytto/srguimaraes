# Plano

Módulos participantes: pessoas,crm,imobiliaria,portal,otica,canais,ia. Consumir contratos existentes; não consultar tabelas alheias. Modelar estado e idempotência no módulo responsável, com RLS forçado e migration nova somente se necessária. Nenhuma alteração em migration aplicada.

Desenvolver primeiro regra determinística e testes de fronteira, depois serviço autorizado, fila persistente e interface. IA permanece opcional, rastreada e avaliada contra exemplos fictícios, sem incluir dado restrito. Instrumentar métricas agregadas com janela e denominador; liberar por empresa com capacidade de desabilitar e conservar histórico.

Validar Postgres real com papel restrito, isolamento entre tenants, reentrega, revogação concorrente, falha externa, limites de contato e acesso sem permissão. Homologar desktop/celular antes de candidata sem tráfego e promoção exata com backup e reversão.

## Implementação desta iteração

Fila persistida em crm.registro, migration nova 0002; decisão idempotente com versão esperada, responsável, trilha e pausa por empresa. Fontes declaradas da imobiliária, Ótica, Construtora e Leilões; falha de fonte conserva o snapshot anterior e bloqueia decisão/contato até revalidação. Atualização por eventos e reconciliação horária. A tela Hoje preserva a fila operacional anterior, permite selecionar empresa/vendedor e preparar o atendimento oficial sem enviar mensagem. Consentimento e template são rechecados antes da entrega; reserva de contato serializada por tenant. A/B e indicadores de resultado comercial não são apresentados como evidência de eficácia antes de coleta real.
