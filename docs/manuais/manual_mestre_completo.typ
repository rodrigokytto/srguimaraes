#set document(
  title: "Manual Mestre Operacional e Técnico: Plataforma Imobiliária & Construtora Guimarães & Kytto ERP",
  author: "Rodrigo Ribeiro Gonçalves - Diretoria de Tecnologia e Operações",
  date: datetime(year: 2026, month: 11, day: 26),
)

// Configuração de Página Padrão ABNT NBR 14724
#set page(
  paper: "a4",
  margin: (top: 3.0cm, left: 3.0cm, bottom: 2.0cm, right: 2.0cm),
  header: context {
    let page_num = counter(page).get().first()
    if page_num >= 5 {
      align(right, text(size: 8.5pt, fill: rgb("#64748B"), font: "Liberation Sans")[
        *GUIMARÃES & KYTTO ERP* | Manual Mestre Operacional e Técnico #h(1fr) #page_num
      ])
    }
  },
  footer: context {
    let page_num = counter(page).get().first()
    if page_num >= 5 {
      align(center, text(size: 8.5pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
        Guimarães Negócios Imobiliários Ltda • CRECI J 6949 • Tangará da Serra - MT
      ])
    }
  }
)

#set text(
  font: "Liberation Sans",
  size: 10pt,
  lang: "pt",
  region: "BR",
  fill: rgb("#1E293B"),
)

#set par(
  justify: true,
  leading: 0.72em,
  first-line-indent: 1.25cm,
)

// Caixas e componentes visuais padronizados
#let dica_pro(titulo, corpo) = {
  v(0.5em)
  rect(
    width: 100%,
    fill: rgb("#F0FDF4"),
    stroke: (left: 4pt + rgb("#16A34A")),
    radius: (right: 4pt),
    inset: 9pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#15803D"), size: 9.5pt)[💡 Dica Pro: #titulo]\
    #v(0.2em)
    #text(fill: rgb("#1E293B"), size: 9pt)[#corpo]
  ]
  v(0.5em)
}

#let alerta_compliance(titulo, corpo) = {
  v(0.5em)
  rect(
    width: 100%,
    fill: rgb("#FEF2F2"),
    stroke: (left: 4pt + rgb("#DC2626")),
    radius: (right: 4pt),
    inset: 9pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#B91C1C"), size: 9.5pt)[⚠️ Conformidade & Engenharia: #titulo]\
    #v(0.2em)
    #text(fill: rgb("#1E293B"), size: 9pt)[#corpo]
  ]
  v(0.5em)
}

#let botao_interface(cor, rotulo) = {
  box(
    fill: cor,
    radius: 3pt,
    inset: (x: 5pt, y: 2.5pt),
    baseline: -2pt,
  )[#text(fill: white, weight: "bold", size: 8pt)[#rotulo]]
}

#let link_acesso(url) = {
  align(center)[
    #rect(fill: rgb("#EFF6FF"), stroke: 0.5pt + rgb("#3B82F6"), radius: 4pt, inset: (x: 8pt, y: 4.5pt))[
      #text(size: 8.5pt, fill: rgb("#1D4ED8"), weight: "bold")[
        🌐 Link direto de acesso: #link(url)[#url]
      ]
    ]
  ]
}

// -------------------------------------------------------------
// CAPA INSTITUCIONAL (ABNT NBR 14724)
// -------------------------------------------------------------
#align(center)[
  #grid(
    columns: (1fr, 1fr),
    align: (left, right),
    [
      #image("assets/logo-guimaraes.png", width: 45%)
    ],
    [
      #image("assets/logo-kytto.svg", width: 40%)
    ]
  )
  
  #v(2.0cm)
  
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[
    CONSTRUTORA & IMOBILIÁRIA GUIMARÃES\
    KYTTO ERP GESTÃO INTEGRADA MULTIMÓDULO\
    DIRETORIA DE TECNOLOGIA, ENGENHARIA E OPERAÇÕES
  ]
  
  #v(1.8cm)
  
  #text(size: 18pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL MESTRE OPERACIONAL E TÉCNICO:\
    PLATAFORMA IMOBILIÁRIA, GESTÃO DE ANÚNCIOS, ESTÚDIO DE VÍDEOS COM IA, ENGENHARIA E DISTRIBUIÇÃO MULTICANAL
  ]
  
  #v(0.8cm)
  
  #text(size: 10.5pt, fill: rgb("#475569"), style: "italic")[
    Guia Completo e Definitivo: Cadastro e Edição de Imóveis, Copywriting AIDA, Modelagem 3D SketchUp (.SKP), Plantas em PDF, Fotos Reais, Vozes Neurais (pt-BR de MT), Efeitos Especiais VFX, Emissão de Placas, Agenda Multi-Template, App do Corretor e Publicação no Site, Instagram e WhatsApp
  ]
  
  #v(3.0cm)
  
  #text(size: 11pt, weight: "bold", fill: rgb("#334155"))[
    TANGARÁ DA SERRA - MT\
    NOVEMBRO / 2026
  ]
]

#pagebreak()

