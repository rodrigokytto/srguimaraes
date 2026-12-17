#set document(
  title: "Manual Operacional: Estúdio de Vídeos com IA - Produção Cinematográfica a partir de Plantas, Projetos 3D (SketchUp) e Fotos",
  author: "Rodrigo Ribeiro Gonçalves - Diretoria de Tecnologia e Operações",
  date: datetime(year: 2026, month: 11, day: 26),
)

// Configuração de Página Padrão ABNT NBR 14724
#set page(
  paper: "a4",
  margin: (top: 3.0cm, left: 3.0cm, bottom: 2.0cm, right: 2.0cm),
  header: context {
    let page_num = counter(page).get().first()
    if page_num >= 4 {
      align(right, text(size: 8.5pt, fill: rgb("#64748B"), font: "Liberation Sans")[
        *GUIMARÃES & KYTTO ERP* | Estúdio de Vídeos com IA #h(1fr) #page_num
      ])
    }
  },
  footer: context {
    let page_num = counter(page).get().first()
    if page_num >= 4 {
      align(center, text(size: 8.5pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
        Construtora e Imobiliária Guimarães • CRECI J 6949 • Tangará da Serra - MT
      ])
    }
  }
)

#set text(
  font: "Liberation Sans",
  size: 10.5pt,
  lang: "pt",
  region: "BR",
  fill: rgb("#1E293B"),
)

#set par(
  justify: true,
  leading: 0.75em,
  first-line-indent: 1.25cm,
)

// Caixas e componentes visuais padronizados
#let dica_pro(titulo, corpo) = {
  v(0.6em)
  rect(
    width: 100%,
    fill: rgb("#F0FDF4"),
    stroke: (left: 4pt + rgb("#16A34A")),
    radius: (right: 4pt),
    inset: 10pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#15803D"), size: 10pt)[💡 Dica Pro: #titulo]\
    #v(0.25em)
    #text(fill: rgb("#1E293B"), size: 9.5pt)[#corpo]
  ]
  v(0.6em)
}

#let alerta_compliance(titulo, corpo) = {
  v(0.6em)
  rect(
    width: 100%,
    fill: rgb("#FEF2F2"),
    stroke: (left: 4pt + rgb("#DC2626")),
    radius: (right: 4pt),
    inset: 10pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#B91C1C"), size: 10pt)[⚠️ Conformidade & Engenharia: #titulo]\
    #v(0.25em)
    #text(fill: rgb("#1E293B"), size: 9.5pt)[#corpo]
  ]
  v(0.6em)
}

#let botao_interface(cor, rotulo) = {
  box(
    fill: cor,
    radius: 3pt,
    inset: (x: 6pt, y: 3pt),
    baseline: -2pt,
  )[#text(fill: white, weight: "bold", size: 8.5pt)[#rotulo]]
}

#let link_acesso(url) = {
  align(center)[
    #rect(fill: rgb("#EFF6FF"), stroke: 0.5pt + rgb("#3B82F6"), radius: 4pt, inset: (x: 10pt, y: 5pt))[
      #text(size: 9pt, fill: rgb("#1D4ED8"), weight: "bold")[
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
  
  #v(2.2cm)
  
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[
    CONSTRUTORA GUIMARÃES & KYTTO ERP\
    DIRETORIA DE TECNOLOGIA, ENGENHARIA E OPERAÇÕES
  ]
  
  #v(2.2cm)
  
  #text(size: 18pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL DE PRODUÇÃO AUDIOVISUAL COM IA:\
    VÍDEOS CINEMATOGRÁFICOS A PARTIR DE PLANTAS, MODELOS 3D SKETCHUP E FOTOGRAFIAS
  ]
  
  #v(0.8cm)
  
  #text(size: 11.5pt, fill: rgb("#475569"), style: "italic")[
    Guia Completo e Detalhado: Efeitos Visuais, Vozes Neurais (pt-BR), Etiquetas em Motion Graphics, Roteirização e Publicação no Site, Instagram e WhatsApp
  ]
  
  #v(3.8cm)
  
  #text(size: 11pt, weight: "bold", fill: rgb("#334155"))[
    TANGARÁ DA SERRA - MT\
    NOVEMBRO / 2026
  ]
]

