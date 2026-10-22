# Mapa de pesquisa GitHub e autonomia técnica — Imob_facil

**Data de consolidação:** 21/10/2026, com alguns sinais de atividade/release consultados até 22/10/2026 nos resultados fornecidos.  
**Escopo:** componentes GitHub para os módulos Imobiliária, Ótica e Construtora, mantendo o monorepo TypeScript/Fastify/tRPC/PostgreSQL como sistema autoritativo.  
**Natureza:** análise documental e recomendação de arquitetura. Não houve benchmark próprio, homologação fiscal/bancária, teste de qualidade de OCR, validação de relevância ou prova de produção. Alegações dos READMEs são tratadas como capacidades declaradas, não como resultados do Imob_facil.

> **Regra de decisão.** “Adotar agora” significa iniciar implementação/POC controlada ou criar o adaptador recomendado; não significa que o componente esteja aprovado para produção. “Estudo” significa benchmark, validação jurídica, teste de contrato ou uso como referência. “Recusar” significa não incorporar o código/serviço nas condições atuais; pode permanecer como referência conceitual.

## 1. Resumo executivo

O caminho de menor autonomia operacional é preservar dados e autorização no PostgreSQL do Imob_facil, acrescentando workers e adaptadores com contratos versionados. A primeira onda deve privilegiar componentes que cabem no runtime TypeScript ou que possam ser isolados atrás de uma interface HTTP/worker, sem duplicar o modelo de domínio.

### Decisões principais

1. **Busca e recomendação:** iniciar com `pgvector` + `pgvector-node`, texto lexical do PostgreSQL e fusão/reranking implementados no produto. Resolver resultados novamente por IDs sob RLS e manter `tenant_id` no contexto transacional. Meilisearch e Qdrant ficam para benchmark caso facetas, typo tolerance, geo ou escala justifiquem um serviço adicional [1][2][3][4][5].
2. **Eventos:** padronizar outbox antes do broker. Pilotar `pg-boss` para jobs transacionais; reservar Temporal para jornadas duráveis multi-etapas e Debezium/Kafka para CDC/múltiplos consumidores. Inngest não entra sem aprovação da licença SSPL [17][18][19][20].
3. **Geografia:** MapLibre/Turf são bons componentes de UI/prévia. `geobr` pode alimentar dados brasileiros em job de ingestão. PostGIS é tecnicamente a base mais aderente para raio e point-in-polygon, mas a licença GPL-2.0 precisa de decisão jurídica e validação do provedor PostgreSQL antes de produção [11][12][13][14].
4. **Brasil regulado:** Efí é o primeiro candidato de POC para Pix/boleto/extrato; `@brasil-fiscal/nfe` é o primeiro candidato fiscal para homologação MT. Nada substitui credenciamento, certificados, webhooks, reconciliação e homologação real [28][29][34][35].
5. **WhatsApp/Leads:** integrar a Meta diretamente por adaptador Fastify, com assinatura em bytes brutos, outbox e fetch assíncrono do lead. `meta-cloud-api` é o candidato de menor atrito técnico; Chatwoot é serviço adjacente, não módulo do monorepo [21][22][23][24].
6. **Ótica:** reimplementar nativamente o fluxo prescrição → venda/encomenda → laboratório/bancada → recebimento/qualidade → retirada/entrega. `optic_store` é referência de domínio, mas sua licença está inconclusiva; nenhum candidato demonstrou integração real com laboratório externo. **Receitas oftalmológicas e dados de saúde ficam isolados** do catálogo imobiliário, das buscas gerais, das traces e das análises não clínicas.
7. **Construtora/BIM:** fazer spike isolado com ThatOpen/web-ifc para ingestão e visualização IFC, sem transformar quantity takeoff em medição contratual aprovada. CAD2DATA tem scripts MIT, mas seus binários são proprietários; OpenConstructionERP e o dataset DDC não entram no SaaS comercial nas licenças atuais [43][44][46][47][48].
8. **Documentos:** comparar Docling e PaddleOCR na mesma amostra anonimizada; usar Unstructured como alternativa multiformato e OCRmyPDF apenas como camada OCR/PDF-A. RAGFlow fica fora do core devido à duplicação de infraestrutura e modelo de autorização [49][50][51][52][53].
9. **Integrações e CDC:** `pg-logical-replication` é a primeira ponte TypeScript para uma outbox append-only. Singer SDK e Debezium ficam para conectores/escala; Electric só para recortes de leitura testados. Nango e Airbyte exigem revisão de licença, custo e arquitetura antes de qualquer adoção [54][55][56][57][58][59].
10. **Flags, avaliação e observabilidade:** adotar OpenFeature como abstração, Promptfoo em CI com dados sintéticos e Langfuse/OTel em piloto com redaction. Flagsmith é estudo para console/rollout; Unleash fica recusado por AGPL [60][61][62][63][64].

## 2. Critérios usados

Cada candidato foi comparado em seis dimensões:

- **Licença:** MIT, Apache-2.0, BSD, ISC, PostgreSQL ou outra; licenças copyleft/source-available e licenças de dados são tratadas separadamente do código.
- **Atividade e rastreabilidade:** release/tag, commits, arquivamento, divergências entre tag e `package.json` e maturidade indicada pelo próprio projeto.
- **Custo e serviço obrigatório:** se o software pode ser self-hosted, se depende de SaaS/credenciamento, ou se há custos variáveis de API, modelo, cloud, storage, mensagens, certificados ou infraestrutura.
- **Esforço:** baixo, médio ou alto para adaptar sem copiar código e mantendo interfaces internas.
- **Aderência:** compatibilidade com TypeScript/Node, PostgreSQL/RLS e o envelope de eventos/outbox.
- **Risco de domínio:** LGPD, dados de saúde, autorização por tenant, proveniência, duplicidade, homologação ou dependência de fornecedor.

### Contrato arquitetural transversal

O contrato interno recomendado para eventos e integrações deve conter, no mínimo:

`eventId`, `eventType` e versão, `occurredAt`, `tenantId`, `aggregateId`, `correlationId`, `causationId`, origem/proveniência, versão do schema e payload mínimo. O evento deve ser gravado na mesma transação da alteração de domínio, ou chegar ao domínio por uma ponte de CDC que confirme persistência durável antes de avançar o cursor/LSN.

- O **PostgreSQL do Imob_facil permanece autoritativo** para identidade, catálogo, status, autorização e decisão final.
- Workers devem revalidar o tenant, abrir contexto transacional/RLS e ser idempotentes. Serviços externos devolvem candidatos, scores, documentos, mensagens ou estados; não recebem autoridade para decidir acesso.
- Índices e projeções externas são eventualmente consistentes. Exclusões, replay, backfill, retenção e atraso precisam de métricas e runbooks.
- Segredos, certificados, tokens, payloads fiscais, prescrições e documentos devem ficar fora de logs comuns. Usar cofre, rotação, least privilege e redaction.
- Não chamar endpoints de terceiros diretamente em request síncrono quando houver risco de timeout, duplicidade ou dado sensível. Registrar o estado **incerto** e reconciliar antes de repetir POST.

