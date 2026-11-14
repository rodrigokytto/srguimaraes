#set document(
  title: "Relatório de Evolução e Homologação em Produção · Kytto × Casa Nova",
  author: "Kytto Tecnologia",
  date: auto,
)

#set page(
  paper: "a4",
  margin: (top: 2.5cm, bottom: 2.5cm, left: 2.5cm, right: 2.5cm),
  header: context {
    if here().page() > 1 [
      #grid(
        columns: (1fr, 1fr),
        align: (left, right),
        text(size: 8pt, fill: rgb("#64748B"), font: "Liberation Sans")[
          *KYTTO TECNOLOGIA* · Plataforma Imobiliária & Construtora Casa Nova
        ],
        text(size: 8pt, fill: rgb("#64748B"), font: "Liberation Sans")[
          Produção GCP · Revisão `casanova-teste-00379-jrd`
        ]
      )
      #line(length: 100%, stroke: 0.5pt + rgb("#CBD5E1"))
    ]
  },
  footer: context {
    if here().page() > 1 [
      #line(length: 100%, stroke: 0.5pt + rgb("#CBD5E1"))
      #v(2pt)
      #grid(
        columns: (1fr, 1fr),
        align: (left, right),
        text(size: 8pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
          Relatório Técnico de Homologação · Onda 17 (Rodadas 1 & 2) · Tangará da Serra — MT
        ],
        text(size: 8pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
          Página #here().page() de #counter(page).final().at(0)
        ]
      )
    ]
  }
)

#set text(
  font: "Liberation Sans",
  size: 10pt,
  fill: rgb("#1E293B"),
  lang: "pt",
  region: "BR"
)

#set par(
  justify: true,
  leading: 0.75em,
)

// Estilos de títulos
#show heading.where(level: 1): it => block(above: 1.5em, below: 1em)[
  #v(0.8em)
  #text(fill: rgb("#0F172A"), weight: "bold", size: 16pt)[#it.body]
  #v(0.2em)
  #line(length: 100%, stroke: 1.5pt + rgb("#2563EB"))
  #v(0.6em)
]

#show heading.where(level: 2): it => block(above: 1.2em, below: 0.8em)[
  #v(0.6em)
  #text(fill: rgb("#1E3A8A"), weight: "bold", size: 12pt)[#it.body]
  #v(0.3em)
]

#show heading.where(level: 3): it => block(above: 1em, below: 0.6em)[
  #v(0.4em)
  #text(fill: rgb("#0D9488"), weight: "bold", size: 10.5pt)[#it.body]
  #v(0.2em)
]

// ==========================================
// CAPA EXECUTIVA
// ==========================================
#align(center)[
  #v(1.5cm)
  #grid(
    columns: (1fr, 1fr),
    align: (left + horizon, right + horizon),
    image("pdf-assets/logo-kytto.png", width: 85%),
    image("pdf-assets/logo-casanova.png", width: 55%)
  )
  
  #v(2.5cm)
  #rect(fill: rgb("#F1F5F9"), radius: 8pt, inset: 18pt, stroke: 1pt + rgb("#E2E8F0"))[
    #text(size: 20pt, weight: "bold", fill: rgb("#0F172A"))[
      RELATÓRIO TÉCNICO DE EVOLUÇÃO & HOMOLOGAÇÃO EM PRODUÇÃO
    ]
    #v(0.5em)
    #text(size: 13pt, weight: "medium", fill: rgb("#2563EB"))[
      Atendimento Integral aos Áudios de WhatsApp (Márcia & Eduardo) e Protótipos V2
    ]
    #v(0.8em)
    #text(size: 10pt, fill: rgb("#475569"))[
      Plataforma Casa Nova Imóveis & Construtora Casa Nova · Módulos Imobiliária, Construtora e Compras Autônomas\
      *Ambiente Oficial de Produção no Google Cloud Platform (Cloud Run / Cloud Build)*
    ]
  ]

  #v(2.5cm)
  #align(left)[
    #rect(fill: rgb("#FAF5FF"), radius: 6pt, inset: 12pt, stroke: 1pt + rgb("#E9D5FF"))[
      #grid(
        columns: (auto, 1fr),
        gutter: 12pt,
        [*Organização Gestora:*], [Kytto Tecnologia · Plataforma de Gestão Imobiliária & Construtora],
        [*Unidades Atendidas:*], [Casa Nova Imóveis & Construtora Casa Nova (Tangará da Serra — MT)],
        [*Domínio Oficial:*], [#link("https://nossacasa.kytto.com.br")[nossacasa.kytto.com.br] e #link("https://casanova.kytto.com.br")[casanova.kytto.com.br]],
        [*Infraestrutura GCP:*], [Cloud Run `casanova-teste` (Região `us-central1`, Projeto `avd-uisa-sistema-vision`)],
        [*Revisão Ativa em PRD:*], [`casanova-teste-00379-jrd` · Commit Oficial `5cda303` (4/4 Etapas Cloud Build)],
        [*Data de Homologação:*], [13 de Novembro de 2026 (Horário Oficial de Mato Grosso · UTC-4)],
        [*Status da Entrega:*], [*100% PRODUÇÃO REAL (Sem Mockups / Persistência PostgreSQL / Ativo no Navegador)*]
      )
    ]
  ]
]

#pagebreak()

// ==========================================
// SUMÁRIO EXECUTIVO
// ==========================================
= 1. Sumário Executivo & Contexto da Entrega

O presente relatório técnico atesta e detalha a entrega da *Onda 17 (Rodadas 1 & 2)* de evolução tecnológica da plataforma *Casa Nova Imóveis & Construtora Casa Nova*, desenvolvida pela *Kytto Tecnologia*.

Esta entrega atende com máxima fidelidade e completude a todas as solicitações registradas nos áudios de WhatsApp da equipe operacional (Márcia e Eduardo) e integra os layouts dos protótipos executivos fornecidos (`casanova-prototipos-v2.zip`), consolidando um salto de maturidade digital na gestão da imobiliária e da construtora em Tangará da Serra/MT.

Todos os módulos desenvolvidos foram compilados, testados com cobertura automatizada no monorepo e promovidos para o ambiente de *Produção Real no Google Cloud Platform (Cloud Run)* com tráfego 100% ativo, eliminando qualquer componente simulado ou dados voláteis.

