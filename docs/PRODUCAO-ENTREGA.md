# Entrega isolada e preparação de produção — 21/10/2026

Resultado atual: [imagem verificada e proposta publicada](LIBERACAO-IMAGEM-20261021.md).

Atualização da continuação: [consolidação, emissão e situação da imagem](CONTINUACAO-PRODUCAO.md). O registro abaixo documenta a primeira entrega; contagens e funcionalidades ampliadas estão no relatório mais recente.

O portal e a preparação de produção estão no checkout independente `entregas/portal-prd-20261021`. A origem `Imob_facil` permanece disponível ao Claude. Não houve push, merge, criação de recursos na nuvem, migração do banco remoto ou mudança de tráfego.

## Funcionalidades entregues

Portal individual com convite e ativação, sessão revogável, contratos, PDFs privados, cobranças, repasses, liquidações parciais/totais, estornos, cancelamento, extrato CSV, chamados com respostas e comparação SAC/Price. Gestão da equipe inclui clientes, documentos, financeiro com aprovação independente, conexões por empresa e acompanhamento de propostas de crédito com evidências.

A consulta Asaas e seu webhook autenticado conferem o pagamento no provedor antes da conciliação; a referência externa impede duplicidade. O catálogo de 12 instituições é uma lista de cobertura planejada, não 12 integrações ativas. Não há emissão automática de boleto, transferência bancária nem concessão automática de financiamento. Aprovação financeira interna não é aprovação de crédito pelo banco.

Pesquisa de 20 referências de mercado e código público: [concorrentes e GitHub](pesquisa/CONCORRENTES-PORTAL-E-BANCOS.md). A pesquisa não pretende cobrir todos os fornecedores existentes.

## Preparação técnica concluída

- Perfil explícito `AMBIENTE_IMPLANTACAO=producao`: exige Postgres para imobiliária e grupo, segredo estável, URL HTTPS e migrations previamente aplicadas. Impede seed de demonstração e armazenamento volátil do piloto.
- Runtime sem SUPERUSER/BYPASSRLS; job de permissões separado e usuário do banco criado previamente pelo operador. Migrations com lock por sessão, transações por arquivo e SHA-256; servidor apenas verifica. Instalações antigas recebem hash observado, portanto revisão histórica do SQL deve ocorrer na cópia restaurada antes da primeira adoção.
- Migrations de core/pessoas/CRM completam os schemas já usados pelos módulos. O isolamento das novas tabelas é forçado por RLS. Instalação previamente criada por outro mecanismo precisa ter seu esquema comparado antes da adoção; não se pressupõe equivalência pelo nome das tabelas.
- `/saude` para processo e `/saude/pronto` para dependências. Encerramento fecha o servidor e os pools. Configuração e acervo existentes não são regravados no início do runtime de produção.
- Executáveis compilados separados: `dist/migrar.mjs`, `dist/permissoes-banco.mjs`, `dist/bootstrap.mjs`, `dist/servidor.mjs`.
- Bootstrap explícito, transacional e idempotente preserva site e usuários existentes. Em instalação nova carrega o site/acervo Guimarães rastreado no repositório; revisar o acervo e as fotos antes de expor ao público. Não inventa CNPJ, contratos, contas bancárias ou dados legais das empresas.

## Evidência local

| Verificação | Resultado |
| --- | --- |
| `pnpm verificar` | 28 tarefas concluídas; 239 testes aprovados; tipos, arquitetura e licenças aprovados em 14 workspaces |
| Testes usuais que exigem Docker | 4 ignorados porque Docker não está disponível; não reportados como aprovados |
| `pnpm test:prd` | 4 testes adicionais com PostgreSQL 16 real, socket privado e papel restrito; 4 jornadas Playwright no computador/celular |
| Compilação | API e site compilados; executáveis testados com a disposição de arquivos da imagem |
| Bootstrap repetido | Preservou configuração e acesso; senha nova da segunda execução não substituiu o administrador existente |
| `pnpm e2e` | 6 jornadas do site estático aprovadas |
| Plano de produção | 2 testes aprovados; recusa piloto, imagem mutável, configuração incompleta e ausência de tráfego anterior |
| Biome / Knip / `git diff --check` | Aprovados nos arquivos da entrega |

Os quatro testes de produção aparecem ignorados no comando geral quando não há URL temporária; foram executados e aprovados pelo runner dedicado. O teste com PostgreSQL cobre concorrência das migrations, runtime sem DDL, reconexão, isolamento de tenant, liquidação concorrente sem duplicar e rollback/checksum. Não equivale a homologação de banco/financeira.

Docker não está instalado nesta máquina: não foi possível construir nem varrer uma imagem local. O workflow manual `preparar-producao.yml` compila, testa, constrói a imagem, executa Trivy/SBOM e envia somente a imagem para o registry configurado; não foi disparado. O CI comum também inclui o ensaio local de produção.

## Liberação preparada, ainda não executada

