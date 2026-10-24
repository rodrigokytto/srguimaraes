# Plano
## Contexto e arquitetura
TypeScript/Drizzle/PostgreSQL existentes. Outbox de origem em imobiliaria, barramento em integracoes. SDK não importa DB. CRM usa serviço portal.fechamento. Sem nova dependência de produção. Testes Vitest/PGlite; package Python zipfile padrão, manifesto hash.
## Constituição
Domínio português, schema por módulo, comTenant/RLS, eventos/serviços para comunicação, dados sintéticos, teste antes. Documento/pacote sem segredos. Sem deploy/infra GCP/.env.
## Desenho
- SDK: assinar aceita consumidorId; módulos usam nome do módulo+tipo. Registro guarda destinatários/confirmações; entrega marca cada confirmação sob reserva atual.
- Imobiliária: criarPedidoComEvento, listarEventosPendentes, confirmarEvento. PostgreSQL grava lead e JSONB do evento com RLS na mesma transação. Memória/arquivo mantêm estrutura equivalente. Confirma origem somente após publicar; replay protegido usa mesmo envelope.
- Portal: cliente com pessoaId opcional, confirmação de contrato auditada, cobrança com classificação receita/terceiros. Serviço retorna apenas metadados financeiros/IDs.
- CRM: tabela vínculo único empresa/contrato e oportunidade; consulta dinâmica de receita pelo serviço fonte evita projeção monetária desatualizada.
## Migração
SQL aditivo da imobiliária e CRM; portal usa registros JSON compatíveis (ausência de confirmação ou classificação não representa receita). Sem alteração retroativa de contratos existentes.
## Riscos
PII no evento de lead já existente permanece no outbox protegido e exige política de retenção futura. Snapshot de destinatários só inclui consumidores ativos no primeiro despacho; backfill de consumidor novo deve ser explícito. Crash entre efeito e confirmação pode repetir efeito — consumidores precisam idempotência.
