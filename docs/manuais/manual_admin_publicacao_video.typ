#set document(
  title: "Manual do Administrador: Publicação de Imóveis e Estúdio de Vídeos com IA",
  author: "Rodrigo Ribeiro Gonçalves - Diretoria de Tecnologia e Operações",
  date: auto
)

// Configuração geral de página padrão ABNT NBR 14724
#set page(
  paper: "a4",
  margin: (top: 3.0cm, left: 3.0cm, bottom: 2.0cm, right: 2.0cm),
  header: context {
    let page_num = counter(page).get().first()
    if page_num >= 5 {
      align(right, text(size: 9.5pt, fill: rgb("#64748B"), font: "Liberation Sans")[
        *GUIMARÃES IMÓVEIS & KYTTO ERP* | Manual do Administrador #h(1fr) #page_num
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
      text(size: 11pt, weight: "bold", fill: rgb("#334155"), font: "Liberation Sans", it.body)
    }
  ]
)

// Caixas de Destaque e Links
#let link_acesso(url) = {
  align(center)[
    #box(
      fill: rgb("#EFF6FF"),
      stroke: 1pt + rgb("#3B82F6"),
      radius: 6pt,
      inset: (x: 14pt, y: 8pt),
      baseline: 0%,
      [
        #text(size: 9.5pt, weight: "bold", fill: rgb("#1E40AF"))[Link de Acesso Direto: ]
        #link(url)[#text(size: 9.5pt, fill: rgb("#2563EB"))[#url]]
      ]
    )
  ]
}

#let aviso_admin(titulo, texto) = {
  box(
    fill: rgb("#FEFCE8"),
    stroke: 1pt + rgb("#EAB308"),
    radius: 6pt,
    inset: (x: 14pt, y: 10pt),
    width: 100%,
    [
      #text(weight: "bold", fill: rgb("#854D0E"), size: 10.5pt)[#titulo]\
      #v(0.3em)
      #text(size: 10pt, fill: rgb("#713F12"))[#texto]
    ]
  )
}

#let dica_pro(titulo, texto) = {
  box(
    fill: rgb("#F0FDF4"),
    stroke: 1pt + rgb("#22C55E"),
    radius: 6pt,
    inset: (x: 14pt, y: 10pt),
    width: 100%,
    [
      #text(weight: "bold", fill: rgb("#166534"), size: 10.5pt)[#titulo]\
      #v(0.3em)
      #text(size: 10pt, fill: rgb("#14532D"))[#texto]
    ]
  )
}

// ==============================================================================
// CAPA INSTITUCIONAL ABNT
// ==============================================================================
#align(center)[
  #v(1.0cm)
  #grid(
    columns: (1fr, 1fr),
    align: (center, center),
    image("assets/logo-kytto.svg", width: 55%),
    image("assets/logo-guimaraes.png", width: 62%)
  )

  #v(2.5cm)
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[
    GUIMARÃES NEGÓCIOS IMOBILIÁRIOS LTDA\
    DIRETORIA DE TECNOLOGIA, GESTÃO E OPERAÇÕES\
    ECOSSISTEMA KYTTO ERP
  ]

  #v(3.0cm)
  #text(size: 16pt, weight: "bold", fill: rgb("#0284C7"))[
    MANUAL DO ADMINISTRADOR:\
    PUBLICAÇÃO DE IMÓVEIS E PRODUÇÃO DE VÍDEO TOURS COM INTELIGÊNCIA ARTIFICIAL
  ]

  #v(0.8cm)
  #text(size: 12pt, style: "italic", fill: rgb("#334155"))[
    Guia Operacional Passo a Passo para o Administrador da Imobiliária Cadastrar e Publicar Casas Novas no Site e Portais, com Geração Automática de Vídeos Narrados a partir de Fotos
  ]

  #v(4.0cm)
  #text(size: 11pt, weight: "bold", fill: rgb("#0F172A"))[
    TANGARÁ DA SERRA - MATO GROSSO\
    2026
  ]
]

#pagebreak()

