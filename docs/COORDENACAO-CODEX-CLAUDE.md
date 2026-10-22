# Coordenação de integração — Codex e Claude

Atualizado em 21/10/2026. Registro de trabalho solicitado pelo usuário para colaboração em paralelo pelo repositório compartilhado. Não há conexão direta entre as duas conversas; este arquivo e o Git são o ponto de integração verificável.

## Base e responsabilidade desta revisão

- Base original lida: `9a87ff6`.
- Avanço paralelo incorporado e preservado: `3b93e9f`, piloto da plataforma, inteligência imobiliária e agentes.
- Codex nesta revisão: fluxos operacionais da imobiliária, navegação integrada aos portais, TanStack Table e pesquisa de componentes públicos.
- Os novos endpoints, migrations e regras de agentes do commit paralelo foram preservados. Nenhum pacote do backend foi substituído por este trabalho.

## Contratos da interface

- `/plataforma` permanece Hoje; `/plataforma/site` e `/plataforma/agentes` permanecem as telas do piloto.
- `/plataforma/funil`, `/agenda`, `/clientes`, `/pedidos`, `/imoveis`, `/imoveis/:id`, `/importar` e `/indicadores` compartilham os componentes operacionais de `/painel`.
- `useRaizGestao` preserva o shell de origem, sem cópia dos formulários nem nova fonte de dados.
- Filtros: `q` (texto), `origem`, `dias` (até 180), `grupo` (pedidos/visitas/propostas/ganhos), `status`, `tipo`, `imovel` (ID) e `id` (detalhe).
- Grupos do funil são cumulativos e correspondem a `funilSite`; status nas colunas é o estado atual. Não substituir um pelo outro ao ligar indicadores.
- Todos os acessos seguem a API autenticada e o tenant já resolvido; não adicionar credenciais ou dados de produção ao navegador.

## Reaproveitamento público

Integrado: `@tanstack/react-table@8.21.3` na lista de imóveis, com licença e lockfile. Dez candidatos revalidados estão em `docs/pesquisa/REAPROVEITAMENTO-PRIORITARIO.md`. Bibliotecas indicadas para próximas fases ainda não foram instaladas ou apresentadas como integração funcional.

## Próximas interfaces de trabalho

1. Identidade individual e papéis: backend de autenticação, migrações e testes de tenant antes de expandir permissões do painel.
2. Atendimento: agendamento com início/fim e corretor, conflitos e reagendamento; a agenda atual só possui a data/período do pedido.
3. Portais: confirmação real de publicação/erro e recepção autenticada de leads. Feed disponível não prova publicação externa.
4. Documentos/óticas/obras: implementar domínio e persistência antes de ligar novos painéis.
5. Validação visual em celular ainda pendente: a ferramenta não aplicou viewport menor nesta sessão; CSS responsivo foi implementado.

## Como integrar sem sobrepor o trabalho paralelo

Consultar o estado Git e este registro antes de mudar rotas, shell, DTOs de pedidos ou dependências compartilhadas. Revisar diffs por arquivo, conciliar commits e repetir build/testes após integração. A sincronização desta revisão verifica o commit de base e recusa cópia sobre arquivos alterados em paralelo. O inventário anterior de 168 projetos continua preservado; pesquisa nova não implica adoção automática de todos.


## Etapa dados/fiscal/acesso — 21/10/2026

Reconciliada com main `00fea75` (Cloud SQL/Vertex + esteira), preservando Grafo, Privacidade e demais rotas do Claude. Foram acrescentados mod-dados, mod-fiscal, mod-integracoes e contas individuais na API. Guia: CEREBRO-FISCAL-ACESSOS.md; especificação: specs/004-cerebro-fiscal-acessos/spec.md. Não sobrescrever essas pastas em uma cópia antiga.

O usuário pediu para deixar o fiscal pronto **sem configurar agora** o provedor/A1 existente. Não transmitir notas reais. Fontes das óticas/construtora serão conectadas depois. Login inicial passa a ter usuário `admin` e a senha previamente configurada no ambiente; nenhuma senha de produção deve ser gravada em Git.

A imagem inclui migrations dos quatro schemas novos. Ativação persistente exige GRUPO_REPOSITORIO=postgres e DATABASE_URL. Sem isso há avisos de modo temporário e confirmação de recibos fica bloqueada na produção. Não habilitar um banco novo sem conciliar a migração do piloto em uso.

Validação desta etapa: 168 testes passaram, tipos de todos os pacotes, arquitetura sem violações, licenças de produção e compilação de site/API passaram. A licença MIT de png-js@2.0.0 foi conferida por arquivo e hash, pois o pacote não declara SPDX; a lista de licenças permitidas não foi alterada. Testes de persistência/RLS usam PGlite; a integração Docker com Postgres real não foi executada nesta estação.


## Automação operacional — complemento da mesma entrega

