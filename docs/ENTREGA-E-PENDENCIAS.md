# Entrega técnica e pendências — Imob Fácil

**Data:** 23/10/2026 · **Base:** Imob_facil-unificada · **Frentes:** 014, 015 e 016.

## Resumo executivo
O código local conecta pedido imobiliário, Cliente 360 e oportunidade CRM; centraliza a decisão de consentimentos e a reserva de contatos; vincula oportunidade a contrato e calcula receita liquidada pela fonte financeira. A entrega é de desenvolvimento validado localmente, não de implantação/homologação concluída.

## Conteúdo do pacote
Fonte atual do monorepo (inclui alterações das três frentes), aplicações, módulos, migrations, testes, lockfile, documentação, especificações e instruções de infraestrutura. `MANIFESTO.json` informa hashes/tamanhos e arquivos omitidos. ZIP externo possui SHA-256 próprio.

Exclusões: Git, dependências instaladas, caches, builds, resultados temporários, `.env*`, configuração MCP local, arquivos de credenciais identificados e diretórios de dados/backups. Não inclui as duas versões antigas completas: elas foram referências de análise. O pacote não é backup de banco nem imagem executável pronta para produção. Verificação de padrões de segredo é adicional, não certificação de ausência de toda informação sensível possível.

## O que está implementado

As amostras públicas versionadas do acervo imobiliário, leilões, IBGE/BCB e SINAPI foram incluídas porque são dependências de execução/testes. Isso não inclui cadastros operacionais de leads ou cópia do banco de clientes.

| Capacidade | Entrega | Evidência principal |
|---|---|---|
| Proteção de dados | Mascaramento legado e isolamento de decisão IA | testes Pessoas/IA |
| Pedidos no C360 | Identificação e atendimento idempotentes | pedidos-pessoas.test.ts |
| Pedidos no CRM | Funil, oportunidade, origem e próxima ação | operacao-comercial.test.ts |
| Consentimentos | Decisão Core+C360 por finalidade e empresa; revogação mais recente | consentimentos.test.ts e integração |
| Contatos | Reserva SQL por pessoa, cota 4/30 dias, intervalo 48h, histórico combinado | operacao-comercial.test.ts |
| WhatsApp | Falha fechada, incerteza sem retry cego, conciliação administrativa | testes Canais/Meta |
| Outbox de origem | Pedido e intenção de evento juntos na transação PostgreSQL | repositorio-pg.test.ts |
| Recuperação | Consumidores com IDs estáveis e confirmação persistida individual | eventos.test.ts |
| Fechamento | Vínculo oportunidade/contrato com empresa e pessoa canônica | fechamento.test.ts |
| Receita | Comissão/taxa liquidada menos estorno; terceiros não contam | fechamento.test.ts |
| Assistente | Moderação obrigatória, resposta determinística e camada mobile corrigida | testes IA/imobiliária/E2E da fase 014 |

## Como instalar e validar
1. Extrair em diretório limpo. Conferir SHA-256 do ZIP e os hashes do manifesto.
2. Usar Node/pnpm compatíveis com `package.json`; instalar com `pnpm install --frozen-lockfile`.
3. Executar `pnpm verificar` e `pnpm lint`. O hook de instalação pode depender de estar em repositório Git; inicializar um repositório local se for manter o projeto extraído.
4. Para navegação estática: `pnpm e2e` com navegadores Playwright disponíveis.
5. Para homologação SQL: provisionar PostgreSQL descartável conforme README/infra, configurar ambiente externamente e executar `TESTES_INTEGRACAO=1 pnpm test`.
6. Aplicar migrations pelo runner existente; não executar SQL avulso em banco de cliente sem backup e ensaio de restauração.

### Migrations adicionadas
- `mod-crm/0003_operacao_comercial.sql` (só `crm.contato_reserva`; no pacote era 0002)
- `mod-crm/0004_fechamento.sql` (no pacote era 0003)
- `mod-imobiliaria/0005_eventos_pedido.sql` (fila com ordem de chegada, reserva, recuo e limpeza de dados pessoais)

`mod-core/0003_consentimento_empresa.sql` já estava aplicada em produção: vale a versão do `main`.

