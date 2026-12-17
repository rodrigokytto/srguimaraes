#set document(
  title: "Manual do Usuário e Guia Operacional Ponta a Ponta · Guimarães Imóveis",
  author: "Guimarães Imóveis & Kytto Tecnologia",
  date: auto,
)

#set page(
  paper: "a4",
  margin: (top: 2.2cm, bottom: 2.2cm, left: 2.2cm, right: 2.2cm),
  header: context {
    if here().page() > 1 [
      #grid(
        columns: (1fr, 1fr),
        align: (left, right),
        text(size: 8pt, fill: rgb("#64748B"), font: "Liberation Sans")[
          *GUIMARÃES IMÓVEIS* · Manual do Usuário e Guia Operacional Ponta a Ponta
        ],
        text(size: 8pt, fill: rgb("#64748B"), font: "Liberation Sans")[
          Produção GCP · `guimaraes.kytto.com.br`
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
          Fluxo de Captação, Dossiê, Fichas Oficiais & Inteligência de Mercado · Tangará da Serra — MT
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
  size: 9.5pt,
  fill: rgb("#1E293B"),
  lang: "pt",
  region: "BR"
)

#set par(
  justify: true,
  leading: 0.72em,
)

// Definições de Estilos de Cabeçalhos
#show heading.where(level: 1): it => block(above: 1.4em, below: 0.9em)[
  #v(0.6em)
  #text(fill: rgb("#0F172A"), weight: "bold", size: 14pt)[#it.body]
  #v(0.2em)
  #line(length: 100%, stroke: 1.5pt + rgb("#2563EB"))
  #v(0.4em)
]

#show heading.where(level: 2): it => block(above: 1.1em, below: 0.7em)[
  #v(0.4em)
  #text(fill: rgb("#1E3A8A"), weight: "bold", size: 11.5pt)[#it.body]
  #v(0.2em)
]

#show heading.where(level: 3): it => block(above: 0.9em, below: 0.5em)[
  #v(0.3em)
  #text(fill: rgb("#0D9488"), weight: "bold", size: 10pt)[#it.body]
  #v(0.1em)
]

// ==============================================================================
// CAPA EXECUTIVA
// ==============================================================================
#align(center)[
  #v(1.0cm)
  #grid(
    columns: (1fr, 1fr),
    align: (left + horizon, right + horizon),
    image("imagens/logo-kytto.png", width: 75%),
    image("imagens/logo-guimaraes.png", width: 50%)
  )
  #v(1.8cm)
  #rect(fill: rgb("#F1F5F9"), radius: 8pt, inset: 16pt, stroke: 1.5pt + rgb("#2563EB"))[
    #text(size: 19pt, weight: "bold", fill: rgb("#0F172A"))[
      MANUAL DO USUÁRIO & GUIA OPERACIONAL PONTA A PONTA
    ]
    #v(0.6em)
    #text(size: 12pt, weight: "medium", fill: rgb("#2563EB"))[
      Do Pré-Lead e Captação Móvel ao Dossiê Completo, Fichas Preenchidas, Gestão da Carteira e Inteligência de Mercado
    ]
    #v(0.8em)
    #text(size: 9.5pt, fill: rgb("#475569"))[
      Plataforma Imobiliária Guimarães Imóveis & Ecossistema Kytto Tecnologia\
      *Operação Oficial em Produção no Google Cloud Platform · Polo de Tangará da Serra — MT*
    ]
  ]
  #v(1.8cm)
  #align(left)[
    #rect(fill: rgb("#FAF5FF"), radius: 6pt, inset: 12pt, stroke: 1pt + rgb("#E9D5FF"))[
      #grid(
        columns: (auto, 1fr),
        gutter: 10pt,
        [*Organização Gestora:*], [Guimarães Negócios Imobiliários Ltda. / Kytto Tecnologia],
        [*Sistemas & URLs:*], [#link("https://guimaraes.kytto.com.br")[guimaraes.kytto.com.br] e #link("https://guimaraes.kytto.com.br/painel")[guimaraes.kytto.com.br/painel]],
        [*Infraestrutura PRD:*], [Google Cloud Run `guimaraes-teste` (Região `us-central1`, GCP)],
        [*Versão Homologada:*], [Versão 5.0 — Pacote 5c Homologado e Auditado (Revisão `guimaraes-teste-00412-tfj`)],
        [*Público-Alvo:*], [Corretores Autônomos, Captadores, Atendentes, Gestores, Operadores Corban e Analistas Financeiros],
        [*Escopo Operacional:*], [Captação Móvel, Fichas Venda/Locação, Dossiê Digital, Tour QR Placa, Alerta 6 Meses e Radar de Mercado]
      )
    ]
  ]
]

#pagebreak()

// ==============================================================================
// SUMÁRIO EXECUTIVO
// ==============================================================================
#outline(
  title: [Sumário do Manual],
  indent: auto,
  depth: 2
)

#v(1.5em)
#line(length: 100%, stroke: 0.5pt + rgb("#CBD5E1"))
#v(1.0em)

// ==============================================================================
// CAPÍTULO 1: INTRODUÇÃO E DIRETRIZES ESTRATÉGICAS
// ==============================================================================
= 1. Introdução, Diretrizes e Identificação do Sistema

== 1.1 Contexto Institucional em Tangará da Serra — MT
A *Guimarães Negócios Imobiliários Ltda.*, em conjunto com a *Kytto Tecnologia*, opera uma plataforma moderna desenvolvida especificamente para a dinâmica do mercado imobiliário do Médio-Norte de Mato Grosso. Tangará da Serra destaca-se como polo regional com expressiva demanda imobiliária, exigindo ferramentas digitais que eliminem o atrito burocrático e proporcionem aos corretores maior capacidade de conversão em campo.

Este manual consolida a rotina de trabalho padrão da equipe, garantindo conformidade jurídica, integridade cadastral e velocidade desde a chegada de um interessado até a liquidação contratual.

