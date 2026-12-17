# Plataforma do grupo — imobiliária, óticas e construtora

Sistema de gestão modular com Cliente 360, IA embarcada e atendimento via WhatsApp. Roda como SaaS multi-tenant e, com o mesmo código, instalado no cliente. Só usa dependências de licença permissiva (ver `vendor/` e `ARQUITETURA.md`).

**Acesso principal:** [Nossa Guimarães — Plataforma](https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR). Preservar esse endereço nas atualizações; URLs de prévia não substituem a entrada principal.

## Estrutura

```
apps/
  api/                 Servidor Fastify + tRPC; liga só os módulos de MODULOS_HABILITADOS
  site-imobiliaria/    Site e painel da imobiliária (React + Vite), marca configurável — 1º: Guimarães Imóveis
packages/
  modulo-sdk/          Contrato de módulo, eventos, serviços entre módulos, ferramentas de agente
  db/                  Conexão Postgres (Drizzle) e isolamento por tenant com RLS
  mod-core/            Empresas do grupo, consentimentos LGPD, auditoria
  mod-pessoas/         Cadastro único (Cliente 360): CPF/CNPJ, telefones, vínculos com cada empresa
  mod-crm/             Funis, oportunidades, limite de contato do grupo, regra de oferta cruzada
  mod-imobiliaria/     Acervo de imóveis, busca, pedidos (visita, proposta, encomenda), financiamento, feed VRSync
  mod-ia/              Cérebro e IA: Claude, Gemini, GPT e modelos próprios por API, rotas com reserva,
                       aprendizados aprovados, rede de agentes (hierárquica/malha) e grafo do conhecimento
infra/                 docker-compose com Postgres+pgvector, NATS e Redis
vendor/                Manifesto e script dos repositórios de terceiros (licenças verificadas)
prototipo/             Protótipo navegável de todas as telas
docs/SITUACAO.md       Onde estamos: decisões, o que existe, pendências e próximos passos
docs/pesquisa/         Pesquisas de mercado, crédito, leilões, fontes de dados e repositórios
```

## Regras que já estão no código

- **Um schema Postgres por módulo**, isolado por tenant com RLS (`comTenant` + `politicaRlsTenant`).
- **Módulos não leem tabelas uns dos outros**: conversam por eventos (`pessoas.pessoa.criada`, `crm.oportunidade.criada`…) e por serviços declarados (`core.consentimentos`, `pessoas.vinculos`).
- **Oferta cruzada entre empresas exige consentimento** explícito (`compartilhamento_grupo`); legítimo interesse não vale para isso.
- **Limite de contato é do grupo**, não de cada CNPJ: padrão de 4 contatos ativos em 30 dias e 48 h entre contatos.
- **Dados de saúde não entram no Cliente 360**: a receita oftalmológica ficará isolada no módulo da ótica (LGPD art. 11, §4º).
- **Agentes de IA só agem por ferramentas** declaradas pelos módulos (`/agentes/ferramentas`), com permissão, tenant e auditoria; scores de propensão vêm do motor de próxima melhor ação, nunca do LLM.

## Rodando

```bash
pnpm install
pnpm db:subir                 # Postgres, NATS e Redis locais
pnpm typecheck && pnpm test
pnpm dev:api                  # http://localhost:3000/saude
pnpm dev:site                 # site da Guimarães em http://localhost:5173 (painel em /painel)
```

Variáveis: `DATABASE_URL`, `MODULOS_HABILITADOS` (ex.: `core,pessoas,crm`), `PORT`.

Antes de abrir um PR: `pnpm verificar`. Testes de ponta a ponta: `pnpm e2e`.

## Esteira de desenvolvimento

Agentes de IA (`@claude` em issues e PRs, spec-kit, superpowers e MCPs em `.mcp.json`), git hooks, CI com
Postgres real, trilhos de arquitetura, segurança, licenças, revisão por IA, versão automática e deploy no
Cloud Run. Como funciona e como configurar: `docs/ESTEIRA.md`. Guia para agentes: `CLAUDE.md`.

## Próximos módulos

`mod-otica` (receita isolada, OS de laboratório, NFC-e), `mod-construtora`, `mod-financeiro` (Blnk), `mod-fiscal` (serviço Python com nfelib), `mod-bancos`, `mod-canais` (WhatsApp Cloud API oficial), `mod-agentes` e o motor de próxima melhor ação.

## Gestão e evolução de UX

A central da imobiliária em `/painel` reúne funil, agenda, clientes e acervo, com a autenticação existente. Escopo implementado, limites e critérios dos 17 módulos: [docs/PLANO-PRODUTO-UX.md](docs/PLANO-PRODUTO-UX.md). Pesquisa e seleção de componentes GitHub: [reaproveitamento prioritário](docs/pesquisa/REAPROVEITAMENTO-PRIORITARIO.md).


## Dados, documentos e contas

A etapa atual acrescenta `/plataforma/dados`, `/fiscal`, `/integracoes` e `/usuarios`. Configuração, perfis e limites: [guia de operação](docs/CEREBRO-FISCAL-ACESSOS.md). NFS-e permanece sem configuração de credenciais e sem transmissão real, conforme orientação do usuário. Pesquisa de código público: [dados e fiscal](docs/pesquisa/DADOS-FISCAL-GITHUB.md).

Planos de agentes com etapas, retomada, fontes e histórico: `/plataforma/automacoes`. Veja [operação dos agentes](docs/AUTOMACOES-E-AGENTES.md), [pesquisa de automação consolidada](docs/pesquisa/AUTOMACAO-CONSOLIDADA.md) e [validação](docs/VALIDACAO-AGENTES.md). A ativação persistente/agendada depende da infraestrutura e não equivale a ligar sistemas ainda não conectados.

## Portal do cliente e bancos

Portal individual em `/cliente` e gestão em `/plataforma/portal-clientes`: contratos, PDFs privados, cobranças, repasses, extrato CSV, atendimento e acompanhamento de crédito. Conexões por empresa, consulta Asaas e conciliação autenticada; outros adaptadores bancários ainda planejados. [Operação e limites](docs/PORTAL-CLIENTE-E-BANCOS.md) · [Pesquisa de concorrentes e GitHub](docs/pesquisa/CONCORRENTES-PORTAL-E-BANCOS.md). Testes com API real: `pnpm e2e:portal`.

## Preparação de produção

[Imagem verificada e PR de liberação](docs/LIBERACAO-IMAGEM-20261021.md): artefato imutável, testes reais e situação do cadastro/homologação posteriores.

Perfil de runtime restrito, migrations separadas, teste com PostgreSQL real e roteiro de liberação/retorno: [entrega e operação de produção](docs/PRODUCAO-ENTREGA.md). `pnpm test:prd` ensaia localmente a aplicação compilada. O workflow manual prepara a imagem; o gerador de plano não executa ações na nuvem.

Publicação fiscal/documental: [escopo, validações e limites](docs/PUBLICACAO-FISCAL-CONHECIMENTO-20261026.md).
