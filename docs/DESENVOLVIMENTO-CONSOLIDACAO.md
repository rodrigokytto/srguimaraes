# Desenvolvimento da consolidação

## Fase 016 — eventos e fechamento (23/10/2026)

Pedido/outbox atômicos no schema imobiliaria; confirmação individual por consumidor estável no barramento; replay autenticado drena origem e barramento. Contrato vinculado ao CRM pela mesma pessoa/empresa, confirmação administrativa distinta de publicação e receita obtida da fonte financeira (comissão/taxa liquidada menos estorno).

Verificação final: `pnpm verificar` exit 0, 40/40 tarefas (34 cache); arquitetura 415 módulos/1464 dependências sem violações; licenças 20 workspaces. `pnpm lint` e `git diff --check` aprovados. Playwright desktop/celular: 8 testes aprovados (8,7 s). Teste de rollback de outbox em PGlite, recuperação de consumidor após reinício e vínculo financeiro com estorno aprovados. Onze testes externos continuam ignorados.

Entrega e pendências atualizadas em [ENTREGA-E-PENDENCIAS.md](ENTREGA-E-PENDENCIAS.md). Documento da entrega prevalece sobre itens das fases anteriores já atendidos. Pacote gerado por `scripts/empacotar-entrega.py`, com manifesto por arquivo e SHA-256 externo; contém workspace atual sem Git/.env/dependências/dados operacionais. Não houve deploy.

## Fase 015 — operação comercial integrada (23/10/2026)

### Entrega local
- Consumidor `pessoas.pedido.identificado` cria oportunidade no CRM, funil de entrada por empresa e próxima ação imediata. Chave única tenant/empresa/pedido e trava transacional evitam duplicação. Validação de etapa/funil impede movimentação inválida.
- `core.consentimentos` concentra a decisão de autorização consultando Core e C360 por serviços. Decisão mais recente prevalece; empate favorece negativa/revogação. Marketing próprio requer empresa. As provas continuam nas fontes originais: não houve migração destrutiva dos cadastros.
- `crm.contatos` reúne atividades CRM, reservas e histórico Canais. Reserva por pessoa canônica sob advisory lock; quatro contatos na janela `(agora − 30 dias, agora]`, intervalo de 48h, chave idempotente vinculada a empresa/pessoa/canal.
- Canais reserva a cota antes da chamada externa, revalida consentimento e reconcilia confirmações locais. Timeout, HTTP 5xx e sucesso sem ID passam a resultado incerto, sem retry automático. Processamento interrompido não é retomado cegamente.
- `canais.envios.conciliar` exige supervisão, evidência e ID do provedor quando enviado; grava o resultado local atomicamente. “Não enviado” comprovado libera a reserva; confirmado não pode regredir para não enviado. Repetir a conciliação permite recuperar falha entre atualização local e global.
- Rotas manuais `crm.contato.reservar/confirmar/cancelar` exigem `crm.contato.gravar`. Confirmações já consumidas não são canceladas.

### Migração e operação
Aplicar pelo runner existente, em ambiente autorizado, antes da nova API:
1. `packages/mod-core/migrations/0003_consentimento_empresa.sql` — escopo de empresa aditivo.
2. `packages/mod-crm/migrations/0002_operacao_comercial.sql` — funil de entrada, pedido único e reserva com RLS.

Não foram aplicadas migrations a banco real. Ensaios executam em PGlite descartável com papel restrito. Preservar evidências antigas; concessão legada sem empresa não autoriza automaticamente marketing próprio de todas as empresas. Instalações devem habilitar CRM e manter conexão SQL disponível para marketing; ausência da autoridade bloqueia ofertas, não respostas solicitadas.

Conciliação é uma API administrativa nesta fase; não foi criada uma nova tela. Um supervisor deve consultar o provedor, registrar evidência sem dados pessoais e confirmar enviado (com wamid) ou não enviado. A API não faz consulta automática ao provedor para comprovar a declaração do supervisor.

### Verificação e limites
Testes integrados cobrem pedido público→C360→CRM, replay concorrente, isolamento, revogação entre fontes, permissão, histórico agregado, fronteiras de 48h/30 dias, dez reservas concorrentes, continuidade em nova instância do serviço, aliases e resultado incerto/conciliação. Adaptador externo é falso; não foram enviadas mensagens reais.

Docker continua indisponível (`command not found`). PGlite valida SQL/RLS/lógica, mas não comprova locks em múltiplos processos PostgreSQL. Mudança concorrente de identidade entre módulos ainda não usa transação distribuída; separar/fundir pessoas durante disparos exige homologação específica. Contatos legados sem identidade ou com IDs incompatíveis precisam reconciliação assistida; não se infere pessoa pelo telefone nesta fase. Novas chamadas devem usar o serviço, não gravar atividades ativas diretamente.

