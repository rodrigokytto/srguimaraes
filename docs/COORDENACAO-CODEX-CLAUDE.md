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

O Cloud SQL guimaraes-pg foi observado em provisionamento na frente paralela; esta entrega não criou outro banco nem configurou suas credenciais. Depois da infraestrutura pronta, conciliar GRUPO_REPOSITORIO=postgres, migrations e AUTOMACAO_AGENDADA=1. O hook do agendador mantém a rodada já existente; só os novos três planos internos entram com opt-in e persistência. Não habilitar transmissão fiscal.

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
## 22/10 — Harvey comercial

Base isolada caf252f, sem alterar arquivos não comitados da frente portal. Ponte de dados e revisão no mod-automacao e painel HarveyComercial dentro de Automacoes. Não muda CRM/pedidos, mod-ia, fontes fiscais nem ótica. Não instala daemon Python nem ativa canais externos. Detalhes e contrato em docs/HARVEY-COMERCIAL.md; especificação 010. Preservar revisões e permissões ao integrar a outra frente.

## Cliente 360 — 21/10/2026

Branch `plataforma-c360` (base `claude-integrado-v2` d927b0a). Novo pacote `mod-c360` com schema próprio `c360` (RLS, histórico só de inserção, evento particionado por mês), rota tRPC `c360`, ferramenta `c360_resumo_cliente` e tela `/plataforma/clientes-360` (busca, revisão de duplicados, segmentos e perfil com linha do tempo, consentimentos, família, conflitos e histórico com desfazer). Guia: CLIENTE-360.md; especificação: specs/008-cliente-360/spec.md.

Arquivos compartilhados alterados: `apps/api/src/catalogo.ts` (módulo c360 e lista de empresas do grupo), `apps/api/src/servidor.ts` (MODULOS_HABILITADOS, migration c360, permissões por perfil), `Dockerfile` (cópia das migrations), `App.tsx` e `Plataforma.tsx` (rota e item de menu). Ao conciliar com a branch do Cérebro, juntar as listas em vez de escolher um lado. Receita oftalmológica não entra no C360 (CHECK no banco e validação na entrada). Dependências novas, todas MIT: libphonenumber-js, validator, mailchecker, json-logic-js.

## Cérebro e IA — 21/10/2026

Branch `plataforma-cerebro` (base `claude-integrado-v2` d927b0a). Tela `/plataforma/cerebro` com nove abas e
backend em `packages/mod-ia` (rotas e instruções versionadas por tenant, uso agregado, playground, avaliações e
arena, caixa de aprovações com serviço `ia.aprovacoes`, rastros OpenTelemetry GenAI, saúde dos modelos e
moderação). Guia: `docs/CEREBRO-IA.md`; especificação: `specs/009-cerebro-ia/spec.md`.

Pontos de integração: `packages/db` ganhou o tipo `SchemaRegistros` (com `ia`); `apps/api/src/catalogo.ts` cria o
módulo de IA depois do `registros()` e passa o catálogo de `vendor/modelos.tsv`; o router exposto é `ia.router`
(tipado). Migration nova `mod-ia/migrations` entra em `servidor.ts` e no Dockerfile; `.dockerignore` e
`.gcloudignore` passam a incluir só `vendor/modelos.tsv`. Perfil administrador recebe `ia.administrar` e
`ia.aprovar`. Procedimentos antigos do router `ia` continuam compatíveis. Nenhum provedor, preço ou credencial
foi configurado.

## Conciliação da auditoria — 22/10/2026
A branch `codex/correcoes-auditoria-20261022` concilia as entregas consolidadas com `plataforma-c360` e `plataforma-cerebro`, preservando Portal, Construtora, Harvey e permissões. Trabalho isolado em `/private/tmp/imob-correcoes-auditoria-20261022`; as alterações não comitadas da Mesa de Crédito e do checkout compartilhado não foram incorporadas nem alteradas. Correções e pendências verificáveis estão em `specs/012-correcoes-auditoria/tasks.md`. Nenhum tráfego de produção ou provedor fiscal foi ativado nesta rodada.

## 22/10/2026 — Mesa de crédito

Desenvolvimento na cópia `entregas/portal-prd-20261021`, branch `codex/mesa-credito-20261022`, derivada da branch do PR #9. Não alterou o checkout compartilhado, a infraestrutura ativa, o banco de produção ou o tráfego. Novo fluxo no schema portal existente; sem migração SQL nova. Arquivos de entrada compartilhados alterados: App.tsx, Plataforma.tsx, catalogo.ts, portal.ts e exportação do módulo portal. Revisar esses pontos na integração com trabalho paralelo. Manual em docs/MESA-CREDITO.md e pesquisa em docs/pesquisa/MESA-CREDITO-OSS.md.

## Integração claude-integrado-v2 — 22/10/2026

Branch `claude-integrado-v2` = `codex/cerebro-fiscal-automacao-20261021` (025dd71, já com onda1/radar da Caixa/ótica) + `correcao-ci` + release 0.2.0 + `claude-leiloes` (portal com valor agregado e mod-leiloes). O radar de oportunidades (mod-oportunidades) e o radar de leilões por região (mod-leiloes) convivem no menu "Oportunidades"; unificar os dois é decisão pendente.

`codex/integracoes-otica-construtora-20261021` (a50a066) **não** entrou: cria outro mod-otica em conflito com o da onda1. Escolher uma das duas implementações antes de juntar.

Fontes novas no mod-leiloes: União/SPU (API pública do vendasgov), juros do financiamento imobiliário do BCB (Olinda taxaJuros) e página de detalhe da Caixa. Migration `leiloes/0002_fonte_uniao.sql`. O POST `/leiloes/radar` do agendador passa a rodar Caixa + União. Validação: 301 testes, tipos, arquitetura e builds de site/API.


## Integração claude-integrado-v3 — 22/10/2026

Branch `claude-integrado-v3` = `claude-integrado-v2` (21e2b1f, a versão que está no ar) + o mod-leiloes completo da branch `claude-leiloes` (f7b7666). Fontes: Caixa (lista diária e página de cada imóvel, agora **gravada** junto da oportunidade e relida a cada 3 dias), União/SPU (`/api/public/imoveis`, sem copiar dados de comprador), Banco Central SGS 20772/20773 (simulação SAC e Price), IBGE com população (filtro, nota e mapa regional), feeds de leiloeiros e bancos parceiros por URL (CSV, XLSX ou JSON) e envio de planilha .xlsx. O radar diário (`POST /leiloes/radar`) roda todas as fontes isoladas e relê a página dos imóveis acompanhados.

Migrations: 0001 e 0002 (da v2) intactas; nova `0003_fontes_parceiros.sql` (fonte `parceiro`, `importacao.rotulo` e tabela `fonte_externa` com RLS). Saíram os arquivos `bcb.ts`, `caixa-detalhe.ts`, `uniao.ts` e `fontes.test.ts` da v2, substituídos por `src/fontes/*` (a v2 consultava a taxa por banco na API Olinda; a v3 usa a média SGS). As rotas tRPC `atualizarTodas`, `importarUniao`, `juros` e `detalheFonte` deram lugar a `importarFonte`, `detalharFonte` e `fontesExternas`; o detalhe já traz `financiamento` e `aviso`.

