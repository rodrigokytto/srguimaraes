# Repositórios adicionais reaproveitáveis (licenças permissivas) — 21/10/2026

Arquivo de dados: `/home/claude/research_notes/repos_adicionais.tsv` (120 entradas, colunas `camada, repositorio, commit, licenca, papel, tratamento`; a data da última atividade está entre parênteses na coluna `tratamento`).

**Método:** para cada repo, `git ls-remote HEAD` (SHA registrado) + clone `--depth 1 --filter=blob:none --no-checkout` + leitura do LICENSE com `git show HEAD:LICENSE`. Quando não há LICENSE na raiz, foi usado o campo `license` do `package.json` (isso está indicado no TSV). Também fiz uma varredura em todos os LICENSE procurando termos como "ee/", "enterprise", "additional conditions", "branding", "Sustainable", "Fair Core" e "Business Source". Nenhum repo da lista de exclusão foi incluído.

> Atenção: o termo "additional terms" aparece no texto padrão da Apache-2.0. Por isso só tratei como restrição os casos em que o texto adicional **muda** a licença (Dify, Evolution API, MinerU, Open WebUI).

---

## 1. Top picks por área

### 1. Site / portal imobiliário
- **withastro/astro** (MIT) + **payloadcms/payload** (MIT, Next.js + Postgres): site público com SEO e CMS de imóveis.
- Busca por mapa: **visgl/react-map-gl** (MIT) sobre o MapLibre que já está no stack, **mapbox/supercluster** (ISC) para agrupar pins, **uber/h3-js** (Apache-2.0) para heatmap de preço, **Turfjs/turf** (MIT) para busca por polígono ou raio.
- Rodar sem provedor externo (on-premise): **protomaps/PMTiles** (BSD-3) + **komoot/photon** (Apache-2.0, geocoder sobre OSM).
- Referência de UI: **AHMAD-JX/Hozn-RealEstate-Fullstack** (MIT).

### 2. Leilões
- **SergioPacheco/imovue** (MIT) e **luigibreda/caixa-sniper** (MIT, TS): já consomem o CSV oficial da Caixa. Servem de referência para o parser e para o dashboard de oportunidades.
- **okfn-brasil/querido-diario** (MIT): raspadores de diários oficiais municipais, úteis para editais e leilões públicos.
- Parsing de edital em PDF: **jsvine/pdfplumber** (MIT), **camelot-dev/camelot** (MIT), **py-pdf/pypdf** (BSD-2), complementados por docling e LLM (camada 5).
- Motor de lances: só há referências pequenas, **hmellor/auction-website** (MIT) e **theavnishkumar/online-auction-system** (MIT). O motor deve ser próprio, montado com BullMQ/Temporal e Postgres.