// -------------------------------------------------------------
// FOLHA DE ROSTO E FICHA CATALOGRÁFICA
// -------------------------------------------------------------
#align(center)[
  #text(size: 13pt, weight: "bold")[RODRIGO RIBEIRO GONÇALVES]
  
  #v(2.5cm)
  
  #text(size: 15pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL MESTRE OPERACIONAL E TÉCNICO:\
    PLATAFORMA IMOBILIÁRIA, GESTÃO DE ANÚNCIOS, ESTÚDIO DE VÍDEOS COM IA, ENGENHARIA E DISTRIBUIÇÃO MULTICANAL
  ]
  
  #v(1.8cm)
  
  #align(right)[
    #block(width: 65%)[
      #set par(justify: true, first-line-indent: 0cm)
      #text(size: 9.5pt, fill: rgb("#334155"))[
        Manual de instrução normativa e operacional elaborado para os departamentos de Vendas, Marketing, Engenharia de Obras, Locação e Diretoria da Guimarães Imóveis e Kytto ERP. Contempla desde os procedimentos de login institucional, gestão do acervo e copywriting comercial de alto padrão até o funcionamento do motor de inteligência artificial para produção de filmes a partir de plantas arquitetônicas, modelos SketchUp e fotografias, com distribuição multicanal, agenda multi-template e vistorias periciais.
      ]
    ]
  ]
  
  #v(3.0cm)
  
  #text(size: 10pt, weight: "bold")[TANGARÁ DA SERRA - MT\
  2026]
]

#pagebreak()

// -------------------------------------------------------------
// SUMÁRIO E CONTROLE DE REVISÕES
// -------------------------------------------------------------
#text(size: 15pt, weight: "bold", fill: rgb("#0F172A"))[Controle de Revisões e Homologação]

#v(0.4em)
#table(
  columns: (45pt, 70pt, 120pt, 1fr),
  align: (center, center, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Versão]],
  [#text(fill: white, weight: "bold")[Data]],
  [#text(fill: white, weight: "bold")[Responsável]],
  [#text(fill: white, weight: "bold")[Escopo da Homologação]],
  [1.0], [20/11/2026], [Rodrigo Ribeiro Gonçalves], [Lançamento inicial do manual de operações de campo e vistorias.],
  [2.0], [26/11/2026], [Rodrigo Ribeiro Gonçalves], [Adição de publicação de casas novas, agenda multi-template e estúdio de vídeo.],
  [3.0], [26/11/2026], [Rodrigo Ribeiro Gonçalves], [Edição Mestre Definitiva: Integração de edição de anúncios, copywriting AIDA, efeitos especiais VFX, catálogo de vozes pt-BR de MT, etiquetas em motion graphics, central de placas e publicação multicanal.],
)

#v(0.8em)
#outline(
  title: [Sumário Geral Integrado],
  indent: auto,
  depth: 3,
)

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 1: ARQUITETURA, ACESSO E SEGURANÇA OPERACIONAL
// -------------------------------------------------------------
= 1. ARQUITETURA, ACESSO INSTITUCIONAL E SEGURANÇA OPERACIONAL

A plataforma *Guimarães & Kytto ERP* (`guimaraes.kytto.com.br`) opera como um ambiente proptech unificado, concebido para atender às exigências de segurança corporativa, conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei 13.709/2018) e às normas técnicas de engenharia da ABNT.