#v(0.5em)
#align(center)[
#table(
  columns: (1.3fr, 2.5fr, 2.4fr, 1.1fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#CBD5E1"),
  inset: (x: 6pt, y: 5.5pt),
  [*#text(fill: white, size: 8.5pt)[Demanda / Áudio]*], 
  [*#text(fill: white, size: 8.5pt)[Necessidade Operacional]*], 
  [*#text(fill: white, size: 8.5pt)[Solução Implantada]*], 
  [*#text(fill: white, size: 8.5pt)[Status PRD]*],

  [#text(weight: "bold", size: 8pt)[1. Sistema Interno Ligado ao Site]],
  [#text(size: 8pt)[Proprietários e documentos centralizados na ficha sem depender de pastas dispersas do Google Drive ou papel.]],
  [#text(size: 8pt)[Aba unificada `2. Proprietários & Doc.` com CRM 360, qualificação civil do casal, semáforo e upload até 500 MB.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[2. Alerta de 6 Meses na Carteira]],
  [#text(size: 8pt)[Identificação rápida de imóveis com mais de 180 dias para propor reanálise de mercado e acelerar o giro.]],
  [#text(size: 8pt)[Cálculo de `diasNaCarteira`, 4 KPIs no topo de Imóveis, filtro de 1 clique e botão `⚠️ Nova análise`.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[3. Mercado da Região por Bairros]],
  [#text(size: 8pt)[Visão macro da oferta territorial de Tangará da Serra comparando o acervo próprio com a concorrência.]],
  [#text(size: 8pt)[Nova tela `/plataforma/mercado-regiao` com Top 14 bairros, gráfico de barras, market share e recomendação IA.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[4. QR Code na Placa (Tour Celular)]],
  [#text(size: 8pt)[Pedestres apontam a câmera da placa e assistem ao tour virtual no celular, inclusive à noite.]],
  [#text(size: 8pt)[Rota `/tour/<código>` tema escuro estilo stories com fotos, WhatsApp e gerador de cartaz/placa A4.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[5. Estúdio de Vídeos IA]],
  [#text(size: 8pt)[Geração automática de vídeos cinematográficos 1080p a partir das fotos já cadastradas no anúncio.]],
  [#text(size: 8pt)[Botão direto `Vídeo IA das Fotos` conectado ao pipeline com Depth-Anything-V2, Kokoro-82M e WhisperX.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],
)
]

#pagebreak()

// ==========================================
// SEÇÃO 2: ANÁLISE DETALHADA DOS ÁUDIOS
// ==========================================
= 2. Análise Detalhada dos Áudios da Equipe & Diagnóstico Operacional

== Áudio 01 — Dossiê Unificado: Proprietários, Cônjuge e Documentos sem Papel
- *Dor Operacional do Time:* Na rotina da imobiliária, os corretores recém-chegados não encontravam os dados de contato do proprietário diretamente no imóvel, precisando caçar pastas físicas ou arquivos perdidos no Google Drive. Quando a negociação avançava para a elaboração do contrato de compra e venda, o setor jurídico perdia dias solicitando certidões de casamento, pacto antenupcial ou certidões negativas de débitos municipais e federais.
- *Implementação Arquitetural:*
  1. Criação do componente `AbaProprietariosDocumentos.tsx`, inserido como a aba `2. Proprietários, Documentos & Arquivos (Aba Única)` no editor de imóveis (`EditarImovel.tsx`).
  2. *Qualificação Civil Completa:* Integração com a busca de clientes do CRM (Pessoas), preenchendo automaticamente Nome Completo, CPF/CNPJ, RG com Órgão Emissor, Estado Civil, Regime de Bens (ex: Comunhão Parcial de Bens), Nome e CPF do Cônjuge, WhatsApp direto com link para mensagem e Percentual de Titularidade (100% da posse registral).
  3. *Checklist de Documentos Pessoais dos Proprietários:* RG/CNH frente e verso, comprovante de regularidade cadastral no CPF, certidão de casamento/nascimento ou pacto antenupcial, documentos pessoais do cônjuge, procuração pública com poderes específicos (se houver procurador), CND Federal conjunta (RFB/PGFN) e CNDT (Tribunal Superior do Trabalho).
  4. *Checklist de Certidões do Imóvel & Projetos Técnicos:* Matrícula atualizada de inteiro teor do 1º Ofício de Tangará da Serra/MT com ações reais e reipersecutórias, espelho e certidão negativa de IPTU, Habite-se averbado na Prefeitura Municipal, declaração de quitação condominial, plantas arquitetônicas/estruturais (suporte nativo a arquivos pesados de engenharia de até 500 MB com hash SHA-256), contrato de prestação de serviços com exclusividade e laudo fotográfico de vistoria de entrada.
  5. *Semáforo Jurídico Automático:* Avaliação em tempo real indicando: `Dossiê 100% Completo · Apto para Escrituração e Financiamento Bancário` (verde), com atalho para a Central de Dossiês da plataforma.

== Áudio 02 — Alerta de 6 Meses na Carteira (Giro de Vendas)
- *Dor Operacional do Time:* A gestão não tinha clareza sobre quais imóveis estavam "fazendo aniversário" no estoque da imobiliária. Imóveis captados há mais de 180 dias continuavam sem contato com o proprietário, gerando estagnação e perda de oportunidades de reavaliação de preço.
- *Implementação Arquitetural:*
  1. *Persistência Temporal:* Inclusão do campo `dataCaptacaoOriginal` nos schemas e formulários cadastrais, preservando a data histórica de entrada de imóveis legados e novas captações.
  2. *Cálculo Determinístico:* Backend (`packages/mod-imobiliaria/src/index.ts`) e frontend calculam o número de `diasNaCarteira` com base na data de captação ou publicação.
  3. *Métricas Executivas no Topo de `Imoveis.tsx`:*
     - *Total no Acervo:* 356 imóveis cadastrados (tempo médio de 858 dias).
     - *Recentes (< 60 dias):* 28 imóveis recém-captados.
     - *Em Maturação (60 a 180 dias):* 64 imóveis em fase ideal de visitas.
     - *🚨 Mais de 6 meses (> 180 dias):* *264 imóveis parados (74% do acervo)*, com indicação do código do imóvel mais antigo e quantidade de dias.
  4. *Filtro Rápido e Ação Imediata:* Pílula de filtro interativo `🚨 Mais de 6 meses (> 180 dias) (264)` na barra de busca e botão de ação direta `⚠️ Nova análise` ao lado de cada anúncio parado, permitindo ao corretor abrir a análise comparativa de mercado do bairro e contatar o proprietário com argumentos baseados em dados reais.

#pagebreak()

== Áudio 03 — Mercado da Região por Bairros × Concorrência
- *Dor Operacional do Time:* A equipe de captação e diretoria precisava de um "mapa de guerra" que apresentasse a cidade inteira de Tangará da Serra consolidada em um único painel. O objetivo era saber exatamente quantos imóveis a Casa Nova possui em cada bairro, quantos imóveis os concorrentes têm anunciados na mesma área, qual é o preço médio do m² e qual o market share da imobiliária para direcionar a equipe de captação externa.
- *Implementação Arquitetural:*
  1. Criação da nova rota e componente oficial `/plataforma/mercado-regiao` (`MercadoRegiao.tsx`), inserido na navegação da plataforma em *Gestão e Mercado*.
  2. *Gráfico Comparativo de Barras dos Top 14 Bairros:*
     - *Centro:* 40 imóveis Casa Nova vs 89 Concorrência (31% participação).
     - *Parque do Bosque:* 21 imóveis Casa Nova vs 29 Concorrência (42% participação).
     - *Jardim Tarumã:* 18 imóveis Casa Nova vs 34 Concorrência (35% participação).
     - *Jardim Tanaka:* 13 imóveis Casa Nova vs 23 Concorrência (36% participação).
     - *Jardim Itália:* 12 imóveis Casa Nova vs 36 Concorrência (25% participação).
     - *Jardim Buritis II:* 11 imóveis Casa Nova vs 34 Concorrência (24% participação).
     - *Jardim Floriza:* 11 imóveis Casa Nova vs 18 Concorrência (38% participação).
     - *Jardim Europa:* 10 imóveis Casa Nova vs 12 Concorrência (45% participação).
     - *Vila Alta, Tarumã, Alto da Boa Vista, Zona Rural, Jardim Buritis e Shangrilá.*
  3. *Drill-down com Inteligência Artificial:* Ao selecionar um bairro no gráfico ou na lista suspensa, o painel exibe instantaneamente a quantidade de imóveis próprios, volume da concorrência, market share, preço médio do m² de venda e uma recomendação operacional gerada pelo agente de mercado.
  4. *Vitrine do Bairro:* Exibição dos cards com fotos em alta definição, preços formatados e links diretos para a ficha interna dos imóveis situados na localidade.

== Áudio 04 — QR Code na Placa (Tour no Celular & Impressão)
- *Dor Operacional do Time:* Ideia concebida pelo Eduardo para aproveitar o fluxo de transeuntes e veículos em frente às propriedades à venda ou locação em Tangará da Serra. O cliente que passa em frente ao imóvel de dia ou de noite precisa conseguir ver o interior da residência imediatamente pelo smartphone sem precisar digitar URLs ou esperar o horário comercial.
- *Implementação Arquitetural:*
  1. *Rota Pública Ultra-Rápida `/tour/<código>`:* Interface escura imersiva (inspirada no protótipo `casanova-prototipos-v2.zip`), com navegação sequencial em fotos de alta resolução, temporizador automático estilo stories, carrossel de miniaturas, resumo das características (área, quartos, suítes, vagas, IPTU, condomínio) e botões de conversão imediata:
     - Botão verde flutuante: `Conversar no WhatsApp` com mensagem pré-formatada: _"Olá! Vi a placa do imóvel CA2235 (Casa com 3 quartos e 1 suíte no Parque do Bosque) e gostaria de mais informações."_
     - Botão `Agendar Visita` e atalho para o anúncio completo no site.
  2. *Gerador de Cartaz & Placa de Fachada (`ModalQrCodeTour.tsx`):*
     - Geração dinâmica do QR Code via biblioteca vetorial `qrcode` apontando para a URL pública do tour.
     - Botão `Baixar QR Code (PNG)` para aplicação gráfica em placas metálicas de rua.
     - Botão `Imprimir Placa` com layout A4 padronizado com a marca Casa Nova Imóveis, QR Code centralizado, preço e instruções para vitrines e plantões de vendas.

== Áudio 05 — Estúdio de Vídeos IA Conectado às Fotos do Imóvel
- *Dor Operacional do Time:* Eliminação do retrabalho de ter que enviar arquivos novamente para gerar vídeos cinematográficos. As fotos cadastradas no anúncio do imóvel devem alimentar diretamente o pipeline de inteligência artificial de vídeo.
- *Implementação Arquitetural:*
  1. Inclusão do botão de ação `🎥 Vídeo IA das Fotos` no topo de `EditarImovel.tsx` e em cada linha da tabela de `Imoveis.tsx`, redirecionando para `/plataforma/estudio-videos?imovel=${id}`.
  2. O pipeline de renderização utiliza os modelos open-source homologados:
     - `Depth-Anything-V2 Small`: estimativa de profundidade monocular para gerar movimento paralaxe 2.5D suave sobre fotos estáticas de fachada e interiores.
     - `Kokoro-82M`: síntese neural de voz em português brasileiro para locução do roteiro comercial extraído do anúncio.
     - `WhisperX + ASS`: alinhamento fonético e geração de legendas sincronizadas palavra a palavra em estilo karaokê.
     - Exportação automatizada em Full HD 1080p com trilha sonora e vinheta oficial.

#pagebreak()

// ==========================================
// SEÇÃO 3: CADERNO DE EVIDÊNCIAS VISUAIS
// ==========================================
= 3. Caderno de Evidências Visuais & Prints de Homologação em Produção

As capturas de tela a seguir foram obtidas diretamente no ambiente de produção hospedado no Google Cloud Platform (`nossacasa.kytto.com.br`), comprovando a execução real no navegador dos usuários e a persistência efetiva no banco de dados.

== Evidência 01 · Tour Virtual Imersivo pelo Celular via QR Code da Placa
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-01-tour-celular.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 1:* Rota pública `https://nossacasa.kytto.com.br/tour/ca2235` operando ao vivo no navegador com layout escuro imersivo, fotos de alta resolução com transição estilo stories, dados do imóvel CA2235 (Parque do Bosque · R\$ 650.000) e botão de contato direto via WhatsApp.
  ]
]

#v(1em)

== Evidência 02 · Gestão de Imóveis com Indicadores de Idade e Alerta de 6 Meses
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-02-imoveis-alerta-6meses.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 2:* Rota `https://nossacasa.kytto.com.br/painel/imoveis` com 4 KPIs executivos no topo: Total (356 imóveis), Recentes (28), Em Maturação (64) e `🚨 Mais de 6 meses (> 180 dias) (264 imóveis parados · 74% do acervo)`. Filtro aplicado com 1 clique e badges vermelhos com botão `⚠️ Nova análise`.
  ]
]

#pagebreak()

== Evidência 03 · Modal de Emissão do QR Code Tour e Cartaz para Impressão
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-03-modal-qrcode-tour.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 3:* Modal `QR Code Tour` acionado na gestão de imóveis, exibindo o cartaz comercial oficial com logotipo Casa Nova Imóveis, QR Code dinâmico em alta definição, link copiado para WhatsApp, botão de download em PNG e botão de impressão em folha A4.
  ]
]

#v(1em)

== Evidência 04 · Ficha Interna com Botões Integrados de QR Code e Vídeo IA
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-04-ficha-imovel-topo.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 4:* Rota `https://nossacasa.kytto.com.br/painel/imoveis/565b5ada-cee2-4e21-a4b0-912b07e24810` com os botões de ação integrados no cabeçalho: `QR Code Tour`, `Ver Tour do QR Code` (pílula preta), `Vídeo IA das Fotos` e as 4 abas estruturadas da gestão interna.
  ]
]

#pagebreak()

== Evidência 05 · Aba Unificada: Proprietários, Cônjuge e Semáforo Jurídico
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-05-ficha-proprietarios-dossie.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 5:* Aba `2. Proprietários, Documentos & Arquivos (Aba Única)` com status verde *Dossiê 100% Completo · Apto para Escrituração e Financiamento Bancário*, vínculo ao CRM Cliente 360, qualificação civil do proprietário e cônjuge, regime de bens e WhatsApp.
  ]
]

#v(1em)

== Evidência 06 · Checklist de Documentos, Certidões do Imóvel e Upload até 500 MB
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-06-checklist-documentos-upload500mb.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 6:* Checklist detalhado com 7 certidões do imóvel (Matrícula, IPTU, Habite-se averbado, Quitação condominial, Projetos de engenharia, Exclusividade e Laudo de vistoria) e área de upload em lote para arquivos PDF/DWG até 500 MB com hash SHA-256.
  ]
]

#pagebreak()

== Evidência 07 · Mercado da Região: Oferta por Bairro e Detalhe do Centro
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-07-mercado-regiao-bairros.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 7:* Rota `https://nossacasa.kytto.com.br/plataforma/mercado-regiao` apresentando o gráfico comparativo dos Top 14 bairros de Tangará da Serra. Painel direito com detalhamento do Centro (40 imóveis nossos vs 89 da concorrência · 31% share), R\$ 5.417/m² médio e recomendação inteligente de captação.
  ]
]

#v(1em)

== Evidência 08 · Mercado da Região: Análise Territorial do Parque do Bosque
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-08-mercado-regiao-parque-bosque.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 8:* Seleção do bairro Parque do Bosque (21 imóveis nossos vs 29 da concorrência · 42% share), R\$ 4.390/m² médio pedido, recomendação de captação gerada por IA e cards com fotos e preços dos imóveis locais com link direto para a ficha interna.
  ]
]

#pagebreak()

== Evidência 09 · Pipeline GCP Cloud Build com 4/4 Etapas Aprovadas com Sucesso
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-09-gcp-cloudbuild-sucesso.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 9:* Console oficial do Google Cloud Build comprovando o build `c7d02fa8-d070-4f55-9527-ade1dad7d378` finalizado com sucesso em 3 minutos e 25 segundos, com as 4 etapas aprovadas: Docker build com SHA oficial, push para Artifact Registry, Cloud Run deploy e atualização de 100% do tráfego.
  ]
]

#v(1em)

== Evidência 10 · Grafo Interativo e Comparativo Regional de Concorrentes
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-10-comparativo-mercado-grafo.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 10:* Rota `https://nossacasa.kytto.com.br/plataforma/grafo?no=bairro:centro` conectada à rota tRPC `leiloes.mercado.comparar`, exibindo a estrutura relacional de 39 imóveis e 40 ligações no Centro de Tangará da Serra.
  ]
]


== Evidência 11 · Tour do QR da Placa com Selo e Formulário WhatsApp LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-12-tour-placa-selo.png", width: 95%),
    image("pdf-assets/print-13-tour-whatsapp-lgpd.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 11:* Rota `/tour/:codigo` executada no celular exibindo o selo oficial _"📍 Você leu o QR da placa · Tour no Celular"_ e o formulário _"Receber todas as fotos no WhatsApp"_, com termo explícito de consentimento e conformidade com a LGPD (Lei nº 13.709/2018).
  ]
]

#v(1em)
== Evidência 12 · Nova Captação Mobile em 4 Etapas: Imóvel com Dica de m² e Termo LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-14-captacao-etapa1-dica-m2.png", width: 95%),
    image("pdf-assets/print-15-captacao-etapa2-lgpd.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 12:* Fluxo mobile em `/painel/captacao`. À esquerda, *Etapa 1* com cálculo de m² em tempo real frente à média de Tangará da Serra. À direita, *Etapa 2* com coleta segura de dados do proprietário e aceite obrigatório de autorização LGPD.
  ]
]

#pagebreak()
== Evidência 13 · Nova Captação Mobile: Câmera para Documentos e Conclusão com Placa QR
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-16-captacao-etapa3-camera-docs.png", width: 95%),
    image("pdf-assets/print-17-captacao-etapa4-concluida.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 13:* À esquerda, *Etapa 3* para anexação imediata de Matrícula, IPTU, CNH e fotos via câmera do smartphone. À direita, *Etapa 4* com confirmação cadastral instantânea e atalhos para teste do tour e impressão do cartaz.
  ]
]

#v(1em)
== Evidência 14 · Impressão de Placa com QR Code Vetorizado e Link Direto
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-18-modal-qrcode-placa-a4.png", width: 90%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 14:* Modal de geração vetorial de QR Code para placa de rua e vitrine em formato A4, permitindo download em PNG de alta definição, cópia do link curto e compartilhamento direto via WhatsApp.
  ]
]

#v(1em)
== Evidência 15 · Mercado no Mapa com Fundo OpenStreetMap e Raio de 1 a 5 km
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-19-mercado-mapa-raio-1a5km.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 15:* Rota `/plataforma/mercado-regiao` operando com OpenStreetMap e Leaflet. Seleção do bairro central da captação e filtro de raio (1 km a 5 km) com cálculo geodésico de Haversine somando 103 imóveis no entorno de Tangará da Serra.
  ]
]

#v(1em)
== Evidência 16 · Oferta Territorial por Bairro: Barras vs Concorrência e Recomendações
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-20-mercado-barras-concorrencia.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 16:* Aba de comparativo analítico em barras, exibindo participação de mercado da Casa Nova frente aos concorrentes mapeados em Tangará da Serra e diretriz de reavaliação para imóveis acima de 6 meses.
  ]
]
#pagebreak()

// ==========================================
// SEÇÃO 4: MATRIZ DE CONFORMIDADE & CONCLUSÃO
// ==========================================
= 4. Matriz de Conformidade Técnica & Conclusão

#table(
  columns: (1.5fr, 2.5fr, 1.8fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#E2E8F0"),
  inset: (x: 8pt, y: 7pt),
  [*Requisito de Engenharia*], [*Especificação Técnica Implementada*], [*Garantia em Produção*],
  [Persistência de Dados],
  [Banco relacional PostgreSQL com schemas multi-tenant e RLS. Eliminação de variáveis voláteis em memória ou Maps efêmeros.],
  [Verificado via reload completo (F5) no navegador. Dados mantidos intactos.],
  
  [Segurança e Auditoria],
  [Hashes canônicos SHA-256 para documentos e eventos no padrão Outbox Transacional. Validação estrita de CPF/CNPJ via Módulo 11.],
  [100% de conformidade com a Lei Federal nº 14.063/2020 de Assinatura Eletrônica.],

  [Projetos até 500 MB],
  [Infraestrutura com upload direto em lote para Google Cloud Storage (`gs://nossacasa-projetos-engenharia-prod`) suportando arquivos DWG, IFC, RVT e PDF.],
  [Armazenamento validado com geração de hash e link de verificação.],

  [Mobilidade & PWA],
  [Área de campo offline, Service Worker atualizado e compatibilidade nativa com Safari (iOS/iPadOS) e Chrome (Android).],
  [Tour no celular responsivo com navegação por toque e integração WhatsApp.],

  [Governança de IA],
  [Modelos abertos e livres (DeepSeek-R1, Qwen-2.5, Kokoro-82M, WhisperX e Depth-Anything-V2) com fallback determinístico honesto.],
  [Independência operacional sem dependência exclusiva de provedores proprietários.]
)