### Isolamento obrigatório da Ótica

Receitas oftalmológicas, parâmetros clínicos e demais dados de saúde devem permanecer em domínio, tabelas/partições, políticas, chaves e eventos próprios da Ótica. Não devem ser incluídos por padrão em:

- embeddings ou índice de busca comum;
- prompts, traces Langfuse, datasets Promptfoo ou logs de debugging;
- CRM/WhatsApp/Lead Ads, analytics de mercado ou recomendações imobiliárias;
- exportações de catálogo, comparáveis, OCR genérico ou documentos de outros tenants/módulos.

Quando uma venda ótica precisar apenas de um estado operacional (por exemplo, “ordem pronta”), publicar referência mínima e não a receita. Acesso à receita requer finalidade clínica/operacional, papel explícito, RLS, auditoria e retenção própria. Nenhum repositório pesquisado prova conformidade com LGPD ou esse isolamento; ele precisa ser implementado no Imob_facil.

## 3. Matriz de decisão por categoria

| Categoria | Adotar agora / POC | Estudar | Recusar ou manter só como referência | Licença/serviço que muda a decisão |
|---|---|---|---|---|
| Busca semântica e recomendação | pgvector, pgvector-node | Meilisearch, Qdrant, assistente imobiliário | Não incorporar o app de referência | pgvector PostgreSQL; Meilisearch CE MIT/EE comercial/BSL; Qdrant Apache |
| Comparáveis, AVM e previsão | Adaptador de ingestão e contrato analítico próprios | PropertyWebScraper, Fair Price, OpenAVMKit/CCAO em sandbox | OpenAVMKit/CCAO como dependência do produto | Property scraper MIT; dados e AGPL separados; nenhum modelo pronto para MT |
| Geografia | MapLibre, Turf; ingestão geobr | PostGIS condicionado; Photon self-host | Demo Photon/Nominatim público em produção | MapLibre/Turf/geobr permissivos; PostGIS GPL-2.0; OSM ODbL |
| Eventos e workflows | pg-boss + outbox | Temporal, Debezium | Inngest server sem parecer | pg-boss/Temporal/Debezium MIT/Apache; Inngest SSPL |
| WhatsApp/Leads/CRM | Adaptador Meta + meta-cloud-api após revisão | Chatwoot, SDK Meta, n8n interno | Sample arquivado; n8n embutido | Meta tem políticas/custos; SDK Meta Platform License; n8n Sustainable Use |
| Pagamentos/conciliação | Efí POC; Brazilian Utils local | Mercado Pago, CNAB refeito | nodejs-cnab arquivado | APIs/contas/tarifas/certificados obrigatórios; SDKs MIT |
| Fiscal brasileiro | `@brasil-fiscal/nfe` em homologação MT | nfse, nfse-js, cte, NFE.io | NFeWizard GPL | Certificado A1, credenciamento, schemas e homologação SEFAZ/ADN |
| Ótica/PDV/laboratório | Domínio próprio, inspirado em optic_store | optic_store e POS Prime como referências | Opti Manage e código não licenciado | Prescrição/saúde segregadas; laboratório ainda sem contrato/API evidenciada |
| Construtora/BIM | Spike ThatOpen/web-ifc isolado | CAD2DATA scripts, SINAPI oficial, Gantt fork | Binários CAD2DATA; DDC data; OpenConstructionERP | MPL-2.0, EULA proprietário, CC BY-NC, AGPL |
| OCR/PDF/RAG | Docling POC; Prompt de extração próprio | PaddleOCR, Unstructured, OCRmyPDF | RAGFlow no core | Modelos/dependências precisam auditoria; RAGFlow duplica serviços |
| ETL/CDC/sincronização | pg-logical-replication na outbox | Singer, Debezium, Electric | Nango/Airbyte sem licença/arquitetura aprovadas | Apache/MIT versus ELv2/licenças mistas; slots/WAL/infra |
| Observabilidade/flags/IA | OpenFeature, Promptfoo; OTel | Langfuse, Flagsmith | Unleash server | Langfuse tem exceções EE; Unleash AGPL |

## 4. Comparação detalhada por categoria

### 4.1 Busca semântica, híbrida e recomendação

| Repositório | Decisão | Atividade/maturidade | Licença e custo | Esforço e aderência | Observações |
|---|---|---|---|---|---|
| `pgvector/pgvector` | **Adotar agora** | Extensão ativa, tags frequentes no período fornecido; suporta PostgreSQL 13+ conforme README | PostgreSQL License; sem serviço pago obrigatório | Baixo–médio; aderência muito alta a PostgreSQL/RLS e boa a eventos por outbox | HNSW/IVFFlat, tipos vetoriais e combinação com full-text. Filtros seletivos podem reduzir recall ANN; medir por tenant e considerar iterative scans/particionamento [1][2]. |
| `pgvector/pgvector-node` | **Adotar agora** | Pacote Node/TS 0.3.x, Node >=22; confirmar com o runtime do monorepo | MIT; sem serviço obrigatório | Baixo para integração, médio para ranking/RLS | Serialização, drivers/ORMs e exemplos de hybrid/recommendation; exemplo Disco não é sistema de personalização pronto [3]. |
| `meilisearch/meilisearch` | **Estudo/POC** | Motor e SDK ativos no snapshot | CE MIT; EE comercial/BSL; cloud opcional e pago | Médio; excelente API/SDK, mas índice externo e sincronização eventual | Vale medir typo tolerance, facets, geosearch e `semanticRatio` contra o Postgres. Manter catálogo/autorização no Postgres, tenant token no backend e reindexação idempotente [4]. |
| `qdrant/qdrant` e `qdrant/qdrant-js` | **Estudo** | Serviço/SDK ativos; usar Query API atual | Apache-2.0; cloud opcional/pago, self-host possível | Médio–alto; bom TS, baixa integração com RLS | Dense+sparse, RRF/DBSF, payload filters e geo. Todo resultado deve voltar ao Postgres sob RLS; filtro `tenant_id` no Qdrant não é enforcement de autorização [5]. |
| `AleksNeStu/ai-real-estate-assistant` | **Referência** | App de demonstração, stack Python/FastAPI/Chroma; dados poloneses | MIT declarada; custos de LLM/embedding dependem da configuração | Alto para portar; baixo para extrair UX/taxonomia | Útil para decomposição de filtros, retriever e MMR. A alegação de melhoria não é benchmark do Imob_facil; não usar como base operacional [6]. |

**Desenho recomendado:** uma projeção pesquisável por imóvel/produto, com texto útil e embedding versionado. Primeiro filtrar atributos obrigatórios e tenant no SQL; buscar lexical/vetorial; fundir candidatos; aplicar reranker somente se o benchmark justificar; resolver IDs novamente no agregado autoritativo. Registrar modelo, versão, dimensão, data e proveniência do embedding. Embeddings ligados a pessoa/histórico devem ser tratados como dados pessoais, com minimização e eliminação.

### 4.2 Comparáveis, preço, AVM e previsão de mercado