// ==============================================================================
// FOLHA DE ROSTO E FICHA CATALOGRÁFICA
// ==============================================================================
#align(center)[
  #text(size: 12pt, weight: "bold")[RODRIGO RIBEIRO GONÇALVES]

  #v(3.0cm)
  #text(size: 15pt, weight: "bold", fill: rgb("#0F172A"))[
    MANUAL DO ADMINISTRADOR:\
    PUBLICAÇÃO DE IMÓVEIS E PRODUÇÃO DE VÍDEO TOURS COM INTELIGÊNCIA ARTIFICIAL
  ]

  #v(1.8cm)
  #align(right)[
    #box(width: 58%, [
      #set par(justify: true, leading: 0.65em, first-line-indent: 0cm)
      #text(size: 10pt, fill: rgb("#334155"))[
        Manual técnico e prático de procedimentos operacionais padrão (POP), elaborado para a administração da Guimarães Imóveis e operadores do Kytto ERP. Abrange todo o fluxo de inclusão de casas novas no acervo, parametrização de valores e taxas de Tangará da Serra, curadoria de fotografias em alta resolução, sincronização com portais nacionais e renderização de vídeo tours narrados por IA.
      ]\
      #v(0.6em)
      #text(size: 10pt, weight: "bold", fill: rgb("#0F172A"))[
        Gestor Responsável: Rodrigo Ribeiro Gonçalves\
        Supervisão: Diretoria de TI & Conselho Operacional\
        Registro Imobiliário: CRECI J 6949 - MT
      ]
    ])
  ]

  #v(5.0cm)
  #text(size: 11pt, weight: "bold")[
    TANGARÁ DA SERRA - MT\
    2026
  ]
]

#pagebreak()

// ==============================================================================
// SUMÁRIO AUTOMATIZADO
// ==============================================================================
#align(center)[
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[SUMÁRIO GERAL]
]
#v(1.0em)
#outline(title: none, depth: 3, indent: 1.25cm)

#pagebreak()

// ==============================================================================
// CONTEÚDO TEXTUAL
// ==============================================================================

= APRESENTAÇÃO E OBJETIVO DESTE MANUAL

Este manual destina-se aos administradores da Guimarães Imóveis e operadores credenciados da plataforma Kytto ERP. Seu objetivo principal é fornecer um roteiro claro, sistemático e livre de ambiguidades para duas das rotinas comerciais mais importantes da empresa:
+ *Publicação Completa de uma Guimarães no Acervo:* Cadastro minucioso da propriedade, precificação, dados de localização em Tangará da Serra, documentação jurídica, curadoria fotográfica e distribuição simultânea no portal oficial e nos canais integrados (ZAP Imóveis, VivaReal, Imovelweb e Catálogo do WhatsApp Business).
+ *Produção de Vídeo Tour com Inteligência Artificial a partir das Fotos:* Transformação das fotografias estáticas do imóvel em um filme cinematográfico com movimentos suaves de câmera (efeito Ken Burns), roteiro comercial persuasivo e locução em português brasileiro (pt-BR) com sincronia labial e áudio otimizado para redes sociais e WhatsApp.

O cumprimento rigoroso dos procedimentos aqui descritos assegura a integridade dos dados cadastrais, reduz o tempo de publicação de horas para minutos e maximiza a taxa de conversão de clientes potenciais.

#v(1.0em)

= PARTE I: PUBLICAÇÃO DE UMA GUIMARÃES PASSO A PASSO

A publicação de um imóvel exige a execução ordenada de seis etapas no painel administrativo, garantindo que o anúncio seja aprovado nos motores de busca (SEO) e validado pelos portais imobiliários parceiros sem rejeições de formato.

