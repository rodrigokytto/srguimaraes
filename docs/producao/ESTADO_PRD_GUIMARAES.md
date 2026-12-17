# Estado da Produção — Guimarães Construtora

Data: 14/12/2026

## Render (produção real)
- Serviço: `srguimaraes-web` (srv-dcg3tkm1egvs73f8utf0), plano starter, região oregon, runtime Docker.
- Repo: https://github.com/rodrigokytto/srguimaraes (branch main), autoDeploy ativo.
- URL pública: https://srguimaraes-web.onrender.com
- Deploy inicial: dep-dcg3tl61egvs73f8uu9g — status **live** (14/12/2026 19:11 UTC).
- Build da imagem Docker: OK (Vite + Fastify).
- Custom domain adicionado via Blueprint: `guimaraes.kytto.com.br` (Blueprint exs-dcg41dmtlv9c73cojfo0, sync in_sync).

## Testes de produção executados
- `GET /` → 200, HTML com título "Guimarães · Acompanhamento de Obras & Portal do Cliente" e favicon /marcas/guimaraes/favicon.svg.
- `GET /saude` → 200 (JSON comprimido).
- `GET /api/construtora/edificios/tipologias` → 200 com 4 tipologias e 27 UFs CUB Sinduscon.
- `POST /painel/entrar` (site=guimaraes, usuario=admin, senha=#010203Verdao) → 200 com token, perfil administrador.
- `POST /painel/entrar` (rodrigo.goncalves@uisa.com.br) → 200 com token, perfil administrador.
- `POST /api/construtora/edificios/calcular` com Bearer → 200; calculou torre residencial 14 pavimentos + 2 subsolos em SP (memorial, elevadores, PPCI, matriz de riscos, compras de usina).

## DNS / Registro.br
- Domínio kytto.com.br usa os servidores DNS do Registro.br (e.sec.dns.br / f.sec.dns.br).
- Zona atual (avançada): A kytto.com.br 216.24.57.1; MX smtp.google.com; TXT google-site-verification (3); TXT resend._domainkey; A admin/aestra/aestraincorporadora/heranza.aestraincorporadora; 35 registros no total.
- guimaraes.kytto.com.br → CNAME ghs.googlehosted.com (Cloud Run) — NÃO ALTERAR.
- Pendente: criar CNAME `guimaraes.kytto.com.br` → `srguimaraes-web.onrender.com`.

## Credenciais de validação
- URL: https://srguimaraes-web.onrender.com
- Usuário: rodrigo.goncalves@uisa.com.br (ou admin)
- Senha: #010203Verdao

## Andamento DNS (14/12/2026 19:40 UTC)
- Acesso ao painel Registro.br realizado pelo usuário (conta RORGO248) no navegador My Browser.
- Editor "Configurar zona DNS" (modo avançado, Powered by DNSSHIM) aberto para kytto.com.br.
- Tentativa de inclusão: CNAME guimaraes.kytto.com.br -> srguimaraes-web.onrender.com (form Nova entrada + ADICIONAR + SALVAR ALTERAÇÕES).

## 14/12/2026 19:47 UTC — CNAME criado no Registro.br
- Zona DNS do kytto.com.br (modo avançado DNSSHIM) agora com 36 entradas; serial 2026348002.
- Registro criado: `guimaraes.kytto.com.br CNAME srguimaraes.onrender.com` (TTL 3600).
- Pendência: o alvo correto é `srguimaraes-web.onrender.com` (hostname do serviço Render `srguimaraes-web`).
  Com o alvo atual, o Render responde `HTTP/1.1 409 Conflict` e o TLS de guimaraes.kytto.com.br ainda não é emitido (handshake failure, alert 40).
- Testes de produção no hostname do serviço (https://srguimaraes-web.onrender.com):
  - GET / -> 200 (2,3 s), título "Construção Civil e Empreendimentos de Alto Padrão em Tangará da Serra · Guimarães Construtora".
  - GET /saude -> 200, 16 módulos ativos, 33 ferramentas de agente, proteção segundo-fator-v1.
  - GET /api/construtora/edificios/tipologias -> 200.
  - POST /painel/entrar (admin / #010203Verdao) -> 200, perfil administrador, destino /plataforma/vistorias, token JWT.
- Regra de Ouro verificada: https://guimaraes.kytto.com.br -> 200, inalterado.

## 14/12/2026 20:30 UTC — Domínio no ar e correções publicadas
- `https://guimaraes.kytto.com.br` responde 200 com TLS válido; HTTP -> 301 HTTPS.
- Correções publicadas (commits `8965615a` e `338900d8`, deploy `dep-dcg513gn74is73aiehpg` live):
  - site `guimaraes` registrado no catálogo da API (antes caía no fallback `guimaraes`, exibindo CREA e telefones da Guimarães no topo);
  - hero com o slogan oficial "Solidez que constrói. Confiança que realiza.";
  - acervo próprio com 6 empreendimentos (venda/lançamento/terreno, sem locação);
  - atribuição do mapa, CTA da home, SEO de /anunciar, WhatsApp e privacidade sem menção à Guimarães/aluguel;
  - identidade de documentos: Guimarães Construtora & Engenharia / CREA-MT / CAU;
  - typecheck da API e do site 100% verdes (re-export inválido `calcularCurvaAbc` corrigido).
- Validações finais: `imobiliaria.publico.site` -> chave `guimaraes`; `imobiliaria.publico.buscar` -> 6 imóveis; login pela tela `/plataforma` redireciona para `/plataforma/vistorias`; `guimaraes.kytto.com.br` -> 200.
- Pendência conhecida: telas internas herdadas da linha "Resolve" ainda citam a marca antiga em documentos (boletos, certificados, QR de tour) — rebranding a combinar.

## 14/12/2026 17:40 (Brasília) — Credenciais mestras oficiais

- Pedido do cliente: login de `rodrigo.goncalves@kytto.com.br` e `thiago.guimaraes@kytto.com.br`, ambos com a senha `#080581Verdao`.
- Código: `SENHA_MESTRA_OFICIAL = "#080581Verdao"` em `apps/api/src/usuarios.ts`, usada como padrão de todas as contas mestras (sobrescrita por `RODRIGO_SENHA`, `THIAGO_SENHA`, `FICHASEDOCUMENTOS_SENHA`, `IMOB_SENHA_PAINEL`).
- Nova conta `thiago.guimaraes@kytto.com.br` (Thiago Guimarães, administrador, todos os perfis) em `CONTAS_HOMOLOGACAO_MESTRES` e em `LOGINS_MESTRES` (`provisaoPorSegredo`).
- Senha anterior `#010203Verdao` segue aceita como alternativa de compatibilidade (lista `SENHAS_MESTRES_HOMOLOGADAS`).
- Testes: 46/46 verdes em `usuario-rodrigo`, `login-mestre` e `portal`; typecheck 21/21. Commit `f7674b0b`.
- Deploy: `dep-dcg64097lnhs739qlvu0`.

## 14/12/2026 17:56 (Brasília) — Identificação de versão no rodapé

- O rodapé da plataforma exibia "Versão sem identificação do commit · local" porque a imagem Docker nasce com `RELEASE_SHA=desconhecida` e o Render injeta o commit em `RENDER_GIT_COMMIT`.
- `apps/api/src/versao.ts`: `commitDoArtefato()` prefere `RENDER_GIT_COMMIT`, ignora placeholders (`desconhecida`, `local`, `nao-informado`) e cai em `nao-informado`; `revisaoDoArtefato()` usa `K_REVISION` (Cloud Run) ou "produção" (Render).
- `/saude`, `/health`, `/api/versao` e `/painel/ambiente` passam a informar o commit real. Rodapé validado: "Versão 79f5364c · produção".
- Deploy live: `dep-dcg6a617lnhs739r108g` (commit `79f5364c`).

### Validação final de credenciais (após deploy)

| Teste | Resultado |
|---|---|
| `POST /painel/entrar` rodrigo.goncalves@kytto.com.br / `#080581Verdao` | 200 — administrador, destino `/plataforma/vistorias` |
| `POST /painel/entrar` thiago.guimaraes@kytto.com.br / `#080581Verdao` | 200 — administrador, destino `/plataforma/vistorias` |
| Senha incorreta | 401 |
| Tela `/plataforma` (navegador limpo) | Login de Thiago e de Rodrigo pela tela, com rodapé "Versão 79f5364c · produção" |
| `https://guimaraes.kytto.com.br/` | 200 — sem alterações |

## 14/12/2026 19:35 (Brasília) — Resolve fora da plataforma da Guimarães

- Pedido do cliente: em `https://guimaraes.kytto.com.br/plataforma` não deve existir o Resolve — o Resolve é empresa do grupo Guimarães e só aparece lá.
- Menu (`navegacao.ts`): módulo "Resolve", seções com permissão `resolve.*` ou com "resolve" no rótulo/caminho ficam fora do menu da Guimarães. O site `resolve` continua com o módulo inteiro (teste garante).
- Locação: a Guimarães só compra, vende e constrói. O domínio "Operação e locação" virou "Operação & Pós-venda" e saíram "Garantias e reajustes" e "Régua Cobrança & DIMOB".
- Breadcrumb: uma URL herdada da linha Resolve (`/erp?area=resolve_servicos`) mostra "Visão Geral & Hoje", nunca o rótulo antigo.
- ERP (`ErpKyttoMultiModulo.tsx`): título e subtítulo próprios; abas "Resolve" e "Loja Online" caem na visão geral; subaba de comissões fora; seletor multiempresa substituído pelo selo "🏗️ Guimarães Construtora & Engenharia (empresa autenticada)"; cartão de destaque, KPIs (faturamento de obras, obras em andamento, imóveis à venda, suprimentos, NPS), obras em andamento e carteira de imóveis próprios.
- Financeiro & Razão: `GET /api/erp/financeiro/razao-conciliacao-3bases?site=guimaraes` devolve 3 empresas da Guimarães (Construtora, Incorporadora, Participações) e malotes/lotes próprios; as ferramentas MCP usam a mesma base. O texto do painel cita a Guimarães.
- Fiscal & Tributário MT: unidades "Guimarães Incorporação & Vendas (CRECI-MT)" e "Guimarães Construtora & Engenharia (CREA-MT)"; itens de Loja Resolve e Ótica não entram; simulador sem locação e com "Venda de Materiais de Construção"; servidor MCP preview `guimaraes-kytto-erp-mcp-server`.
- Assistente de IA e Inteligência comercial: abas "Orçamento Resolve", "Triagem Resolve" e "Valorizar com a Resolve" ocultas.
- Varredura automática do HTML renderizado de todas as áreas do ERP (visão geral, financeiro, comissões, compras, fiscal, clientes, fechamento, patrimônio, governança, loja e resolve): zero menções a Resolve, Guimarães, CasaNossa, Gama, Ótica ou locação.
- Testes: site 415/420 (as 4 falhas de FichaOnpageCliente, CompradorInteligente e assinatura são pré-existentes; `consultaCep` é dependente de rede e expirou no ambiente) e API 1382/1405 (23 skip), com teste novo garantindo a base da Guimarães. Commits `9c2f6857`, `424227ca` e `f193c4bf`.

## 14/12/2026 20:35 (Brasília) — Blindagem adicional de marca

- Simulador fiscal: sob a marca Guimarães, remove regras de locação e renomeia a linha herdada `KYT-SRV-001` para **Serviços de Engenharia & Manutenção Predial**; o regime exibe `Lucro Presumido (Kytto / Guimarães)` e o resultado financeiro usa `Crédito líquido Guimarães`.
- Modais financeiros: as categorias **Locação Residencial & Comercial** e **Manutenção, Reformas e Obras Resolve 360** não são oferecidas à Guimarães; entra a categoria própria **Construção, Obras e Engenharia**. As outras marcas continuam com as opções anteriores.
- Portal do Cliente: as abas, atalhos do drawer, navegação móvel e a renderização da O.S. Resolve são suprimidos para a Guimarães. A linha Resolve permanece disponível apenas para as marcas às quais pertence.
- Integrações de canteiro: corrigida a declaração/publicação do barramento configurado, eliminando o erro de typecheck do pacote da Construtora.
- Verificações locais: `tsc --noEmit` verde; testes focados do ERP `8/8` verdes; Biome sem erros (somente dois avisos preexistentes: parâmetro `url` não usado no QR fiscal e classe estática legada); `git diff --check` verde.

## 15/12/2026 15:00 (Brasília) — Automações agendadas da Construtora

- Pesquisa especializada (5 frentes): skills Anthropic (`mcp-builder`, `webapp-testing`, `pdf`, `xlsx`), MCP servers oficiais/registry (GitHub, Playwright, Supabase/Neon, Mapbox, Open-Meteo, Sentry), fontes BR (SINAPI mensal, CUB-MT, INCC-M/IGP-M, IPCA SIDRA, INMET A902, TCU Acórdão 2.622/2013, ART/CREA-MT, CNO, eSocial, NBR 15575/NR-18), regras da spec MCP 2026-07-28 e MCPs de dados públicos (MCP Brasil, Licinexus, SINAPI MCP, BrasilAPI, PNCP). Notas: `docs/producao/PESQUISA_AUTOMACOES_CONSTRUTORA.md`.
- Motor `packages/mod-construtora/src/automacoes-obra.ts` com 19 rotinas: prazo vencido, RDO atrasado, medição aguardando aprovação, medição em rascunho parada, orçamento sem aprovação, obra sem orçamento aprovado, obra sem linha de base, obra paralisada > 30 dias, estoque abaixo do mínimo, recebimento sem conferência 3 vias, pedido com entrega vencida, cotação expirada, aprovação parada, recebível vencido, certidão de fornecedor vencida/vencendo, falha de sincronização canteiro, ART/CNO em dia, índices mensais (SINAPI/CUB/INCC/IGP-M/IPCA) e boletim executivo semanal.
- Garantias do motor: idempotência por chave (abre uma vez, atualiza `vezes`, resolve sozinha), janela por intervalo, modo simulação (dry-run sem gravação), trava contra sobreposição, retry com 3 tentativas para falha transitória, circuit breaker após 3 falhas (30 min) com liberação manual, timeout por rotina, histórico limitado a 200 por empresa, isolamento por tenant e empresa, relógio injetável.
- API: `GET/POST/PATCH /api/construtora/automacoes[...]` (status, pendências, histórico, boletins, executar, configurar, tick) com 401/403 por permissão da rotina (`construtora.ler/orcar/planejar/diario/medir/aprovar_medicao/vender`), chave de idempotência no corpo, gatilho `POST /api/construtora/automacoes/agendar` para Cloud Scheduler com `x-agendador-token` (env `AGENDADOR_TOKEN`) e agendador em processo a cada 5 min (desligar com `CONSTRUTORA_AUTOMACOES_AGENDADOR=0`).
- Servidor MCP `POST /api/construtora/mcp` (JSON-RPC): `initialize`, `ping`, `tools/list`, `tools/call`; ferramentas somente leitura (`rotinas.listar`, `automacoes.status`, `automacoes.pendencias`, `automacoes.historico`, `automacoes.boletins`) e `automacoes.executar` só com `CONSTRUTORA_MCP_ESCRITA=1` e permissão da rotina; Zod estrito, `isError` para falha de execução, annotations explícitas, erros JSON-RPC -32600/-32601.
- UI: rota `/plataforma/construtora/rotinas-automaticas` ("Automações Agendadas", domínio IA de engenharia) com KPIs, abas Rotinas/Pendências/Histórico/Boletins, ligar/desligar, modo ativo/simulação, intervalo, executar agora, simular e rodar ciclo; estados de carregando, erro e vazio.
- Testes: motor 25, API+MCP 15, painel/menu 3 (31 com navegação e funcionalidades da construtora), todos verdes; tsc e Biome limpos.
- Limitações conhecidas: SINAPI/CUB/INCC/IGP-M não têm API pública estável (ingestão por arquivo/portal); ART e CNO exigem portal autenticado (só checklist); sessões do painel caem a cada deploy (armazenamento em memória) — a tela mostra "Entrar novamente".

## 15/12/2026 16:10 (Brasília) — Clima das Obras (Open-Meteo)

- Módulo `packages/mod-construtora/src/clima-obra.ts`: coordenadas de 26 cidades de MT + 9 capitais BR, previsão diária de 7 dias via `api.open-meteo.com` (sem chave), cache 30 min, timeout 8 s, nova tentativa em 5xx/429, deduplicação de requisições simultâneas, validação Zod e degradação graciosa (usa previsão anterior em cache quando a rede falha).
- Risco do dia: alto (≥20 mm, ≥10 mm com prob. ≥80% ou vento ≥70 km/h); atenção (≥5 mm, ≥1 mm com prob. ≥60% ou vento ≥50 km/h); baixo.
- Serviços sensíveis: concretagem, terraplenagem, cobertura/impermeabilização, pintura externa, alvenaria/reboco e esquadrias, cada um com limite de chuva e dias secos necessários → "janela recomendada".
- Nova rotina automática `chuva_prevista_obra` (20 rotinas no total; permissão `construtora.planejar`, a cada 6 h): pendência por obra ativa e dia com chuva ≥5 mm (≥50 mm = crítica), aberta uma vez, atualizada e resolvida sozinha.
- Rotas: `GET /api/construtora/clima/obras?servico=`, `GET /api/construtora/clima?cidade=&uf=&servico=`, `GET /api/construtora/clima/servicos` (401/403/400; 404 fora de Guimarães).
- UI: aba "Clima das obras" no painel Automações Agendadas, com 7 dias por obra, risco, chuva da semana, vento e janela para o serviço escolhido.
- Testes: clima-obra 18, rotas 9, seção SSR 3; automações 41 (contagem atualizada para 20 rotinas); build Vite OK.

## 15/12/2026 16:55 (Brasília) — Correção: navegação travada na Construtora + menu recolhido + tela predial minimalista

- Causa raiz: `Plataforma.tsx` criava `secaoAtual` (novo objeto a cada render) e o efeito "Recentes" chamava `setRecentes` com um array novo sempre → loop infinito de efeitos ("Maximum update depth exceeded") em todas as telas da Construtora; a transição do router nunca commitava (URL mudava, tela não).
- Correções: `secaoAtual`, `secaoDaRotaAtual` e `rotulosVisiveis` memoizados; efeito de recentes depende do rótulo (string) e não grava quando nada muda; `registrarRecente` devolve a mesma referência quando o rótulo já é o primeiro (com teste); painéis validam a resposta do servidor antes de renderizar.
- Menu lateral: recolhido por padrão e sem expansão no hover (só abre pelo botão "Expandir menu").
- `predios-engenharia`: cabeçalho compacto (sem hero escuro), KPIs pequenos, abas em pílulas e lista de projetos-padrão recolhível.
- Validado localmente com Playwright: 5 navegações consecutivas saindo de predios-engenharia sem erros e sem loop.

## 15/12/2026 16:30 (Brasília) — Menu lateral abre ao passar o mouse
- Fechado por padrão (64 px). Ao passar o mouse ou focar pelo teclado, expande para 248 px como sobreposição (não empurra o conteúdo); fecha ao sair (180 ms) ou após navegar. Celular/toque continua com gaveta pelo botão.

## 15/12/2026 22:20 (Brasília) — Importar Projeto: leitura REAL da planilha de quantitativos → BOM → Compras
- `/plataforma/construtora/importar-projeto-ia`: removidos os 3 arquivos de exemplo falsos. A planilha de quantitativos (.xlsx/.xls/.csv/.txt) agora é lida no navegador (SheetJS carregado sob demanda), com cabeçalho detectado (Código, Descrição, Unidade, Quantidade, Preço Unit.) e prévia dos itens.
- Servidor: `kyttoIaProjetos.importarQuantitativos` (fluxo real, sem modo demonstração) — casa cada linha com o catálogo SINAPI/Guimarães (código ou descrição), classifica etapa por palavra-chave, aplica perdas técnicas, Curva ABC, totais e resumo por etapa; preço da planilha prevalece; itens sem correspondência ficam "A cotar no mercado". Diagnóstico retornado (linhas lidas, casadas, sem casamento, sem preço).
- Sem planilha, o botão continua gerando estimativa por área/padrão, agora marcada como "Estimativa por área".
- Novo botão "Enviar BOM para a Mesa de Compras": envia os materiais da lista para `/plataforma/construtora/comprador-inteligente` (cotação em 4 canais + emissão de pedido de compra). Painel sem itens de exemplo (padrões MT, cep 78300000, lista vazia com instrução).
- Arquivos CAD/BIM/PDF ficam anexados ao dossiê (não geram quantitativos automáticos).
- Testes: 6 novos em `kytto-ia-quantitativos-reais.test.ts`; suíte mod-construtora 525 OK.
