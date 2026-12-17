# Entrega de Produção — Plataforma Guimarães Construtora

**Domínio oficial:** https://guimaraes.kytto.com.br
**Data da entrega:** 14/12/2026
**Repositório:** github.com/rodrigokytto/srguimaraes (branch `main`)
**Hospedagem:** Render, serviço `srguimaraes-web` (Docker, plano Starter, região Oregon)
**DNS:** Registro.br, zona do domínio `kytto.com.br` (servidores `e.sec.dns.br` / `f.sec.dns.br`)

---

## 1. Acesso administrativo

| Campo | Valor |
|---|---|
| URL da plataforma | https://guimaraes.kytto.com.br/plataforma |
| Usuário principal | `rodrigo.goncalves@kytto.com.br` |
| Usuário diretoria | `thiago.guimaraes@kytto.com.br` |
| Senha (ambos) | `#080581Verdao` |
| Usuários alternativos | `rodrigo.goncalves@uisa.com.br`, `rodrigo.goncalves` e `admin` (mesma senha) |
| Perfil | administrador (acesso a todos os 16 módulos) |

> A senha é definida por `SENHA_MESTRA_OFICIAL` no código, sobrescrita por `RODRIGO_SENHA` / `THIAGO_SENHA` / `IMOB_SENHA_PAINEL` no ambiente do serviço. Para trocar, altere a variável no painel do Render e faça um novo deploy — o bootstrap recria as contas mestras com a senha nova.

## 2. DNS e certificado

| Item | Situação |
|---|---|
| Registro no Registro.br | `guimaraes.kytto.com.br` CNAME `srguimaraes.onrender.com` (TTL 3600) |
| Zona DNS | modo avançado (DNSSHIM), 36 entradas, serial publicado |
| Propagação | confirmada no Google Public DNS (resolução até 216.24.57.16/.18) |
| Certificado TLS | emitido e válido (Let's Encrypt via Render) |
| Redirecionamento | `http://` → `301` para `https://guimaraes.kytto.com.br` |

## 3. Regra de Ouro — separação da Guimarães

| Verificação | Resultado |
|---|---|
| `https://guimaraes.kytto.com.br` | 200, inalterado durante toda a operação |
| DNS da Guimarães | intocado (nenhum registro removido ou alterado) |
| Dados de marca na Guimarães | site próprio `guimaraes` registrado no catálogo da API |
| Ocorrências de "Guimarães"/"guimaraes" no site público | zero no HTML e nos ativos servidos |
| Telefones/CREA exibidos | CREA-MT / CAU, telefones próprios da Guimarães |

## 4. Testes executados em produção (domínio oficial)

| # | Teste | Resultado |
|---|---|---|
| 1 | `GET /` | 200 — título "Construção Civil e Empreendimentos de Alto Padrão em Tangará da Serra · Guimarães Construtora" |
| 2 | `GET /saude` | 200 — 16 módulos ativos, 33 ferramentas de agente, proteção de 2º fator |
| 3 | `GET /plataforma/vistorias`, `/plataforma/construtora/predios-engenharia`, `/portal`, `/painel` | 200 |
| 4 | `GET /api/construtora/edificios/tipologias` | 200 — 4 tipologias, 27 UFs com CUB |
| 5 | `POST /api/construtora/edificios/calcular` (token JWT) | 200 — orçamento paramétrico + parecer IA (67 campos) |
| 6 | `POST /painel/entrar` (rodrigo.goncalves@kytto.com.br / `#080581Verdao`) | 200 — perfil administrador, destino `/plataforma/vistorias` |
| 7 | `POST /painel/entrar` (thiago.guimaraes@kytto.com.br / `#080581Verdao`) | 200 — perfil administrador |
| 7 | `POST /painel/entrar` (admin) | 200 — perfil administrador |
| 8 | `GET /marcas/guimaraes/favicon.svg` | 200 |
| 9 | `GET /trpc/imobiliaria.publico.site?site=guimaraes` | chave `guimaraes`, slogan oficial, contatos próprios |
| 10 | Catálogo público da Guimarães | 6 empreendimentos próprios (venda, lançamento e terreno) |
| 11 | `https://guimaraes.kytto.com.br` | 200 (Regra de Ouro) |

## 5. O que a plataforma entrega em produção

- **Site institucional e catálogo** de compra e venda, lançamentos e terrenos (sem locação).
- **Portal do cliente** com acompanhamento de obra, fotos, curva S, medições e RDO.
- **Simulador de custos de obra** com CUB-MT oficial por UF e tipologia.
- **Engenharia predial**: edifícios verticais (NBR 12721), linha de balanço, tráfego de elevadores (NBR NM 207), fundações (NBR 6122) e copiloto de IA.
- **Orçamentos e 24 CPUs analíticas** com composições SINAPI-MT, curva ABC e catálogo nacional de materiais.
- **Módulos corporativos**: pessoas, CRM, financeiro, fiscal, documentos, crédito, leilões, integrações, automação, canais e IA.

## 6. Operação

- **Deploy contínuo:** cada `push` na branch `main` dispara build e publicação automática no Render (autoDeploy ativo).
- **Blueprint:** `render.yaml` versionado no repositório, com o domínio customizado declarado.
- **Logs:** painel do Render → serviço `srguimaraes-web` → Logs.
- **Rollback:** painel do Render → Deploys → escolher um deploy anterior → "Redeploy".

## 7. Pendências e próximos passos sugeridos

1. Cadastrar os imóveis reais da Guimarães (o acervo atual é de demonstração, marcado como tal).
2. Trocar a senha mestra por uma credencial definitiva da equipe e ativar segundo fator por usuário.
3. Conectar Postgres gerenciado (`IMOB_REPOSITORIO=postgres`) quando o volume de dados justificar persistência fora do contêiner.
4. Configurar domínio de e-mail e WhatsApp oficiais no módulo de canais.
5. Publicar o dossiê de engenharia e o catálogo nacional de materiais para a equipe comercial.
