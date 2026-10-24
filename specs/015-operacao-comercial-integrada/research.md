# Pesquisa e decisões
- Reutilizar tabelas CRM, não criar um segundo CRM genérico: evita divergência de agenda e relatórios.
- Criar serviço único de decisão de consentimentos em Core, consultando C360 ao vivo por contrato: revogação não depende de consistência eventual.
- Negativa/revogação mais recente prevalece; empate restritivo; marketing próprio requer escopo de empresa nas novas concessões.
- Cota consumida/reservada no CRM com trava por pessoa, não duas consultas independentes de contagens.
- Reserva sem confirmação permanece bloqueadora; retries da mesma chave não contam duas vezes. Envio já confirmado não é repetido.
- Lock SQL documentado pela API existente Drizzle; PGlite valida lógica e RLS, não múltiplos processos PostgreSQL.
