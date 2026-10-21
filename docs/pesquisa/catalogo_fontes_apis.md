# Catálogo de fontes de dados e APIs: imobiliária, óticas e construtora (MT)

Pesquisa feita em 21/10/2026. Objetivo: mapear as fontes públicas e comerciais que podem enriquecer uma plataforma de cliente 360 e gestão para um grupo de Mato Grosso que atua em imobiliária, óticas e construtora. Para cada fonte, registro o que fornece, o método de acesso, custo e autenticação, a frequência de atualização e as ressalvas de LGPD.

Legenda: **[testado]** = endpoint chamado nesta sessão com resposta válida. **[doc]** = confirmado em documentação oficial ou de terceiros, citada no item. **[não confirmado]** = não verifiquei.

---

## Takeaway

1. **Macro e custos de obra são gratuitos e acessíveis por API.** O BCB SGS entrega Selic, IPCA, IGP-M e também o **INCC (série 192) e o INCC-M (série 7456)** em JSON, sem chave **[testado]**. Isso resolve o acesso ao INCC sem assinar o FGV Dados para uso corrente. O IBGE SIDRA entrega IPCA regional e o **custo médio do m² SINAPI de MT (tabela 2296; R$ 2.137,17 em set/2026)** **[testado]**. O CUB-MT (Sinduscon-MT) e as tabelas de insumos e composições do SINAPI (Caixa) estão disponíveis apenas como planilha ou PDF mensal, sem API.
2. **Cuiabá não tem IPCA próprio.** O SIDRA cobre 16 áreas, e as mais próximas são Campo Grande, Goiânia e Brasília **[testado]**. Para MT, use o IPCA nacional ou o de Goiânia ou Campo Grande como proxy. O FipeZAP cobre Cuiabá (R$ 6.801/m² em dez/2025), mas é distribuído em PDF.
3. **O CNPJ aberto da Receita é a base de enriquecimento B2B mais barata** (mensal e gratuita). Para validar CPF e CNPJ em tempo real, o Serpro cobra por consulta (Consulta CPF a partir de R$ 0,6591 na faixa inicial, tabela de 06/2024).
4. **Leads dos portais devem entrar por webhook oficial, e não por scraping.** O Grupo OLX (ZAP, Viva Real e OLX) publica no developers.grupozap.com o feed XML **VRSync** (o único formato aceito desde 30/10/2024; processamento a cada 12 h) e um webhook de leads com Basic Auth, 3 tentativas de entrega e 14 dias de retenção. O Imovelweb usa XML **OpenNavent**. Meta Lead Ads, Google Ads e RD Station têm webhooks e APIs documentados.
5. **No fiscal, a captura de notas de fornecedor é viável com certificado A1.** O NFeDistribuicaoDFe do Ambiente Nacional devolve lotes de até 50 documentos, guarda 90 dias e bloqueia por 1 h em caso de uso indevido (cStat 656). O XML completo só vem após a manifestação. Para serviços, há o ADN da NFS-e Nacional (REST + certificado). **Cuiabá passa a usar exclusivamente o Emissor Nacional em 01/11/2026**, o que facilita a captura de NFS-e de prestadores da construtora.
6. **Ótica é a lacuna.** Não existe API pública dos laboratórios no Brasil. O padrão técnico é o **VCA/DCS do The Vision Council (v3.14, julho de 2025)**, usado entre ótica, laboratório, tracer e LMS. As integrações com Essilor, Zeiss e Hoya são por portal B2B e contrato comercial.
7. **Atenção às licenças de integração.** dlt, NiFi, Camel, Debezium e Meltano SDK são permissivos (Apache-2.0 ou MIT) e Temporal é MIT. Já **os conectores do Airbyte estão em ELv2** nos `metadata.yaml`, e não em MIT, embora o CDK Python seja MIT. **Os taps oficiais do Singer (singer-io) são AGPL-3.0.** Esses dois pontos importam se a plataforma for vendida como SaaS.

---

## Achados com fonte

### 1. Econômico e mercado

