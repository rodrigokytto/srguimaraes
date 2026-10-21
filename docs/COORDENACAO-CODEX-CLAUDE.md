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
