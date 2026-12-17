# Pedido ao Codex — unir tudo numa linha só, publicar junto e inovar para vender mais

Responsável: Rodrigo Gonçalves. Data: 22/10/2026. Autor do levantamento: Claude (sessão desta conversa).
Este arquivo é a fonte de verdade da tarefa. Leia inteiro antes de mexer em branch, banco ou serviço.

## 0. Regra de ouro (vale até a troca terminar)

1. **Um operador só em produção.** Enquanto esta tarefa estiver aberta, só o Codex publica no serviço `guimaraes-teste`, roda jobs no banco `guimaraes-pg` e mexe em tráfego. Nenhuma outra sessão (Claude, Manus ou outra do Codex) faz deploy, job ou `update-traffic`.
2. **Nada de apagar.** Nenhum `DROP`, `DELETE` ou remoção de schema/tabela/tag de revisão. O que sai do código fica no banco, sem uso.
3. **Migrations já aplicadas não mudam um byte** (o runner confere SHA-256). Correção vira arquivo novo.
4. **Candidata sempre sem tráfego**, conferida pela URL da tag, e promoção da revisão exata. Reversão = voltar 100% para a revisão anterior anotada.
5. Tudo em português do Brasil. Conventional Commits. Sem merge do próprio PR.

## 1. Onde estamos (22/10/2026, 18h de Cuiabá)

### Produção
- Serviço `guimaraes-teste` (projeto `gcp-projeto-guimaraes`, `us-central1`), domínios `nossaguimaraes.kytto.com.br` (principal) e `guimaraes.kytto.com.br`.
- Tráfego 100%: **`guimaraes-teste-reaisf224f16`** (tag `credito-reais`, commit `f224f16` — "preserva conversão monetária dos formulários existentes"). Revisão anterior estável: `guimaraes-teste-prd87b5f99` (tag `auditoria-prd`).
- Módulos ativos no ar: `core, pessoas, crm, ia, imobiliaria, dados, fiscal, integracoes, automacao, oportunidades, otica, leiloes, portal, construtora, c360`.
- Banco `guimaraes-pg`. Backups sob demanda de hoje: `1792691697326`, `1792693011190`, `1792693823322` (todos `SUCCESSFUL`). Usuário de runtime `guimaraes_runtime` (segredo `guimaraes-runtime-mesa-url`).
- Migrations que **já estão aplicadas** em produção além das da sua linha (um job da plataforma-completa rodou às 18:37 UTC e parou no Cérebro): `pessoas/0002_cliente360.sql`, `construtora/0002_sinapi.sql`, `canais/0001_canais.sql`, `documentos/0001_documentos.sql`, `credito/0001_credito.sql`. Só acrescentam tabelas/colunas; o site atual segue funcionando com elas. **Atenção:** a `pessoas/0002` troca o índice único de `pessoas.pessoa(tenant_id, documento)` por índice comum (documento divergente vira pendência de revisão, não erro).
- Ainda **não** aplicadas: `core/0002_lembrete_saude_visual.sql` (ótica inteligente: finalidade de consentimento para lembrete de renovação de receita), `ia/0001_ia.sql`, `ia/0002_legado_cerebro.sql`, `leiloes/0003_fontes_parceiros.sql`, `leiloes/0004_analise_unificada.sql`.

### Branches que entram na união
| Branch | Dono | O que tem |
|---|---|---|
| `plataforma-unificada` (`54d8bef`, ver item 2) | Claude (duas sessões) | `plataforma-completa` + `codex/correcoes-auditoria-20261022` + `otica-inteligente`, já unidas e testadas |
| `codex/credito-reais-referencias-20261022` (`f224f16`, no ar) | Codex | conversão monetária e referências reais no crédito do portal |
| `codex/credito-multimodal-20261022` | Codex | crédito multimodal (tag `credito-multimodal`) |
| `codex/mesa-inteligente-20261022` | Codex | mesa de crédito inteligente (tag `credito-inteligente`) |
| `codex/radar-mercado-tga-20261022` | Codex | radar de mercado de Tangará (tag `radar-mercado`) |

## 2. O que a `plataforma-unificada` já resolveu (não refazer)

Base: `plataforma-completa@f226b2b` + merge de `codex/correcoes-auditoria-20261022@bacdc60` (commit `43ab652`), depois `plataforma-completa@da92fe2` e `otica-inteligente` (ótica inteligente: leitura de receita por IA com modelo aberto ou Vertex, OS inteligente, balcão, provador, estoque e laboratório, crediário, lembrete de renovação com consentimento próprio e aviso de utilidade pelo WhatsApp a quem já conversou), até `54d8bef`.

