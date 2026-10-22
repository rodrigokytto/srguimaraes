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
