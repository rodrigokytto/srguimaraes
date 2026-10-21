# Crédito, integração bancária e IA documental: APIs e provedores para SaaS brasileiro (imobiliária, óticas com crediário, construtora)

*Pesquisa feita em 21/10/2026. As fontes estão inline. O que é afirmação de fornecedor está marcado como **[alegação do fornecedor]**. As licenças OSS foram conferidas no arquivo LICENSE do repositório, baixado de raw.githubusercontent.com nesta data.*

---

## Takeaway

1. **Crédito (bureaus):** os quatro bureaus (Serasa Experian, Boa Vista/Equifax, Quod e SPC Brasil) vendem por contrato B2B, com preço por consulta negociado e sem tabela pública. A Serasa vende score e atributos "avulsos" via API, com segmento Varejo próprio para crediário e carnê, o que serve às óticas. Para começar rápido, dá para usar intermediários que revendem a consulta via API, como o Asaas com Serasa. A base legal é a **proteção do crédito (LGPD art. 7º, X)**, junto com a Lei 12.414/2011 alterada pela LC 166/2019, que tornou o Cadastro Positivo opt-out.
2. **SCR (Banco Central):** a consulta é restrita a instituições autorizadas pelo BCB e exige autorização prévia do cliente. **Uma empresa não financeira não consulta o SCR diretamente.** Na prática o acesso vem por uma IF parceira, ou pelo próprio cliente via Registrato.
3. **Open Finance:** uma não regulada só acessa os dados via **instituição receptora parceira**, como Pluggy, Belvo, Celcoin ou Klavi. **Risco regulatório alto em 2026.** O BC está revisando o "modelo de parceria", com conclusão esperada para dez/2026, e chegou a propor barrar dados transacionais para não reguladas e proibir o repasse a terceiros. Não convém fundar o produto apenas nisso.
4. **Financiamento imobiliário:** **não há API pública** de Caixa/SIOPI nem de financiamento imobiliário de Itaú, Bradesco, Santander ou BB para terceiros. O caminho viável é: (a) virar correspondente Caixa (CCA), com acesso ao SIOPI via login e e-CNPJ, sem API; ou (b) plugar em plataformas multibanco, como Loft/Credihome (portal do parceiro, WhatsApp e, historicamente, API e white-label) e Larya (portal de parceiros e comissão). Home equity sai por Loft, Creditas e CashMe.
5. **Pagamentos:** as APIs de cobrança (boleto híbrido, Pix e Pix Automático) de **Sicredi, Sicoob** (fortes em MT), BB, Itaú etc. são maduras. O **Pix Automático** está no ar desde 16/06/2025 e é obrigatório para todas as IFs desde jan/2026. É o substituto natural do carnê do crediário e das parcelas de obra. O **"Pix Parcelado" foi abandonado pelo BC em dez/2025.** O BaaS foi regulado pela Resolução Conjunta 16/2025, com adaptação até 31/12/2026.
6. **COAF:** a imobiliária **é sujeito obrigado** (Lei 9.613, art. 9º, X, e Resolução COFECI 1.336/2014). Isso implica política de PLD, cadastro e registro de toda transação a partir de R$ 100 mil, comunicação de pagamento em espécie a partir de R$ 100 mil em 24h, declaração de não ocorrência até 31/01 e guarda por 5 anos. A construtora/incorporadora também entra, por ser "promoção imobiliária". O SaaS deve ter isso embutido.
7. **Assinatura:** para **transferência e registro de imóvel a regra é a assinatura qualificada ICP-Brasil** (Lei 14.063, art. 5º, §2º, IV). O TJSP rejeitou DocuSign em 2025. As exceções são instituições do SFI/SFH (art. 17-A) e serviços da lista LSEC-RI do ONR, como e-Notariado. Para os demais contratos (proposta, reserva, crediário da ótica), a assinatura avançada de Clicksign/ZapSign/D4Sign basta.
8. **IA documental:** o Google Document AI **não tem processador pré-treinado para documentos brasileiros**. O Identity Proofing cobre só documentos dos EUA, e os parsers de Pay Slip e Bank Statement são só em inglês. Use **Custom Extractor / Layout Parser** (que suportam pt) ou **Gemini na Vertex (região southamerica-east1)** com extração por schema. Entre os OSS permissivos estão **PaddleOCR, docTR, Tesseract, Unstructured e pdfbox (Apache-2.0)**, **Docling (MIT)** e **pyHanko e node-signpdf (MIT)** para PAdES. O **Marker** tem código Apache, mas **os pesos são OpenRAIL-M modificado e restringem uso comercial** acima de US$ 5 mi. O **iText é AGPL**, e o **EU DSS é LGPL-2.1**.