| Repositório | Decisão | Licença/atividade | Aderência e esforço | Limite que impede adoção direta |
|---|---|---|---|---|
| `RealEstateWebTools/property_web_scraper` | **Estudo/adaptar parser** | MIT; ativo no histórico fornecido, sem release formal | Médio; TypeScript/HTML/JSON-LD, mas app Astro/Cloudflare/Firebase | Captura preço pedido, não venda fechada; scraping depende de termos, consentimento/base legal, HTML e mudanças de portal. Usar só para ofertas autorizadas, com URL, timestamp, hash e origem [7]. |
| `ktokarska/housing_tool_fair_price` | **Estudo técnico** | MIT; projeto Python recente, demo em quarentena segundo README | Médio–alto para worker/port; nenhum serviço obrigatório no núcleo | Blueprint de retrieval + gates + intervalos + abstinência + calibração, mas dados britânicos e nenhuma prova para MT. Não copiar thresholds/métricas [8]. |
| `larsiusprime/openavmkit` | **Recusar como dependência; sandbox se licenciado** | AGPL-3.0; alternativa comercial do mantenedor; Python/GIS | Alto; referência funcional, não TS/Postgres | AVM/CAMA e equidade são úteis para requisitos, mas licença copyleft e dados/jurisdições dos EUA impedem incorporação sem licença/parecer. Não equivale a forecast [9]. |
| `ccao-data/model-res-avm` | **Recusar código; referência** | AGPL-3.0; pipeline R/Tidymodels/DVC/AWS | Alto; portabilidade baixa | Bom modelo de processo institucional, validação e métricas, mas acoplado ao Cook County e a dados fiscais dos EUA; sem release formal no material fornecido [10]. |

**Decisão de produto:** separar (a) comparáveis/valuation de um imóvel, (b) preço ofertado e (c) índice/forecast de mercado. Para previsão, criar série mensal por cidade/tipo com vendas verificadas, oferta/estoque e indicadores locais; comparar baseline sazonal ingênuo com modelos temporais em backtest rolling-origin, com intervalos, cobertura, bias e drift. Nenhum candidato comprova forecast de Mato Grosso.

### 4.3 Geocodificação, bairros, mapas, raio e busca espacial

| Repositório | Decisão | Licença/serviço | Esforço e aderência | Uso recomendado e risco |
|---|---|---|---|---|
| `postgis/postgis` | **POC condicionada à revisão jurídica** | GPL-2.0; extensão instalada no servidor, não pacote npm | Baixo tecnicamente, alto para decisão de licença/provedor | `ST_DWithin` em geography dá raio em metros e GiST; point-in-polygon e filtros ficam no Postgres. Confirmar CRS/SRID, RLS e distribuição da imagem/host [11]. |
| `ipea/geobr` | **Adotar como ingestão** | MIT para pacotes; direitos/atribuição dos datasets precisam ser verificados | Médio; job Python/R, carga no PostGIS | Bairros derivados de setores censitários 2010/2022 não têm cobertura uniforme nem equivalem necessariamente a limites legais. Começar por MT e registrar ano, órgão, CRS e cobertura [12]. |
| `maplibre/maplibre-gl-js` | **Adotar agora na UI** | BSD-3-Clause; tiles/estilos têm termos próprios | Baixo; excelente TS/React | Renderiza GeoJSON/vector tiles, marcadores e interação. Não fornece tiles, geocoder ou SLA; manter dados autenticados fora de providers públicos [13]. |
| `Turfjs/turf` | **Adotar agora, só para prévia** | MIT; pacotes modulares | Baixo; muito bom em Node/TS | `buffer`, bbox e point-in-polygon para desenho/feedback. Recalcular decisão autoritativa no PostGIS; buffer é aproximação, não filtro geodésico final [14]. |
| `komoot/photon` | **Estudo self-host** | Apache-2.0; dados OSM sob ODbL; demo sem SLA | Médio–alto; Java/OpenSearch/Nominatim | Medir cobertura, precisão e frescor em MT. Não usar photon.komoot.io ou Nominatim público para autocomplete/carga sistemática; operação global exige storage/RAM [15][16]. |

A UI pode desenhar círculo, polígono e bairro, mas a API deve aceitar apenas uma representação validada e executar a consulta com tenant/RLS. Registrar coordenada original/normalizada, fonte, geocodificador, versão/ano, timestamp e confiança.

### 4.4 Barramentos de eventos, workflows duráveis e sincronização

| Repositório | Decisão | Licença/atividade | Esforço e aderência | Quando usar |
|---|---|---|---|---|
| `timgit/pg-boss` | **Adotar agora** | MIT; release 12.x no snapshot, Node >=22/PostgreSQL >=13 | Baixo–médio; Node/TS/Postgres muito aderente | Jobs transacionais, retry/backoff, DLQ, prioridade, cron, fan-out e backpressure. Não é exactly-once externo nem substitui contrato de evento [17]. |
| `temporalio/sdk-typescript` + servidor | **Estudo para jornadas longas** | MIT; SDK/servidor separados, self-host ou cloud | Alto operacional; bom TS, mas banco/namespace próprio | Aprovação, onboarding, acompanhamento de obra e processos de horas/dias. Activities devem ser idempotentes; histórico não deve carregar PII desnecessária [18]. |
| `debezium/debezium` | **Estudo condicionado à escala** | Apache-2.0; Java/Kafka Connect; outbox router | Alto; baixa aderência ao runtime, boa capacidade de CDC | Só quando replay/múltiplos consumidores/throughput compensarem Kafka/Connect/slots. Capturar outbox, não tabelas sensíveis indiscriminadas [19]. |
| `inngest/inngest` | **Recusar servidor por ora** | SSPL-1.0 com concessão futura descrita; SDK separado | Médio funcionalmente, risco alto de licença/dual-write | Referência de steps/flows; não incorporar servidor sob política permissiva sem parecer. Evento após commit pode ser perdido sem outbox [20]. |

A primeira implementação deve definir o envelope, tabela outbox, relay/retry, retenção, dedupe por `eventId`, contexto de tenant e replay. `pg-boss` processa efeitos colaterais; Temporal não deve ser colocado em todo job simples.

### 4.5 WhatsApp oficial, Meta Leads, CRM e atendimento