O sistema de consentimentos é uma autoridade de decisão unificada, não um único armazenamento físico. Tela/resumo de consentimentos no C360 ainda não projeta automaticamente concessões feitas diretamente no Core. Atomicidade pedido/outbox, contrato/receita e homologação externa continuam no backlog.

Resultado final dos gates desta fase (23/10/2026):

```text
pnpm verificar
Tasks: 40 successful, 40 total
Cached: 32 cached, 40 total
✔ no dependency violations found (412 modules, 1441 dependencies cruised)
✓ Licenças conferidas em 20 workspaces.

pnpm lint
Checked 353 files. No fixes applied.

git diff --check
Exit code: 0
```

A API passou 45 testes, incluindo sete cenários da nova operação comercial. Canais passou 45 testes, incluindo três do adaptador HTTP com falha incerta. Core passou sete testes. Onze testes condicionais de PostgreSQL externo continuam ignorados no gate padrão. Os quatro arquivos TypeScript novos foram também verificados explicitamente pelo Biome, pois arquivos não rastreados podem não entrar no lint por diferença.

Não houve alteração visual nesta fase; os oito E2E desktop/celular aprovados pertencem à fase anterior, sem nova execução nesta rodada. Gate técnico não equivale à homologação Meta ou à validação de concorrência entre réplicas reais.

Data de início: 22/10/2026. Base: `reports/Diagnóstico e crescimento da plataforma.md`.

## Situação

Implementação incremental em andamento. Este documento distingue alterações locais, validações e trabalho restante. Não houve deploy, commit ou alteração do ambiente publicado.

## Ambiente e baseline

- `pnpm install --frozen-lockfile`: aprovado; 636 pacotes instalados a partir do cache.
- Baseline `pnpm verificar`: exit 0, 40 tarefas, arquitetura sem violações (405 módulos/1397 dependências), licenças em 20 workspaces.
- Docker: `command not found`. PostgreSQL externo, restart/restore e múltiplas réplicas persistentes não homologados.
- Exclusão previamente preparada de `docs/PEDIDO-CODEX-UNIFICACAO-20261022.md` preservada.
- Dependência de desenvolvimento Faker já usada no monorepo declarada também na API para os novos testes sintéticos. Lockfile atualizado offline, sem mudança de versão.

## Rastreabilidade do primeiro incremento

| Achado | Alteração local | Evidência | Limite residual |
|---|---|---|---|
| F01 | Mascaramento no criar/buscar/perfil legado conforme `pessoas.ver_dados_completos` | `mod-pessoas/src/legado.test.ts`, PGlite com papel restrito | Auditoria unificada de todas as leituras sensíveis ainda pendente |
| F02 | Consentimento e opt-out revalidados antes do despacho e retry de marketing | `mod-canais/src/modulo.test.ts`, revogação e reprocesso manual | Reserva atômica global e contabilização CRM+Canais ainda pendentes |
| F03 | Prontidão recusa lista vazia, inclui pool base; papel base validado em produção estrita | `apps/api/src/producao.test.ts` | Política de ativação de produção ainda depende do perfil explícito |
| F04 | Atendimento público separado do redator; aprovação/bloqueio/moderação respeitados; rota moderada sem guarda não chama modelo | `mod-ia/src/cerebro.test.ts`, `mod-imobiliaria/src/valor.test.ts` | Qualidade factual do modelo real e homologação da guarda ainda pendentes |
| F05 | Decisão/edição de aprendizado exige propriedade do tenant; regra global não pode ser alterada por administrador de tenant | `mod-ia/src/painel.test.ts` | Decisão legada ainda não converge integralmente com persistência/caixa |
| F06 | Pedido passa a identificar cadastro e atendimento no C360; notificação mínima para integração seguinte | `mod-pessoas/src/pedidos.test.ts`, `apps/api/src/pedidos-pessoas.test.ts` | Criação automática de oportunidade CRM e fechamento completo ainda pendentes |
| F09 | Recuperação de processamento abandonado após 5 min, reserva na publicação, proteção contra conclusão de executor antigo | `modulo-sdk/src/eventos.test.ts` | Atomicidade domínio/outbox e confirmação por consumidor ainda pendentes; processamento continua pelo menos uma vez |
| F10 | Consumidores de venda/OS alinhados à ótica, cancelamento/devolução projetados, centavos preservados; medição inclui empresa | `mod-dados/src/grafo.test.ts`, `mod-otica/src/modulo.test.ts`, `mod-construtora/src/modulo.test.ts` | Nem todos eventos de construtora/produtos estão conectados; backfill não executado |
| F13 | Token versionado assinado com prazo de 30 dias; segredo estável injetado pelo catálogo | `mod-imobiliaria/src/valor.test.ts` | Revogação individual por imóvel não implementada; rotação do segredo revoga o conjunto |
| F14 | Aviso não usa conversa de outra empresa; enfileirar não retorna enviado; repetição consulta estado real | `mod-canais/src/avisos.test.ts` | Atualização automática do aviso na ótica por webhook ainda pendente |
| F21 | Diálogo do assistente acima do aviso de privacidade, que bloqueava Enviar no celular | `e2e/site.spec.ts` com aviso visível | Auditoria ampla de foco, leitor de tela e acessibilidade ainda pendente |