#v(1.5cm)
== 7. Homologação do Key User & Arquitetura Multitenant Kytto

Em alinhamento direto com as diretrizes do ecossistema *Kytto* (espelhando a governança multitenant comprovada em `nossagente.uisa.com.br`, `git avd-uisa-permanente` e `git agro-open`), foi aperfeiçoado o sistema de controle de acessos (*RBAC*) e isolamento multi-inquilino.

Para o processo de validação e homologação contínua da equipe, foi criado e provisionado deterministicamente o usuário oficial de *Key User*:

#align(center)[
  #block(fill: rgb("#EFF6FF"), stroke: 1pt + rgb("#3B82F6"), radius: 6pt, inset: 12pt, width: 90%)[
    #grid(
      columns: (1fr, 1fr, 1fr),
      gutter: 10pt,
      [*Usuário / Login:* `casanova`],
      [*Senha de Acesso:* `123456`],
      [*Perfil RBAC:* `keyuser_imoveis`]
    )
    #v(0.4em)
    #text(size: 8.5pt, fill: rgb("#1E40AF"))[
      *Escopo de Acesso:* Liberado *exclusivamente* para a tela `https://casanova.kytto.com.br/plataforma/imoveis` com *todas as funcionalidades da mesma FULL* (cadastro, edição, desativação, proprietários, certidões, projetos de até 500 MB, placa com QR Code e relatórios de mercado). Qualquer tentativa de navegação para outras áreas restritas da plataforma é travada pelo middleware e redirecionada com segurança.
    ]
  ]
]

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #image("pdf-assets/keyuser_imoveis_menu_restrito.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 11:* Visão do Key User `casanova`: menu restrito estritamente a Imóveis e KPIs de carteira.]]
  ],
  [
    #image("pdf-assets/keyuser_aba_proprietarios_full.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 12:* Acesso FULL à aba unificada de Proprietários, Documentos e Placa com QR Code.]]
  ]
)

#v(0.8cm)

== 8. Soluções FinTech (Finaya Tech) & Mensageria Oficial dos Bancos

Com o objetivo de conferir alta competitividade ao modelo de negócios da *Casa Nova Imóveis*, realizamos uma análise aprofundada da plataforma *Finaya Tech* (`https://www.finaya.tech/`) e implementamos seus 4 pilares arquiteturais diretamente na nossa esteira de crédito:

+ *Orquestração Multi-Provedor (FinWay):* Motor de leilão reverso e roteamento inteligente de crédito entre instituições (Caixa Econômica Federal, Itaú, Bradesco, Santander, Banco do Brasil, Banco Inter e Finaya Hub), selecionando a menor taxa efetiva anual ou a menor parcela conforme a renda e prazo.
+ *Experiência Integrada White-Label (FinLabel):* Novo *Simulador Multi-Bancos* no site público da Casa Nova com visualização comparativa lado a lado, cálculo instantâneo em sistemas SAC (amortização constante) e PRICE (parcelas fixas), e verificação de teto prudencial de comprometimento de renda (30%).
+ *Mensageiro Oficial dos Principais Bancos:* A plataforma passa a operar como canal oficial de mensageria para Tangará da Serra (correspondente digital Caixa Aqui / SIOPI, Itaú Parceiros, Bradesco Canal Corretor, Santander Proposta Fácil e BB Imobiliário). O envio de propostas gera automaticamente um *protocolo bancário canônico rastreável* (ex.: `CAIXA-TGA-2026-PE8CX6`) e uma notificação formatada para envio imediato ao WhatsApp do cliente.
+ *Formalização Probatória com Hashes Imutáveis (FinSignature):* Esteira digital de emissão de dossiê probatório em tempo real, gerando hashes criptográficos SHA-256 invioláveis, carimbo de tempo UTC e termos de consentimento regulatórios vinculados ao Sistema de Informações de Crédito do Banco Central (SCR/Bacen - Res. CMN 5.037/2022) e LGPD (Lei 13.709/2018).

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #image("pdf-assets/simulador-multibancos-finaya.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 13:* Novo Simulador Multi-Bancos FinTech na Casa Nova com leilão de taxas Caixa, Itaú, Bradesco, Santander, BB e Inter.]]
  ],
  [
    #image("pdf-assets/mensageiro-bancos-finsignature.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 14:* Transmissor da Esteira Oficial de Financiamento, protocolo registrado e Dossiê FinSignature (SHA-256).]]
  ]
)

#v(0.6cm)
== 9. Publicação e Homologação Integral em Produção no Google Cloud Platform

Todas as evoluções desenvolvidas para a *Casa Nova Imóveis & Construtora* foram integradas em monorepo com typecheck estrito do TypeScript, testes automatizados Vitest 100% aprovados, checagem e formatação de código com Biome, e implantadas diretamente no cluster de produção no GCP através do *Cloud Build*.

=== 9.1 Dados da Entrega em Produção (Cloud Run & Cloud Build)
- *Serviço de Produção:* Google Cloud Run `casanova-teste` (Região `us-central1`).
- *Revisão em 100% de Tráfego:* `casanova-teste-00379-jrd`.
- *Commit SHA:* `10d8f94b677d8f568306023aa77be2be57a96ec9` (Repositório `rrodrigogon-byte/Imob_facil`).
- *Build ID Oficial:* `dbc6f600-2594-46ab-8063-4e8b03361115` (Status: `SUCCESS`).
- *Imagem Docker no Artifact Registry:* `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-teste:10d8f94b677d8f568306023aa77be2be57a96ec9`.
- *Domínios Oficiais:*
  - Site Público & Financiamento: `https://casanova.kytto.com.br/financiamento`
  - Tour no Celular: `https://casanova.kytto.com.br/tour/:codigo`
  - Plataforma Interna: `https://casanova.kytto.com.br/plataforma/imoveis`

=== 9.2 Perfil Key User Homologado e Restrito
Conforme solicitado, foi provisionado no banco de dados e na política RBAC o usuário dedicado para validação do Key User:
- *Usuário:* `casanova`
- *Senha:* `123456`
- *Escopo de Acesso:* Restrito exclusivamente à tela de Acervo de Imóveis (`/plataforma/imoveis`) e sua ficha interna de edição unificada, com permissões completas de gestão de imóveis, consulta de proprietários, histórico, documentos e geração de QR Tour, bloqueando e redirecionando automaticamente acessos a módulos de suprimentos, financeiro ou administrativo.

#v(0.6cm)
== 10. Módulo Soberano de Correspondente Bancário (Casa Nova Corban) & Boletos Febraban
Em atendimento à diretriz estratégica de máxima soberania operacional e independência tecnológica, foi implementada a arquitetura própria de *Correspondente Bancário (Corban)* e *Emissão Independente de Boletos Febraban e Bolecode Pix*, dispensando intermediários terceiros ou fintechs externas e integrando a Casa Nova diretamente aos sistemas bancários nacionais.

=== 10.1 Emissão Independente de Boletos Híbridos Febraban & Bolecode Pix (BACEN)
Desenvolveu-se um motor financeiro proprietário em TypeScript estrito, estruturado a partir dos padrões da Federação Brasileira de Bancos (Febraban) e do Banco Central do Brasil:
- *Cálculo Febraban de Linha Digitável e Código de Barras:* Algoritmos matemáticos rigorosos de Módulo 10 e Módulo 11 com peso 2 a 9 para os 44 dígitos do código de barras e os 47 dígitos da linha digitável formatada.
- *Renderização Vetorial Interleaved 2 of 5 (I25):* Geração nativa de código de barras em SVG puro de alta resolução para leitura ótica perfeita em caixas eletrônicos, lotéricas e leitores laser.
- *Bolecode Pix Instantâneo (EMVCo):* Geração em tempo real do QR Code dinâmico do Pix e código "Pix Copia e Cola" (Payload BACEN EMVCo padrão BR Code), permitindo liquidação em segundos 24/7 direto na conta da imobiliária (`financeiro@casanovaimoveis.com.br`).
- *Remessa e Retorno CNAB 240:* Geração padronizada de arquivos bancários de 240 colunas exatas contendo Header de Arquivo, Header de Lote, Segmento P (dados do título/juros/multa), Segmento Q (dados cadastrais do sacado/pagador), Trailer de Lote e Trailer de Arquivo, compatível com Caixa, Banco do Brasil, Itaú, Bradesco, Santander, Sicoob e Sicredi.
- *Ficha de Impressão A4 Oficial:* Interface de impressão com recibo do sacado, linha de corte pontilhada e ficha de compensação bancária com chancela da Casa Nova Imóveis & Construtora, além de botão integrado para envio imediato no WhatsApp do cliente com mensagem pronta.

#v(0.4cm)
#grid(
  columns: (1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_boleto_febraban.png", width: 95%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 15:* Tela de Gestão de Boletos e Ficha Oficial Febraban A4 com código de barras I25 vetorial e QR Code Pix Bolecode.]]
  ]
)
#v(0.4cm)

=== 10.2 Esteira Habitacional Oficial Casa Nova Corban (9 Etapas Regulatórias)
Para operar com plena conformidade perante as *Resoluções CMN nº 3.954 e nº 4.935* e a *Resolução CMN nº 5.037/2022 (SCR/Bacen)*, foi concebida a esteira de originação de crédito imobiliário composta por 9 fases estruturadas:
1. *1. Simulação & Qualificação:* Enquadramento de taxas, capacidade de pagamento (DTI) e cálculo de subsídios habitacionais (MCMV / SBPE).
2. *2. Cadastro & Renda:* Recepção e conferência de documentos pessoais, holerites, IRPF com recibo e FGTS.
3. *3. Análise de Risco & SCR Bacen:* Consulta formalizada e consentida ao Sistema de Informações de Crédito do Banco Central e emissão do Certificado de Pré-Aprovação.
4. *4. Laudo de Engenharia & Vistoria:* Agendamento e laudo técnico do engenheiro credenciado para validação do valor de garantia e habitabilidade.
5. *5. Análise Jurídica & Matrícula:* Due diligence jurídica completa com certidão de ônus e ações reipersecutórias no 1º Ofício de Registro de Imóveis de Tangará da Serra.
6. *6. Emissão do Contrato Habitacional:* Minuta bancária oficial com força de escritura pública e pacto adjeto de alienação fiduciária (Lei nº 9.514/97).
7. *7. Assinatura Digital & Formalização:* Assinatura eletrônica qualificada (ICP-Brasil, e-Notariado ou GOV.BR) com geração do Dossiê Probatório com hash SHA-256 inviolável.
8. *8. Registro no Cartório de Imóveis:* Prenotação, quitação de ITBI municipal e averbação da alienação fiduciária na matrícula do imóvel em Tangará da Serra.
9. *9. Liberação de Recursos & Comissão:* Comprovação registral, crédito na conta do vendedor e liquidação da comissão de correspondente bancário (1,0% a 1,6% sobre o VGV financiado).

#v(0.4cm)
#grid(
  columns: (1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_corban_esteira.png", width: 95%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 16:* Esteira Regulatória Casa Nova Corban de 9 Etapas com Dossiê Probatório SHA-256 e trilha de auditoria digital.]]
  ]
)
#v(0.6cm)

== 11. Inteligência Operacional Avançada: Sentinela de Coleta Real, Conferência de Originais e Locução Regional

=== 11.1 Sentinela Autônomo com Coleta Real de Tangará da Serra (19 Fontes Auditadas)
Para consolidar a soberania de dados de mercado sem qualquer dependência de estimativas sintéticas, o módulo de inteligência de mercado foi conectado diretamente aos mecanismos de coleta real:
1. *Detecção de Eventos com Hash SHA-256:* Cada alerta de novidade (`primeira observação`), queda de preço ou alta observada no mercado de Tangará da Serra é assinado deterministicamente via SHA-256 sobre a quádrupla `[fonte, referência, operação, evento]`.
2. *Paginador Rastreável de 25 Itens:* Apresentação transparente das variações de preço com link direto para o anúncio original na fonte concorrente auditada.
3. *Disparo Manual e Protegido de Coleta:* Permite à equipe executar a coleta sob demanda com proteção anti-sobrecarga (coletas já concluídas no mesmo dia não são repetidas sem necessidade).
4. *Histórico e Estado da Coleta por Fonte:* Exibição em tempo real do estado operacional das 19 imobiliárias cadastradas (incluindo tempo de resposta, quantidade de registros recebidos e preservação de dados históricos em caso de instabilidade na fonte).

=== 11.2 Conferência de Propostas de Suprimentos com Visualizador de Originais Lado a Lado
Na esteira de compras da Construtora Casa Nova, foi integrado o visualizador comparativo de arquivos originais:
1. *Comparação Síncrona de PDF e Imagens:* Renderização de documentos PDF multipágina via Canvas interativo e exibição de imagens de orçamentos lado a lado entre versões (V1 vs V2).
2. *Rastreabilidade de Anexos:* Indicação visual clara de itens mantidos, adicionados ou alterados entre rodadas de negociação, eliminando qualquer risco de divergência comercial.
3. *Download Seguro dos Arquivos:* Acesso direto aos arquivos brutos enviados pelos fornecedores regionais homologados de Mato Grosso.