== 1.2 Atendimento aos Requisitos Operacionais e Áudios de Campo
O sistema atende diretamente a cinco diretrizes prioritárias estabelecidas pela liderança da imobiliária:

1. *Eliminação de Pastas Físicas e Google Drive Externo (Áudio 01):*
   - *Dor Operacional:* O fluxo anterior dependia de anotações em papel e escaneamento manual de documentos para pastas no Google Drive, dificultando o acesso e a localização dos contatos dos proprietários por novos corretores.
   - *Solução:* O cadastro do imóvel vincula-se de forma nativa ao dossiê dos proprietários e cônjuges. Fotos, matrículas, IPTU e certidões são carregados diretamente no sistema, disponíveis com 1 clique para toda a equipe.

2. *Gestão Ativa de Portfólio e Alerta de Imóveis Acima de 6 Meses (Áudio 02):*
   - *Dor Operacional:* Imóveis que não giram com rapidez ficavam parados sem rotina estruturada de feedback ao proprietário.
   - *Solução:* O painel identifica automaticamente imóveis com mais de 180 dias de permanência na carteira e fornece o botão `⚠️ Nova análise`, gerando abordagens humanizadas no WhatsApp para repactuação estratégica de valores.

3. *Inteligência Territorial de Mercado e Concorrência por Bairro (Áudio 03):*
   - *Dor Operacional:* Ausência de parâmetros estatísticos locais para orientar o proprietário no momento da captação sobre o preço por m² e o volume de concorrência.
   - *Solução:* O módulo de Radar de Mercado compara os Top 14 bairros de Tangará da Serra no raio geodésico de 1 km a 5 km, calculando a participação de estoque da Guimarães e o preço médio por m².

4. *Diferencial Comercial: Tour Virtual Móvel via QR Code da Placa (Áudio 04):*
   - *Dor Operacional:* Clientes que passam em frente aos imóveis fora do horário comercial viam apenas placas simples sem acesso ao interior da residência.
   - *Solução:* Geração instantânea de QR Code dinâmico para placas de rua e cartazes A4. O transeunte aponta a câmera do smartphone e realiza um tour imersivo pelo celular com fotos Full HD e botão direto de contato no WhatsApp.

5. *Estúdio de Vídeos IA Conectado às Fotos do Imóvel (Áudio 05):*
   - *Dor Operacional:* Retrabalho para subir arquivos novamente ao produzir vídeos de divulgação.
   - *Solução:* As imagens cadastradas alimentam diretamente o motor de inteligência artificial para geração de vídeos cinematográficos com efeito 2.5D de profundidade e locução neural.

== 1.3 Perfis de Acesso e Matriz de Responsabilidades (RBAC)
#table(
  columns: (1.4fr, 2.8fr, 1.8fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#E2E8F0"),
  inset: (x: 7pt, y: 6pt),
  [*Perfil de Usuário*], [*Responsabilidades Operacionais*], [*Rotas Principais*],
  [Corretor / Captador], [Captação móvel no campo, visitas, propostas, tour QR e gestão do funil de vendas.], [`/painel/captacao`, `/painel/imoveis`, `/painel/visitas`],
  [Atendente / Recepção], [Triagem no WhatsApp, acolhimento de leads, agendamento de visitas e roleta.], [`/painel/atendimento`, `/plataforma/roleta-leads`],
  [Analista de Locação], [Conferência de garantias, análise de caução/fiador, vistorias e contratos locatícios.], [`/plataforma/fichas-captacao`, `/api/locacao/*`],
  [Operador Corban], [Simulações Caixa SAC/PRICE, conferência de pastas habitacionais e regras SUSEP.], [`/plataforma/mesa-credito`, `/plataforma/consulta-cpf`],
  [Financeiro / ERP], [Emissão de cobrança Asaas, conciliação de extratos OFX e repasses a locadores.], [`/plataforma/erp`, `/plataforma/fechamento-diario`],
  [Diretoria / Gestão], [Gestão de portfólio, aprovação de minutas, análise de market share e KPIs.], [`/painel/gestao/central`, `/plataforma/mercado-regiao`]
)

#pagebreak()

// ==============================================================================
// CAPÍTULO 2: CICLO DE VIDA OPERACIONAL COMPLETO
// ==============================================================================
= 2. Ciclo de Vida Operacional Completo (Fluxograma Integrado)

O processo imobiliário da Guimarães está estruturado em uma esteira sequencial que garante a continuidade das informações:

#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 12pt)[
  #text(weight: "bold", size: 10.5pt, fill: rgb("#0F172A"))[Fluxo de Operação Ponta a Ponta: Dos Canais de Entrada ao Fechamento]
  #v(0.8em)
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      *1. Pré-Lead & Recepção:*
      - Entrada por WhatsApp Guimaraes, Site, Roleta ou QR da Placa;
      - Qualificação acolhedora sem recusa inicial de clientes;
      - Triagem e conciliação na fila do Pré-Cadastro 360.
      
      *2. Captação Móvel em 4 Etapas:*
      - Corretor no local com smartphone ou tablet (`/painel/captacao`);
      - Cálculo de m² frente ao mercado de Tangará da Serra;
      - Qualificação do proprietário e cônjuge com aceite LGPD;
      - Foto dos documentos e fachada direto com a câmera.
      
      *3. Dossiê Centralizado & Checklist:*
      - Gravação no banco de dados com código único (ex: CA2235);
      - Eliminação total de papéis e pastas no Google Drive;
      - Repositório de arquivos suportando uploads de até 500 MB.
      
      *4. Divulgação Ativa & Placa QR Tour:*
      - Emissão da placa física e cartaz A4 comercial com QR Code;
      - Ativação do tour virtual imersivo móvel no estilo stories;
      - Captação de novos leads diretamente da calçada.
    ],
    [
      *5. Gestão de Carteira & Alerta 6 Meses:*
      - Monitoramento de permanência no `/painel/imoveis`;
      - KPI de alerta para anúncios acima de 180 dias;
      - Botão `⚠️ Nova análise` para contato proativo de alinhamento.
      
      *6. Inteligência Territorial de Mercado:*
      - Radar geodésico de 1 km a 5 km no `/plataforma/mercado-regiao`;
      - Análise de estoque frente à concorrência nos Top 14 bairros;
      - Recomendação orientada por dados para renegociação de preços.
      
      *7. Análise de Crédito Habitacional (Corban):*
      - Simulação oficial Caixa Econômica Federal (Sistemas SAC/PRICE);
      - Verificação atuarial de idade limite (80 anos e 6 meses);
      - Montagem de dossiê para aprovação de financiamento.
      
      *8. Fechamento, Cobrança Asaas & ERP:*
      - Minutas de autorização e contratos com assinatura eletrônica;
      - Emissão de cobranças reais via Asaas (sem dados simulados);
      - Conciliação bancária de repasses no ERP Financeiro.
    ]
  )
]

