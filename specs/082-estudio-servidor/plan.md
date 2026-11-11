# Plano

Reutilizar registros Postgres/RLS e armazenamento privado existentes, sem migration. API registra snapshot e dispara Cloud Run Job, independente do ciclo HTTP. Executor Blender/Cycles e FFmpeg usa apenas fontes do snapshot e devolve resultados por endpoints autenticados OIDC. Estado persistente permite recuperar UI e retentar disparos via agendador. Nova produção nunca troca o arquivo aprovado antes da conclusão íntegra.

CPU isolada por execução, timeout e cota diária. Conta do executor sem acesso direto ao banco ou buckets; API limita leitura/escrita aos ativos e saídas do trabalho. Sem provedor pago fora do GCP nem geração de ambientes ausentes. Conservar fallback local quando servidor não configurado.