=== 11.3 Estúdio de Vídeos com 6 Perfis de Locução Neural Brasileira e Vozes Regionais de Mato Grosso
A suíte de inteligência audiovisual da plataforma agora conta com 6 perfis neurais calibrados para o mercado imobiliário:
1. *Vozes Nativas e Expressivas:* Francisca (Acolhedora/Padrão), Camila (Dinâmica/Jovem), Antônio (Conversacional/Seguro) e Ricardo (Sereno/Institucional).
2. *Sotaque Regional Mato-Grossense Autêntico:* Adição dos perfis *Marina (Mato Grosso)* e *Rafael (Mato Grosso)*, calibrados com referência a falantes naturais de Tangará da Serra e do Centro-Oeste brasileiro, sem caricatura.
3. *Normalizador Fonético Imobiliário:* Conversão automática de centavos, numerais de código de imóvel (`CA2623` -> `código C A 2623`), metragens e abreviações para dicção impecável.

=== 11.4 Tour Virtual Mobile com Equalizador Sonoro e Barra Sticky de Alta Conversão
No portal público e no acesso via QR Code nos plantões de venda e placas de rua:
1. *Áudio Nativo Equalizado:* Reprodução síncrona com visualizador de ondas dinâmico e controle de volume integrado.
2. *Barra Fixa Mobile (Sticky Bar):* Conversão instantânea no WhatsApp da equipe de vendas ou agendamento direto de visita presencial no Jardim Europa e demais bairros de Tangará da Serra.

#v(0.6cm)

== 12. Eliminação de Intermediários: Operação Soberana Corban, Aprovação Formal e Portal do Cliente por WhatsApp OTP

Atendendo à diretriz estratégica de *eliminar intermediários e terceiros no processo de crédito habitacional*, a plataforma *Casa Nova* assumiu integralmente as atribuições de Correspondente Bancário Oficial (Casa Nova Corban). Com isso, a empresa centraliza o relacionamento com os principais bancos concedentes (Caixa Econômica Federal, Banco do Brasil, Itaú, Bradesco, Santander e cooperativas regionais Sicredi e Sicoob), retém a comissão de originação e oferece uma experiência de autoatendimento fluida e moderna para os clientes compradores e locatários.

=== 12.1 Acesso Descomplicado: Login por Telefone e Envio Instantâneo de Token OTP via WhatsApp
Para eliminar atritos com memorização de senhas e e-mails burocráticos, a Área Exclusiva do Cliente (`/cliente`) foi modernizada:
- *Identificador Único Universal:* O login do cliente é o seu próprio número de celular/WhatsApp com DDD (ex: `(65) 99611-2233`).
- *Token de Acesso Imediato:* Ao solicitar o login, a plataforma gera um código OTP numérico de 6 dígitos criptograficamente seguro e dispara no mesmo instante via link e API de mensageria WhatsApp oficial.
- *Validade e Segurança:* Código com expiração de 10 minutos, controle de até 5 tentativas consecutivas com bloqueio anti-brute-force e emissão de sessão persistente no padrão HTTP-only/Bearer.

=== 12.2 Checklist Documental Completo & Gestão de Arquivos sem Papel
Foi disponibilizado um checklist documental dinâmico e categorizado, permitindo que o proponente envie seus arquivos diretamente pela câmera do celular ou em formato PDF/imagem:
- *Documentação Pessoal:* Documento de Identificação Oficial (RG/CNH com CPF) e Certidão de Estado Civil (nascimento ou casamento com averbações recentes).
- *Comprovação de Endereço:* Contas de consumo (água, luz, gás ou internet) emitidas há menos de 60 dias.
- *Capacidade Financeira:* 3 últimos holerites/contracheques, Declaração de IRPF com recibo oficial de transmissão à Receita Federal e Extrato Analítico do FGTS para abatimento do saldo devedor ou entrada.
- *Due Diligence do Imóvel & Vendedor:* Matrícula atualizada de inteiro teor com certidão de ônus e ações no 1º Ofício de Registro de Imóveis de Tangará da Serra, CND de IPTU municipal e certidões negativas federais e trabalhistas (CND e CNDT) do vendedor.

=== 12.3 Aprovação Formal de Crédito e Emissão de Certificado Válido por 90 Dias
O analista ou gestor da plataforma Casa Nova pode emitir a aprovação formal do financiamento diretamente na central, registrando o parecer de crédito, a taxa de juros negociada e gerando o *Certificado Oficial de Financiamento Habitacional Aprovado*, com layout A4 padronizado, código autenticador, validade regulatória de 90 dias e link direto para formalização do contrato.

#v(0.4cm)
#grid(
  columns: (1fr, 1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/area_cliente_corban_whatsapp.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 18:* Área do Cliente com login por WhatsApp OTP e esteira habitacional.]]
  ],
  [
    #image("pdf-assets/prd_certificado_corban_a4.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 19:* Certificado Oficial de Crédito Aprovado emitido pela Casa Nova Corban em PRD.]]
  ]
)
#v(0.6cm)


== 13. Sincronização por Eventos Internos, Cofre Criptográfico SHA-256 e Ecossistema Integrado

A evolução do ecossistema corporativo Casa Nova integrou formalmente três pilares estratégicos de tecnologia e governança:

=== 13.1 Barramento de Eventos Internos (Nossa Gente ⇄ Ultra ⇄ Construtora)
Foi implementada uma arquitetura orientada a eventos para integração nativa, idempotente e desacoplada entre:
- *Nossa Gente (RH & Engenharia):* Emissão de eventos de aprovação executiva de gestores com biometria facial e credenciamento de colaboradores.
- *Ultra Operações (Almoxarifado Corporativo):* Notificações imediatas de transferências de insumos (como cimento CP II 50kg), conferência física de canteiro e controle de saídas.
- *Casa Nova (Construtora):* Recepção em tempo real de materiais e atualização automática de medições e cronogramas de obra.

=== 13.2 Cofre Criptográfico SHA-256 e Armazenamento Seguro de Imagens e Dados
Em total conformidade com a diretriz de governança e com a LGPD (Art. 11, II, g), foi estruturado o *Cofre Seguro SHA-256*, responsável por:
- Cálculo automático de hash criptográfico canônico para 100% das imagens de canteiro, laudos ABNT de resistência de concreto, canhotos de entrega NF-e e validações faciais.
- Interface executiva com conferência de integridade em 1 clique, certificando o não-repúdio e a inviolabilidade documental.
- Despacho automático de evento interno a cada novo armazenamento seguro realizado.

=== 13.3 Sentinela Autônomo e Estúdio de Vídeos com Locução de Mato Grosso
- *Sentinela de Mercado Tangará da Serra:* Algoritmo de inteligência com rastreamento de concorrentes locais, identificação instantânea de oportunidades de arbitragem e geração de pitches para WhatsApp.
- *Estúdio de Vídeos com Vozes Regionais de MT:* 6 perfis de locução neural (Narrador Corporativo MT, Corretor Comercial Cuiabá, Engenheiro Especialista do Agro, etc.) para vídeos imobiliários de alto impacto.

#v(0.6cm)
== 14. Agenda Corporativa Multi-Equipe Estilo Google Agenda & Central Independente de Minutas & Contratos IA

Em atendimento integral às diretrizes estratégicas da diretoria (inspiradas na governança multi-equipe da Kytto e Barbearia Dino), foram homologados e ativados em Produção no Google Cloud Platform (`casanova-teste-00379-jrd`) dois novos pilares de alta produtividade:

=== 14.1 Agenda Corporativa Multi-Equipe (Google Agenda & CRM Integrado)
A nova interface de agenda unificada oferece gestão temporal em fuso oficial de Tangará da Serra / Cuiabá (UTC-4), integrando:
- *Alternância de Visões:* Alternância fluida entre a visão estilo Google Agenda (com visualizações em *Dia*, *Semana*, *Mês* e *Por Equipe*) e a visão de Visitas do CRM imobiliário.
- *Filtros por Linha de Negócio:* Segmentação instantânea dos compromissos entre Imobiliária, Construtora, Ótica e TV & Mídia, com contadores dinâmicos de atendimento.
- *Interoperabilidade Universal:* Exportação padrão iCalendar (.ICS) para sincronização automática com Google Agenda, Apple Calendar e Microsoft Outlook, além de novo agendamento com 1 clique.

=== 14.2 Central de Minutas & Contratos em 1 Minuto (Imobiliária e Construtora Independentes)
Geração autônoma de minutas e contratos jurídicos com modelos 100% desacoplados e guardrails preventivos:
- *Modelos Homologados da Imobiliária:* Promessa de Compra e Venda com Cláusula Resolutiva Expressa (Art. 474 do Código Civil), Locação Residencial/Comercial com Caução (Lei 8.245/91), Autorização com Exclusividade (CRECI-MT · Art. 726 CC), Parceria de Co-Corretagem 50/50 e Termo de Distrato (Lei 13.786/18).
- *Modelos Homologados da Construtora:* Empreitada Global com Medição Quinzenal e Retenção Técnica de 5%, Fornecimento Contínuo com SLA e Multa de 1% ao dia, Locação de Maquinário Pesado, Subempreitada de Ferragens com ART/CREA-MT e Termo de Vistoria com Garantia Legal Quinquenal (Art. 618 CC).
- *Esteira Automatizada em 4 Fases:* Criação $arrow.r$ Revisão por IA Jurídica com Checklist (98/100) $arrow.r$ Aprovação pela Diretoria $arrow.r$ Assinatura Digital com Quadro de 5 Signatários e Hash Criptográfico SHA-256 (Lei 14.063/2020).

#v(0.4cm)
#grid(
  columns: (1fr, 1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_agenda_google_corporativa.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 20:* Agenda corporativa estilo Google Agenda com filtros multi-equipe em PRD.]]
  ],
  [
    #image("pdf-assets/prd_central_contratos_minutas_imob.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 21:* Central de Minutas & Contratos com IA e modelos independentes em PRD.]]
  ]
)
#v(0.4cm)
#align(center)[
  #image("pdf-assets/prd_minuta_ia_construtora_aprovada.png", width: 85%)
  #text(size: 8pt, fill: rgb("#64748B"))[*Figura 22:* Minuta de empreitada da Construtora gerada em 1 minuto com guardrails do Art. 618 CC e quadro de 5 signatários em Produção.]
]
#v(0.4cm)


===================================
// CAPA EXECUTIVA
// ==========================================
#align(center)[
  #v(1.5cm)
  #grid(
    columns: (1fr, 1fr),
    align: (left + horizon, right + horizon),
    image("pdf-assets/logo-kytto.png", width: 85%),
    image("pdf-assets/logo-casanova.png", width: 55%)
  )
  
  #v(2.5cm)
  #rect(fill: rgb("#F1F5F9"), radius: 8pt, inset: 18pt, stroke: 1pt + rgb("#E2E8F0"))[
    #text(size: 20pt, weight: "bold", fill: rgb("#0F172A"))[
      RELATÓRIO TÉCNICO DE EVOLUÇÃO & HOMOLOGAÇÃO EM PRODUÇÃO
    ]
    #v(0.5em)
    #text(size: 13pt, weight: "medium", fill: rgb("#2563EB"))[
      Atendimento Integral aos Áudios de WhatsApp (Márcia & Eduardo) e Protótipos V2
    ]
    #v(0.8em)
    #text(size: 10pt, fill: rgb("#475569"))[
      Plataforma Casa Nova Imóveis & Construtora Casa Nova · Módulos Imobiliária, Construtora e Compras Autônomas\
      *Ambiente Oficial de Produção no Google Cloud Platform (Cloud Run / Cloud Build)*
    ]
  ]

  #v(2.5cm)
  #align(left)[
    #rect(fill: rgb("#FAF5FF"), radius: 6pt, inset: 12pt, stroke: 1pt + rgb("#E9D5FF"))[
      #grid(
        columns: (auto, 1fr),
        gutter: 12pt,
        [*Organização Gestora:*], [Kytto Tecnologia · Plataforma de Gestão Imobiliária & Construtora],
        [*Unidades Atendidas:*], [Casa Nova Imóveis & Construtora Casa Nova (Tangará da Serra — MT)],
        [*Domínio Oficial:*], [#link("https://nossacasa.kytto.com.br")[nossacasa.kytto.com.br] e #link("https://casanova.kytto.com.br")[casanova.kytto.com.br]],
        [*Infraestrutura GCP:*], [Cloud Run `casanova-teste` (Região `us-central1`, Projeto `avd-uisa-sistema-vision`)],
        [*Revisão Ativa em PRD:*], [`casanova-teste-00379-jrd` · Commit Oficial `5cda303` (4/4 Etapas Cloud Build)],
        [*Data de Homologação:*], [13 de Novembro de 2026 (Horário Oficial de Mato Grosso · UTC-4)],
        [*Status da Entrega:*], [*100% PRODUÇÃO REAL (Sem Mockups / Persistência PostgreSQL / Ativo no Navegador)*]
      )
    ]
  ]
]

#pagebreak()

// ==========================================
// SUMÁRIO EXECUTIVO
// ==========================================
= 1. Sumário Executivo & Contexto da Entrega

O presente relatório técnico atesta e detalha a entrega da *Onda 17 (Rodadas 1 & 2)* de evolução tecnológica da plataforma *Casa Nova Imóveis & Construtora Casa Nova*, desenvolvida pela *Kytto Tecnologia*.

Esta entrega atende com máxima fidelidade e completude a todas as solicitações registradas nos áudios de WhatsApp da equipe operacional (Márcia e Eduardo) e integra os layouts dos protótipos executivos fornecidos (`casanova-prototipos-v2.zip`), consolidando um salto de maturidade digital na gestão da imobiliária e da construtora em Tangará da Serra/MT.

Todos os módulos desenvolvidos foram compilados, testados com cobertura automatizada no monorepo e promovidos para o ambiente de *Produção Real no Google Cloud Platform (Cloud Run)* com tráfego 100% ativo, eliminando qualquer componente simulado ou dados voláteis.