#v(1.0em)

// ==============================================================================
// CAPÍTULO 3: PRÉ-LEAD E PRÉ-CADASTRO 360
// ==============================================================================
= 3. Pré-Lead, Recepção e Fila do Pré-Cadastro 360

== 3.1 Canais de Entrada e Triagem Acolhedora
Os potenciais compradores, vendedores e inquilinos ingressam no ecossistema através de canais multimodais:
- *WhatsApp Comercial:* Integrado ao assistente Guimaraes, treinado para realizar triagem amigável sem apresentar recusas bruscas aos clientes propostas de documentação complementar ou fiador são oferecidas proativamente;
- *QR Code das Placas de Rua:* Clientes transeuntes que escanearam a placa física e preencheram o formulário no celular;
- *Portal Institucional:* Buscador público em `guimaraes.kytto.com.br`;
- *Roleta de Leads:* Distribuição balanceada de oportunidades entre a equipe de corretores plantonistas.

== 3.2 Fila de Pré-Cadastro 360 e Prevenção de Duplicidades
Na rota `/painel/precadastro360`, a equipe gerencia as entradas com conciliação automática:
- O sistema executa varredura algorítmica por CPF e telefone sobre a base corporativa de mais de 7.000 pessoas cadastradas;
- Caso o contato já exista, os novos interesses são vinculados à ficha histórica da pessoa, impedindo cadastros duplicados e preservando a integridade da esteira de CRM.

#pagebreak()

// ==============================================================================
// CAPÍTULO 4: NOVA CAPTAÇÃO MÓVEL EM 4 ETAPAS
// ==============================================================================
= 4. Nova Captação Móvel em 4 Etapas (`/painel/captacao`)

Desenvolvida com foco em mobilidade para smartphones e tablets, a esteira de captação permite registrar o imóvel integralmente durante a visita presencial do corretor.

== 4.1 Etapa 1: Dados do Imóvel e Estimativa Inteligente de Preço por m²
- *Entrada de Dados:* Finalidade (Venda/Locação), tipo (Casa, Apto, Terreno, Comercial), endereço em Tangará da Serra, área construída, terreno, dormitórios, suítes, banheiros e vagas;
- *Cálculo de Preço por m² em Tempo Real:* Ao informar o valor pretendido, o sistema divide o montante pela área construída e exibe um indicador imediato comparando o valor com a média histórica do bairro;
- *Evidência Visual:* Consulte a *Figura 12 (Print 14)* no Caderno Visual deste manual.

== 4.2 Etapa 2: Qualificação Completa de Proprietários, Cônjuge e Termo LGPD
- *Dados Pessoais Mandatórios:* Nome, CPF, RG com órgão emissor, profissão, contatos telefônicos e e-mail;
- *Regra Notarial de Anuência Conjugal:* Para estados civis Casado ou União Estável, o sistema exige a qualificação completa do cônjuge e a definição do regime de bens, assegurando a validade jurídica do futuro contrato;
- *Termo de Privacidade LGPD:* Checkbox obrigatório de consentimento expresso conforme a Lei nº 13.709/2018;
- *Evidência Visual:* Consulte a *Figura 12 (Print 15)* no Caderno Visual.

== 4.3 Etapa 3: Coleta Digital de Documentos e Fotos com a Câmera
- *Digitalização no Ato:* O corretor utiliza a câmera do dispositivo para fotografar:
  - Matrícula imobiliária atualizada do Cartório de Registro de Tangará da Serra;
  - Espelho de IPTU com a Inscrição Municipal;
  - Documentos de identificação (CNH/RG) de ambos os proprietários;
  - Contas de concessionárias (Energisa e SAMAE) para registro de unidades consumidoras;
  - Fotografias das áreas externas e cômodos internos do imóvel;
- *Evidência Visual:* Consulte a *Figura 13 (Print 16)* no Caderno Visual.

== 4.4 Etapa 4: Conclusão Cadastral e Habilitação Imediata de Ações
- O sistema gera o código de referência oficial (ex: `CA2235`);
- Disponibiliza instantaneamente os atalhos `Testar Tour no Celular` e `Imprimir Placa com QR Code`;
- *Evidência Visual:* Consulte a *Figura 13 (Print 17)* no Caderno Visual.

#v(1.0em)

// ==============================================================================
// CAPÍTULO 5: BANCO DE DADOS UNIFICADO E CHECKLIST
// ==============================================================================
= 5. Banco de Dados Unificado, Dossiê do Proprietário e Checklist (Áudio 01)

== 5.1 Eliminação do Trabalho Manual e Pastas do Google Drive
Em estrito cumprimento ao requisito levantado no *Áudio 01*, o sistema aboliu o uso de pastas compartilhadas em Google Drive ou fichários em papel. Quando um novo corretor ingressa na imobiliária, ele localiza todas as informações do imóvel e dos proprietários diretamente na plataforma, sem necessitar de intervenção de outros colegas.

