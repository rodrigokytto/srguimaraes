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
## Radar de oportunidades — Claude, 21/10/2026

Base: `84c1d48` (branch do Codex), branch local `plataforma-radar`. Guia completo: `docs/OPORTUNIDADES.md`.

Criado:
- Pacote `packages/mod-oportunidades` (schema `oportunidades`, migration `0001_oportunidades.sql` com RLS por
  tenant em `oportunidade`, `lote_importacao`, `criterio` e `auditoria`): contrato `FonteOportunidade`, leitor da
  lista da Caixa (`caixa.ts`), análise explicada (`analise.ts`), critérios/alertas (`criterios.ts`), serviço com
  deduplicação, histórico e "saiu da lista" (`servico.ts`), repositórios em memória e Postgres, resumo para
  agentes, router tRPC e duas ferramentas de agente só leitura. Fixture sintética
  `src/fixtures/Lista_imoveis_MT.csv` (Latin-1, sem dados reais). 38 testes (Vitest; PGlite para persistência/RLS).
- Tela `apps/site-imobiliaria/src/plataforma/Oportunidades.tsx` + `oportunidades.css`, rota
  `/plataforma/oportunidades` (abas lista, importar, critérios e alertas, importações; detalhe por `?id=`).
- Documento `docs/OPORTUNIDADES.md`.

Ligação (únicas alterações em arquivos existentes):
- `apps/api/src/catalogo.ts`: módulo `oportunidades` no catálogo e no `appRouter`; serviço de referência de mercado
  com `indicadoresMercado`/`normalizarTexto` (funções públicas de `mod-imobiliaria`) sobre
  `imobiliaria.repositorio.listarImoveis`.
- `apps/api/src/servidor.ts`: `oportunidades` em `MODULOS_HABILITADOS` padrão e na lista de migrations do grupo;
  permissões `oportunidades.*` para administrador/equipe e `oportunidades.ler` para consulta/financeiro.
- `apps/api/package.json`, `pnpm-lock.yaml` (só a entrada do novo workspace) e `Dockerfile` (cópia das migrations).
- `apps/site-imobiliaria/src/App.tsx` (rota) e `src/plataforma/Plataforma.tsx` (item "Radar de oportunidades" na
  seção Imobiliária; saiu o "Leilões — em breve").

Não foram alteradas regras de nenhum módulo existente. Sem dependência nova de terceiros. Sem download automático
da Caixa, sem leiloeiros/diários oficiais, sem matrícula ONR e sem automação diária ligada.

## Ótica — Claude, 21/10/2026

Base: commit `84c1d48` da branch `codex/cerebro-fiscal-automacao-20261021`, trabalho na branch local `plataforma-otica` (sem push). Guia completo em `docs/OTICA.md`.

Criados: `packages/mod-otica/` (migration `0001_otica.sql` com schema `otica`: `registro`, `receita` e `receita_acesso`, todas com RLS; `src/dominio.ts`, `src/receitas.ts`, `src/datas.ts`, `src/exemplo.ts`, `src/index.ts` e três arquivos de teste), tela `apps/site-imobiliaria/src/plataforma/OticaGrupo.tsx` com `otica.css`, e `docs/OTICA.md`. Rotas tRPC sob `otica.*` (resumo, lojas, produtos, estoque, vendas, os, recompra, receitas) e rota de tela `/plataforma/otica`; ferramentas de agente `otica_status_os` e `otica_lembretes_recompra`.

Ligação, sem alterar regras de módulos existentes: `apps/api/src/catalogo.ts` (módulo e router `otica`), `apps/api/src/servidor.ts` (`otica` no padrão de `MODULOS_HABILITADOS`, migrations do schema `otica` no grupo, permissões da ótica no administrador sem receita e dois perfis novos), `apps/api/src/usuarios.ts` (perfis `otica_atendente` e `otica_optometrista`), `apps/api/package.json`, `Dockerfile` (cópia das migrations), `App.tsx` (rota), `Plataforma.tsx` (item "Ótica" no menu, saindo de "Próxima fase") e `Usuarios.tsx` (rótulos dos perfis novos). Em `packages/db/src/registros.ts` só foi acrescentado `"otica"` à lista de schemas aceitos por `RegistrosPostgres`.

