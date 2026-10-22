# Auditoria inicial de PRD — 22/10/2026

## Evidências públicas observadas

- `https://casanova.kytto.com.br/saude` respondeu HTTP 200 com `ok: true`, módulos `core`, `pessoas`, `crm`, `ia`, `imobiliaria`, `dados`, `fiscal`, `integracoes`, `otica`, `construtora` e `automacao`, além de `ferramentasAgente: 11`.
- `https://casanova.kytto.com.br/` respondeu HTML 200 do site Casa Nova, com título `Casa Nova Imóveis · Tangará da Serra` e bundle `index-K2UMleoN.js`.
- O domínio público retornou o header `x-robots-tag: noindex, nofollow` e `robots.txt` com `Disallow: /`. Isso é adequado para teste, mas precisa de decisão explícita antes de tratar o domínio como PRD indexável.
- Em uma leitura inicial, `/manus-routes.json` respondeu 404; depois a raiz e os endpoints passaram a responder 200. Revalidar em canário e no domínio final antes da promoção.

Fontes públicas: [Casa Nova](https://casanova.kytto.com.br/), [saúde](https://casanova.kytto.com.br/saude), [robots](https://casanova.kytto.com.br/robots.txt), [manifesto](https://casanova.kytto.com.br/manus-routes.json).

## Evidências do Console GCP

- O serviço auditado anteriormente foi `casanova-teste` em `us-central1`, com domínio canônico de Cloud Run `casanova-teste-108835006988.us-central1.run.app`.
- A revisão final do teste recebeu 100% do tráfego depois de uma operação manual no Console. O pipeline anterior também usava `--to-revisions=LATEST=100`.
- O Console solicitou nova confirmação de identidade. A conta UISA `rodrigo.goncalves@uisa.com.br` ficou selecionada, mas a verificação forte do Google não foi concluída nesta etapa; portanto o serviço PRD, a região PRD e a revisão atual de PRD ainda não foram comprovados.

Fonte de administração: [Cloud Run do projeto](https://console.cloud.google.com/run?project=avd-uisa-sistema-vision).

## Decisão

Não promover diretamente para PRD enquanto o alvo, a configuração real do serviço e o backup restaurável não estiverem confirmados. A revisão preparada usa canário sem tráfego e promoção/rollback por revisão exata nos manifests `infra/gcp/cloudbuild-prd-canary.yaml` e `infra/gcp/cloudbuild-prd-promote.yaml`.

## Rechecagem de continuidade — 22/10/2026

- `nossacasa.kytto.com.br` e `casanova.kytto.com.br` resolveram para o mesmo endereço IPv4 observado (`142.250.31.121`) e produziram o mesmo corpo na raiz (SHA-256 `e674dee03313702933561574976f884f8a8bd9755e54a106e833f861cbc7a5a9`).
- Os dois domínios responderam HTTP 200 em `/saude`, com `ok: true`, os 11 módulos e `ferramentasAgente: 11`.
- Os dois domínios ainda retornam `x-robots-tag: noindex, nofollow` e `robots.txt` com `Disallow: /`, evidência compatível com piloto/homologação, não com PRD indexável.
- A busca no código e nos repositórios selecionados não localizou serviço `casanova-prd`, domínio PRD ou manifesto de produção do Imob_facil. O único alvo explicitamente documentado continua sendo `casanova-teste`.
- A sessão do Console GCP continua no desafio de chave de acesso, portanto não foi possível confirmar nome do serviço PRD, região, revisão atual, secrets, Cloud SQL, backup/restauração ou tráfego.

**Decisão:** não executar `cloudbuild-prd-canary.yaml` nem promoção enquanto o serviço PRD real e sua configuração não forem identificados. Publicar no destino atualmente resolvido alteraria o piloto e violaria o runbook de rollout seguro.