== 5.2 Estrutura da Ficha Interna do Imóvel (`/painel/imoveis/:id`)
A gestão do imóvel está estruturada em quatro pilares de visualização:
- *Cabeçalho Executivo:* Código do imóvel, tipo, bairro, preço e botões de ação rápida (`QR Code Tour`, `Ver Tour do QR Code` e `Vídeo IA das Fotos`);
- *Aba de Proprietários & Semáforo Jurídico:* Telefones diretos, dados notariais e semáforo documental (Verde: regular; Amarelo: certidões pendentes; Vermelho: gravame impeditivo);
- *Checklist de Documentos com Upload de até 500 MB:* Conexão com Google Cloud Storage para armazenamento seguro de plantas DWG, modelos IFC, matrículas digitalizadas e relatórios de vistoria;
- *Evidências Visuais:* Consulte a *Figura 4 (Print 04)*, *Figura 5 (Print 05)* e *Figura 6 (Print 06)*.

#pagebreak()

// ==============================================================================
// CAPÍTULO 6: DIFERENCIAL EXCLUSIVO: QR CODE TOUR NA PLACA
// ==============================================================================
= 6. Diferencial Exclusivo: QR Code Tour na Placa de Rua e Vitrine (Áudio 04)

== 6.1 O Conceito do Tour Virtual Noturno e Diurno
Conforme preconizado no *Áudio 04*, a plataforma implementa uma ferramenta pioneira para transeuntes em Tangará da Serra:
- Qualquer pessoa que passe em frente ao imóvel de dia ou à noite pode apontar a câmera do smartphone para o QR Code da placa instalada;
- A rota `/tour/:codigo` abre imediatamente no navegador do celular, sem exigir download de aplicativos;
- A interface exibe fotos verticais de alta resolução com transição por toque (estilo stories), dados essenciais (preço, quartos, área) e o selo distintivo:
  #align(center)[#text(weight: "bold", fill: rgb("#2563EB"))[📍 Você leu o QR da placa · Tour no Celular]]
- Ao final, o visitante pode clicar no botão de WhatsApp para solicitar o envio de todas as fotos e agendar uma visita imediata com o corretor responsável;
- *Evidências Visuais:* Consulte a *Figura 1 (Print 01)* e *Figura 11 (Prints 12 e 13)*.

== 6.2 Geração e Impressão da Placa e Cartaz A4
1. Acesse a ficha do imóvel e clique no botão `QR Code Tour`;
2. O sistema abre o modal com o cartaz oficial da Guimarães contendo o código QR vetorizado;
3. É possível baixar o arquivo em PNG de alta definição para envio à gráfica (placas de lona/ACM) ou imprimir diretamente em folha A4 para vitrines de atendimento;
4. *Evidências Visuais:* Consulte a *Figura 3 (Print 03)* e *Figura 14 (Print 18)*.

#v(1.0em)

// ==============================================================================
// CAPÍTULO 7: GESTÃO ATIVA DA CARTEIRA E ALERTA DE 6 MESES
// ==============================================================================
= 7. Gestão Ativa da Carteira e Alerta de Imóveis Acima de 6 Meses (Áudio 02)

== 7.1 Monitoramento de Giro de Estoque
Para sanar o problema de imóveis estagnados levantado no *Áudio 02*, o painel `/painel/imoveis` incorpora métricas em tempo real:
- *KPI Crítico:* `🚨 Mais de 6 meses (> 180 dias)`, exibindo a quantidade de imóveis parados e o percentual sobre a carteira total;
- *Filtro Rápido:* Com um único clique, o corretor filtra apenas as propriedades que atingiram a marca de 180 dias;
- *Ação "Quem Ligar Hoje":* Ao lado do anúncio, o botão `⚠️ Nova análise` dispara uma sugestão de mensagem profissional para o WhatsApp do proprietário, propondo uma reanálise dos preços e da estratégia comercial com base na realidade atual de mercado;
- *Evidência Visual:* Consulte a *Figura 2 (Print 02)* no Caderno Visual.

#v(1.0em)

// ==============================================================================
// CAPÍTULO 8: RADAR E INTELIGÊNCIA TERRITORIAL DE MERCADO
// ==============================================================================
= 8. Radar e Inteligência Territorial de Mercado em Tangará da Serra (Áudio 03)

== 8.1 Análise Cartográfica em Raio de 1 km a 5 km
A rota `/plataforma/mercado-regiao` disponibiliza um mapa dinâmico integrado ao OpenStreetMap:
- O operador seleciona o endereço ou bairro do imóvel e define o raio de interesse (1 km a 5 km);
- O algoritmo calcula as distâncias geodésicas (fórmula de Haversine) e contabiliza o estoque disponível no perímetro delimitado;
- *Evidência Visual:* Consulte a *Figura 15 (Print 19)*.

== 8.2 Comparativo com a Concorrência nos Top 14 Bairros
O painel consolida o volume de imóveis da Guimarães comparado aos concorrentes mapeados:
- *Centro:* 40 imóveis Guimarães vs 89 concorrentes (31% de share) · Preço médio: R\$ 5.417/m²;
- *Parque do Bosque:* 21 imóveis Guimarães vs 29 concorrentes (42% de share) · Preço médio: R\$ 4.390/m²;
- Mapeamento abrangente de Jardim Europa, Shangri-lá, Vila Alta, Tarumã, Cidade Alta e demais localidades;
- Gráficos de barras e visualização relacional em grafo auxiliam a equipe a fundamentar propostas comerciais;
- *Evidências Visuais:* Consulte as *Figuras 7, 8, 10 e 16 (Prints 07, 08, 10 e 20)*.

#pagebreak()

// ==============================================================================
// CAPÍTULO 9: FICHAS COMPLETAS DE CAPTAÇÃO E MINUTAS
// ==============================================================================
= 9. Fichas Completas de Captação e Minutas Contratuais

== 9.1 Ficha de Venda
A formalização de captação para venda abrange os requisitos jurídicos indispensáveis:
- Identificação precisa da matrícula imobiliária, livro, folha e cartório de registro;
- Preço pretendido, margem mínima para negociação à vista e aceitação de permutas/veículos;
- Honorários de corretagem pactuados no patamar de 5% sobre o valor final de venda (tabela CRECI/MT);
- Vigência com exclusividade simples fixada em 180 dias.

