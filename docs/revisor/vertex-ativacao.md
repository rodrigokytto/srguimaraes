# Revisor de PRs pelo GCP

## Estado desta entrega

O PR #25 foi integrado em `integracao-final-20261022`. Os recursos IAM exclusivos
foram aplicados e a variável `REVISOR_PR_PROVEDOR=vertex` foi configurada em 23/10/2026.
A homologação real deve ser comprovada pelo comentário do revisor e pela execução bem-sucedida
no GitHub Actions; configuração aplicada, isoladamente, não comprova a inferência.
Não muda o Cloud Run, o banco, as contas do Claude ou a imagem que atende produção.
Não requer GEMINI_API_KEY.
Substitui o PR-Agent por uma chamada REST pequena ao Vertex, sem dependências adicionais.
A configuração `.pr_agent.toml` permanece para quem optar expressamente pelo provedor antigo.

## Identidade e limites

- Projeto: `avd-uisa-sistema-vision` (`108835006988`).
- Conta nova, sem chaves: `revisor-pr-vertex@avd-uisa-sistema-vision.iam.gserviceaccount.com`.
- Pool novo: `revisor-pr`; provedor novo: `github`. A conexão existente do Claude não muda.
- Repositório ID `1428647404`, proprietário ID `247424531`.
- Tokens OIDC aceitos somente do arquivo `.github/workflows/revisor-vertex.yml`, nas branches
  `main` ou `integracao-final-20261022`, eventos `pull_request_target` ou `workflow_dispatch`.
- Papel próprio `revisorVertexPredict`: apenas `aiplatform.endpoints.predict` e
  `serviceusage.services.use`. Não concede banco, secrets, Storage, deploy ou administração.
- Token temporário: 600 segundos. Uma solicitação ao modelo por execução, até 100 arquivos,
  160 KB de diff e 4.096 tokens de saída. Não é um teto financeiro mensal; execuções são cobradas no GCP.
- Modelo `gemini-3.5-flash`, região `global`, igual ao modelo já utilizado no produto.
- O modelo recebe somente patches textuais obtidos no GitHub; não recebe credenciais do runner.
  Nomes de arquivos sensíveis e patches ausentes são omitidos e a contagem é informada.
  Esse filtro não identifica todos os segredos: segredos nunca devem ser versionados.
- Código e configurações do PR não são executados. O checkout é exclusivamente da base confiável.
  PRs de forks não são aceitos, inclusive em execução manual.
  O modelo não tem ferramentas, permissões de merge, acesso direto ao GitHub ou ao GCP.
- A saída é validada e escapada antes de publicar comentário. Não é aprovação de código.
  O token do job tem `pull-requests: write` para publicar comentários; não recebe `issues: write`.
  O script usa essa permissão exclusivamente no endpoint de comentário e não chama aprovação ou merge.
  PR alterado durante a inferência é recusado antes da publicação; uma alteração após a última
  consulta ainda é possível, por isso o comentário identifica expressamente o commit examinado.

## Aplicação do IAM pelo responsável

Comandos abaixo são a proposta concreta. Executar somente após autorizar esse escopo.
Executar uma vez; se algum recurso já existir, conferir antes de continuar, sem sobrescrever IAM.

```sh
gcloud iam service-accounts create revisor-pr-vertex --project=avd-uisa-sistema-vision --display-name='Revisor de PRs Vertex'
gcloud iam roles create revisorVertexPredict --project=avd-uisa-sistema-vision --title='Inferência do revisor de PRs' --permissions=aiplatform.endpoints.predict,serviceusage.services.use --stage=GA
gcloud projects add-iam-policy-binding avd-uisa-sistema-vision --member=serviceAccount:revisor-pr-vertex@avd-uisa-sistema-vision.iam.gserviceaccount.com --role=projects/avd-uisa-sistema-vision/roles/revisorVertexPredict --condition=None
gcloud iam workload-identity-pools create revisor-pr --project=avd-uisa-sistema-vision --location=global --display-name='Revisor PR GitHub'
gcloud iam workload-identity-pools providers create-oidc github \
  --project=avd-uisa-sistema-vision --location=global --workload-identity-pool=revisor-pr \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
  --attribute-condition="assertion.repository_id == '1428647404' && assertion.repository_owner_id == '247424531' && assertion.workflow_ref in ['rrodrigogon-byte/Imob_facil/.github/workflows/revisor-vertex.yml@refs/heads/main','rrodrigogon-byte/Imob_facil/.github/workflows/revisor-vertex.yml@refs/heads/integracao-final-20261022'] && assertion.event_name in ['pull_request_target','workflow_dispatch']"
gcloud iam service-accounts add-iam-policy-binding revisor-pr-vertex@avd-uisa-sistema-vision.iam.gserviceaccount.com \
  --project=avd-uisa-sistema-vision --role=roles/iam.workloadIdentityUser \
  --member=principalSet://iam.googleapis.com/projects/108835006988/locations/global/workloadIdentityPools/revisor-pr/attribute.repository_id/1428647404
```

## Ativação e homologação

1. Integrar os arquivos desta proposta na base confiável. O workflow precisa existir na base do PR;
   para execução manual, também precisa estar registrado na branch padrão do GitHub (`main`).
2. Aplicar e conferir os recursos IAM acima. Nenhuma variável `GCP_WIF_PROVEDOR` ou `GCP_SA_DEPLOY`
   será criada: esses nomes ativariam outros fluxos, inclusive o deploy antigo.
3. Configurar apenas a variável de Actions `REVISOR_PR_PROVEDOR=vertex`.
4. Abrir PR pequeno com dados fictícios para uma das bases autorizadas. Conferir que a revisão
   autentica pelo OIDC, faz uma chamada Vertex e publica o comentário com o SHA correto.
5. Confirmar ausência de chaves de conta de serviço, logs sem token/diff e recusa de execução de
   workflow modificado na branch do PR. Tentar um diff acima dos limites e confirmar recusa explícita.
6. Somente após esse teste declarar ativo. Os testes locais não comprovam a federação real.

## Desativação

Remover `REVISOR_PR_PROVEDOR` interrompe os dois revisores. Remover o binding do papel da conta
e desabilitar o pool `revisor-pr` revoga novas execuções. Tokens já emitidos expiram em 600 segundos.
Não alterar a identidade do Cloud Run nem o pool `github` existente.

## Referências oficiais

- [Federação para pipelines](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines).
- [Claims OIDC do GitHub](https://docs.github.com/en/actions/reference/security/oidc).
- [Autenticação temporária no GitHub Actions](https://github.com/google-github-actions/auth).
- [API de inferência do Vertex](https://cloud.google.com/vertex-ai/generative-ai/docs/model-reference/inference).