#figure(
  image("assets/figura01_login.png", width: 68%),
  caption: [Tela Oficial de Login Institucional com Proteção em Duas Etapas e Passkey Biométrico.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Autenticação Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/entrar")

== 1.1. Procedimento de Autenticação Segura
1. Acesse o portal administrativo em `https://guimaraes.kytto.com.br/painel/entrar`;
2. Insira o seu *Nome de Usuário* cadastrado (ex.: `rodrigo.goncalves`);
3. Digite a sua senha forte corporativa;
4. Se o segundo fator estiver habilitado, insira o código numérico de 6 dígitos gerado pelo aplicativo autenticador (Google Authenticator ou Microsoft Authenticator) ou utilize a autenticação biométrica por Passkey WebAuthn;
5. Clique no botão azul #botao_interface(rgb("#2563eb"), "Entrar"). O sistema validará o token e direcionará o usuário para o painel correspondente ao seu perfil.

== 1.2. Perfis de Acesso e Governança de Permissões
- *Administrador Geral / Diretoria:* Acesso irrestrito a todos os módulos, configurações tributárias DIFAL, parametrização do estúdio de vídeo, roleta de leads e aprovação final de publicações;
- *Corretor Credenciado (CRECI):* Acesso ao acervo de imóveis, envio de propostas, compartilhamento de vídeos no WhatsApp, agenda de visitas e cadastro de captações em campo;
- *Engenheiro / Construtora:* Acesso à gestão de suprimentos, medições SINAPI/CUB-MT, upload de arquivos SketchUp (.SKP) e emissão de laudos de canteiro;
- *Key User / Apoio Operacional:* Acesso de suporte e validação funcional de processos internos.

#figure(
  image("assets/figura02_painel_modular.png", width: 72%),
  caption: [Visão Modular do Painel Kytto ERP: Acesso Rápido a Imóveis, Vídeos, Agenda e Vistorias.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel Modular Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 2: GESTÃO DO ACERVO DE IMÓVEIS E CADASTRO
// -------------------------------------------------------------
= 2. GESTÃO DO ACERVO DE IMÓVEIS E CADASTRO DE CASAS NOVAS

O acervo de imóveis constitui a base patrimonial da imobiliária. A plataforma disponibiliza uma esteira padronizada para captação, cadastro minucioso e distribuição multicanal.

#figure(
  image("assets/admin_01_acervo_lista.png", width: 78%),
  caption: [Visão Geral do Acervo de Imóveis com Indicadores de Conversão, Filtros e Ações de Edição.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Acervo de Imóveis Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis")

== 2.1. Como Cadastrar uma Guimarães do Zero
Para inserir uma nova propriedade no catálogo:
1. Acesse `https://guimaraes.kytto.com.br/painel/imoveis/novo`;
2. O formulário é organizado em 4 abas estruturadas:
   - *Aba 1 (Dados Básicos):* Título comercial, finalidade (Venda ou Locação), tipo de imóvel (Casa, Sobrado, Terreno), preço de venda (R\$), valor do IPTU e taxa condominial;
   - *Aba 2 (Endereço e Localização):* CEP de Tangará da Serra, Bairro (Jardim Europa, Tarumã, Residencial Buritis, etc.), Logradouro, Número, Complemento e Georreferenciamento de mapa;
   - *Aba 3 (Fotos e Mídias):* Upload das fotografias em alta definição, ordenação da imagem de capa e upload de plantas humanizadas;
   - *Aba 4 (Ficha Técnica por Ambientes):* Área construída útil (m²), área total do terreno (m²), dormitórios, suítes plenas, banheiros, vagas de garagem e comodidades (piscina, energia solar, churrasqueira, etc.);
3. Clique em #botao_interface(rgb("#2563eb"), "Salvar Alterações") para consolidar o registro no banco de dados.

#figure(
  image("assets/admin_02_anuncio_preenchido.png", width: 75%),
  caption: [Aba 1 do Cadastro: Preenchimento da Casa CA2660 no Jardim Europa em Tangará da Serra.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Edição de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

== 2.2. Curadoria da Galeria de Fotos e Mídias
A Aba 3 do cadastro permite o gerenciamento da galeria visual do imóvel:
- Insira no mínimo *8 a 15 fotografias* profissionais em alta resolução;
- A primeira imagem define a *Foto de Capa* do anúncio no portal público;
- Ordene as fotos na sequência real de um tour físico: Fachada Frontal > Garagem > Living Integrado > Cozinha/Gourmet > Suíte Master > Demais Dormitórios > Banheiros > Quintal e Piscina.

#figure(
  image("assets/admin_03_galeria_fotos_completa.png", width: 75%),
  caption: [Aba 3: Galeria de Fotos do Imóvel com Ordenação Visual e Indicação de Foto Principal.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Galeria de Mídias Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 3: COMO EDITAR ANÚNCIOS EXISTENTES E STATUS
// -------------------------------------------------------------
= 3. COMO EDITAR ANÚNCIOS EXISTENTES E GESTÃO DO CICLO DE VIDA

Ao longo do período comercial de captação e venda, anúncios demandam reajustes periódicos de preço, inserção de novas benfeitorias concluídas e controle rigoroso de status.

== 3.1. Localização e Abertura do Anúncio para Edição
1. Acesse o menu *Acervo de Imóveis* (`/painel/imoveis`);
2. No campo de pesquisa rápida, digite o código de referência do imóvel (ex.: `CA2660`), o nome do proprietário ou o condomínio;
3. Na linha do imóvel correspondente, clique no botão azul #botao_interface(rgb("#2563eb"), "Editar");
4. O sistema carregará todas as 4 abas preenchidas com as informações salvas no banco de dados;
5. Faça as alterações desejadas em qualquer um dos campos e clique em #botao_interface(rgb("#2563eb"), "Salvar Alterações").

== 3.2. Ficha Técnica por Ambientes e Comodidades
Na Aba 4, o administrador cadastra detalhadamente cada cômodo e facilidade do imóvel:
- Área útil e área de terreno em metros quadrados com precisão centesimal;
- Seleção de comodidades: Energia Fotovoltaica, Aquecimento Solar, Esquadrias de Alumínio Preto, Porcelanato Portinari, Piscina com Hidro e Poço Artesiano (relevante em MT).

#figure(
  image("assets/admin_04_ficha_ambientes.png", width: 75%),
  caption: [Aba 4: Ficha Técnica Detalhada por Ambientes, Medidas e Comodidades do Imóvel.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Edição de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

== 3.3. Gestão de Status e Ciclo de Vida do Anúncio
A plataforma oferece 5 status operacionais com impactos automáticos na visibilidade:

#table(
  columns: (80pt, 90pt, 1fr),
  align: (center, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Status]],
  [#text(fill: white, weight: "bold")[Visibilidade]],
  [#text(fill: white, weight: "bold")[Comportamento do Sistema e Regras de Negócio]],
  [*Ativo*], [Público Geral], [O imóvel é exibido no portal público (`guimaraes.kytto.com.br`) e sincronizado em tempo real com ZAP Imóveis, VivaReal, Imovelweb e Catálogo WhatsApp.],
  [*Rascunho*], [Apenas Equipe], [Visível exclusivamente internamente para a equipe da Guimarães durante a fase de captação e coleta de documentos do proprietário.],
  [*Reservado*], [Bloqueio Comercial], [Indica que o imóvel possui proposta aceita ou contrato em confecção jurídica. O sistema bloqueia automaticamente o agendamento de novas visitas concorrentes na agenda.],
  [*Vendido*], [Histórico Fechado], [A negociação foi concluída com sucesso. O imóvel sai da vitrine pública e permanece no histórico para cálculo de comissões e relatórios fiscais DIMOB.],
  [*Suspenso*], [Inativo Temporário], [Imóvel temporariamente indisponível por deliberação do proprietário (ex.: reforma ou viagem).]
)

== 3.4. Reajuste de Valores e Histórico de Precificação
Sempre que o proprietário solicitar alteração do valor de venda ou locação:
1. Altere o campo *Preço de Venda (R\$)* na Aba 1;
2. O sistema grava um registro auditável na trilha corporativa de auditoria contendo: valor anterior, novo valor, usuário responsável e data/hora exatas da modificação;
3. O novo valor é automaticamente propagado no próximo ciclo de geração do feed XML dos portais imobiliários parceiros.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 4: COPYWRITING IMOBILIÁRIO E SEO LOCAL
// -------------------------------------------------------------
= 4. TÉCNICAS DE COPYWRITING IMOBILIÁRIO E SEO LOCAL EM TANGARÁ DA SERRA

A redação do anúncio é a ponte emocional que transforma um visitante digital em um lead qualificado. A Guimarães padroniza a aplicação do método *AIDA* (Atenção, Interesse, Desejo e Ação):

#table(
  columns: (95pt, 1fr, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Etapa AIDA]],
  [#text(fill: white, weight: "bold")[Descrição Burocrática (Evitar)]],
  [#text(fill: white, weight: "bold")[Padrão Ouro Guimarães (Recomendado)]],
  [*1. Atenção (Gancho)*], ["Casa com 3 quartos à venda no Jardim Europa."], ["Espetacular residência contemporânea no Jardim Europa: sofisticação arquitetônica, conforto térmico e exclusividade no bairro mais nobre de Tangará da Serra."],
  [*2. Interesse (Social)*], ["Sala de estar e cozinha conjugada."], ["Living imponente com pé-direito duplo de 4,50 metros, proporcionando iluminação natural cênica e ventilação cruzada. Espaço gourmet perfeitamente integrado à cozinha americana com bancada em quartzo."],
  [*3. Desejo (Íntima)*], ["3 quartos sendo 1 suíte."], ["Ala privativa com 3 suítes plenas climatizadas, com destaque absoluto para a suíte master com closet generoso e sala de banho com duas cubas e metais nobres."],
  [*4. Desejo (Lazer)*], ["Quintal com piscina e garagem."], ["Oásis privativo de convivência: piscina aquecida com hidromassagem, cascata em inox, iluminação cênica noturna em LED e paisagismo tropical com irrigação automatizada."],
  [*5. Ação (Fechamento)*], ["Tratar com o corretor."], ["Agende agora mesmo sua visita exclusiva com a nossa equipe credenciada e descubra como transformar este projeto na sua próxima realização patrimonial."]
)

#v(0.6em)
#dica_pro("Palavras-Chave de SEO Local", "Inclua no texto referências geográficas estratégicas da cidade de Tangará da Serra que aumentam a relevância nos motores de busca do Google: 'Jardim Europa', 'Tarumã', 'Residencial Buritis', 'Parque da Família', 'Av. Brasil', 'fácil acesso à MT-358' e 'condições especiais para produtores rurais'.")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 5: ESTÚDIO DE VÍDEOS COM IA — PLANTAS E 3D SKETCHUP
// -------------------------------------------------------------
= 5. ESTÚDIO DE VÍDEOS COM IA: PRODUÇÃO A PARTIR DE PLANTAS E MODELOS 3D (.SKP)

O Estúdio de Vídeos da Kytto permite que arquitetos e engenheiros convertam arquivos brutos de desenho técnico e modelos volumétricos em tours cinematográficos imersivos.

#figure(
  image("assets/video3d_04_modal_importar_skp.png", width: 68%),
  caption: [Modal de Importação de Arquivos SketchUp (.SKP) e Projetos CAD com Análise Automática de Câmeras.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/sketchup-video-obras")

== 5.1. Importação e Decomposição de Arquivos SketchUp (.SKP)
1. Acesse o módulo no menu lateral: *Estúdio de Vídeo 3D (SketchUp & Canteiro)* (`/plataforma/sketchup-video-obras`);
2. Clique no botão azul #botao_interface(rgb("#2563eb"), "+ Importar Projeto SketchUp / CAD (.skp)");
3. Arraste o arquivo `.skp` para a área central. O Web Worker local `OpenSKP` analisa o modelo sem tráfego externo;
4. O algoritmo detecta as câmeras salvas pelo arquiteto (Fachada, Living, Gourmet, Suíte Master e Aérea);
5. O sistema filtra ângulos excessivamente inclinados com a função matemática `selecionarCamerasVisuais()`, retendo apenas os planos com valor comercial imobiliário.

#figure(
  image("assets/video3d_01_painel_sketchup.png", width: 75%),
  caption: [Painel de Engenharia da Construtora: Cenas, Fases de Obra e Indicadores CUB-MT / SINAPI.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo de Construtora & SketchUp Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/sketchup-video-obras")

== 5.2. Produção a Partir de Plantas Arquitetônicas em PDF ou DWG
Para empreendimentos onde a construtora dispõe apenas da planta baixa humanizada:
1. No Estúdio de Vídeos (`/plataforma/estudio-videos`), localize o card verde com o ícone de documento: *Evoluir Estudo Arquitetônico (PDF / Anexo)*;
2. Clique no botão verde #botao_interface(rgb("#0e6b57"), "Selecionar Anexo & Gerar Tudo");
3. Selecione o arquivo em PDF da planta;
4. O motor de visão computacional detecta os perímetros de paredes, esquadrias e cotas, erguendo o volume 3D automaticamente e criando um voo de câmera (*Flythrough*) contínuo que vai do corte zenital até o nível dos olhos na sala principal.

#figure(
  image("assets/video3d_02_cenas_fases_obra.png", width: 75%),
  caption: [Simulação de Fases de Obra: Fundação, Alvenaria, Cobertura e Acabamento Final.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Simulador 3D Construtora Guimarães (2026).]]

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 6: VOZES NEURAIS, LOCUÇÃO E SONORIZAÇÃO
// -------------------------------------------------------------
= 6. CONFIGURAÇÃO DE VOZES NEURAIS (PT-BR), LOCUÇÃO E SONORIZAÇÃO

A plataforma Kytto conta com um sintetizador neural com vozes brasileiras de estúdio e calibração regional para Mato Grosso.

#figure(
  image("assets/passo_01_vozes_e_trilha.png", width: 68%),
  caption: [Aba de Configuração de Áudio: Seleção de Voz Neural, Trilha Sonora, Slider de Volume e Roteiro da Locução.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 6.1. Catálogo Oficial de Vozes Neurais Brasileiras (pt-BR)

No seletor de *Locução*, o usuário pode escolher entre 6 perfis vocais consagrados:

#table(
  columns: (95pt, 70pt, 80pt, 1fr),
  align: (left, center, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Nome da Voz]],
  [#text(fill: white, weight: "bold")[Gênero]],
  [#text(fill: white, weight: "bold")[Perfil Vocal]],
  [#text(fill: white, weight: "bold")[Indicação Comercial Recomendada]],
  [*Marina · MT*], [Feminino], [Acolhedor e regional], [Excelente para residências familiares nos bairros Jardim Europa e Tarumã, com dicção próxima ao público mato-grossense.],
  [*Rafael · MT*], [Masculino], [Firme e conversacional], [Ideal para lançamentos da Construtora Guimarães, obras rurais e empreendimentos com foco no agronegócio.],
  [*Francisca*], [Feminino], [Calorosa e suave], [Casas de luxo, condomínios fechados e sobrados contemporâneos de altíssimo padrão.],
  [*Camila*], [Feminino], [Dinâmica e expressiva], [Vídeos ágeis de 23s para WhatsApp Status, Instagram Reels e promoções relâmpago.],
  [*Antônio*], [Masculino], [Conversacional guiado], [Estilo "visita presencial acompanhada pelo corretor", muito empático e amigável.],
  [*Ricardo*], [Masculino], [Sereno e institucional], [Apresentações corporativas para investidores, bancos e telões de eventos.]
)

== 6.2. Como Ajustar o Tom, a Velocidade e o Roteiro
- *Tom:* Selecione entre `Acolhedor`, `Elegante`, `Dinâmico` ou `Calmo`;
- *Velocidade:* Mantenha em *1.0x* para cadência natural;
- *Roteiro da Locução:* Edite qualquer frase na caixa de texto. O contador informa: *115 palavras equivalem a ~53 segundos de fala*.

== 6.3. Trilha Sonora e Equalização Dinâmica (Auto-Ducking)
- Selecione a *Trilha instrumental Guimarães* ou importe um arquivo próprio;
- Mantenha o slider de volume da música em *15% a 20%*. A tecnologia de *Auto-Ducking* reduz automaticamente a música em *-14 dB* enquanto o narrador fala, devolvendo a plenitude sonora nos intervalos entre cenas.

#figure(
  image("assets/passo_02_roteiro_cenas.png", width: 72%),
  caption: [Aba de Roteiro e Cenas: Associação de Textos, Duração em Segundos e Transições por Ambiente.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 7: EFEITOS ESPECIAIS VISUAIS E MOTION GRAPHICS
// -------------------------------------------------------------
= 7. EFEITOS ESPECIAIS VISUAIS (VFX) E BADGES EM MOTION GRAPHICS

A pós-produção cinematográfica e a inserção de elementos visuais dinâmicos garantem engajamento visual imediato nos canais digitais.

#figure(
  image("assets/multicanal_02_seletor_canais.png", width: 68%),
  caption: [Painel de Efeitos Especiais Visuais: Modulação Laser, Glow, Crepúsculo, Biofilia e Cinema Nobre.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 7.1. Catálogo dos 5 Efeitos Especiais Disponíveis

#table(
  columns: (110pt, 110pt, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Efeito Especial]],
  [#text(fill: white, weight: "bold")[Nome no Painel]],
  [#text(fill: white, weight: "bold")[Comportamento Visual e Quando Utilizar]],
  [*1. Laser Scan Azul*], [#botao_interface(rgb("#0284c7"), "1. Modulação & Laser Scan")], [Desenha linhas de blueprint arquitetônico em CAD com feixe de laser ciano percorrendo a fachada. *Uso recomendado:* abertura de vídeos do Reels/TikTok e projetos de canteiro da Construtora.],
  [*2. Glow & Partículas*], [#botao_interface(rgb("#0369a1"), "2. Glow Ciano & Partículas")], [Adiciona um brilho sutil nas arestas iluminadas e partículas flutuantes luminosas. *Uso recomendado:* cenas noturnas e áreas de piscina.],
  [*3. Crepúsculo Sunset*], [#botao_interface(rgb("#b45309"), "3. Crepúsculo Dourado & Sunset")], [Converte a luz solar para o tom quente alaranjado da "Golden Hour" (fim de tarde a 15° do horizonte). *Uso recomendado:* fachadas diurnas para transmitir aconchego e nobreza.],
  [*4. Biofilia & Paisagismo*], [#botao_interface(rgb("#15803d"), "4. Biofilia & Paisagismo Tropical")], [Realça as tonalidades de verde de jardins, vasos ornamentais e gramado, equilibrando com o céu azul límpido. *Uso recomendado:* quintal e áreas de lazer.],
  [*5. Cinema Black Edition*], [#botao_interface(rgb("#334155"), "5. Cinema Nobre Black Edition")], [Aplica contraste profundo com pretos puros e vinheta suave nas bordas. *Uso recomendado:* imóveis de luxo de valor superior a R\$ 2 milhões.]
)

== 7.2. Como Ativar Etiquetas e Badges em Motion Graphics
1. *Legenda na Tela por Cena:* Na aba *Roteiro e cenas*, selecione cada cena e digite a etiqueta descritiva (ex.: *"Living Pé-Direito Duplo 4,50m · Iluminação Cênica em LED"*);
2. *Badges em Motion Graphics:* Marque a opção `☑ Exibir badges em Motion Graphics (Localização, Metragem e Cômodos)`. Pequenos cartões gráficos surgem nos cantos superiores informando metragem útil, georreferenciamento e o selo da Construtora Guimarães (CRECI J 6949);
3. *Cotas 3D Flutuantes:* Ative a opção `cotas3d: true` para que rótulos de metragem acompanhem o espaço tridimensional do modelo SketchUp.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 8: GUIA PASSO A PASSO DA PUBLICAÇÃO MULTICANAL
// -------------------------------------------------------------
= 8. PASSO A PASSO DA PUBLICAÇÃO: NO SITE, NO INSTAGRAM E NO WHATSAPP

Uma vez configurados os efeitos, o roteiro, a voz neural e as etiquetas, o administrador deve seguir a esteira oficial de homologação e publicação multicanal.

#figure(
  image("assets/multicanal_04_botoes_completos.png", width: 72%),
  caption: [Barra de Ações de Publicação: Gerar Filme, Assistir Vídeo, Compartilhar no WhatsApp e Pacote ZIP.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 8.1. Como Publicar o Vídeo Diretamente no Anúncio do Site Oficial (`guimaraes.kytto.com.br`)
1. *Passo 1 (Gerar o Filme):* Role até a seção *Gerar e aprovar o filme* no rodapé da página. Clique no botão azul #botao_interface(rgb("#2563eb"), "🎬 Gerar filme completo"). A barra de progresso do servidor indicará a renderização em tempo real (10% a 100%);
2. *Passo 2 (Conferir o Filme):* Ao término da renderização, clique no botão #botao_interface(rgb("#475569"), "▶️ Conferir filme"). O player integrado exibirá o resultado com a trilha, a voz e as legendas;
3. *Passo 3 (Aprovar o Filme):* Estando o resultado satisfatório, clique no botão verde #botao_interface(rgb("#16a34a"), "✔ Aprovar filme");
4. *Passo 4 (Publicar no Anúncio):* Com o filme aprovado, surgirá o botão azul #botao_interface(rgb("#2563eb"), "📤 Publicar no anúncio"). Ao clicar, o vídeo é instantaneamente vinculado ao código do imóvel (ex.: `CA2660`) e passa a ser exibido no carrossel de fotos do site público para todos os clientes;
5. *Passo 5 (Emissão de Placas e QR Code):* Clique no botão #botao_interface(rgb("#0284c7"), "📱 Visualizar QR Code") para abrir a central de placas.

#figure(
  image("assets/passo_03_modal_qrcode_tour.png", width: 68%),
  caption: [Central de Emissão de Placas & Tour Virtual (Mockup 3D, Placa Gráfica A3 e Cartaz Vitrine A4).],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 8.2. Emissão de Placas Gráficas e Cartazes de Vitrine
A central de placas gera arquivos prontos para impressão gráfica ou colagem no imóvel:
- *Placa Gráfica A3 (Alucobond / PVC Expandido):* Para instalação na fachada do imóvel físico com QR Code de 12 × 12 cm de alto contraste;
- *Cartaz Vitrine A4:* Para fixação na vitrine da imobiliária na Av. Brasil em Tangará da Serra;
- *Mockup 3D da Placa:* Para envio ao proprietário para aprovação visual do ponto de fixação.

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #figure(
      image("assets/figura08_placa_grafica_a3.png", width: 95%),
      caption: [Placa Gráfica A3 para Fachada.],
    )
  ],
  [
    #figure(
      image("assets/figura09_placa_mockup_3d.png", width: 95%),
      caption: [Mockup 3D da Placa no Terreno.],
    )
  ]
)

== 8.3. Como Publicar no Instagram (Reels, Feed e Stories)

=== A. Para Instagram Reels (Vídeo Vertical 9:16)
1. No seletor de formatos do player, clique no botão #botao_interface(rgb("#0284c7"), "📱 9:16 Instagram Reels / TikTok");
2. Certifique-se de que a opção *Legendas: Karaoke Dinâmico* está selecionada na aba de áudio;
3. Clique em *Baixar MP4*. O sistema fará o download do arquivo em formato *1080 × 1920 pixels*;
4. Abra o aplicativo do Instagram no celular (ou o Meta Business Suite no computador);
5. Crie um novo Reel, selecione o arquivo baixado e copie a legenda comercial sugerida pelo método AIDA;
6. Insira a localização oficial: *Tangará da Serra, Mato Grosso*.

=== B. Para Feed do Instagram e LinkedIn (Quadrado 1:1)
1. Clique no botão #botao_interface(rgb("#0284c7"), "💬 1:1 WhatsApp / Feed");
2. O sistema centraliza a ação no corte quadrado de *1080 × 1080 pixels*, preservando margens para as legendas da rede;
3. Clique em *Baixar MP4* e publique no feed tradicional em formato de post ou primeiro slide de um carrossel.

=== C. Para Stories do Instagram
1. Utilize a versão vertical 9:16 de 15s ou 23s;
2. No Story do Instagram, utilize a ferramenta de figurinha de *Link* inserindo o endereço direto do imóvel (ex.: `https://guimaraes.kytto.com.br/imovel/CA2660`);
3. Adicione a chamada para ação: *"Toque no link para ver a ficha completa e agendar sua visita!"*.

== 8.4. Como Publicar e Enviar no WhatsApp (Conversa Direta, Fila e Status)

=== A. Envio 1 a 1 para o Cliente (Instantâneo sem Download)
1. Na tela do estúdio, clique no botão branco: #botao_interface(rgb("#ffffff"), [📲 #text(fill: rgb("#0284c7"))[Compartilhar no WhatsApp]]);
2. O navegador abrirá o WhatsApp Web ou o app no celular com uma mensagem pré-formatada contendo: título do imóvel, metragem, bairro em Tangará da Serra e link de streaming público de alta velocidade (o cliente clica e assiste imediatamente sem precisar de senha);
3. Digite o nome do contato ou selecione a conversa do lead e clique em enviar.

=== B. Envio do Arquivo MP4 Anexo na Conversa
1. Clique no botão #botao_interface(rgb("#475569"), "📥 Baixar 57s") ou selecione o perfil de *WhatsApp Ágil (23s)*;
2. O arquivo gerado terá entre 6 MB e 12 MB (muito abaixo do teto de 16 MB do WhatsApp);
3. No WhatsApp, clique no ícone de clipe > *Fotos e Vídeos* e envie o arquivo. O vídeo será reproduzido com preview nativo no chat do cliente.

=== C. Postagem no WhatsApp Status da Imobiliária
1. Transfira o arquivo de 23s para o celular do plantonista;
2. Abra a aba *Atualizações / Status* do WhatsApp Business;
3. Selecione o vídeo vertical 9:16 e adicione o texto: *"Novo imóvel disponível em Tangará da Serra! Chame aqui para visitar"*.

=== D. Download do Pacote Completo de Marketing (ZIP · 47 MB)
Clique no botão verde #botao_interface(rgb("#059669"), "📦 Baixar Pacote Completo (ZIP · 47 MB)") para obter os vídeos nos 3 formatos (9:16, 1:1 e 16:9), renders 4K avulsos, modelo 3D `.glb`, locução isolada e QR Code vetorizado.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 9: AGENDA MULTI-TEMPLATE E VISTORIAS EM CAMPO
// -------------------------------------------------------------
= 9. AGENDA MULTI-TEMPLATE E VISTORIAS EM CAMPO (APP MOBILE PWA)

A gestão do relacionamento com clientes e corretores durante as visitas presenciais conta com uma agenda flexível adaptada aos fluxos mais conhecidos do mercado corporativo.

#figure(
  image("assets/figura_agenda_padrao_semana.png", width: 75%),
  caption: [Agenda de Visitas com Visão Semanal e Seletor de Templates (Google, Office e Padrão).],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel da Agenda de Visitas (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/agenda")

== 9.1. Três Templates Visuais Disponíveis
1. *Template Google Calendar:* Interface com cartões arredondados e cores vibrantes, ideal para corretores habituados ao ecossistema Google Workspace no Android;
2. *Template Microsoft Office 365:* Linhas limpas, fontes sólidas e paleta azul clássica do Outlook corporativo;
3. *Template Padrão Guimarães:* Foco imobiliário com badges de status de visita (Agendada, Confirmada, Realizada, Não Compareceu), foto da fachada do imóvel e botão de WhatsApp direto para o cliente.

#grid(
  columns: (1fr, 1fr),
  gutter: 12pt,
  [
    #figure(
      image("assets/figura_agenda_google_semana.png", width: 95%),
      caption: [Template Estilo Google Calendar.],
    )
  ],
  [
    #figure(
      image("assets/figura_agenda_office_semana.png", width: 95%),
      caption: [Template Estilo Office 365.],
    )
  ]
)

== 9.2. Central do Corretor e App Mobile PWA
O corretor em trânsito utiliza a Central do Corretor no smartphone:
- Roteiro inteligente de visitas geolocalizado em Tangará da Serra;
- Visualização de chaves disponíveis na portaria física;
- Registro instantâneo do feedback do cliente após a visita.

#figure(
  image("assets/figura_central_corretor.png", width: 72%),
  caption: [Central do Corretor no Smartphone: Roteiro do Dia, Chaves e Acesso Rápido a Imóveis.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Central do Corretor Mobile PWA (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/corretor")

== 9.3. Vistorias em Campo e Checklist de Entrada/Saída
Pelo aplicativo móvel PWA/APK instalado no celular ou tablet do vistoriador (`https://guimaraes.kytto.com.br/painel/vistoria-locacao`):
- O corretor inspeciona cômodo a cômodo (Pisos, Pintura, Louças, Vidros e Elétrica);
- Captura fotos em tempo real com carimbo de data, hora e geolocalização por satélite;
- Ao finalizar, o sistema gera o laudo pericial em PDF assinado eletronicamente pelo proprietário e inquilino com validade jurídica (Lei 14.063/2020).

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 10: CRÉDITO IMOBILIÁRIO E ROLETA DE LEADS
// -------------------------------------------------------------
= 10. MESA DE CRÉDITO IMOBILIÁRIO E ROLETA INTELIGENTE DE LEADS

Para potencializar as conversões comerciais e viabilizar o financiamento bancário para os clientes de Tangará da Serra, a plataforma integra esteiras especializadas de análise e distribuição.

#figure(
  image("assets/figura12_dossie_credito_360.png", width: 75%),
  caption: [Dossiê de Crédito Imobiliário 360° com Diagnóstico Bancário Multi-Institucional.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Mesa de Crédito Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/consulta-cpf")

== 10.1. Dossiê de Crédito Imobiliário 360°
- Comparativo automatizado entre as principais instituições financeiras (Caixa Econômica Federal, Banco do Brasil, Bradesco, Itaú, Santander e cooperativas regionais Sicredi e Sicoob);
- Leitura e decodificação do extrato bancário oficial OFX sem retenção de dados sensíveis;
- Verificação de conformidade em listas públicas (TCU inabilitados e inidôneos, certidões da Receita Federal e MTE).

== 10.2. Roleta Inteligente de Distribuição de Leads
- Distribuição igualitária e meritocrática dos contatos oriundos do site, Instagram e campanhas de Meta Ads entre os corretores credenciados de plantão;
- SLA de primeiro atendimento configurado para 5 minutos; caso o corretor não responda, o lead é redistribuído para o próximo profissional da fila.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 11: MATRIZ DE PROBLEMAS E CHECKLIST DE HOMOLOGAÇÃO
// -------------------------------------------------------------
= 11. MATRIZ DE RESOLUÇÃO DE PROBLEMAS E CHECKLIST FINAL

#table(
  columns: (110pt, 1fr, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Sintoma / Erro]],
  [#text(fill: white, weight: "bold")[Causa Provável]],
  [#text(fill: white, weight: "bold")[Ação Corretiva Imediata]],
  [*Modelo 3D sem textura (cinza)*], [Texturas externas do SketchUp salvas em caminhos absolutos locais não incorporadas no arquivo .SKP.], [No SketchUp, utilize texturas nativas do catálogo e salve o projeto. Se persistir, exporte o modelo como `.glb` com texturas embutidas.],
  [*Música encobrindo a voz do narrador*], [Volume da trilha musical configurado acima de 25% no slider.], [Acesse a aba de áudio e reduza o slider de volume da música para 15% ou 20%. O Auto-Ducking rebaixará a música automaticamente em -14 dB.],
  [*Legenda cortada nas laterais do Reels*], [Texto da etiqueta muito extenso para o espaço seguro do enquadramento vertical 9:16.], [Mantenha a legenda de cada cena em no máximo 45 caracteres (ex.: "Living Integrado com Pé-Direito Duplo").],
  [*Vídeo pesado demais para envio no WhatsApp*], [Exportação feita no perfil horizontal 4K com bitrate superior a 9 Mbps.], [Selecione o perfil "WhatsApp · 23s" ou "1:1 WhatsApp/Feed", que gera arquivo comprimido em H.264 com menos de 15 MB.],
  [*Erro ao salvar alterações no anúncio*], [Campos obrigatórios de metragem ou georreferenciamento vazios.], [Verifique se as Abas 1, 2 e 4 possuem todos os campos assinalados com asterisco devidamente preenchidos.]
)

#v(0.8em)

== 11.1. Checklist de Homologação Final (Critérios de Aceite Obrigatórios)

- [ ] Câmeras e tomadas destacam os pontos nobres do imóvel sem cortes indesejados de teto ou piso;
- [ ] Especificações técnicas (metragem, dormitórios, suítes e vagas) conferem rigorosamente com a certidão de matrícula e projeto aprovado na Prefeitura de Tangará da Serra;
- [ ] Pronúncia dos bairros (Jardim Europa, Buritis, Tarumã) e nomes de ruas soa natural e límpida na voz neural;
- [ ] Etiquetas de metragem e badges em Motion Graphics estão legíveis e bem posicionadas;
- [ ] O botão *"Publicar no anúncio"* foi acionado e o vídeo aparece ativo na página do site;
- [ ] O QR Code Tour foi testado com câmera de smartphone físico e abriu a página sem solicitar credenciais de login;
- [ ] Placa física A3 ou cartaz vitrine A4 gerado com layout conferido;
- [ ] Arquivo vertical 9:16 e quadrado 1:1 arquivados na pasta de mídias da equipe comercial.

#v(1.8cm)

#align(center)[
  #line(length: 60%, stroke: 0.5pt + rgb("#94A3B8"))
  #v(0.3em)
  #text(weight: "bold")[RODRIGO RIBEIRO GONÇALVES]\
  #text(size: 9.5pt, fill: rgb("#64748B"))[Diretoria de Tecnologia e Operações · Construtora & Imobiliária Guimarães · Kytto ERP\
  CRECI J 6949 • Tangará da Serra - MT]
]