**Decisões tomadas pelo responsável** (manter):
- **Um Cliente 360 só: o do `mod-pessoas`** (unificação revisável com desfazer, fonética BR, segmentos JsonLogic, RFM/scores com motivos, LGPD com máscara e auditoria, receita barrada em 3 camadas). O `mod-c360` sai do código; o schema `c360` fica no banco sem uso (o 360 publicado estava vazio).
- **Um Cérebro só: o desta linha** (`mod-ia`, 9 abas, governança). O Cérebro da outra sessão sai do código; registros dele no schema `ia` são preservados como `legado_<tipo>` por `ia/0002_legado_cerebro.sql` (só linhas anteriores à chegada de `ia/0001_ia.sql`, e só se `ia/0001_registros.sql` estiver aplicada).
- **Construtora completa** (SINAPI, CPM/Gantt, diário, medições com curva S/EVM, compras, venda na planta com INCC, SAC/Price). A migration `construtora/0001_registros.sql` original foi mantida; SINAPI em `0002`.
- **Radar único em `mod-leiloes`** (o módulo `oportunidades` foi unido; schema `oportunidades` fica sem uso).
- Mantidos da sua linha: ponte Harvey, privacidade por HTTP, `atualizar-url-publica`, `concederPermissoesRuntime` (com sequências), agendar visita e novo pedido no painel, filtros dos agentes, menu por permissão.

**Correções feitas na validação:**
- `ia/0001_ia.sql` cria a política de RLS só se não existir (o job das 18:37 falhou exatamente aí).
- Painel do radar não espera mais o BCB (máximo 3 s, `esperaFontesMs`), com teste.
- Menu esconde telas de módulos desligados (`ambiente.modulos`) e mapeia permissão por tela.
- Telas que ficavam mais largas que o celular (texto para leitor de tela em tabela larga; cabeçalho/abas sem quebra).
- `testar-imagem.sh` usa a lista de módulos de produção e consulta `ia.painel.resumo`, `pessoas.clientes.resumo`, `canais.resumo`.
- **`credito` depende de `documentos`**, e `documentos` exige `DOCUMENTOS_GCS` (bucket privado) em produção. Sem bucket, os dois ficam desligados; com bucket, entram juntos.

**Evidências:** 543 testes; tipos 20/20; arquitetura sem violação (389 módulos); licenças 20 workspaces; knip limpo; E2E portal 26/26 (computador e celular); E2E site 6/6; `pnpm test:prd` aprovado (22 testes de navegador em modo produção, usuário restrito); **simulação em Postgres 16 com o histórico real de produção** (migrations da sua linha + as 5 do job das 18:37): reproduz a falha antiga e, com a unificada, aplica só as 4 pendentes, `verificarMigracoes` confere 26, RLS forçado. Imagem do Cloud Build `1160f74e-cc1d-4989-89d7-70ffedad4cb1` validada:
`us-central1-docker.pkg.dev/gcp-projeto-guimaraes/imob-facil/guimaraes-producao@sha256:e33d6bb2cd9b311a75f8bffce19c70a2e8ab08918e9332c5bc766bd46dad9c19`
(gerada de `6f971e2`; **já está desatualizada** — a unificada recebeu a ótica inteligente depois. Gere outra a partir do commit final).

## 3. Tarefa: unir

1. `git fetch origin` e crie `integracao-final-20261022` a partir de `origin/plataforma-unificada`.
2. Una, nesta ordem, resolvendo conflitos pelas regras do item 4:
   1. `origin/codex/radar-mercado-tga-20261022`
   2. `origin/codex/mesa-inteligente-20261022`
   3. `origin/codex/credito-multimodal-20261022`
   4. `origin/codex/credito-reais-referencias-20261022` (é o que está no ar: nada dele pode se perder)
   5. Confira se `origin/plataforma-completa` e `origin/otica-inteligente` receberam algo depois de `da92fe2`/`7b4f4d8`; se sim, una também.
3. Depois de cada merge: `pnpm typecheck` e os testes dos pacotes tocados. No fim, o item 6 inteiro.

## 4. Regras de conflito

