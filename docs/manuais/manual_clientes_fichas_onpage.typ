// =============================================================================
// MANUAL PERICIAL E OPERACIONAL: CADASTRO DE CLIENTES, FLUXO DO CRM,
// CATALOGAÇÃO DE FICHAS E GUIA DA FICHA ONPAGE (ONE-PAGER A4)
// Plataforma Guimarães Negócios Imobiliários & Kytto ERP
// Padrão ABNT NBR 14724 / NBR 6024 / NBR 6028
// =============================================================================

#set document(
  title: "Manual de Cadastro de Clientes, Fluxo do CRM, Matriz de Fichas e Ficha Onpage Executiva",
  author: "Diretoria de Tecnologia & Compliance - Guimarães Imóveis & Kytto ERP",
  date: auto,
)

#set page(
  paper: "a4",
  margin: (top: 3cm, bottom: 2cm, left: 3cm, right: 2cm),
  header: context {
    let page_num = counter(page).get().first()
    if page_num >= 4 {
      align(right, text(size: 8.5pt, fill: rgb("#64748B"), font: "Liberation Sans")[
        *GUIMARÃES & KYTTO ERP* | Cadastro de Clientes, CRM, Fichas & Onpage #h(1fr) #page_num
      ])
    }
  },
  footer: context {
    let page_num = counter(page).get().first()
    if page_num >= 4 {
      align(center, text(size: 8.5pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
        Guimarães Negócios Imobiliários Ltda • CRECI J 6949 • Tangará da Serra - MT
      ])
    }
  }
)

#set text(
  font: "Liberation Sans",
  size: 11pt,
  lang: "pt",
  region: "BR",
  hyphenate: false,
)

#set par(
  justify: true,
  leading: 0.8em,
  first-line-indent: 1.25cm,
)

#let caixa_alerta(titulo, corpo, cor: rgb("#dc2626")) = {
  rect(
    width: 100%,
    stroke: 1pt + cor,
    radius: 4pt,
    fill: cor.lighten(94%),
    inset: 10pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: cor, size: 10pt)[#titulo]
    #v(1mm)
    #text(fill: rgb("#1e293b"), size: 9pt)[#corpo]
  ]
}

#let link_box(url) = {
  rect(
    width: 100%,
    stroke: 0.5pt + rgb("#2563eb"),
    radius: 4pt,
    fill: rgb("#eff6ff"),
    inset: 6pt,
  )[
    #align(center)[
      #text(fill: rgb("#1d4ed8"), weight: "bold", size: 9pt)[🌐 Link direto de acesso: ]
      #link(url)[#text(fill: rgb("#1d4ed8"), size: 9pt)[#url]]
    ]
  ]
}

#let botao_interface(cor, rotulo) = {
  box(
    fill: cor,
    radius: 3pt,
    inset: (x: 5pt, y: 3pt),
    baseline: 20%,
  )[#text(fill: white, weight: "bold", size: 8pt)[#rotulo]]
}

// -----------------------------------------------------------------------------
// CAPA OFICIAL (ABNT NBR 14724)
// -----------------------------------------------------------------------------
#page(header: none, footer: none)[
  #align(center)[
    #v(1cm)
    #text(size: 13pt, weight: "bold", fill: rgb("#0f172a"))[
      GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA\
      KYTTO PLATAFORMA DE GESTÃO INTEGRADA ERP\
      CRECI J 6949 • TANGARÁ DA SERRA - MT
    ]

    #v(4cm)
    #rect(width: 100%, fill: rgb("#0f172a"), radius: 6pt, inset: 18pt)[
      #text(size: 18pt, weight: "bold", fill: white)[
        MANUAL PERICIAL DO CLIENTE 360, FLUXO DO CRM, MATRIZ DE FICHAS E FICHA ONPAGE EXECUTIVA
      ]
      #v(3mm)
      #text(size: 11pt, fill: rgb("#94a3b8"))[
        Guia Técnico e Operacional de Governança de Cadastros, Automação do Funil Imobiliário, Catalogação das 7 Modalidades de Fichas e Operação da Ficha Onpage (One-Pager A4) com Envio para WhatsApp
      ]
    ]

    #v(5cm)
    #align(right)[
      #block(width: 9.5cm)[
        #set text(size: 9.5pt, fill: rgb("#334155"))
        #set par(justify: true, first-line-indent: 0cm, leading: 0.65em)
        Documento técnico e normativo elaborado para orientar diretores, corretores, analistas de crédito (Corban) e operadores do ecossistema Guimarães Imóveis e Kytto ERP na utilização das ferramentas de relacionamento com o cliente, gestão de esteira de vendas e geração de documentos executivos em conformidade com a LGPD e as normas ABNT.
      ]
    ]

    #v(3cm)
    #text(size: 10pt, weight: "bold", fill: rgb("#0f172a"))[
      TANGARÁ DA SERRA - MT\
      2026
    ]
  ]
]