| Repositório/serviço | Decisão | Licença/serviço | Esforço e aderência | Condições |
|---|---|---|---|---|
| `froggy1014/meta-cloud-api` | **Adotar em adaptador/POC** | MIT; Cloud API Meta continua sujeita a políticas, limites e cobrança | Baixo–médio; Node/TS/Fastify excelente | Preservar raw body, verificar `X-Hub-Signature-256`, deduplicar webhook, guardar outbox e buscar lead em worker [21][22][23]. |
| APIs oficiais Meta Lead Ads/WhatsApp | **Obrigatórias para produção** | Conta Meta/WABA/Page, permissões, App Review, Business Verification, templates/opt-in | Médio; contrato externo e governança | Webhook HTTPS, Page token, janela de 24h, categorias/preços e política de exclusão. Implementar Graph API própria se o SDK não simplificar [22][23]. |
| `chatwoot/chatwoot` | **Estudo como serviço adjacente** | MIT fora de `enterprise/`; Enterprise proprietário; self-host exige Rails/Postgres/Redis | Médio–alto; baixa aderência ao core | Inbox omnichannel separado; sincronizar só campos necessários e mapear tenant/correlação. Não pressupor Lead Ads pronto [24]. |
| `facebook/facebook-nodejs-business-sdk` | **Condicional** | Platform License customizada, não MIT/Apache | Médio; Node, mas Flow/SDK amplo | Para poucas chamadas, `fetch` + schema pode reduzir lock-in. Revisar licença, permissões e versionamento [25]. |
| `n8n-io/n8n` | **Recusar embutir; sandbox interno** | Sustainable Use; `.ee` proprietário; Cloud pago | Alto se virar plataforma cliente | Pode validar fluxos internos, mas não fornecer automação como parte do SaaS sem contrato comercial [26]. |
| `fbsamples/lead-ads-webhook-sample` | **Referência somente** | MIT, arquivado, .NET Core 3.1 | Alto para portar/hardening | Não copiar token fixo, logging integral ou suposições `entry[0]/changes[0]`; não valida assinatura nem multi-tenancy [27]. |

Fluxo obrigatório: webhook Meta → validar assinatura em bytes brutos → persistir evento recebido idempotente → worker consulta lead/status → schema interno com origem/Page/form/ad/timestamps → CRM Postgres sob RLS → notificação permitida. Logs e traces devem redigir telefone, nome, mensagem e conteúdo do lead.

### 4.6 Pagamentos, Pix, boletos e conciliação

| Repositório | Decisão | Licença/atividade | Esforço e aderência | Dependências não resolvidas |
|---|---|---|---|---|
| `efipay/sdk-node-apis-efi` | **Primeiro POC** | MIT; serviço Efí exige conta/credenciais, certificado e tarifas | Médio; Node/TS/Fastify muito aderente | Pix Cob/CobV, boleto, extratos e schemas; testar mTLS, webhooks, baixa, estorno, settlement e reconciliação [28][29]. |
| `mercadopago/sdk-nodejs` | **Segundo canal/estudo** | MIT; conta vendedor, credenciais e tarifas | Médio; boa aderência TS | Preferir Orders para novas integrações; autenticar HMAC, consultar server-side e conciliar líquido/agenda de liberação [30][31]. |
| `brazilian-utils/javascript` | **Adotar seletivamente** | MIT; biblioteca local sem serviço | Baixo | Validação/formatação de CPF/CNPJ/Pix/boleto; não prova chave ativa, titularidade, liquidação ou pagamento [32]. |
| `banco-br/nodejs-cnab` | **Recusar produção; referência** | MIT, mas arquivado e antigo | Alto para atualizar/homologar | Cobertura demonstrada principalmente Bradesco; CNAB depende de banco/carteira/convênio e arquivos reais [33]. |

Contrato interno deve separar `receivable/charge`, tentativa/transação, settlement e item de conciliação. Guardar ID externo, payload bruto cifrado ou referência controlada, hash, origem e timestamps; emitir `charge.created`, `payment.confirmed`, `settlement.received`, `conciliation.matched` e reversões idempotentes. Nenhum SDK remove credenciamento, tarifas, antifraude, KYC ou reconciliação contábil.

### 4.7 NF-e, NFC-e, NFS-e, CT-e e fiscal

| Repositório/serviço | Decisão | Licença/atividade | Esforço e aderência | Homologação necessária |
|---|---|---|---|---|
| `brasil-fiscal/nfe` | **Primeira POC fiscal** | MIT; projeto recente, versão no manifest sem release GitHub formal no material | Médio; TS/Node e interfaces plugáveis | Certificado A1/CSC, schemas, autorização/cancelamento/inutilização/contingência e perfis MT reais [34][35]. |
| `brasil-fiscal/nfse` | **Estudo/POC restrita** | MIT; README marca Beta | Médio; Node/TS | ADN/SEFIN produção restrita, município/regime/serviço, assinatura, cancelamento e comportamento do DANFSe [36]. |
| `dmnelson/nfse-js` | **Estudo comparativo** | MIT; pré-1.0, sem prova sanitizada de produção restrita | Médio–alto; boa separação core/transporte/assinatura | Comparar com Swagger oficial e perfil ICP-Brasil; não confundir XSD válido com autorização [37]. |
| `brasil-fiscal/cte` | **Backlog/piloto limitado** | MIT; 0.x e escopo rodoviário normal | Médio; TS/Node, porém dependência xmllint/libxml2 | Confirmar modalidade, eventos, contingência, MT e situações da Construtora; não prometer cobertura geral. |
| `nfe/client-nodejs` | **Alternativa make-vs-buy** | SDK MIT; API NFE.io comercial e contratual | Baixo–médio; excelente TS, mas vendor lock-in | Cotar preço/SLA, cobertura MT/municípios, DPA, retenção, exportação XML e saída [38]. |
| `nfewizard-org/nfewizard-io` | **Recusar** | GPL-3.0; divergência entre release e manifest; README limita NFSe | Alto para compliance/adaptação | Usar somente checklist/fluxos como referência, não dependência [39]. |

A fronteira fiscal deve ter `FiscalDocumentPort` por tipo/operação, worker assíncrono, outbox idempotente, resultado incerto após timeout e reconciliação por protocolo. XML autorizado, protocolo, hash, schema/versão, ambiente, certificado usado e `correlationId` são registros primários; PDF/DANFE é derivado. Certificados e XML não podem aparecer em logs. A documentação oficial SEFAZ/Portal NFS-e é a fonte de verdade e pode mudar [34].

### 4.8 PDV, estoque, laboratório e automação para Ótica

| Repositório | Decisão | Licença/atividade | Aderência | Uso seguro |
|---|---|---|---|---|
| `f-9t9it/optic_store` | **Referência de domínio; estudo de licença** | README/package declaram MIT, mas `license.txt` é incompleto e GitHub retorna NOASSERTION | Baixa implementação; Python/Frappe/ERPNext | Extrair estados de prescrição, encomenda, oficina/lab, transferência e fechamento diário; não copiar código até esclarecer licença [40]. |
| `ravindu2012/pos-prime` | **Referência de testes de PDV** | GPL-3.0; releases v1.x, acoplado a Frappe/ERPNext | Baixa para integração | Reimplementar casos: barcode, lote/série, split payment, devolução, turno, crédito e fechamento. Não incorporar código [41]. |
| `MuzakkirHossainMinhaz/opti-manage` | **Recusar como base** | Licença do repo ausente; ISC só no manifest do backend; sem testes efetivos | Média de linguagem, baixa de produção | Referência para telas/catálogo e RBAC; não usar seed/credenciais, MongoDB ou backend sem licença confirmada [42]. |