Pendente de decisão: unificar mod-oportunidades e mod-leiloes; branch `codex/portal-producao-isolado-20261021` ainda não tem o mod-leiloes da v2/v3 (um deploy dela tira o radar do ar). Validação: `pnpm verificar` (32 tarefas, arquitetura e licenças) e telas conferidas no navegador com dados reais.
## Construtora — Claude, 21/10/2026

Base: commit `0c6c886` (plataforma com Ótica e Radar), trabalho na branch local `plataforma-obra` (sem push). Guia completo em `docs/CONSTRUTORA.md`.

Criados: `packages/mod-construtora/` (migration `0001_construtora.sql` com schema `construtora`: `registro` e `sinapi_item`, ambas com RLS; `src/cpm.ts`, `src/evm.ts`, `src/financeiro.ts`, `src/sinapi.ts`, `src/tipos.ts`, `src/servico.ts`, `src/datas.ts`, `src/exemplo.ts`, `src/index.ts`, fixture sintética `src/fixtures/sinapi-universo-exemplo.csv` e cinco arquivos de teste), tela `apps/site-imobiliaria/src/plataforma/ConstrutoraGrupo.tsx` com `construtora.css`, e `docs/CONSTRUTORA.md`. Rotas tRPC sob `construtora.*` (resumo, painel, obras, sinapi, orcamento, cronograma, diario, medicoes, indicadores, compras, vendas) e rota de tela `/plataforma/construtora`; ferramentas de agente `construtora_status_obra`, `construtora_tarefas_atrasadas` e `construtora_simular_parcela`. CPM, curva S/EVM, BDI, INCC e SAC/Price em TypeScript puro, sem dependência nova (ideias de networkx, numpy-financial, precifica-obra-core e universo-sinapi, sem copiar código).

Ligação, sem alterar regras de módulos existentes: `apps/api/src/catalogo.ts` (módulo e router `construtora`), `apps/api/src/servidor.ts` (`construtora` no padrão de `MODULOS_HABILITADOS`, migrations do schema no grupo, as sete permissões no administrador e três perfis novos), `apps/api/src/usuarios.ts` (perfis `construtora_engenheiro`, `construtora_mestre`, `construtora_comercial`), `apps/api/package.json`, `pnpm-lock.yaml` (só as entradas do novo workspace), `Dockerfile` (cópia das migrations), `App.tsx` (rota), `Plataforma.tsx` (item "Obras" na seção "Construtora", saindo de "Próxima fase") e `Usuarios.tsx` (rótulos dos perfis). **Pacote compartilhado:** em `packages/db/src/registros.ts` só foi acrescentado `"construtora"` à lista de schemas aceitos por `RegistrosPostgres` (mesma mudança em `registros()` do catálogo).

Eventos levam só ids e valores (o comprador e o cliente não saem do módulo). INCC é informado à mão; a leitura da série 192 do BCB pelo mod-dados é a próxima etapa. Sem BIM/IFC e sem integração com fornecedores ou bancos. Em memória a tela mostra dados de exemplo identificados; persistência exige `GRUPO_REPOSITORIO=postgres`.

## Atendimento WhatsApp — Claude, 21/10/2026

Base: `0c6c886` (ótica), branch local `plataforma-whatsapp` (sem push). Guia: `docs/ATENDIMENTO-WHATSAPP.md`.

Criado:
- Pacote `packages/mod-canais` (schema `canais`, migration `0001_canais.sql`: `registro` com RLS e sem tipo `receita*`;
  `roteamento` phone_number_id → tenant com RLS e política de leitura só para a transação do webhook). Webhook da
  Cloud API com assinatura `X-Hub-Signature-256` sobre o corpo bruto, idempotência por `wamid`, status fora de ordem,
  conversas/fila/responsável/transferência/protocolo/SLA, janela de 24 h e templates, mensagem ativa com
  consentimento + descadastro + limite de contato do grupo, fila de saída com backoff e reprocesso rastreado, bot pela
  rota `atendimento_whatsapp` com ferramentas só de leitura do "agente atendente", LGPD (auditoria de leitura,
  retenção, receita fora da IA/eventos, opt-out). Adaptador de envio injetável (`ClienteCloudApi` por `fetch`, sem
  SDK). 37 testes (Vitest; PGlite para persistência/RLS); nenhum teste chama a Meta.
- Tela `apps/site-imobiliaria/src/plataforma/Atendimento.tsx` + `atendimento.css`, rota `/plataforma/atendimento`.

Ligação (únicas alterações em arquivos existentes):
- `packages/db/src/registros.ts`: só `"canais"` acrescentado aos schemas aceitos por `RegistrosPostgres` (pacote compartilhado).
- `apps/api/src/catalogo.ts`: módulo `canais` (roteamento, `ClienteCloudApi`, Cérebro/transcrição quando houver IA,
  pessoa pelo `pessoas_identificar_cliente` e limite pelo `crm_pode_contatar`, ambos ferramentas declaradas).
- `apps/api/src/servidor.ts`: `canais` em `MODULOS_HABILITADOS` padrão e nas migrations do grupo; rotas
  `GET/POST /canais/whatsapp/webhook` num plugin com corpo bruto e sem sessão; assinatura de
  `canais.contato.optout` que chama `core.consentimentos.revogar` (procedimento do core, sem mudar o core); fila de
  saída também na rodada `/agentes/rodar`; permissões `canais.*` (administrador todas; operação ler+atender; perfil
  novo `atendente`); lista de atendentes para transferência.
- `apps/api/src/usuarios.ts` (perfil `atendente`), `apps/api/package.json`, `pnpm-lock.yaml` (só o workspace novo;
  linhas `libc:` preservadas), `Dockerfile` (migrations `canais`), `App.tsx` (rota), `Plataforma.tsx` (item
  "Atendimento WhatsApp" na seção principal) e `Usuarios.tsx` (rótulo do perfil).

Não foram alteradas regras de módulos existentes. Sem dependência nova de terceiros. Nenhuma credencial configurada,
nenhuma chamada à Meta real. Pendências: tarifas/limites da Meta a confirmar, sincronização de templates, mídia de
saída, processamento assíncrono do webhook para volume alto.

## Crédito e documentos — Claude, 21/10/2026

Base: `0c6c886` (ótica), branch local `plataforma-credito` (sem push). Guias: `docs/DOCUMENTOS.md` e `docs/CREDITO.md`.