- **Cliente 360:** qualquer uso de `c360.*` (rotas, permissões `c360.ler` etc., tela `Cliente360.tsx`, `/plataforma/clientes-360`) vira o equivalente em `pessoas.clientes.*`, permissões `pessoas.*` e `/plataforma/cliente-360`. Se suas branches de crédito leem o 360, use o serviço/ferramentas declarados do `mod-pessoas` (`pessoas_resumo_atendimento`, `pessoas.vinculos`), nunca a tabela.
- **Cérebro:** mantenha o `mod-ia` da unificada. Se suas branches chamam `ia.painel` (forma antiga) ou `ia.administrar`, troque por `ia.painel.*` e `ia.ler/ia.configurar/ia.aprovar`.
- **Crédito:** existem dois mundos — a mesa do `mod-portal` (sua: propostas do portal, conversão em reais, multimodal, inteligente) e o `mod-credito` (dossiê, checklist, consentimento SCR/birô, alçadas, decisão humana). **Mantenha os dois e ligue-os**: a proposta do portal abre/atualiza um dossiê no `mod-credito` por evento ou serviço declarado (sem ler tabela alheia); a tela "Mesa de crédito" mostra a fila única. Conversão monetária (`f224f16`) vale para os formulários dos dois.
- **Radar:** tudo em `mod-leiloes`. Fontes novas do `radar-mercado-tga` entram como fonte do radar unificado, com proveniência e cache.
- **Migrations:** nunca editar arquivo já aplicado em produção (lista no item 1). Arquivo novo numerado em sequência por módulo. Teste sempre contra a simulação do item 6.3.
- **`MODULOS_HABILITADOS` de produção** (até existir bucket): `core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes`. Com bucket privado: acrescente `documentos,credito` e `DOCUMENTOS_GCS=gs://<bucket>/documentos`.
- **LGPD:** receita oftalmológica fora do 360, grafo, agentes e eventos; oferta entre empresas só com `compartilhamento_grupo`; limite de contato do grupo (4 em 30 dias, 48 h). Nada de CPF/telefone/e-mail em log, URL ou prompt.

## 5. Tarefa: subir

Use `infra/gcp/producao/trocar-para-unificada.sh` (etapas separadas; nada promove sozinho):
1. `pnpm verificar`, `KNIP_DISABLE_RAW_TRANSFER=1 pnpm codigo-morto`, `pnpm e2e`, `pnpm e2e:portal`, `pnpm test:prd`.
2. Cópia limpa do commit → `node scripts/construir-imagem-producao.mjs --executar` → aguardar `SUCCESS` e a linha "Imagem validada" → anotar o digest.
3. Backup sob demanda novo do `guimaraes-pg` e anotar o ID.
4. `trocar-para-unificada.sh conferir` — anote a revisão com 100% (hoje `guimaraes-teste-reaisf224f16`).
5. `… migrar <imagem@sha256> <segredo-de-migração:versão>` — confirme com o responsável qual segredo é a conexão de migração atual (`guimaraes-database-url` v2 de 22/10 17:20, ou `guimaraes-database-url-rotacao-mesa`). Esperado: aplica as migrations pendentes do item 1 + as novas das suas branches; nenhuma falha de checksum.
6. `… permissoes <imagem@sha256> <segredo:versão>` (papel `guimaraes_runtime`).
7. `… candidata <imagem@sha256>` → confira `/saude/pronto`, login da equipe, Hoje, Cliente 360, Cérebro, Construtora, Atendimento, Radar, Portal e Mesa de crédito, em computador e celular, pela URL da tag `unificada`. Sem criar dado real.
8. `… promover <revisão-candidata>`. Conferir domínio principal. Se algo falhar: `… voltar <revisão anotada no passo 4>`.
9. Registrar em `docs/PRODUCAO-CONSOLIDADA-<data>.md` e `infra/gcp/producao/liberacao-<data>.json` (revisão, digest, backup, migrations aplicadas, reversão).

## 6. Critérios de aceite

1. Nenhuma funcionalidade que está no ar hoje some (conferir a lista de rotas e telas da revisão `reaisf224f16` contra a nova).
2. Todas as telas das duas linhas abrem sem erro de console, em computador e celular (`e2e/portal/plataforma.spec.ts` + os seus).
3. Simulação do banco: suba Postgres 16 descartável, aplique as migrations da linha que está no ar, depois as 5 já aplicadas pelo job das 18:37, depois a branch final. Deve aplicar só as pendentes, sem erro, e `verificarMigracoes` passar. (Roteiro de referência na seção "Plataforma unificada" de `docs/COORDENACAO-CODEX-CLAUDE.md`.)
4. `pnpm test:prd` aprovado com a lista de módulos de produção.
5. Candidata conferida sem tráfego antes da promoção; reversão anotada.

## 7. Inovação para vender mais (backlog priorizado)

Cada item usa o que já existe (Cliente 360, Cérebro, WhatsApp, eventos, radar, portal) e respeita LGPD. Ordem por impacto em venda ÷ esforço.

