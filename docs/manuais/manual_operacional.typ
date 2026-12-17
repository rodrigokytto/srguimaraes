#set document(
  title: "Manual Operacional da Plataforma Integrada Kytto & Guimarães Imóveis",
  author: "Rodrigo Ribeiro Gonçalves - Diretoria de Tecnologia e Operações",
  date: auto
)

// Configuração geral de página
#set page(
  paper: "a4",
  margin: (top: 3.0cm, left: 3.0cm, bottom: 2.0cm, right: 2.0cm),
  header: context {
    let page_num = counter(page).get().first()
    // Conforme ABNT NBR 14724, números só aparecem na parte textual (a partir da Introdução, pág. 7)
    if page_num >= 7 {
      align(right, text(size: 10pt, fill: rgb("#64748B"), font: "Liberation Sans")[
        *KYTTO ERP & GUIMARAES IMÓVEIS* | Manual Operacional #h(1fr) #page_num
      ])
    }
  },
  footer: context {
    let page_num = counter(page).get().first()
    if page_num >= 7 {
      align(center, text(size: 9pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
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
  fill: rgb("#1E293B")
)

#set par(
  justify: true,
  leading: 0.78em,
  spacing: 1.0em,
  first-line-indent: 1.25cm
)

// Estilo de títulos numerados padrão ABNT NBR 6024
#set heading(numbering: "1.1.1.1")

#show heading: it => block(
  above: if it.level == 1 { 2.0em } else { 1.4em },
  below: 0.8em,
  breakable: false,
  [
    #if it.numbering != none {
      text(weight: "bold", fill: if it.level == 1 { rgb("#0F172A") } else { rgb("#1E293B") })[
        #counter(heading).display()
        #h(0.8em)
      ]
    }
    #if it.level == 1 {
      text(size: 12.5pt, weight: "bold", fill: rgb("#0F172A"), font: "Liberation Sans", upper(it.body))
    } else if it.level == 2 {
      text(size: 11.5pt, weight: "bold", fill: rgb("#1E293B"), font: "Liberation Sans", it.body)
    } else {
      text(size: 11pt, weight: "bold", style: "italic", fill: rgb("#334155"), font: "Liberation Sans", it.body)
    }
  ]
)

// Estilo de Figuras ABNT
#show figure.caption: it => block(
  above: 0.6em,
  below: 0.3em,
  align(center)[
    #text(size: 9.5pt, weight: "bold", fill: rgb("#0F172A"))[
      #it.supplement #context { it.counter.display(it.numbering) } – #it.body
    ]
  ]
)

#show figure: it => block(
  spacing: 1.2em,
  breakable: false,
  align(center)[
    #it.caption
    #v(0.2em)
    #it.body
    #v(0.2em)
  ]
)

// Caixas de Destaque / Notas Operacionais
#let nota(titulo, corpo) = block(
  fill: rgb("#F1F5F9"),
  stroke: (left: 4pt + rgb("#0284C7")),
  inset: (x: 14pt, y: 10pt),
  radius: (right: 6pt),
  width: 100%,
  spacing: 1.1em,
  breakable: false,
  [
    #text(size: 9.5pt, weight: "bold", fill: rgb("#0284C7"))[#titulo] \
    #v(0.2em)
    #text(size: 9.5pt, fill: rgb("#334155"))[#corpo]
  ]
)

#let aviso(titulo, corpo) = block(
  fill: rgb("#FEF2F2"),
  stroke: (left: 4pt + rgb("#DC2626")),
  inset: (x: 14pt, y: 10pt),
  radius: (right: 6pt),
  width: 100%,
  spacing: 1.1em,
  breakable: false,
  [
    #text(size: 9.5pt, weight: "bold", fill: rgb("#DC2626"))[#titulo] \
    #v(0.2em)
    #text(size: 9.5pt, fill: rgb("#991B1B"))[#corpo]
  ]
)

#let sucesso(titulo, corpo) = block(
  fill: rgb("#F0FDF4"),
  stroke: (left: 4pt + rgb("#16A34A")),
  inset: (x: 14pt, y: 10pt),
  radius: (right: 6pt),
  width: 100%,
  spacing: 1.1em,
  breakable: false,
  [
    #text(size: 9.5pt, weight: "bold", fill: rgb("#16A34A"))[#titulo] \
    #v(0.2em)
    #text(size: 9.5pt, fill: rgb("#166534"))[#corpo]
  ]
)

// Tag de Link de Acesso Operacional Direto
#let link_acesso(url) = align(center)[
  #v(-0.2em)
  #box(
    fill: rgb("#EFF6FF"),
    stroke: 0.6pt + rgb("#3B82F6"),
    inset: (x: 10pt, y: 3.5pt),
    radius: 3pt,
    [
      #text(size: 8.5pt, weight: "bold", fill: rgb("#1D4ED8"))[Link de Acesso:] #h(0.4em)
      #text(size: 8.5pt, fill: rgb("#2563EB"))[#link(url)[#url]]
    ]
  )
  #v(0.3em)
]

// -----------------------------------------------------------------------------
// PÁGINA 1: CAPA (ABNT NBR 14724)
// -----------------------------------------------------------------------------
#place(top + center)[
  #grid(
    columns: (1fr, 1fr),
    align: (left, right),
    [
      #image("assets/logo-kytto.svg", width: 140pt)
    ],
    [
      #image("assets/logo-guimaraes.png", width: 150pt)
    ]
  )
]

#v(4.5cm)

#align(center)[
  #set text(hyphenate: false)
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[
    KYTTO TECNOLOGIA DA INFORMAÇÃO LTDA\
    GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA (CRECI J 6949)
  ]
  
  #v(3.2cm)
  
  #text(size: 17pt, weight: "bold", fill: rgb("#0F172A"))[
    MANUAL OPERACIONAL INTEGRADO\
    DA PLATAFORMA
  ]
  
  #v(0.6cm)
  
  #text(size: 12pt, weight: "medium", fill: rgb("#334155"))[
    Guia Prático Passo a Passo: Do Login à Publicação de Imóveis, Geração de QR Code Dinâmico, Emissão e Homologação de Placas Gráficas/3D, Estúdio de Vídeos com IA e Dossiê de Crédito 360
  ]
  
  #v(1.0cm)
  
  #text(size: 11pt, weight: "bold", fill: rgb("#0284C7"))[
    VERSÃO CORPORATIVA OFICIAL • DEPLOY EM PRODUÇÃO
  ]
]

#v(1fr)

#align(center)[
  #text(size: 11pt, weight: "bold", fill: rgb("#0F172A"))[
    TANGARÁ DA SERRA – MT\
    2026
  ]
]

#pagebreak()

// -----------------------------------------------------------------------------
// PÁGINA 2: FOLHA DE ROSTO (ABNT NBR 14724)
// -----------------------------------------------------------------------------
#align(center)[
  #text(size: 12pt, weight: "bold", fill: rgb("#0F172A"))[
    RODRIGO RIBEIRO GONÇALVES\
    EQUIPE DE ENGENHARIA DE PRODUTO & OPERAÇÕES
  ]
  
  #v(4.0cm)
  
  #text(size: 15pt, weight: "bold", fill: rgb("#0F172A"))[
    MANUAL OPERACIONAL INTEGRADO DA PLATAFORMA:\
    CADASTRO, PUBLICIDADE GRÁFICA, TOURS VIRTUAIS, ESTÚDIO DE VÍDEOS COM INTELIGÊNCIA ARTIFICIAL E CRÉDITO 360
  ]
]