São aditivas. Contratos existentes continuam publicados sem confirmação; cobranças sem classificação não contam como receita. Consentimentos legados sem empresa não autorizam marketing próprio em todas as empresas. Links antigos do proprietário sem versão/prazo precisam ser reemitidos.

## Operação dos fluxos novos
- `POST /interno/eventos/reprocessar`: protegido pelo token operacional existente; drena outbox da imobiliária e depois o barramento. Agendador externo precisa chamar com tenant e limite. Não há scheduler implantado por esta entrega.
- `crm.fechamento.vincular`: exige permissão de gravação CRM; contrato da mesma empresa/pessoa. Não marca automaticamente oportunidade como ganha nem prova assinatura digital.
- `crm.fechamento.resumo`: consulta a fonte Portal ao vivo, refletindo estornos sem projetar saldos duplicados.
- `POST /api/gestao-portal/contratos/:id/confirmar`: confirmação administrativa com data/evidência, sujeita à permissão de gestão. Não substitui assinatura eletrônica verificável.
- `canais.envios.conciliar`: supervisão registra a verificação externa; resultado confirmado não pode regredir.

## O que falta — ordem recomendada

| Prioridade | Pendência | Aceite verificável | Responsável sugerido |
|---|---|---|---|
| P0 | Homologar PostgreSQL real e múltiplas réplicas | Concorrência, RLS, rollback, restart e restore com evidências | Backend/infra |
| P0 | Homologar Meta e conciliação bancária | Sandbox/conta teste, webhook assinado, retry, timeout e estorno | Integrações |
| P0 | Agendador/observabilidade de replay | Recuperar após queda sem novo pedido; alertas de fila acumulada | Infra/backend |
| P0 | Retenção de PII em pedidos/outbox | Revogação/anonimização/expurgo verificáveis em fontes e backups | Backend/produto |
| P1 | UI de fechamento e conciliação | Equipe completa vínculo/consulta/erro por teclado e celular | Frontend/produto |
| P1 | Identidade portal dos clientes antigos | Vinculação canônica revisada, sem inferência automática por telefone | Operação/backend |
| P1 | Assinatura, cancelamento e aditivo contratual | Evidência validável e histórico imutável; impacto financeiro conciliado | Produto/jurídico/backend |
| P1 | Reconciliar identidades durante disparos | Fusão/separação concorrente não contorna cota; múltiplos processos | Backend |
| P1 | Autoridade visível de consentimentos | C360 mostra decisões Core e explica autorização/revogação por empresa | Backend/frontend |
| P1 | Idempotência da submissão pública | Mesmo retry HTTP não cria outro pedido; chave não expõe PII | Backend/frontend |
| P1 | Backfill controlado de pedidos/eventos antigos | Ensaio, contagens, conflitos, reversão e aprovação de operação | Dados/backend |
| P1 | Confirmações de todos consumidores | Auditar efeitos anteriores ao ack e tornar cada efeito idempotente | Backend |
| P1 | SEO do host comercial | Canonical/sitemap/robots coerentes, renderização pública rastreável | Frontend/marketing |
| P1 | Telemetria comercial | Coortes pedido→visita→contrato→comissão com denominadores | Produto/dados |
| P2 | Experiência e acessibilidade completa | Auditoria teclado/leitor de tela, erros e jornada mobile | Design/frontend |
| P2 | Otimização de desempenho | Baseline Web Vitals, carga SQL e custos; melhoria medida | Engenharia |
| P2 | Completar projeções do grafo | Todos eventos declarados, proveniência e compensação; backfill testado | Dados |
| P2 | Governança e custo persistente de IA | Provedores permitidos, aprovação/persistência única, orçamento real | IA/backend |
| P2 | Piloto comercial | Baseline e ganhos medidos em visitas, contratos, margem e retenção | Negócio |

## Limitações que precisam permanecer explícitas
- Outbox de origem implementado para novos pedidos imobiliários; não generalizado a todas escritas dos módulos.
- Crash após efeito do consumidor e antes do ack ainda pode repetir esse consumidor: garantia é pelo menos uma vez, não exactly-once.
- Consumidores novos não recebem automaticamente histórico já entregue; exigem backfill controlado. Assinaturas legadas sem nome explícito devem migrar para IDs estáveis.
- Repositório em arquivo conserva estado exportável, mas grava em lote e não tem durabilidade/transação PostgreSQL.
- Oportunidade, contrato confirmado e receita são estados distintos; não há automação de reconhecimento contábil/fiscal integral.
- Documento de confirmação é declaração administrativa; evidência deve ser conferida por operador autorizado.
- Docker ausente no ambiente desta sessão; testes SQL locais usam PGlite. Onze testes externos são ignorados pelo gate padrão.
- Não houve deploy nem aplicação de migrations em banco real.