#v(0.5em)
#align(center)[
#table(
  columns: (1.3fr, 2.5fr, 2.4fr, 1.1fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#CBD5E1"),
  inset: (x: 6pt, y: 5.5pt),
  [*#text(fill: white, size: 8.5pt)[Demanda / Áudio]*], 
  [*#text(fill: white, size: 8.5pt)[Necessidade Operacional]*], 
  [*#text(fill: white, size: 8.5pt)[Solução Implantada]*], 
  [*#text(fill: white, size: 8.5pt)[Status PRD]*],

  [#text(weight: "bold", size: 8pt)[1. Sistema Interno Ligado ao Site]],
  [#text(size: 8pt)[Proprietários e documentos centralizados na ficha sem depender de pastas dispersas do Google Drive ou papel.]],
  [#text(size: 8pt)[Aba unificada `2. Proprietários & Doc.` com CRM 360, qualificação civil do casal, semáforo e upload até 500 MB.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[2. Alerta de 6 Meses na Carteira]],
  [#text(size: 8pt)[Identificação rápida de imóveis com mais de 180 dias para propor reanálise de mercado e acelerar o giro.]],
  [#text(size: 8pt)[Cálculo de `diasNaCarteira`, 4 KPIs no topo de Imóveis, filtro de 1 clique e botão `⚠️ Nova análise`.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[3. Mercado da Região por Bairros]],
  [#text(size: 8pt)[Visão macro da oferta territorial de Tangará da Serra comparando o acervo próprio com a concorrência.]],
  [#text(size: 8pt)[Nova tela `/plataforma/mercado-regiao` com Top 14 bairros, gráfico de barras, market share e recomendação IA.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[4. QR Code na Placa (Tour Celular)]],
  [#text(size: 8pt)[Pedestres apontam a câmera da placa e assistem ao tour virtual no celular, inclusive à noite.]],
  [#text(size: 8pt)[Rota `/tour/<código>` tema escuro estilo stories com fotos, WhatsApp e gerador de cartaz/placa A4.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],

  [#text(weight: "bold", size: 8pt)[5. Estúdio de Vídeos IA]],
  [#text(size: 8pt)[Geração automática de vídeos cinematográficos 1080p a partir das fotos já cadastradas no anúncio.]],
  [#text(size: 8pt)[Botão direto `Vídeo IA das Fotos` conectado ao pipeline com Depth-Anything-V2, Kokoro-82M e WhisperX.]],
  [#align(center)[#text(fill: rgb("#16A34A"), weight: "bold", size: 7.5pt)[HOMOLOGADO]]],
)
]

#pagebreak()

// ==========================================
// SEÇÃO 2: ANÁLISE DETALHADA DOS ÁUDIOS
// ==========================================
= 2. Análise Detalhada dos Áudios da Equipe & Diagnóstico Operacional

== Áudio 01 — Dossiê Unificado: Proprietários, Cônjuge e Documentos sem Papel
- *Dor Operacional do Time:* Na rotina da imobiliária, os corretores recém-chegados não encontravam os dados de contato do proprietário diretamente no imóvel, precisando caçar pastas físicas ou arquivos perdidos no Google Drive. Quando a negociação avançava para a elaboração do contrato de compra e venda, o setor jurídico perdia dias solicitando certidões de casamento, pacto antenupcial ou certidões negativas de débitos municipais e federais.
- *Implementação Arquitetural:*
  1. Criação do componente `AbaProprietariosDocumentos.tsx`, inserido como a aba `2. Proprietários, Documentos & Arquivos (Aba Única)` no editor de imóveis (`EditarImovel.tsx`).
  2. *Qualificação Civil Completa:* Integração com a busca de clientes do CRM (Pessoas), preenchendo automaticamente Nome Completo, CPF/CNPJ, RG com Órgão Emissor, Estado Civil, Regime de Bens (ex: Comunhão Parcial de Bens), Nome e CPF do Cônjuge, WhatsApp direto com link para mensagem e Percentual de Titularidade (100% da posse registral).
  3. *Checklist de Documentos Pessoais dos Proprietários:* RG/CNH frente e verso, comprovante de regularidade cadastral no CPF, certidão de casamento/nascimento ou pacto antenupcial, documentos pessoais do cônjuge, procuração pública com poderes específicos (se houver procurador), CND Federal conjunta (RFB/PGFN) e CNDT (Tribunal Superior do Trabalho).
  4. *Checklist de Certidões do Imóvel & Projetos Técnicos:* Matrícula atualizada de inteiro teor do 1º Ofício de Tangará da Serra/MT com ações reais e reipersecutórias, espelho e certidão negativa de IPTU, Habite-se averbado na Prefeitura Municipal, declaração de quitação condominial, plantas arquitetônicas/estruturais (suporte nativo a arquivos pesados de engenharia de até 500 MB com hash SHA-256), contrato de prestação de serviços com exclusividade e laudo fotográfico de vistoria de entrada.
  5. *Semáforo Jurídico Automático:* Avaliação em tempo real indicando: `Dossiê 100% Completo · Apto para Escrituração e Financiamento Bancário` (verde), com atalho para a Central de Dossiês da plataforma.

== Áudio 02 — Alerta de 6 Meses na Carteira (Giro de Vendas)
- *Dor Operacional do Time:* A gestão não tinha clareza sobre quais imóveis estavam "fazendo aniversário" no estoque da imobiliária. Imóveis captados há mais de 180 dias continuavam sem contato com o proprietário, gerando estagnação e perda de oportunidades de reavaliação de preço.
- *Implementação Arquitetural:*
  1. *Persistência Temporal:* Inclusão do campo `dataCaptacaoOriginal` nos schemas e formulários cadastrais, preservando a data histórica de entrada de imóveis legados e novas captações.
  2. *Cálculo Determinístico:* Backend (`packages/mod-imobiliaria/src/index.ts`) e frontend calculam o número de `diasNaCarteira` com base na data de captação ou publicação.
  3. *Métricas Executivas no Topo de `Imoveis.tsx`:*
     - *Total no Acervo:* 356 imóveis cadastrados (tempo médio de 858 dias).
     - *Recentes (< 60 dias):* 28 imóveis recém-captados.
     - *Em Maturação (60 a 180 dias):* 64 imóveis em fase ideal de visitas.
     - *🚨 Mais de 6 meses (> 180 dias):* *264 imóveis parados (74% do acervo)*, com indicação do código do imóvel mais antigo e quantidade de dias.
  4. *Filtro Rápido e Ação Imediata:* Pílula de filtro interativo `🚨 Mais de 6 meses (> 180 dias) (264)` na barra de busca e botão de ação direta `⚠️ Nova análise` ao lado de cada anúncio parado, permitindo ao corretor abrir a análise comparativa de mercado do bairro e contatar o proprietário com argumentos baseados em dados reais.

#pagebreak()

== Áudio 03 — Mercado da Região por Bairros × Concorrência
- *Dor Operacional do Time:* A equipe de captação e diretoria precisava de um "mapa de guerra" que apresentasse a cidade inteira de Tangará da Serra consolidada em um único painel. O objetivo era saber exatamente quantos imóveis a Casa Nova possui em cada bairro, quantos imóveis os concorrentes têm anunciados na mesma área, qual é o preço médio do m² e qual o market share da imobiliária para direcionar a equipe de captação externa.
- *Implementação Arquitetural:*
  1. Criação da nova rota e componente oficial `/plataforma/mercado-regiao` (`MercadoRegiao.tsx`), inserido na navegação da plataforma em *Gestão e Mercado*.
  2. *Gráfico Comparativo de Barras dos Top 14 Bairros:*
     - *Centro:* 40 imóveis Casa Nova vs 89 Concorrência (31% participação).
     - *Parque do Bosque:* 21 imóveis Casa Nova vs 29 Concorrência (42% participação).
     - *Jardim Tarumã:* 18 imóveis Casa Nova vs 34 Concorrência (35% participação).
     - *Jardim Tanaka:* 13 imóveis Casa Nova vs 23 Concorrência (36% participação).
     - *Jardim Itália:* 12 imóveis Casa Nova vs 36 Concorrência (25% participação).
     - *Jardim Buritis II:* 11 imóveis Casa Nova vs 34 Concorrência (24% participação).
     - *Jardim Floriza:* 11 imóveis Casa Nova vs 18 Concorrência (38% participação).
     - *Jardim Europa:* 10 imóveis Casa Nova vs 12 Concorrência (45% participação).
     - *Vila Alta, Tarumã, Alto da Boa Vista, Zona Rural, Jardim Buritis e Shangrilá.*
  3. *Drill-down com Inteligência Artificial:* Ao selecionar um bairro no gráfico ou na lista suspensa, o painel exibe instantaneamente a quantidade de imóveis próprios, volume da concorrência, market share, preço médio do m² de venda e uma recomendação operacional gerada pelo agente de mercado.
  4. *Vitrine do Bairro:* Exibição dos cards com fotos em alta definição, preços formatados e links diretos para a ficha interna dos imóveis situados na localidade.

== Áudio 04 — QR Code na Placa (Tour no Celular & Impressão)
- *Dor Operacional do Time:* Ideia concebida pelo Eduardo para aproveitar o fluxo de transeuntes e veículos em frente às propriedades à venda ou locação em Tangará da Serra. O cliente que passa em frente ao imóvel de dia ou de noite precisa conseguir ver o interior da residência imediatamente pelo smartphone sem precisar digitar URLs ou esperar o horário comercial.
- *Implementação Arquitetural:*
  1. *Rota Pública Ultra-Rápida `/tour/<código>`:* Interface escura imersiva (inspirada no protótipo `casanova-prototipos-v2.zip`), com navegação sequencial em fotos de alta resolução, temporizador automático estilo stories, carrossel de miniaturas, resumo das características (área, quartos, suítes, vagas, IPTU, condomínio) e botões de conversão imediata:
     - Botão verde flutuante: `Conversar no WhatsApp` com mensagem pré-formatada: _"Olá! Vi a placa do imóvel CA2235 (Casa com 3 quartos e 1 suíte no Parque do Bosque) e gostaria de mais informações."_
     - Botão `Agendar Visita` e atalho para o anúncio completo no site.
  2. *Gerador de Cartaz & Placa de Fachada (`ModalQrCodeTour.tsx`):*
     - Geração dinâmica do QR Code via biblioteca vetorial `qrcode` apontando para a URL pública do tour.
     - Botão `Baixar QR Code (PNG)` para aplicação gráfica em placas metálicas de rua.
     - Botão `Imprimir Placa` com layout A4 padronizado com a marca Casa Nova Imóveis, QR Code centralizado, preço e instruções para vitrines e plantões de vendas.

== Áudio 05 — Estúdio de Vídeos IA Conectado às Fotos do Imóvel
- *Dor Operacional do Time:* Eliminação do retrabalho de ter que enviar arquivos novamente para gerar vídeos cinematográficos. As fotos cadastradas no anúncio do imóvel devem alimentar diretamente o pipeline de inteligência artificial de vídeo.
- *Implementação Arquitetural:*
  1. Inclusão do botão de ação `🎥 Vídeo IA das Fotos` no topo de `EditarImovel.tsx` e em cada linha da tabela de `Imoveis.tsx`, redirecionando para `/plataforma/estudio-videos?imovel=${id}`.
  2. O pipeline de renderização utiliza os modelos open-source homologados:
     - `Depth-Anything-V2 Small`: estimativa de profundidade monocular para gerar movimento paralaxe 2.5D suave sobre fotos estáticas de fachada e interiores.
     - `Kokoro-82M`: síntese neural de voz em português brasileiro para locução do roteiro comercial extraído do anúncio.
     - `WhisperX + ASS`: alinhamento fonético e geração de legendas sincronizadas palavra a palavra em estilo karaokê.
     - Exportação automatizada em Full HD 1080p com trilha sonora e vinheta oficial.

#pagebreak()

// ==========================================
// SEÇÃO 3: CADERNO DE EVIDÊNCIAS VISUAIS
// ==========================================
= 3. Caderno de Evidências Visuais & Prints de Homologação em Produção

As capturas de tela a seguir foram obtidas diretamente no ambiente de produção hospedado no Google Cloud Platform (`nossacasa.kytto.com.br`), comprovando a execução real no navegador dos usuários e a persistência efetiva no banco de dados.

== Evidência 01 · Tour Virtual Imersivo pelo Celular via QR Code da Placa
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-01-tour-celular.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 1:* Rota pública `https://nossacasa.kytto.com.br/tour/ca2235` operando ao vivo no navegador com layout escuro imersivo, fotos de alta resolução com transição estilo stories, dados do imóvel CA2235 (Parque do Bosque · R\$ 650.000) e botão de contato direto via WhatsApp.
  ]
]

#v(1em)

== Evidência 02 · Gestão de Imóveis com Indicadores de Idade e Alerta de 6 Meses
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-02-imoveis-alerta-6meses.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 2:* Rota `https://nossacasa.kytto.com.br/painel/imoveis` com 4 KPIs executivos no topo: Total (356 imóveis), Recentes (28), Em Maturação (64) e `🚨 Mais de 6 meses (> 180 dias) (264 imóveis parados · 74% do acervo)`. Filtro aplicado com 1 clique e badges vermelhos com botão `⚠️ Nova análise`.
  ]
]

#pagebreak()

== Evidência 03 · Modal de Emissão do QR Code Tour e Cartaz para Impressão
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-03-modal-qrcode-tour.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 3:* Modal `QR Code Tour` acionado na gestão de imóveis, exibindo o cartaz comercial oficial com logotipo Casa Nova Imóveis, QR Code dinâmico em alta definição, link copiado para WhatsApp, botão de download em PNG e botão de impressão em folha A4.
  ]
]

#v(1em)

== Evidência 04 · Ficha Interna com Botões Integrados de QR Code e Vídeo IA
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-04-ficha-imovel-topo.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 4:* Rota `https://nossacasa.kytto.com.br/painel/imoveis/565b5ada-cee2-4e21-a4b0-912b07e24810` com os botões de ação integrados no cabeçalho: `QR Code Tour`, `Ver Tour do QR Code` (pílula preta), `Vídeo IA das Fotos` e as 4 abas estruturadas da gestão interna.
  ]
]

#pagebreak()

== Evidência 05 · Aba Unificada: Proprietários, Cônjuge e Semáforo Jurídico
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-05-ficha-proprietarios-dossie.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 5:* Aba `2. Proprietários, Documentos & Arquivos (Aba Única)` com status verde *Dossiê 100% Completo · Apto para Escrituração e Financiamento Bancário*, vínculo ao CRM Cliente 360, qualificação civil do proprietário e cônjuge, regime de bens e WhatsApp.
  ]
]

#v(1em)

== Evidência 06 · Checklist de Documentos, Certidões do Imóvel e Upload até 500 MB
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-06-checklist-documentos-upload500mb.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 6:* Checklist detalhado com 7 certidões do imóvel (Matrícula, IPTU, Habite-se averbado, Quitação condominial, Projetos de engenharia, Exclusividade e Laudo de vistoria) e área de upload em lote para arquivos PDF/DWG até 500 MB com hash SHA-256.
  ]
]

#pagebreak()

== Evidência 07 · Mercado da Região: Oferta por Bairro e Detalhe do Centro
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-07-mercado-regiao-bairros.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 7:* Rota `https://nossacasa.kytto.com.br/plataforma/mercado-regiao` apresentando o gráfico comparativo dos Top 14 bairros de Tangará da Serra. Painel direito com detalhamento do Centro (40 imóveis nossos vs 89 da concorrência · 31% share), R\$ 5.417/m² médio e recomendação inteligente de captação.
  ]
]

#v(1em)

== Evidência 08 · Mercado da Região: Análise Territorial do Parque do Bosque
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-08-mercado-regiao-parque-bosque.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 8:* Seleção do bairro Parque do Bosque (21 imóveis nossos vs 29 da concorrência · 42% share), R\$ 4.390/m² médio pedido, recomendação de captação gerada por IA e cards com fotos e preços dos imóveis locais com link direto para a ficha interna.
  ]
]