---

## Achados com fonte

### 1. Bureaus de crédito e scores via API

**Serasa Experian**
- O produto "Score e Atributos via API" traz o Serasa Score 2.0 (0–1000), scores segmentados **Varejo** (cartão de loja e carnê) e **Fintech**, e um Score de Curto Prazo (3 meses). Os atributos incluem capacidade de pagamento, comprometimento de renda, pontualidade em fatura e restrições. Consome-se via API, lote ou string. A contratação é por especialista, telefone/WhatsApp ou loja Serasa Empreendedor, e há backtest gratuito **[alegação do fornecedor]**. Não há preço publicado: a cobrança é por informação, e o modelo "avulso" reduz o custo **[alegação do fornecedor]**. Os atributos combinam dados de bureau e "Positivo". O produto é voltado a crédito PF. [serasaexperian.com.br/solucoes/score-e-atributos-api](https://www.serasaexperian.com.br/solucoes/score-e-atributos-api)
- Relatórios de crédito via API (PF e PJ): [Pack GTM – Relatórios de Crédito via APIs (PDF)](https://www.serasaexperian.com.br/images-cms/wp-content/uploads/2024/06/Pack-GTM-Conteudo-e-Features-dos-Relatorios-de-Credito-via-APIs.pdf) · [Relatórios de crédito](https://www.serasaexperian.com.br/relatorios-credito)
- O consumidor pode **bloquear o acesso de empresas ao seu score** no app Serasa ([Tecnoblog](https://tecnoblog.net/noticias/serasa-permite-bloquear-acesso-de-empresas-ao-score-de-credito-de-cpf/)). A integração deve tratar o retorno "indisponível".
- **Revenda via intermediário:** o Asaas oferece consulta Serasa por API (CPF/CNPJ e UF), que devolve o relatório em PDF base64. Exige liberação pelo gerente de conta e não publica preço. [docs.asaas.com – carry out consultation](https://docs.asaas.com/reference/carry-out-consultation)

**Boa Vista (Equifax BoaVista)**
- A Equifax concluiu a compra da Boa Vista Serviços em 2023, a R$ 8,00 por ação, com EV de cerca de R$ 3,1 bi. A BVS virou subsidiária integral da Equifax do Brasil. [SEC – Form 425, ago/2023](https://www.sec.gov/Archives/edgar/data/33185/000119312523206191/d516369d425.htm)
- A "Equifax Boa Vista API SCPC" está no portal developer.equifax.com, com documentação mediante login e sandbox. O público declarado é IFs, bancos, fintechs e parceiros. [developer.equifax.com](https://developer.equifax.com/node/127908)

**Quod**
- O bureau foi criado por Bradesco, Caixa, BB, Santander e Itaú, e a LexisNexis entrou como minoritária em 2022. Os produtos são score comportamental PF, crédito PJ (limite sugerido e probabilidade de default), antifraude (incluindo base compartilhada de fraudes ligada a resolução do BC) e cobrança. A apresentação institucional não fala em API pública, e a contratação é comercial. [Apresentação institucional Quod 2025 (PDF)](https://www.quod.com.br/dist/files/apresentacao_institucional_2025_v2.pdf)

**SPC Brasil (CNDL)**
- O acesso costuma passar pelas **CDLs e associações comerciais locais**, com manuais "SPC Mix/Maxi" e planos por associado. Integradores ERP (ex.: ACBr) relatam consulta via webservice, mas **não achei portal público de API**. [Manual SPC Maxi – ACIL (PDF)](https://acil.com.br/wp-content/uploads/2023/08/MANUAL-NOVO-SPC-MAXI.pdf) · [Fórum ACBr – consulta SPC](https://www.projetoacbr.com.br/forum/topic/5440-consulta-de-spc-via-componente/)

**Regras (Cadastro Positivo / LGPD)**
- A LC 166/2019 tornou o Cadastro Positivo **opt-out**, com inclusão sem consentimento e direito de exclusão a qualquer tempo. A finalidade é análise de risco e concessão de crédito, venda a prazo e transações que impliquem risco ao consulente. A base LGPD é o art. 7º, X (proteção do crédito). A responsabilidade solidária entre banco de dados, fonte e consulente segue o CDC. A regulamentação é a Res. CMN 4.737 e a Circ. BCB 3.955. [Machado Meyer](https://www.machadomeyer.com.br/pt/inteligencia-juridica/publicacoes-ij/tecnologia/interface-entre-a-nova-lei-do-cadastro-positivo-e-a-lei-geral-de-protecao-de-dados) · [LC 166/2019 – Planalto](https://www.planalto.gov.br/%63%63%69%76%69%6C_03/leis/lcp/Lcp166.htm)

**SCR (Banco Central)**
- A Res. CMN 5.037/2022 consolidou as normas do SCR. Quem reporta são as instituições do SFN: bancos, cooperativas, SCD, SEP, financeiras, administradoras de consórcio etc. Garantidores não IF podem acessar dados das operações das quais participam **por meio de uma IF**. [Lefosse](https://lefosse.com/noticias/alerta/nova-resolucao-cmn-normas-scr/) · [Okai – Res. CMN 5.037](https://okai.com.br/documento/2022-09-29/resolucao-cmn-n-5-037)
- A consulta por outras instituições autorizadas pelo BCB **depende de autorização prévia do cliente**, conforme o modelo de termo usado por IFs. [Cora – termo de autorização SCR](https://www.cora.com.br/termos-autorizacao-consulta-scr/)

### 2. Open Finance como fonte de renda e despesa

- **Dados disponíveis:** a fase 2 cobre conta corrente, poupança, cartão de crédito e **operações de crédito**. A fase 4 trouxe investimentos, seguros/previdência, câmbio e credenciamento. [Sicredi – compartilhamento de dados](https://www.sicredi.com.br/site/blog/open-finance/entenda-o-compartilhamento-de-dados-do-open-finance/). O consentimento pode ir além de 12 meses, com renovação simplificada (Res. Conjunta 7/2023) ([Mayer Brown](https://www.mayerbrown.com/pt/insights/publications/2023/12/facilitating-data-sharing-in-open-finance-new-central-bank-resolution)).
- **Como uma não regulada acessa:** via contrato com uma **receptora** autorizada pelo BC, que faz KYC e due diligence e responde pelos dados. Esse modelo responde por mais de 20% dos mais de 180 mi de consentimentos. [Finsiders, jul/2026 (conteúdo patrocinado por Cumbuca, receptora)](https://finsidersbrasil.com.br/conteudo-de-marca/modelo-de-parcerias-a-hora-de-padronizar-o-que-ja-funciona/)
- **Risco regulatório (2025–2026):**
  - Nov/2025: o BC anunciou que vai "revisitar as regras de parcerias" no Open Finance. [Finsiders](https://finsidersbrasil.com.br/economia-open/banco-central-vai-regulamentar-parcerias-no-open-finance/)
  - Mar/2026: proposta de "instituição integradora" e "entidade parceira", com modelo 1x1x1 (um integrador, um parceiro, um consentimento) e **proibição de repasse a terceiros**. [Let's Money](https://www.letsmoney.com.br/noticias/bc-proibir-venda-dados-open-finance/)
  - Mai/2026: o setor relata que a proposta **barraria dados transacionais (extrato) a não reguladas**. A Res. Conjunta 14 subiu o capital mínimo de ITP de R$ 1 mi para R$ 17 mi. [Finsiders](https://finsidersbrasil.com.br/economia-open/regras-bc-open-finance-startups-fintechs)
  - Set/2026: revisão ainda **não publicada**, com conclusão esperada para dezembro. Havia 208,79 mi de consentimentos ativos em 31/07/2026. [Let's Money](https://www.letsmoney.com.br/noticias/banco-central-revisa-parcerias-dados-open-finance/)
- **Provedores:**
  - **Pluggy:** autorizada como ITP (IP) desde jun/2024 ([LatamFintech](https://www.latamfintech.co/articles/plataforma-de-open-banking-pluggy-recibe-la-licencia-de-iniciador-de-pagos-en-brasil)). Conecta-se ao Open Finance regulado e a fontes não reguladas, e oferece contas, transações, Pix, boletos, webhooks, SDKs e servidor MCP ([docs.pluggy.ai](https://docs.pluggy.ai/en)). A Série A foi de US$ 3,5 mi em ago/2026, com cerca de 500 clientes diretos **[alegação do fornecedor]** ([Finsiders](https://finsidersbrasil.com.br/?p=373070)).
  - **Belvo:** o produto de Open Finance regulado é voltado a instituições reguladas (S1–S5, SCD, IP) ([Belvo blog, 2022](https://belvo.com/blog/belvo-launches-official-open-finance-solution-regulated-institutions-brazil/)), e a empresa recebeu licença de ITP ([Belvo](https://belvo.com/blog/belvo-receives-license-to-initiate-payments-in-brazil/)). A oferta atual a não reguladas precisa ser confirmada.
  - **Celcoin:** BaaS e core banking com KYC, Pix (avulso, participante indireto e **Pix Automático**), boletos, cartões, crédito (cel_credit), Open Finance (cel_open) e antifraude. O sandbox se pede ao comercial com CNPJ, e a produção exige mTLS e IP liberado. [developers.celcoin.com.br](https://developers.celcoin.com.br/docs/obtendo-acesso-%C3%A0s-apis)

### 3. Financiamento imobiliário, construção, home equity e consórcio

- **Caixa – correspondente CCA / SIOPI:** o credenciamento exige contrato de correspondente com a Caixa, e-CNPJ e cadastro no SIOPI, que devolve login e senha. **A fonte não menciona API.** [Digitei, mai/2026](https://digitei.com/?p=222207). O Plano Empresário (apoio à produção para construtoras) está em [caixa.gov.br](https://www.caixa.gov.br/empresa/construcao-civil/plano-empresario-caixa/Paginas/default.aspx), que bloqueou a leitura automática.
- **Loft (com Credihome):**
  - Para imobiliárias: integração com Caixa, Itaú, Santander, Bradesco e outros. Simulação ilimitada em menos de 15s (WhatsApp e plataforma), Portal do Parceiro com acompanhamento e notificações, envio digital de documentos e Clube Loft (pontos por contrato) **[alegação do fornecedor]**. A página **não cita API**. [loft.com.br/para-imobiliarias/financiamento-imobiliario](https://loft.com.br/para-imobiliarias/financiamento-imobiliario/)
  - A Credihome (adquirida pela Loft) oferecia **API e white-label "powered by CrediHome"** a parceiros. [Finsiders, 2021/2025](https://finsidersbrasil.com.br/noticias-sobre-fintechs/com-a-compra-da-credihome-loft-avanca-mais-em-credito-imobiliario)
  - No 1º semestre de 2026, o home equity da Loft cresceu 150%. A empresa lançou uma plataforma de crédito para **incorporadoras** (repasse na entrega das chaves, unidades acima de R$ 600 mil, usada por Cyrela e Trinus). [Bloomberg Línea, ago/2026](https://www.bloomberglinea.com.br/startups/loft-entra-em-incorporadoras-e-fianca-pj-e-mira-aquisicao-apos-crescer-55-no-semestre/)
- **Larya:** correspondente bancário que compara mais de 10 bancos (Caixa, Itaú, Bradesco, Santander, BB, Inter, BRB). O programa de parceiros para corretores e imobiliárias tem comissão e painel em parceiros.larya.com.br. **Não há API pública citada.** [larya.com.br/llms-full.txt](https://larya.com.br/llms-full.txt)
- **Home equity:** Creditas ([parceiros](https://www.creditas.com/parceiros/assessorias-de-investimento), que comprou a Bcredi: [blog](https://www.creditas.com/blog/posts/creditas-anuncia-aquisicao-bcredi)) e CashMe, da Cyrela ([NeoFeed](https://neofeed.com.br/negocios/cashme-a-fintech-da-cyrela-dobra-de-tamanho-e-ja-mira-r-2-bilhoes/)). Segundo a Abecip, o mercado de home equity chegou a R$ 6,67 bi no 1º semestre de 2026 (+30,9%) ([Bloomberg Línea](https://www.bloomberglinea.com.br/startups/loft-entra-em-incorporadoras-e-fianca-pj-e-mira-aquisicao-apos-crescer-55-no-semestre/)).
- **Consórcio:** nenhuma API pública de administradora foi localizada. O setor está consolidando, com Embracon e CNP formando o 3º maior grupo em out/2026 ([Mercado&Consumo](https://mercadoeconsumo.com.br/04/10/2026/economia/embracon-e-cnp-concluem-operacao-que-forma-3o-maior-grupo-de-consorcios/amp/)). Imobiliárias operam consórcio próprio ou de parceiros ([Auxiliadora Predial](https://www.portaldofranchising.com.br/noticias/auxiliadora-predial-retoma-consorcios/)).

### 4. Pagamentos e APIs bancárias

- **Pix Automático:**
  - Lançado em 16/06/2025. Ficou obrigatório em out/2025 para débitos entre bancos de empresas sem autorização de débito automático, e para todas as IFs em jan/2026.
  - Com 1 ano, movimentava mais de R$ 1,2 bi por mês. Não há tarifa para empresa nem para cliente.
  - O pagador autoriza antes e pode cancelar até 23h59 do dia da cobrança. [Let's Money](https://www.letsmoney.com.br/noticias/pix-automatico-1-ano-1-bilhao-mes/)
  - O pagador é só PF. O recebedor precisa ter mais de 6 meses de atividade, e o banco checa a compatibilidade da atividade. [COAD](https://www.coad.com.br/home/noticias-detalhe/134097/pix-automatico-torna-se-obrigatorio)
- **Pix Parcelado:** o BC desistiu de regular e vetou o nome em 04/12/2025. [Contadores.cnt.br](https://contadores.cnt.br/projetos/25/noticias/empresariais/2025/12/05/apos-adiamentos-banco-central-desiste-de-regular-pix-parcelado.html)
- **Boleto + Pix Automático (BB):** lançado em abr/2026 e disponível **apenas para quem usa a API de cobrança do BB**. [Mercado&Consumo](https://mercadoeconsumo.com.br/28/04/2026/servicos/banco-do-brasil-lanca-boleto-com-pix-automatico-para-cobrancas-recorrentes/amp/)
- **Portais (verificados por HTTP em 21/10/2026):** [developers.sicoob.com.br](https://developers.sicoob.com.br/portal/) (200) · [developer.sicredi.com.br](https://developer.sicredi.com.br/api-portal/) (200) · [devportal.itau.com.br](https://devportal.itau.com.br/baas/) (200) · developers.bb.com.br (403 ao robô) · developer.santander.com.br (403 ao robô) · developers.bradesco.com.br (erro de TLS/proxy).
- **Sicredi:** o boleto híbrido (Bolecode) via API exige carteira de cobrança e credenciais de API. A baixa é automática para Pix ou boleto. [Omie – Sicredi Boleto+Pix](https://ajuda.omie.com.br/pt-BR/articles/16127924-configurando-a-integracao-com-o-sicredi-boleto-pix-via-api)
- **Sicoob:** app com Client ID e Secret no portal. Cancelamento ou prorrogação só 30 min após o registro. [Omie – Sicoob](https://ajuda.omie.com.br/pt-BR/articles/10149878-configurando-a-integracao-com-o-sicoob-boletos-via-api)
- **Cooperativas em MT:** cerca de 30% da população é associada (885 mil em 2021), com 18 cooperativas em 126 municípios. Em 40 deles a cooperativa é a única IF. [MundoCoop, 2022](https://mundocoop.com.br/acontece-no-setor/30-da-populacao-de-mt-esta-associada-a-uma-cooperativa-de-credito)
- **BaaS:** a Res. Conjunta 16/2025 (28/11/2025) tem vigência imediata, com adaptação de contratos até 31/12/2026. A prestadora deve aparecer ao cliente. [IstoÉ Dinheiro](https://istoedinheiro.com.br/bc-publica-regulamentacao-de-banking-as-a-service-baas) · Consulta Pública 108/2024 [Demarest](https://www.demarest.com.br/bc-abre-consulta-publica-para-proposta-de-regulamentacao-de-modelos-de-baas/)
- **Crediário e BNPL para ótica:** o Meu Crediário (Crediário Digital) assume 100% do risco, e o "Meu Crediário Garantido" foi lançado com foco em calçados, moda e **óticas**. O cliente paga por app (boleto ou Pix) e a tarifa pode ser dividida entre loja e cliente **[alegação do fornecedor]**. Não há API citada. [Finsiders, 2021/2025](https://finsidersbrasil.com.br/noticias-sobre-fintechs/fintech-meu-crediario-avanca-em-solucoes-tipo-buy-now-pay-later-o-crediario-digital-dos-varejistas/). Há crédito embarcado via QI Tech e Bettr ([FinTech Global, jun/2026](https://fintech.global/2026/06/29/qi-tech-and-bettr-launch-embedded-credit-partnership-in-brazil/)).

### 5. KYC, antifraude e PLD/COAF

- **Serpro Datavalid:** valida dados cadastrais PF e PJ e faz biometria facial 1:1 contra a base, incluindo a CNH. **Não devolve dados, só "match"**: percentual de similaridade e verdadeiro/falso. Não tem limite de volume, tem teste grátis e não publica preço. [Docs Datavalid](https://apidocs.datavalidp.estaleiro.serpro.gov.br/en/). Houve controvérsia: o MPDFT acusou o Serpro de uso indevido de dados da CNH ([Tecnoblog](https://tecnoblog.net/noticias/mpdft-acusa-serpro-usar-dados-cnh-sem-autorizacao/)).
- **Liveness:** a idwall obteve **iBeta nível 2** (ISO/IEC 30107-3) em ago/2024 **[alegação do fornecedor, divulgada pela imprensa]**. [CQCS](https://cqcs.com.br/noticia/idwall-ganha-certificacao-ibeta-2-e-se-torna-pioneira-no-brasil-em-prova-de-vida-digital/). Outros nomes são unico ([release](https://www.unico.io/releases/scaling-fintech-identity-unico-and-99pay-detail-how-they-secured-and-processed-25m-users-with-99-precision-at-febraban-sec)) e CAF – Combate à Fraude ([Baguete](https://www.baguete.com.br/noticias/combate-a-fraude-levanta-r-80-milhoes)). Como referência de preço internacional, a Didit cobra US$ 0,10 a 0,15 por liveness **[alegação do fornecedor]** ([Didit](https://didit.me/pt-BR/blog/top-biometric-liveness-verification-alternatives-2026/)).
- **PEP:** a lista oficial está no Portal da Transparência (CGU), e o dataset agregado no [OpenSanctions – PEPs](https://www.opensanctions.org/datasets/peps). Há nota técnica da CGU em [repositorio.cgu.gov.br](https://repositorio.cgu.gov.br/bitstream/1/44436/11/Nota_Tecnica_1778_2019.pdf).
- **COAF – imobiliárias e construtoras (Res. COFECI 1.336/2014, texto lido no PDF do COAF):** [gov.br/coaf (PDF)](https://www.gov.br/coaf/pt-br/centrais-de-conteudo/legislacao-e-normass/resolucao-cofeci-no-1-336-de-2014.pdf)
  - Alcance: atinge PF e PJ de **promoção imobiliária ou compra e venda de imóveis**, inclusive a venda de ativo próprio. Isso inclui a **construtora/incorporadora**.
  - Política de PLD/FT: deve ser formalizada quando a empresa tem mais de 10 funcionários, **ou** fatura R$ 1 mi ou mais por ano, **ou** faz 5 ou mais transações por mês.
  - Cadastro de clientes e intervenientes (inclusive cônjuges, procuradores e beneficiário final) com **PEP**, e registro da transação (matrícula, forma de pagamento, bancos e contas) a partir de **R$ 100 mil**.
  - Comunicação em **24h**, sem avisar o cliente, de pagamento ou recebimento **em espécie a partir de R$ 100 mil**. Há 12 hipóteses de suspeição, como valor divergente do ITBI, pagamento por terceiros e comprador que já foi dono do imóvel.
  - **Declaração de não ocorrência** até 31/01 ao COFECI/CRECI, guarda por **5 anos** e sanções do art. 12 da Lei 9.613.
- **Cartórios:** o Provimento CNJ 88/2019 foi incorporado ao Código Nacional de Normas (Prov. 149/2023) e alterado pelo **Prov. 161/2024**, em vigor desde 02/05/2024. O limite de comunicação obrigatória subiu de R$ 30 mil para R$ 100 mil, a comunicação passou a exigir justificativa e a não ocorrência virou anual (31/01). [Registro de Imóveis do Brasil](https://www.registrodeimoveis.org.br/provimento-que-qualifica-comunicacoes-ao-coaf)

### 6. Assinatura eletrônica

- **Imóveis:** a Lei 14.063/2020, art. 5º, §2º, IV, exige assinatura **qualificada** para transferência e registro de imóveis, e o §5º dá prevalência à qualificada.
  - O TJSP manteve a recusa de um contrato assinado no DocuSign (27/11/2025, Proc. 1117826-50.2025.8.26.0100). [CNB/SP](https://cnbsp.org.br/2025/12/01/dje-processo-n-1117826-50-2025-8-26-0100-tj-sp-mantem-obice-a-registro-de-contrato-de-locacao-eletronico-sem-assinatura-digital-qualificada-icp-brasil/) · [IRIB, abr/2026](https://www.irib.org.br/?p=159036)
  - Exceções: instituições do SFI/SFH e suas contrapartes podem usar assinatura avançada (art. 17-A, incluído pela Lei 14.620/2023). O Prov. CNJ 180/2024 regulou o art. 17 da Lei 6.015 e prevê a lista LSEC-RI do ONR com ICP, gov.br, e-Notariado e IdRC. [Migalhas (PDF, artigo de opinião)](https://migalhas.com.br/arquivos/2024/9/F1B6277C95F442_PROVIMENTO180DACNJ(002).pdf)
  - A ITN 02 do ONR (republicada em 05/11/2024) já lista o e-Notariado, mas **o gov.br seguia "em discussão"**. [Demarest](https://www.demarest.com.br/instrucao-tecnica-atualiza-norma-de-qualificacao-de-assinaturas-eletronicas/) · [ITN02 (PDF)](https://registradores.onr.org.br/Downloads/ITN02.pdf)
- **API de assinatura gov.br (ITI):** a documentação é voltada a "aplicações públicas integradas à Plataforma Gov.br" e assina hash SHA-256 em PKCS#7. **Não há confirmação de acesso para empresa privada.** [ITI](https://www.gov.br/iti/pt-br/assuntos/assinatura-eletronica-avancada) · [Roteiro de integração](https://manual-integracao-assinatura-eletronica.readthedocs.io/en/latest/)
- **Clicksign:** API de envelopes, webhooks com HMAC, sandbox, Clickflow (KYC) e coleções Postman. Preço sob consulta. [developers.clicksign.com](https://developers.clicksign.com/)
- **ZapSign:** a API vem nos planos Equipe (a partir de R$ 69,90/mês para 20 documentos, preços vistos em 07/09/2026) e Enterprise (a partir de R$ 500). A empresa é AC ICP-Brasil, mas isso "não torna toda assinatura qualificada" **[alegação do fornecedor]**. [zapsign llms.txt](https://www.zapsign.com.br/hubfs/llms.txt) · [docs.zapsign.com.br](https://docs.zapsign.com.br/)
- **D4Sign:** docs.d4sign.com.br deu erro 502 pelo proxy e não foi verificado.

### 7. IA documental

- **Google Document AI** ([lista de processadores](https://docs.cloud.google.com/document-ai/docs/processors-list)):
  - Custom Extractor (pt-BR para OCR, mas a extração **generativa só tem suporte oficial em inglês**)
  - Form Parser (200+ idiomas, incluindo pt)
  - Layout Parser (só regiões eu e us)
  - Identity Document Proofing (**só documentos dos EUA**)
  - Pay Slip e Bank Statement (**só inglês**, regiões eu e us)
  - Custom Classifier e Custom Splitter
  - **Não há processador para RG, CNH ou CNPJ brasileiros.** O Expense Parser v1.4 foi descontinuado em US e EU em 30/04/2025.
- **Vertex AI (Gemini):** a residência de dados em repouso fica na região escolhida. O endpoint regional mantém o processamento na jurisdição, e o endpoint global **não garante residência**. A disponibilidade de cada modelo em southamerica-east1 deve ser conferida no console, porque a tabela não renderizou na leitura. [Data residency](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/data-residency) · [Locations](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/locations)
- **OSS – licenças lidas do LICENSE em 21/10/2026:**

| Projeto | LICENSE (lido) | Observação |
|---|---|---|
| [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE) | Apache-2.0 | permissiva |
| [docTR](https://github.com/mindee/doctr/blob/main/LICENSE) | Apache-2.0 | permissiva |
| [Tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE) | Apache-2.0 | permissiva |
| [EasyOCR](https://github.com/JaidedAI/EasyOCR/blob/master/LICENSE) | Apache-2.0 | permissiva |
| [Docling](https://github.com/docling-project/docling/blob/main/LICENSE) | MIT | permissiva |
| [Unstructured](https://github.com/Unstructured-IO/unstructured/blob/main/LICENSE.md) | Apache-2.0 | permissiva |
| [Marker](https://github.com/datalab-to/marker/blob/master/LICENSE) | **código Apache-2.0**, pesos sob "AI Pubs Open Rail-M modificada" | o README diz que os pesos são grátis só para pesquisa, uso pessoal e startups com menos de US$ 5 mi de funding/receita. **Não é permissivo na prática.** A premissa "Marker GPL" está desatualizada. |
| [MinerU](https://github.com/opendatalab/MinerU/blob/master/LICENSE.md) | Apache-2.0 **com termos adicionais** | obriga a **atribuição visível em serviço online** e licença comercial acima de 100 mi MAU ou US$ 20 mi/mês |
| [OCRmyPDF](https://github.com/ocrmypdf/OCRmyPDF/blob/main/LICENSE) | MPL-2.0 | copyleft fraco, por arquivo |
| [Apache PDFBox](https://github.com/apache/pdfbox/blob/trunk/LICENSE.txt) | Apache-2.0 | permite assinatura PDF (baixo nível) |
| [pyHanko](https://github.com/MatthiasValvekens/pyHanko/blob/master/LICENSE) | MIT | PAdES (B-B a B-LTA), recomendado |
| [node-signpdf](https://github.com/vbuch/node-signpdf/blob/develop/LICENSE) | MIT | assinatura PDF em Node |
| [EU DSS (esig/dss)](https://github.com/esig/dss/blob/master/LICENSE) | LGPL-2.1 | não é permissivo, mas é usável como biblioteca |
| [OpenPDF](https://github.com/LibrePDF/OpenPDF/blob/master/LICENSE.md) | MPL-2.0 OR LGPL-2.1+ | copyleft fraco |
| [iText](https://github.com/itext/itext-java/blob/develop/LICENSE.md) | **AGPL / comercial** | evitar em SaaS fechado |

---

## Inferências

- **Arquitetura de crédito recomendada:** um motor próprio de política, com as entradas (bureau, Open Finance, documentos) como adaptadores trocáveis. Fica assim:
  - Bureau: Serasa Score Varejo e atributos, mais SPC via CDL local para as óticas, que costuma ser mais barato no varejo de cidade do interior.
  - Renda: documento (contracheque, IRPF, extrato) analisado por LLM.
  - Open Finance: complemento **opcional** via receptora, enquanto o BC não fecha a regra de parcerias.
  - Evitar dependência de dado transacional do Open Finance antes de dez/2026.
- **Crediário da ótica:** o carnê de boleto pode ser trocado por **boleto híbrido + Pix Automático** (Sicredi, Sicoob ou BB), o que reduz custo e inadimplência por esquecimento. A decisão estrutural é entre risco próprio (FIDC ou carteira própria, com score de bureau) e risco transferido (Meu Crediário ou crédito embarcado de SCD via BaaS sob a Res. Conj. 16/2025).
- **Dados de saúde:** a receita oftalmológica é **dado pessoal sensível** (LGPD art. 5º, II, e art. 11). O tratamento deve se apoiar em "tutela da saúde" ou execução de contrato com cautela, e a receita não deve entrar em modelos de crédito. Convém separar o armazenamento e o acesso.
- **Imobiliária:** o caminho mais realista para a "integração bancária" é **CCA Caixa (operação humana no SIOPI) + plataforma multibanco (Loft ou Larya) + home equity (Loft, Creditas ou CashMe)**. O SaaS orquestra o dossiê de documentos, o checklist por banco, o status (manual ou via portal) e a comissão. Uma API real de proposta só sai por contrato comercial (por exemplo, a API legada da Credihome).
- **Construtora:** o repasse na entrega das chaves e o apoio à produção (Caixa e Plano Empresário) são processos de agência. O SaaS deve gerar o dossiê do empreendimento e controlar as medições. A plataforma de incorporadoras da Loft mira imóveis acima de R$ 600 mil, o que provavelmente não serve a MCMV.
- **COAF como feature:** um módulo PLD (cadastro com PEP via OpenSanctions/CGU, gatilhos de R$ 100 mil e de espécie, checagem de divergência com o ITBI, lembrete de não ocorrência em janeiro) é diferencial competitivo e obrigação do cliente. O mesmo cadastro alimenta o KYC do crédito.
- **Assinatura:** um fluxo híbrido funciona melhor. Use assinatura avançada (Clicksign ou ZapSign) para proposta, reserva, locação sem registro e crediário. Use ICP-Brasil (certificado A1/A3 ou nuvem) ou e-Notariado para o que vai a registro. Para assinar documentos da própria empresa, use **pyHanko (MIT)** com certificado A1.
- **Document AI:** com Gemini via Vertex na região de São Paulo e saída estruturada por schema JSON (matrícula, contracheque, IRPF, extrato, certidões, contrato social, receita), apoiado em Docling ou PaddleOCR para pré-processamento local ou fallback, dá para evitar o Document AI, que não tem nada pré-treinado para BR. A validação cruzada fica com Datavalid (dados do RG/CNH × CPF) e com a Receita/CNPJ.

## Lacunas

- **Preços:** nenhum bureau (Serasa, Boa Vista, Quod, SPC) nem o Serpro Datavalid publica tabela. Fica a pedir cotação, incluindo Datavalid PF básico, biometria e CNH.
- **Texto literal dos artigos da Res. CMN 5.037** sobre consulta e autorização: não li o PDF do BCB, só resumos e o termo da Cora.
- **Status final da regra de Open Finance para parceiros:** prevista para dez/2026 e não publicada em 21/10/2026. Belvo e Celcoin para não reguladas: confirmar com o comercial.
- **APIs de crédito imobiliário dos bancos privados** (Itaú, Bradesco, Santander, BB): nada público encontrado, e os portais BB, Santander e Bradesco não abriram pelo proxy. Confirmar se existem APIs de parceria sob NDA. A **API atual da Loft/Credihome** também não está confirmada em 2026.
- **Consórcio:** nenhuma API de administradora (Embracon, Porto, Rodobens, Ademicon, Sicredi Consórcios) foi localizada.
- **D4Sign** não foi verificado (erro 502). O acesso privado à API de assinatura gov.br não está confirmado.
- **Disponibilidade dos modelos Gemini em southamerica-east1:** a tabela não renderizou e precisa ser checada no console.
- **SPC Brasil:** falta confirmar se existe um portal de API nacional ou só o acesso via CDL.
- **Resolução COFECI:** não encontrei norma que substitua a 1.336/2014. Vale verificar se o COAF/COFECI editou atualização em 2025–2026, por exemplo para incluir Pix nas hipóteses.
- **Lei 12.414 (texto consolidado no Planalto):** o download falhou. As regras de consulta ao score e de histórico detalhado (consentimento para o histórico) não foram conferidas no texto da lei.