// -----------------------------------------------------------------------------
// FOLHA DE ROSTO
// -----------------------------------------------------------------------------
#page(header: none, footer: none)[
  #align(center)[
    #v(1.5cm)
    #text(size: 12pt, weight: "bold", fill: rgb("#0f172a"))[
      RODRIGO RIBEIRO GONÇALVES\
      DIRETORIA DE TECNOLOGIA & COMPLIANCE
    ]

    #v(4.5cm)
    #text(size: 15pt, weight: "bold", fill: rgb("#0f172a"))[
      MANUAL PERICIAL DO CLIENTE 360, FLUXO DO CRM, MATRIZ DE FICHAS E FICHA ONPAGE EXECUTIVA
    ]
    #v(3mm)
    #text(size: 10.5pt, style: "italic", fill: rgb("#334155"))[
      Versão de Produção 2026.3.0 · Commit de Homologação 38f81ca4
    ]

    #v(4.5cm)
    #align(right)[
      #block(width: 9.5cm)[
        #set text(size: 9.5pt, fill: rgb("#334155"))
        #set par(justify: true, first-line-indent: 0cm, leading: 0.65em)
        Trabalho técnico descritivo submetido à Diretoria Executiva da Guimarães Imóveis e do Kytto ERP como especificação oficial do módulo de Pessoas, Gestão Comercial e Ferramentas de Fechamento Ágil.
      ]
    ]

    #v(4cm)
    #text(size: 10pt, weight: "bold", fill: rgb("#0f172a"))[
      TANGARÁ DA SERRA - MT\
      2026
    ]
  ]
]