Criados:
- `packages/mod-documentos` (schema `documentos`, migration `0001_documentos.sql` com RLS): upload privado por adaptador (memória; Cloud Storage privado em `apps/api/src/documentos-gcs.ts`), SHA-256 com duplicado, antivírus por adaptador (clamd INSTREAM; sem ele, "não verificado" e aprovação bloqueada), extração por adaptador com fonte/confiança (`criarExtratorCerebro` para a rota `leitura_documentos`, ainda não ligado), revisão humana com versão e trilha, acesso negado e auditado, retenção por tipo, recusa de dado de saúde e registro de pedido de assinatura. Serviço `documentos.situacao` (sem valores de campos).
- `packages/mod-credito` (schema `credito`, migration `0001_credito.sql` com RLS): dossiês, checklist pela central de documentos, consultas só com `core.consentimentos`, indicadores (Price/SAC, comprometimento, LTV, renda ÷ aluguel), regras de alçada declarativas, parecer preliminar pela rota `parecer_credito`, decisão humana com motivo e alçada dupla, adaptadores de banco (todos desconectados) com estado só pela resposta do banco, eventos só com ids e duas ferramentas de agente.
- Telas `Documentos.tsx` e `MesaCredito.tsx` com `credito-comum.tsx` e `credito.css`; rotas `/plataforma/documentos` e `/plataforma/credito`.

Ligação (únicas alterações em arquivos existentes):
- `packages/db/src/registros.ts` (pacote compartilhado): só acrescentados `"documentos"` e `"credito"` à lista de schemas aceitos por `RegistrosPostgres`. Se outra frente também acrescentou schemas, a união das listas resolve o conflito.
- `apps/api/src/catalogo.ts` (módulos e routers `documentos` e `credito`; parecer pelo `ia.cerebro`), `apps/api/src/servidor.ts` (`documentos,credito` no padrão de `MODULOS_HABILITADOS`, migrations do grupo, perfil `analista_credito`, administrador com tudo de documentos/crédito, operação com `documentos.ler/enviar`, limite de corpo de 12 MB só para `documentos.enviar`), `apps/api/src/usuarios.ts` (perfil `analista_credito`), `apps/api/package.json`, `pnpm-lock.yaml` (só as entradas dos dois workspaces novos), `Dockerfile` (cópia das migrations).
- `App.tsx` (rotas), `Plataforma.tsx` ("Documentos" em Cérebro e documentos; seção "Crédito" com "Mesa de crédito", saindo de "Próxima fase") e `Usuarios.tsx` (rótulo do perfil novo).

Não foram alteradas regras de módulos existentes. Sem dependência nova de terceiros. Nenhuma chamada a banco, birô, SCR, Open Finance, antivírus, OCR ou provedor de assinatura reais; nada foi enviado ao GitHub.

## Cérebro e IA — Claude, 21/10/2026

Base: `0c6c886`, branch local `plataforma-cerebro` (sem push). Guia completo: `docs/CEREBRO-IA.md`.

Evolução do `packages/mod-ia` (sem módulo concorrente): `CerebroIA` ganhou `executarAlvo` (um modelo, sem
reserva e sem aprendizados — playground, avaliações e bateria), `resolverRota`, `limiteEmpresa` e `observar`
(evento por chamada), todos opcionais; `PedidoCerebro` aceita `empresaId`, `origem` e `rastro`; `RegistroUso`
ganhou `empresaId` e `custoExatoCentavos`. Contratos existentes preservados (os 35 testes antigos seguem
iguais) e as rotas moderadas continuam moderadas. `MemoriaAprendizados` passou a aceitar tenant, edição e
restauração. Novos arquivos: `governanca.ts` (chamadas, agregados, spans `gen_ai.*`, moderação, limites,
retenção), `caixa.ts`, `instrucoes.ts`, `dotprompt.ts`, `diff.ts`, `avaliacoes.ts` (avaliadores, Elo),
`bateria.ts`, `configuracao.ts`, `saude.ts`, `precos.ts`, `metricas.ts`, `mascara.ts`, `exemplo.ts`,
`painel.ts` (rotas `ia.painel.*`) e a migration `0001_ia.sql` (schema `ia`, RLS).

Ligação: `apps/api/src/catalogo.ts` (módulo com `registros("ia")` e dados de exemplo em memória; `ia.router`
no `appRouter`), `servidor.ts` (migrations do schema `ia`, permissões `ia.*` do administrador sem
`ia.ver_conteudo`, perfil `gestor_ia`), `usuarios.ts` (perfil), `automacao.ts` (fluxo “Avaliações de IA” com a
ferramenta `processar_avaliacoes_ia`), `Dockerfile` (migrations), `packages/db/src/registros.ts` (schema `"ia"`
aceito). Tela `apps/site-imobiliaria/src/plataforma/Cerebro.tsx` + `cerebro.css`, rota `/plataforma/cerebro`,
item “Cérebro e IA” no menu, link a partir de `/plataforma/agentes` (que segue igual) e rótulo do perfil em
`Usuarios.tsx`. Dependências do `mod-ia`: `@plataforma/db` e `@trpc/server` (já no monorepo); PGlite e
drizzle-orm só em teste. Nenhuma biblioteca de terceiros nova; os 22 repositórios aprovados estão em
`vendor/repos.tsv` (camada `cerebro`) com o tratamento de cada um.

Não feito: leitura do Prometheus/dcgm pela tela, llama-swap instalado, jobs lm-eval/garak automatizados
(documentados; resultados entram pela tela), spans nos agentes da imobiliária e nos fluxos do `mod-automacao`.

## Cliente 360 — Claude, 21/10/2026

Base: commit `0c6c886`, branch local `plataforma-c360` (sem push). Guia completo: `docs/CLIENTE-360.md`.

Evoluído (sem módulo concorrente): `packages/mod-pessoas`.
- Migrations novas `0001_pessoas.sql` (as tabelas originais `pessoa/contato/vinculo`, que não tinham migration) e
  `0002_cliente360.sql` (`registro_fonte`, `identidade`, `vinculo_empresa`, `julgamento_par`, `evento_unificacao`,
  `evento`, `consentimento`, `segmento`, `score`, `acesso_perfil`), todas com RLS por tenant; gatilhos de só-acrescentar,
  evento imutável e pessoa fundida não reativável; `CHECK` contra texto de saúde.
- TS puro: `texto.ts`, `fonetica.ts` (MetaphoneBR), `comparacao.ts`, `contatos.ts` (libphonenumber-js), `endereco.ts`,
  `pontuacao.ts` (regras + Fellegi-Sunter com pesos documentados), `agrupamento.ts`, `jsonlogic.ts`, `scores.ts`, `lgpd.ts`;
  `armazem.ts` (memória e Postgres), `cliente360.ts` (serviço), `modulo.ts` (`criarModuloPessoas`), `exemplo.ts`.
- As rotas e a ferramenta originais foram movidas sem mudança para `legado.ts`; `moduloPessoas`, `unificarCadastros`,
  `normalizarDocumento/Email/TelefoneBR` e `NOME_SERVICO_VINCULOS` continuam exportados. Rotas novas em `pessoas.clientes.*`.
- 3 ferramentas de agente só leitura: `pessoas_resumo_atendimento`, `pessoas_segmentos_da_pessoa`, `pessoas_proximas_acoes`.
- Consome `otica.venda.registrada` (só id e valor) para a linha do tempo. Usa `respeitaLimiteContato` do `mod-crm`.
- Dependências novas: `libphonenumber-js` (MIT), `@trpc/server` e `@plataforma/mod-crm` (já do workspace).