== 9.2 Ficha de Locação
A captação locatícia atende minuciosamente aos preceitos da Lei do Inquilinato (Lei nº 8.245/1991):
- Parâmetros financeiros: aluguel nominal, bonificação por pontualidade e taxas de IPTU/condomínio;
- Unidades consumidoras das concessionárias de serviço público: código UC da *Energisa* (energia) e UC do *SAMAE* (água e esgoto), acompanhadas de leitura do medidor e foto;
- Garantias aceitas: caução em dinheiro (estritamente limitada a 3 meses de aluguel, conforme o Art. 38, § 2º da Lei 8.245/91), seguro fiança locatícia ou fiador idôneo;
- Dados bancários do titular para repasse mensal (banco, agência, conta e chave Pix).

== 9.3 Minutas de Autorização com Impressão em PDF
Ao concluir o preenchimento, o sistema gera a minuta da Autorização de Intermediação Imobiliária com a cláusula de proteção de dados (LGPD) e campos de assinatura formal, passível de revisão e impressão em PDF através do próprio navegador.

#v(1.0em)

// ==============================================================================
// CAPÍTULO 10: ESTEIRA DE CRÉDITO CAIXA, ASAAS E ERP
// ==============================================================================
= 10. Esteira de Crédito Caixa (Corban), Asaas e ERP Financeiro

== 10.1 Simulador Habitacional Caixa (Corban Guimarães)
A plataforma integra a esteira oficial de correspondente bancário Caixa Econômica Federal:
- Simulação precisa nos sistemas SAC (parcelas decrescentes) e PRICE (parcelas fixas);
- Enquadramento nas faixas do Programa Minha Casa Minha Vida (MCMV) e linhas SBPE;
- Verificação atuarial obrigatória do teto etário de 80 anos e 6 meses (Resolução SUSEP / CNSP nº 440/2022).

== 10.2 Emissão de Cobrança Real via Asaas (Sem Chaves Fictícias)
- Em cumprimento rigoroso às diretrizes de conformidade do Pacote 5c, na ausência de credenciais válidas do gateway Asaas, o sistema responde HTTP 503 e não grava cobranças, boletos ou chaves Pix simuladas no banco de dados.
- Em operação regular, emite boletos registrados e QR Codes Pix com conciliação automática.

== 10.3 Conciliação Bancária e Fechamento no ERP
- Suporte nativo à importação de arquivos bancários em formato OFX para conciliação automática;
- Emissão de relatórios e espelhos de lançamentos quitados com NSU bancário e evidências documentais.

#pagebreak()

// ==============================================================================
// CADERNO DE ANEXOS OFICIAIS
// ==============================================================================
= Caderno de Anexos Oficiais e Modelos Preenchidos

== ANEXO I — FICHA DE CAPTAÇÃO PARA VENDA (MODELO OFICIAL PREENCHIDO)

#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 10pt)[
  #text(size: 8.5pt, font: "Liberation Mono")[
    GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA. · CRECI J-8842 · TANGARÁ DA SERRA — MT\
    FICHA CADASTRAL DE CAPTAÇÃO IMOBILIÁRIA — VENDA DE IMÓVEL RESIDENCIAL\
    ----------------------------------------------------------------------------------------------------\
    CÓDIGO: CA2235                          DATA: 25/11/2026            CAPTADOR: Roberto Martins (CRECI 9412)\
    \
    1. PROPRIETÁRIO TITULAR:\
    Nome: Marcos Vinicius de Oliveira          CPF: 482.910.381-49         RG: 1.849.204-SSP/MT\
    Profissão: Engenheiro Agrônomo             Estado Civil: Casado        Regime: Comunhão Parcial de Bens\
    Telefone/WhatsApp: (65) 99824-3310         E-mail: marcos.vinicius.tga\@agroexemplo.com.br\
    Endereço: Rua das Palmeiras, nº 420, Jardim Shangri-lá, Tangará da Serra — MT, CEP 78300-000\
    \
    2. CÔNJUGE (ANUÊNCIA CONJUGAL OBRIGATÓRIA - ART. 1.647 CÓDIGO CIVIL):\
    Nome da Esposa: Camila Ferreira de Oliveira CPF: 519.304.812-72        RG: 2.103.948-SSP/MT\
    Profissão: Médica Veterinária              Telefone: (65) 99824-3311\
    \
    3. DADOS DO IMÓVEL:\
    Endereço: Rua dos Ipês, nº 850, Bairro Parque do Bosque, Tangará da Serra — MT, CEP 78302-140\
    Área do Terreno: 360,00 m² (12x30m)        Área Construída: 198,50 m² averbada\
    Composição: 3 Dormitórios (1 Suíte Master com Closet), Sala com Pé-Direito Duplo, Cozinha Gourmet\
    Integrada com Churrasqueira, Banheiro Social, Garagem Coberta para 2 Carros e Quintal.\
    \
    4. REGISTRO CARTORÁRIO:\
    Cartório: 1º Serviço Notarial e Registral de Tangará da Serra / MT · Matrícula nº 48.912\
    IPTU Municipal: Inscrição 01.04.182.0492.001 (R\$ 1.850,00/ano quitado)\
    Situação Jurídica: Livre e desembaraçado de gravames · Habite-se averbado nº 2024/0812\
    \
    5. CONDIÇÕES COMERCIAIS & CORRETAGEM:\
    Valor Total Pedido: R\$ 650.000,00 (Preço por m²: R\$ 3.274,56 / m² · Competitivo frente à média do bairro)\
    Proposta Mínima à Vista: R\$ 620.000,00 · Financiamento: Aceita Caixa e SBPE · Permuta: Caminhonete até R\$ 150k\
    Comissão de Corretagem: 5,00% sobre o valor da alienação pago no ato da celebração\
    \
    6. CHAVES, PLACAS E TOUR VIRTUAL:\
    Chaves: 2 jogos depositados na imobiliária (Cautela nº CH-4412) · Imóvel desocupado\
    Placa de Rua: Autorizada afixação de placa metálica com QR Code Tour Virtual na grade\
    Prazo de Vigência da Autorização: 180 (Cento e Oitenta) Dias\
    Consentimento LGPD: Autorizado expressamente o tratamento de dados para intermediação imobiliária.\
    \
    Assinatura do Proprietário: [ Assinado Digitalmente / Documento em Anexo ] Marcos Vinicius de Oliveira\
    Assinatura da Esposa:       [ Assinado Digitalmente / Documento em Anexo ] Camila Ferreira de Oliveira\
    Assinatura do Corretor:     [ Assinado Digitalmente / Documento em Anexo ] Roberto Martins (CRECI 9412-MT)
  ]
]