**Modelo nativo recomendado:** `Prescription` isolada → `OpticalOrder` → item/lente → `LabWorkOrder` → envio/recebimento → inspeção/qualidade → pronto → entrega. Publicar apenas estados operacionais mínimos para notificações; prescrição, acuidade, eixo, cilindro, prisma e observações clínicas ficam sob política de saúde. Levantar com laboratórios de Mato Grosso o formato/API/EDI efetivamente aceito antes de prometer automação: nenhum repositório fornecido comprova essa integração.

### 4.9 Construtora: cronograma, orçamento, BIM, compras e medições

| Repositório | Decisão | Licença/atividade | Esforço e aderência | Condição |
|---|---|---|---|---|
| `ThatOpen/engine_components` | **Spike/estudo com caminho de adoção** | MIT; ativo e com releases | Médio; bom TypeScript/frontend | Viewer, IFC/Fragments, classificação e medição visual. Converter/cachear IFC em worker; medição visual não é aceite contratual [43]. |
| `ThatOpen/engine_web-ifc` | **Spike condicionado** | MPL-2.0; ativo; divergência tag/package exige pin | Médio–alto | Parser Node/browser e WASM. Auditar obrigações MPL, impor limites de upload e testar IFC2x3/IFC4 [44]. |
| `gantt-task-react` | **Referência/fork, não dependência nova** | MIT, arquivado em 2026 no snapshot | Alto para assumir manutenção | Widget de visualização, sem CPM/calendário/baseline; motor de cronograma deve ser próprio [45]. |
| `cad2data-Revit-IFC-DWG-DGN` | **Scripts selecionados em estudo** | Scripts/workflows MIT; binários `.exe/.so/.deb` proprietários/EULA | Alto e condicional | Não usar binário em SaaS comercial sem licença escrita para processamento de arquivos de clientes [46]. |
| `OpenConstructionEstimate-DDC-CWICR` | **Referência de schema; não dataset de produção** | Código Apache-2.0, dados CC BY-NC; Brasil reportado PB/dez. 2022 | Médio para importar schema, alto para fonte válida | Obter SINAPI CAIXA/IBGE oficial, UF MT, competência e regime; não usar preços PB em proposta [47]. |
| `OpenConstructionERP` | **Recusar código; referência funcional** | AGPL-3.0; backend Python/FastAPI e serviços próprios | Alto; baixa aderência ao monorepo | Estudar BOQ, compras, tendering e earned value; reimplementar domínio e eventos próprios [48]. |

A unidade de decisão deve distinguir `quantityTakeoff` (extração), `budgetItem` (orçamento), `measurementProposal` (medição proposta), `measurementApproved` (medição aprovada) e `payment/settlement`. Toda medição precisa de arquivo/hash, IFC GUID ou evidência, unidade, fórmula, versão, autor, revisor, data e aprovação; não aceitar QTO automaticamente como medição contratual.

### 4.10 OCR, PDF, documentos, RAG e extração estruturada

| Repositório | Decisão | Licença/serviço | Esforço e aderência | Uso recomendado |
|---|---|---|---|---|
| `docling-project/docling` | **Primeiro POC** | MIT; modelos/dependências devem ser auditados; local/air-gapped possível | Médio; worker Python ou docling-serve | PDF/DOCX/XLSX/PPTX/imagens, layout/tabelas, JSON/Markdown e caixas. Persistir original/hash e validar campos com schema/revisão [49]. |
| `PaddlePaddle/PaddleOCR` | **Segundo POC/fallback** | Apache-2.0; pesos/licenças separados; CPU/GPU | Médio–alto | PP-StructureV3 para scans, tabelas e coordenadas; medir qualidade/latência em português e documentos MT [50]. |
| `Unstructured-IO/unstructured` | **Estudo multiformato** | Apache-2.0; instalação e telemetria precisam configurar | Médio | Comparar `fast`, `hi_res` e OCR; desativar telemetria e revisar extras nativos [51]. |
| `ocrmypdf/OCRmyPDF` | **Complementar** | MPL-2.0; Ghostscript pode trazer AGPL | Baixo–médio | Tornar PDF pesquisável/PDF-A antes de parser; nunca substituir extração estruturada [52]. |
| `infiniflow/ragflow` | **Recusar no core** | Apache-2.0, mas plataforma e serviços múltiplos | Alto; duplica stores, filas, autorização | Referência de chunks/citações em sandbox sintética. Não criar segundo grafo/RLS para documentos reais [53]. |

Contrato de documento: entrada `tenantId/documentId/fileHash/parserVersion`; saída com páginas, elementos, bounding boxes, confiança quando existir, campos validados, evidências e erro estruturado. Antimalware, limites de tamanho/páginas/memória, isolamento de worker e revisão humana são obrigatórios. Documentos de saúde ótica seguem fila, projeto e retenção isolados; não entram no corpus geral.

### 4.11 ETL, conectores, CDC e sincronização

| Repositório | Decisão | Licença/atividade | Esforço e aderência | Limite |
|---|---|---|---|---|
| `kibae/pg-logical-replication` | **Primeiro POC** | MIT; Node >=22, PostgreSQL lógico, checkpoint/ack | Médio; excelente TS/Postgres | Consumir apenas outbox append-only; persistir evento/efeito antes de confirmar LSN. Monitorar slots/WAL [54]. |
| `meltano/sdk` | **Estudo para taps/targets** | Apache-2.0; Python/Singer | Médio; baixa aderência runtime, boa para APIs | Worker isolado, state tenant-scoped, cursor/origem preservados; revisar cada conector comunitário [55]. |
| `debezium/debezium` | **Estudo para escala** | Apache-2.0; Java/Kafka Connect/slots | Alto | Capturar outbox e restringir colunas; WAL não segue RLS de query [56]. |
| `electric-sql/electric` | **Estudo read-only** | Apache-2.0; serviço Elixir/Shapes | Médio–alto | Só para recortes de leitura explicitamente autorizados; testar tenant em toda Shape e bloquear dashboard sem auth [57]. |
| `NangoHQ/nango` | **Recusar por padrão** | ELv2, não permissiva; cloud/BYOC e planos variam | Médio tecnicamente, alto juridicamente | Credenciais/OAuth e sync são atraentes, mas ELv2 e serviço hosted impedem incorporação sem aprovação [58]. |
| `airbytehq/airbyte` | **Recusar no escopo atual** | Licença mista por componente; pode incluir ELv2/termos comerciais | Alto; plataforma desproporcional | Só considerar se vários pipelines independentes justificarem containers, catálogo e operação; revisar licença de cada conector [59]. |

O CDC não deve transformar cada `UPDATE` em evento de negócio sem semântica. Preferir outbox com payload mínimo, `aggregateId`, versão e proveniência. Excluir dados derivados por comando de eliminação LGPD e testar o ciclo de replay/backfill.

### 4.12 Observabilidade, avaliação de agentes, flags e segurança IA

