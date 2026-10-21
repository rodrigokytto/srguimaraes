# Leilões, imóveis retomados e fontes de dados: originação de oportunidades para grupo imobiliário/construtora em MT

Pesquisa feita em 21/10/2026. Os testes técnicos (downloads e endpoints) foram rodados nesse mesmo dia a partir de um container na nuvem.

---

## Takeaway

1. **A melhor fonte estruturada e oficial é a Caixa.** O banco publica um **CSV por UF, gerado diariamente, sem autenticação** (`https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv`) e um arquivo nacional (`Lista_imoveis_geral.csv`). No dia 21/10/2026, MT tinha 157 imóveis e o Brasil tinha 23.084. O CSV traz preço, avaliação, % de desconto, aceita financiamento (Sim/Não), modalidade e link. **FGTS, regras de condomínio/IPTU, matrícula, edital e datas do leilão** aparecem apenas na página de detalhe (HTML). **A ocupação não vem como campo textual estruturado no CSV.**
2. **Nenhum banco privado (BB, Santander, Itaú, Bradesco) e nenhum agregador (Zuk, Mega Leilões, Sold/Superbid, Leilão Imóvel, Resale) publica API pública ou feed documentado.** A ingestão nesses casos depende de sitemaps/HTML (com risco jurídico e técnico), de parceria comercial negociada ou de scrapers de terceiros (Apify etc.), que são vendor claims sem garantia.
3. **A SPU (Imóveis da União) tem um backend REST que responde sem autenticação** (`imoveis.economia.gov.br/api/editais`, em HAL+JSON, com 561 editais). Ele não é documentado como API pública, então é preciso tratá-lo como instável.
4. **Para due diligence, existem APIs oficiais ou semioficiais:**
   - DataJud/CNJ: API pública com chave pública, traz só metadados processuais, sem partes.
   - ONR/SAEC: web services SOAP para conveniados (matrícula online, certidões, Monitor Registral), com chave obtida via convênio.
   - Infosimples: agregador pago, a partir de R$ 0,20 por consulta com franquia mínima de R$ 100/mês, cobre TST/CNDT, protestos IEPTB/CENPROT, SIGEF, CAR etc.
   - CAR/SICAR via Conecta gov.br: **restrito a órgãos públicos**.
5. **O Marco das Garantias (Lei 14.711/2023)** criou a execução extrajudicial da hipoteca no RI. Também permitiu que, no 2º leilão de alienação fiduciária (AF) e de hipoteca, o credor aceite lance de **≥ 50% da avaliação** quando nenhum lance cobre a dívida. Com isso, entra mais oferta de imóveis com desconto real, e os prazos ficam curtos: 60 dias para o 1º leilão e +15 dias para o 2º.
6. **Riscos-chave:**
   - Ocupação: na AF, a reintegração é liminar com prazo de 60 dias (art. 30 da Lei 9.514).
   - Débitos: STJ Tema 1134 diz que o arrematante em leilão judicial não responde por tributos anteriores, nem quando o edital diz o contrário. Isso vale para editais publicados após o julgamento. O condomínio segue a regra do edital/propter rem.
   - Anulatória: no leilão judicial cabe ação autônoma após a carta (CPC art. 903 §4º). Na AF do SFH/financiamento, as ações sobre o contrato se resolvem em perdas e danos (art. 30, parágrafo único).

---

## Achados com fonte

### 1. Caixa: imóveis à venda (Venda Online, Venda Direta Online, Licitação Aberta, Leilão SFI)