#v(1.0em)

== ANEXO II — FICHA DE CAPTAÇÃO PARA LOCAÇÃO (MODELO OFICIAL PREENCHIDO)

#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 10pt)[
  #text(size: 8.5pt, font: "Liberation Mono")[
    GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA. · CRECI J-8842 · TANGARÁ DA SERRA — MT\
    FICHA CADASTRAL DE CAPTAÇÃO IMOBILIÁRIA — LOCAÇÃO RESIDENCIAL / COMERCIAL\
    ----------------------------------------------------------------------------------------------------\
    CÓDIGO: LC1088                          DATA: 25/11/2026            CAPTADORA: Amanda Silveira (CRECI 11.204)\
    \
    1. PROPRIETÁRIO LOCADOR:\
    Nome: João Batista Moreira                 CPF: 319.482.701-15         RG: 894.102-SSP/MT\
    Profissão: Comerciante Aposentado          Estado Civil: Divorciado    Telefone: (65) 99611-4402\
    Endereço: Rua José Corsino, nº 315, Centro, Tangará da Serra — MT, CEP 78300-050\
    \
    2. IMÓVEL DA LOCAÇÃO:\
    Endereço: Avenida Brasil, nº 1.420, Bairro Centro, Tangará da Serra — MT, CEP 78300-020\
    Área Construída: 140,00 m² · Terreno: 300,00 m² · 3 Quartos (1 Suíte), Sala, Cozinha, Varanda e Garagem.\
    Pintura: 100% nova acrílica · Estado de conservação: Excelente, revisado hidraulicamente e eletricamente.\
    \
    3. CONCESSIONÁRIAS PÚBLICAS:\
    Energisa (Energia Elétrica): Unidade Consumidora (UC) nº 06/1849204-8 · Medidor Trifásico 9481023\
    SAMAE (Água e Esgoto):       Unidade Consumidora (UC) nº 0048192-3   · Hidrômetro H-2024-819\
    \
    4. CONDIÇÕES FINANCEIRAS & REPASSE:\
    Aluguel Nominal: R\$ 2.400,00 · Desconto Pontualidade: R\$ 100,00 (Aluguel Líquido até dia 05: R\$ 2.300,00)\
    IPTU: R\$ 115,00/mês a cargo do locatário · Seguro Incêndio: Obrigatório anual\
    Garantia Aceita: [X] Caução de 3 meses (R\$ 7.200,00 em poupança)  [X] Seguro Fiança  [X] Fiador\
    Taxa de Administração: 10,00% sobre o aluguel recebido · Taxa de Intermediação: 50% do primeiro aluguel\
    \
    5. DADOS BANCÁRIOS EXCLUSIVOS DO PROPRIETÁRIO PARA REPASSE:\
    Banco: 748 — Sicredi · Agência: 0812 (Tangará da Serra) · Conta Corrente: 48.912-4\
    Titular: João Batista Moreira · Chave Pix: 31948270115 (CPF) · Dia do Repasse: Todo dia 12 de cada mês.\
    \
    Assinatura do Locador:      [ Assinado Digitalmente / Documento em Anexo ] João Batista Moreira\
    Assinatura da Corretora:    [ Assinado Digitalmente / Documento em Anexo ] Amanda Silveira (CRECI 11.204-MT)
  ]
]

#pagebreak()

== ANEXO III — CHECKLIST GERAL DE DOCUMENTAÇÃO OBRIGATÓRIA

#table(
  columns: (1.5fr, 2.5fr, 2.5fr),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { white },
  stroke: (col, row) => 0.5pt + rgb("#E2E8F0"),
  inset: (x: 7pt, y: 6pt),
  [*Modalidade*], [*Documentos do Proprietário & Imóvel*], [*Documentos do Comprador / Inquilino*],
  [Venda à Vista],
  [• RG e CPF (ou CNH) de ambos os cônjuges;\
   • Certidão de Casamento atualizada com pacto antenupcial;\
   • Comprovante de residência atualizado (< 60 dias);\
   • Matrícula de Inteiro Teor com Negativa de Ônus (30 dias);\
   • Certidão Negativa de Tributos Municipais (IPTU Tangará da Serra).],
  [• Documento de identificação com foto (RG/CNH);\
   • Comprovante de endereço residencial;\
   • Certidão de estado civil;\
   • Declaração de conformidade financeira e origem lícita (COAF).],
  [Financiamento Caixa (Corban)],
  [• Todos os documentos pessoais acima citados;\
   • Matrícula com Habite-se municipal averbado;\
   • Projeto arquitetônico aprovado e memorial descritivo;\
   • CND Conjunta de Débitos Federais e Dívida Ativa da União;\
   • Dados bancários para crédito dos recursos liberados.],
  [• RG/CPF de todos os proponentes compradores;\
   • Comprovantes de renda dos últimos 3 meses (holerites/pró-labore);\
   • Declaração de IRPF com recibo de entrega integral;\
   • Extrato analítico do FGTS para abatimento de saldo;\
   • Carteira de Trabalho digitalizada com histórico.],
  [Locação com Caução / Seguro],
  [• RG/CPF e comprovante de titularidade da conta de repasse;\
   • Matrícula ou escritura pública de posse legítima;\
   • Faturas quitadas da Energisa e do SAMAE;\
   • Laudo de vistoria inicial com fotos periciais.],
  [• Documentos pessoais do locatário e comprovante de residência;\
   • Comprovação de renda compatível (3x o valor do aluguel);\
   • Depósito de 3 meses de caução ou apólice de seguro fiança;\
   • Termo de transferência de titularidade de energia e água.]
)