| Repositório | Decisão | Licença/atividade | Esforço e aderência | Guardrail |
|---|---|---|---|---|
| `open-feature/js-sdk` | **Adotar agora** | Apache-2.0; SDK sem console | Baixo; excelente TS/Fastify | Abstrair flags, usar contexto por request/AsyncLocalStorage e defaults seguros. Nunca usar flag como autorização [62]. |
| `Flagsmith/flagsmith` + SDK | **Estudo/piloto** | Servidor BSD-3-Clause; SDK tem metadados divergentes; recursos Enterprise podem ser pagos | Médio; Node/TS e self-host | Pseudonimizar targeting, testar fallback/local evaluation, auditoria e ambientes [63]. |
| `langfuse/langfuse` | **Piloto controlado** | MIT no core, exceções `ee`; self-host exige Postgres, Redis/Valkey, ClickHouse e S3 | Médio–alto; SDK TS/OTel bom | Redact prompts/PII, limitar retenção e isolar projetos. Cloud é opcional, mas operação própria não é trivial [60]. |
| `promptfoo/promptfoo` | **Adotar em CI** | MIT; modelos/provedores podem custar; fixar CLI/tag publicada | Baixo–médio; Node/TS | Fixtures sintéticas, gates de regressão, red-team de prompt injection/BOLA/cross-tenant; nunca testar destruição em produção [61]. |
| `Unleash/unleash` | **Recusar servidor** | AGPL-3.0-or-later; hosted/Enterprise pagos conforme recurso | Médio tecnicamente, alto em licença | Usar apenas como referência de governança; preferir OpenFeature + Flagsmith ou provider próprio [64]. |

Instrumentar os workers e APIs com OpenTelemetry, carregando apenas IDs de correlação e tenant pseudonimizado. Promptfoo deve possuir dois tenants fictícios e testes negativos de autorização; não usar receitas, leads reais ou documentos pessoais nos datasets.

## 5. Sequência recomendada 0–30 / 31–60 / 61–90 dias

### Dias 0–30 — fundação e POCs de baixo acoplamento

1. **Contrato e limites:** definir `eventId/eventType/version/tenantId/aggregateId/correlationId/causationId/provenance`; tabela outbox, idempotência, retenção e replay. Criar política de separação Ótica/Saúde com tabelas, papéis, chaves e eventos próprios.
2. **Eventos e jobs:** pilotar `pg-boss` numa fila não destrutiva; testar crash entre commit e publish, duplicatas, retry, DLQ, tenant context e limpeza.
3. **Busca:** habilitar pgvector em ambiente de teste, criar projeção de busca e benchmark lexical versus vetorial com filtros obrigatórios; usar pgvector-node sem espalhar SQL/vendor types.
4. **Flags e segurança:** adicionar OpenFeature com provider in-memory e defaults; definir ownership/expiração de flags. Criar Promptfoo com dados sintéticos e casos BOLA/cross-tenant.
5. **Geografia/UI:** spike MapLibre/Turf com dados falsos; executar job geobr apenas para município-piloto de Mato Grosso, registrando CRS/ano/cobertura. Abrir análise jurídica do PostGIS GPL antes de habilitar em produção.
6. **Documentos:** montar amostra anonimizada estratificada (imobiliária, construtora e documentos não clínicos de ótica) e medir Docling contra PaddleOCR em texto/tabela/página/latência.
7. **Financeiro/fiscal:** obter credenciais sandbox/homologação do tenant de teste e iniciar Efí; fixar `@brasil-fiscal/nfe` e configurar certificado A1 de homologação segregado. Não usar produção.
8. **Meta:** criar app/Page/WABA de teste, webhook HTTPS, validação de assinatura, evento recebido idempotente e adaptador `WhatsAppPort`; não inserir lead real.
9. **BIM:** spike de upload limitado com web-ifc/ThatOpen, hash do IFC, extração de GUID/propriedades e armazenamento do snapshot; testar worker fora do Fastify.

**Saída esperada:** decisões de licença abertas, métricas de baseline, schemas versionados, sem dados reais sensíveis e sem afirmar produção.

### Dias 31–60 — integração vertical e comparação

1. **Busca híbrida:** medir NDCG/recall/latência/custo em queries brasileiras separadas por Imobiliária/Ótica/Construtora. Incluir consultas com filtro tenant, cidade, preço, status e atributos obrigatórios. Testar fuga cross-tenant negativa.
2. **Outbox/CDC:** comparar relay `pg-boss` com `pg-logical-replication` na outbox; observar LSN/lag, replay, backfill e retenção. Só abrir Debezium se throughput/múltiplos consumidores for requisito real.
3. **Comparáveis:** adaptar somente parser autorizado do PropertyWebScraper; separar oferta de transação. Construir schema de comparáveis e notebook/worker de Fair Price com dados sintéticos ou licenciados, gates e abstenção.
4. **Fiscal/pagamento:** executar cenários de criação, consulta, cancelamento, webhook, timeout e reconciliação na Efí e NF-e MT; iniciar NFS-e em produção restrita somente após confirmar documentação vigente. Comparar MP apenas se houver requisito de segundo provedor.
5. **Meta/CRM:** completar fetch assíncrono de lead, dedupe/replay, Page/form/ad provenance, opt-in, janela de atendimento e exclusão. Chatwoot apenas em sandbox isolado se o atendimento humano for prioridade.
6. **Documentos:** medir qualidade de campos e tabelas; persistir evidência de página/caixa e exigir revisão humana para matrícula, valores, datas, receitas ou dados fiscais. Não enviar documentos reais a serviços externos sem LGPD/DPA.
7. **Geografia:** decidir PostGIS juridicamente; se aprovado, criar índice GiST, `ST_DWithin` geography e point-in-polygon sob RLS. Se não, documentar alternativa licenciada/operacional.
8. **Ótica:** modelar fluxo de ordem/laboratório e testes de autorização. Confirmar com laboratórios reais os formatos/API/EDI e manter receitas fora das integrações gerais.
9. **Construtora:** extrair quantitativos de IFC, mas gerar apenas `takeoffSnapshot` não aprovado; modelar baseline/replanejamento e importador versionado de SINAPI oficial para MT.

**Saída esperada:** benchmark comparativo, relatório de falhas, POC demonstrável e lista de contratos/credenciais ainda faltantes.

### Dias 61–90 — hardening e decisão de produção

1. Fixar versões, SBOM, notices e licenças de dependências; remover candidatos copyleft/source-available não aprovados.
2. Executar testes de carga, caos e segurança: RLS, replay, DLQ, WAL/slot, serviços fora do ar, timeout pós-POST, falhas de certificado, payload malformado, arquivos IFC/PDF maliciosos e prompt injection.
3. Produzir runbooks de backup, reindexação, reprocessamento, exclusão LGPD, rotação de credenciais, migração de schema e rollback.
4. Fazer revisão jurídica de GPL/MPL/AGPL/SSPL/ELv2, ODbL/CC BY-NC, termos Meta, dados de portais, provedores de LLM, tiles e serviços fiscais/financeiros.
5. Promover somente fluxos homologados: pagamento confirmado por webhook/reconciliação, documento fiscal por protocolo, lead com permissão e assinatura válidas, geocódigo com qualidade conhecida.
6. Ativar Langfuse somente com redaction/retenção e projeto separado; executar Promptfoo em PR e suíte agendada com custo limitado.
7. Decidir, com dados do benchmark, se há justificativa para Meilisearch/Qdrant, Temporal, Debezium, Flagsmith, Photon ou um segundo provedor de pagamentos. Sem evidência de ganho, manter o caminho PostgreSQL-first.

