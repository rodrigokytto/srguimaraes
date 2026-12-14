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
- casanova.kytto.com.br → CNAME ghs.googlehosted.com (Cloud Run) — NÃO ALTERAR.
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
- Regra de Ouro verificada: https://casanova.kytto.com.br -> 200, inalterado.

## 14/12/2026 20:30 UTC — Domínio no ar e correções publicadas
- `https://guimaraes.kytto.com.br` responde 200 com TLS válido; HTTP -> 301 HTTPS.
- Correções publicadas (commits `8965615a` e `338900d8`, deploy `dep-dcg513gn74is73aiehpg` live):
  - site `guimaraes` registrado no catálogo da API (antes caía no fallback `casanova`, exibindo CREA e telefones da Casa Nova no topo);
  - hero com o slogan oficial "Solidez que constrói. Confiança que realiza.";
  - acervo próprio com 6 empreendimentos (venda/lançamento/terreno, sem locação);
  - atribuição do mapa, CTA da home, SEO de /anunciar, WhatsApp e privacidade sem menção à Casa Nova/aluguel;
  - identidade de documentos: Guimarães Construtora & Engenharia / CREA-MT / CAU;
  - typecheck da API e do site 100% verdes (re-export inválido `calcularCurvaAbc` corrigido).
- Validações finais: `imobiliaria.publico.site` -> chave `guimaraes`; `imobiliaria.publico.buscar` -> 6 imóveis; login pela tela `/plataforma` redireciona para `/plataforma/vistorias`; `casanova.kytto.com.br` -> 200.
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
| `https://casanova.kytto.com.br/` | 200 — sem alterações |