### 3. Blocos de ERP
- **Razão contábil:** **pgr0ss/pgledger** (MIT, partidas dobradas em SQL no Postgres, encaixa direto no stack). **tigerbeetle/tigerbeetle** (Apache-2.0) se o volume crescer. **ekmungai/python-accounting** (MIT) para DRE e balanço no serviço Python.
- **Faturamento recorrente** (aluguéis, mensalidades): **killbill/killbill** (Apache-2.0).
- **Estoque, compras e PDV da ótica:** **inventree/InvenTree** (MIT) para estoque e compras, **saleor/saleor** (BSD-3) como core de comércio multi-loja, **opensourcepos/opensourcepos** (MIT, PHP) como referência de PDV.
- **Obras e orçamento:** **jonathancnn/precifica-obra-core** (MIT, TS) e **gustavoecivil/universo-sinapi** (MIT, ETL do SINAPI). Cronograma com **SVAR-Widgets/react-gantt** (MIT). BOQ em planilha com **dream-num/univer** (Apache-2.0) + **formulajs/formulajs** (MIT).
- **SaaS multi-tenant e admin:** **nextjs/saas-starter** (MIT, já usa Drizzle), **boxyhq/saas-starter-kit** (Apache-2.0, SSO e audit log), **Kiranism/next-shadcn-dashboard-starter** (MIT).
- **Formulários:** **eclipsesource/jsonforms** (MIT), **rjsf-team/react-jsonschema-form** (Apache-2.0), **surveyjs/survey-library** (MIT, só o runtime).
- **Workflow e aprovação:** **statelyai/xstate** (MIT) para máquinas de estado de aprovação, **hatchet-dev/hatchet** (MIT, filas sobre Postgres), **triggerdotdev/trigger.dev** (Apache-2.0), **xyflow/xyflow** (MIT) como editor visual, **activepieces/activepieces** (MIT, excluindo ee/).
- **Regras:** **gorules/zen** (MIT, bindings Node e Python), **CacheControl/json-rules-engine** (ISC).
- **Relatórios e documentos:** **bpampuch/pdfmake** (MIT), **gotenberg/gotenberg** (MIT), **alonrbar/easy-template-x** (MIT, contratos em .docx).
- **Grids:** **glideapps/glide-data-grid** (MIT), **TanStack/table** (MIT).
- **Autorização:** **casbin/node-casbin** (Apache-2.0).

### 4. Integrações brasileiras
- **Pix:** **thalesog/pix-utils** (MIT, TS) para gerar e ler BR Code. **bymarquin/pix-brcode** (MIT) é recente. **laddertech/pypix-api** (MIT) é um cliente Python das APIs Pix dos bancos. Para Pix Automático só achei uma referência em Java: **Paulo-Marcos-Lucio/pix-automatico-reference** (MIT).
- **Boleto e CNAB:**
  - **banco-br/cnab_yaml** (MIT): layouts em YAML, a melhor base para um parser próprio.
  - **Transferbank/tp-cnab_js-lib** (MIT).
  - **Maxwbh/cobranca-api** (MIT, Python: boleto, CNAB 240/400, Pix e OFX).
  - **pagarme/node-boleto** (MIT) e **mrmgomes/boleto-utils** (MIT) para linha digitável.
  - **eduardokum/laravel-boleto** (MIT, PHP) como referência de layouts por banco.
- **NF-e, NFC-e e NFS-e:**
  - NFS-e Nacional em TS: **invoyx/nfse-node** (Apache-2.0) e **useinvio/nfse-sdk** (MIT).
  - NF-e em TS: **DarkPimbaa/nfe** (MIT, projeto novo, validar em homologação).
  - DANFE: **flaviosoliver/nfe-danfe-pdf** (MIT).
  - **Gomes343/PyNFSeNacional** (MIT, Python). Depende do BrazilFiscalReport, que é LGPL: isolar como serviço.
  - **felipesauer/monitor-sefaz** (MIT) para monitorar a disponibilidade da SEFAZ.
- **Bancos:** **intopays/intopays-sdk** (MIT, TS: Sicredi, Sicoob, BB e Bradesco), **edusouza/inter-pj-cli** (MIT ou Apache-2.0, Banco Inter), **pagarme/pagarme-nodejs-sdk** (MIT), **mercadopago/sdk-nodejs** (MIT).
- **Dados públicos:** **BrasilAPI/BrasilAPI** (MIT confirmado) + **BrasilAPI/cep-promise** (MIT), **wilsonfreitas/python-bcb** (MIT: SGS, PTAX, Olinda), **wilsonfreitas/bizdays** (MIT, dias úteis), **kelvins/municipios-brasileiros** (MIT, IBGE).
- **Validadores:** **brazilian-utils/javascript** e **brazilian-utils/brutils-python** (MIT), **klawdyo/validation-br** (MIT, licença só no package.json), **alvarofpp/validate-docbr** (MIT). Verificar o suporte ao CNPJ alfanumérico.
- **WhatsApp Cloud API oficial:** **great-detail/WhatsApp-Nodejs-SDK** (MIT, fork mantido do SDK da Meta) e **froggy1014/meta-cloud-api** (MIT, TS).