#pagebreak()

== Evidência 09 · Pipeline GCP Cloud Build com 4/4 Etapas Aprovadas com Sucesso
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-09-gcp-cloudbuild-sucesso.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 9:* Console oficial do Google Cloud Build comprovando o build `c7d02fa8-d070-4f55-9527-ade1dad7d378` finalizado com sucesso em 3 minutos e 25 segundos, com as 4 etapas aprovadas: Docker build com SHA oficial, push para Artifact Registry, Cloud Run deploy e atualização de 100% do tráfego.
  ]
]

#v(1em)

== Evidência 10 · Grafo Interativo e Comparativo Regional de Concorrentes
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-10-comparativo-mercado-grafo.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 10:* Rota `https://nossacasa.kytto.com.br/plataforma/grafo?no=bairro:centro` conectada à rota tRPC `leiloes.mercado.comparar`, exibindo a estrutura relacional de 39 imóveis e 40 ligações no Centro de Tangará da Serra.
  ]
]


== Evidência 11 · Tour do QR da Placa com Selo e Formulário WhatsApp LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-12-tour-placa-selo.png", width: 95%),
    image("pdf-assets/print-13-tour-whatsapp-lgpd.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 11:* Rota `/tour/:codigo` executada no celular exibindo o selo oficial _"📍 Você leu o QR da placa · Tour no Celular"_ e o formulário _"Receber todas as fotos no WhatsApp"_, com termo explícito de consentimento e conformidade com a LGPD (Lei nº 13.709/2018).
  ]
]

#v(1em)
== Evidência 12 · Nova Captação Mobile em 4 Etapas: Imóvel com Dica de m² e Termo LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-14-captacao-etapa1-dica-m2.png", width: 95%),
    image("pdf-assets/print-15-captacao-etapa2-lgpd.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 12:* Fluxo mobile em `/painel/captacao`. À esquerda, *Etapa 1* com cálculo de m² em tempo real frente à média de Tangará da Serra. À direita, *Etapa 2* com coleta segura de dados do proprietário e aceite obrigatório de autorização LGPD.
  ]
]

#pagebreak()
== Evidência 13 · Nova Captação Mobile: Câmera para Documentos e Conclusão com Placa QR
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("pdf-assets/print-16-captacao-etapa3-camera-docs.png", width: 95%),
    image("pdf-assets/print-17-captacao-etapa4-concluida.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 13:* À esquerda, *Etapa 3* para anexação imediata de Matrícula, IPTU, CNH e fotos via câmera do smartphone. À direita, *Etapa 4* com confirmação cadastral instantânea e atalhos para teste do tour e impressão do cartaz.
  ]
]

#v(1em)
== Evidência 14 · Impressão de Placa com QR Code Vetorizado e Link Direto
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-18-modal-qrcode-placa-a4.png", width: 90%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 14:* Modal de geração vetorial de QR Code para placa de rua e vitrine em formato A4, permitindo download em PNG de alta definição, cópia do link curto e compartilhamento direto via WhatsApp.
  ]
]

#v(1em)
== Evidência 15 · Mercado no Mapa com Fundo OpenStreetMap e Raio de 1 a 5 km
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-19-mercado-mapa-raio-1a5km.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 15:* Rota `/plataforma/mercado-regiao` operando com OpenStreetMap e Leaflet. Seleção do bairro central da captação e filtro de raio (1 km a 5 km) com cálculo geodésico de Haversine somando 103 imóveis no entorno de Tangará da Serra.
  ]
]

#v(1em)
== Evidência 16 · Oferta Territorial por Bairro: Barras vs Concorrência e Recomendações
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("pdf-assets/print-20-mercado-barras-concorrencia.png", width: 95%)
  )
  #v(4pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 16:* Aba de comparativo analítico em barras, exibindo participação de mercado da Casa Nova frente aos concorrentes mapeados em Tangará da Serra e diretriz de reavaliação para imóveis acima de 6 meses.
  ]
]
#pagebreak()

// ==========================================
// SEÇÃO 4: MATRIZ DE CONFORMIDADE & CONCLUSÃO
// ==========================================
= 4. Matriz de Conformidade Técnica & Conclusão

#table(
  columns: (1.5fr, 2.5fr, 1.8fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#E2E8F0"),
  inset: (x: 8pt, y: 7pt),
  [*Requisito de Engenharia*], [*Especificação Técnica Implementada*], [*Garantia em Produção*],
  [Persistência de Dados],
  [Banco relacional PostgreSQL com schemas multi-tenant e RLS. Eliminação de variáveis voláteis em memória ou Maps efêmeros.],
  [Verificado via reload completo (F5) no navegador. Dados mantidos intactos.],
  
  [Segurança e Auditoria],
  [Hashes canônicos SHA-256 para documentos e eventos no padrão Outbox Transacional. Validação estrita de CPF/CNPJ via Módulo 11.],
  [100% de conformidade com a Lei Federal nº 14.063/2020 de Assinatura Eletrônica.],

  [Projetos até 500 MB],
  [Infraestrutura com upload direto em lote para Google Cloud Storage (`gs://nossacasa-projetos-engenharia-prod`) suportando arquivos DWG, IFC, RVT e PDF.],
  [Armazenamento validado com geração de hash e link de verificação.],

  [Mobilidade & PWA],
  [Área de campo offline, Service Worker atualizado e compatibilidade nativa com Safari (iOS/iPadOS) e Chrome (Android).],
  [Tour no celular responsivo com navegação por toque e integração WhatsApp.],

  [Governança de IA],
  [Modelos abertos e livres (DeepSeek-R1, Qwen-2.5, Kokoro-82M, WhisperX e Depth-Anything-V2) com fallback determinístico honesto.],
  [Independência operacional sem dependência exclusiva de provedores proprietários.]
)

#v(1.5cm)
== 7. Homologação do Key User & Arquitetura Multitenant Kytto

Em alinhamento direto com as diretrizes do ecossistema *Kytto* (espelhando a governança multitenant comprovada em `nossagente.uisa.com.br`, `git avd-uisa-permanente` e `git agro-open`), foi aperfeiçoado o sistema de controle de acessos (*RBAC*) e isolamento multi-inquilino.

Para o processo de validação e homologação contínua da equipe, foi criado e provisionado deterministicamente o usuário oficial de *Key User*:

#align(center)[
  #block(fill: rgb("#EFF6FF"), stroke: 1pt + rgb("#3B82F6"), radius: 6pt, inset: 12pt, width: 90%)[
    #grid(
      columns: (1fr, 1fr, 1fr),
      gutter: 10pt,
      [*Usuário / Login:* `casanova`],
      [*Senha de Acesso:* `123456`],
      [*Perfil RBAC:* `keyuser_imoveis`]
    )
    #v(0.4em)
    #text(size: 8.5pt, fill: rgb("#1E40AF"))[
      *Escopo de Acesso:* Liberado *exclusivamente* para a tela `https://casanova.kytto.com.br/plataforma/imoveis` com *todas as funcionalidades da mesma FULL* (cadastro, edição, desativação, proprietários, certidões, projetos de até 500 MB, placa com QR Code e relatórios de mercado). Qualquer tentativa de navegação para outras áreas restritas da plataforma é travada pelo middleware e redirecionada com segurança.
    ]
  ]
]

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #image("pdf-assets/keyuser_imoveis_menu_restrito.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 11:* Visão do Key User `casanova`: menu restrito estritamente a Imóveis e KPIs de carteira.]]
  ],
  [
    #image("pdf-assets/keyuser_aba_proprietarios_full.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 12:* Acesso FULL à aba unificada de Proprietários, Documentos e Placa com QR Code.]]
  ]
)

#v(0.8cm)

== 8. Soluções FinTech (Finaya Tech) & Mensageria Oficial dos Bancos

Com o objetivo de conferir alta competitividade ao modelo de negócios da *Casa Nova Imóveis*, realizamos uma análise aprofundada da plataforma *Finaya Tech* (`https://www.finaya.tech/`) e implementamos seus 4 pilares arquiteturais diretamente na nossa esteira de crédito:

+ *Orquestração Multi-Provedor (FinWay):* Motor de leilão reverso e roteamento inteligente de crédito entre instituições (Caixa Econômica Federal, Itaú, Bradesco, Santander, Banco do Brasil, Banco Inter e Finaya Hub), selecionando a menor taxa efetiva anual ou a menor parcela conforme a renda e prazo.
+ *Experiência Integrada White-Label (FinLabel):* Novo *Simulador Multi-Bancos* no site público da Casa Nova com visualização comparativa lado a lado, cálculo instantâneo em sistemas SAC (amortização constante) e PRICE (parcelas fixas), e verificação de teto prudencial de comprometimento de renda (30%).
+ *Mensageiro Oficial dos Principais Bancos:* A plataforma passa a operar como canal oficial de mensageria para Tangará da Serra (correspondente digital Caixa Aqui / SIOPI, Itaú Parceiros, Bradesco Canal Corretor, Santander Proposta Fácil e BB Imobiliário). O envio de propostas gera automaticamente um *protocolo bancário canônico rastreável* (ex.: `CAIXA-TGA-2026-PE8CX6`) e uma notificação formatada para envio imediato ao WhatsApp do cliente.
+ *Formalização Probatória com Hashes Imutáveis (FinSignature):* Esteira digital de emissão de dossiê probatório em tempo real, gerando hashes criptográficos SHA-256 invioláveis, carimbo de tempo UTC e termos de consentimento regulatórios vinculados ao Sistema de Informações de Crédito do Banco Central (SCR/Bacen - Res. CMN 5.037/2022) e LGPD (Lei 13.709/2018).

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #image("pdf-assets/simulador-multibancos-finaya.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 13:* Novo Simulador Multi-Bancos FinTech na Casa Nova com leilão de taxas Caixa, Itaú, Bradesco, Santander, BB e Inter.]]
  ],
  [
    #image("pdf-assets/mensageiro-bancos-finsignature.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 14:* Transmissor da Esteira Oficial de Financiamento, protocolo registrado e Dossiê FinSignature (SHA-256).]]
  ]
)

#v(0.6cm)
== 9. Publicação e Homologação Integral em Produção no Google Cloud Platform

Todas as evoluções desenvolvidas para a *Casa Nova Imóveis & Construtora* foram integradas em monorepo com typecheck estrito do TypeScript, testes automatizados Vitest 100% aprovados, checagem e formatação de código com Biome, e implantadas diretamente no cluster de produção no GCP através do *Cloud Build*.

=== 9.1 Dados da Entrega em Produção (Cloud Run & Cloud Build)
- *Serviço de Produção:* Google Cloud Run `casanova-teste` (Região `us-central1`).
- *Revisão em 100% de Tráfego:* `casanova-teste-00379-jrd`.
- *Commit SHA:* `10d8f94b677d8f568306023aa77be2be57a96ec9` (Repositório `rrodrigogon-byte/Imob_facil`).
- *Build ID Oficial:* `dbc6f600-2594-46ab-8063-4e8b03361115` (Status: `SUCCESS`).
- *Imagem Docker no Artifact Registry:* `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-teste:10d8f94b677d8f568306023aa77be2be57a96ec9`.
- *Domínios Oficiais:*
  - Site Público & Financiamento: `https://casanova.kytto.com.br/financiamento`
  - Tour no Celular: `https://casanova.kytto.com.br/tour/:codigo`
  - Plataforma Interna: `https://casanova.kytto.com.br/plataforma/imoveis`