Novo pacote isolado `mod-automacao`, adaptadores em `apps/api/src/automacao.ts` e tela `/plataforma/automacoes`. Agentes antigos (`mod-imobiliaria/src/agentes.ts` e plataforma.ts) e provedores/IA não foram alterados. XState 5.33.3 governa os estados; checkpoints usam schema automacao. Guia de uso: AUTOMACOES-E-AGENTES.md; pesquisa: pesquisa/AUTOMACAO-CONSOLIDADA.md; especificação: specs/005-execucao-agentes/spec.md.

O Cloud SQL casanova-pg foi observado em provisionamento na frente paralela; esta entrega não criou outro banco nem configurou suas credenciais. Depois da infraestrutura pronta, conciliar GRUPO_REPOSITORIO=postgres, migrations e AUTOMACAO_AGENDADA=1. O hook do agendador mantém a rodada já existente; só os novos três planos internos entram com opt-in e persistência. Não habilitar transmissão fiscal.

A revisão marcada cerebro preserva o tráfego principal; não fazer deploy de uma cópia antiga por cima sem conciliar o catálogo, permissões, arquivos SQL da imagem e a nova autenticação. O login agora exige usuário e usa a senha previamente configurada. Nenhuma senha de produção foi versionada.

Verificação final: pnpm verificar passou, 182 testes; builds passaram. A sentinela dos dados foi conferida no navegador em três etapas, com variação de 22 entidades/21 relações no acervo de demonstração. Detalhes e limites em VALIDACAO-AGENTES.md. A entrega será proposta em branch/PR para revisão humana; não fazer merge automático.


## Consolidação de Git e inteligência

A branch codex/cerebro-fiscal-automacao-20261021 incorporou main 0808cad (PR #3, IA auto-hospedada/moderação de Claude) e o commit 025e2a5 do PR #2 (Node 26). O merge foi local na branch de proposta; main remoto e PRs não foram fechados nem reescritos. A atualização preserva os modelos de issue, o documento FABRICA-SOFTWARE e os acionamentos automáticos do workflow qualidade.yml. A proposta de reduzir esse workflow a manual foi rejeitada pela revisão automática e não foi aplicada.

Analista da diretoria usa a rota copiloto da fundação de IA, somente com dados agregados e sem executar recomendações; fica indisponível sem modelo. A correção E2E gera demonstração temporária, pois o acervo estático exportado não fazia parte do Git. Credenciais de desenvolvimento/produção não foram configuradas por esta consolidação.

Validação consolidada: pnpm verificar com 203 testes, tipos/arquitetura/licenças; pnpm build; navegação do portal estático e ciclo da sentinela testados no navegador. Acompanhar a execução dos checks remotos na proposta de consolidação antes de integrar no main.


## Portal do cliente e multibanco — 21/10/2026

Nova especificação `specs/008-portal-cliente-bancos`, pacote `mod-portal` e schema `portal`; adaptador HTTP em `apps/api/src/portal.ts`. Rotas `/cliente` e `/plataforma/portal-clientes`, sem alterar atendimento contextual, Decisoes ou os agentes existentes. O catálogo, servidor, imagem e enum de schemas do repositório foram ampliados. Preservar essas inclusões ao conciliar alterações paralelas.

Autenticação do cliente é separada da equipe e usa cookies/sessões revogáveis. Produção exige persistência. Nenhuma conta bancária, certificado, credencial ou infraestrutura de produção foi configurada. Catálogo de 12 instituições não significa 12 conectores ativos: só consulta Asaas está implementada, sem emissão/transferência. Crédito registra simulação e acompanhamento com evidências; não aprova nem envia propostas ao banco automaticamente. Documentos PDF são privados no schema do portal.

Pesquisa e estado: `docs/pesquisa/CONCORRENTES-PORTAL-E-BANCOS.md`; operação: `docs/PORTAL-CLIENTE-E-BANCOS.md`. Novo `pnpm e2e:portal` usa API real com dados fictícios; testes foram separados do E2E estático. O CI inclui ambos. Sem deploy nem merge automático.

## Preparação isolada de produção — 21/10/2026

Por pedido de preservar o trabalho do Claude, a continuação foi feita em clone independente `entregas/portal-prd-20261021`, base cecc8f2 e snapshot do portal. Não transportar node_modules, arquivos temporários, .env ou credenciais. Não houve escrita adicional em `Imob_facil`, push, merge nem mudança remota. Conciliar o código por revisão, especialmente servidor, catálogo, CI e Dockerfile, antes da liberação.

Esta entrega acrescenta runner de migrations com lock/checksum, runtime restrito, readiness, bootstrap explícito, migrações de core/pessoas/CRM, teste local com PostgreSQL real, workflow manual de imagem e plano de liberação sem execução remota. Guia e limites: `docs/PRODUCAO-ENTREGA.md`. Preservar a revisão e tag do Cérebro e não reaproveitar silenciosamente serviço/banco de teste para produção.
