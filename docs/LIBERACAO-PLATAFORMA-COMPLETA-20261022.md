# Plataforma completa sobre a preparação de produção — 22/10/2026

Branch `producao-integrada`: a preparação de produção do Codex (`codex/portal-producao-isolado-20261021`, PR #9) com as ondas 2 a 4 do Claude. É a única linha proposta para produção; as demais propostas paralelas ficam substituídas por ela (ver "PRs").

## O que entra

| Área | Módulo | Tela | Guia |
| --- | --- | --- | --- |
| Portal do cliente, cobranças, preparação de produção | `mod-portal` (Codex) | `/plataforma/portal-clientes`, `/cliente` | `PORTAL-CLIENTE-E-BANCOS.md`, `PRODUCAO-ENTREGA.md` |
| Ótica e Radar de oportunidades | `mod-otica`, `mod-oportunidades` | `/plataforma/otica`, `/plataforma/oportunidades` | `OTICA.md`, `OPORTUNIDADES.md` |
| Construtora | `mod-construtora` | `/plataforma/construtora` | `CONSTRUTORA.md` |
| Atendimento WhatsApp (Cloud API oficial) | `mod-canais` | `/plataforma/atendimento` | `ATENDIMENTO-WHATSAPP.md` |
| Central de documentos e Análise de crédito | `mod-documentos`, `mod-credito` | `/plataforma/documentos`, `/plataforma/analise-credito` | `DOCUMENTOS.md`, `CREDITO.md` |
| Cliente 360 do grupo | `mod-pessoas` | `/plataforma/cliente-360` | `CLIENTE-360.md` |
| Cérebro e IA | `mod-ia` | `/plataforma/cerebro` | `CEREBRO-IA.md` |

## Versões duplicadas: o que ficou

- **Construtora:** havia a do Codex (obra, etapa, compra, medição; 4 testes) e a do Claude (orçamento SINAPI, cronograma com caminho crítico, diário, medições com EVM, compras e venda na planta com INCC; 29 testes). Ficou a do Claude. A migration `0001_registros.sql` do Codex foi mantida (mesma tabela `construtora.registro`) e o catálogo SINAPI entrou como `0002_sinapi.sql`. As permissões antigas `construtora.obra.gravar` etc. deram lugar a `construtora.ler/orcar/planejar/diario/medir/aprovar_medicao/vender`.
- **Cliente 360:** a outra sessão do Claude publicou `plataforma-c360` (módulo `mod-c360`, 28 testes); ficou a evolução do `mod-pessoas` (66 testes), já ligada a atendimento, crédito e ótica. A `0001_pessoas.sql` do Codex (com barreira RLS restritiva) foi mantida; o 360 entra como `0002_cliente360.sql`.
- **Cérebro e IA:** a outra sessão publicou `plataforma-cerebro` (PR #10, 60 testes); ficou a versão desta branch (65 testes), já integrada ao restante.

Atenção ao serviço `guimaraes-teste`: se ele tiver obras gravadas pela construtora antiga, elas usam outro formato e não aparecem corretamente na tela nova. Produção começa em base própria, sem esse legado.

## Verificação (VM local, 22/10/2026)

| Verificação | Resultado |
| --- | --- |
| Tipos | 20 de 20 pacotes |
| Testes unitários e de integração | 499 aprovados (Docker indisponível: os testes com testcontainers seguem ignorados localmente e rodam no CI) |
| Postgres 16 real (`producao.integracao.test.ts`) | 5 de 5: migrations de todos os módulos, runtime sem DDL e sem BYPASSRLS, isolamento, rollback |
| `pnpm test:prd` (ensaio oficial de produção) | aprovado: migrations, permissões do papel restrito, bootstrap idempotente, servidor `NODE_ENV=production` com os 16 módulos e 16 testes de navegador (computador e celular) |
| E2E do portal em desenvolvimento | 20 de 20 (inclui as telas novas em computador e celular) |
| E2E do site | 6 de 6 |
| Arquitetura / licenças / código morto | sem violação (345 módulos) / 20 workspaces / knip limpo |

Correções feitas durante a validação: páginas que ficavam mais largas que o celular (texto para leitor de tela em tabelas largas; cabeçalho e abas sem quebra), chaves repetidas no Cérebro, painel do Cérebro usando o relógio do sistema em vez do injetado, propriedades de parâmetro que impediam a API de subir com `--experimental-strip-types`, e dados de exemplo nunca aparecem com `NODE_ENV=production`.

## Produção: o que muda no plano

- `validarProducao` recusa a central de documentos sem `DOCUMENTOS_GCS` (bucket privado). O plano (`scripts/preparar-producao.mjs`) habilita atendimento e crédito e só liga documentos quando `documentosGcs` é informado em `configuracao.json`.
- Novos schemas (`canais`, `documentos`, `credito`, `ia`) entram nas migrations da imagem e nas permissões do papel de runtime.
- WhatsApp: sem `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` e `WHATSAPP_TOKEN_*` no Secret Manager, o webhook responde 503 e nada é enviado.
- IA: sem os servidores de `docs/IA-LOCAL.md` ou a reserva do Vertex, as rotas de IA ficam desligadas e o atendimento vai direto para pessoas.

## Passos até produção (operador com acesso ao GCP)

A imagem registrada em `LIBERACAO-IMAGEM-20261021.md` é do commit `2a01641` e **não contém** esta integração. É preciso gerar outra:

1. Mesclar esta branch no `main` após revisão (ou atualizar o PR #9 com ela).
2. Construir e varrer a imagem do commit revisado: `node scripts/construir-imagem-producao.mjs` (plano) e, com autorização, `--executar`. Guardar o digest `@sha256`.
3. Provisionar o destino privado de produção, base própria, usuários runtime/migração, contas de serviço distintas, bucket privado de documentos e segredos (`PRODUCAO-ENTREGA.md`, passo 4).
4. Restaurar um backup em base isolada e ensaiar migração, permissões, bootstrap e retorno.
5. Preencher `configuracao.json` (incluindo `documentosGcs`) e gerar o plano: `node scripts/preparar-producao.mjs configuracao.json output/producao/liberacao`.
6. Executar as etapas do plano: migração, permissões, bootstrap, candidata **sem tráfego**, conferência pela URL da revisão, promoção da revisão exata.

Nada disso foi executado a partir desta sessão: ela não tem credencial do GCP.