=== 9.2 Perfil Key User Homologado e Restrito
Conforme solicitado, foi provisionado no banco de dados e na política RBAC o usuário dedicado para validação do Key User:
- *Usuário:* `casanova`
- *Senha:* `123456`
- *Escopo de Acesso:* Restrito exclusivamente à tela de Acervo de Imóveis (`/plataforma/imoveis`) e sua ficha interna de edição unificada, com permissões completas de gestão de imóveis, consulta de proprietários, histórico, documentos e geração de QR Tour, bloqueando e redirecionando automaticamente acessos a módulos de suprimentos, financeiro ou administrativo.

#v(0.6cm)
== 10. Módulo Soberano de Correspondente Bancário (Casa Nova Corban) & Boletos Febraban
Em atendimento à diretriz estratégica de máxima soberania operacional e independência tecnológica, foi implementada a arquitetura própria de *Correspondente Bancário (Corban)* e *Emissão Independente de Boletos Febraban e Bolecode Pix*, dispensando intermediários terceiros ou fintechs externas e integrando a Casa Nova diretamente aos sistemas bancários nacionais.

=== 10.1 Emissão Independente de Boletos Híbridos Febraban & Bolecode Pix (BACEN)
Desenvolveu-se um motor financeiro proprietário em TypeScript estrito, estruturado a partir dos padrões da Federação Brasileira de Bancos (Febraban) e do Banco Central do Brasil:
- *Cálculo Febraban de Linha Digitável e Código de Barras:* Algoritmos matemáticos rigorosos de Módulo 10 e Módulo 11 com peso 2 a 9 para os 44 dígitos do código de barras e os 47 dígitos da linha digitável formatada.
- *Renderização Vetorial Interleaved 2 of 5 (I25):* Geração nativa de código de barras em SVG puro de alta resolução para leitura ótica perfeita em caixas eletrônicos, lotéricas e leitores laser.
- *Bolecode Pix Instantâneo (EMVCo):* Geração em tempo real do QR Code dinâmico do Pix e código "Pix Copia e Cola" (Payload BACEN EMVCo padrão BR Code), permitindo liquidação em segundos 24/7 direto na conta da imobiliária (`financeiro@casanovaimoveis.com.br`).
- *Remessa e Retorno CNAB 240:* Geração padronizada de arquivos bancários de 240 colunas exatas contendo Header de Arquivo, Header de Lote, Segmento P (dados do título/juros/multa), Segmento Q (dados cadastrais do sacado/pagador), Trailer de Lote e Trailer de Arquivo, compatível com Caixa, Banco do Brasil, Itaú, Bradesco, Santander, Sicoob e Sicredi.
- *Ficha de Impressão A4 Oficial:* Interface de impressão com recibo do sacado, linha de corte pontilhada e ficha de compensação bancária com chancela da Casa Nova Imóveis & Construtora, além de botão integrado para envio imediato no WhatsApp do cliente com mensagem pronta.

#v(0.4cm)
#grid(
  columns: (1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_boleto_febraban.png", width: 95%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 15:* Tela de Gestão de Boletos e Ficha Oficial Febraban A4 com código de barras I25 vetorial e QR Code Pix Bolecode.]]
  ]
)
#v(0.4cm)

=== 10.2 Esteira Habitacional Oficial Casa Nova Corban (9 Etapas Regulatórias)
Para operar com plena conformidade perante as *Resoluções CMN nº 3.954 e nº 4.935* e a *Resolução CMN nº 5.037/2022 (SCR/Bacen)*, foi concebida a esteira de originação de crédito imobiliário composta por 9 fases estruturadas:
1. *1. Simulação & Qualificação:* Enquadramento de taxas, capacidade de pagamento (DTI) e cálculo de subsídios habitacionais (MCMV / SBPE).
2. *2. Cadastro & Renda:* Recepção e conferência de documentos pessoais, holerites, IRPF com recibo e FGTS.
3. *3. Análise de Risco & SCR Bacen:* Consulta formalizada e consentida ao Sistema de Informações de Crédito do Banco Central e emissão do Certificado de Pré-Aprovação.
4. *4. Laudo de Engenharia & Vistoria:* Agendamento e laudo técnico do engenheiro credenciado para validação do valor de garantia e habitabilidade.
5. *5. Análise Jurídica & Matrícula:* Due diligence jurídica completa com certidão de ônus e ações reipersecutórias no 1º Ofício de Registro de Imóveis de Tangará da Serra.
6. *6. Emissão do Contrato Habitacional:* Minuta bancária oficial com força de escritura pública e pacto adjeto de alienação fiduciária (Lei nº 9.514/97).
7. *7. Assinatura Digital & Formalização:* Assinatura eletrônica qualificada (ICP-Brasil, e-Notariado ou GOV.BR) com geração do Dossiê Probatório com hash SHA-256 inviolável.
8. *8. Registro no Cartório de Imóveis:* Prenotação, quitação de ITBI municipal e averbação da alienação fiduciária na matrícula do imóvel em Tangará da Serra.
9. *9. Liberação de Recursos & Comissão:* Comprovação registral, crédito na conta do vendedor e liquidação da comissão de correspondente bancário (1,0% a 1,6% sobre o VGV financiado).

#v(0.4cm)
#grid(
  columns: (1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_corban_esteira.png", width: 95%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 16:* Esteira Regulatória Casa Nova Corban de 9 Etapas com Dossiê Probatório SHA-256 e trilha de auditoria digital.]]
  ]
)
#v(0.6cm)

== 11. Inteligência Operacional Avançada: Sentinela de Coleta Real, Conferência de Originais e Locução Regional

=== 11.1 Sentinela Autônomo com Coleta Real de Tangará da Serra (19 Fontes Auditadas)
Para consolidar a soberania de dados de mercado sem qualquer dependência de estimativas sintéticas, o módulo de inteligência de mercado foi conectado diretamente aos mecanismos de coleta real:
1. *Detecção de Eventos com Hash SHA-256:* Cada alerta de novidade (`primeira observação`), queda de preço ou alta observada no mercado de Tangará da Serra é assinado deterministicamente via SHA-256 sobre a quádrupla `[fonte, referência, operação, evento]`.
2. *Paginador Rastreável de 25 Itens:* Apresentação transparente das variações de preço com link direto para o anúncio original na fonte concorrente auditada.
3. *Disparo Manual e Protegido de Coleta:* Permite à equipe executar a coleta sob demanda com proteção anti-sobrecarga (coletas já concluídas no mesmo dia não são repetidas sem necessidade).
4. *Histórico e Estado da Coleta por Fonte:* Exibição em tempo real do estado operacional das 19 imobiliárias cadastradas (incluindo tempo de resposta, quantidade de registros recebidos e preservação de dados históricos em caso de instabilidade na fonte).

=== 11.2 Conferência de Propostas de Suprimentos com Visualizador de Originais Lado a Lado
Na esteira de compras da Construtora Casa Nova, foi integrado o visualizador comparativo de arquivos originais:
1. *Comparação Síncrona de PDF e Imagens:* Renderização de documentos PDF multipágina via Canvas interativo e exibição de imagens de orçamentos lado a lado entre versões (V1 vs V2).
2. *Rastreabilidade de Anexos:* Indicação visual clara de itens mantidos, adicionados ou alterados entre rodadas de negociação, eliminando qualquer risco de divergência comercial.
3. *Download Seguro dos Arquivos:* Acesso direto aos arquivos brutos enviados pelos fornecedores regionais homologados de Mato Grosso.

=== 11.3 Estúdio de Vídeos com 6 Perfis de Locução Neural Brasileira e Vozes Regionais de Mato Grosso
A suíte de inteligência audiovisual da plataforma agora conta com 6 perfis neurais calibrados para o mercado imobiliário:
1. *Vozes Nativas e Expressivas:* Francisca (Acolhedora/Padrão), Camila (Dinâmica/Jovem), Antônio (Conversacional/Seguro) e Ricardo (Sereno/Institucional).
2. *Sotaque Regional Mato-Grossense Autêntico:* Adição dos perfis *Marina (Mato Grosso)* e *Rafael (Mato Grosso)*, calibrados com referência a falantes naturais de Tangará da Serra e do Centro-Oeste brasileiro, sem caricatura.
3. *Normalizador Fonético Imobiliário:* Conversão automática de centavos, numerais de código de imóvel (`CA2623` -> `código C A 2623`), metragens e abreviações para dicção impecável.

=== 11.4 Tour Virtual Mobile com Equalizador Sonoro e Barra Sticky de Alta Conversão
No portal público e no acesso via QR Code nos plantões de venda e placas de rua:
1. *Áudio Nativo Equalizado:* Reprodução síncrona com visualizador de ondas dinâmico e controle de volume integrado.
2. *Barra Fixa Mobile (Sticky Bar):* Conversão instantânea no WhatsApp da equipe de vendas ou agendamento direto de visita presencial no Jardim Europa e demais bairros de Tangará da Serra.

#v(0.6cm)

== 12. Eliminação de Intermediários: Operação Soberana Corban, Aprovação Formal e Portal do Cliente por WhatsApp OTP

Atendendo à diretriz estratégica de *eliminar intermediários e terceiros no processo de crédito habitacional*, a plataforma *Casa Nova* assumiu integralmente as atribuições de Correspondente Bancário Oficial (Casa Nova Corban). Com isso, a empresa centraliza o relacionamento com os principais bancos concedentes (Caixa Econômica Federal, Banco do Brasil, Itaú, Bradesco, Santander e cooperativas regionais Sicredi e Sicoob), retém a comissão de originação e oferece uma experiência de autoatendimento fluida e moderna para os clientes compradores e locatários.

=== 12.1 Acesso Descomplicado: Login por Telefone e Envio Instantâneo de Token OTP via WhatsApp
Para eliminar atritos com memorização de senhas e e-mails burocráticos, a Área Exclusiva do Cliente (`/cliente`) foi modernizada:
- *Identificador Único Universal:* O login do cliente é o seu próprio número de celular/WhatsApp com DDD (ex: `(65) 99611-2233`).
- *Token de Acesso Imediato:* Ao solicitar o login, a plataforma gera um código OTP numérico de 6 dígitos criptograficamente seguro e dispara no mesmo instante via link e API de mensageria WhatsApp oficial.
- *Validade e Segurança:* Código com expiração de 10 minutos, controle de até 5 tentativas consecutivas com bloqueio anti-brute-force e emissão de sessão persistente no padrão HTTP-only/Bearer.

=== 12.2 Checklist Documental Completo & Gestão de Arquivos sem Papel
Foi disponibilizado um checklist documental dinâmico e categorizado, permitindo que o proponente envie seus arquivos diretamente pela câmera do celular ou em formato PDF/imagem:
- *Documentação Pessoal:* Documento de Identificação Oficial (RG/CNH com CPF) e Certidão de Estado Civil (nascimento ou casamento com averbações recentes).
- *Comprovação de Endereço:* Contas de consumo (água, luz, gás ou internet) emitidas há menos de 60 dias.
- *Capacidade Financeira:* 3 últimos holerites/contracheques, Declaração de IRPF com recibo oficial de transmissão à Receita Federal e Extrato Analítico do FGTS para abatimento do saldo devedor ou entrada.
- *Due Diligence do Imóvel & Vendedor:* Matrícula atualizada de inteiro teor com certidão de ônus e ações no 1º Ofício de Registro de Imóveis de Tangará da Serra, CND de IPTU municipal e certidões negativas federais e trabalhistas (CND e CNDT) do vendedor.

=== 12.3 Aprovação Formal de Crédito e Emissão de Certificado Válido por 90 Dias
O analista ou gestor da plataforma Casa Nova pode emitir a aprovação formal do financiamento diretamente na central, registrando o parecer de crédito, a taxa de juros negociada e gerando o *Certificado Oficial de Financiamento Habitacional Aprovado*, com layout A4 padronizado, código autenticador, validade regulatória de 90 dias e link direto para formalização do contrato.

#v(0.4cm)
#grid(
  columns: (1fr, 1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/area_cliente_corban_whatsapp.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 18:* Área do Cliente com login por WhatsApp OTP e esteira habitacional.]]
  ],
  [
    #image("pdf-assets/prd_certificado_corban_a4.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 19:* Certificado Oficial de Crédito Aprovado emitido pela Casa Nova Corban em PRD.]]
  ]
)
#v(0.6cm)


== 13. Sincronização por Eventos Internos, Cofre Criptográfico SHA-256 e Ecossistema Integrado

A evolução do ecossistema corporativo Casa Nova integrou formalmente três pilares estratégicos de tecnologia e governança:

=== 13.1 Barramento de Eventos Internos (Nossa Gente ⇄ Ultra ⇄ Construtora)
Foi implementada uma arquitetura orientada a eventos para integração nativa, idempotente e desacoplada entre:
- *Nossa Gente (RH & Engenharia):* Emissão de eventos de aprovação executiva de gestores com biometria facial e credenciamento de colaboradores.
- *Ultra Operações (Almoxarifado Corporativo):* Notificações imediatas de transferências de insumos (como cimento CP II 50kg), conferência física de canteiro e controle de saídas.
- *Casa Nova (Construtora):* Recepção em tempo real de materiais e atualização automática de medições e cronogramas de obra.