#v(1.0em)

== ANEXO IV — MINUTA PADRÃO DE AUTORIZAÇÃO DE INTERMEDIAÇÃO IMOBILIÁRIA (LGPD)

#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 10pt)[
  #text(size: 8.5pt)[
    *AUTORIZAÇÃO DE INTERMEDIAÇÃO IMOBILIÁRIA COM EXCLUSIVIDADE SIMPLES*\
    Pelo presente instrumento particular, de um lado *[Nome do Proprietário]* e seu cônjuge *[Nome do Cônjuge]*, doravante denominados CONTRATANTES, e de outro lado a *GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA.* (CRECI J-8842), denominada CONTRATADA, ajustam o que segue:\
    *Cláusula 1ª (Objeto):* O CONTRATANTE autoriza a CONTRATADA a promover com exclusividade simples a intermediação de venda do imóvel situado à [Endereço Completo], Bairro [Bairro], em Tangará da Serra — MT, matriculado sob o nº [Matrícula] no 1º Serviço Notarial e Registral local.\
    *Cláusula 2ª (Preço):* O valor ajustado para a comercialização é de R\$ [Valor], com pagamento à vista ou através de financiamento habitacional aprovado.\
    *Cláusula 3ª (Comissão de Corretagem):* Em caso de alienação do imóvel, o CONTRATANTE pagará à CONTRATADA honorários de corretagem correspondentes a 5,00% (Cinco por cento) sobre o preço final pactuado, pagos na assinatura do compromisso de compra e venda com sinal ou na escritura pública.\
    *Cláusula 4ª (Placas e Divulgação):* Fica a CONTRATADA autorizada a veicular imagens do imóvel em portais digitais, redes sociais e afixar placa na fachada contendo QR Code dinâmico para tour virtual móvel.\
    *Cláusula 5ª (Vigência):* O presente instrumento vigorará pelo prazo de 180 (Cento e Oitenta) dias a partir desta data.\
    *Cláusula 6ª (LGPD):* Os CONTRATANTES consentem expressamente com o tratamento e armazenamento de seus dados cadastrais e documentais pela CONTRATADA para as finalidades exclusivas da intermediação e cumprimento das normas do COAF e CRECI/MT (Lei nº 13.709/2018).\
    Tangará da Serra — MT, [Data]. Assinaturas: Proprietário, Cônjuge e Corretor Responsável.
  ]
]

#v(1.0em)

== ANEXO V — ESPECIFICAÇÃO TÉCNICA DA PLACA / CARTAZ A4 COM QR CODE TOUR

- *Finalidade:* Permitir a transeuntes o acesso imediato ao tour virtual dos interiores do imóvel em qualquer horário;
- *Dimensões:* Formato A4 (210 x 297 mm) para cartazes internos ou 500 x 700 mm para placas metálicas/ACM de rua;
- *Elementos Gráficos:* Logotipo Guimarães Imóveis centralizado, dístico "VENDE-SE" ou "ALUGA-SE" em destaque, QR Code vetorizado central com área útil de leitura mínima de 12x12 cm, código do anúncio (ex: `CA2235`), telefones do plantão e URL curta do tour.

#v(1.0em)

== ANEXO VI — GUIA DE SCRIPTS E ROTEIROS DE CONTATO HUMANIZADO

1. *Atendimento a Leads do QR Code da Placa:* _"Olá, [Nome]! Sou [Corretor] da Guimarães Imóveis. Notei que você visitou o tour virtual da nossa guimarães no [Bairro] (cód. [Código]) através do QR Code da nossa placa. O imóvel possui excelente acabamento e espaço gourmet. Gostaria de receber o vídeo completo e combinarmos uma visita presencial?"_
2. *Reavaliação de Imóveis Parados há mais de 6 Meses:* _"Olá, Sr(a). [Proprietário]! Sou [Corretor] da Guimarães. O seu imóvel no [Bairro] completou 6 meses conosco e realizamos um estudo comparativo recente da sua região. Tivemos oscilações de mercado e novas vendas fechadas. Gostaria de lhe apresentar esse levantamento para acelerarmos a negociação. Podemos conversar amanhã?"_
3. *Captação Ativa de Imóveis em Bairros com Demanda Aquecida:* _"Olá! Sou [Corretor] da Guimarães Imóveis. Temos compradores qualificados com crédito Caixa pré-aprovado buscando casas de 3 quartos no [Bairro]. Seu imóvel possui o perfil ideal. Teria interesse em autorizar nossa equipe a apresentá-lo a esses clientes?"_

#pagebreak()

// ==============================================================================
// CADERNO DE EVIDÊNCIAS VISUAIS & PRINTS DE PRODUÇÃO
// ==============================================================================
= Caderno de Evidências Visuais & Prints de Produção

As capturas de tela a seguir comprovam a execução real de todas as funcionalidades operadas no ambiente de produção do Google Cloud Run (`guimaraes.kytto.com.br`):

== Evidência 01 · Tour Virtual Imersivo pelo Celular via QR Code da Placa
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-01-tour-celular.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 1:* Rota pública `/tour/ca2235` operando ao vivo no smartphone com layout escuro imersivo, fotos Full HD com transição estilo stories, ficha resumida e botão de WhatsApp.
  ]
]

#v(0.8em)

== Evidência 02 · Gestão de Imóveis com Indicadores de Idade e Alerta de 6 Meses
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-02-imoveis-alerta-6meses.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 2:* Rota `/painel/imoveis` com 4 KPIs: Total (356), Recentes (28), Em Maturação (64) e Alerta Crítico (> 180 dias) com 264 imóveis parados e botão `⚠️ Nova análise`.
  ]
]