#v(2.5cm)

#align(right)[
  #block(width: 55%, [
    #set par(justify: true, first-line-indent: 0pt, leading: 0.65em)
    #text(size: 10pt, fill: rgb("#334155"))[
      Manual de Operação Técnica e Procedimento Operacional Padrão (POP), elaborado em conformidade com as normas ABNT NBR 14724 e NBR 10520, destinado ao treinamento e capacitação de corretores, gestores de captação, designers, analistas de crédito e operadores do ecossistema integrado Kytto ERP e Guimarães Imóveis.
    ]
    
    #v(0.8em)
    #text(size: 10pt, fill: rgb("#334155"))[
      *Unidade Mantenedora:* Guimarães Imóveis\
      *Plataforma Homologada:* guimaraes.kytto.com.br\
      *Infraestrutura:* Google Cloud Run (us-central1)
    ]
  ])
]

#v(1fr)

#align(center)[
  #text(size: 11pt, weight: "bold", fill: rgb("#0F172A"))[
    TANGARÁ DA SERRA – MT\
    2026
  ]
]

#pagebreak()

// -----------------------------------------------------------------------------
// PÁGINA 3: RESUMO (ABNT NBR 6028)
// -----------------------------------------------------------------------------
#align(center)[
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[RESUMO]
]

#v(1.5em)

#set par(justify: true, first-line-indent: 1.25cm, leading: 0.85em)

Este manual operacional estabelece as diretrizes normativas e as instruções técnicas detalhadas para a operação integrada da plataforma imobiliária desenvolvida pela Kytto Tecnologia para a Guimarães Imóveis (CRECI J 6949), sediada em Tangará da Serra, Mato Grosso. O documento contempla integralmente todo o fluxo operacional do ecossistema, abrangendo: (a) procedimentos de autenticação segura via credenciais corporativas, duplo fator de autenticação (2FA) e autenticação biométrica via chaves criptográficas (Passkeys); (b) ambientação e navegação no painel de gestão modular; (c) protocolo completo de cadastro, precificação, georreferenciamento e inclusão de mídias fotográficas de alta definição (HDR) de imóveis residenciais, comerciais e rurais; (d) publicação e distribuição multicanal sincronizada entre o portal oficial e os principais portais parceiros (ZAP, VivaReal e Imovelweb); (e) motor de geração dinâmica de QR Codes de alta precisão com correção de erro nível H e integração a tours virtuais interativos; (f) emissão automatizada e especificações de impressão gráfica para Placas de Fachada formato A3, cartazes A4 de vitrine e renderização tridimensional (Mockup 3D); (g) operação do Estúdio de Vídeos com Inteligência Artificial, dotado de renderização gráfica acelerada por GPU, síntese de voz neural humanizada em português brasileiro com sotaque regional mato-grossense, geração dinâmica de legendas e automação de cortes verticais para Reels e TikTok; e (h) execução de diligência documental de crédito e consulta cadastral unificada com módulo Open Finance (leitura segura de extrato OFX) e semáforo de risco documental. Apresenta-se, portanto, como instrumento indispensável para assegurar a uniformidade, celeridade e segurança jurídica nas operações cotidianas da imobiliária.

#v(1.5em)

#text(weight: "bold")[Palavras-chave:] Gestão Imobiliária. Kytto ERP. Guimarães Imóveis. QR Code Dinâmico. Placas Imobiliárias A3. Estúdio de Vídeos com IA. Locução Neural pt-BR. Tangará da Serra.

#pagebreak()

// -----------------------------------------------------------------------------
// PÁGINA 4: LISTA DE SIGLAS E ABREVIAÇÕES
// -----------------------------------------------------------------------------
#align(center)[
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[LISTA DE SIGLAS E ABREVIAÇÕES]
]

#v(1.5em)

#set par(justify: true, first-line-indent: 0pt, leading: 0.75em)

#grid(
  columns: (80pt, 1fr),
  row-gutter: 0.9em,
  [*2FA*], [Autenticação em Dois Fatores (_Two-Factor Authentication_)],
  [*ABNT*], [Associação Brasileira de Normas Técnicas],
  [*API*], [Interface de Programação de Aplicações (_Application Programming Interface_)],
  [*BACEN*], [Banco Central do Brasil],
  [*CDN*], [Rede de Distribuição de Conteúdo (_Content Delivery Network_)],
  [*CMYK*], [Ciano, Magenta, Amarelo e Preto (Padrão de Cores para Impressão Gráfica)],
  [*CPF*], [Cadastro de Pessoas Físicas (Receita Federal do Brasil)],
  [*CRECI*], [Conselho Regional de Corretores de Imóveis],
  [*DPI*], [Pontos por Polegada (_Dots Per Inch_ - Resolução de Impressão)],
  [*GPU*], [Unidade de Processamento Gráfico (_Graphics Processing Unit_)],
  [*HDR*], [Grande Alcance Dinâmico (_High Dynamic Range_ - Qualidade de Imagem)],
  [*IA*], [Inteligência Artificial],
  [*LGPD*], [Lei Geral de Proteção de Dados Pessoais (Lei Federal nº 13.709/2018)],
  [*MTE*], [Ministério do Trabalho e Emprego],
  [*OFX*], [_Open Financial Exchange_ (Formato Padronizado de Extrato Bancário)],
  [*POP*], [Procedimento Operacional Padrão],
  [*PS*], [Poliestireno (Substrato Plástico Rígido para Placas de Fachada)],
  [*QR Code*], [Código de Resposta Rápida (_Quick Response Code_)],
  [*RGB*], [Vermelho, Verde e Azul (_Red, Green, Blue_ - Sistema de Cor em Telas)],
  [*SEO*], [Otimização para Mecanismos de Busca (_Search Engine Optimization_)],
  [*TCU*], [Tribunal de Contas da União],
  [*TLS*], [Segurança da Camada de Transporte (_Transport Layer Security_)],
  [*TOTP*], [Senha Temporária de Uso Único Baseada em Tempo (_Time-Based One-Time Password_)],
  [*TTS*], [Conversão de Texto em Fala (_Text-to-Speech_ / Locução Neural Sintética)],
  [*UV*], [Radiação Ultravioleta / Cura de Tinta Gráfica por Luz Ultravioleta]
)

#pagebreak()

// -----------------------------------------------------------------------------
// PÁGINA 5: SUMÁRIO (ABNT NBR 6027)
// -----------------------------------------------------------------------------
#outline(
  title: [SUMÁRIO],
  indent: 1.5em,
  depth: 3
)

#pagebreak()

// -----------------------------------------------------------------------------
// PÁGINA 6: LISTA DE FIGURAS E ILUSTRAÇÕES
// -----------------------------------------------------------------------------
#outline(
  title: [LISTA DE FIGURAS E ILUSTRAÇÕES],
  target: figure.where(kind: image)
)

#pagebreak()