#pagebreak()

// -------------------------------------------------------------
// FOLHA DE ROSTO E FICHA TÉCNICA
// -------------------------------------------------------------
#align(center)[
  #text(size: 13pt, weight: "bold")[RODRIGO RIBEIRO GONÇALVES]
  
  #v(2.5cm)
  
  #text(size: 15pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL DE PRODUÇÃO AUDIOVISUAL COM IA:\
    VÍDEOS CINEMATOGRÁFICOS A PARTIR DE PLANTAS, MODELOS 3D SKETCHUP E FOTOGRAFIAS
  ]
  
  #v(1.8cm)
  
  #align(right)[
    #block(width: 65%)[
      #set par(justify: true, first-line-indent: 0cm)
      #text(size: 9.5pt, fill: rgb("#334155"))[
        Documento normativo e manual operacional elaborado para orientar corretores, arquitetos, engenheiros e gestores da Construtora e Imobiliária Guimarães & Kytto ERP na produção autônoma de filmes publicitários imobiliários. Abrange a importação de modelos SketchUp (.SKP) e plantas (PDF/DWG), aplicação de efeitos visuais cênicos (Laser VFX, Sunset, Biofilia), configuração de vozes neurais brasileiras com sotaque de Mato Grosso, inserção de etiquetas dinâmicas de metragem e o fluxo completo de publicação multicanal no portal web, Instagram (Reels/Feed) e WhatsApp.
      ]
    ]
  ]
  
  #v(3.0cm)
  
  #text(size: 10pt, weight: "bold")[TANGARÁ DA SERRA - MT\
  2026]
]

#pagebreak()

// -------------------------------------------------------------
// SUMÁRIO E CONTROLE DE VERSÕES
// -------------------------------------------------------------
#text(size: 15pt, weight: "bold", fill: rgb("#0F172A"))[Controle de Versões e Homologação]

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
  [1.0], [26/11/2026], [Rodrigo Ribeiro Gonçalves], [Lançamento do motor 3D SketchUp, plantas baixas e fotos com IA.],
  [2.0], [26/11/2026], [Rodrigo Ribeiro Gonçalves], [Detalhamento completo: efeitos especiais, vozes neurais pt-BR, etiquetas em motion graphics e publicação passo a passo no site, Instagram e WhatsApp.],
)

#v(0.8em)
#outline(
  title: [Sumário Geral],
  indent: auto,
  depth: 3,
)

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 1: INTRODUÇÃO E ARQUITETURA DO ESTÚDIO
// -------------------------------------------------------------
= 1. INTRODUÇÃO E ARQUITETURA DO ESTÚDIO DE VÍDEOS COM IA

O mercado imobiliário e da construção civil de alto padrão em Tangará da Serra e no estado de Mato Grosso exige instrumentos visuais de alto impacto comercial e rigoroso controle técnico de engenharia. A plataforma *Guimarães & Kytto ERP* desenvolveu o *Estúdio de Vídeos com Inteligência Artificial*, uma solução unificada que transforma arquivos nativos de projetos arquitetônicos (.SKP do SketchUp, DWG, PDF de plantas humanizadas) e fotografias de canteiro em filmes cinematográficos prontos para publicação em redes sociais e TVs corporativas.