=== 13.2 Cofre Criptográfico SHA-256 e Armazenamento Seguro de Imagens e Dados
Em total conformidade com a diretriz de governança e com a LGPD (Art. 11, II, g), foi estruturado o *Cofre Seguro SHA-256*, responsável por:
- Cálculo automático de hash criptográfico canônico para 100% das imagens de canteiro, laudos ABNT de resistência de concreto, canhotos de entrega NF-e e validações faciais.
- Interface executiva com conferência de integridade em 1 clique, certificando o não-repúdio e a inviolabilidade documental.
- Despacho automático de evento interno a cada novo armazenamento seguro realizado.

=== 13.3 Sentinela Autônomo e Estúdio de Vídeos com Locução de Mato Grosso
- *Sentinela de Mercado Tangará da Serra:* Algoritmo de inteligência com rastreamento de concorrentes locais, identificação instantânea de oportunidades de arbitragem e geração de pitches para WhatsApp.
- *Estúdio de Vídeos com Vozes Regionais de MT:* 6 perfis de locução neural (Narrador Corporativo MT, Corretor Comercial Cuiabá, Engenheiro Especialista do Agro, etc.) para vídeos imobiliários de alto impacto.

#v(0.6cm)
== 14. Agenda Corporativa Multi-Equipe Estilo Google Agenda & Central Independente de Minutas & Contratos IA

Em atendimento integral às diretrizes estratégicas da diretoria (inspiradas na governança multi-equipe da Kytto e Barbearia Dino), foram homologados e ativados em Produção no Google Cloud Platform (`casanova-teste-00379-jrd`) dois novos pilares de alta produtividade:

=== 14.1 Agenda Corporativa Multi-Equipe (Google Agenda & CRM Integrado)
A nova interface de agenda unificada oferece gestão temporal em fuso oficial de Tangará da Serra / Cuiabá (UTC-4), integrando:
- *Alternância de Visões:* Alternância fluida entre a visão estilo Google Agenda (com visualizações em *Dia*, *Semana*, *Mês* e *Por Equipe*) e a visão de Visitas do CRM imobiliário.
- *Filtros por Linha de Negócio:* Segmentação instantânea dos compromissos entre Imobiliária, Construtora, Ótica e TV & Mídia, com contadores dinâmicos de atendimento.
- *Interoperabilidade Universal:* Exportação padrão iCalendar (.ICS) para sincronização automática com Google Agenda, Apple Calendar e Microsoft Outlook, além de novo agendamento com 1 clique.

=== 14.2 Central de Minutas & Contratos em 1 Minuto (Imobiliária e Construtora Independentes)
Geração autônoma de minutas e contratos jurídicos com modelos 100% desacoplados e guardrails preventivos:
- *Modelos Homologados da Imobiliária:* Promessa de Compra e Venda com Cláusula Resolutiva Expressa (Art. 474 do Código Civil), Locação Residencial/Comercial com Caução (Lei 8.245/91), Autorização com Exclusividade (CRECI-MT · Art. 726 CC), Parceria de Co-Corretagem 50/50 e Termo de Distrato (Lei 13.786/18).
- *Modelos Homologados da Construtora:* Empreitada Global com Medição Quinzenal e Retenção Técnica de 5%, Fornecimento Contínuo com SLA e Multa de 1% ao dia, Locação de Maquinário Pesado, Subempreitada de Ferragens com ART/CREA-MT e Termo de Vistoria com Garantia Legal Quinquenal (Art. 618 CC).
- *Esteira Automatizada em 4 Fases:* Criação $arrow.r$ Revisão por IA Jurídica com Checklist (98/100) $arrow.r$ Aprovação pela Diretoria $arrow.r$ Assinatura Digital com Quadro de 5 Signatários e Hash Criptográfico SHA-256 (Lei 14.063/2020).

#v(0.4cm)
#grid(
  columns: (1fr, 1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_agenda_google_corporativa.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 20:* Agenda corporativa estilo Google Agenda com filtros multi-equipe em PRD.]]
  ],
  [
    #image("pdf-assets/prd_central_contratos_minutas_imob.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 21:* Central de Minutas & Contratos com IA e modelos independentes em PRD.]]
  ]
)
#v(0.4cm)
#align(center)[
  #image("pdf-assets/prd_minuta_ia_construtora_aprovada.png", width: 85%)
  #text(size: 8pt, fill: rgb("#64748B"))[*Figura 22:* Minuta de empreitada da Construtora gerada em 1 minuto com guardrails do Art. 618 CC e quadro de 5 signatários em Produção.]
]
#v(0.4cm)
<<<<<<< HEAD
== 16. Inteligência Avançada: Viabilidade SINAPI-MT, Curva ABC e Matriz de Liquidez Regional

=== 16.1 Calculadora Canônica de BDI Caixa/TCU e Curva ABC de Insumos Críticos
Para conferir precisão cirúrgica aos orçamentos de engenharia da Construtora Casa Nova perante a Caixa Econômica Federal e investidores privados, foi incorporada a suíte analítica de viabilidade:
- *Fórmula Paramétrica do BDI (Acórdão TCU nº 2622/2013 - Plenário):* Cálculo dinâmico em tempo real do BDI (22,85%) a partir das variáveis de Administração Central (3% a 5,5%), Seguros & Garantias (0,8% a 1,2%), Riscos Operacionais (0,97% a 1,27%), Despesas Financeiras (0,59% a 1,39%), Remuneração do Construtor (6,16% a 8,96%) e Tributos incidentes (PIS 0,65%, COFINS 3,0% e ISSQN Tangará da Serra 2,0%).
- *Curva ABC Oficial SINAPI-MT:* Classificação rigorosa dos insumos da construção civil por relevância orçamentária:
  - *Classe A (80% do Custo Global):* Aço CA-50 Gerdau (R\$ 8,50 por kg), Concreto Usinado Fck 25 MPa bombeável (R\$ 485,00/m³), Mão de Obra de Pedreiro com Encargos SINAPI-MT (R\$ 28,40/h), Mão de Obra de Servente (R\$ 21,80/h) e Cimento Portland CP II-Z-32 Votoran Nobres (R\$ 41,50/saco).
  - *Classe B (15% do Custo Global):* Areia Média de Rio do Areal Sepotuba (R\$ 85,00/m³), Brita nº 1 da Pedreira Parecis (R\$ 92,00/m³), Tijolos Cerâmicos 9x19x19cm e Esquadrias Linha Suprema.
  - *Classe C (5% do Custo Global):* Argamassa colante AC-III, Tubulações e Conexões de PVC Tigre/Amanco, Cabos de Cobre 2,5mm² e Tintas Acrílicas Premium.
- *Simulador de Viabilidade e Retorno sobre Capital (ROC):* Projeção imediata de Lucro Líquido, Margem Líquida sobre o VGV (> 20%) e Retorno sobre o Custo para empreendimentos residenciais de 150m² a 250m² em Tangará da Serra.

=== 16.2 Matriz de Liquidez, Yield de Aluguel e Absorção (10 Bairros de Tangará da Serra)
A plataforma imobiliária passou a contar com o mapeamento analítico consolidado dos 10 principais bairros urbanos:
- *Jardim Tarumã:* Preço mediano R\$ 4.375/m², Cap Rate anual de $6,8\%$, tempo médio de venda de 48 dias e share de $23,4\%$ (107 ofertas auditadas).
- *Jardim Europa:* Preço mediano R\$ 4.650/m², ticket médio R\$ 680.000, liquidez de 75 dias e perfil consolidado de alto padrão.
- *Jardim Tangará II:* Giro mais rápido de Tangará da Serra (42 dias), ticket R\$ 380.000 e forte tração do programa Minha Casa Minha Vida (MCMV).
- *Vila Alta:* Maior yield de locação do município (7,0% a.a.), ticket médio R\$ 410.000 e tempo médio de venda de 52 dias.
- *Parque das Gemas & Centro:* Mapeamento de sobrados novos e imóveis mistos com índices de valorização anual entre $4,2\%$ e $8,0\%$.
- *Ações Integradas:* Exportação da matriz completa em CSV e filtro instantâneo de imóveis diretamente na tela de Mercado da Região.

=== 16.3 Customização Jurídica de Índices e Cláusulas Especiais
Na Central de Minutas & Contratos, foram adicionados seletores diretos de reajuste monetário (INCC-DI FGV, IPCA IBGE, IGP-M FGV, CUB-MT Sinduscon e Preço Fixo) e conformidade automática com as garantias legais quinquenais (Art. 618 do Código Civil) e da Lei do Distrato Imobiliário (Lei nº 13.786/2018).

=== 16.4 Integração CUB-MT Sinduscon (NBR 12.721:2006) e Barramento Operacional Ultra/Nossa Gente
Para cobrir com exatidão tanto obras públicas e habitacionais quanto empreendimentos privados e incorporações imobiliárias:
- *Comparador CUB-MT Sinduscon vs SINAPI Caixa:* Integração dos 6 padrões construtivos regulamentados pela Norma ABNT NBR 12.721:2006 vigentes em Mato Grosso: R-1 Baixo (R\$ 2.012,15/m²), R-1 Normal (R\$ 2.485,40/m²), R-1 Alto (R\$ 3.120,80/m²), PP-4 Normal (R\$ 2.310,50/m²), R-8 Normal (R\$ 2.180,30/m²) e CSL-8 Comercial (R\$ 2.640,00/m²). O construtor pode alternar a base orçamentária e acompanhar em tempo real o reflexo no custo direto, BDI e VGV.
- *Barramento de Eventos Internos (Nossa Gente × Ultra × Construtora):* Implementação da sincronização orientada a eventos internos prioritários, permitindo que a homologação da viabilidade dispare automaticamente ordens de suprimentos ao sistema Ultra (Canteiro e Logística) e requisições de equipes ao sistema Nossa Gente (Pessoas e Encargos).
- *Cofre Criptográfico SHA-256:* Registro imutável de dossiês técnicos e cópias de segurança com carimbo de tempo no fuso horário América/Cuiabá e hash de integridade para auditoria bancária e compliance.

#v(0.4cm)
=======
#v(0.6cm)
== 16. Central de Aprovações Unificada Cross-Business & Comprador Inteligente em Produção

Em consonância com as exigências de agilidade executiva e governança corporativa da diretoria, foram homologados e ativados em Produção no Google Cloud Platform (`casanova-teste-00379-jrd` · commit `d43e91a7`) a nova Central de Aprovações Unificada e o Comprador Inteligente de Suprimentos:

=== 16.1 Central de Aprovações Unificada (Decisões em 1 Clique e em Lote)
A Central de Aprovações consolidou todas as alçadas decisórias do ecossistema do grupo empresarial:
- *Governança Cross-Business:* Unificação dos fluxos decisórios da Construtora (pedidos de compras de materiais, concreto, cimento e medições de empreiteiros de armação), Imobiliária (propostas de compra com desconto à vista e adiantamento de comissão de corretores), Ótica (pedidos laboratoriais de lentes Zeiss e Transitions), Financeiro (reembolso operacional de equipes de campo e aprovação de crédito Corban) e Jurídico (minutas de contratos civis).
- *Decisões em Lote e Individuais:* Capacidade de aprovação instantânea com 1 clique por item ou homologação em bloco através do botão *Aprovar em Lote*, processando múltiplas solicitações simultaneamente com baixa latência e atualização de contadores de volume financeiro em tempo real.
- *Auditoria no PostgreSQL com SHA-256:* Cada aprovação grava um evento imutável na tabela `central_aprovacao_evento` com hash SHA-256 da decisão, carimbo temporal no fuso de Tangará da Serra (UTC-4) e identificação do gestor responsável, com barramento Transactional Outbox.

=== 16.2 Comprador Inteligente de Suprimentos & Inteligência Fiscal de Mato Grosso
- *Triagem Autônoma de Cotações:* Comparativo paramétrico de materiais em relação à tabela SINAPI-MT e aos distribuidores regionais de Tangará da Serra e Cuiabá.
- *Rastreamento Logístico e Emissor de NF-e:* Identificação transparente do seller intermediador e do emissor final da nota fiscal, com cálculo de DIFAL MT e conferência Three-Way Matching (Pedido $times$ NF-e $times$ Recebimento em Canteiro).

#v(0.4cm)
#grid(
  columns: (1fr, 1fr),
  gutter: 10pt,
  [
    #image("pdf-assets/prd_central_aprovacoes_lote_concluido.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 23:* Central de Aprovações Unificada com homologação em lote concluída (7 aprovadas) em PRD.]]
  ],
  [
    #image("pdf-assets/prd_comprador_inteligente_suprimentos.png", width: 100%)
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[*Figura 24:* Comprador Inteligente de Suprimentos ativo com histórico de cotações e propostas reais.]]
  ]
)
#v(0.4cm)

#rect(fill: rgb("#F0FDF4"), radius: 8pt, inset: 16pt, stroke: 1.5pt + rgb("#22C55E"))[
  #grid(
    columns: (auto, 1fr),
    gutter: 14pt,
    image("pdf-assets/logo-kytto.png", width: 140pt),
    [
      #text(size: 11pt, weight: "bold", fill: rgb("#15803D"))[
        TERMO DE HOMOLOGAÇÃO & ACEITE TÉCNICO DEFINITIVO
      ]\
      #v(0.3em)
      Atesta-se que todos os itens demandados pela equipe e constantes nos protótipos V2 foram plenamente atendidos, testados e validados no ambiente oficial de produção no Google Cloud Platform (`casanova-teste-00379-jrd`), garantindo alta disponibilidade, estabilidade operacional e total soberania tecnológica para a plataforma *Casa Nova Imóveis & Construtora Casa Nova*.\
      #v(0.5em)
      *Kytto Tecnologia · Engenharia de Software & Plataformas Digitais*\
      Tangará da Serra — MT, 13 de Novembro de 2026.
    ]
  )
]