// -----------------------------------------------------------------------------
// CORPO DO MANUAL (ELEMENTOS TEXTUAIS - ABNT NBR 14724)
// Início da numeração de páginas oficial impressa
// -----------------------------------------------------------------------------
#set par(justify: true, first-line-indent: 1.25cm, leading: 0.78em, spacing: 1.0em)

= INTRODUÇÃO E ESCOPO DA PLATAFORMA

A modernização do setor imobiliário exige das empresas corretoras e gestoras de patrimônio soluções tecnológicas ágeis, confiáveis e estreitamente integradas. A Guimarães Imóveis (CRECI J 6949), sediada estrategicamente no município de Tangará da Serra – MT, consolidou sua liderança regional por meio da parceria tecnológica com a Kytto Tecnologia da Informação, viabilizando a implantação de uma infraestrutura corporativa sob medida.

A plataforma Kytto ERP & Guimarães Imóveis opera como um hub integrado na nuvem, hospedado na infraestrutura de alta disponibilidade do Google Cloud Run (us-central1), com capacidade de escalonamento elástico, segurança de dados em repouso e em trânsito (TLS 1.3), além de plena conformidade com as diretrizes da Lei Geral de Proteção de Dados (LGPD).

Este manual destina-se a fornecer um roteiro visual, operacional e normativo detalhado para guiar os profissionais em todas as etapas de uso do sistema: desde o processo inicial de autenticação segura, passando pela alimentação cadastral completa de imóveis, publicação nos canais digitais, confecção de placas físicas de alta durabilidade com QR Code de rastreio, até a criação cinematográfica de vídeos comerciais narrados por inteligência artificial e a diligência documental de proponentes.

#nota("Objetivo Operacional", [
  Padronizar a operação comercial e de marketing da Guimarães Imóveis, assegurando que 100% dos imóveis captados possuam dados auditáveis, placas físicas diagramadas com precisão milimétrica e vídeos publicitários prontos para distribuição em menos de 5 minutos após o cadastro.
])

== Público-Alvo e Níveis de Acesso

O ecossistema atende a quatro perfis operacionais distintos com permissões granulares:
+ *Corretores Associados:* Acesso ao catálogo de imóveis, geração de links de tour virtual, emissão de placas e envio de vídeos no atendimento direto a clientes via WhatsApp.
+ *Gestores de Captação:* Responsáveis pela inclusão de novos imóveis, conferência de documentação de cartório, validação de fotos HDR e autorização de publicação nos portais.
+ *Marketing e Mídias:* Operação do Estúdio de Vídeos IA, parametrização de locuções neurais, ajustes de legendas dinâmicas e distribuição nas redes sociais (Instagram, Facebook e TikTok).
+ *Analistas de Crédito e Mesa:* Execução de consultas documentais no módulo Consulta CPF 360, análise de restrições públicas e homologação de extratos bancários OFX.

#v(1.0em)

= ACESSO, AUTENTICAÇÃO E SEGURANÇA OPERACIONAL

A segurança do acervo imobiliário e dos dados de clientes e proprietários constitui premissa fundamental da plataforma. O acesso é centralizado e protegido por múltiplos fatores de autenticação.

== Procedimento de Login Corporativo e Primeiro Acesso

O acesso ao ambiente administrativo da imobiliária é realizado através do endereço seguro oficial: `https://guimaraes.kytto.com.br/painel` (ou através do portal institucional Kytto ERP).

#figure(
  image("assets/figura01_login.png", width: 72%),
  caption: [Tela de Autenticação Unificada Kytto ERP & Guimarães Imóveis.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Kytto ERP Suite v4.2 / Guimarães Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel")

O fluxo de login compreende os seguintes passos operacionais:
+ *Seleção da Unidade:* O operador deve selecionar a unidade correspondente à sua operação (ex.: "Guimarães Imóveis - Matriz (CRECI J 6949)");
+ *Identificação do Usuário:* Inserir o e-mail institucional homologado ou nome de usuário previamente cadastrado pela administração;
+ *Senha de Acesso:* Digitar a senha mestra pessoal e intransferível (mínimo de 8 caracteres contendo letras maiúsculas, minúsculas, números e caracteres especiais);
+ *Validação de Dois Fatores (2FA):* Caso habilitado, o sistema solicitará o código temporal de 6 dígitos gerado no aplicativo autenticador do operador (Google Authenticator, Microsoft Authenticator ou similar) ou validação por chave física/biométrica (Passkey);
+ *Confirmação:* Clicar no botão azul "*ACESSAR PLATAFORMA INTEGRADA*".

== Ciclo de Sessão Corporativa e Single Sign-On (Acesso Contínuo)

Para otimizar o fluxo de trabalho dos corretores e operadores que atuam intensamente no atendimento de campo e escritório, a plataforma adota uma política corporativa de *persistência segura de sessão*:
- *Sessão Ativa no Navegador:* Uma vez realizado o login com sucesso, o navegador armazena o token de autorização criptografado de longa duração. Desta forma, ao abrir o endereço `https://guimaraes.kytto.com.br/painel`, o sistema valida instantaneamente as credenciais em segundo plano e direciona o usuário *diretamente para a Central do Corretor*, dispensando a digitação repetitiva de login e senha a cada nova aba ou reinício do dia.
- *Primeiro Acesso ou Pós-Logout:* O formulário de usuário e senha (Figura 1) é solicitado exclusivamente no primeiro acesso em um novo navegador/dispositivo, após a expiração do token de segurança ou quando o operador aciona voluntariamente o botão de encerramento de sessão (*Sair*).

#aviso("Aviso de Segurança de Acesso", [
  Nunca compartilhe suas credenciais corporativas. O sistema mantém registros criptografados de auditoria (IP de origem, data, horário e navegador) para cada login efetuado, em rigoroso cumprimento ao Art. 37 da LGPD.
])

#v(1.0em)

= CENTRAL DE TRABALHO DO CORRETOR (PAINEL OPERACIONAL DIÁRIO)

Ao acessar o painel com a sessão ativa, o corretor é recepcionado pela tela "*Hoje: Central do Corretor*". Esta interface atua como o cockpit de inteligência diária da equipe, consolidando prioridades de captação, visitas do dia e monitoramento de interesse pelas placas físicas de Tangará da Serra.