- **Lista oficial em CSV, sem login.** O endereço é `https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_{UF}.csv` ([MT](https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv)), com nacional em [`Lista_imoveis_geral.csv`](https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_geral.csv). Download testado em 21/10/2026, com HTTP 200.
  - **Formato:** CSV separado por `;`, encoding ISO-8859-1. Tem 2 linhas de cabeçalho ("Lista de Imóveis da Caixa; Data de geração: 20/10/2026") e depois o header real. Os valores usam formato BR (`233.554,23`), o desconto usa ponto (`48.10`) e há espaços nos campos.
  - **Campos:** `N° do imóvel; UF; Cidade; Bairro; Endereço; Preço; Valor de avaliação; Desconto; Financiamento (Sim/Não); Descrição (tipo + áreas + cômodos); Modalidade de venda; Link de acesso`.
  - **Atualização:** o header HTTP `Last-Modified` era 21/10/2026 01:00 GMT e o campo "Data de geração" estava em D-1. **Inferência:** o arquivo é regerado diariamente de madrugada.
  - **Volumes em 21/10/2026:**
    - MT: 157 imóveis (61 Venda Direta Online, 48 Leilão SFI – Edital Único, 39 Licitação Aberta, 8 Venda Online). Concentração: Várzea Grande 43, Cuiabá 42, Rondonópolis 16, Barra do Garças 15. Só 28 dos 157 aceitam financiamento.
    - Brasil: 23.084 imóveis (8.621 VDO, 7.987 VO, 4.037 Leilão SFI, 2.438 Licitação).
  - **`robots.txt`:** o arquivo não existe (retorna 404 IIS), então não há restrição declarada.
- **Página de detalhe** (`/sistema/detalhe-imovel.asp?hdnimovel={id}`, [exemplo](https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=1444416372662)). Ela traz:
  - Matrícula(s) e link "Baixar matrícula do imóvel";
  - Tipo de imóvel, valor de avaliação e valor mínimo com % de desconto;
  - **Formas de pagamento**, por exemplo "Permite utilização de FGTS" e "Permite financiamento – somente SBPE";
  - **Regras de despesas:** o condomínio fica com o comprador até 10% do valor de avaliação, e a Caixa paga o que exceder. Os tributos ficam com o comprador quando < 10% da avaliação, e a Caixa paga integralmente se > 10%;
  - Para leilão/licitação: nº do edital, item, nome do leiloeiro, data do 1º/2º leilão e link do edital.
  - **Ocupação:** existe no HTML uma função JS `Imovel_Ocupado()` que bloqueia o agendamento de visita. Nas amostras, porém, não encontrei a palavra "ocupado/desocupado" como campo textual. **Lacuna:** a ocupação provavelmente aparece na descrição ou no edital, ou como flag no JS.