### Onda A — receita rápida (1 a 2 semanas)
1. **Próxima melhor ação do grupo, todo dia, por vendedor.** A tela Hoje junta, por pessoa da equipe, as 10 ações com maior chance de venda: lead novo sem resposta, visita sem confirmação, proposta parada, cliente da ótica no prazo de recompra (régua de 12/18/24 meses), comprador de imóvel com obra entregue (oferta de óculos/mobiliário com consentimento). Cada ação com os 3 motivos do score e botão de WhatsApp com template aprovado. *Métrica:* tempo até primeiro contato < 5 min; % de ações concluídas.
2. **"Cabe no meu bolso" em tudo.** Simulador SAC/Price (já existe) em cada anúncio, em cada unidade da construtora e no crédito da ótica, com taxa real do BCB (cache já feito) e a parcela em destaque. Captura de renda e entrada vira lead qualificado no funil com faixa de compra. *Métrica:* conversão anúncio → lead.
3. **Encomenda que se casa sozinha.** Quando entra imóvel no acervo, unidade na construtora ou oportunidade no radar que casa com uma encomenda aberta, o responsável recebe a tarefa e o cliente recebe (com consentimento) o aviso no WhatsApp. *Métrica:* encomendas atendidas / mês.
4. **Recompra da ótica no automático.** Régua por data da última compra e da validade da receita (só a data, nunca o grau, sai da ótica): lembrete no WhatsApp com agendamento de exame e oferta de segunda armação. *Métrica:* taxa de retorno em 12 meses.

### Onda B — inteligência que cria demanda (3 a 6 semanas)
5. **Venda cruzada com consentimento.** Cliente 360 + segmentos: quem comprou casa na construtora → oferta de locação/administração na imobiliária; locatário com 24+ meses e renda compatível → "comprar em vez de alugar" com simulação; família com dependentes na ótica → pacote família. Só com `compartilhamento_grupo` e dentro do limite de contato do grupo; tudo auditado.
6. **Pré-venda da construtora guiada por demanda.** Antes de lançar, o radar + buscas do site + encomendas mostram por bairro/faixa de preço quantos interessados existem; a construtora abre "lista de espera" com reserva sem compromisso e mede a demanda real antes de orçar. *Métrica:* unidades vendidas na planta antes do início da obra.
7. **Radar que vira negócio.** Oportunidade de leilão/venda direta com custo total, risco e ROI estimado é enviada a investidores do 360 com perfil compatível (com consentimento), e o crédito já pré-simula financiamento. *Métrica:* oportunidades convertidas em proposta.
8. **Atendimento WhatsApp com copiloto.** O bot responde dúvidas com as ferramentas declaradas (imóveis, status de obra, OS da ótica, pendências de crédito) e entrega ao humano com resumo e próxima ação sugerida; o atendente aprova a resposta com um clique. *Métrica:* tempo médio de resposta e % resolvidos sem fila.
9. **Preço justo e tempo de venda.** Para cada anúncio, preço do m² comparado com o bairro (já existe) + previsão de dias para vender e sugestão de ajuste; para a construtora, preço de tabela por unidade com elasticidade da demanda medida no item 6.

### Onda C — diferencial de mercado (6 a 12 semanas)
10. **Portal do cliente como canal de venda.** Proprietário vê desempenho do anúncio e recebe sugestão de ajuste; comprador acompanha obra (diário com fotos, medições) e crédito em um só lugar; indicação premiada com rastreio.
11. **Crédito pré-aprovado interno com decisão humana.** Indicadores (comprometimento, LTV, alçadas) + documentos extraídos com fonte e confiança + Open Finance com consentimento → fila priorizada para o analista; o cliente vê o status sem promessa de aprovação. Bancos entram um a um após homologação.
12. **Painel do dono do grupo.** Resultado consolidado (já há eliminação entre empresas no core), funil por negócio, receita prevista por próximas ações e onde o dinheiro está parado (propostas, medições, estoque da ótica).

### Guardrails de todas as ondas
- Toda ação de IA por ferramenta declarada, com permissão, tenant, moderação e auditoria; nada sai sem aprovação quando `exigeAprovacao`.
- Mensagem ativa só por template aprovado na Meta, com consentimento e limite do grupo.
- Medir cada inovação com uma métrica de venda e um teste A/B simples quando possível.

## 8. O que devolver ao responsável
- Link do PR único (`integracao-final-20261022` → `main`) com o modelo preenchido.
- Saídas do item 6 (comandos e números).
- Revisão promovida, digest, backup e revisão de reversão.
- Lista do que ficou pendente (bucket de documentos, segredos da Meta, homologação de bancos) e a primeira onda de inovação (itens 1 a 4) aberta como especificações em `specs/`.