#figure(
  image("assets/figura_central_corretor.png", width: 85%),
  caption: [Central de Trabalho do Corretor: Painel Operacional Diário.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Central do Corretor em Produção (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel")

== Indicadores e Metas Prioritárias do Dia

O painel superior exibe oito cartões de telemetria operacional com atualização em tempo real:
+ *Imóveis há mais de 6 meses na carteira (Card Vermelho - 267 Imóveis):* Alerta automático de propriedades que ultrapassaram 180 dias sem negociação concluída. O corretor deve acessar o link para deflagrar ligações ativas com os proprietários, propondo reavaliação de preço de mercado, reforço de fotos HDR ou novas campanhas de marketing.
+ *Clientes na Base 360 (Card Roxo - 10.693 Clientes):* Base consolidada de contatos e compradores potenciais da imobiliária, destacando os clientes com consentimento e conformidade LGPD ativa para disparos de novas captações via WhatsApp.
+ *Interesse pelas Placas Hoje (Card Verde - QR + Fotos):* Contador em tempo real que registra escaneamentos de QR Codes instalados nas fachadas dos imóveis em Tangará da Serra, além de solicitações de envio de fotos feitas por pedestres e motoristas.
+ *Documentos para Completar (Card Âmbar - 5 Pendências):* Imóveis em rascunho ou com documentação incompleta (falta de número de matrícula, certidão de ônus ou descrição curta) que necessitam de intervenção do gestor.
+ *Visitas Solicitadas para Hoje (Card Azul):* Agenda diária com agendamentos de clientes confirmados para visitas presenciais.
+ *APK v3.2 (Card Ciano - App Tablet & PWA 1-Toque):* Indicação da versão instalada e atalho para a central de aplicativos móveis da imobiliária.
+ *Checklist de Visita (Card Azul Royal):* Atalho para o módulo de conferência de imóveis em campo com assinatura touch do cliente.
+ *Vistorias (Card Verde Escuro - Locação & Chaves):* Acesso imediato à emissão e consulta de laudos de vistoria de entrada e saída com carimbo de fotos e GPS.

== Aplicativo Mobile Guimarães Corretor (Samsung Galaxy Tab & PWA)

Para superar as limitações de conectividade de dados móveis em loteamentos novos e áreas rurais de Tangará da Serra, o sistema disponibiliza o banner de download direto do *Aplicativo Guimarães Corretor*:
- *Download APK v3.2 (21 MB):* Aplicativo nativo otimizado para tablets Samsung Galaxy Tab e smartphones Android, permitindo operação 100% offline.
- *PWA com 1-Toque:* Instalação instantânea em qualquer navegador moderno (Chrome, Safari, Edge) sem necessidade de passar por lojas de aplicativos.
- *Sincronização Bidirecional Silenciosa:* Os dados coletados em campo (fotos com coordenadas geográficas, checklists e laudos) são armazenados localmente no dispositivo e sincronizados de forma transparente assim que o aparelho detecta rede Wi-Fi ou dados móveis.

== Operações de Campo, Vistorias e Roleta de Leads

No bloco central da tela de gestão, três ferramentas de alta produtividade são disponibilizadas:
- *Checklist de Visita ao Imóvel:* Roteiro padronizado que o corretor preenche no tablet durante a visita ao imóvel (conferência de chaves, teste de iluminação, verificação de torneiras e medição do termômetro de interesse do cliente). Ao final, o cliente assina diretamente na tela sensível ao toque.
- *Vistorias de Locação e Devolução de Chaves:* Elaboração de laudos periciais com fotografias em alta definição, anotações de avarias e carimbo indelével de data, horário e localização GPS.
- *Roleta de Leads com SLA de 15 Minutos:* Motor automatizado que captura leads gerados no site, no portal ZAP ou nas placas e os distribui em rodízio justo entre os corretores de plantão no WhatsApp, monitorando o tempo de resposta para garantir que o cliente seja atendido em até 15 minutos.

== Menu Lateral de Navegação Especializada

A barra lateral esquerda organiza o fluxo de trabalho do corretor através dos seguintes módulos:
- *Central de Trabalho (`/painel`):* Retorna à tela inicial com as tarefas prioritárias do dia;
- *Cadastrar Novo Imóvel (`/painel/imoveis/novo`):* Formulário completo de captação e cadastro;
- *Acervo de Imóveis (`/plataforma/imoveis`):* Catálogo geral com filtros, edição e emissão de placas;
- *Nova Captação Celular (`/painel/captacao`):* Formulário simplificado e ágil para cadastro rápido direto da rua;
- *Checklist de Visita (`/painel/checklist-visita`):* Execução de checklists de apresentação em campo;
- *Vistorias de Locação (`/painel/vistoria-locacao`):* Gestão de laudos de entrega e recebimento de imóveis;
- *Agenda de Visitas (`/painel/agenda`):* Calendário unificado de compromissos com compradores;
- *Visitas e Pedidos (`/painel/pedidos`):* Funil de propostas de compra, contrapropostas e locações;
- *Funil de Atendimento (`/painel/funil`):* CRM visual em estilo Kanban para acompanhamento de leads;
- *Clientes e Contatos (`/painel/clientes`):* Gestão de relacionamentos e histórico de interações;
- *Instalar App APK/PWA (`/painel/aplicativo`):* Guia de instalação e suporte técnico mobile;
- *Roleta de Leads & SLA (`/plataforma/roleta-leads`):* Fila de atendimento inteligente via WhatsApp.

#v(1.0em)

= AGENDA DE VISITAS INTELIGENTE E GESTÃO TEMPORAL MULTI-TEMPLATE

A Agenda de Visitas constitui o coração da coordenação entre compradores, corretores de imóveis e proprietários no atendimento em campo em Tangará da Serra. O módulo foi arquitetado para conciliar agilidade de agendamento, clareza na distribuição de horários e interoperabilidade nativa com as principais ferramentas do mercado corporativo mundial.

#figure(
  image("assets/figura_agenda_padrao_semana.png", width: 78%),
  caption: [Agenda de Visitas - Template Padrão Guimarães & Kytto ERP (Visão Semanal).],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel da Imobiliária Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/agenda")

== Os 3 Templates Visuais Selecionáveis

Reconhecendo os diferentes hábitos de produtividade da equipe, a plataforma disponibiliza três estilos visuais completos que podem ser alternados instantaneamente em um clique na barra superior, com memorização automática da preferência do usuário:

#table(
  columns: (120pt, 1fr, 110pt),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Template Visual]],
  [#text(fill: white, weight: "bold")[Conceito de Design e Usabilidade]],
  [#text(fill: white, weight: "bold")[Público Preferencial]],
  [*Padrão Guimarães & Kytto ERP*], [Layout navy blue institucional da imobiliária, cards com identificação destacada de código do imóvel (CA/AP/CH), bairro de Tangará da Serra, crachá do corretor e status em cores.], [Gestores de vendas e corretores locais.],
  [*Google Calendar*], [Design ultralimpo inspirado no Material Design, com blocos arredondados, tipografia suave, chips de compromisso compactos e visual arejado.], [Usuários adeptos da suíte Google Workspace / Android.],
  [*Microsoft Office 365*], [Interface corporativa inspirada no Outlook Web, com cabeçalho corporativo em azul clássico, barra de destaque vertical nos cartões e tipografia estruturada.], [Diretoria executiva e rotinas corporativas de alta densidade.]
)

#v(0.8em)

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #figure(
      image("assets/figura_agenda_google_semana.png", width: 100%),
      caption: [Estilo Google Calendar.],
    )
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[Fonte: Seletor Google (2026).]]
  ],
  [
    #figure(
      image("assets/figura_agenda_office_semana.png", width: 100%),
      caption: [Estilo Microsoft Office 365.],
    )
    #align(center)[#text(size: 8pt, fill: rgb("#64748B"))[Fonte: Seletor Office (2026).]]
  ]
)

== As 4 Visões de Tempo Flexíveis