**Saída esperada:** checklist de go/no-go, matriz de owners/SLA, evidência de homologação e autorização formal para cada serviço externo.

## 6. Integrações que ainda exigem contrato, credencial ou homologação

| Frente | O que ainda é necessário | Risco/owner |
|---|---|---|
| PostgreSQL/PostGIS | Provedor que ofereça extensões, versão/CRS, licença GPL e permissões de instalação | Infra + jurídico; revisar imagem/host e RLS |
| Embeddings/LLM | Modelo escolhido, pesos/licença, endpoint local ou contrato de provedor, região, retenção e custo por chamada | IA/DPO/infra; embeddings não podem vazar tenant |
| Meilisearch/Qdrant | Host/storage/backup/HA, chave backend, filtros tenant, contrato cloud se usado e plano de reindexação | Plataforma; autorização continua no Postgres |
| Tiles/mapas | Provedor ou self-host, atribuição OSM/ODbL, limites, cache e termos de estilo/glyphs | Frontend/infra/jurídico |
| Photon/Nominatim | Massa OSM, OpenSearch/Nominatim, snapshots, RAM/storage, cobertura MT e política de cache | Geo/infra; demo público não é produção |
| Efí | Conta, credenciais OAuth, certificado `.p12`/mTLS, webhook, tarifas, sandbox/produção e política de conciliação | Financeiro/segurança/compliance |
| Mercado Pago | Conta vendedor, access token, chave Pix, assinatura HMAC, Orders, tarifas e relatórios de liquidação | Financeiro/compliance |
| Meta WhatsApp/Leads | Business Manager, WABA/Page, App Review, Business Verification, tokens, webhook HTTPS, opt-in/templates, limites e cobrança | CRM/compliance/DPO |
| Chatwoot | Infra Rails/Postgres/Redis/object storage, canais, chaves, plano Enterprise se necessário, exportação/exclusão | Atendimento/DPO |
| NF-e/NFC-e | CNPJ/IE/credenciamento MT, certificado A1, CSC/token, ambiente restrito, schemas e regras do estabelecimento | Fiscal/contador/segurança |
| NFS-e | Município/regime/serviço, inscrição, certificado, ambiente ADN/SEFIN, Swagger vigente e validação do DANFSe | Fiscal/município |
| CT-e | Transportador, modalidade, certificado, credenciamento e eventos suportados | Fiscal/transportes |
| NFE.io | Contrato, API key, plano/tarifas, SLA, DPA, subprocessadores, exportação e encerramento | Compras/jurídico/DPO |
| Laboratórios óticos | Contrato/API/EDI, formato, códigos de lente, SLA, rastreio e aceite | Ótica; dados clínicos isolados |
| SINAPI/IBGE | Fonte oficial, competência/UF/regime, licença/atribuição, importador e responsável técnico | Construtora/jurídico |
| IFC/CAD | Direitos do arquivo do cliente, limites de processamento, licença MPL/EULA/ODA e formato de entrega | BIM/jurídico/infra |
| Docling/Paddle/Unstructured | Imagens/pesos, versão, CPU/GPU, telemetria, DPA e retenção | Documentos/DPO/infra |
| Langfuse/Promptfoo | Projeto, retenção, redaction, chaves/modelos, orçamento e uso de dados sintéticos | IA/SecOps/DPO |
| Flagsmith/OpenFeature | Provider, ambientes, API tokens, fallback, audit log e expiração de flags | Plataforma; flags não autorizam acesso |
| Temporal/Debezium/Electric | Cluster, backup, namespaces/slots/WAL, rede, credenciais e owners de operação | SRE; não é só dependência npm |

## 7. Lista consolidada de decisões

### Adotar agora ou iniciar imediatamente

- **pgvector + pgvector-node**, com SQL híbrido, projeção de busca, RLS e benchmark.
- **pg-boss** para jobs/outbox e consumidores idempotentes.
- **MapLibre GL JS + pacotes Turf pequenos** para mapas e prévias na UI.
- **geobr** como job de ingestão de limites/dados brasileiros, inicialmente com cobertura verificada em MT.
- **Adaptador Meta oficial/`meta-cloud-api`** em POC, após raw body, assinatura, tokens e webhook seguro.
- **Efí SDK** em sandbox/homologação de Pix/boleto/extrato, com contrato interno de cobrança/conciliação.
- **Brazilian Utils** seletivamente para validações locais.
- **`@brasil-fiscal/nfe`** em homologação MT, com certificado e credenciamento reais do ambiente de teste.
- **OpenFeature server SDK** para abstração de flags e **Promptfoo** para CI com dados sintéticos.
- **Docling** como primeiro parser em worker isolado.
- **`pg-logical-replication`** apenas sobre uma outbox append-only, depois de provar o caso.
- **Domínio ótico próprio**, usando `optic_store` somente como referência funcional e mantendo saúde segregada.

### Estudar, medir ou usar apenas em sandbox

- Meilisearch e Qdrant como alternativas de busca externa.
- PropertyWebScraper para anúncios autorizados; Fair Price para desenho de gates/calibração.
- PostGIS, condicionado a licença/ambiente; Photon self-host contra massa real.
- Temporal, Debezium, Electric, Singer SDK e NFE.io.
- Mercado Pago como segundo provider.
- NFS-e/nfse-js, CT-e e `@brasil-fiscal/nfse` sob produção restrita/homologação.
- Chatwoot como inbox adjacente; Flagsmith como console de flags.
- PaddleOCR, Unstructured e OCRmyPDF como comparação/fallback.
- ThatOpen/web-ifc, CAD2DATA scripts MIT e ingestão SINAPI oficial.
- Langfuse/OTel self-host após desenho de redaction e retenção.
- OpenAVMKit/CCAO, POS Prime, `ai-real-estate-assistant`, gantt-task-react e OpenConstructionERP como referências de requisitos, nunca como prova de aderência.

### Recusar nas condições atuais

- **Inngest server** sem parecer/licença aprovada: SSPL.
- **NFeWizard**: GPL-3.0 e evidência de release/documentação inconsistente.
- **Unleash server**: AGPL-3.0.
- **Nango**: ELv2/source-available sem aprovação para serviço multi-tenant.
- **Airbyte** no core do monorepo: plataforma e licenças mistas desproporcionais ao escopo atual.
- **OpenAVMKit/CCAO** como dependência do SaaS: AGPL e acoplamento a dados/jurisdições, salvo licença comercial/decisão jurídica.
- **POS Prime** como código: GPL-3.0; **Opti Manage**: licença do repositório não confirmada e testes insuficientes.
- **Binários comerciais CAD2DATA** sem licença escrita para SaaS/processamento de arquivos de clientes.
- **Dataset DDC/SINAPI compilado** em produto comercial sem licença CC BY-NC/autorizações; usar fonte oficial atual.
- **RAGFlow** no core: duplicação de dados, serviços e autorização.
- **Demo Photon/Nominatim, sample Meta Lead Ads, CNAB arquivado e exemplos com segredos** em produção.

