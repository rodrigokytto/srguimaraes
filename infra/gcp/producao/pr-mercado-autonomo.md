## O que muda

Mercado regional autônomo para a Guimarães, em quatro frentes:
- **Comparativo no grafo** (`specs/023-comparativo-mercado-grafo`): nossas unidades contra o mercado do mesmo padrão, com custos do comprador.
- **Rotina diária** (`specs/024-mercado-autonomo`):
  - sentinela das fontes, analista e tarefas de preço com aprovação humana;
  - avisos à equipe por e-mail (SMTP) e WhatsApp (WAHA, só equipe);
  - Cloud Workflows às 6h40, com uma coleta por fonte.
- **Concorrentes:** 8 sites de imobiliárias e construtoras com robots respeitado.
- **Captura assistida e construtoras** (`specs/025-captura-e-construtoras`):
  - para os sites que proíbem robôs, o corretor cola o texto do anúncio; o servidor não busca nada e descarta contatos;
  - preço das construtoras pelos dados abertos do Minha Casa Minha Vida;
  - catálogo da Lorenzetti.

Tela nova: `/plataforma/mercado`. Sem migration e sem dependência nova; os registros ficam no schema `leiloes` (registro genérico com RLS).

## Como foi testado

- [x] `pnpm verificar` passou: tipos 20/20, testes 39/39 tarefas (api 94, mod-leiloes 71), arquitetura e licenças; knip limpo
- [x] Regra de negócio nova tem teste: rotina, notificador, concorrentes, captura, MCMV/ZIP em fluxo e catálogo
- [x] Tela alterada tem teste de ponta a ponta: `e2e` 8/8 e `e2e:portal` 48/48 (inclui `/plataforma/mercado` no computador e no celular)
- [x] Coleta real em 23/10: 8 sites de concorrentes e bases do MCMV (gov.br)

## Cuidados

- [x] Acesso a banco por `comTenant` (repositório de registros do módulo)
- [x] Nenhum dado pessoal em log, URL ou prompt; anunciante e contatos nunca são guardados; receita fora
- [x] Nenhuma dependência nova (cliente SMTP e leitor de ZIP próprios)
- [x] Escrito por agente de IA: falta um humano revisar o diff inteiro antes de aprovar
- WAHA para avisos internos: decisão do responsável registrada no CLAUDE.md, com o risco de bloqueio do número.

Publicação e ligação: `bash infra/gcp/producao/publicar-mercado-autonomo.sh tudo`, no Mac do responsável.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01KWSRfR3dcnFpGT6MRT8pa7