## Verificações desta frente
```text
pnpm verificar: 40 successful, 40 total (34 cached)
Arquitetura: 415 módulos, 1464 dependências, sem violações
Licenças: 20 workspaces aprovados
pnpm lint: 353 arquivos, aprovado
git diff --check: aprovado
Playwright: 8 passed (8.7s), desktop/celular
```

API: 46 testes aprovados e 7 externos ignorados; imobiliária: 122 aprovados; SDK: 11 aprovados. Onze testes externos ignorados no conjunto DB/portal/API. Build mantém aviso de chunks acima de 500 kB; SDK IA mantém aviso de formato de imagem descontinuado. Não foram silenciados. Detalhes anteriores em `docs/DESENVOLVIMENTO-CONSOLIDACAO.md`; escopo em `specs/016-eventos-fechamento-entrega/`.

## União com o main — 23/10/2026

O pacote foi feito sobre `e8411d1`; o `main` já tinha a onda A em produção (`62001e4`). Branch `entrega-016`.

| Tema | Decisão |
|---|---|
| `core/0003_consentimento_empresa.sql` | Fica a versão de produção (idempotente). A do pacote mudaria o checksum e falharia em "coluna já existe". |
| Numeração do CRM | `0002_operacao_comercial` → `0003`, `0003_fechamento` → `0004` (produção tem `0002_acoes_comerciais`). |
| Limite de contato | Fonte única: `crm.contatos` (reserva com trava por pessoa canônica). Canais deixa de contar à parte; `limiteContatoExterno` sai. |
| Pedido do site → oportunidade | Fica o fluxo da onda A (`pessoas.lead.vinculado`, id determinístico). A ingestão paralela (`pessoas.pedido.identificado`, `operacao.ts`, `pedido_id`, `entrada_site`) saiu para não duplicar oportunidade. |
| Decisão de consentimento | Regra conservadora do main: revogação no Core e negativa no C360 prevalecem; reenvio da origem não reautoriza. Identidade canônica considera os apelidos. Revogação por empresa fica na empresa. |
| Consentimento do site | Continua registrando atendimento e, com a caixa marcada, `compartilhamento_grupo`; não concede marketing próprio. |
| Reprocessamento | `pessoas.lead.vinculado` e `crm.oportunidade.criada` com id estável: replay não repete. |
| Fila do pedido | `criado_em`, `FOR UPDATE SKIP LOCKED` com prazo, recuo até 1 h, 20 tentativas; ao entregar, nome/telefone/e-mail saem do envelope. |
| Reserva esquecida | Bloqueia até 24 h; depois conta como contato feito (respeita 4/30 dias e 48 h). |
| Receita do fechamento | `crm.fechamento.resumo` exige `portal.financeiro`; o vínculo não devolve valores. |

Revisão independente do código encontrou 12 pontos; os de consentimento, reserva presa, diário local, replay após unificação e reserva manual entre empresas foram corrigidos com teste de regressão.

Verificação da união: `pnpm verificar` (795 testes, 40 tarefas), arquitetura sem violações (476 módulos/1653 dependências),
licenças em 20 workspaces, knip e Biome dos arquivos alterados aprovados; `pnpm test:prd` com Postgres 16 real (8 testes de API
e 40 jornadas computador/celular); `pnpm e2e` 10 aprovados. Ensaio de migrations em Postgres 16.15: estado do `main` (31 arquivos)
→ aplicou só as 3 novas → verificou 34 → segunda execução aplicou 0. Papel de runtime sem DDL e RLS isolando tenant nas três
tabelas novas.

Continua pendente o que está na tabela "O que falta" acima, em especial homologar Meta e bancos, agendador do reprocessamento,
UI de fechamento e retenção de dados pessoais no outbox geral do barramento (a fila do pedido já limpa ao entregar).
