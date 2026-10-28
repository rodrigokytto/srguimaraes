# Capacidade durante a coleta diária

Diagnóstico: Cloud Run registrou HTTP 429 por ausência de instância disponível. A revisão ativa permite uma instância e o banco é db-f1-micro sem flag personalizada de conexões. A aplicação abre três pools PostgreSQL sem teto explícito.

Aceite: limitar explicitamente os três pools da API (padrão de três conexões por pool, configurável e validado), registrar somente contagens operacionais do banco no início da produção, validar fila de concorrência com PostgreSQL real e preparar revisão candidata antes de permitir até duas instâncias. Não aumentar o banco, reiniciá-lo ou alterar segredos. Confirmar o limite real do banco antes da promoção. Preservar o agendamento diário e dados anteriores.