Para responder às diferentes necessidades operacionais do corretor ao longo do expediente, o sistema oferece quatro modos temporais de navegação:
+ *Visão Diária:* Apresenta uma régua horária contínua das 07:00 às 20:00. Cada compromisso é renderizado na faixa exata de seu início e término, exibindo endereço completo, nome do cliente, telefone e corretor encarregado.
+ *Visão Semanal:* Grade panorâmica de 7 colunas (domingo a sábado), com destaque circular azul no dia de hoje e empilhamento cronológico de visitas por dia.
+ *Visão Mensal:* Grade calendárica completa do mês corrente (35 células), permitindo identificar picos de visitas e dias com disponibilidade de agenda para novas captações e vistorias.
+ *Visão em Lista Executiva:* Linha do tempo sequencial e expansível de todos os atendimentos agendados, agrupados por data e horário, com botões de ação imediata em um clique.

#v(0.8em)

#figure(
  image("assets/figura_agenda_padrao_dia.png", width: 76%),
  caption: [Visão Diária da Agenda com Régua Horária das 07h às 20h e Localização do Imóvel.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel da Imobiliária Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/agenda")

#figure(
  image("assets/figura_agenda_padrao_lista.png", width: 76%),
  caption: [Visão em Lista com Ações Rápidas: WhatsApp, Checklist em Campo e Exportação .ICS.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel da Imobiliária Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/agenda")

== Agendamento Rápido e Integração Operacional em Campo

Ao acionar o botão `+ Agendar Visita`, o corretor abre o modal de agendamento em campo, onde preenche os dados essenciais do atendimento:
- *Imóvel:* Seleção pelo código de referência ou busca rápida no acervo;
- *Localização:* Endereço e bairro em Tangará da Serra (Jardim Europa, Tarumã, Tangará II, Centro, etc.);
- *Cliente:* Nome completo e WhatsApp com máscara de discagem automática `(65) 99...`;
- *Horário & Equipe:* Definição do intervalo de tempo (início/fim) e corretor escalado;
- *Tipo e Observações:* Classificação (Venda Residencial, Locação, Vistoria de Entrega ou Captação de Exclusividade) e notas do comprador (ex.: "Interesse em financiar pelo Sicredi; prefere quintal amplo").

#figure(
  image("assets/figura_agenda_modal.png", width: 68%),
  caption: [Modal de Cadastro Rápido de Visita com Persistência Imediata.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo de Agendamento da Plataforma (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/agenda")

== Ações Imediatas em Um Toque (Produtividade no Celular e Tablet)

A partir dos cartões da agenda, o profissional dispõe de atalhos operacionais cruciais:
+ *WhatsApp:* Inicia conversa no aplicativo de mensagens com saudação padronizada e confirmação de endereço;
+ *Checklist de Visita:* Abre instantaneamente a ficha de vistoria e apresentação em campo (`/painel/checklist-visita`), permitindo coletar a assinatura do cliente na tela do celular;
+ *Exportar .ICS:* Faz o download do arquivo de calendário padrão universal, permitindo sincronizar a visita diretamente na agenda do smartphone (Google Agenda, Apple Calendar ou Microsoft Outlook) com lembrete sonoro 30 minutos antes.

#v(1.0em)

= PAINEL GERAL DA PLATAFORMA E NAVEGAÇÃO MODULAR (ECOSSISTEMA KYTTO)

Após a validação das credenciais de acesso, o usuário é direcionado ao painel de controle principal (*Dashboard Operacional*). A interface foi concebida para fornecer visibilidade panorâmica e acesso em um clique a todas as ferramentas de trabalho.

#figure(
  image("assets/figura02_painel_modular.png", width: 72%),
  caption: [Painel Geral da Plataforma e Barra Superior Modular.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Ambiente de Produção Cloud Run (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma")

== Componentes da Interface de Gestão

A estrutura da tela é composta por três áreas fundamentais:
+ *Barra Superior Modular:* Permite a troca rápida de contexto operacional entre as diferentes frentes do grupo (Imobiliária, Construtora, Mesa de Crédito, Resolve Serviços e Ótica), exibindo o status de conexão ao ambiente de produção e o perfil do usuário logado.
+ *Menu Lateral de Navegação (Sidebar):* Localizado à esquerda, fornece acesso às ferramentas do dia a dia:
  - *Visão Geral:* Resumo executivo de métricas;
  - *Acervo de Imóveis:* Gerenciamento do catálogo, novos cadastros e edições;
  - *QR Codes & Placas A3:* Central de emissão de artes para impressão física e mockups;
  - *Estúdio de Vídeos IA:* Plataforma de renderização de vídeo tours narrados;
  - *Consulta CPF 360:* Módulo de diligência cadastral e análise financeira;
  - *Roteiro de Visitas:* Planejamento geoespacial de rotas para atendimento de campo em Tangará da Serra.
+ *Painel de Indicadores (KPIs):* Apresenta contadores em tempo real do número de imóveis ativos no site (356 imóveis catalogados), acessos aos tours virtuais via QR Code das placas, vídeos processados por GPU e placas emitidas no mês.

#v(1.0em)

= GESTÃO DO ACERVO DE IMÓVEIS (LISTAGEM E FILTROS)

Ao selecionar a opção "*Acervo de Imóveis*" no menu lateral, o sistema abre a tabela de controle e monitoramento do estoque da imobiliária.

#figure(
  image("assets/admin_01_acervo_lista.png", width: 85%),
  caption: [Listagem e Gestão do Acervo de Imóveis da Imobiliária.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel Administrativo de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/imoveis")

== Recursos da Tabela de Imóveis

A listagem foi projetada para viabilizar consultas ultrarrápidas mesmo com centenas de propriedades cadastradas:
- *Barra de Busca Inteligente:* Permite localizar propriedades digitando o código alfanumérico (ex.: CA2660, AP1042), nome da rua, condomínio, bairro ou nome do proprietário.
- *Filtros Combinados:* Seleção por Finalidade (Venda, Locação ou Ambos), Status operacional (Ativo/Publicado ou Em Captação/Rascunho) e Bairro (Jardim Europa, Centro, Mantiqueira, Vila Alta, etc.).
- *Botões de Ação Rápida por Registro:* Cada linha da tabela disponibiliza atalhos imediatos:
  - *Editar (Azul):* Abre o formulário completo de edição do imóvel;
  - *QR Code / Placa A3 (Roxo):* Abre diretamente o modal de emissão gráfica da placa do imóvel;
  - *Estúdio Vídeo IA (Âmbar):* Carrega os dados e fotos do imóvel no estúdio para geração de vídeo publicitário.

#v(1.0em)

= CADASTRO COMPLETO DE IMÓVEL PASSO A PASSO

O cadastro minucioso e preciso de um imóvel é o alicerce de todas as ferramentas subsequentes da plataforma (QR Code, Placas e Vídeos). O formulário é dividido em cinco etapas lógicas e intuitivas.

== Identificação Comercial e Localização

Nesta etapa são inseridos os dados que definem a identidade do imóvel e sua localização geoespacial exata.

#figure(
  image("assets/admin_02_anuncio_preenchido.png", width: 85%),
  caption: [Formulário de Cadastro: Identificação Comercial e Endereço.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo de Cadastro de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

#set list(marker: [•])
*Campos Obrigatórios da Identificação:*
- *Código do Imóvel:* Identificador único gerado automaticamente pelo sistema (ex.: `CA2660`), composto pelo prefixo da tipologia (`CA` para Casa, `AP` para Apartamento, `TE` para Terreno, `CH` para Chácara) acrescido do número sequencial.
- *Título Comercial:* Título atraente e descritivo (ex.: _"Casa de Alto Padrão c/ Piscina Aquecida no Jardim Europa"_). Deve ressaltar o principal diferencial do bem.
- *Tipo e Finalidade:* Seleção entre Residencial, Comercial ou Rural; e finalidade Venda, Locação ou Venda/Locação.
- *Valores Financeiros:* Valor pretendido de Venda/Locação, estimativa de IPTU anual e valor de condomínio (quando aplicável).
- *Endereço Completo:* Logradouro, número, complemento, bairro (selecionado da listagem oficial de Tangará da Serra), cidade, UF e CEP.
- *Geolocalização (Latitude e Longitude):* Coordenadas preenchidas automaticamente a partir do CEP ou ajustadas manualmente com pin no mapa para garantir a precisão no roteiro de visitas dos corretores.

== Características Físicas, Áreas e Comodidades

A especificação física detalhada valoriza o anúncio e fornece insumos fundamentais para o roteiro que será redigido pela inteligência artificial no Estúdio de Vídeos.

#figure(
  image("assets/admin_03_galeria_fotos_completa.png", width: 85%),
  caption: [Atributos Físicos, Comodidades e Galeria de Fotos HDR.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Formulário de Características e Mídias (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

#set list(marker: [•])
*Especificações Métricas:*
- *Área Construída (m²):* Área útil privativa edificada e averbada.
- *Área do Terreno (m²):* Dimensões totais do lote (ex.: 450 m² - 15x30m).
- *Dormitórios e Suítes:* Quantidade total de quartos e discriminação de suítes e demi-suítes.
- *Vagas de Estacionamento:* Número de vagas cobertas e descobertas.
- *Comodidades Selecionáveis:* Checkbox de diferenciais de alta demanda na região de Tangará da Serra:
  - Piscina aquecida / cascata / hidromassagem;
  - Espaço gourmet com churrasqueira a carvão ou gás;
  - Sistema de energia solar fotovoltaica instalado;
  - Piso em porcelanato de grande formato (ex.: 120x120cm);
  - Automação predial e iluminação em LED;
  - Poço artesiano legalizado.

== Galeria de Fotos HDR e Gestão de Imagens

As fotografias representam o maior ponto de contato visual com o cliente final. O sistema conta com motor de compressão inteligente WebP que preserva a fidelidade cromática reduzindo o peso do arquivo para carregamento instantâneo no celular.

#nota("Padrão de Qualidade Fotográfica", [
  1. *Resolução Recomendada:* Mínimo de 1920x1080 pixels (Full HD), preferencialmente fotos na horizontal (paisagem) para o catálogo e placa, e verticais para redes sociais.
  2. *Foto de Capa (Principal):* A primeira imagem é obrigatoriamente definida como a Capa do Imóvel, sendo impressa nas miniaturas do site e na abertura do tour virtual.
  3. *Quantidade Recomendada:* Entre 15 e 30 fotos abrangendo fachada frontal, living social, cozinha gourmet, suítes, banheiros e área externa de lazer.
])

== Dados do Proprietário e Matrícula de Cartório

Nesta seção, de visibilidade restrita aos gestores (protegida por sigilo LGPD), registram-se os dados de titularidade do imóvel:
- Nome completo e CPF/CNPJ do proprietário legal;
- Telefone direto de contato e e-mail;
- Número da Matrícula Imobiliária e Cartório de Registro de Imóveis competente;
- Percentual de comissão acordado em contrato de exclusividade de intermediação imobiliária.

#v(1.0em)

= PUBLICAÇÃO E SINCRONIZAÇÃO MULTICANAL

Com todos os campos preenchidos e validados pelo gestor de captação, o imóvel pode ser promovido para a condição de "*PUBLICADO / ATIVO*".

#figure(
  image("assets/figura06_publicacao_distribuicao.png", width: 72%),
  caption: [Tela de Publicação e Integrações Multicanal Sincronizadas.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Hub de Distribuição Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/site")

== Canais de Distribuição Conectados

Ao acionar o botão verde "*SALVAR ALTERAÇÕES E DISTRIBUIR NOS PORTAIS*", o conector de publicação executa as seguintes tarefas automatizadas:
+ *Portal Oficial Guimarães Imóveis (`guimaraes.kytto.com.br`):* Criação imediata da página dedicada do imóvel com URL amigável (SEO amigável: `/imovel/CA2660-casa-alto-padrao-jardim-europa`), galeria interativa, mapa dinâmico e botão direto para agendamento via WhatsApp;
+ *Grupo ZAP & VivaReal:* Atualização do feed XML no protocolo VRSync em lote, disponibilizando as fotos em alta resolução nos portais nacionais;
+ *Portal Imovelweb & Chaves na Mão:* Transmissão das atualizações de valores, status e descrições comerciais;
+ *WhatsApp Business Catalog:* Envio automático da ficha padronizada para o repositório de catálogos dos corretores para compartilhamento rápido em conversas com compradores.

#v(1.0em)

= MOTOR DE GERAÇÃO DE QR CODE DINÂMICO E TOURS VIRTUAIS

Uma das maiores inovações tecnológicas do ecossistema Guimarães / Kytto é o conector que une a mídia física instalada na rua ao ambiente digital interativo através de QR Codes dinâmicos com parâmetros de inteligência analítica.

== Estrutura Tecnológica do QR Code

Ao clicar no botão "*QR Code / Placa A3*" na ficha ou listagem do imóvel, o sistema abre o modal interativo homologado (`ModalQrCodeTour.tsx`).

#figure(
  image("assets/figura07_modal_qrcode.png", width: 72%),
  caption: [Modal de Emissão de QR Code, Links e Ferramentas Gráficas.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Componente ModalQrCodeTour da Plataforma (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/imoveis")

#set list(marker: [•])
*Diferenciais do Motor de QR Code:*
- *Correção de Erro Nível H (High - 30%):* O código é sintetizado matematicamente com matriz de contingência nível H, permitindo que até 30% da sua superfície sofra desgastes mecânicos, poeira de rua, respingos de chuva ou dobras sem perder a capacidade imediata de leitura por qualquer smartphone.
- *Parâmetros de Telemetria (UTM / Analytics):* A URL gravada no código contém a tag de origem:
  `https://guimaraes.kytto.com.br/imovel/CA2660?tour=1&origem=placa_a3`
  Isso permite que o painel de telemetria registre exatamente quantos pedestres ou motoristas escanearam a placa física na fachada da casa.
- *Opções Rápidas de Download:*
  - *Baixar QR Code PNG:* Arquivo de alta definição para uso em panfletos ou anúncios impressos;
  - *Imprimir Placa A3:* Abre a interface de impressão direta ou exportação em PDF em escala real 1:1;
  - *Gerar Cartaz A4:* Gera modelo vertical compacto para afixação na vitrine da imobiliária ou quadro de avisos;
  - *Ver Mockup 3D Fachada:* Renderização de teste da placa instalada.

#v(1.0em)

= DIAGRAMAÇÃO, EMISSÃO E HOMOLOGAÇÃO DE PLACAS GRÁFICAS

As placas imobiliárias instaladas em fachadas, portões e cavaletes representam a linha de frente da captação de leads locais. Por esse motivo, a Kytto desenvolveu um layout normatizado que maximiza a legibilidade à distância e valoriza as marcas parceiras.

== Padrão Visual da Placa Gráfica Oficial A3

O modelo gráfico A3 gerado pelo sistema obedece a um estudo ergonômico de contraste e proporção visual.

#figure(
  image("assets/figura08_placa_grafica_a3.png", width: 80%),
  caption: [Layout da Placa Gráfica Oficial A3 para Fachada.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Template Homologado Guimarães Imóveis & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/imoveis")

== Elementos Estruturais da Placa A3

A placa divide-se harmonicamente em quatro faixas estratégicas:
+ *Faixa Superior Institucional (Navy Blue):* Logotipo da Guimarães Imóveis em tipografia nobre, inscrição de credencial CRECI J 6949 e identificação do ecossistema tecnológico Kytto ERP;
+ *Faixa Central de Chamada Imediata (Alerta Vermelho):* Letras garrafais em caixa alta com espessura extra (*VENDE-SE* ou *ALUGA-SE*), legíveis a mais de 30 metros de distância por motoristas em trânsito;
+ *Área de Conteúdo e Contato (Fundo Claro Contrastante):*
  - *Coluna Esquerda:* Título do imóvel (ex.: Casa Alto Padrão • 320m²), bairro de localização (Jardim Europa), destaques de cômodos e caixa escura de telefones com número de WhatsApp destacado em azul neon (`(65) 99999-0000`), telefone fixo da matriz (`(65) 3326-0000`) e código do imóvel (`CA2660`);
  - *Coluna Direita:* Caixa de destaque com borda reforçada contendo o QR Code de alta precisão (mínimo de 8x8 cm) e chamada para ação: _"📱 FOTOS & TOUR VIRTUAL - Aponte a câmera do celular para ver o interior do imóvel em 360°"_;
+ *Rodapé Informativo:* Endereço do portal na web (`guimaraes.kytto.com.br`), localização física da sede em Tangará da Serra e número do CRECI oficial.

== Especificações Técnicas para Envio à Gráfica Rápida

Para garantir a máxima durabilidade do material exposto às intempéries do clima de Mato Grosso (elevada incidência solar e períodos de chuvas intensas), o operador deve seguir rigorosamente a ficha de especificações da gráfica.

#figure(
  image("assets/figura09_placa_mockup_3d.png", width: 72%),
  caption: [Ficha Técnica para Gráfica e Mockup Tridimensional de Fachada.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo de Homologação Gráfica 3D (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/imoveis")

#table(
  columns: (140pt, 1fr),
  align: (left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  
  [#text(weight: "bold", fill: white)[Parâmetro Técnico]], [#text(weight: "bold", fill: white)[Especificação Homologada]],
  [*Dimensões Oficiais*], [A3 Paisagem: 420 x 297 mm (ou Placa Alveolar Ampliada: 600 x 400 mm)],
  [*Substrato / Material*], [Chapa de Poliestireno (PS) 2,0 mm de espessura ou Chapa Alveolar 3,0 mm impermeável],
  [*Tecnologia de Impressão*], [Impressão digital direta com cura UV industrial (tinta com proteção anti-desbotamento solar)],
  [*Resolução do Arquivo*], [300 DPI vetorial no espaço de cores CMYK (sem conversão de perfil)],
  [*Margem de Sangria*], [5,0 mm em todo o perímetro externo com marcas de corte e refile],
  [*Furação e Fixação*], [4 furos com ilhós metálicos nos cantos superiores e inferiores para abraçadeiras plásticas],
  [*Altura de Instalação*], [Fixar entre 1,50 m e 1,70 m do solo (altura ergonômica ideal para escaneamento com celular)]
)

#v(1.0em)

= ESTÚDIO DE VÍDEOS COM INTELIGÊNCIA ARTIFICIAL

O Estúdio de Vídeos com IA (`EstudioVideos.tsx`) é uma das ferramentas mais avançadas da plataforma. Ele elimina a necessidade de contratação de editores de vídeo externos ou locutores para a divulgação cotidiana de lançamentos e captações.

== Arquitetura e Funcionamento do Estúdio

A partir de uma única ação no painel, o sistema orquestra múltiplos agentes inteligentes de multimídia:

#figure(
  image("assets/admin_05_estudio_videos_player.png", width: 85%),
  caption: [Painel do Estúdio de Vídeos com IA: Timeline, Locução e Preview.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo EstudioVideos Kytto Suite (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

#set list(marker: [•])
*Recursos do Estúdio IA:*
+ *Timeline Inteligente de Cenas:* O operador visualiza as fotografias do imóvel organizadas em blocos de cena (Cena 1: Fachada 3s, Cena 2: Lazer/Piscina 4s, Cena 3: Living Social 3s, Cena 4: Suítes 3s). É possível reordenar ou excluir fotos com facilidade.
+ *Roteirização Automática por IA:* O motor de linguagem processa os atributos do imóvel (bairro, metragem, comodidades) e gera um roteiro narrativo atraente e persuasivo em poucos segundos.
+ *Locução Neural em Português (pt-BR):* O sistema integra o modelo de síntese de voz de última geração (Gemini/Vertex TTS), oferecendo opções calibradas para o setor imobiliário:
  - *Marcos (pt-BR):* Voz masculina madura, tom seguro e confiante com sotaque regionalizado de Mato Grosso;
  - *Camila (pt-BR):* Voz feminina elegante, refinada, ideal para imóveis de altíssimo padrão e condomínios fechados;
  - *Ricardo (pt-BR):* Tom jovem, ágil e comercial, voltado para locações e lançamentos na planta.
+ *Legendas Dinâmicas Sincronizadas:* Legendas em destaque com fonte contrastante (amarelo e branco) sobre tarja translúcida, sincronizadas palavra por palavra com a fala da locução neural.
+ *Mixagem de Trilha Sonora:* Inclusão de música instrumental de fundo com compressão de áudio inteligente (efeito _ducking_, que reduz o volume da música sempre que a voz fala).
+ *Renderização Acelerada por GPU:* A montagem completa do vídeo em Full HD leva em média apenas 4,2 segundos graças ao pipeline acelerado de processamento em nuvem.

== Distribuição e Exportação Multicanal

Concluída a renderização, o vídeo finalizado fica disponível imediatamente na tela de distribuição.

#figure(
  image("assets/figura11_exportacao_video_redes.png", width: 72%),
  caption: [Central de Exportação e Envio Rápido do Vídeo Tour.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Interface de Conclusão do Vídeo Tour (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

#set list(marker: [•])
*Canais de Envio Direto:*
- *WhatsApp Oficial dos Clientes:* Botão com um clique que gera o link comprimido do vídeo para envio imediato aos leads que solicitaram informações sobre o imóvel;
- *Reels e Stories do Instagram:* Formato vertical nativo 9:16 (1080x1920 pixels a 60 fps);
- *Perfil Corporativo do TikTok:* Publicação direta na conta oficial da imobiliária;
- *Download Local MP4:* Permite baixar o arquivo final com compressão H.264 para arquivamento ou edição complementar.

#pagebreak()

= CONSULTA CPF 360, DILIGÊNCIA DOCUMENTAL E CRÉDITO

Para garantir que as transações de locação e venda financiada ocorram com segurança jurídica e mitigação de inadimplência, a plataforma conta com o módulo integrado "*Consulta CPF 360*".

#figure(
  image("assets/figura12_dossie_credito_360.png", width: 72%),
  caption: [Dossiê Unificado de Crédito e Diligência Documental 360.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo Consulta CPF 360 em Produção (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/consulta-cpf")

== Fontes Oficiais Integradas e Open Finance Próprio

O sistema efetua uma varredura instantânea em fontes públicas governamentais e financeiras sem intermediários de alto custo:
+ *Receita Federal do Brasil:* Validação da situação cadastral do CPF (Regular, Pendente de Regularização, Suspenso ou Cancelado);
+ *Tribunal de Contas da União (TCU):* Verificação em tempo real nas bases oficiais de Inabilitados e Inidôneos para funções públicas;
+ *Ministério do Trabalho e Emprego (MTE):* Consulta à base oficial da "Lista Suja" do Trabalho Escravo (cumprimento de compliance ético e critérios de governança ESG);
+ *Motor Open Finance de Leitura de Extrato OFX:* A plataforma disponibiliza um canal onde o proponente de locação ou compra anexa o arquivo OFX exportado diretamente do Internet Banking de qualquer banco nacional (Banco do Brasil, Itaú, Caixa, Bradesco, Santander, Sicredi, Sicoob, Nubank, Inter, etc.).
  - O motor decodifica automaticamente a movimentação bancária;
  - Calcula a renda recorrente líquida mensal real;
  - Mede a estabilidade de entradas financeiras e o percentual de comprometimento com parcelas;
  - *Privacidade LGPD:* O extrato financeiro detalhado nunca fica gravado nos servidores da empresa; apenas os indicadores resumidos consolidados são anexados ao dossiê cadastral.

#v(1.0em)

= MATRIZ DE RESOLUÇÃO DE PROBLEMAS OPERACIONAIS

Em caso de dúvidas operacionais ou anomalias técnicas pontuais durante o uso rotineiro da plataforma, consulte a tabela de soluções recomendadas a seguir:

#table(
  columns: (120pt, 130pt, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.even(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  
  [#text(weight: "bold", fill: white)[Sintoma Observado]], [#text(weight: "bold", fill: white)[Causa Mais Provável]], [#text(weight: "bold", fill: white)[Ação Corretiva Imediata]],
  
  [*Erro 401 ou sessão expirada no login*], [Tentativa com senha incorreta ou expiração do token de segurança.], [Verifique a tecla Caps Lock. Caso persista, acione a recuperação de senha via e-mail corporativo ou contate o administrador Kytto.],
  
  [*Fotos do imóvel não carregam no catálogo*], [Arquivo em formato incompatível ou tamanho excessivo acima de 15MB.], [Assegure-se de que as imagens estejam em formato JPEG, PNG ou WebP. Reduza fotos ultra pesadas ou submeta em lotes de até 10 fotos por vez.],
  
  [*Câmera não lê o QR Code na tela ou impresso*], [Distância de leitura inadequada ou reflexo na chapa de plástico.], [Mantenha o aparelho móvel a uma distância entre 30 e 50 cm. Em placas impressas, certifique-se de que a impressão tenha sido realizada com no mínimo 300 DPI.],
  
  [*Vídeo demorando mais de 15 segundos para gerar*], [Fila momentânea de processamento em GPU no Cloud Run.], [Aguarde a conclusão sem atualizar a página. Caso ultrapasse 60 segundos, clique novamente em "Renderizar Vídeo" para acionar um nó reserva de GPU.],
  
  [*Extrato OFX não reconhecido pelo leitor*], [Arquivo corrompido ou exportação em formato TXT/PDF em vez de OFX.], [Oriente o cliente a selecionar a opção oficial "Exportar para OFX / Money" dentro do aplicativo ou internet banking do seu banco.],
  
  [*Imóvel ativo não aparece de imediato nos portais parceiros*], [Janela de sincronização programada dos portais (ZAP/VivaReal/Imovelweb).], [A sincronização no portal próprio é instantânea. Nos portais terceiros, a varredura do feed XML ocorre periodicamente a cada 2 a 4 horas conforme a esteira de cada portal.]
)

#v(1.0em)

= CONSIDERAÇÕES FINAIS E CANAIS DE SUPORTE

A utilização integral dos módulos descritos neste manual garante à Guimarães Imóveis um posicionamento de vanguarda no mercado imobiliário regional, combinando atendimento humanizado de alta qualidade com automação inteligente, rigor documental e excelência em comunicação visual.

A equipe de suporte técnico e engenharia de software da Kytto Tecnologia permanece à disposição para esclarecimentos, melhorias contínuas e sustentação da infraestrutura.

#v(1.0em)

#block(
  fill: rgb("#F8FAFC"),
  stroke: 1pt + rgb("#E2E8F0"),
  inset: 15pt,
  radius: 8pt,
  breakable: false,
  [
    #text(weight: "bold", size: 11pt, fill: rgb("#0F172A"))[CENTRAL DE SUPORTE TÉCNICO KYTTO & GUIMARAES:] \
    #v(0.4em)
    #text(size: 10pt, fill: rgb("#334155"))[
      • *Portal Institucional:* https://guimaraes.kytto.com.br \
      • *E-mail Corporativo:* suporte\@kytto.com.br / diretoria\@guimaraesimoveis.com.br \
      • *Central Telefônica:* (65) 3326-0000 • Tangará da Serra - MT \
      • *WhatsApp Suporte Dev:* Canal interno de engenharia de produto
    ]
  ]
)

#v(1.5em)

// -----------------------------------------------------------------------------
// REFERÊNCIAS NORMATIVAS (ABNT NBR 6023)
// -----------------------------------------------------------------------------
#align(center)[
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[REFERÊNCIAS NORMATIVAS]
]

#v(1.5em)

#set par(justify: true, first-line-indent: 0pt, leading: 0.75em)

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. *NBR 6023*: Informação e documentação - Referências - Elaboração. Rio de Janeiro: ABNT, 2018.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. *NBR 6027*: Informação e documentação - Sumário - Apresentação. Rio de Janeiro: ABNT, 2012.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. *NBR 6028*: Informação e documentação - Resumo - Apresentação. Rio de Janeiro: ABNT, 2021.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. *NBR 10520*: Informação e documentação - Citações em documentos - Apresentação. Rio de Janeiro: ABNT, 2023.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. *NBR 14724*: Informação e documentação - Trabalhos acadêmicos - Apresentação. Rio de Janeiro: ABNT, 2011.

BRASIL. *Lei Federal nº 13.709, de 14 de agosto de 2018*. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Diário Oficial da União, 2018.

CONSELHO FEDERAL DE CORRETORES DE IMÓVEIS (COFECI). *Resolução nº 326/1992*: Código de Ética Profissional dos Corretores de Imóveis. Brasília: COFECI, 1992.

KYTTO TECNOLOGIA DA INFORMAÇÃO. *Manual de Arquitetura e Engenharia de Software Kytto ERP Suite v4.2*. Tangará da Serra: Kytto Tech, 2026.