- **API oficial:** não encontrei API documentada. Há actors de terceiros no Apify que fazem scraping da Caixa ([leadercorp/caixa-leiloes-scraper](https://apify.com/leadercorp/caixa-leiloes-scraper.md), [brasildados/ia-leilao-caixa-api](https://apify.com/brasildados/ia-leilao-caixa-api.md)). São vendor claims e desnecessários, porque o CSV oficial já existe.
- **Agregadores republicam os itens da Caixa**, como o [Leilão Imóvel – Caixa em MT](https://www.leilaoimovel.com.br/caixa/imoveis-extrajudicial-em-nova-bandeirantes-mt).

### 2. Outros bancos e portais de leiloeiros/agregadores

| Fonte | API/feed público? | Observações verificadas |
|---|---|---|
| **Banco do Brasil**: [Seu Imóvel BB](https://seuimovelbb.com.br/) | Não encontrado | Tem seções de imóveis urbanos e rurais. O `robots.txt` usa *Content Signals* (Cloudflare), em que o operador declara permissão por uso: search, ai-input, ai-train. O BB lançou o marketplace de imóveis retomados em 2020 ([Forbes](https://forbes.com.br/forbes-tech/2020/03/exclusivo-banco-do-brasil-estreia-marketplace-de-imoveis-retomados/)). |
| **Santander / Itaú / Bradesco** | Não encontrado | Os sites bloquearam acesso automatizado no teste (403 Akamai/AccessDenied em `robots.txt`). Esses bancos vendem por portais próprios e por leiloeiros/agregadores (Zuk, Resale, Mega etc.). Os bancos mantêm cerca de R$ 10 bi em imóveis retomados ([registrodeimoveis.org.br](https://www.registrodeimoveis.org.br/bancos-mantem-cerca-de-r-10-bi-em-imoveis-retomados)). |
| **Portal Zuk** | Não | O [`robots.txt`](https://www.portalzuk.com.br/robots.txt) permite `/`, mas proíbe `/edital`, `/ajax-lote*`, `/ajax-modal*` e `/auditorio-virtual`. Tem `sitemap.xml`. Os [Termos de uso](https://www.portalzuk.com.br/termos-de-uso) não trazem cláusula explícita sobre robôs (busca textual). |
| **Mega Leilões** | Não | O [`robots.txt`](https://www.megaleiloes.com.br/robots.txt) permite tudo exceto `/login` e declara sitemap index. |
| **Sold / Superbid** | Não público | O `robots.txt` da Sold permite `/`. O superbid.net fica atrás do Cloudflare challenge (403 para bots). Há scraper de terceiros no Apify ([superbid-product-search-scraper](https://apify.com/stealth_mode/superbid-product-search-scraper.md)). Não achei portal de desenvolvedor. |
| **Leilão Imóvel** (Auket Tecnologia) | Não | Fica atrás do Cloudflare challenge. Os [Termos/Política](https://www.leilaoimovel.com.br/termos-de-uso-politica-de-privacidade) não têm cláusula sobre scraping, só copyright genérico e a proibição de vender dados de usuários. |
| **Resale** | Não | O `robots.txt` permite tudo. O sitemap só tem páginas institucionais. A [página Sobre](https://resale.com.br/sobre-a-resale) diz ser a "1ª plataforma dedicada a imóveis retomados" e cita a confiança de "grandes bancos", sem nomeá-los (vendor claim). |

### 3. Leilões judiciais e extrajudiciais: regras, riscos e prazos

**Leilão judicial (CPC/2015)**
- O edital é publicado na internet, "em sítio designado pelo juízo" ([CPC art. 887 §2º](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm)). Não há portal único nacional: cada tribunal credencia leiloeiros, e o TJMT faz o credenciamento por comarca/portaria (ex.: [Portaria Paranaíta](https://www.tjmt.jus.br/intranet.arq/downloads/Imprensa/NoticiaImprensa/file/2018/07%20-%20Julho/18%20-%20Portaria%20Paranaita%20Credenciamento%20de%20Leiloeiros.pdf)). A regra-base é a Res. CNJ 236/2016 ([TJES](https://www.tjes.jus.br/corregedoria/?p=4164)).
- **Preço vil:** considera-se vil o lance abaixo do mínimo do edital. Se não houver mínimo, é vil o lance < 50% da avaliação (CPC art. 891, parágrafo único).
- **Créditos tributários e propter rem** se sub-rogam no preço (CPC art. 908 §1º).
- **Arrematação perfeita e irretratável** quando o auto é assinado. Pedidos de invalidação devem vir em até 10 dias; depois da carta, só por **ação autônoma**, com o arrematante como litisconsorte (CPC art. 903, §§2º e 4º).
- **STJ Tema 1134** (REsp 1.914.902, 1.944.757 e 1.961.835): é **inválida a cláusula de edital que atribui ao arrematante tributos anteriores** (CTN art. 130, parágrafo único). Houve modulação: a regra vale para editais publicados após a ata do julgamento, ressalvados processos pendentes ([Cescon Barrieu](https://cesconbarrieu.com.br/julgamento-do-tema-1134-stj-afasta-responsabilidade-do-arrematante-por-debitos-tributarios-anteriores-mesmo-com-previsao-no-edital-de-leilao/), [Dizer o Direito](https://www.dizerodireito.com.br/2024/11/quem-paga-as-dividas-de-iptu-incidentes.html)).
- **Condomínio:** a jurisprudência tende a seguir o edital. Se a dívida não constar do edital, o arrematante tende a não responder ([Diário das Leis](https://www.diariodasleis.com.br/blog/bdi/noticia/arrematante-nao-deve-arcar-com-dividas-de-condominio-excluidas-do-edital)). Ver lacunas.

**Alienação fiduciária (Lei 9.514/1997, com a redação da Lei 14.711/2023)** ([texto compilado](https://www.planalto.gov.br/ccivil_03/leis/l9514.htm))
- **Art. 27:** depois de consolidar a propriedade, o credor faz o **1º leilão em 60 dias**. Se nenhum lance alcançar o valor do imóvel, o **2º leilão ocorre nos 15 dias seguintes**.
- **Art. 27 §2º:** no 2º leilão, o lance mínimo é a dívida mais despesas, tributos e condomínio. **Novidade da Lei 14.711:** se não houver lance que alcance esse valor, o credor pode aceitar, "a seu exclusivo critério", lance de **≥ 50% do valor de avaliação**.
- **§2º-B:** o fiduciante tem **direito de preferência até o 2º leilão**. Isso cria risco de o arrematante "perder" a oportunidade.
- **§8º:** o fiduciante responde por impostos e condomínio até a imissão do fiduciário na posse.
- **Art. 30:** a reintegração de posse é **liminar, para desocupação em 60 dias**, e também vale para o arrematante. **Parágrafo único:** em financiamento imobiliário, ações sobre o contrato ou o procedimento (exceto a falta de notificação) **se resolvem em perdas e danos e não impedem a reintegração**.
- A constitucionalidade da execução extrajudicial da AF foi validada pelo STF no **Tema 982** (RE 860.631, out/2023) ([CNB/SP](https://cnbsp.org.br/2023/10/30/stf-valida-lei-que-autoriza-que-imoveis-financiados-podem-ser-retomados-sem-decisao-judicial-em-caso-de-nao-pagamento/)).
- Sobre a discussão do preço mínimo no 2º leilão, ver [artigo CNB/SP 2025](https://cnbsp.org.br/2025/08/25/artigo-preco-minimo-no-segundo-leilao-em-execucao-extrajudicial-de-alienacao-fiduciaria-de-imovel-por-roberta-mauro-medina-maia/) e o [e-book IRIB/ARISP](https://arisp.com.br/wp-content/uploads/2025/01/RIB_Ebook_Lei14711-2023_V2.pdf).

**Hipoteca extrajudicial (Lei 14.711/2023, art. 9º)** ([texto](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14711.htm))
- O fluxo começa com intimação pelo oficial do RI para purgar a mora em 15 dias. Sem pagamento, a execução é averbada na matrícula, e o **leilão (pode ser eletrônico) ocorre em 60 dias** da averbação. O 2º leilão vem em 15 dias, se o 1º lance ficar abaixo do maior valor entre o do contrato e a avaliação para ITBI.
- No 2º leilão vale a mesma regra da AF: dívida + encargos, ou, a critério do credor, ≥ 50% da avaliação (§6º).
- Se o 2º leilão for negativo, o credor pode **adjudicar** ou **vender diretamente em até 180 dias** por valor ≥ o referencial mínimo (§9º). **Isso abre uma janela de "venda direta" negociável fora de leilão.**
- O devedor pode remir a execução antes da alienação (§7º).

**Monitoramento processual por API: DataJud (CNJ)**
- A [API Pública do DataJud](https://datajud-wiki.cnj.jus.br/api-publica/acesso) usa uma **chave pública** publicada na própria wiki, com header `Authorization: APIKey …`, que o CNJ pode trocar a qualquer momento. Há endpoint por tribunal, como `api_publica_tjmt/_search` (Elasticsearch).
- Os campos são metadados: classe, assuntos, órgão julgador (com código IBGE), movimentos com data/hora. **Não traz nomes ou CPFs das partes nem conteúdo de editais** ([glossário](https://datajud-wiki.cnj.jus.br/api-publica/glossario/)). Serve para monitorar movimentos ligados à alienação judicial (ex.: TPU de "hasta pública") por vara/município de MT, mas não para achar o bem.

### 4. Ativos públicos

- **SPU – Imóveis da União** ([imoveis.economia.gov.br](https://imoveis.economia.gov.br/)). A SPA Angular chama um backend Spring/HAL:
  - `GET /api/editais` responde **200 sem autenticação**, com `page.totalElements = 561`. Campos: `numero, dtPublicacao, dtCertame, resumo, descricao, arquivoEdital, arquivoFichaTecnica, encerrado, situacao, tipo, leilao, vendaDireta`.
  - `GET /api/direct/imoveis?size=1` retornou `totalElements: 2826`, só com IDs.
  - `/api/exportador/imoveisXLS` deu erro 500 no teste.
  - Nada disso é documentado: é engenharia reversa, então é instável. Notícias confirmam leilões periódicos da União em vários estados ([IRIB](https://www.irib.org.br/governo-vai-leiloar-20-imoveis-em-9-estados-e-no-distrito-federal/)).
- **Receita Federal – SLE** ([portal](https://www25.receita.fazenda.gov.br/sle-sociedade/portal)). O portal respondeu 200. Os leilões são majoritariamente de mercadorias apreendidas (veículos, eletrônicos, equipamentos), e imóveis são raros. Não encontrei API ([Olhar Digital](https://olhardigital.com.br/noticia/leiloes-da-receita-federal-saiba-como-funcionam-e-como-participar/72730)).
- **INCRA / SIGEF / SNCR / CAR:**
  - O [SIGEF](https://sigef.incra.gov.br/) respondeu 200. O download de shapefiles do acervo fundiário (certificacao.incra.gov.br, acervofundiario.incra.gov.br) **não respondeu** do container (timeout). Não confirmei se o motivo é bloqueio geográfico ou instabilidade.
  - Há mudanças no SIGEF/CCIR desde 15/06/2025 ([Demarest](https://www.demarest.com.br/atualizacoes-no-sigef-a-partir-de-15-de-junho-de-2025-georreferencimento-imoveis-rurais-e-ccir/)).
  - A **API SICAR no Conecta gov.br** ([catálogo](https://www.gov.br/conecta/catalogo/apis/sicar-imovel)) é **restrita a órgãos públicos** e usa OAuth2/JWT com IP cadastrado.
  - A consulta pública do CAR ([consultapublica.car.gov.br](https://consultapublica.car.gov.br/publico/imoveis/index)) existe, e há nova plataforma do MGI ([Agrolink](https://www.agrolink.com.br/noticias/mgi-lanca-nova-plataforma-de-consulta-a-dados-publicos-do-car_514127.html)).
  - Para empresas privadas, a via prática é usar agregadores: a Infosimples tem as APIs ["INCRA / SIGEF / Parcelas"](https://infosimples.com/consultas/incra-sigef-parcelas/) e ["CAR / Download de Shapefile"](https://infosimples.com/consultas/car-download-shapefile/).
- **Terras públicas em MT:** o [Portal de Dados Abertos MT](https://dadosabertos.mt.gov.br/) (SEPLAG) está no ar. Não localizei dataset de terras devolutas ou alienações do INTERMAT, cujo site não respondeu. Há legislação estadual recente de regularização fundiária ([AL-MT](https://www.al.mt.gov.br/storage/webdisco/cp/20241107121601180100.pdf); [IRIB – convalidação de registros precários em MT](https://www.irib.org.br/pl-que-convalida-registros-precarios-de-imoveis-e-aprovado-em-mt/)).

### 5. Due diligence: fontes acessíveis por API

- **ONR / SAEC (Registro de Imóveis):**
  - Todos os RIs estão integrados ao SAEC desde 2023 ([CNJ](https://www.cnj.jus.br/cartorios-de-registro-de-imoveis-concluem-integracao-ao-saec-que-completa-dois-anos-de-existencia/)).
  - A **[Especificação WS SAEC](https://ridigital.org.br/downloads/Especificacao_wssaec_dev.pdf)** tem 187 páginas, com PDF datado de jan/2026. Ela descreve **web services SOAP para "parceiros"/"instituições conveniadas"**:
    - certidões (digital, ônus reais e ações reipersecutórias, situação jurídica atualizada, negativa de penhor, agronegócio);
    - **Matrícula Online** (`VisualizarMatricula_v2`);
    - Consulta Eletrônica;
    - **Monitor Registral**, que monitora alterações em matrículas por pedido e por data;
    - e-Protocolo (extrato XML);
    - Pesquisa Prévia.
  - **Autenticação:** hash SHA-1 de chave + token. A chave é obtida **por convênio** pelo e-mail `oficioeletronico@onr.org.br`, e há VPN opcional.
  - **O Monitor Registral resolve o "alerta de mudança na matrícula"** de imóveis em análise.
- **CIB / SINTER:**
  - A [IN RFB 2.275/2025](https://www.lex.com.br/instrucao-normativa-rfb-no-2-275-de-15-de-agosto-de-2025/) regulamenta o CIB como identificador único nacional de imóveis (LC 214/2025, arts. 265-266).
  - Os prazos são de 12 meses para adequação dos sistemas e 24 meses para inclusão do código e compartilhamento via Sinter ([Machado Meyer](https://www.machadomeyer.com.br/pt/inteligencia-juridica/publicacoes-ij/tributario-ij/rfb-regulamenta-adocao-do-cadastro-imobiliario-brasileiro)).
  - O Sinter **não tem API aberta a privados**: `sinter.receita.fazenda.gov.br` não respondeu.
- **Certidões e consultas:**
  - **CNDT/TST:** a fonte é [tst.jus.br/certidao1](https://www.tst.jus.br/certidao1), sem API oficial. Há API Infosimples ([TST/CNDT](https://infosimples.com/consultas/tribunal-tst-cndt/)).
  - **Protestos (CENPROT/IEPTB):** a consulta gratuita fica no site da CENPROT/IEPTB, que bloqueou o container. Há APIs Infosimples ["IEPTB (CENPROT) / Protestos"](https://infosimples.com/consultas/ieptb-protestos/) e "CENPROT SP / Protestos", além de outros revendedores homologados ([DirectD](https://www.directd.com.br/protestos-ieptb), vendor claim).
  - **Receita/PGFN:** há API Infosimples (`receita-federal-pgfn`) e reimpressão de CND SEFAZ-MT ([Infosimples](https://infosimples.com/consultas/sefaz-mt-reimpressao-cnd/)).
- **Preço da Infosimples** ([tabela](https://infosimples.com/consultas/precos/)):
  - pré-pago, sem adesão, com crédito de avaliação;
  - **franquia mínima de R$ 100/mês**;
  - faixas decrescentes de R$ 0,20 (até 500 consultas) a R$ 0,09 (50-60 mil). Algumas APIs têm adicional, por exemplo R$ 0,04.
  - Esses preços são do próprio fornecedor (vendor claim) e foram verificados na página dele.
- **BigDataCorp:** o site está no ar. Não localizei página pública de preços nem dataset específico de imóveis (vendor, preço sob consulta). Ver lacunas.

### 6. Referências de valor de mercado (para o cálculo do desconto)

- **Índice FipeZAP:** cobre **56 cidades**, incluindo **Cuiabá (MT)**, com variação mensal publicada (ex.: Cuiabá +0,59% em mar/2026). A publicação é mensal em PDF pela DataZAP ([FipeZAP mar/2026](https://www.datazap.com.br/wp-content/uploads/2026/03/fipezap-202603-residencial-venda.pdf); [página Fipe](https://www.fipe.org.br/pt-br/indices/fipezap/)). Não há API pública. Várzea Grande, Rondonópolis e Sinop não são cobertas.
- **Valor de avaliação da própria fonte:** a Caixa traz "Valor de avaliação" no CSV e a SPU traz avaliação no edital. É a base mais fácil, mas é a avaliação do vendedor.
- **ITBI de Cuiabá/Várzea Grande:** **não localizei publicação aberta de transações ou base ITBI**. O portal da prefeitura de Cuiabá não respondeu do container. Para comparação, São Paulo publica base ITBI ([PMSP](https://prefeitura.sp.gov.br/web/fazenda/servicos/itbi/)).
- **Portais de anúncios:** a [API de imóveis do Mercado Livre](https://developers.mercadolivre.com.br/pt-br/introducao-guia-de-imoveis) é documentada, mas voltada a anunciantes publicarem. Não serve para extração de comparáveis em massa.

---

## Inferências

1. **Arquitetura mínima viável de ingestão** (encaixa no stack GCP: Cloud Scheduler → Cloud Run job → Postgres/BigQuery):
   - (a) CSV Caixa por UF, diário às ~01h UTC + 1h de folga. Tratar latin1, as 2 linhas de cabeçalho, os números BR e o `trim`.
   - (b) Enriquecimento lento das páginas de detalhe, só para itens novos ou alterados, para extrair FGTS, regras de despesas, matrícula, edital e datas.
   - (c) API SPU `/api/editais`, semanal.
   - (d) Sitemaps de Mega/Zuk/Resale, respeitando o `robots.txt`.
   - (e) DataJud TJMT para alertas de movimentos de hasta pública.
   - (f) Due diligence sob demanda via Infosimples e, se o volume justificar, convênio ONR (Monitor Registral + matrícula online).
2. **Chave de deduplicação:** matrícula + CNS do cartório. No futuro, o **CIB** deve virar o ID canônico quando os cartórios e prefeituras o adotarem (2026-2027).
3. **Desconto "real" ≠ desconto anunciado.** O desconto da Caixa é sobre a avaliação da própria Caixa. Convém calcular um segundo desconto contra FipeZAP Cuiabá (R$/m²) ou contra comparáveis, e descontar condomínio/IPTU acima dos limites, custos de desocupação, ITBI, registro e comissão do leiloeiro (geralmente 5% no judicial, conforme edital).
4. **O 2º leilão de AF/hipoteca a 50% da avaliação** é a janela de maior desconto pós-2023, e a venda direta da hipoteca (até 180 dias) permite negociar fora do pregão. Vale monitorar averbações de consolidação/execução via Monitor Registral para imóveis-alvo.
5. **Scraping de agregadores:**
   - Juridicamente, os termos verificados não proíbem robôs explicitamente, mas há copyright e base de dados protegida (LDA art. 7º XIII; inferência jurídica, ver lacunas).
   - Tecnicamente, Superbid e Leilão Imóvel usam Cloudflare.
   - **Recomendo parceria comercial** (feed XML/CSV sob contrato) com 1-2 leiloeiros fortes em MT em vez de scraping.
6. **Rural:** a due diligence mínima cruza SIGEF (sobreposição/certificação) + CAR (APP/RL, embargos) + CCIR/SNCR + matrícula. Para isso a empresa privada depende de agregador ou consulta manual, porque as APIs oficiais (Conecta) são só para órgãos públicos.

---

## Lacunas

- **Ocupação na Caixa:** confirmar em mais amostras onde o status "ocupado/desocupado" aparece (descrição, edital ou flag JS). Não é campo do CSV.
- **Frequência oficial do CSV da Caixa:** inferida pelo `Last-Modified` diário, sem documentação oficial.
- **Termos da Caixa** sobre reuso automatizado do CSV: não localizei.
- **Parcerias/feeds B2B** de Zuk, Mega, Superbid, Resale e Leilão Imóvel: só se confirmam via contato comercial. Nenhum documento público foi encontrado.
- **Bancos privados (Santander/Itaú/Bradesco):** URLs e canais atuais de venda de imóveis não foram verificados por bloqueio de bots.
- **TJMT:** não há portal único de leilões nem lista consolidada de leiloeiros credenciados em formato aberto. Verificar diretamente na Corregedoria do TJMT.
- **Condomínio no leilão judicial:** confirmar a tese vigente no STJ (há decisões no sentido de que a dívida que não consta do edital não passa ao arrematante, mas não identifiquei tema repetitivo específico).
- **Data exata do julgamento do Tema 1134** (fonte usada é de out/2024) e o texto integral da tese no site do STJ.
- **SIGEF/acervo fundiário:** o download de shapefiles não pôde ser testado (timeout). Testar a partir do Brasil.
- **INTERMAT / terras do Estado de MT:** não localizei dataset ou edital de alienação de terras públicas.
- **ITBI de Cuiabá/Várzea Grande:** não confirmei se publicam transações (verificar Lei de Acesso à Informação / pedido via e-SIC).
- **BigDataCorp e outros agregadores** (ex.: DirectD, Serpro Datavalid): não verifiquei preços ou cobertura de imóveis.
- **Custo e procedimento do convênio ONR** (emolumentos por matrícula/certidão via WS): não verificados.
- **Lance mínimo de 50% no 2º leilão:** há debate doutrinário sobre a aplicação (artigo CNB/SP 2025). Acompanhar a jurisprudência.
