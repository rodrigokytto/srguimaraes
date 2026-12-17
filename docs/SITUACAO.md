# Situação do projeto — Imob_facil

Atualizado em 21/10/2026 (inclui o site da Guimarães Imóveis). Este documento registra onde estamos, o que foi decidido, o que já existe (código, protótipo, pesquisa e repositórios) e o que vem a seguir.

## 1. O cliente e o objetivo

- **Cliente:** Eduardo, dono de um grupo em Mato Grosso com **imobiliária**, **óticas** (4 lojas) e **construtora** (constrói e vende casas próprias e faz obras por encomenda). Outros negócios dele podem entrar depois.
- **Objetivo:** uma plataforma única que seja o **sistema de gestão completo** das empresas e, ao mesmo tempo, uma **inteligência de vendas**:
  - detectar o padrão de cada cliente e o **momento ideal** de oferecer imóvel, casa, óculos ou obra;
  - **IA embarcada** e **atendimento pelo WhatsApp**;
  - análise de documentos, avaliação de crédito e integração com bancos;
  - **radar de oportunidades** em leilões e vendas diretas de bancos;
  - dados de todas as empresas trabalhados juntos (cliente unificado, resultado consolidado);
  - todas as fontes possíveis conectadas por API.

## 2. Decisões tomadas

| Decisão | Detalhe |
|---|---|
| Modular, SaaS primeiro | Mesmo código depois instalado no cliente (Docker/Kubernetes, Keycloak + AD). |
| Só licenças permissivas | MIT, Apache-2.0, BSD, ISC, PostgreSQL. Recusado: GPL, LGPL, AGPL, MPL, BUSL, SSPL, Elastic, fair-code, Apache com cláusula extra e repositório sem licença. Pastas `ee/`/`enterprise/` removidas. |
| Nome do negócio | **Construtora** (não "empreiteira"). |
| WhatsApp | Só a **API oficial da Meta** (Cloud API), inclusive no piloto. Baileys e Evolution API recusados. |
| Receita oftalmológica | Dado de saúde: fica **isolada na ótica**, fora do Cliente 360, do grafo e dos agentes (LGPD art. 11, §4º). |
| Oferta entre empresas | Só com **consentimento explícito** do cliente. |
| Limite de contato | Do **grupo**, não de cada CNPJ: 4 contatos ativos em 30 dias, 48 h entre contatos. |
| Custo | Nenhuma licença paga fora do GCP (21/10/2026). Serviços do GCP podem ser usados: Cloud Run, Cloud SQL, Vertex AI (Gemini), Scheduler, Secret Manager. |
| IA | Qualquer modelo de mercado por API (Claude, Gemini, GPT, compatíveis e modelo próprio), com rota por tarefa, reserva automática e aprendizado só com aprovação humana. |
| Repositório | Tudo em `rrodrigogon-byte/Imob_facil` (pasta local `~/dev/Imob_facil`). |

## 3. O que existe no código

Monorepo TypeScript (pnpm + Turborepo), Fastify + tRPC, Drizzle + Postgres. **118 testes passando.**