Os caminhos `mod-*` acima são relativos a `packages/`.

## Mudanças de comportamento para operação

1. Administrador sem `pessoas.ver_dados_completos` recebe documento/nascimento/contato mascarados também nas rotas antigas.
2. Falta de guarda em rota moderada retorna bloqueio com necessidade de aprovação. O assistente público permanece útil com resposta determinística.
3. `PROPRIETARIO_SEGREDO`, quando fornecido, prevalece sobre `PAINEL_SEGREDO`. Em produção estrita o segredo do painel já é obrigatório. Instalação de desenvolvimento sem ambos continua com segredo efêmero.
4. Links antigos do proprietário, sem versão/prazo, deixam de ser aceitos; emitir novos links na migração autorizada. Prazo inicial de 30 dias é a política local implementada, ajustável em incremento específico se necessário.
5. Aviso apenas enfileirado retorna `enviado: false`, `enfileirado: true`. Consumidores antigos passam a exibir pendente em vez de falsa confirmação. A leitura da fila é a fonte do estado real.
6. Reprocessamento de outbox pode executar novamente consumidores após lease expirada; seus efeitos precisam ser idempotentes. O token da reserva protege o estado do diário, não elimina efeitos externos duplicados.
7. Novos pedidos alimentam Pessoas quando o módulo está ativo. Não há importação retroativa nem concessão automática de marketing.

## Verificações

- Testes de regressão foram executados antes das correções e falharam nos caminhos descritos.
- Os testes focados de autorização, consentimento, IA pública, tokens, outbox, projeção ótica e pedidos/C360 passaram após as correções.
- `pnpm lint`: aprovado, 353 arquivos verificados em relação ao main; formatação aplicada somente nos arquivos desta entrega.
- `git diff --check`: aprovado na revisão intermediária.
- `env -u E2E_URL pnpm e2e`: resultado final exit 0, **8 testes aprovados** em desktop/celular, incluindo assistente com aviso de privacidade visível. Antes da correção o cenário celular expirava em 30 segundos; após corrigir a camada, concluiu em 313 ms nessa execução (não é benchmark).
- `pnpm verificar`: resultado final exit 0, **40 tarefas aprovadas**, 30 em cache; arquitetura sem violações (**408 módulos/1415 dependências**), licenças em **20 workspaces**. Inclui 81 testes de Pessoas, 70 de IA, 121 da imobiliária, 41 de Canais, 10 de Dados, 10 do SDK e 38 da API.
- Onze testes que exigem PostgreSQL externo permanecem ignorados pelo gate padrão (DB: 3, portal: 1, API: 7); Docker ausente impede homologá-los aqui.
- Biome dos três novos arquivos de teste: aprovado explicitamente, além do lint do projeto. `git diff --check` final aprovado.
- Aviso existente do build: chunks acima de 500 kB; não equivale a medição de Web Vitals. Aviso existente do SDK IA: formato de conteúdo de imagem descontinuado.

## Próximos incrementos obrigatórios

1. Autoridade única de identidade/consentimentos e limite global transacional.
2. Oportunidade CRM idempotente, papéis e funis, vínculo pedido→contrato→receita.
3. Outbox na transação de origem, confirmação por consumidor, scheduler e reconciliação.
4. Completar projeções de módulos, compensações e backfill controlado.
5. Persistir/aprovar aprendizados de IA com caminho único, impor política de provedores e orçamento persistente.
6. Retenção e direitos do titular cobrindo outbox, texto livre, projeções e backups.
7. Host comercial, SEO renderizado, atribuição/coortes e acessibilidade completa.
8. Homologar PostgreSQL real, restauração, carga, integrações externas e migração.
9. Baseline de negócio, piloto com clientes, métricas de visita/contrato/margem/retenção.

Esses itens não são considerados concluídos pelo gate técnico deste incremento.

## Saída resumida da verificação final

```text
Tasks: 40 successful, 40 total
Cached: 30 cached, 40 total
✔ no dependency violations found (408 modules, 1415 dependencies cruised)
✓ Licenças conferidas em 20 workspaces.
Exit code: 0

Playwright: 8 passed (7.8s)
Exit code: 0
```