Ligação (únicas alterações fora do pacote):
- `apps/api/src/catalogo.ts`: `criarModuloPessoas` com `ArmazemPessoasPostgres` (GRUPO_REPOSITORIO=postgres) ou memória
  com exemplo identificado (`PESSOAS_EXEMPLO=0` desliga).
- `apps/api/src/servidor.ts`: migrations do schema `pessoas` no grupo; permissões `pessoas.*` (administrador com dados
  completos, LGPD e segmentos; operação com ler/gravar/revisar/consentimento; consulta, financeiro e perfis da ótica só ler).
- `Dockerfile` (cópia das migrations), `App.tsx` (rotas `/plataforma/cliente-360`, `/revisao`, `/segmentos`, `/:id`),
  `Plataforma.tsx` (item "Cliente 360"; o antigo "Clientes" virou "Contatos do site", mesma rota).
- Tela nova `apps/site-imobiliaria/src/plataforma/Clientes360.tsx` + `cliente360.css`.
- `vendor/repos.tsv`: 19 repositórios do pacote aprovado (C1–C14 + json-logic-js), com o tratamento de cada um.

Não feito: splink e libpostal reais (documentados como serviços futuros), job pg_cron ligado, integração com os sistemas
reais das empresas, sincronização com `core.consentimentos`, verificação visual no navegador (sem navegador na estação;
API conferida por chamadas HTTP com os dados de exemplo).

## Integração para produção — Claude, 22/10/2026