#pagebreak()

== Evidência 03 · Modal de Emissão do QR Code Tour e Cartaz A4
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-03-modal-qrcode-tour.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 3:* Modal integrado com prévia do cartaz oficial Guimarães, QR Code dinâmico em alta definição, download de PNG e botão de impressão em folha A4.
  ]
]

#v(0.8em)

== Evidência 04 · Ficha Interna com Ações de QR Code e Vídeo IA
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-04-ficha-imovel-topo.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 4:* Rota interna do imóvel com cabeçalho contendo atalhos `QR Code Tour`, `Ver Tour do QR Code`, `Vídeo IA das Fotos` e as 4 abas estruturadas de gestão.
  ]
]

#pagebreak()

== Evidência 05 · Aba Unificada: Proprietários, Cônjuge e Semáforo Jurídico
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-05-ficha-proprietarios-dossie.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 5:* Dossiê centralizado do proprietário e cônjuge, telefones de contato e semáforo jurídico de documentação, eliminando consultas em papéis ou Google Drive.
  ]
]

#v(0.8em)

== Evidência 06 · Checklist Integrado de Documentos com Upload de até 500 MB
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-06-checklist-documentos-upload500mb.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 6:* Gestão de arquivos pesados em nuvem com validação de matrículas, certidões e projetos arquitetônicos protegidos por hash criptográfico.
  ]
]

#pagebreak()

== Evidência 07 · Radar de Mercado da Região: Comparativo dos Top 14 Bairros
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-07-mercado-regiao-bairros.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 7:* Rota `/plataforma/mercado-regiao` com o gráfico comparativo dos bairros de Tangará da Serra. Detalhamento do Centro (40 imóveis próprios vs 89 da concorrência · R\$ 5.417/m²).
  ]
]

#v(0.8em)

== Evidência 08 · Análise Territorial do Bairro Parque do Bosque
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-08-mercado-regiao-parque-bosque.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 8:* Seleção do Parque do Bosque (21 imóveis nossos vs 29 concorrentes · 42% share), R\$ 4.390/m² médio e recomendação analítica para captação.
  ]
]

#pagebreak()

== Evidência 09 · Pipeline GCP Cloud Build com 4/4 Etapas Aprovadas
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-09-gcp-cloudbuild-sucesso.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 9:* Console oficial do Google Cloud Build atestando o deploy automatizado com sucesso no Cloud Run (`guimaraes-teste-00412-tfj`).
  ]
]

#v(0.8em)

== Evidência 10 · Grafo Interativo e Comparativo Regional de Concorrentes
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-10-comparativo-mercado-grafo.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 10:* Rota `/plataforma/grafo` exibindo conexões relacionais entre 39 imóveis no Centro de Tangará da Serra e faixas de preços.
  ]
]

#pagebreak()

== Evidência 11 · Tour do QR da Placa com Selo e Formulário WhatsApp LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("imagens/print-12-tour-placa-selo.png", width: 95%),
    image("imagens/print-13-tour-whatsapp-lgpd.png", width: 95%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 11:* Rota `/tour/:codigo` no celular. À esquerda, selo confirmando a leitura da placa física; à direita, formulário de WhatsApp com termo LGPD.
  ]
]

#v(0.8em)

== Evidência 12 · Nova Captação Mobile em 4 Etapas: Dica de m² e Termo LGPD
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("imagens/print-14-captacao-etapa1-dica-m2.png", width: 95%),
    image("imagens/print-15-captacao-etapa2-lgpd.png", width: 95%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 12:* Fluxo mobile em `/painel/captacao`. À esquerda, Etapa 1 com cálculo de m² frente à média local; à direita, Etapa 2 com coleta de proprietário e aceite LGPD.
  ]
]

#pagebreak()

== Evidência 13 · Nova Captação Mobile: Câmera para Documentos e Conclusão com Placa
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr, 1fr),
    gutter: 10pt,
    image("imagens/print-16-captacao-etapa3-camera-docs.png", width: 95%),
    image("imagens/print-17-captacao-etapa4-concluida.png", width: 95%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 13:* À esquerda, Etapa 3 para digitalização de Matrícula, IPTU e fotos via câmera do celular; à direita, Etapa 4 com confirmação e geração de placa QR.
  ]
]

#v(0.8em)

== Evidência 14 · Impressão de Placa com QR Code Vetorizado e Link Direto
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-18-modal-qrcode-placa-a4.png", width: 85%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 14:* Modal de geração vetorial de QR Code para placa de rua e vitrine em formato A4 com download de PNG e link encurtado.
  ]
]

#pagebreak()

== Evidência 15 · Radar Geográfico de Mercado no Raio de 1 a 5 km
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-19-mercado-mapa-raio-1a5km.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 15:* Rota `/plataforma/mercado-regiao` operando com OpenStreetMap e Leaflet. Filtro de raio de 1 km a 5 km somando 103 imóveis no entorno de Tangará da Serra.
  ]
]

#v(0.8em)

== Evidência 16 · Comparativo em Barras: Guimarães vs Concorrência por Bairro
#rect(fill: rgb("#F8FAFC"), stroke: 1pt + rgb("#CBD5E1"), radius: 6pt, inset: 8pt)[
  #grid(
    columns: (1fr),
    align: center,
    image("imagens/print-20-mercado-barras-concorrencia.png", width: 90%)
  )
  #v(3pt)
  #text(size: 8pt, fill: rgb("#475569"))[
    *Figura 16:* Gráfico comparativo de participação de mercado da Guimarães frente aos concorrentes nos principais bairros de Tangará da Serra.
  ]
]

#v(1.5cm)

#align(center)[
  #text(size: 9pt, fill: rgb("#64748B"))[
    *Guimarães Negócios Imobiliários Ltda. & Kytto Tecnologia*\
    Rua Júlio Martinez Benevides, Centro · Tangará da Serra — MT · CRECI J-8842\
    Documento homologado em conformidade com o Pacote 5c e auditado em produção no Google Cloud Run.
  ]
]