A receita oftalmológica não sai do módulo: sem evento, sem ferramenta, fora do registro genérico (constraint) e com trilha de acesso. Administrador do grupo não recebe permissão de receita. NFC-e, laboratórios reais e sistemas atuais das óticas não foram integrados. Em memória a tela mostra dados de exemplo identificados; persistência exige `GRUPO_REPOSITORIO=postgres`.

## Continuação consolidada em clone próprio

Integrados `025dd71` e `e50cc5f` por merge local sem tocar nas origens. A ótica mais recente é preservada; somente construtora foi reaproveitada do PR 6, com testes/correções de empresa, custo e evento duplicado e tela operacional. Emissão Asaas acrescentada sob opt-in com persistência de resultado incerto. `docs/CONTINUACAO-PRODUCAO.md` registra os limites e o bloqueio da exportação ao Cloud Build pela revisão automática. Não confundir o build de outra frente com validação desta imagem. Sem merge automático no main ou alteração de tráfego.

## Envio e imagem autorizados

O usuário autorizou explicitamente GitHub e GCP e orientou deixar cadastro/validação para depois. PR #9 aberto como rascunho; nenhuma mesclagem no main. Build cbc156ee concluído com teste da imagem em PostgreSQL descartável, Trivy aprovado após remover npm vulnerável do runtime e SBOM gerado. Evidências e digest: `docs/LIBERACAO-IMAGEM-20261021.md` e `infra/gcp/producao/liberacao-20261021.json`. CI técnico, qualidade e segurança aprovados; revisor de IA falhou por credencial inválida, sem alterações no workflow/segredo. Não substituir banco, serviço ou tráfego do piloto com esta autorização de construção.

## Integração claude-integrado-v2 — 22/10/2026

Branch `claude-integrado-v2` = `codex/cerebro-fiscal-automacao-20261021` (025dd71, já com onda1/radar da Caixa/ótica) + `correcao-ci` + release 0.2.0 + `claude-leiloes` (portal com valor agregado e mod-leiloes). O radar de oportunidades (mod-oportunidades) e o radar de leilões por região (mod-leiloes) convivem no menu "Oportunidades"; unificar os dois é decisão pendente.

`codex/integracoes-otica-construtora-20261021` (a50a066) **não** entrou: cria outro mod-otica em conflito com o da onda1. Escolher uma das duas implementações antes de juntar.

Fontes novas no mod-leiloes: União/SPU (API pública do vendasgov), juros do financiamento imobiliário do BCB (Olinda taxaJuros) e página de detalhe da Caixa. Migration `leiloes/0002_fonte_uniao.sql`. O POST `/leiloes/radar` do agendador passa a rodar Caixa + União. Validação: 301 testes, tipos, arquitetura e builds de site/API.


## Integração claude-integrado-v3 — 22/10/2026

Branch `claude-integrado-v3` = `claude-integrado-v2` (21e2b1f, a versão que está no ar) + o mod-leiloes completo da branch `claude-leiloes` (f7b7666). Fontes: Caixa (lista diária e página de cada imóvel, agora **gravada** junto da oportunidade e relida a cada 3 dias), União/SPU (`/api/public/imoveis`, sem copiar dados de comprador), Banco Central SGS 20772/20773 (simulação SAC e Price), IBGE com população (filtro, nota e mapa regional), feeds de leiloeiros e bancos parceiros por URL (CSV, XLSX ou JSON) e envio de planilha .xlsx. O radar diário (`POST /leiloes/radar`) roda todas as fontes isoladas e relê a página dos imóveis acompanhados.

Migrations: 0001 e 0002 (da v2) intactas; nova `0003_fontes_parceiros.sql` (fonte `parceiro`, `importacao.rotulo` e tabela `fonte_externa` com RLS). Saíram os arquivos `bcb.ts`, `caixa-detalhe.ts`, `uniao.ts` e `fontes.test.ts` da v2, substituídos por `src/fontes/*` (a v2 consultava a taxa por banco na API Olinda; a v3 usa a média SGS). As rotas tRPC `atualizarTodas`, `importarUniao`, `juros` e `detalheFonte` deram lugar a `importarFonte`, `detalharFonte` e `fontesExternas`; o detalhe já traz `financiamento` e `aviso`.

Pendente de decisão: unificar mod-oportunidades e mod-leiloes; branch `codex/portal-producao-isolado-20261021` ainda não tem o mod-leiloes da v2/v3 (um deploy dela tira o radar do ar). Validação: `pnpm verificar` (32 tarefas, arquitetura e licenças) e telas conferidas no navegador com dados reais.