Branch `producao-integrada` = `codex/portal-producao-isolado-20261021` (PR #9) + ondas 2 a 4 do Claude, a pedido do responsável ("PR #9 do Codex + ondas", duplicatas resolvidas pela versão mais completa). Detalhes, decisões e evidências em `docs/LIBERACAO-PLATAFORMA-COMPLETA-20261022.md`. Pacotes compartilhados alterados: `packages/db/src/registros.ts` (tipo `SchemaRegistro`), `apps/api/src/{pastas-migracoes,permissoes-banco,producao}.ts`, `scripts/{preparar-producao,testar-producao-local}.mjs`, `Dockerfile`, `estilo.css`/`plataforma.css` (largura no celular).

## Integração geral: branch `plataforma-completa` (Claude, 22/10/2026)

Junta as quatro linhas paralelas numa só, sem reescrever nenhuma delas:

| Linha | O que entrou | Decisão quando havia duas versões |
|---|---|---|
| `codex/portal-producao-isolado-20261021` (Codex) | Base: portal, cobranças e bancos, migrar/verificar, papel de runtime, `pastasMigracoes` | É a base de produção |
| `claude-integrado-v3` | Portal com valor, radar de leilões com todas as fontes | Merge `6894afa` |
| `plataforma-ondas-2-3` (outra sessão Claude) | Construtora SINAPI/CPM/EVM, WhatsApp, documentos, crédito, Cliente 360, Cérebro | Construtora completa substitui a simples; merge `7a2ea11` |
| `codex/integracoes-otica-construtora-20261021` (PR 6) | Barramento outbox, reprocessamento de eventos | Ótica e construtora completas mantidas; merge `78852da` |

Depois dos merges (`5bc01e4`):
- `mod-oportunidades` **saiu**: tudo o que ele tinha (regras de análise, checklist por item, auditoria, buscas
  pessoais, hash do lote, ferramentas de agente) agora está no `mod-leiloes`. Guia: `docs/OPORTUNIDADES.md`.
  O schema `oportunidades` não é mais migrado nem recebe grants.
- `MODULOS_HABILITADOS` padrão: `core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,
  construtora,canais,documentos,credito,leiloes`. `leiloes` roda no pool da imobiliária; os demais no do grupo.
- `ServicoUsuarios` é uma instância só, exportada de `catalogo.ts` (o radar usa para mostrar nomes na trilha).
- e2e da construtora (`e2e/portal/cliente.spec.ts`) refeito para o módulo completo; tabelas largas não alargam
  mais a página no celular.

Também absorve a `producao-integrada` (outra sessão Claude, mesma base): e2e das telas das ondas 2 a 4, ajustes de
largura no celular e a regra de produção "documentos só com bucket privado". Da `producao-integrada` ficou a divisão
das migrations da construtora (`0001_registros.sql` idêntica à do Codex + `0002_sinapi.sql`), para não mudar arquivo
que produção possa já ter aplicado. Nenhuma migration existente do Codex foi alterada; só entraram novas.
**`plataforma-completa` contém todas as linhas; as demais podem ser arquivadas depois do merge no main.**

Conferido: `pnpm verificar` (40 tarefas); `node scripts/testar-producao-local.mjs` (Postgres real 5/5 e e2e de
produção 18/18 em computador e celular); `pnpm e2e:portal` 22/22; `pnpm e2e` 6/6; radar no navegador com Postgres local.

## Ótica inteligente (22/10, Claude)

Branch `otica-inteligente`, sobre `plataforma-completa` (`423722d`). Toca: `mod-otica` (0.2), `mod-core` (nova
finalidade `lembrete_saude_visual`, migration `core/0002`, só `ALTER TYPE ... ADD VALUE IF NOT EXISTS`),
`mod-canais` (serviço `canais.avisos`), `mod-ia` (leitor de imagem), `apps/api` (variáveis `OTICA_*`, perfis da
ótica) e a tela da ótica. Nenhuma migration existente foi alterada. Para produção, o job de migrations do Codex
precisa rodar antes da troca de imagem, por causa da `core/0002`. Guia: `docs/OTICA.md`.
## Merge do main na plataforma-completa (Claude, 22/10/2026)

O `main` (0c66040, mesa de crédito do portal e validação de publicação) entrou na `plataforma-completa` para o PR #15
deixar de ter conflito. Decisões:
- **Duas telas de crédito convivem.** A mesa do portal (Codex, `mod-portal`, `MesaCredito.tsx`) fica em
  `/plataforma/credito`, que é a que está no ar. A análise do `mod-credito` (Claude) passou para
  `/plataforma/analise-credito` (`AnaliseCredito.tsx`, `analise-credito.css`), com o título "Análise de crédito". As duas
  se sobrepõem em parte (dossiê, revisão, instituição): unificar é uma decisão de produto pendente.
- **Radar:** vale o `mod-leiloes` unificado (v3 + oportunidades). A versão v2 do `main` saiu, incluindo a
  `fontes.test.ts` e o download da Caixa "como navegador" (cookies e repetição após página anti-robô): segue a
  versão sem disfarce, com diagnóstico (`3ed3ffb`). Liberar o disfarce é decisão pendente do responsável.
- `e2e/portal/preservacao-claude.spec.ts` passou a esperar o radar unificado (sem o módulo `oportunidades`) e o
  `credito`; o e2e do site segue a configuração do `main` (servidor real em memória).

## Preparação de produção consolidada — 22/10/2026
Após pedido explícito para publicar em produção, a branch de auditoria incorporou a main `0c66040`, incluindo Mesa de Crédito, leilões, portal do proprietário e assistente público. O destino ativo foi conferido: serviço `guimaraes-teste`, revisão `guimaraes-teste-mesa-20261022`, com ambos os domínios Guimarães apontando para ele. Nenhum tráfego foi alterado nesta preparação. O banco isolado `guimaraes-pg-producao` aguarda autorização específica após bloqueio de revisão automática por custo recorrente e duplicação de dados. Exportação da imagem agora inclui o manifesto de modelos exigido pelo Dockerfile; ensaio de produção inclui migrations de IA, C360 e leilões.

### Domínio principal — 22/10/2026
O usuário fixou `https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR` como entrada principal. Preservar o serviço Cloud Run e os dois mapeamentos existentes em todas as entregas; não publicar outra URL como principal. O job explícito `atualizar-url-publica` modifica apenas `config.urlPublica` do site/tenant/empresa Guimarães, aceita somente o domínio antigo conhecido ou o principal e preserva marca, contatos, tokens, acervo e usuários. Não executar bootstrap para atualizar o endereço. Configurar `SITE_URL_PUBLICA` e `PORTAL_ORIGENS_PERMITIDAS` no mesmo domínio ao publicar a candidata sem tráfego. A troca de tráfego continua condicionada à saúde da revisão exata. A manutenção da base existente foi solicitada pelo usuário; não criar cópia cobrada adicional.

### Publicação concluída — 22/10/2026
Usuário aprovou explicitamente DML para guimaraes_runtime. Permissões aplicadas sem DDL. Imagem do código 87b5f994c8aedb99c74351a38436a48a029ff6a8 promovida na revisão guimaraes-teste-prd87b5f99, 100% do tráfego. Sempre usar https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR. Mesma base guimaraes-pg, segredos e contas preservados; backup 1792691697326. Migrações adicionais IA/C360 apenas, histórico verificado. Candidata e domínio principal com prontidão persistente, acesso existente e 355 imóveis conferidos. Tags paralelas preservadas. Não apontar o domínio à etiqueta completa, que foi observada com falha de início anterior à publicação. Nenhum merge do próprio PR; detalhes no manifesto infra/gcp/producao/liberacao-20261022.json.

### Onda funcional após a publicação — 22/10/2026
Checkout isolado preserva main 0c66040 e produção 87b5f994. Correção do CI: fixture do Cliente 360 isolada por teste e cronologia explícita para desfazer a última união; oito execuções independentes passaram. Central de integrações ganha responsáveis por empresa, busca/filtros, resultados salvos, verificação individual e diagnóstico seguro para agentes. Analista v2 usa diagnóstico sem rede. Cliente 360 ganha cadastro de origem guiado; lote/eventos recusam empresa fora do catálogo do tenant antes de escrever. Credencial Gemini do PR-Agent inválida foi explicitamente adiada pelo usuário; não desligar ou simular aprovação. Detalhes e testes na especificação 013. Essas mudanças ainda precisam de checks remotos e publicação própria; o manifesto da versão em uso permanece válido.

### Onda funcional publicada — 22/10/2026
Código 1ed9c469a0dccf4f69411024615ae7d6d198f892, revisão guimaraes-teste-ux1ed9c46, 100% no domínio principal. CI/Qualidade/Segurança aprovados; PR-Agent com credencial adiada pelo usuário. Mantidas base, todas as variáveis/segredos e conta de serviço da revisão prd87b5f99. Sem novas migrations. Tags paralelas preservadas, incluindo credito-inteligente, que não foi incorporada automaticamente. Reversão de aplicação para prd87b5f99. Manifesto novo liberacao-20261022-ux.json preserva o histórico anterior. Novos fluxos, testes, capturas e limites descritos na especificação 013; não declarar os demais módulos completamente homologados.

### Conciliação após publicação paralela de crédito
A conferência antes da promoção de ux1cb5b70 encontrou 100% em guimaraes-teste-cred-fb98d6b. Promoção interrompida; nenhuma sobreposição. Branch codex/mesa-inteligente-20261022 (fb98d6b, incluindo 1ed9c46) conciliada integralmente: cálculo explicável SAC/Price, cenários, plano documental e testes de imagem preservados junto com UX, C360 e conector privado. Próxima promoção deve partir da revisão efetivamente ativa e usar scripts/promover-revisao-exata.mjs, com etag e updateMask=traffic; o CLI recusa publicação paralela, não força regravação e não copia ambiente/segredos no payload.

### Produção conciliada confirmada — 22/10/2026, 19:57 UTC
Código fed9f9f43dd33cfbbf89b864bda92e738a35ab5a, revisão guimaraes-teste-intfed9f9f, 100% do tráfego no domínio principal. CI, Qualidade e Segurança aprovados. Mesa de Crédito fb98d6b integralmente preservada. Mesma guimaraes-pg, conta e segredos; somente IBGE_GATEWAY_URL acrescentada. Promoção com etag/updateMask=traffic; nove tags preservadas. Conector IBGE privado em southamerica-east1 validado pela tela de produção: 142 municípios, resultado persistente. Uma primeira consulta recebeu 429 de arranque; nova tentativa confirmou 200. Sem instância mínima permanente. Jobs de diagnóstico removidos. Reversão de aplicação: guimaraes-teste-cred-fb98d6b. Consulte liberacao-20261022-integrada.json e especificação 013 antes de novas publicações; não promover imagens antigas que percam a conciliação. Nenhum merge do próprio PR executado. Credencial do PR-Agent segue adiada pelo usuário.

### Radar regional em desenvolvimento isolado — especificação 015
Branch codex/radar-mercado-tga-20261022 baseada na entrega conciliada cf85948. Radar na Central de Integrações com contratos normalizados, acervo próprio, Caixa pública (falha explícita sem contorno), KCF pública (robots permite leitura; limite 30 páginas), importação autorizada parceiro/Facebook e comparativos determinísticos. Dados no schema integracoes.registro; projeção pelo serviço dados.cerebro com análise/arestas e snapshots por observação/valor, sem acesso cruzado a tabelas. Endpoint diário /leiloes/radar existente às 06:20 America/Cuiaba preserva tarefas de leilão. Nada de configurar conta pessoal/cookies Meta ou provedores pagos. Publicação deve preservar domínio, mesma base, todas as credenciais e código da outra frente.

### Conciliação do radar com crédito multimodal
Produção foi novamente conferida antes da candidata: revisão ativa guimaraes-teste-cred8e8c36d, código 8e8c36d, branch paralela credito-multimodal em 9018588. Merge integral sem conflitos, preservando simulação de empréstimos, diagnóstico documental e conector Mercado Pago somente consulta. Nenhuma alteração nessa frente foi descartada. Especificação do radar renumerada para 015, preservando a 014 de crédito multimodal. Imagem anterior 9e02cce não deve ser promovida porque não contém essa atualização paralela.

### Ampliação pública do radar após novo pedido
Radar 015 ganha fontes fixas OLX (venda/locação TGA) e Denilson (somente feed recente), parser de robots por grupo/caminho e sinais de queda histórica de preço separados da comparação de mercado. OLX automatizado respondeu 403 no robots e não foi contornado; manter falha visível. Denilson validou cinco anúncios recentes, KCF 178 com preço. Usuário confirmou ausência de feeds parceiros e acesso Meta, solicitou deixar conexão/importação preparadas. O código 559b0b8 passou CI/Qualidade/Segurança e imagem, mas não foi promovido porque a ampliação foi solicitada antes; próxima imagem deve conter tudo e preservar revisão paralela cred8e8c36d.
## Plataforma unificada — Claude, 22/10/2026

A pedido do responsável, a branch `plataforma-unificada` junta a `plataforma-completa` com a linha que está no ar (`codex/correcoes-auditoria-20261022`, revisão `guimaraes-teste-prd87b5f99`). Ficam um Cliente 360 (`mod-pessoas`) e um Cérebro (`mod-ia`); o `mod-c360` e o Cérebro da outra sessão saem do código, e os schemas `c360` e `oportunidades` ficam no banco sem uso (não foram apagados; o Cliente 360 publicado estava vazio).

Simulação em Postgres 16 com o histórico real de produção (migrations da linha do Codex + as 5 aplicadas pelo job que falhou): a unificada aplica só `ia/0001_ia.sql`, `ia/0002_legado_cerebro.sql`, `leiloes/0003` e `leiloes/0004`; a verificação do runtime confere 26 migrations; registros do Cérebro anterior viram `legado_<tipo>`. Troca no site: `infra/gcp/producao/trocar-para-unificada.sh` (etapas separadas, candidata sem tráfego, promoção manual).

## Ótica e correções na plataforma-unificada (Claude, 22/10/2026)

Branch `plataforma-unificada-otica` = `plataforma-unificada` (6f971e2) + `otica-inteligente` (PR #16, que já traz
a `plataforma-completa` do PR #15). Avança a `plataforma-unificada` sem reescrever nada. Entra também: tabelas do
Cérebro (ranking Elo e outras duas) dentro do contêiner com rolagem, que no celular passavam da largura da tela.
O roteiro `trocar-para-unificada.sh` vale igual; para a ótica, a migration `core/0002` (só `ADD VALUE IF NOT EXISTS`)
entra no job de migrations antes da troca de imagem. Especificação da ótica: `specs/013-otica-inteligente`.


### 22/10 — coletores centralizados, publicação final
PR #18, código d457bce: nove coletores na Central de Integrações, habilitação por empresa, confirmação administrativa, auditoria, rotina diária e sentinela horária respeitando configuração. Inclui integralmente f224f16 da frente de crédito/reais encontrada em produção durante esta entrega. Revisão guimaraes-teste-cold457bce pronta, 100%, mesmo banco/segredos/conta e domínio principal; rollback guimaraes-teste-reaisf224f16. CI/Qualidade/Segurança aprovados, imagem sem altas/críticas corrigíveis. Manifesto infra/gcp/producao/liberacao-20261022-radar.json. Coleta real preserva 524 anúncios/183 externos e recalcula seis sinais conservadores; grafo v2 verificado no navegador. Facebook/parceiros dependem de autorização; OLX bloqueada explicitamente, sem contorno. Não fazer merge automático nem sobrescrever trabalhos paralelos.


## Integração final publicada — Codex, 22/10/2026

PR #21, branch integracao-final-20261022 → main, aberto para revisão humana. Código da imagem 246e4d9, revisão promovida guimaraes-teste-00070-fen com 100% no domínio principal. Homologação autenticada concluída em nove telas, em 390 e 1440 px, antes da promoção exata. Backup 1792710141853; três migrations aditivas concluídas, arquivos aplicados intactos; conta/Cloud SQL/segredos e 14 tags preservados. Radar mantém 524 anúncios regionais, 183 referências externas e 23.099 oportunidades de leilões. Reversão: guimaraes-teste-00066-bul, somente tráfego, sem desfazer migrations. Consulte PRODUCAO-CONSOLIDADA-20261022.md e liberacao-20261022.json para o digest, as saídas e as pendências externas. O trabalho de publicação desta integração terminou; coordenar qualquer próxima publicação e preservar esta linha, sem promover imagens antigas. Nenhum merge do próprio PR #21 executado.


### Especialistas, dados e prioridades — publicação conjunta 22/10/2026
Código dd27db64 promovido por origem exata/etag de guimaraes-teste-00070-fen para guimaraes-teste-espdd27db6, 100%, após seis checks técnicos aprovados, imagem examinada e homologação autenticada. Contém integralmente o código paralelo 246e4d9 e concilia relatórios 51af5d3. Painel Hoje com prioridades de quatro áreas, Selic/IPCA reais, mercado com modelo real; três áreas sem registros devolvem diagnóstico por regras sem consumo do modelo. Nenhum novo modelo, decisão de crédito ou ação externa. Mesmos secrets/configuração/conta/volumes/recursos, 14 tags preservadas; sem migrações nesta publicação. Backup 1792711067248. Manifesto próprio infra/gcp/producao/liberacao-especialistas-20261022.json; não reescrever o manifesto da entrega paralela. PR22 aberto, sem merge do próprio agente. Fonte/testes/limites em specs/019-especialistas-dados/validacao.md. Sempre usar https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR .


## Onda A — implementação autorizada em 22/10/2026

O responsável confirmou implementar os quatro recursos, além da consolidação já publicada. O Codex continua como operador da próxima publicação no serviço guimaraes-teste e no banco guimaraes-pg, pela branch integracao-final-20261022 e PR #21. Não publicar em paralelo. A referência anterior é guimaraes-teste-00070-fen; deve ser conferida novamente antes da candidata e da promoção. A implementação desta onda está em validação local; nenhuma alteração desta onda foi publicada neste ponto do registro. Preservar as migrations históricas, a conta, o banco, os segredos e todas as tags. Meta, fiscal, bancos e bucket continuam dependendo de configuração/homologação real, sem ativação simulada.


Conferência desta onda: produção encontrada em guimaraes-teste-espdd27db6, código dd27db64 e digest 6ae8b7248e28ae5de008387352caf1ee8762a09c2b482381b6b072e3357781ff. A branch codex/especialistas-dados-20261022 foi conciliada integralmente, incluindo o relatório 3a60290, Selic/IPCA, os quatro especialistas e o painel de prioridades. A próxima reversão deve apontar para essa revisão efetivamente ativa, após nova conferência. Não reescrever o manifesto da publicação de especialistas.

## Onda A publicada — Codex, 22/10/2026, 21:45 Cuiabá

PR #21, código 132ed662, revisão guimaraes-teste-00076-mil 100% no domínio principal. Inclui integralmente especialistas/dados até 3a60290 e a consolidação anterior. Candidata conferida sem tráfego em computador/celular, CI/Qualidade/Segurança aprovados, promoção exata/etag. Digest 0a550fecde2c8fe82d59122a6cc863a54cbd57b43daa049a4ec2ac1676d04c16. Backup 1792719552110 final; 1792717731260 antes de crm/0002_acoes_comerciais.sql. Reexecução final aplicou 0. Reversão guimaraes-teste-espdd27db6. 14 tags e configuração preservadas, sem dados fictícios/contato/emissão em produção e sem merge do próprio PR. A publicação desta onda terminou; coordenar futuras publicações com esta referência, sem promover imagens antigas. Detalhes e limites: ONDA-A-COMERCIAL-20261022.md e liberacao-onda-a-20261022.json. Manter https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR .


## Microsoft IA — candidato final preparado, Codex, 23/10/2026

Operador único desta entrega continua sendo o Codex até concluir T014. Branch codex/microsoft-ia-20261022, PR #24 para aprovação humana, sem merge próprio. Código 5bee07c, candidata guimaraes-teste-00085-gux, 0%, imagem4b43e880266638572207729296d2b7f711fefe857940ad787d434d53a61effd3. Produção encontrada msa243356 não foi promovida nesta rodada. A revisão de volta exigida permanece guimaraes-teste-00076-mil. Worker privado guimaraes-microsoft-ia-00005-9f2, NOTICE/SBOM auditados e IAM restrito à conta da aplicação. Homologação real de duas bases públicas e recusa cruzada passaram, incluindo snapshots e referências de consulta; nenhuma ação comercial. T014 depende de login na candidata para desktop/celular, backup novo e promoção exata/etag. Não publicar em paralelo. Manifesto preparado em infra/gcp/producao/liberacao-microsoft-20261023.json; detalhes em specs/023-microsoft-ia/validacao.md.

## Microsoft IA publicado — 23/10/2026 15:18:47 Cuiabá

Operação exclusiva GCP concluída: guimaraes-teste-00085-gux recebe100%, worker guimaraes-microsoft-ia-00005-9f2 permanece privado. Backup novo1792782929396 SUCCESSFUL; origem/etag e15tags preservadas. Principal conferido autenticado em computador/formato celular. Referência de volta00076-mil mantida. Nenhuma migration/DDL ou ação comercial. Manifesto liberacao-microsoft-20261023.json; PR24 aberto para aprovação humana, sem merge pelo agente. A pendência de chave Gemini do revisor GitHub permanece adiada. Próxima publicação deve reconferir esta origem e etag, sem assumir LATEST ou remover tags.


## Comparativo de mercado no grafo (Claude, 23/10/2026)

Branch `grafo-mercado`, sobre o `main` (`62001e4`). Usa o radar regional do Codex (`RadarMercado`, spec 015) sem
mudar a coleta nem as fontes. Acrescenta:
- campos opcionais no anúncio (`quartos`, `suites`, `banheiros`, `vagas`, `condominioMensal`, `iptuAnual`,
  `anunciadoDesde`), num arquivo próprio `anuncio-mercado.ts`;
- índice diário `radar_indice`;
- `comparativo.ts` e `custos-proprietario.ts`;
- fonte SINAPI/IBGE (coletor `leiloes_sinapi`);
- rota `leiloes.mercado.comparar` e ferramenta `mercado_comparar`;
- leitura de dormitórios, banheiros, vagas e condomínio nos cartões da KCF e da OLX;
- tela `ComparativoMercado.tsx`, aberta pelo grafo, que também aceita `?no=`.

Sem migration nova: os registros ficam no schema `leiloes` (registro genérico). Guia: `docs/COMPARATIVO-MERCADO.md`.

## Mercado autônomo — onda A (Claude, 23/10/2026)

Branch `mercado-autonomo`, sobre `grafo-mercado`. Tudo no schema `leiloes` (registro genérico), sem migration nova
e sem dependência nova. Acrescenta:
- rotina diária: sentinela, analista e tarefas de preço com aprovação humana;
- notificador da equipe: SMTP próprio e WAHA;
- 8 fontes de concorrentes (imobiliárias e construtoras) com robots respeitado;
- rotas do agendador `/mercado/fontes`, `/mercado/coletar/:fonte` e `/mercado/rotina`;
- Cloud Workflows `guimaraes-mercado` às 6h40;
- tela `/plataforma/mercado`.

Com `MERCADO_ETAPAS=workflows`, o `/leiloes/radar` passa a cuidar só dos leilões. Sem essa variável, nada muda
para quem já opera o radar das 6h20, exceto que os concorrentes não rodam ali.

O CLAUDE.md agora registra a exceção do WAHA, só para avisos internos à equipe, por decisão do responsável.
Infra só pelo script `infra/gcp/producao/mercado-autonomo.sh`, rodado pelo responsável. Guia:
`docs/MERCADO-AUTONOMO.md`; spec: `specs/024-mercado-autonomo`.

## Captura assistida e construtoras (Claude, 23/10/2026)

Mesma branch `mercado-autonomo`. Sem migration nem dependência nova.
- **Fonte `captura`:** anúncio colado pelo corretor, com `concorrente`, válido por 30 dias.
- **Coletor `leiloes_construtoras`:**
  - dados abertos do MCMV (gov.br) lidos em fluxo de ZIP;
  - catálogo da Lorenzetti, com robots respeitado.
- **Também entram:** ferramenta `mercado_construtoras` e seções novas em `/plataforma/mercado`.
- **Spec:** `specs/025-captura-e-construtoras`.

## Publicação do mercado autônomo (autorizada pelo responsável em 23/10/2026)

O responsável publica pelo próprio Mac, com `infra/gcp/producao/publicar-mercado-autonomo.sh tudo`. O script só
segue se o commit em produção estiver contido na `mercado-autonomo` e se a branch não trouxer migration. A
promoção usa o mesmo `promover-revisao-exata.mjs` (etag), que barra publicação paralela.

Codex: antes de uma nova publicação sua, traga a `mercado-autonomo` (ou o `main` depois do merge) para não
regredir o mercado.


## Microsoft IA — candidato final preparado, Codex, 23/10/2026

Operador único desta entrega continua sendo o Codex até concluir T014. Branch codex/microsoft-ia-20261022, PR #24 para aprovação humana, sem merge próprio. Código 5bee07c, candidata guimaraes-teste-00085-gux, 0%, imagem4b43e880266638572207729296d2b7f711fefe857940ad787d434d53a61effd3. Produção encontrada msa243356 não foi promovida nesta rodada. A revisão de volta exigida permanece guimaraes-teste-00076-mil. Worker privado guimaraes-microsoft-ia-00005-9f2, NOTICE/SBOM auditados e IAM restrito à conta da aplicação. Homologação real de duas bases públicas e recusa cruzada passaram, incluindo snapshots e referências de consulta; nenhuma ação comercial. T014 depende de login na candidata para desktop/celular, backup novo e promoção exata/etag. Não publicar em paralelo. Manifesto preparado em infra/gcp/producao/liberacao-microsoft-20261023.json; detalhes em specs/023-microsoft-ia/validacao.md.

## Microsoft IA publicado — 23/10/2026 15:18:47 Cuiabá

Operação exclusiva GCP concluída: guimaraes-teste-00085-gux recebe100%, worker guimaraes-microsoft-ia-00005-9f2 permanece privado. Backup novo1792782929396 SUCCESSFUL; origem/etag e15tags preservadas. Principal conferido autenticado em computador/formato celular. Referência de volta00076-mil mantida. Nenhuma migration/DDL ou ação comercial. Manifesto liberacao-microsoft-20261023.json; PR24 aberto para aprovação humana, sem merge pelo agente. A pendência de chave Gemini do revisor GitHub permanece adiada. Próxima publicação deve reconferir esta origem e etag, sem assumir LATEST ou remover tags.

## Conferência da candidata 00087-mig — Codex, 23/10/2026

Cloud Build04392d3f-836e-40c0-af41-d5b0691f9d57 SUCCESS, código7bb5eb2, digest02708a0272d2de9b4f70ab017999bd415e176828977813506fc9cafc4d7686e7; candidataReady sem tráfego, tagmercado. Produção segue00085-gux100%. O código Microsoft está preservado em7bb5eb2, mas o merge completo af6be360 do PR24 não é ancestral: faltam manifesto, NOTICE/SBOM e evidências de homologação/publicação. Consolidação em cópia isolada codex/consolidar-mercado-microsoft-20261023 preserva ambos, resolvendo só o conflito de coordenação por união. Não alterar migration nem promover essa candidata durante a conciliação. Não há novo operador GCP: o Codex realizou apenas consultas nesta rodada; a publicação iniciada pelo responsável permanece sob responsabilidade dele. O roteiro tudo prossegue para configuração de avisos internos após promover; separar conferência/publicação de ativação dos canais. A integração de autonomia do Harvey ainda exige fase própria; não manter um segundo executor de mercado em paralelo ao implementado nesta branch.

PR31 de consolidação aberto em rascunho. Main avançou durante a conferência com PR29/PR30 (diagnóstico e permissão do revisor Vertex), até86b4c17; ambas as correções foram incorporadas sem conflitos. Nenhuma nova operação GCP. Conferência visual exige login na URL da tagmercado e foi solicitada ao responsável. Não confirmar PROMOVER no processo antigo; o roteiro corrigido deve ser iniciado do commit consolidado, com imagem nova e backup obrigatório.

QA autenticada da candidata00087-mig concluída com rotina pública real, sem canais:183referências externas,72unidades acima da faixa,10alertas e zero tarefas. Sem mudança de preços/envios; snapshot público e projeção do grafo gravados na base compartilhada. Correções adicionais no PR31: textos não afirmam agenda0640 ativa (job ainda ausente), contagem de dias de propostas exige sequência sem interrupção, rótulo explicita referências externas.805testes e44jornadas locais passaram. Próxima imagem deve incluir essas correções e passar por candidata novamente; não reutilizar o prompt antigo. Sem deploy ou mudança de tráfego pelo Codex.

## Mercado consolidado publicado pelo Codex — 23/10/2026, após 18h20 Cuiabá

Rodrigo solicitou aplicar todas as correções. Produção já estava00088-jac/c3a08d6; a branch `mercado-autonomo` foi incorporada integralmente (incluindo a trava de avisos) na `codex/consolidar-mercado-microsoft-20261023`, PR31. Código publicado b6a263f, revisão00092-sox 100%, digest0926d1bd6e201386bc26dffa6d9a5ab37a64ff885037f10d770c38473c32fd86; backup1792793801841 SUCCESSFUL. Promoção exata/etag,16 tags mantidas; reversão imediata00088-jac, referências00085/00076 preservadas. CI/Qualidade/Segurança verdes;805 testes/8 API/44 jornadas. Sem migrations, DDL, envio ou mudança de preço.

Workflows guimaraes-mercado ativo, revisão000002-aa6 LOG_NONE; identidade gerenciada/papel padrão explicitamente autorizados por Rodrigo após bloqueio de revisão automática. Scheduler ENABLED 06h40 America/Cuiaba, domínio principal; nenhuma nova concessão na conta da aplicação. Ensaio11 fontes concluídas e2 falhas externas,294 referências externas (111 novas),zero envios/tarefas/mudanças. Disparo pela própria agenda aceito, execução b1b9776e-a392-43a3-b035-2496896705d0 concluída SUCCEEDED em 22:28:04Z. Painel final conferido autenticado na candidata em computador/celular; a sessão principal expirou, login solicitado para última conferência. PR31 para aprovação humana, sem merge próprio. Fonte de evidência: liberacao-mercado-consolidado-20261023.json e evidencias-consolidacao. Não promover candidatas antigas nem remover a configuração do executor ao publicar outra frente.

### Conferência principal encerrada — 23/10/2026, 20h13 Cuiabá

Rodrigo renovou o login. Domínio principal conferido autenticado em 1440×900 e 390×844: versão b6a263f6/00092-sox, mercado com 294 referências externas e 111 novas, Central com 22 coletores, grafo/comparativo regional com canvas móvel de 356px e saúde Microsoft confirmada às20:12:44. Sem erros no console, transbordamento ou ação comercial. Pendência visual encerrada; evidências qa-principal.json e capturas em specs/024-mercado-autonomo/evidencias-consolidacao. CI40033909122, Qualidade40033909278 e Segurança40033909836 aprovados no registro25fce52. Não houve novo deploy nem merge pelo agente nesta conferência.

## Avisos configurados na plataforma e rodízio dos concorrentes (Claude, 23/10/2026, noite)

Branch `mercado-autonomo`. Integra a `codex/consolidar-mercado-microsoft-20261023` (backup antes de promover) e o
`main` até o #30, mantendo a trava `MERCADO_AVISOS`.
- **Avisos:** seção nova em `/plataforma/mercado` com rotas `leiloes.mercado.avisos.*`. Registro `mercado_avisos`
  no schema leiloes, com segredos cifrados pelo `PAINEL_SEGREDO`.
- **Rodízio:** `/agentes/rodar` passa a coletar, ao final, uma fonte de concorrente por hora, se ainda houver
  folga de 90 s na rodada.
- **Rotina das 6h20:** recebe todas as fontes, com os concorrentes como rotativos.

Codex: a sua consolidação não tinha a trava dos avisos. Publique a partir desta branch, ou do `main` depois do
merge.


## 30/10/2026 — integração do menu modular para validação

Base preservada: 4c9a06df125cc2018beb455020703642cd53db69. Integração dos commits 3653323 e 155dbee do pacote menu-modular-20261030.bundle. A fonte única da navegação passa a ser navigation.config.ts; telas novas entram no config e não como Item em Plataforma.tsx. A árvore aprovada tem seis módulos, treze domínios e trinta e oito telas, além de Hoje.

Foram mantidos os avisos de edição não salva, proteção dos documentos em memória, confirmação de saída, gaveta de tablets e ponteiro de toque, áreas seguras e fechamento em mudanças de query. A busca prioriza o nome da tela e possui fechamento por toque.

Verificação local: pnpm verificar (40 tarefas, arquitetura e licenças); 125 jornadas PWA; 22 testes do portal (quatro exclusivos de outro formato ignorados); 15 testes unitários de navegação e 15 conferências adicionais de toque. Publicação nesta etapa: candidata sem tráfego, para validação do menu.