1. Conciliar esta entrega com o trabalho atual do Claude por revisão normal. Não substituir sua pasta nem aplicar patch à força. Base desta cópia: `cecc8f2ca13a51878895118d76b8773573ba14d7`. O manifesto de origem fica em `infra/gcp/producao/origem.json`.
2. Configurar o environment GitHub `producao` com revisão obrigatória e variáveis próprias: `GCP_PROJETO`, `GCP_REGIAO_PRODUCAO`, `GCP_REGISTRY_PRODUCAO`, `GCP_SERVICO_PRODUCAO`, `GCP_WIF_PROVEDOR_PRODUCAO`, `GCP_SA_PREPARACAO_PRODUCAO`. A conta de preparação precisa enviar imagem; não precisa alterar Cloud Run ou o banco.
3. Executar o workflow manual sobre o commit revisado. Obter digest da imagem, SBOM e resultado dos testes. Corrigir falhas da construção/varredura antes de avançar. Usar o digest `@sha256:...`, não tag variável.
4. Provisionar separadamente destino de produção privado, banco/base próprios, usuários runtime/migração e contas de serviço distintas. Cloud SQL pode exigir conectividade específica; ajustar VPC se usar apenas IP privado. Restringir acesso a segredos a cada conta. Guardar referências de versões numéricas; nunca colocar URLs com senha no Git.
5. Restaurar um backup em base isolada e ensaiar migração, permissões, inicialização/entrada, leitura dos dados e retorno da versão anterior. Confirmar retenção/PITR e medir janela de recuperação. Validar dados legais das empresas e usuários, fotos, consentimentos e cadastro inicial. O plano requer a data do teste de restauração e a declaração de revisão dos dados; essas declarações não substituem evidências do operador.
6. Copiar `infra/gcp/producao/configuracao.exemplo.json` para arquivo local de operação e preencher os campos. `servicoExistente=true` só após provisionamento privado. Capturar a distribuição exata de tráfego atual (`revisionName` + `percent`) e preencher `trafegoAnterior`. O exemplo incompleto é intencionalmente recusado.
7. Gerar o plano sem executar ações: `node scripts/preparar-producao.mjs configuracao.json output/producao/liberacao`. A pasta recebe `plano.json`, `ambiente.json` e checksum. Os comandos são arrays de argumentos de `gcloud`; não contêm valores secretos. Executá-los individualmente após revisão, a partir dessa pasta para resolver `ambiente.json`.
8. Comparar `conferirDestino` com `trafegoAnterior` imediatamente antes de mudar algo. Interromper se outro operador alterou a configuração. Executar job de migração e job de permissões, aguardando êxito. Bootstrap é etapa separada e explícita: mesma imagem com `node /app/dist/bootstrap.mjs`, variável `BOOTSTRAP_CONFIRMADO=1`, `SITE_URL_PUBLICA` e segredos de migração/senha inicial. Remover a referência da senha inicial do job após o uso. Em base existente, preservar usuários e configuração revisados.
9. Publicar candidata **sem tráfego** e conferir revisão/digest, saúde e fluxos com dados fictícios por URL de revisão autenticada. O destino deve existir: não usar criação de um serviço novo como garantia de ausência de tráfego. A aprovação de ambiente, IAM público, domínio, DNS, HTTPS, WAF e alertas são configurações explícitas de operação; o gerador não as altera.
10. Após aceite funcional e operacional, executar somente a etapa de promoção da revisão exata. Se necessário, usar a etapa de retorno à distribuição capturada. Não usar `latest`. Rollback de aplicação não desfaz migrações ou transações financeiras: manter compatibilidade e não apagar dados para reverter.

O plano começa com indexação e automações desabilitadas. Liberar indexação após validar o domínio; habilitar automações e integrações individualmente após homologação. Os comandos `--set-env-vars`/`--env-vars-file` e `--set-secrets` definem o conjunto explícito da nova produção: revisar as referências de integrações adicionais antes de executar, pois configurações omitidas podem ser removidas.

## Ambiente atual preservado

Consulta somente leitura em 21/10/2026: serviço `guimaraes-teste`, região `us-central1`, projeto `gcp-projeto-guimaraes`; tráfego 100% na revisão `guimaraes-teste-00013-446`, com tag `cerebro` apontando para `guimaraes-teste-00016-wel`. Banco Cloud SQL `guimaraes-pg` com backups habilitados. A revisão etiquetada e o banco não foram alterados. Essa fotografia pode mudar com o trabalho de outros operadores; não utilizá-la como autorização ou estado corrente.

A nova produção exige destino próprio. Não reaproveitar silenciosamente o serviço/base de teste. O gerador bloqueia `guimaraes-teste` e não executa nenhum comando remoto.

## Pendências reais

Conciliação/revisão da branch, execução remota do CI e construção/varredura da imagem; definição/provisionamento do destino, dados e segredos; ensaio com backup restaurado; configuração de domínio, alertas e aceite; contratação/homologação e desenvolvimento dos demais conectores bancários e de crédito. Os outros módulos de negócio e a fábrica autônoma de desenvolvimento não estão completos por esta entrega. Consulte os limites de cada módulo no plano de produto.

Referências verificadas: [deploy Cloud Run](https://docs.cloud.google.com/sdk/gcloud/reference/run/deploy), [jobs](https://docs.cloud.google.com/sdk/gcloud/reference/run/jobs/deploy), [tráfego](https://docs.cloud.google.com/sdk/gcloud/reference/run/services/update-traffic), [retorno de revisões](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration), [health checks](https://docs.cloud.google.com/run/docs/configuring/healthchecks).