| Pacote | O que faz |
|---|---|
| `packages/modulo-sdk` | Contrato de módulo, eventos entre módulos, serviços declarados, ferramentas para agentes de IA, montagem com ordem de dependências. |
| `packages/db` | Conexão Postgres e isolamento por tenant com RLS. |
| `packages/mod-core` | Empresas do grupo (vários tipos), consentimentos LGPD (opt-in obrigatório para oferta entre empresas e Open Finance), auditoria, **consolidação do resultado** com eliminação de operações entre empresas. |
| `packages/mod-pessoas` | Cadastro único (Cliente 360), validação de CPF/CNPJ, telefone em E.164, **unificação de cadastros entre empresas** (CPF/CNPJ → e-mail → telefone + nome; conflitos para revisão). |
| `packages/mod-crm` | Funis, oportunidades, agenda, limite de contato do grupo, regra de oferta cruzada. |
| `packages/mod-ia` | **Cérebro e IA:** provedores por API (AI SDK, Apache-2.0), rotas por tarefa com reserva, limite de gasto, aprendizados aprovados, custo por uso; **rede de agentes** (coordenador, hierárquica ou malha, roteador que aprende, rastro de eventos); **grafo do conhecimento** (contrato + Cypher para Apache AGE). |
| `packages/mod-imobiliaria` | Acervo de imóveis (código CA2615, URL amigável), busca com facetas, pedidos (visita, proposta, encomenda, anunciar, contato) com protocolo, casamento de encomenda com imóvel novo, simulador SAC/Price, feed VRSync para ZAP/Viva Real/OLX e importação do acervo atual, repositório em memória e Postgres (migration com RLS), ferramentas de agente para o WhatsApp. |
| `apps/api` | Servidor que liga só os módulos habilitados, publica o catálogo de ferramentas dos agentes, serve o site, o login do painel, o sitemap e o feed dos portais. |
| `apps/site-imobiliaria` | Site e painel da imobiliária com a marca da Guimarães (azul #0080A9 e grafite #374850, CRECI J 6949). Ver o README da pasta. |

Para ligar a IA: `ANTHROPIC_API_KEY` (e opcionalmente `GOOGLE_GENERATIVE_AI_API_KEY` + `IA_MODELO_GEMINI`, `OPENAI_API_KEY` + `IA_MODELO_GPT`, `IA_COMPATIVEL_URL` + `IA_MODELO_COMPATIVEL`).

## 4. Protótipo (17 telas)

Em `prototipo/` e publicado no claude.ai como "Plataforma do grupo — telas". Dados fictícios; `[NOME]` são marcadores.

Hoje (copiloto com painéis recolhíveis, processos e agentes) · Agentes e processos (12 agentes, 6 processos, base técnica por repositório) · Site e portais da Guimarães (procura × oferta, qualidade do acervo, funil, portais) · Cliente 360 · Atendimento WhatsApp · Dados do grupo · Cérebro e IA · Rede neural (agentes ao vivo + grafo) · Ótica · Imobiliária · Construtora · Empresas do grupo · Administração · Radar de oportunidades e leilões · Mesa de crédito · Análise de documentos · Central de integrações.

## 4b. Site da Guimarães Imóveis

- Primeiro negócio com front e back reais: substitui o site atual (guimaraesimoveistga.com.br, da Widesys).
- Marca, contatos e domínios vêm da configuração do site, então o mesmo código serve outras imobiliárias.
- Estrutura reaproveitada da loja da Kytto (agro-open): o carrinho virou favoritos e comparação, e o checkout virou visita, proposta e encomenda.
- **Acervo real carregado**: 355 imóveis (346 venda, 9 locação) e 3.630 fotos coletados do site atual pelo navegador, com o logo oficial. Fotos ainda no armazenamento do fornecedor: migrar antes de desligar o site antigo.
- Recursos que o site atual não tem: busca escrita do jeito da pessoa, "cabe no meu bolso" com parcela em cada anúncio, preço do m² comparado com o bairro, coleções por estilo de vida, novidades desde a última visita.

## 4c. Piloto da plataforma (imobiliária)

Em `guimaraes.kytto.com.br/plataforma` (mesmo login do painel). Dados reais do acervo e do site.

- **Hoje:** pedidos esperando resposta, sugestões dos agentes para aprovar (prioridade para quem tem cliente esperando), processos com gargalo, o que o site pode vender melhor e o que mudou em 24 h. Painéis recolhíveis, escolha guardada no navegador.
- **Site e portais:** procura × oferta a partir das buscas reais do site (escritas e por filtro, sem dado pessoal), qualidade do acervo, preço do m² por bairro, funil, feed dos portais e mais vistos.
- **Agentes e processos:** 5 agentes reais — atendente do site (resposta de WhatsApp pronta), redator de anúncios (Claude pela rota `redacao_anuncio` quando a chave `guimaraes-anthropic` está no Secret Manager; sem chave, texto pela ficha), avaliador de preço, corretor de encomendas e revisor do acervo. Liga/desliga por agente, rodada automática a cada 6 h e botão "Rodar agora". Nada muda no site sem aprovação.
- Processos montados com os pedidos reais: venda e locação pelo site, imóvel sob encomenda e captação.
- **Grafo** (/plataforma/grafo): empresas, bairros, imóveis, clientes, pedidos, buscas, agentes e sugestões ligados (sigma + graphology).
- **Autonomia:** modo automático por agente dentro da alçada (redator e revisor), desfazer, auditoria e rodada de hora em hora pelo Cloud Scheduler.
- **Guardião PLD/COAF** (Res. COFECI 1.336/2014) e **Privacidade** (LGPD art. 18: consulta, exportação e eliminação com guarda legal de 5 anos).
- **Lei do Inquilinato:** reajuste por IGP-M/IPCA do Banco Central e multa proporcional. **CNPJ alfanumérico.**
- Banco: migrations `0002_inteligencia.sql` e `0003_auditoria.sql` com RLS, prontas para o Postgres. No piloto, Postgres 16 no Cloud SQL: o servidor aplica as migrations pendentes e, no banco vazio, carrega o acervo. Reserva sem banco: arquivo privado no Cloud Storage (`IMOB_ESTADO_GCS`). IA do redator: Gemini pela Vertex AI (conta de serviço, sem chave).
- **Radar de leilões** (/plataforma/leiloes, módulo `mod-leiloes`, schema `leiloes` com RLS): lista oficial diária da Caixa (≈23 mil imóveis, venda direta, licitação e leilão SFI) com cada município ligado ao IBGE (região, UF, região intermediária e imediata, mesorregião e microrregião). Filtros por todos esses níveis, cidade, bairro, tipo, preço, área, quartos, desconto, modalidade, financiamento/FGTS, novos e baixou de preço. Custo total de arrematação (ITBI, registro, comissão só em leilão, reforma, débitos e desocupação editáveis), margem até a avaliação ou até o m² do acervo da imobiliária, riscos, nota de 0 a 100, checklist do edital, acompanhamento da equipe, encomendas de clientes compatíveis, mapa por estado, comparação regional, buscas salvas com alerta, exportação em CSV, envio de planilha de leiloeiro e cadastro de edital judicial. Radar diário pelo Cloud Scheduler (`guimaraes-leiloes`, 6h20) em `/leiloes/radar`; na primeira subida sem dados o servidor já baixa a lista.
- Ótica, construtora e crédito aparecem no menu como próxima fase.

## 5. Repositórios do GitHub

- **225 repositórios aprovados** em `vendor/repos.tsv` (57 novos em 21/10/2026, ver `docs/pesquisa/novos-repositorios-21out.md`), cada um com commit fixado e licença conferida no arquivo original. Relatório em `vendor/LICENCAS.md`.
- `vendor/clone-all.sh` baixa tudo (cerca de 16 GB), remove pastas comerciais e subpacotes com licença restritiva, e gera o relatório. Para uma camada só: `CAMADA=erp ./vendor/clone-all.sh`.
- Camadas: fundação, telas, CRM, comércio, financeiro, dados, IA, canais, bancos, fiscal, site e mapas, leilões, ERP, Brasil, IA e dados.
- Lista completa dos **193 avaliados** (aprovados e recusados, com data da última atividade): `docs/pesquisa/repositorios-avaliados.tsv`.

## 6. Pesquisas (em `docs/pesquisa/`)

| Arquivo | Assunto |
|---|---|
| `plataforma-inteligente.md` | Relatório principal: modelos de padrão e momento de compra, sinais por negócio, ERP e reforma tributária 2026, WhatsApp, LGPD, roteiro. |
| `notas-plataforma/` | Notas de base desse relatório (seis frentes). |
| `leiloes_oportunidades.md` | Lista diária da Caixa (CSV), SPU, Lei 14.711, due diligence (ONR, DataJud). |
| `credito_bancos_documentos.md` | Birôs, SCR, Open Finance, correspondente bancário, Pix Automático, COAF, assinatura ICP-Brasil, IA de documentos. |
| `catalogo_fontes_apis.md` | Banco Central, IBGE, FipeZAP, portais (VRSync), Meta/Google Ads, NF-e e NFS-e nacional, laboratórios. |
| `repositorios-adicionais.md` | Melhores achados por área, recusados e lacunas. |

## 7. Pontos em aberto para verificar

- Tarifas oficiais do WhatsApp em reais (só a de utilidade foi confirmada na Meta).
- Se a biblioteca fiscal `nfelib` já cobre o leiaute IBS/CBS.
- Juros oficiais do MCMV nas faixas 2 a 4.
- Se o Postgres gerenciado do GCP aceita a extensão Apache AGE (senão, Postgres próprio).
- Regra do Banco Central para parceiros de Open Finance (revisão prevista até dez/2026).
- Cláusulas-padrão da ANPD nos contratos dos provedores de IA hospedados fora do Brasil.

## 8. Lacunas sem componente pronto (vamos construir)

Feed de anúncios VRSync (ZAP/Viva Real) · monitor de leilões judiciais e motor de lances · Pix Automático em Node · ERP de ótica (receita e laboratório) · gestão completa de obra (medição e diário) · DANFE em Python com licença livre.

## 9. Próximos passos sugeridos

0. Ambiente de teste no Cloud Run (projeto gcp-projeto-guimaraes, serviço guimaraes-teste, fotos no bucket próprio); CNAME guimaraes → ghs.googlehosted.com no registro.br (o endereço provisório nossaguimaraes sai depois). Depois: mostrar ao Eduardo e pedir o logo em vetor.
1. Validar o protótipo com o Eduardo e levantar a lista completa dos negócios dele.
2. Subir o banco (migrations dos módulos `core`, `pessoas`, `crm`, `ia`) e a primeira tela real.
3. Importar as bases atuais (dlt) e medir a duplicidade de clientes.
4. Módulo da Ótica (receita isolada, régua de retorno, OS de laboratório, NFC-e).
5. Radar de oportunidades com o CSV diário da Caixa, cruzado com a base.
6. Atendimento WhatsApp oficial com o coordenador de agentes.


## 10. Revisão de UX e reaproveitamento — 21/10/2026

Prioridade confirmada: gestão primeiro, depois site. A central imobiliária, funil de pedidos, agenda de visitas e consulta operacional de clientes agora têm implementação conectada à API existente. O acervo usa TanStack Table 8.21.3 (MIT), com ordenação e paginação. Pedidos têm busca, detalhe individual e proteção de envio. Navegação da gestão foi adaptada ao celular; menu público ganhou melhorias de identificação e teclado.

Após integrar o commit 3b93e9f do trabalho paralelo, foram aprovados 116 testes na rodada completa (incluindo 13 novos testes operacionais e de integração de rotas), verificação de tipos nos nove pacotes e compilação do site. O fluxo local com pedido fictício autorizado foi validado no navegador: envio no site, mudança persistida de etapa, agenda e histórico do cliente. O painel publicado não foi alterado por esse teste.

Escopo detalhado, critérios dos 17 módulos e limites: `docs/PLANO-PRODUTO-UX.md`. Dez candidatos GitHub prioritários foram revalidados por metadados, commit e licença; TanStack foi efetivamente integrado. As demais bibliotecas continuam propostas: `docs/pesquisa/REAPROVEITAMENTO-PRIORITARIO.md` e arquivos JSON de evidência.

Os módulos completos de ótica, obras, crédito, documentos, WhatsApp e identidade individual continuam pendentes; o protótipo não é evidência de integração concluída.