#figure(
  image("assets/video3d_01_painel_sketchup.png", width: 78%),
  caption: [Painel Principal do Estúdio de Vídeo 3D SketchUp & Canteiro da Construtora Guimarães.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/sketchup-video-obras")

== 1.1. Onde Ficam Localizados os Dois Módulos no Sistema

O usuário dispõe de dois estúdios integrados acessíveis no menu lateral da plataforma:
1. *Estúdio Geral de Produção Audiovisual com IA:* No link `https://guimaraes.kytto.com.br/plataforma/estudio-videos`. Este é o estúdio de marketing e criação completo, onde se realizam a curadoria de fotos, o upload de plantas baixas em PDF, a edição do roteiro cena por cena, a seleção das vozes neurais e a publicação multicanal;
2. *Estúdio de Vídeo 3D SketchUp & Canteiro da Construtora:* No link `https://guimaraes.kytto.com.br/plataforma/sketchup-video-obras`. Este é o módulo voltado à engenharia, focado na leitura de arquivos brutos `.skp`, cálculo de cubagem, índices SINAPI/CUB-MT e simulação tributária DIFAL SEFAZ-MT.

#alerta_compliance("Conformidade com Normas da Construção Civil", "Todos os vídeos gerados a partir de projetos estruturais incorporam metadados auditáveis vinculados às normas ABNT NBR 15575 (Desempenho Térmico e Acústico de Edificações), NBR 7212 (Concreto Dosado em Central) e NBR 6118 (Dimensionamento de Concreto Armado). É proibida a alteração de cotas estruturais na esteira de marketing sem anuência do engenheiro responsável.")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 2: PRODUÇÃO A PARTIR DE SKETCHUP (.SKP) E PLANTAS
// -------------------------------------------------------------
= 2. FLUXO DE PRODUÇÃO A PARTIR DE PROJETOS SKETCHUP (.SKP) E PLANTAS BAIXAS

O arquivo do SketchUp (.SKP) e as plantas baixas em PDF ou DWG representam o ponto de partida para qualquer lançamento imobiliário na planta.

#figure(
  image("assets/video3d_04_modal_importar_skp.png", width: 68%),
  caption: [Modal de Importação de Arquivos SketchUp (.SKP) e Projetos CAD com Análise Automática de Câmeras.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Guimarães & Kytto ERP (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/sketchup-video-obras")

== 2.1. Como Importar o Arquivo .SKP no Sistema
1. Acesse o Estúdio de Vídeos (`/plataforma/estudio-videos` ou `/plataforma/sketchup-video-obras`);
2. Clique no botão azul #botao_interface(rgb("#2563eb"), "+ Importar Projeto SketchUp / CAD (.skp)");
3. No modal que se abre, digite o *Nome da Obra / Empreendimento* (ex.: "Residencial Tarumã Prime Bloco B");
4. Arraste o arquivo `.skp` para a área pontilhada (*drag and drop*) ou clique para selecionar do seu computador (arquivos até 40 MB são processados instantaneamente pelo Web Worker local `OpenSKP`);
5. Clique no botão azul #botao_interface(rgb("#2563eb"), "Processar & Adicionar ao Estúdio"). O sistema extrairá automaticamente a malha 3D, texturas e todas as cenas salvas pelo arquiteto.

== 2.2. Como Produzir a Partir de Plantas Arquitetônicas (PDF / DWG)
Para projetos onde ainda não existe o modelo 3D modelado:
1. Na seção *Referências do projeto*, localize o card verde com o ícone de documento: *Evoluir Estudo Arquitetônico (PDF / Anexo)*;
2. Clique no botão verde #botao_interface(rgb("#0e6b57"), "Selecionar Anexo & Gerar Tudo");
3. Selecione o arquivo em PDF ou DWG da planta humanizada;
4. O algoritmo de visão computacional da Kytto detecta as paredes, portas, janelas e cotas dos ambientes, gerando a extrusão tridimensional automática e criando o vídeo com traçado laser em menos de 90 segundos.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 3: CONFIGURAÇÃO DE VOZES NEURAIS E ÁUDIO
// -------------------------------------------------------------
= 3. COMO CONFIGURAR VOZES NEURAIS, LOCUÇÃO E TRILHA SONORA

Um vídeo comercial imobiliário de alta conversão necessita de uma narrativa envolvente e sonorização harmônica. A plataforma Kytto conta com um sintetizador neural com vozes brasileiras de estúdio e calibração regional para Mato Grosso.

#figure(
  image("assets/passo_01_vozes_e_trilha.png", width: 68%),
  caption: [Aba de Configuração de Áudio: Seleção de Voz Neural, Trilha Sonora, Slider de Volume e Roteiro da Locução.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 3.1. Catálogo Oficial de Vozes Neurais Brasileiras (pt-BR)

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

== 3.2. Como Ajustar o Tom e a Velocidade da Locução
- *Tons Disponíveis:* No seletor de tom, escolha entre `Acolhedor` (para famílias), `Elegante` (para alto padrão), `Dinâmico` (para vendas rápidas) ou `Calmo` (para tour contemplativo);
- *Velocidade:* Regulável entre 0.8x e 1.2x. Recomenda-se manter em *1.0x* para preservar a respiração natural da locução.

== 3.3. Como Editar o Roteiro da Locução
Na caixa de texto *Roteiro da locução*, o administrador pode alterar qualquer palavra sugerida pela IA:
- Substitua adjetivos genéricos por referências reais de Tangará da Serra (ex.: "próximo ao Parque da Família", "no melhor quadrante do Jardim Europa");
- O sistema exibe um contador em tempo real de palavras e calcula a minutagem exata (ex.: *115 palavras equivalem a ~53 segundos de fala*).

== 3.4. Configuração da Trilha Sonora e Volume (Auto-Ducking)
No campo *Trilha sonora*, selecione uma das quatro opções:
1. *Trilha instrumental Guimarães:* Trilha orquestral oficial da marca, com cordas e piano acústico;
2. *Trilha instrumental do Estúdio:* Opção contemporânea estilo lounge acústico;
3. *Áudio importado com licença:* Permite o upload de arquivos `.mp3` ou `.wav` fornecidos pela agência de publicidade;
4. *Sem música:* Áudio focado exclusivamente na voz do narrador.

#dica_pro("Slider de Volume da Música e Auto-Ducking", "Mantenha o slider de volume da música entre 15% e 20%. O motor da Kytto aplica a tecnologia de Auto-Ducking: durante a fala do narrador, a música é automaticamente atenuada em -14 dB, subindo suavemente nas transições entre as cenas.")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 4: EDIÇÃO DE CENAS E ETIQUETAS EM MOTION GRAPHICS
// -------------------------------------------------------------
= 4. COMO EDITAR CENAS, ETIQUETAS E BADGES EM MOTION GRAPHICS

A sobreposição de textos comerciais e etiquetas animadas sobre o vídeo (*Motion Graphics*) é crucial para que o espectador assimile as principais métricas do imóvel mesmo assistindo sem áudio.

#figure(
  image("assets/passo_02_roteiro_cenas.png", width: 68%),
  caption: [Aba de Roteiro e Cenas: Ordenação de Tomadas, Ritmo da Cena e Campo de Legenda na Tela (Etiquetas).],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 4.1. Como Ordenar e Trocar as Mídias das Cenas
1. Na régua horizontal de miniaturas, visualize os blocos das cenas (ex.: `01 · 10.6s`, `02 · 10.6s`, `03 · 10.6s`, até `Marca 4s`);
2. Clique na miniatura que deseja editar;
3. Para mudar a ordem de exibição, utilize os botões com as setas para cima #botao_interface(rgb("#475569"), "↑") ou para baixo #botao_interface(rgb("#475569"), "↓");
4. Para substituir a imagem ou ângulo 3D da cena, abra o seletor *Imagem ou clipe* e escolha entre as fotos, perspectivas do SketchUp ou tomadas de drone carregadas no projeto.

== 4.2. Como Inserir e Personalizar as Etiquetas na Tela
No campo *Legenda na tela* de cada cena:
- Digite o rótulo descritivo que aparecerá na parte inferior do vídeo com fundo translúcido escuro;
- *Exemplos de Etiquetas de Alto Impacto:*
  - Na Cena 1 (Fachada): *"Fachada Imponente Contemporânea · Jardim Europa"*;
  - Na Cena 2 (Estar): *"Living Pé-Direito Duplo 4,50m · Iluminação Cênica em LED"*;
  - Na Cena 3 (Gourmet): *"Espaço Gourmet Integrado com Ilha em Quartzo"*;
  - Na Cena 4 (Ala Íntima): *"3 Suítes Plenas Climatizadas · Master com Closet"*;
  - Na Cena 5 (Lazer): *"Piscina Aquecida com Hidromassagem e Cascata"*.

== 4.3. Como Ativar os Badges em Motion Graphics (Selos Automáticos)
Na aba de parâmetros gerais, marque a caixa de seleção:
#rect(fill: rgb("#F8FAFC"), stroke: 0.5pt + rgb("#CBD5E1"), radius: 3pt, inset: (x: 8pt, y: 5pt))[
  ☑ *Exibir badges em Motion Graphics (Localização, Metragem e Cômodos)*
]

Quando ativado, pequenos cartões gráficos elegantes surgem nos cantos superiores do vídeo informando:
- *Metragem Total:* Exibe ícone de fita métrica com a área construída (ex.: `176,90 m²`);
- *Geolocalização:* Exibe ícone de mapa com a cidade e bairro (ex.: `Tangará da Serra · MT`);
- *Selo da Construtora:* Marca d'água da Guimarães Imóveis & Construtora com o número de registro CRECI J 6949.

// -------------------------------------------------------------
// CAPÍTULO 5: APLICAÇÃO DE EFEITOS ESPECIAIS VISUAIS (VFX)
// -------------------------------------------------------------
= 5. COMO APLICAR EFEITOS ESPECIAIS E CÊNICOS (VFX)

O Estúdio da Guimarães possui 5 motores de pós-processamento cinematográfico que elevam o padrão estético das tomadas 3D e fotográficas:

#figure(
  image("assets/multicanal_02_seletor_canais.png", width: 68%),
  caption: [Painel de Efeitos Especiais Visuais: Modulação Laser, Glow, Crepúsculo, Biofilia e Cinema Nobre.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 5.1. Catálogo dos 5 Efeitos Especiais Disponíveis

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

== 5.2. Como Ligar ou Desligar os Efeitos
No bloco *EFEITOS ESPECIAIS*, clique no seletor:
- #botao_interface(rgb("#0284c7"), "✔ Ativado"): Aplica o filtro de renderização escolhido sobre todo o filme;
- #botao_interface(rgb("#334155"), "✖ Desativado (Original)"): Mantém as cores puras e originais do projeto ou foto sem qualquer tratamento de cor adicional.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 6: GUIA COMPLETO DE PUBLICAÇÃO NO SITE, INSTAGRAM E WHATSAPP
// -------------------------------------------------------------
= 6. PASSO A PASSO DA PUBLICAÇÃO: NO SITE, NO INSTAGRAM E NO WHATSAPP

Uma vez configurados os efeitos, o roteiro, a voz neural e as etiquetas, o administrador deve seguir a esteira oficial de homologação e publicação multicanal.

#figure(
  image("assets/multicanal_04_botoes_completos.png", width: 72%),
  caption: [Barra de Ações de Publicação: Gerar Filme, Assistir Vídeo, Compartilhar no WhatsApp e Pacote ZIP.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Guimarães (2026).]]
#link_acesso("https://guimaraes.kytto.com.br/plataforma/estudio-videos")

== 6.1. Como Publicar o Vídeo Diretamente no Anúncio do Site Oficial (`guimaraes.kytto.com.br`)

O portal da imobiliária exibe o vídeo tour na vitrine do imóvel para qualquer comprador na internet:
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

== 6.2. Como Publicar no Instagram (Reels, Feed e Stories)

=== A. Para Instagram Reels (Vídeo Vertical 9:16)
1. No seletor de formatos do player, clique no botão #botao_interface(rgb("#0284c7"), "📱 9:16 Instagram Reels / TikTok");
2. Certifique-se de que a opção *Legendas: Karaoke Dinâmico* está selecionada na aba de áudio;
3. Clique em *Baixar MP4*. O sistema fará o download do arquivo em formato *1080 × 1920 pixels*;
4. Abra o aplicativo do Instagram no celular (ou o Meta Business Suite no computador);
5. Crie um novo Reel, selecione o arquivo baixado e copie a legenda comercial sugerida pelo método AIDA (conforme o Passo 8 do Manual do Administrador);
6. Insira a localização oficial: *Tangará da Serra, Mato Grosso*.

=== B. Para Feed do Instagram e LinkedIn (Quadrado 1:1)
1. Clique no botão #botao_interface(rgb("#0284c7"), "💬 1:1 WhatsApp / Feed");
2. O sistema centraliza a ação no corte quadrado de *1080 × 1080 pixels*, preservando margens para as legendas da rede;
3. Clique em *Baixar MP4* e publique no feed tradicional em formato de post ou primeiro slide de um carrossel.

=== C. Para Stories do Instagram
1. Utilize a versão vertical 9:16 de 15s ou 23s;
2. No Story do Instagram, utilize a ferramenta de figurinha de *Link* inserindo o endereço direto do imóvel (ex.: `https://guimaraes.kytto.com.br/imovel/CA2660`);
3. Adicione a chamada para ação: *"Toque no link para ver a ficha completa e agendar sua visita!"*.

== 6.3. Como Publicar e Enviar no WhatsApp (Conversa Direta, Fila e Status)

=== A. Envio 1 a 1 para o Cliente (Instantâneo sem Download)
1. Na tela do estúdio, clique no botão branco: #botao_interface(rgb("#ffffff"), [📲 #text(fill: rgb("#0284c7"))[Compartilhar no WhatsApp]]);
2. O navegador abrirá o WhatsApp Web ou o app no celular com uma mensagem pré-formatada contendo:
   - Título do imóvel e metragem;
   - Bairro e cidade em Tangará da Serra;
   - Link de streaming público de alta velocidade (o cliente clica e assiste imediatamente sem precisar de senha);
3. Digite o nome do contato ou selecione a conversa do lead e clique em enviar.

=== B. Envio do Arquivo MP4 Anexo na Conversa
1. Clique no botão #botao_interface(rgb("#475569"), "📥 Baixar 57s") ou selecione o perfil de *WhatsApp Ágil (23s)*;
2. O arquivo gerado terá entre 6 MB e 12 MB (muito abaixo do teto de 16 MB do WhatsApp);
3. No WhatsApp, clique no ícone de clipe > *Fotos e Vídeos* e envie o arquivo. O vídeo será reproduzido com preview nativo no chat do cliente.

=== C. Postagem no WhatsApp Status da Imobiliária
1. Transfira o arquivo de 23s para o celular do plantonista;
2. Abra a aba *Atualizações / Status* do WhatsApp Business;
3. Selecione o vídeo vertical 9:16 e adicione o texto: *"Novo imóvel disponível em Tangará da Serra! Chame aqui para visitar"*.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 7: MATRIZ DE RESOLUÇÃO DE PROBLEMAS E CHECKLIST FINAL
// -------------------------------------------------------------
= 7. MATRIZ DE RESOLUÇÃO DE PROBLEMAS E CHECKLIST DE QUALIDADE

Antes de autorizar a veiculação pública do vídeo nos portais e redes sociais, o responsável técnico deve checar a matriz de conformidade:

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
  [*Vídeo pesado demais para envio no WhatsApp*], [Exportação feita no perfil horizontal 4K com bitrate superior a 9 Mbps.], [Selecione o perfil "WhatsApp · 23s" ou "1:1 WhatsApp/Feed", que gera arquivo comprimido em H.264 com menos de 15 MB.]
)

#v(0.8em)

== 7.1. Checklist de Homologação Final (Critérios de Aceite Obrigatórios)

- [ ] Câmeras e tomadas destacam os pontos nobres do imóvel sem cortes indesejados de teto ou piso;
- [ ] Especificações técnicas (metragem, dormitórios, suítes e vagas) conferem rigorosamente com a certidão de matrícula e projeto aprovado na Prefeitura de Tangará da Serra;
- [ ] Pronúncia dos bairros (Jardim Europa, Buritis, Tarumã) e nomes de ruas soa natural e límpida na voz neural;
- [ ] Etiquetas de metragem e badges em Motion Graphics estão legíveis e bem posicionadas;
- [ ] O botão *"Publicar no anúncio"* foi acionado e o vídeo aparece ativo na página do site;
- [ ] O QR Code Tour foi testado com câmera de smartphone físico e abriu a página sem solicitar credenciais de login;
- [ ] Arquivo vertical 9:16 e quadrado 1:1 arquivados na pasta de mídias da equipe comercial.

#v(1.8cm)

#align(center)[
  #line(length: 60%, stroke: 0.5pt + rgb("#94A3B8"))
  #v(0.3em)
  #text(weight: "bold")[RODRIGO RIBEIRO GONÇALVES]\
  #text(size: 9.5pt, fill: rgb("#64748B"))[Diretoria de Tecnologia e Operações · Construtora & Imobiliária Guimarães · Kytto ERP]
]