| Fonte | O que fornece | Acesso | Custo/auth | Frequência | LGPD |
|---|---|---|---|---|---|
| **BCB SGS** | Séries temporais: Selic meta 432 (13,75), IPCA 433, IGP-M 189, IGP-DI 190, **INCC 192**, **INCC-M 7456**, INPC 188 | REST JSON/CSV `api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=…&dataFinal=…` **[testado]** | Gratuito, sem chave | Conforme a série (diária ou mensal) | Não há dados pessoais |
| **BCB Olinda** | OData: expectativas Focus, taxas de juros por instituição, crédito, etc. | REST OData `olinda.bcb.gov.br/olinda/servico/Expectativas/...` **[testado]** (IPCA 2026, mediana 5,219, em 16/10/2026) | Gratuito | Semanal (Focus) | Não há |
| **IBGE SIDRA** | IPCA por região (tabela 7060), **SINAPI custo m² por UF (tabela 2296)**, PNAD, Censo, PIB municipal | REST `apisidra.ibge.gov.br/values/t/{tabela}/...` **[testado]** e API v3 `servicodados.ibge.gov.br/api/v3/agregados` ([pacote ibger/CRAN](https://cran.r-project.org/web/packages/ibger/readme/README.html)) | Gratuito | Mensal ou conforme a pesquisa | Dados agregados |
| **FGV IBRE (FGV Dados)** | Séries oficiais de IGP, INCC (componente do IGP), IPC, sondagens | Portal web ([FGV Dados](https://portalibre.fgv.br/en/fgv-dados); [Produtos e Serviços](https://portalibre.fgv.br/produtos-e-servicos)) | Sem preço público nem API documentada **[não confirmado]**. **Alternativa: INCC e INCC-M pelo SGS**, que replica a série ([códigos SGS citados pela Senior](https://suporte.senior.com.br/hc/pt-br/articles/17394842342164-ERP-UAU-Moedas-e-%C3%8Dndices-Como-atualizar-o-%C3%ADndice-automaticamente-pelo-PROUAU)) | Mensal (INCC-M fecha no fim do mês) | Não há |
| **FipeZAP** | Preço médio do m² anunciado (venda e locação residencial e comercial) em 56 cidades, incluindo **Cuiabá: R$ 6.801/m², +6,41% em 2025** | PDF mensal ([dez/2025](https://downloads.fipe.org.br/indices/fipezap/fipezap-202512-residencial-venda-pub.pdf); [DataZAP mar/2026](https://www.datazap.com.br/wp-content/uploads/2026/03/fipezap-202603-residencial-venda.pdf)) e série histórica em planilha no site da Fipe | Gratuito, sem API | Mensal | Não há. A base são anúncios do Grupo OLX |
| **Abrainc-Fipe** | Lançamentos, vendas, distratos e VSO de 20 incorporadoras associadas, por segmento (MAP, MCMV) | PDF de release + séries em fipe.org.br/abrainc.org.br ([release mai/2026](https://cdn.abrainc.org.br/files/2026/7/Release_Indicadores_202605_%283%29.pdf)) | Gratuito | Mensal (trimestre móvel) | Não há. **Sem recorte por UF ou Cuiabá** |
| **CBIC Hub de Dados** | Custos, emprego, indicadores imobiliários, sondagem (lançado em 09/04/2026, [notícia](https://cbic.org.br/cbic-lanca-hub-de-dados-e-moderniza-plataforma-de-informacoes-do-setor/)) | Portal web | **Assinatura**. Os [termos de uso](https://cbic.org.br/hubdedados/termos-de-uso) **proíbem robôs e scrapers (10.1 f)** e a redistribuição. É permitido publicar análises derivadas com citação | Variável | Não há |
| **SINAPI (Caixa/IBGE)** | Preços de insumos e composições por UF, desonerado e não desonerado | Planilha Excel e PDF por UF e mês em caixa.gov.br › Poder Público › SINAPI ([Caixa](https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx); [OrçaFascio](https://www.orcafascio.com/papodeengenheiro/tabela-sinapi-2025)). O custo agregado do m² está no SIDRA 2296 | Gratuito, sem API para composições | Mensal (publicação entre os dias 5 e 15) | Não há |
| **CUB-MT (Sinduscon-MT)** | Custo Unitário Básico (NBR 12721) por padrão. **R8N set/2026: R$ 3.314,80/m²**, +6,71% em 12 meses ([MySide](https://myside.com.br/guia-imoveis/cub-mt)) | PDF ou site do Sinduscon-MT e cub.org.br | Gratuito, sem API | Mensal, até o 5º dia útil | Não há |

### 2. Dados de empresas e pessoas

| Fonte | O que fornece | Acesso | Custo/auth | Frequência | LGPD |
|---|---|---|---|---|---|
| **Receita: CNPJ Dados Abertos** | Empresas, Estabelecimentos (CNAE, endereço, telefone e e-mail cadastrais), Sócios (nome, qualificação, faixa etária), Simples/MEI ([estrutura](https://github.com/jonathands/dados-abertos-receita-cnpj); [o que contém e o que não contém](https://www.socialhub.pro/blog/dados-abertos-receita-federal-cnpj/)) | ZIP com CSV, cerca de 10 partes por tabela. O antigo `dadosabertos.rfb.gov.br` deu conexão recusada, e `arquivos.receitafederal.gov.br` hoje é uma instância "SERPRO+" (Nextcloud) **[testado: a URL antiga retornou 404]** | Gratuito | Mensal | O CPF dos sócios é publicado **mascarado** (\*\*\*123456\*\*) **[não confirmado nesta sessão]**. Nomes de sócios e e-mails de MEI são dados pessoais: exigem base legal (legítimo interesse + LIA) e opt-out em prospecção |
| **Serpro Consulta CPF** | Nome, nome social, nascimento, situação cadastral, data de inscrição ([netcpa, mai/2025](https://netcpa.com.br/colunas/nova-versao-da-consulta-cpf-passa-a-informar-o-nome-social-e-a-data-de-inscricao-no-cadastro/25446)) | REST com OAuth2 (client credentials) | 16 faixas: **R$ 0,6591** por consulta (0–999) até R$ 0,017 (acima de 30 mi), tabela de 06/2024 ([Loja Serpro](https://www.loja.serpro.gov.br/consultacpf?lang=en)) | Tempo real | Dado pessoal. Uso para KYC, crédito e antifraude (execução de contrato ou proteção ao crédito, art. 7º V e X). Registrar a finalidade |
| **Serpro Consulta CNPJ** | Cadastro + QSA com **CPF dos sócios**, até 300 ocorrências ([Conecta](https://www.gov.br/conecta/catalogo/apis/consulta-cnpj)) | REST. Versão comercial na Loja Serpro, versão gov via Conecta | Pago por faixa **[preço não confirmado]** | Tempo real | O CPF de sócio é dado pessoal: minimizar e não exibir em telas comerciais |
| **Serpro Consulta NF-e** | Dados de NF-e por chave ([NFE.io](https://nfe.io/blog/nota-fiscal/consulta-nfe-serpro/)) | REST | Pago por faixa. O acesso ao XML completo exige ser emitente ou destinatário | Tempo real | Notas B2C podem conter CPF |
| **Portal da Transparência (CGU)** | CEIS, CNEP, CEPIM, contratos, servidores, convênios, benefícios | REST, header `chave-api-dados`. Swagger em `api.portaldatransparencia.gov.br` | Gratuito. Chave via conta gov.br com 2FA. **700 req/min (00h–06h), 400 req/min no resto do dia, 180 req/min nas APIs restritas. Excesso suspende a chave por 8 h** ([guizsantos/portaldatransparencia](https://github.com/guizsantos/portaldatransparencia)) | Diária ou mensal | Útil para due diligence de fornecedores e compliance (CEIS/CNEP). **Não usar dados de benefícios sociais (Bolsa Família) para scoring de clientes**: é desvio de finalidade |
| **Diário Oficial / Querido Diário** | Diários municipais em texto pesquisável ([docs](https://docs.queridodiario.ok.org.br/en/latest/what-is-it.html)) | API REST (`api.queridodiario.ok.org.br`). Falha de TLS pelo proxy nesta sessão; **cobertura de Cuiabá e VG não confirmada** | Gratuito, código aberto | Diária | Diários publicam nomes e CPFs: tratar como dado pessoal público (art. 7º §3º e §4º), respeitando a finalidade original |
| **JUCEMAT** | Atos societários, certidões | Portal web pago por certidão. **Não encontrei API ou dados abertos** **[não confirmado]** | Taxa por certidão | Sob demanda | Atos contêm dados de sócios |

### 3. Geográfico e urbano

| Fonte | O que fornece | Acesso | Custo/licença | Frequência | LGPD |
|---|---|---|---|---|---|
| **IBGE Malhas v3** | Limites de município, setor censitário, UF | REST `servicodados.ibge.gov.br/api/v3/malhas/municipios/5103403?formato=application/json` (Cuiabá, TopoJSON/GeoJSON) **[testado]** | Gratuito | Anual ou por censo | Não há |
| **Cadastro imobiliário e ITBI (Cuiabá/VG)** | Transações, valor venal, PGV | **Não encontrei portal de dados abertos de ITBI para Cuiabá ou Várzea Grande.** Existem exemplos em Porto Alegre ([POA ITBI](https://prefeitura.poa.br/smf/noticias/prefeitura-publica-informacoes-de-itbi-em-plataforma-de-dados-abertos)) e São Paulo (Lei 18.161/2024) | Caminho provável: pedido via LAI ou convênio | — | Transações de pessoa física são dados pessoais e fiscais (sigilo fiscal, CTN art. 198) |
| **MapBiomas** | Uso e cobertura do solo de 1985 a 2024, 30 m (Coleção 10) | Google Earth Engine e download ([catálogo GEE](https://developers.google.com/earth-engine/datasets/catalog/projects_mapbiomas-public_assets_brazil_lulc_v1?hl=pt)) | **CC-BY-4.0** | Anual | Não há |
| **INCRA SIGEF / Acervo Fundiário** | Parcelas certificadas: polígonos, vértices, CSV/XML por certificação, shapefile por UF, WMS/WFS ([acervofundiario.incra.gov.br](https://acervofundiario.incra.gov.br/); [guia](https://diretolegaliza.com/?p=11905)) | Download e OGC | Gratuito | Contínua | O SIGEF permite consulta por nome e CPF do detentor. **Não cruzar com o CRM sem finalidade clara** |
| **SICAR (CAR)** | Polígonos de imóveis rurais, APP, reserva legal | Download público em consultapublica.car.gov.br. A API "SICAR-Tema" no Conecta é **restrita a órgãos públicos** ([Conecta](https://www.gov.br/conecta/catalogo/apis/sicar-tema)) | Gratuito. Shapefile por imóvel também via revendedores ([Infosimples](https://infosimples.com/consultas/car-download-shapefile/)) | Contínua | O CAR é autodeclaratório. Dados do proprietário não vão no download público **[não confirmado]** |
| **OpenStreetMap** | POIs, vias, endereços | Overpass, Nominatim ou planet/extract | **ODbL**. Geocodificar a própria base **não cria base derivada** se não for extração sistemática ([guia OSMF](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline)). Exige atribuição pública | Contínua | Não há |
| **Overture Maps** | Places (POIs), buildings, transportation, divisions, addresses | GeoParquet em S3/Azure ([AWS Registry](https://registry.opendata.aws/overture/)) | **Places: CDLA-Permissive-2.0 / Apache-2.0 (Foursquare, com NOTICE) / CC0**. Buildings, transportation, divisions e base: **ODbL** ([atribuição](https://docs.overturemaps.org/attribution)) | Mensal | Não há. Places é a alternativa permissiva ao Google Places para mapear concorrentes (óticas) e POIs no entorno de empreendimentos |

### 4. Portais imobiliários e classificados

| Fonte | O que fornece | Acesso | Custo/auth | Frequência | Termos/LGPD |
|---|---|---|---|---|---|
| **Grupo OLX: Feeds (ZAP, Viva Real, OLX)** | Publicação em lote dos anúncios da imobiliária | XML **VRSync** (validador, encoding e relatório de importação por e-mail ou webhook). **"Formatos diferentes de VRSync aceitos até 30/10/2024"**. Processamento **a cada 12 h** ([developers.grupozap.com](https://developers.grupozap.com/); [feeds](https://developers.grupozap.com/feeds/integration.html)) | Exige plano de anunciante no Canal Pro | 2x ao dia | Saída de dados próprios |
| **Grupo OLX: Webhook de Leads** | Lead em JSON: `leadOrigin`, `originLeadId`, `originListingId`, `clientListingId`, nome, e-mail, telefone, mensagem, `extraData` (incluindo MCMV) | HTTPS POST por lead. Sucesso = qualquer 2xx. **3 tentativas, depois retenção de 14 dias**. O endpoint deve ser idempotente ([leads](https://developers.grupozap.com/webhooks/integration_leads.html)) | **Basic Auth com SECRET_KEY por CRM**, e não por anunciante ([segurança](https://developers.grupozap.com/webhooks/security.html)). O CRM precisa ser homologado | Tempo real | O lead consentiu em contato sobre o anúncio. Registrar a origem e a finalidade |
| **Imovelweb (Navent/QuintoAndar)** | Publicação de anúncios | XML **OpenNavent** por URL de feed. Exige mínimo de 5 fotos, descrição com pelo menos 50 caracteres, IPTU e condomínio ([exemplo de integrador](https://wordpress.org/plugins/?p=295902)) | Plano de anunciante | Periódica | Webhook de leads do Imovelweb **[não confirmado]** |
| **Chaves na Mão** | Anúncios e leads | Integração XML via CRM. Aparece como `origin` em hubs de leads ([Plaza lead doc](https://github.com/plazatechnologies/lead-documentation)) | Plano | — | Formato **[não confirmado]** |
| **Scraping de portais** | Preços de concorrentes | — | — | — | Os termos do CBIC proíbem scraping explicitamente. **Não consegui ler os termos do OLX/ZAP nesta sessão** **[não confirmado]**. Usar FipeZAP ou DataZAP (produto pago do Grupo OLX) como alternativa lícita |

### 5. Marketing e ads

| Fonte | O que fornece | Acesso | Custo/auth | LGPD |
|---|---|---|---|---|
| **Meta Lead Ads** | Leads de formulários de Facebook e Instagram | Webhook `leadgen` (`leadgen_id`, `form_id`, `ad_id`) + `GET graph.facebook.com/v26.0/{lead_id}`. Também `/{form_id}/leads` e exportação CSV. Permissões: `leads_retrieval`, `pages_manage_ads`, `pages_read_engagement`, `pages_show_list`, `ads_management` (+ `pages_manage_metadata` para webhook). Rate limit = 200 × 24 × leads dos últimos 90 dias ([retrieving](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/retrieving.md)) | Gratuito. Exige app review | Consentimento e disclaimers do formulário |
| **Meta Conversions API (Conversion Leads)** | Devolve estágios do funil do CRM para otimizar campanhas | POST de eventos: `event_name` (estágio), `event_time`, `user_data.lead_id`, `action_source=system_generated`, `custom_data.event_source=crm`, `lead_event_source`. E-mail e telefone em hash ([payload](https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration/payload-specification.md)) | Gratuito | Compartilhamento com a Meta: informar na política de privacidade e enviar apenas dados em hash |
| **Google Ads Lead Form Webhook** | Leads de formulários do Google Ads | POST JSON: `lead_id`, `user_column_data[]` (`column_id`, `string_value`), `google_key`, `is_test`. Responder 200 `{}`. 4xx não tem retry, 5xx tem ([implementação](https://developers.google.com/google-ads/webhook/docs/implementation?hl=pt-br); [visão geral](https://developers.google.com/google-ads/webhook/docs/overview?hl=pt-br)) | Gratuito. Validar `google_key` | Idem |
| **RD Station Marketing** | Contatos, eventos de conversão e oportunidade, funil, segmentações | REST `api.rd.services`, OAuth2 (App Store RD) ([Nexla](https://docs.nexla.com/user-guides/connectors/rd_station_marketing_api)). CRM v1 por token ([docs](https://developers.rdstation.com/reference/crm-v1-get-deal)) | Exige plano RD | Base com opt-in. Sincronizar o descadastro |
| **Google Business Profile: reviews** | Avaliações e respostas das lojas (óticas, imobiliária) | `mybusiness.googleapis.com/v4/accounts/{a}/locations/{l}/reviews` (100 por página) | **Exige pedido de acesso**: perfil verificado há mais de 60 dias, site, número do projeto GCP. **Cota 0 QPM = não aprovado; 300 QPM = aprovado** ([pré-requisitos](https://developers.google.com/my-business/content/prereqs?authuser=1)) | Nome e foto do avaliador são dados pessoais. Usar só para gestão de reputação |

### 6. Fiscal

| Fonte | O que fornece | Acesso | Auth | Limites | LGPD |
|---|---|---|---|---|---|
| **NFeDistribuicaoDFe (Ambiente Nacional)** | NF-e (55) e CT-e emitidos contra o CNPJ do grupo: **captura de notas de fornecedor** | SOAP. URLs na "Relação de Serviços Web" do Portal NF-e. Lotes de **até 50 documentos**. Disponível por **90 dias**. Retorna `resNFe` até a **Ciência da Operação** e `procNFe` depois ([NT 2014.002](https://inventti.com.br/wp-content/uploads/2022/05/NT2014.002_v1.13-a-1.15-WsNFeDistribuicaoDFe-1.pdf)) | Certificado A1 do CNPJ | **distNSU**: seguir o `ultNSU`; sem novos documentos, esperar 1 h. **consNSU/consChNFe**: 20 consultas por hora. Excesso gera **cStat 656 e bloqueio de 1 h** ([Oobj](https://oobj.com.br/nota-tecnica/alteracoes-na-classificacao-de-uso-indevido/)) | Notas B2B. Pouco dado pessoal |
| **SEFAZ-MT** | Autorização de NF-e e NFC-e do próprio grupo (ótica = NFC-e) | SOAP, WS da SEFAZ-MT | Certificado A1 | — | **A NFC-e com CPF do consumidor** é dado pessoal. A NFC-e não é distribuída ao consumidor pelo DistDFe |
| **NFS-e Nacional (ADN)** | NFS-e (56) tomadas e prestadas: `GET /DFe/{NSU}`, `GET /NFSe/{chave}/Eventos` ([manual ADN](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/manual-contribuintes-apis-adn-sistema-nacional-nfse.pdf)). Swagger em produção restrita: `adn.producaorestrita.nfse.gov.br/contribuintes/docs` | REST | Certificado com o mesmo CNPJ raiz (mTLS) ([NFE.io: AN vs ADN](https://nfe.io/docs/distribuicao-comum-an-vs-adn/)) | Não documentados | **Cuiabá: Emissor Nacional obrigatório a partir de 01/11/2026** ([NotaGateway, 25/08/2026](https://notagateway.com.br/blog/cuiaba-mt-prorrogacao-do-prazo-para-adocao-do-emissor-nacional-de-nfs-e/)). **VG** consta como habilitada no Ambiente Nacional ([NFE.io](https://nfe.io/docs/prefeituras-integradas/mato-grosso/varzea-grande-mt-5108402/)) |
| **eSocial** | Eventos trabalhistas do grupo (inclui obra, CNO) | WS de envio e consulta com certificado. O **eSocial Download** é um módulo web: 12 pedidos por dia, 35 dias por pedido, link válido por 7 dias, até 200 mil registros ([netcpa, 2020](https://netcpa.com.br/noticias/esocial-download-disponibilizada-ferramenta-que-permite-baixar-os-eventos-transmitidos-pelos-empregadores-no-formato-xml/7293)) | Certificado e procuração | Ver ao lado | **Dados de saúde (ASO, S-2220) são sensíveis. Não levar para a plataforma de cliente** |

### 7. Ótica

| Fonte | O que fornece | Acesso | Observação |
|---|---|---|---|
| **VCA / Data Communication Standard (The Vision Council)** | Padrão de troca ótica ↔ laboratório ↔ tracer ↔ LMS (receita, armação, forma da lente) | Especificação em PDF. **v3.14, julho de 2025** ([Eyecare Business](https://eyecarebusiness.com/news/2025/tvc-releases-updated-data-communication-standard-for-optical-industry/)) | Base para integrar tracers e laboratórios. Acesso gratuito **[não confirmado]** |
| **ZEISS VISUSTORE** | Pedido online de lentes, validação em tempo real, acompanhamento ([ZEISS](https://www.zeiss.com/vision-care/us/eye-care-professionals/support/online-lens-ordering.html)) | Portal B2B | API pública não documentada. Integração via contrato comercial |
| **Essilor (Varilux) / Hoya** | Portais de pedido para óticas credenciadas | Portal B2B | **Não encontrei documentação pública de API no Brasil** **[não confirmado]** |
| **Convênios de visão** | Autorização de benefício óptico | — | No Brasil, o benefício costuma ser convênio empresarial ou desconto, não um plano regulado nos moldes dos EUA (VSP/EyeMed). **Não encontrei API padronizada** |

### 8. Ferramentas de integração: licenças verificadas no arquivo LICENSE (raw.githubusercontent, 21/10/2026)

| Projeto | Licença verificada | Uso |
|---|---|---|
| **dlt** (dlt-hub/dlt) | **Apache-2.0** (`LICENSE.txt`). verified-sources também Apache-2.0 | ELT em Python, ideal para APIs REST (BCB, IBGE, RD, Meta) |
| **Airbyte** (airbytehq/airbyte) | **ELv2** na raiz. Os `metadata.yaml` de source-postgres, source-mysql, source-hubspot, source-facebook-marketing, source-google-ads, source-google-sheets, source-rd-station-marketing e destination-bigquery declaram **`license: ELv2`**. O **airbyte-python-cdk é MIT**. O **PyAirbyte é ELv2** ([FAQ](https://docs.airbyte.com/platform/developer-guides/licenses/license-faq)) | O ELv2 proíbe oferecer o Airbyte como serviço gerenciado a terceiros. Uso interno é permitido |
| **Singer** | singer-python: **Apache-2.0**. **Taps oficiais singer-io (tap-postgres, tap-mysql, tap-facebook, tap-google-sheets): AGPL-3.0**. Meltano SDK: Apache-2.0. Meltano: MIT. MeltanoLabs/tap-postgres: **ELv2** | Verificar tap por tap |
| **Apache NiFi / Camel** | **Apache-2.0** | Roteamento e ETL. O Camel tem componentes para SOAP, FTP e e-mail (útil para SEFAZ) |
| **Debezium** | **Apache-2.0** (core e conector Db2) | CDC de ERPs legados (MySQL, PostgreSQL, SQL Server, Oracle) |
| **Temporal** | **MIT** (servidor e SDK TypeScript) | Orquestração durável (filas de NSU, retry de webhooks) |

---

## Inferências

- **INCC sem custo:** o SGS 192 e o 7456 trouxeram valores até set/2026, o que indica replicação mensal da série FGV. Para contratos (reajuste de obra na planta pelo INCC-M), recomenda-se confirmar com a FGV se a citação "Fonte: BCB/SGS" é aceita juridicamente, ou manter uma conferência manual com a publicação do IBRE.
- **A captura de notas de fornecedor é a integração fiscal de maior ROI:** um worker (Cloud Run + Cloud Tasks ou Temporal) por CNPJ do grupo, com cursor `ultNSU` persistido, manifestação automática de "Ciência" e espera de 1 h quando `cStat=137`. A partir de 11/2026, o mesmo padrão vale para NFS-e via ADN, cobrindo os empreiteiros de Cuiabá.
- **Precificação imobiliária:** combinar FipeZAP Cuiabá (tendência), CUB-MT e SINAPI MT (custo), INCC (correção) e Overture Places/OSM (POIs do entorno). Sem ITBI aberto, a evidência de transação real teria de vir de cartórios (ONR/SAEC, pago) ou de pedido via LAI à prefeitura. **[a avaliar]**
- **Cliente 360 entre as três empresas:** o compartilhamento entre CNPJs do mesmo grupo exige transparência na política de privacidade e base legal própria por finalidade. O cruzamento "comprou óculos → oferta de imóvel" é marketing e depende de legítimo interesse com LIA documentada ou de consentimento. Recomenda-se um registro de finalidades por fonte (RoPA) desde o desenho.
- **Licenças:** se o produto for vendido a outras imobiliárias como SaaS, evitar embutir Airbyte e PyAirbyte (ELv2) e taps singer-io AGPL. Preferir dlt e Meltano SDK ou conectores próprios.
- **OSM vs Overture:** para POIs comerciais, o tema Places do Overture (CDLA/Apache/CC0) evita o share-alike do ODbL. Para vias e edificações, ambos são ODbL.

## Lacunas

- **URL atual do CNPJ Dados Abertos:** o host antigo falha e o novo é um compartilhamento SERPRO+. Confirmar o link vigente em dados.gov.br / gov.br/receitafederal.
- **FGV Dados:** preço, existência de API e termos de redistribuição não foram confirmados.
- **Preço do Serpro Consulta CNPJ e Consulta NF-e** (a tabela é publicada como imagem).
- **Termos de uso de OLX, ZAP e Viva Real sobre scraping:** não consegui extrair as cláusulas.
- **Webhook de leads do Imovelweb e formato do Chaves na Mão:** não confirmados.
- **Dados abertos de ITBI e cadastro imobiliário de Cuiabá e VG:** nenhum portal encontrado. Verificar a transparência municipal ou fazer pedido via LAI.
- **Querido Diário:** cobertura de Cuiabá e VG não confirmada (erro de TLS pelo proxy).
- **JUCEMAT:** ausência de API não confirmada oficialmente.
- **Óticas:** APIs B2B de Essilor e Hoya no Brasil e acesso gratuito ao DCS v3.14 não confirmados.
- **Limites da API ADN (NFS-e)** e URL de produção não documentados no manual consultado.
- **Retenção de leads no Google Ads** (30 dias?) e prazo de disponibilidade de leads na Meta não confirmados.
- **Campos pessoais nos shapefiles SIGEF e CAR:** inspecionar antes de ingerir.