## 8. Conclusão

A autonomia do Imob_facil vem menos de escolher o maior número de repositórios e mais de preservar o contrato de domínio: Postgres/RLS como autoridade, outbox e eventos versionados, workers idempotentes, proveniência, isolamento de saúde e adaptadores substituíveis. Os componentes com melhor relação benefício/risco são os que complementam a stack sem deslocar dados e autorização para um segundo sistema.

Nenhum repositório analisado entrega, sozinho, CRM multi-tenant, conciliação financeira, conformidade fiscal, previsão de mercado, laboratório ótico, medição contratual, LGPD ou segurança de agente. Cada item acima deve ser promovido apenas quando a evidência do próprio benchmark, contrato, credencial e homologação correspondente estiver disponível.

## Referências numeradas

1. [pgvector — README](https://github.com/pgvector/pgvector#readme)
2. [pgvector — filtering e hybrid search](https://github.com/pgvector/pgvector#filtering)
3. [pgvector-node](https://github.com/pgvector/pgvector-node)
4. [Meilisearch — hybrid search](https://www.meilisearch.com/docs/capabilities/hybrid_search/overview)
5. [Qdrant — hybrid queries](https://qdrant.tech/documentation/search/hybrid-queries/)
6. [AI real-estate assistant](https://github.com/AleksNeStu/ai-real-estate-assistant)
7. [Property Web Scraper — portal registry](https://github.com/RealEstateWebTools/property_web_scraper/blob/master/astro-app/src/lib/services/portal-registry.ts)
8. [Fair Price — evaluation design](https://github.com/ktokarska/housing_tool_fair_price/blob/main/evals_housing_tool/evaluation_design.md)
9. [OpenAVMKit — getting started](https://www.openavmkit.com/docs/getting_started/)
10. [CCAO model-res-avm](https://github.com/ccao-data/model-res-avm)
11. [PostGIS — ST_DWithin](https://postgis.net/docs/ST_DWithin.html)
12. [geobr — read_neighborhood](https://ipea.github.io/geobr/reference/read_neighborhood.html)
13. [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js)
14. [Turf — buffer](https://turfjs.org/docs/api/buffer)
15. [Photon — API v1](https://github.com/komoot/photon/blob/master/docs/api-v1.md)
16. [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
17. [pg-boss](https://github.com/timgit/pg-boss)
18. [Temporal TypeScript SDK](https://docs.temporal.io/develop/typescript)
19. [Debezium — Outbox Event Router](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html)
20. [Inngest — licença](https://github.com/inngest/inngest/blob/main/LICENSE.md)
21. [meta-cloud-api](https://github.com/froggy1014/meta-cloud-api)
22. [Meta — WhatsApp Business Messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/)
23. [Meta — Lead Ads webhooks](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/quickstart/webhooks-integration)
24. [Chatwoot — configuração de WhatsApp Cloud](https://www.chatwoot.com/hc/user-guide/articles/1756799850-how-to-setup-a-whats_app-channel-manual-flow)
25. [Facebook Business SDK — Lead](https://github.com/facebook/facebook-nodejs-business-sdk/blob/main/src/objects/lead.js)
26. [n8n — licença](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)
27. [Meta Lead Ads webhook sample](https://github.com/fbsamples/lead-ads-webhook-sample)
28. [Efí SDK Node](https://github.com/efipay/sdk-node-apis-efi)
29. [Efí — API Pix e credenciais](https://dev.efipay.com.br/docs/api-pix/credenciais)
30. [Mercado Pago SDK Node](https://github.com/mercadopago/sdk-nodejs)
31. [Mercado Pago — webhooks](https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks)
32. [Brazilian Utils](https://github.com/brazilian-utils/javascript)
33. [nodejs-cnab](https://github.com/banco-br/nodejs-cnab)
34. [Portal NF-e e SEFAZ/MT](https://www.nfe.fazenda.gov.br/portal/principal.aspx)
35. [brasil-fiscal/nfe](https://github.com/brasil-fiscal/nfe)
36. [brasil-fiscal/nfse](https://github.com/brasil-fiscal/nfse)
37. [nfse-js](https://github.com/dmnelson/nfse-js)
38. [NFE.io — client Node](https://github.com/nfe/client-nodejs)
39. [NFeWizard](https://github.com/nfewizard-org/nfewizard-io)
40. [optic_store](https://github.com/f-9t9it/optic_store)
41. [POS Prime](https://github.com/ravindu2012/pos-prime)
42. [Opti Manage — guia](https://raw.githubusercontent.com/MuzakkirHossainMinhaz/opti-manage/main/GUIDE.md)
43. [ThatOpen engine_components](https://github.com/ThatOpen/engine_components)
44. [ThatOpen engine_web-ifc](https://github.com/ThatOpen/engine_web-ifc)
45. [gantt-task-react](https://github.com/MaTeMaTuK/gantt-task-react)
46. [CAD2DATA — licença proprietária](https://github.com/datadrivenconstruction/cad2data-Revit-IFC-DWG-DGN/blob/main/LICENSE-PROPRIETARY)
47. [DDC OpenConstructionEstimate — licença de dados](https://github.com/datadrivenconstruction/OpenConstructionEstimate-DDC-CWICR/blob/main/LICENSE-DATA.txt)
48. [OpenConstructionERP](https://github.com/datadrivenconstruction/OpenConstructionERP)
49. [Docling](https://github.com/docling-project/docling)
50. [PaddleOCR — PP-StructureV3](https://www.paddleocr.ai/latest/en/version3.x/pipeline_usage/PP-StructureV3.html)
51. [Unstructured — partitioning](https://docs.unstructured.io/open-source/core-functionality/partitioning)
52. [OCRmyPDF — introduction](https://ocrmypdf.readthedocs.io/en/latest/introduction.html)
53. [RAGFlow](https://github.com/infiniflow/ragflow)
54. [pg-logical-replication](https://github.com/kibae/pg-logical-replication)
55. [Meltano/Singer SDK](https://sdk.meltano.com/en/latest/)
56. [Debezium — PostgreSQL connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html)
57. [Electric — Shapes](https://electric-sql.com/docs/guides/shapes)
58. [Nango](https://github.com/NangoHQ/nango)
59. [Airbyte — licença por componente](https://docs.airbyte.com/platform/developer-guides/licenses/license-faq)
60. [Langfuse — observabilidade SDK](https://langfuse.com/docs/observability/sdk/overview)
61. [Promptfoo — red team](https://www.promptfoo.dev/docs/red-team/)
62. [OpenFeature JS SDK](https://github.com/open-feature/js-sdk)
63. [Flagsmith — server-side clients](https://docs.flagsmith.com/clients/server-side)
64. [Unleash — licença](https://github.com/Unleash/unleash/blob/main/LICENSE)
