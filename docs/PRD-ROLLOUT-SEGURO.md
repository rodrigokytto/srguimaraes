# Rollout seguro em PRD

## Estado atual

A branch de entrega não deve ser publicada diretamente em produção. O manifesto existente `infra/gcp/cloudbuild-deploy.yaml` é do ambiente de teste Casa Nova e direciona `casanova-teste` para `LATEST=100`. Este procedimento novo é separado para não alterar o fluxo de teste já existente.

Antes de usar PRD, confirme no Console/GCP, com a conta corporativa autorizada:

- projeto GCP;
- nome exato do serviço PRD;
- região canônica;
- repositório Artifact Registry;
- domínio público e serviço que recebe o domínio;
- banco Cloud SQL e instância;
- conta de serviço do Cloud Run;
- secrets existentes e suas versões;
- revisão que atualmente recebe tráfego;
- backup recente e restauração ensaiada.

Não copie variáveis do teste para PRD. Em particular, PRD não deve herdar `IMOB_NAO_INDEXAR=1`, senha de teste ou `SITE_URL_PUBLICA` do piloto.

## Fase 1 — migrations controladas

Antes do canário, faça backup verificável e execute o job separado, com o banco e a conta de serviço confirmados:

```bash
gcloud builds submit . \
  --config=infra/gcp/cloudbuild-prd-migrate.yaml \
  --substitutions=_REGIAO=REGIAO_CONFIRMADA,_SERVICO=SERVICO_PRD,_REPOSITORIO_AR=imob-facil,_BANCO_SECRET=SECRET_DATABASE_URL,_CONTA_SERVICO=CONTA_RUN
```

O job aplica as migrations com lock advisory e checksum, sem promover revisão ou alterar tráfego. Se falhar, interrompa o rollout e restaure o backup somente conforme o procedimento aprovado; não apague a tabela de controle.

## Fase 2 — canário sem tráfego

Use `infra/gcp/cloudbuild-prd-canary.yaml` com substitutions explícitas, depois que a Fase 1 terminar:

```bash
gcloud builds submit . \
  --config=infra/gcp/cloudbuild-prd-canary.yaml \
  --substitutions=_REGIAO=REGIAO_CONFIRMADA,_SERVICO=SERVICO_PRD,_REPOSITORIO_AR=imob-facil
```

O manifesto faz build e push da imagem, publica a revisão com `--no-traffic`, atribui uma tag de canário, desabilita migrations automáticas nessa revisão e executa o health check. As migrations ficam fora do boot para que duas revisões não alterem o banco durante o canário. Se o smoke falhar, a revisão permanece sem tráfego e o serviço atual continua atendendo.

## Fase 3 — validação antes da promoção

Na URL da tag de canário, valide pelo menos:

1. `/saude` retorna `ok: true` e os módulos esperados.
2. `/` retorna HTML 200 e carrega o bundle atual.
3. `/manus-routes.json`, `/robots.txt` e `/sitemap.xml` têm o conteúdo esperado para PRD.
4. Login do painel com uma conta de teste autorizada.
5. Leitura do acervo e uma operação transacional não destrutiva no Postgres.
6. Isolamento de tenant/empresa e acesso negado para sessão sem permissão.
7. `/agentes/ferramentas` contém apenas ferramentas esperadas.
8. Logs não mostram erro de migration, RLS, secrets, banco, 5xx ou timeout.

Não emita nota fiscal, não cobre, não envie WhatsApp e não altere dados reais durante o smoke.

## Fase 4 — promoção por revisão exata

Só depois da aprovação operacional, use `infra/gcp/cloudbuild-prd-promote.yaml` informando o nome exato da revisão pronta:

```bash
gcloud builds submit . \
  --config=infra/gcp/cloudbuild-prd-promote.yaml \
  --substitutions=_REGIAO=REGIAO_CONFIRMADA,_SERVICO=SERVICO_PRD,_REVISAO=REVISAO_CANARIO
```

O manifesto exige que a revisão esteja `Ready=True` e usa `--to-revisions=REVISAO=100`. Ele não usa `LATEST`, não exclui revisões e não altera a configuração do banco.

Para rollout gradual, execute o update de tráfego fora deste manifesto com percentuais aprovados e observação de erros entre cada etapa. Não promova 100% enquanto o health check, o login e as métricas não estiverem estáveis.

## Rollback

O rollback usa o mesmo manifesto de promoção, apontando para a revisão anterior conhecida como saudável:

```bash
gcloud builds submit . \
  --config=infra/gcp/cloudbuild-prd-promote.yaml \
  --substitutions=_REGIAO=REGIAO_CONFIRMADA,_SERVICO=SERVICO_PRD,_REVISAO=REVISAO_ANTERIOR_SAUDAVEL
```

O rollback de aplicação não desfaz migrations. Se a revisão nova tiver alterado schema, o retorno só é seguro quando a alteração for backward-compatible; caso contrário, aplicar um forward-fix versionado. Nunca apagar tabela, coluna, imagem, revisão, secret ou banco como tentativa de rollback.

## Critérios de abortar

Interrompa antes da promoção se houver qualquer um destes sinais: alvo/região não confirmados, domínio apontando para serviço diferente do auditado, `IMOB_REPOSITORIO` ausente em PRD, `DATABASE_URL` não proveniente do Secret Manager, `IMOB_NAO_INDEXAR=1`, migration sem checksum/lock, falha de RLS, login quebrado, erro 5xx, timeout, ausência de backup restaurável ou diferença de conteúdo entre canário e configuração aprovada.