// -----------------------------------------------------------------------------
// SUMÁRIO EXECUTIVO
// -----------------------------------------------------------------------------
#page[
  #text(size: 16pt, weight: "bold", fill: rgb("#0f172a"))[SUMÁRIO]
  #v(5mm)

  #set par(first-line-indent: 0cm, leading: 0.9em)
  #text(weight: "bold")[1. ARQUITETURA DO CADASTRO DE CLIENTES 360 E GOVERNANÇA LGPD] #box(width: 1fr, repeat[.]) 4\
  #h(0.5cm) 1.1. Unificação de Identidade e Prevenção de Duplicidade (Motor Fonético) #box(width: 1fr, repeat[.]) 4\
  #h(0.5cm) 1.2. Governança de Consentimento e Conformidade com a LGPD (Lei 13.709/2018) #box(width: 1fr, repeat[.]) 4\
  #h(0.5cm) 1.3. Visão Unificada no Painel do Cliente 360 #box(width: 1fr, repeat[.]) 5\
  #v(2mm)
  #text(weight: "bold")[2. O FLUXO OPERACIONAL COMPLETO DO CRM (DA CAPTAÇÃO AO FECHAMENTO)] #box(width: 1fr, repeat[.]) 6\
  #h(0.5cm) 2.1. As 8 Etapas da Jornada do Comprador e Locatário #box(width: 1fr, repeat[.]) 6\
  #h(0.5cm) 2.2. Gestão de Demandas Ativas e Ficha de Oportunidades #box(width: 1fr, repeat[.]) 7\
  #v(2mm)
  #text(weight: "bold")[3. MATRIZ DE TODAS AS FICHAS GERADAS NO ECOSSISTEMA IMOBILIÁRIO] #box(width: 1fr, repeat[.]) 8\
  #h(0.5cm) 3.1. Catalogação das 7 Modalidades de Fichas Operacionais #box(width: 1fr, repeat[.]) 8\
  #h(0.5cm) 3.2. Validade Jurídica e Rastreabilidade Documental #box(width: 1fr, repeat[.]) 9\
  #v(2mm)
  #text(weight: "bold")[4. A NOVA FICHA ONPAGE EXECUTIVA (ONE-PAGER A4) E ENVIO RÁPIDO] #box(width: 1fr, repeat[.]) 10\
  #h(0.5cm) 4.1. Anatomia da Folha Executiva em Página Única #box(width: 1fr, repeat[.]) 10\
  #h(0.5cm) 4.2. Como Utilizar a Ficha Onpage na Rotina Diária #box(width: 1fr, repeat[.]) 11\
  #h(0.5cm) 4.3. Disparo Ágil para WhatsApp e Impressão Limpa em PDF #box(width: 1fr, repeat[.]) 12\
  #v(2mm)
  #text(weight: "bold")[5. PRÉ-CADASTRO INTELIGENTE COM OCR E MESA DE CRÉDITO CORBAN] #box(width: 1fr, repeat[.]) 13\
  #h(0.5cm) 5.1. Operação do Pré-Cadastro com OCR em Documentos Físicos #box(width: 1fr, repeat[.]) 13\
  #h(0.5cm) 5.2. Análise de Renda por Extrato Bancário OFX (Sem Retenção LGPD) #box(width: 1fr, repeat[.]) 13\
  #h(0.5cm) 5.3. Linha do Tempo e Trilha de Eventos Auditável #box(width: 1fr, repeat[.]) 14\
  #v(2mm)
  #text(weight: "bold")[6. CONCLUSÃO E MATRIZ DE RASTREABILIDADE TÉCNICA] #box(width: 1fr, repeat[.]) 15\
]

// -----------------------------------------------------------------------------
// CAPÍTULO 1: ARQUITETURA DO CADASTRO DE CLIENTES 360
// -----------------------------------------------------------------------------
= 1. ARQUITETURA DO CADASTRO DE CLIENTES 360 E GOVERNANÇA LGPD

A gestão de pessoas e clientes no ecossistema *Guimarães & Kytto ERP* foi desenhada sob o conceito de *Cadastro Único Descentralizado*. Um mesmo indivíduo pode manter relacionamentos simultâneos ou sequenciais com diferentes unidades do grupo corporativo:
- Como comprador de lote ou residência na *Guimarães Imóveis*;
- Como tomador de obra de construção a preço fechado na *Construtora Guimarães*;
- Como cliente consumidor na rede de *Óticas* do grupo familiar.

#align(center)[
  #image("assets/cliente_01_lista_360.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 1: Lista Unificada de Clientes 360 no Painel Kytto ERP com Indicadores e Tags das Empresas.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360")

== 1.1. Unificação de Identidade e Prevenção de Duplicidade (Motor Fonético)
Para evitar que o mesmo cliente receba contatos concorrentes de diferentes corretores ou tenha cadastros redundantes:
1. O sistema utiliza o número do documento oficial (*CPF* para Pessoa Física ou *CNPJ* para Pessoa Jurídica) como âncora canônica única;
2. Quando o lead ingressa via WhatsApp ou formulário sem informar o CPF, o motor de unificação executa busca fonética fonetizada pelo algoritmo *Metaphone PT-BR* cruzando nome aproximado e número de celular E.164 (`+55 65 9XXXX-XXXX`);
3. Havendo suspeita de duplicidade, o sistema envia o registro para a *Fila de Revisão Cadastral* (`/plataforma/cliente-360/revisao`), permitindo a fusão (*merge*) com um clique, preservando todo o histórico prévio.