#figure(
  image("assets/admin_01_acervo_lista.png", width: 85%),
  caption: [Visão Geral do Acervo de Imóveis no Painel Administrativo.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel da Imobiliária Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis")

== Passo 1: Autenticação e Abertura do Formulário de Cadastro

+ Acesse o endereço oficial do painel de equipe em `https://guimaraes.kytto.com.br/painel/entrar` ou acesse diretamente o link de novo cadastro.
+ Insira suas credenciais corporativas (Usuário Administrativo e Senha). Caso utilize chave de acesso física ou biométrica, clique em *Entrar com Passkey*.
+ No menu lateral esquerdo (sidebar), clique no item *Cadastrar novo imóvel* (`/painel/imoveis/novo`) ou, se preferir, acesse a listagem geral em *Acervo de Imóveis* e pressione o botão azul superior *+ Cadastrar Novo Imóvel*.

#figure(
  image("assets/admin_02_anuncio_preenchido.png", width: 85%),
  caption: [Aba 1 (Anúncio & Dados Gerais) Preenchida com Título, Valores, Descrição e Checkboxes Comerciais.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Cadastro de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

== Passo 2: Aba 1 - Anúncio & Dados Gerais

A primeira aba concentra as informações vitais que alimentam os algoritmos de busca e a atratividade do anúncio público:

#table(
  columns: (130pt, 1fr),
  align: (left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Campo Cadastral]],
  [#text(fill: white, weight: "bold")[Instruções de Preenchimento e Padrão Obrigatório]],
  [*Proprietário Vinculado*], [Digite as primeiras letras do nome ou CPF do titular. O sistema efetua busca em tempo real na base de contatos. A vinculação assegura prestação de contas automatizada e repasse financeiro.],
  [*Data de Captação & Corretor*], [Informe a data em que o imóvel ingressou formalmente na carteira e selecione o corretor responsável pelo atendimento e exclusividade.],
  [*Tipo do Imóvel*], [Selecione obrigatoriamente a opção *Casa* (ou Casa Térrea / Sobrado / Casa em Condomínio Fechado).],
  [*Finalidade Comercial*], [Marque *Venda* (ou *Aluguel*, ou ambas se aplicável).],
  [*Título do Anúncio*], [Elabore um título comercial atrativo entre 40 e 80 caracteres. Exemplo recomendado: *Casa Alto Padrão com 3 Suítes e Piscina Aquecida no Jardim Europa*. Evite títulos genéricos.],
  [*Descrição Completa*], [Redija um texto persuasivo e detalhado, estruturado em: Apresentação inicial, Ambientes sociais, Suítes e área íntima, Espaço de lazer e Diferenciais de localização em Tangará da Serra.],
  [*Valores Financeiros*], [Preencha o *Preço de Venda (R\$)* com o valor acordado em contrato. Se houver taxa de condomínio ou taxa de rateio, preencha *Condomínio Mensal*. Preencha também o *IPTU Anual*.],
  [*Checkboxes Comerciais*], [Assinale as opções pertinentes: *Aceita Financiamento* (habilita simulação bancária imediata com Sicredi, Caixa e Sicoob), *Aceita Permuta*, *Minha Casa Minha Vida* e *Destaque no Site*.]
)

#v(0.6em)
#dica_pro("Recomendação de SEO para Tangará da Serra", "Sempre cite o nome oficial do bairro na descrição (ex: Jardim Europa, Tarumã, Tangará II, Monte Líbano, Centro) e a proximidade de referências urbanas conhecidas (como Bosque Municipal, faculdades, supermercados ou avenidas principais). Isso eleva em até 4 vezes o ranqueamento orgânico da página no Google.")

== Passo 3: Aba 2 - Proprietários, Documentos & Arquivos (Aba Única)

Esta seção garante a conformidade jurídica da imobiliária perante a Lei do Inquilinato e o Código Civil:
+ *Matrícula e Cartório:* Registre o número da matrícula imobiliária e o ofício competente de Tangará da Serra (1º ou 2º Serviço Registral).
+ *Inscrição Cadastral Municipal (IPTU):* Número do cadastro imobiliário na Prefeitura Municipal para fins tributários.
+ *Upload do Contrato de Captação e Exclusividade:* Anexe o PDF do contrato assinado pelo proprietário com a comissão estipulada (padrão 6% em Tangará da Serra).
+ *Certidão Negativa de Ônus:* Anexo do arquivo comprobatório de que o imóvel encontra-se desembaraçado de hipotecas ou penhoras judiciais.

== Passo 4: Aba 3 - Fotos & Vídeos (Curadoria de Alta Resolução)

A qualidade das imagens é o fator número um de decisão do comprador na internet. O sistema suporta fotos em ultra resolução com redimensionamento inteligente pelo servidor.

#figure(
  image("assets/admin_03_galeria_fotos_completa.png", width: 85%),
  caption: [Aba 3 (Fotos & Vídeos) com Galeria das 6 Fotografias Reais e Controles de Reordenação.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Edição de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

+ *Regras de Fotografias:*
  - Recomenda-se entre 12 e 25 fotos de qualidade profissional por casa;
  - Resolução mínima recomendada: 1920x1080 pixels (Full HD), na orientação horizontal (16:9);
  - As fotos devem ser tiradas de preferência em dias ensolarados, com janelas abertas e iluminação natural abundante.
+ *Inclusão das Imagens:*
  - Clique no campo *URL da Foto* para incluir links externos de CDN ou utilize o botão de upload do seu computador/smartphone;
  - O sistema gera miniaturas instantâneas de cada imagem adicionada.
+ *Definição da Foto de Capa:*
  - *Regra fundamental da plataforma:* A PRIMEIRA FOTO da listagem é obrigatoriamente a foto de capa que aparecerá nas buscas do site, nos portais imobiliários e nos cards de WhatsApp;
  - Utilize as setas de reordenação (Subir/Descer) para posicionar a foto mais imponente da fachada no topo da lista;
  - *Sequência visual ideal recomendada:*
    1. Fachada diurna ou crepúsculo com iluminação cênica (Foto de Capa);
    2. Sala de Estar / Living com pé-direito duplo;
    3. Cozinha e Espaço Gourmet integrado;
    4. Piscina e quintal de lazer;
    5. Suíte master com closet;
    6. Banheiro da suíte;
    7. Quartos e demi-suítes;
    8. Garagem coberta e detalhes de acabamento.

== Passo 5: Aba 4 - Ficha Técnica por Ambientes

Nesta aba o administrador parametriza as características estruturais da casa:
- *Metragens:* Área Construída útil (em metros quadrados) e Área Total do Terreno (ex.: terreno 12x30 = 360m²);
- *Cômodos:* Quantidade de Dormitórios, Suítes, Banheiros e Vagas de Garagem (cobertas e descobertas);
- *Comodidades Especiais:* Piscina aquecida, energia solar fotovoltaica, poço artesiano, climatização em todos os quartos, esquadrias em alumínio, porcelanato de grande formato e sistema de segurança com cerca elétrica e câmeras.

#figure(
  image("assets/admin_04_ficha_ambientes.png", width: 85%),
  caption: [Aba 4 (Ficha Técnica por Ambientes) para Parametrização Estrutural da Casa.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Painel de Edição de Imóveis (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/painel/imoveis/novo")

== Passo 6: Publicação e Distribuição Simultânea nos Portais

Após preencher as 4 abas:
+ Clique no botão azul no topo da página: *Salvar Alterações*. O sistema validará se todos os campos obrigatórios estão íntegros e emitirá o aviso de sucesso: *"Imóvel cadastrado com sucesso"*;
+ No seletor de status, altere o status de *Rascunho* para *Ativo / Publicado*;
+ O conector de sincronização automática distribui instantaneamente o anúncio para:
  - *Portal Oficial Guimarães Imóveis (`guimaraes.kytto.com.br`)*;
  - *ZAP Imóveis & VivaReal (via Feed XML VRSync)*;
  - *Imovelweb & Chaves na Mão*;
  - *Catálogo WhatsApp Business da Imobiliária*.

== Passo 7: Como Editar Anúncios Existentes e Gestão do Ciclo de Vida

Ao longo do período de captação e venda, anúncios publicados frequentemente demandam ajustes de preço de venda, atualização de fotos, inclusão de novas comodidades ou alteração de status operacional.

+ *Localização Rápida no Acervo:* Acesse `https://guimaraes.kytto.com.br/painel/imoveis`. Utilize o campo de busca digitando o código do imóvel (ex.: `CA2660`), o nome do condomínio ou o nome do proprietário.
+ *Abertura do Editor:* Na linha correspondente da tabela de resultados, clique no botão azul *Editar*. O sistema carregará todas as 4 abas já preenchidas com os dados salvos no banco.
+ *Gestão do Ciclo de Vida e Mudança de Status:* O administrador pode alternar o imóvel entre cinco status estratégicos:
  - *Ativo / Publicado:* O imóvel é exibido no portal público e sincronizado em tempo real com ZAP Imóveis, VivaReal e Imovelweb;
  - *Em Captação / Rascunho:* Visível apenas internamente para a equipe da Guimarães;
  - *Reservado:* Imóvel com proposta aceita ou contrato em confecção jurídica (bloqueia novas visitas simultâneas);
  - *Vendido / Alugado:* Negociação concluída com êxito. O anúncio sai da vitrine pública e permanece no histórico para emissão de relatórios de desempenho e cálculo de comissão;
  - *Suspenso:* Propriedade temporariamente indisponível por decisão do proprietário.
+ *Reajuste de Valores e Histórico:* Ao alterar o valor de venda ou aluguel, o sistema registra automaticamente o histórico temporal da mudança, permitindo à diretoria auditar a evolução da precificação no mercado de Tangará da Serra.

== Passo 8: Técnicas de Copywriting e Como Melhorar Descrições de Imóveis

A descrição textual é o principal instrumento de persuasão e conexão emocional com o comprador antes da visita física. Textos genéricos e burocráticos reduzem drasticamente o interesse. A plataforma Kytto recomenda a aplicação da estrutura clássica do método *AIDA* (Atenção, Interesse, Desejo e Ação):

#table(
  columns: (110pt, 1fr, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Bloco Textual]],
  [#text(fill: white, weight: "bold")[Descrição Burocrática (Evitar)]],
  [#text(fill: white, weight: "bold")[Descrição Aprimorada Guimarães (Padrão Ouro)]],
  [*Gancho de Abertura (Atenção)*], ["Casa com 3 quartos à venda no Jardim Europa."], ["Espetacular residência contemporânea no Jardim Europa: o encontro perfeito entre sofisticação, conforto térmico e exclusividade em Tangará da Serra."],
  [*Área Social & Convivência (Interesse)*], ["Sala de estar, copa e cozinha com balcão."], ["Living imponente com pé-direito duplo de 4,5 metros, proporcionando iluminação natural cênica e ventilação cruzada. Espaço gourmet perfeitamente integrado à cozinha, com ilha em quartzo e churrasqueira a carvão."],
  [*Área Íntima (Desejo)*], ["Tem 3 quartos sendo 1 suíte."], ["Ala privativa com 3 suítes plenas climatizadas, com destaque para a suíte master com closet generoso e sala de banho com duas cubas e acabamentos de alto padrão."],
  [*Lazer & Conforto (Desejo)*], ["Quintal com piscina e garagem."], ["Refúgio de lazer particular: piscina aquecida com hidromassagem, iluminação noturna em LED e paisagismo tropical com irrigação automatizada. Garagem coberta para até 4 veículos."],
  [*Sustentabilidade & Economia*], ["Tem placas solares."], ["Eficiência energética de ponta: usina solar fotovoltaica já homologada, poço artesiano privativo e esquadrias de alumínio linha Gold com isolamento acústico."],
  [*Chamada para Ação (Ação)*], ["Ligar para o corretor."], ["Agende agora mesmo sua visita exclusiva com a nossa equipe de corretores credenciados e descubra o seu próximo capítulo no melhor endereço da cidade."]
)

#v(0.6em)
#dica_pro("Gatilhos Mentais Recomendados", "Utilize palavras que ativem sensações de segurança, privacidade e valorização patrimonial: 'conceito aberto', 'arquitetura atemporal', 'iluminação cênica', 'segurança reforçada' e 'condições facilitadas para produtores rurais (safra/safrinha)'.")

#v(1.0em)

= PARTE II: PRODUÇÃO DO VÍDEO TOUR COM IA A PARTIR DAS FOTOS

Com a Guimarães cadastrada e as fotos de alta resolução salvas no sistema, o administrador não precisa contratar produtoras de vídeo externas para ter um material cinematográfico de alto padrão. O *Estúdio de Vídeos com IA* da plataforma Kytto cria automaticamente um filme profissional narrado em menos de 2 minutos.

#figure(
  image("assets/admin_05_estudio_videos_player.png", width: 85%),
  caption: [Estúdio de Vídeos com IA: Roteiro Narrado, Player Vertical 9:16 e Botões de Exportação.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo EstudioVideos Kytto Suite (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== Passo 1: Acesso ao Estúdio e Seleção do Imóvel

+ Acesse a plataforma no menu de ferramentas em *Estúdio de Vídeos* (`https://guimaraes.kytto.com.br/plataforma/estudio-videos`);
+ No campo superior *Projeto Compartilhado*, abra o menu suspenso e selecione a casa recém-cadastrada (ou clique diretamente no botão *Criar Vídeo Tour* na própria ficha de edição do imóvel);
+ O sistema carregará automaticamente todas as fotos cadastradas no acervo e montará a estrutura inicial de cenas.

== Passo 2: Geração de Roteiro Narrativo com Inteligência Artificial

A inteligência artificial processa os dados cadastrais da casa (bairro em Tangará da Serra, metragem, número de suítes, piscina e comodidades) e sintetiza um roteiro comercial cativante.

#table(
  columns: (120pt, 1fr),
  align: (left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Trecho do Roteiro]],
  [#text(fill: white, weight: "bold")[Exemplo Gerado pelo Motor de IA]],
  [*Abertura (Cena 1)*], ["Bem-vindo à sua nova história em Tangará da Serra. Apresentamos esta magnífica residência contemporânea no Jardim Europa..."],
  [*Área Social (Cena 2)*], ["Um living imponente com pé-direito duplo, integração perfeita com a cozinha gourmet e acabamentos de altíssimo padrão..."],
  [*Área Íntima (Cena 3)*], ["Na área privativa, o conforto absoluto de três suítes espaçosas, com destaque para a suíte master com closet e hidromassagem..."],
  [*Lazer (Cena 4)*], ["Para celebrar os melhores momentos com a família, uma área externa completa com piscina aquecida e espaço zen..."],
  [*Chamada Final (CTA)*], ["Agende sua visita exclusiva com a equipe da Guimarães Imóveis. Do projeto à chave na mão: seu sonho construído com quem entende de realizar."]
)

#v(0.6em)
#aviso_admin("Edição Manual do Roteiro", "O administrador pode editar qualquer palavra do texto na caixa de edição caso deseje incluir condições comerciais temporárias, como 'Aceita plano safra de soja/milho' ou 'Condições especiais de entrada facilitada'.")

== Passo 3: Escolha da Voz da Locução (pt-BR)

O motor conta com vozes neurais brasileiras de alta expressividade, desenvolvidas para o mercado imobiliário:
- *Mariana (Voz Feminina Suave):* Dicção clara, tom sofisticado e acolhedor, ideal para casas familiares e condomínios fechados;
- *Carlos (Voz Masculina Firme):* Tom seguro, institucional e imponente, recomendado para imóveis de altíssimo padrão e chácaras de lazer;
- *Ritmo e Entonação:* A locução respeita pausas estratégicas a cada transição de cômodo, transmitindo calma e prestígio ao comprador.

#figure(
  image("assets/admin_06_direcao_filme.png", width: 85%),
  caption: [Direção do Filme no Estúdio: Modos de Produção, Efeitos Laser Neon 3D e Exportação MP4.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Módulo EstudioVideos Kytto Suite (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== Passo 4: Efeitos Cinematográficos e Trilha Sonora

Ao acionar a renderização, o motor aplica algoritmos avançados de vídeo:
+ *Movimento Ken Burns Automatizado:* As fotografias estáticas ganham vida com movimentos lentos e fluidos de aproximação (*zoom in*) em detalhes arquitetônicos e recuo (*pan out*) em cômodos amplos;
+ *Trilha Sonora Elegante de Fundo:* A plataforma aplica música instrumental de lounge ou neoclássica suave, equipada com o recurso de *Auto-Ducking* (o volume da música baixa automaticamente para 15% enquanto a voz fala e sobe elegantemente nos intervalos);
+ *Legendas Sincronizadas (Closed Caption):* O sistema sobrepõe legendas automáticas em destaque amarelo e branco no terço inferior da tela, garantindo que usuários que assistem ao vídeo no WhatsApp ou Instagram no modo mudo compreendam 100% da mensagem.

== Passo 5: Renderização e Exportação em 1 Toque

+ Clique no botão verde com raio: *⚡ Criação Autônoma Completa*;
+ O cluster de renderização processará os fotogramas em alta resolução (1080p Full HD a 60 fps) em cerca de 45 a 90 segundos;
+ Após a conclusão, a barra exibe o badge verde: *APROVADO PARA PUBLICAR (Duração média: 57 segundos)*;
+ O administrador dispõe das seguintes opções de download e distribuição imediata:
  - *Compartilhar no WhatsApp:* Inicia o envio direto do vídeo comprimido para clientes em atendimento;
  - *Baixar MP4 (Full HD):* Salva o arquivo de vídeo original no computador ou celular;
  - *QR Code do Tour:* Gera o código dinâmico pronto para ser incorporado na placa física de fachada;
  - *Baixar Pacote Completo (ZIP):* Baixa o vídeo nos dois formatos (16:9 horizontal para computadores/YouTube e 9:16 vertical para Instagram Reels, Stories e TikTok).

#v(1.0em)

= PARTE III: MATRIZ DE RESOLUÇÃO DE PROBLEMAS OPERACIONAIS

#table(
  columns: (130pt, 1fr, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Ocorrência / Sintoma]],
  [#text(fill: white, weight: "bold")[Causa Provável]],
  [#text(fill: white, weight: "bold")[Ação Corretiva do Administrador]],
  [*Foto rejeitada ou distorcida*], [Arquivo em resolução vertical (Stories) ou formato não suportado (ex.: HEIC do iPhone sem conversão).], [Converta as fotos para JPEG ou WebP em orientação paisagem (16:9, mínimo 1920x1080) antes de fazer o envio.],
  [*O vídeo tour ficou muito acelerado*], [Roteiro de texto muito longo para poucas fotos cadastradas (tempo por cena inferior a 2,5 segundos).], [Adicione mais fotografias de ambientes ou reduza o texto da locução para manter média de 4 a 5 segundos por foto.],
  [*Erro ao publicar nos portais*], [Falta de preenchimento de campos obrigatórios de condomínio, bairro ou metragem construída.], [Acesse a aba 1 e 4 e complete todos os campos estruturais antes de mudar o status para 'Ativo'.],
  [*Áudio sem sincronia com a cena*], [Nome do cômodo não correspondente à ordem da fotografia na timeline do estúdio.], [Reordene as fotos no estúdio usando as setas 'Subir/Descer' para que a narração coincida exatamente com o ambiente exibido.]
)

#v(1.5em)

= CONSIDERAÇÕES FINAIS E CANAIS DE SUPORTE

Este manual consolida a autonomia operacional do administrador da Guimarães Imóveis. Seguindo as diretrizes aqui expostas, a imobiliária mantém o padrão de excelência de Tangará da Serra, proporcionando aos proprietários máxima valorização dos seus bens e aos compradores uma experiência visual envolvente e transparente.

Para esclarecimento de dúvidas técnicas ou solicitações de customização na plataforma Kytto ERP:
- *Suporte Técnico da Plataforma:* Diretoria de Tecnologia e Operações Guimarães & Kytto;
- *Ambiente de Produção Homologado:* `https://guimaraes.kytto.com.br`;
- *Plantão de Atendimento Interno:* Suporte via WhatsApp Corporativo.

#v(2.0cm)
#align(center)[
  #text(weight: "bold")[Rodrigo Ribeiro Gonçalves]\
  #text(size: 9.5pt, fill: rgb("#64748B"))[Diretoria de Tecnologia, Gestão e Operações • CRECI J 6949 • Tangará da Serra - MT]
]