### 5. IA, agentes e dados
- **Gateway de LLM:** **BerriAI/litellm**. O núcleo é MIT, mas a pasta `enterprise/` tem licença própria: excluí-la e não ativar recursos premium. Alternativa 100% MIT: **Portkey-AI/gateway**.
- **Avaliação e observabilidade:** **promptfoo/promptfoo** (MIT confirmado; `site/docs/enterprise` é só documentação). **langfuse/langfuse** é MIT, excluindo os diretórios `ee/` (ver tabela de tratamento). **explodinggradients/ragas** (Apache-2.0).
- **RAG e agentes:** **run-llama/llama_index** (MIT), **langchain-ai/langchainjs** (MIT), **pydantic/pydantic-ai** (MIT), **instructor-ai/instructor** (MIT, extração estruturada), **mem0ai/mem0** (Apache-2.0), **infiniflow/ragflow** (Apache-2.0), **mastra-ai/mastra** (Apache-2.0, excluindo ee/).
- **Documentos e OCR:** **docling-project/docling** (MIT) é o principal. **microsoft/markitdown** (MIT), **PaddlePaddle/PaddleOCR** (Apache-2.0), **naptha/tesseract.js** (Apache-2.0), **mozilla/pdf.js** (Apache-2.0). O MinerU e o marker têm condicionantes (ver tabela de tratamento).
- **Resolução de entidades (cliente 360):** **dedupeio/dedupe** (MIT), complementar ao splink que já está na lista.
- **LGPD:** **microsoft/presidio** (MIT, detectar e anonimizar dados pessoais; criar reconhecedores de CPF/CNPJ), **orestbida/cookieconsent** (MIT), **umami-software/umami** (MIT, analytics sem cookies), **pgaudit/pgaudit** (PostgreSQL), **retracedhq/retraced** (Apache-2.0, audit log), **boxyhq/jackson** (Apache-2.0, SSO, excluindo ee/).
- **Feature flags:** **Flagsmith/flagsmith** (BSD-3) ou **growthbook/growthbook** (MIT, excluindo as pastas enterprise).
- **Banco vetorial e BI:** **qdrant/qdrant** (Apache-2.0), **timescale/pgvectorscale** (PostgreSQL), **evidence-dev/evidence** (MIT), **apache/echarts** (Apache-2.0).
- **Assinatura de PDF (PAdES):** **MatthiasValvekens/pyHanko** (MIT) é o melhor achado. Cobre PAdES B-B até B-LTA, carimbo de tempo, PKCS#11 (token A3) e validação. Rodaria como serviço Python para ICP-Brasil. No Node: **vbuch/node-signpdf** (MIT) + **PeculiarVentures/PKI.js** (BSD-3).

### Casos que exigem tratamento (núcleo permissivo + parte comercial separável)

| Repo | O que excluir ou observar |
|---|---|
| litellm | `enterprise/` |
| langfuse | `ee/`, `web/src/ee`, `worker/src/ee`, `packages/shared/src/server/ee` |
| growthbook | `packages/*/enterprise` |
| activepieces | `packages/ee`, `packages/server/api/src/app/ee` |
| mastra | todos os `ee/` |
| strapi | todos os `ee/` |
| boxyhq/jackson | `ee/` (Ory/Enterprise License) |
| MinerU | Apache-2.0 + atribuição obrigatória em serviço online + licença comercial acima de 100M MAU ou US$ 20M/mês |
| marker | código Apache-2.0, mas pesos dos modelos OpenRAIL-M modificado, restritos acima de US$ 5M de receita |
| surya | mesma restrição de pesos do marker |
| surveyjs | só a survey-library (o Creator é comercial) |

Cortei da lista final, mas também são separáveis:

| Repo | O que excluir |
|---|---|
| appsmith | `ee/` |
| baserow | `premium/`, `enterprise/` |
| posthog | `ee/` (ou usar o posthog-foss) |
| lightdash | `src/ee` |
| weaviate | `wl/` |

O arquivo completo com 193 candidatos verificados ficou no scratchpad: `/tmp/claude-0/-home-claude/ee201a73-a3f5-5c03-ac5d-f0365d558777/scratchpad/full_193.tsv`.

---

## 2. Repositórios notáveis rejeitados (licença)

| Repo | Motivo |
|---|---|
| nfewizard-org/nfewizard-io | GPL (era a lib Node de NF-e mais popular) |
| nfephp-org/sped-nfe | LGPL |
| Engenere/BrazilFiscalReport | LGPL (DANFE/DACTE em Python) |
| roberto-mello/pynfse-nacional | AGPL |
| LAMP-LUCAS/autoSINAPI_API | GPL; LAMP-LUCAS/AutoSINAPI não tem LICENSE |
| turicas/brasil.io | GPL; turicas/rows é LGPL |
| georgevbsantiago/qsacnpj | GPL |
| cuducos/minha-receita | sem arquivo LICENSE |
| tawn33y/whatsapp-cloud-api | GPL |
| WhatsApp/WhatsApp-Nodejs-SDK (Meta) | licença proprietária da Meta, não é OSI; usar o fork great-detail (MIT) |
| EvolutionAPI/evolution-api | Apache-2.0 **modificada**: exige aviso de uso no sistema e proíbe remover logo. Rejeitar como dependência |
| langgenius/dify | Apache-2.0 modificada: proíbe multi-tenant e remoção de logo |
| open-webui/open-webui | BSD-3 + cláusula de branding |
| n8n-io/n8n | Sustainable Use License |
| nocodb/nocodb | Sustainable Use License |
| directus/directus | Monospace Sustainable Core License |
| flipt-io/flipt | Fair Core License (FCL-1.0-MIT) |
| budibase/budibase | BUSL |
| akaunting/akaunting | BUSL |
| BemiHQ/bemi | SSPL (auditoria Postgres) |
| invoiceninja/invoiceninja | Elastic License |
| Arize-ai/phoenix | Elastic License 2.0 |
| frappe/erpnext, frappe/hrms | GPL |
| frappe/books, bigcapitalhq/bigcapital | AGPL |
| odoo/odoo, horilla-opensource/horilla | LGPL |
| Dolibarr/dolibarr, orangehrm/orangehrm, opf/openproject | GPL |
| makeplane/plane, Leantime/leantime, twentyhq/twenty, idurar/idurar-erp-crm | AGPL |
| ToolJet/ToolJet, lowcoder-org/lowcoder, apitable/apitable | AGPL |
| metabase/metabase, grafana/grafana | AGPL |
| plausible/analytics, openreplay/openreplay | AGPL |
| Unleash/unleash | AGPL |
| documenso/documenso, OpenSignLabs/OpenSign, docusealco/docuseal | AGPL (assinatura eletrônica) |
| windmill-labs/windmill | AGPL + proprietário |
| zinggAI/zingg | AGPL |
| pymupdf/PyMuPDF | AGPL |
| paradedb/paradedb | AGPL |
| open-xml-templating/docxtemplater | GPL (dual com comercial); usar easy-template-x |
| jsreport/jsreport | LGPL |
| digitalbazaar/forge | dual BSD/GPL; o arquivo traz GPL, então evitar e usar PKI.js |
| formio/formio (servidor) | OSL-3.0 |
| carboneio/carbone | Carbone Community License (não permite oferecer como serviço) |
| teableio/teable | licença mista própria |
| opentofu/opentofu | MPL |
| PaulLeCam/react-leaflet | Hippocratic License (não-OSI); usar react-map-gl |
| beancount/beancount | GPL/LGPL |
| RESOStandards/* (reso-tools, web-api-commander, reference-server, certification-utils, data-dictionary-documentation) | RESO EULA, não é licença open source |
| orpms/orpms | LGPL |
| sbroggioadv/leiloes-os-marketplace | licença de uso proprietária |
| Scrapers da Caixa sem LICENSE: LuizFelipe1989/leiloes-imoveis, tatimgomes/imoveis-caixa, euvitorfx/imoveis-caixa, xnetinho/caixa-imoveis, alisonfernando91/leilao-imoveis, mucaspcf-commits/radar-leiloes-brasil | sem licença = todos os direitos reservados |
| VRSync: theowari/Criador-de-XML-Padr-o-VRSync, imobjazz-eng/jazz-conecta | sem LICENSE |
| Templates Next.js imobiliários: mohitchandel/real-estate-template, AqibNiazi/real-estate-hub, arunkumar201/property-marketplace | sem LICENSE |
| 19950512/buscacreci | sem LICENSE (só "ISC" no package.json, PHP) |
| william-costa/wdev-qrcode-pix-estatico-php, lucrorural/status-nfe | sem LICENSE |

---

## 3. Lacunas (nada permissivo e maduro encontrado)

1. **Feed VRSync / ZAP / OLX (XML de portais):** não há gerador nem parser com licença permissiva. Os dois repos achados não têm LICENSE. É preciso implementar a partir da especificação pública VRSync (XSD/documentação do Grupo OLX), o que é trivial com `fast-xml-parser` ou `xmlbuilder2`.
2. **RESO Data Dictionary:** as ferramentas oficiais estão sob a RESO EULA. Dá para usar o dicionário como referência de modelagem, mas não para incorporar o código.
3. **Leilões judiciais e extrajudiciais brasileiros:** nenhum monitor ou agregador permissivo maduro. Só existem referências de CSV da Caixa (imovue, caixa-sniper). Scrapers de leiloeiros (Zukerman, Mega, Sold, portais dos TJs) terão de ser próprios.
4. **Motor de leilão e lances:** só há projetos acadêmicos ou de exemplo. Construir sobre Postgres (lock otimista), BullMQ/Temporal e WebSocket.
5. **Pix Automático em Node/TS:** nada além da referência em Java. Implementar sobre a API Pix v2 (`/rec`, `/cobr`) do PSP, usando efipay ou os SDKs bancários.
6. **NF-e e NFC-e em Node/TS com produção comprovada e licença permissiva:** a líder (nfewizard) é GPL. As MIT são novas (DarkPimbaa/nfe) ou paradas (node-dfe). Recomendação: serviço Python com akretion/nfelib (MIT, já na lista) e erpbrasil.*, ou validar DarkPimbaa/nfe em homologação.
7. **DANFE e DANFSe em Python permissivo:** o BrazilFiscalReport é LGPL. A alternativa é o nfe-danfe-pdf (Node, MIT) ou um gerador próprio com pdfmake.
8. **SDKs oficiais de Sicoob, Sicredi, Itaú e BB em Node com licença:** não existem oficiais. Há só o intopays-sdk (agregador) e libs individuais pequenas. O Itaú e o BB publicam apenas OpenAPI.
9. **Open Finance Brasil SDK cliente (TS/Python):** nada permissivo e mantido além das specs OpenAPI (já na lista). Agregadores como Pluggy e Belvo são serviços.
10. **ERP para óticas** (receita/grau, OS de laboratório, lentes): nada open source permissivo. Só módulos pagos de Odoo. Modelar no domínio próprio.
11. **Gestão de obras completa** (medição, diário de obra, BOQ): nada permissivo. Montar com Gantt, planilha (univer) e SINAPI (precifica-obra-core, universo-sinapi).
12. **Assinatura eletrônica completa (plataforma):** todas as maduras são AGPL (Documenso, DocuSeal, OpenSign). Montar com pyHanko + pdfme/pdf-lib.