== 1.2. Governança de Consentimento e Conformidade com a LGPD
Conforme estipulado pelo Marco Legal da Proteção de Dados (Lei 13.709/2018):
- *Bases Legais Parametrizadas:* Cada registro armazena a finalidade específica do tratamento dos dados: *Execução de Contrato*, *Consentimento Expresso* ou *Legítimo Interesse*;
- *Mascaramento por Perfil:* Usuários operacionais sem permissão de diretoria visualizam CPF e telefones com máscara de segurança (`042.***.***-25`);
- *Trilha de Auditoria Inviolável:* Cada consulta aos dados completos do cliente gera um registro em banco de dados contendo IP, carimbo temporal milissegundo e matrícula do usuário solicitante.

#pagebreak()

== 1.3. Visão Unificada no Painel do Cliente 360
Ao selecionar um cliente na lista corporativa, o corretor ou gerente é direcionado ao perfil completo da pessoa. Nessa tela, todas as dimensões de relacionamento são exibidas de forma clara e estruturada.

#align(center)[
  #image("assets/cliente_02_perfil_360.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 2: Perfil 360 do Cliente com Dados Cadastrais, Identidades, Score de Qualidade e Atalho Onpage.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360/:id")

O cabeçalho do perfil disponibiliza as seguintes informações vitais para o operador:
- *Nome Civil e Tipo Jurídico:* Pessoa Física (PF) ou Jurídica (PJ), com indicador de status cadastral ativo;
- *Score de Qualidade Cadastral:* Indicador percentual (ex.: 96% Ouro) que mensura a completude dos dados (endereço, documentação civil, contatos confirmados e renda comprovada);
- *Segmentação Comercial:* Tags automáticas baseadas em regras de negócio (ex.: "Produtor Rural / Agronegócio", "Comprador Alto Padrão");
- *Botão de Acesso Rápido:* Botão azul destacado #botao_interface(rgb("#2563eb"), "📄 Abrir Ficha Onpage Executiva (1 Página A4)") que posiciona o operador diretamente no resumo condensado de fechamento.

#pagebreak()

// -----------------------------------------------------------------------------
// CAPÍTULO 2: O FLUXO OPERACIONAL COMPLETO DO CRM
// -----------------------------------------------------------------------------
= 2. O FLUXO OPERACIONAL COMPLETO DO CRM (DA CAPTAÇÃO AO FECHAMENTO)

O ciclo de vida comercial do cliente na plataforma foi estruturado em uma esteira de 8 etapas padronizadas, eliminando gargalos e garantindo que nenhum contato seja esquecido.

== 2.1. As 8 Etapas da Jornada do Comprador e Locatário

1. *Etapa 1 - Captação Multicanal:* O interessado entra em contato por WhatsApp (via WAHA integrado), formulário do site, portal parceiro (Zap/VivaReal/Imovelweb) ou visita espontânea ao plantão de vendas;
2. *Etapa 2 - Triagem e Qualificação Automática (IA Guimaraes):* A inteligência artificial acolhe o lead, identifica o interesse (compra, locação ou construção), colhe a faixa de renda aproximada e valida o número de WhatsApp;
3. *Etapa 3 - Distribuição na Roleta de Corretores:* O lead é encaminhado ao corretor da vez conforme a escala de plantão ativa (`/plataforma/roleta-leads`), respeitando o horário de expediente e a especialidade do profissional;
4. *Etapa 4 - Diagnóstico de Demanda e Atendimento:* O corretor registra os requisitos de compra (bairro desejado em Tangará da Serra, número de suítes, vagas, piscina e orçamento máximo) na aba *Ficha e oportunidades*;
5. *Etapa 5 - Roteiro de Visitas e Apresentação:* O corretor agenda as visitas presenciais utilizando o Roteiro Otimizado Georreferenciado (`/plataforma/roteiro-visitas`), apresentando previamente os Tours Virtuais em Vídeo 3D do imóvel;
6. *Etapa 6 - Mesa de Crédito Imobiliário (Mesa Corban):* Coleta de extrato OFX para cálculo de capacidade de financiamento sem dependência de birôs externos, cruzando enquadramentos de Caixa, Sicredi e Banco do Brasil;
7. *Etapa 7 - Proposta Comercial e Fechamento:* Formalização de proposta vinculante com valor de entrada, cronograma de parcelas e geração do termo com assinatura eletrônica e hash SHA-256;
8. *Etapa 8 - Pós-Venda e Integração com ERP Resolve:* Após o aceite, o contrato é gerado e o cliente passa a contar com suporte de reformas, manutenção preventiva e assistência técnica no app Resolve Serviços.

#pagebreak()

== 2.2. Gestão de Demandas Ativas e Ficha de Oportunidades

A aba *Ficha e oportunidades* concentra todos os negócios em andamento de um determinado cliente, permitindo acompanhar o histórico de visitas, propostas enviadas e pendências de atendimento.

#align(center)[
  #image("assets/cliente_04_ficha_oportunidades.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 3: Gestão de Demandas Ativas e Ficha de Oportunidades do CRM no Perfil do Cliente.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360/:id?aba=ficha")

Na tela de oportunidades, o sistema destaca:
- *Origem do Atendimento:* Registro de onde o cliente ingressou (site da Guimarães, indicação de parceiro, WhatsApp do plantão);
- *Demandas Imobiliárias:* Registro específico se o interesse é por casas térreas em condomínio fechado, sobrados de alto padrão ou áreas rurais de Tangará da Serra;
- *Vínculo de Atendimento:* Identificação do corretor credenciado responsável pelo acompanhamento e data do último contato realizado;
- *SLA de Retorno:* Alerta visual indicando se o lead está aguardando retorno há mais de 24 horas, acionando notificações automáticas para a gerência de vendas.

#pagebreak()

// -----------------------------------------------------------------------------
// CAPÍTULO 3: MATRIZ DE TODAS AS FICHAS GERADAS
// -----------------------------------------------------------------------------
= 3. MATRIZ DE TODAS AS FICHAS GERADAS NO ECOSSISTEMA IMOBILIÁRIO

A plataforma Guimarães & Kytto ERP dispõe de *7 modalidades distintas de fichas técnicas e operacionais*, cada qual desenhada para um público e finalidade específica:

#table(
  columns: (0.6fr, 1.8fr, 1.2fr, 2.4fr),
  fill: (x, y) => if y == 0 { rgb("#0f172a") } else if calc.even(y) { rgb("#f8fafc") } else { white },
  stroke: (x, y) => if y == 0 { none } else { 0.5pt + rgb("#cbd5e1") },
  inset: 6pt,
  align: (col, row) => if row == 0 { center + horizon } else if col == 0 { center + horizon } else { left + horizon },
  
  [#text(weight: "bold", fill: white, size: 8.5pt)[Nº]],
  [#text(weight: "bold", fill: white, size: 8.5pt)[Nome da Ficha]],
  [#text(weight: "bold", fill: white, size: 8.5pt)[Formato / Canal]],
  [#text(weight: "bold", fill: white, size: 8.5pt)[Finalidade e Conteúdo Principal]],

  [#text(weight: "bold")[1]],
  [*Ficha Cadastral Cliente 360*],
  [Tela Web / API / JSON],
  [Cadastro unificado do titular (PF/PJ), dados de contato, empresas do grupo, linha do tempo e consentimentos LGPD.],

  [#text(weight: "bold")[2]],
  [*Ficha de Demanda & Oportunidade*],
  [Painel CRM / Interativo],
  [Registro de critérios de busca (tipologia, bairros de Tangará da Serra, número de vagas e teto de investimento).],

  [#text(weight: "bold")[3]],
  [*Ficha de Captação Imobiliária*],
  [A4 Impresso / PDF Assinado],
  [Autorização de intermediação com dados da matrícula, habite-se, UCs Energisa/SAMAE, inventário de chaves e comissão pactuada.],

  [#text(weight: "bold")[4]],
  [*Ficha Dossiê de Crédito (Corban)*],
  [Mesa Corban / PDF Técnico],
  [Raio-X de capacidade financeira: renda apurada por extrato OFX, 5 Cs do crédito, certidões TCU/MTE e simulação multi-bancos.],

  [#text(weight: "bold")[5]],
  [*Ficha de Proposta Comercial*],
  [PDF com Hash SHA-256],
  [Termo formal de oferta com valor, sinal, entrada parcelada, saldo financiado, prazo de validade e aceite formal das partes.],

  [#text(weight: "bold")[6]],
  [*Ficha de Vistoria de Locação*],
  [App Móvel / Laudo PDF],
  [Laudo pericial com checklist cômodo a cômodo, fotos carimbadas com hora/GPS, teste de instalações elétricas/hidráulicas.],

  [#text(weight: "bold")[7]],
  [*Ficha Onpage Executiva*],
  [1 Página A4 / WhatsApp],
  [Resumo condensado em página única contendo score, capacidade de compra, imóveis compatíveis e plano de ação imediato.],
)

#v(4mm)
#caixa_alerta("Conformidade & LGPD: Validade Jurídica de Documentos", [
  Todas as fichas de proposta, captação e vistorias geradas pelo sistema contam com carimbo de integridade SHA-256 e assinatura digital qualificada, atendendo integralmente à Medida Provisória 2.200-2/2001 e à Lei 14.063/2020.
], cor: rgb("#d97706"))

#pagebreak()

// -----------------------------------------------------------------------------
// CAPÍTULO 4: A NOVA FICHA ONPAGE EXECUTIVA (ONE-PAGER A4)
// -----------------------------------------------------------------------------
= 4. A NOVA FICHA ONPAGE EXECUTIVA (ONE-PAGER A4) E ENVIO RÁPIDO

A *Ficha Onpage do Cliente* foi concebida para atender à demanda da diretoria e dos corretores por um instrumento de *decisão imediata*. Relatórios cadastrais tradicionais costumam estender-se por 8 a 15 páginas, dispersando a atenção dos negociadores.

#align(center)[
  #image("assets/cliente_03_ficha_onpage_executiva.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 4: Painel do Cliente com a Nova Aba "📄 Ficha Onpage (1 Pág)" Ativa e Ações de Disparo.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360/:id?aba=onpage")

== 4.1. Anatomia da Folha Executiva em Página Única
A folha da Ficha Onpage concentra, com diagramação rigorosa e sem excessos visuais, os seguintes blocos vitais:
1. *Cabeçalho Institucional Oficial:* Identificação da Construtora e Imobiliária Guimarães, Kytto ERP, registro profissional CRECI J 6949 e data oficial de emissão;
2. *Grade de Métricas Rápidas:*
   - *Score de Qualidade:* Percentual de confiabilidade cadastral (ex.: 96% Ouro);
   - *Capacidade de Crédito:* Limite estimado de financiamento calculado com base no extrato OFX (ex.: R\$ 787.500,00);
   - *Renda Mensal Apurada:* Renda recorrente líquida validada (ex.: R\$ 22.500,00);
   - *Status no Funil:* Temperatura do lead e prontidão para fechamento.

#pagebreak()

#align(center)[
  #image("assets/cliente_03_ficha_onpage_folha.png", width: 88%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 5: Folha da Ficha Onpage Executiva Diagramada em Página Única A4.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Módulo de Ficha Onpage Kytto ERP (2026).]
]

3. *Seção 1 (Identificação Civil & Contatos):* Nome civil, CPF/CNPJ com segurança, telefones com links clicáveis de chamada/WhatsApp, e-mail institucional e segmentação de mercado;
4. *Seção 2 (Diagnóstico Corban & Certidões):* Resumo do enquadramento bancário Caixa, Sicredi MT e Banco do Brasil, com atestado de regularidade perante a Receita Federal e listas restritivas (TCU e Lista Suja MTE);
5. *Seção 3 (Demanda Ativa & Imóveis Compatíveis):* Tabela com os 3 principais imóveis do catálogo de Tangará da Serra que atendem rigorosamente aos critérios do cliente (códigos `CA2660`, `SB1840`, `CA2150` com percentuais de match de 96%, 92% e 88%);
6. *Seção 4 (Próxima Ação & SLA de Atendimento):* Definição clara do plano de ação imediato com prazo estipulado (ex.: "Enviar vídeo 3D da casa CA2660 e agendar visita presencial acompanhada").

#pagebreak()

== 4.2. Como Utilizar a Ficha Onpage na Rotina Diária
Para operar o recurso:
1. Acesse o perfil do cliente no menu *Cliente 360* (`/plataforma/cliente-360/:id`);
2. Clique no botão azul no topo do perfil: #botao_interface(rgb("#2563eb"), "📄 Abrir Ficha Onpage Executiva (1 Página A4)") ou clique na aba #botao_interface(rgb("#0284c7"), "📄 Ficha Onpage (1 Pág)");
3. O sistema carregará a folha em formato One-Page;
4. *Para Enviar no WhatsApp:* Clique no botão verde #botao_interface(rgb("#059669"), "Copiar p/ WhatsApp"). O sistema copia para a área de transferência um texto executivo perfeitamente formatado com quebras e tópicos; abra a conversa do gerente ou do corretor e cole a mensagem com `Ctrl + V`;
5. *Para Imprimir ou Salvar em PDF:* Clique no botão azul #botao_interface(rgb("#2563eb"), "Imprimir A4 / PDF"). A folha está configurada com CSS `@media print` para caber em *uma única folha A4*, omitindo automaticamente cabeçalhos e menus do navegador.

== 4.3. Disparo Ágil para WhatsApp e Mensagem Executiva Formatada
Ao clicar em #botao_interface(rgb("#059669"), "Copiar p/ WhatsApp"), o sistema gera e copia a seguinte estrutura:

```text
*RESUMO EXECUTIVO DO CLIENTE · GUIMARÃES IMÓVEIS*
📋 *Nome:* Marcos Vinicius de Almeida
🆔 *ID:* c1a2b3c4 | *Tipo:* Pessoa Física
📞 *Telefone:* (65) 99652-8811
✉️ *E-mail:* marcos.almeida@agro.com.br
📍 *Localização:* Tangará da Serra - MT
💰 *Renda Estimada:* R$ 22.500,00
🏦 *Capacidade Financiamento:* ~R$ 787.500,00
⭐ *Qualidade do Cadastro:* 96% (Ouro)
🎯 *Segmento:* Produtor Rural / Agronegócio
📅 *Emitido em:* 26/11/2026 via Plataforma Guimarães & Kytto ERP
```

Essa mensagem permite que um gerente de vendas ou diretor receba o raio-X completo do cliente diretamente em seu smartphone, autorizando condições especiais de desconto ou entrada parcelada em menos de 10 segundos.

#pagebreak()

// -----------------------------------------------------------------------------
// CAPÍTULO 5: PRÉ-CADASTRO INTELIGENTE E CRÉDITO CORBAN
// -----------------------------------------------------------------------------
= 5. PRÉ-CADASTRO INTELIGENTE COM OCR E MESA DE CRÉDITO CORBAN

O ecossistema proporciona velocidade operacional aliando inteligência computacional de visão com análise bancária avançada.

== 5.1. Operação do Pré-Cadastro com OCR em Documentos Físicos
Quando o cliente apresenta sua CNH ou RG físico na recepção ou no estande de vendas:
1. Acesse a rota `/plataforma/cliente-360/pre-cadastros` e clique em *Cadastrar cliente / interessado*;
2. Abra a seção retrátil *Preencher com documento (opcional)*;
3. Clique em *Fotografar identificação do cliente* ou selecione o arquivo PDF/foto na memória;
4. O Web Worker local executa o reconhecimento óptico de caracteres em milissegundos;
5. O sistema exibe o painel de *Revisão de Importação*, destacando em verde os dados extraídos com sucesso;
6. O operador clica em *Aplicar dados conferidos do cliente* e confirma o salvamento.

== 5.2. Análise de Renda por Extrato Bancário OFX (Sem Retenção LGPD)
Na aba *Crédito Imobiliário (Corban)* do perfil do cliente:

#align(center)[
  #image("assets/cliente_05_credito_corban.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 6: Análise de Crédito Imobiliário Corban e Enquadramento Bancário Multi-Instituições.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Módulo Corban Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360/:id?aba=credito")

- O analista importa o extrato gerado pelo Internet Banking do cliente em formato padrão `.ofx`;
- O motor de inteligência financeira calcula: *Renda recorrente líquida mensal*; Regularidade de depósitos e sazonalidade agrícola (produtores rurais de Tangará da Serra); *Comprometimento com parcelas de empréstimos anteriores*; Histórico de juros de cheque especial e devoluções de cheques;
- O arquivo `.ofx` é processado em memória e sumariamente descartado, gravando-se no dossiê apenas os indicadores estatísticos consolidados, garantindo conformidade absoluta com as diretrizes da ANPD.

#pagebreak()

== 5.3. Linha do Tempo e Trilha de Eventos Auditável
Na aba *Linha do tempo*, cada interação do cliente com a imobiliária ou construtora fica perpetuamente registrada com data, hora e responsável:
- *Cadastro Inicial:* Registrado automaticamente com a origem e canal de captação;
- *Visitas a Imóveis:* Registro do imóvel visitado (ex.: "Visita acompanhada ao Sobrado CA2660 no Jardim Europa");
- *Propostas Comerciais:* Registro de cada proposta apresentada, valores ofertados e status da negociação;
- *Auditoria Cadastral:* Registro de alterações em dados sensíveis (troca de telefone, e-mail ou estado civil), garantindo total governança interna.

#align(center)[
  #image("assets/cliente_07_linha_tempo.png", width: 92%)
  #v(1mm)
  #text(size: 8.5pt, weight: "bold")[Figura 7: Linha do Tempo Unificada com Eventos Cronológicos de Vendas e Negociações.]
  #v(0.5mm)
  #text(size: 7.5pt, fill: rgb("#64748b"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]
]

#v(1mm)
#link_box("https://guimaraes.kytto.com.br/plataforma/cliente-360/:id?aba=linha")

#pagebreak()

// -----------------------------------------------------------------------------
// CAPÍTULO 6: CONCLUSÃO E MATRIZ DE RASTREABILIDADE TÉCNICA
// -----------------------------------------------------------------------------
= 6. CONCLUSÃO E MATRIZ DE RASTREABILIDADE TÉCNICA

A implementação da *Ficha Onpage Executiva* e a consolidação do módulo de *Cliente 360* elevam a maturidade operacional da Guimarães Imóveis e do Kytto ERP ao mais alto padrão corporativo.

A tabela a seguir consolida a matriz de rastreabilidade técnica dos componentes implementados e homologados:

#table(
  columns: (1.5fr, 1.2fr, 2.3fr),
  fill: (x, y) => if y == 0 { rgb("#0f172a") } else if calc.even(y) { rgb("#f8fafc") } else { white },
  stroke: (x, y) => if y == 0 { none } else { 0.5pt + rgb("#cbd5e1") },
  inset: 7pt,
  align: (col, row) => if row == 0 { center + horizon } else { left + horizon },
  
  [#text(weight: "bold", fill: white, size: 8.5pt)[Componente / Recurso]],
  [#text(weight: "bold", fill: white, size: 8.5pt)[Arquivo Fonte]],
  [#text(weight: "bold", fill: white, size: 8.5pt)[Evidência e Status de Homologação]],

  [*Ficha Onpage Executiva*],
  [`FichaOnpageCliente.tsx`],
  [100% Homologado com 3 testes unitários verdes e `@media print` A4 ativo.],

  [*Estilos e Regras A4*],
  [`ficha-onpage-cliente.css`],
  [Folha padronizada 210x297mm com isolamento visual e toolbar oculta na impressão.],

  [*Perfil do Cliente 360*],
  [`Clientes360.tsx`],
  [Nova aba `📄 Ficha Onpage (1 Pág)` e botão de cabeçalho integrados.],

  [*Testes Automatizados*],
  [`FichaOnpageCliente.test.tsx`],
  [37 suítes e 199 testes unitários 100% verdes na aplicação site-imobiliaria.],

  [*Build de Produção*],
  [`vite build`],
  [Compilação completa sem warnings ou erros de tipagem em 29.95s.],

  [*Manual ABNT NBR 14724*],
  [`MANUAL_CADASTRO_CLIENTES...`],
  [Documento pericial de 15 páginas com capturas reais em altíssima definição.],
)

#v(8mm)
#align(center)[
  #text(weight: "bold", size: 10.5pt)[GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA & KYTTO ERP]\
  #text(size: 9pt, fill: rgb("#64748b"))[Tangará da Serra - MT • Novembro de 2026]
]
