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
        *CASA NOVA & KYTTO ERP* | Estúdio de Vídeos com IA #h(1fr) #page_num
      ])
    }
  },
  footer: context {
    let page_num = counter(page).get().first()
    if page_num >= 4 {
      align(center, text(size: 8.5pt, fill: rgb("#94A3B8"), font: "Liberation Sans")[
        Construtora e Imobiliária Casa Nova • CRECI J 6949 • Tangará da Serra - MT
      ])
    }
  }
)

#set text(
  font: "Liberation Sans",
  size: 11pt,
  lang: "pt",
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
    inset: 12pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#15803D"), size: 10.5pt)[💡 Dica Pro: #titulo]\
    #v(0.3em)
    #text(fill: rgb("#1E293B"), size: 10pt)[#corpo]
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
    inset: 12pt,
    outset: 0pt,
  )[
    #text(weight: "bold", fill: rgb("#B91C1C"), size: 10.5pt)[⚠️ Conformidade & Engenharia: #titulo]\
    #v(0.3em)
    #text(fill: rgb("#1E293B"), size: 10pt)[#corpo]
  ]
  v(0.6em)
}

#let link_acesso(url) = {
  align(center)[
    #rect(fill: rgb("#EFF6FF"), stroke: 0.5pt + rgb("#3B82F6"), radius: 4pt, inset: (x: 10pt, y: 6pt))[
      #text(size: 9.5pt, fill: rgb("#1D4ED8"), weight: "bold")[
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
      #image("assets/logo-casanova.png", width: 45%)
    ],
    [
      #image("assets/logo-kytto.svg", width: 40%)
    ]
  )
  
  #v(2.5cm)
  
  #text(size: 13pt, weight: "bold", fill: rgb("#0F172A"))[
    CONSTRUTORA CASA NOVA & KYTTO ERP\
    DIRETORIA DE TECNOLOGIA, ENGENHARIA E OPERAÇÕES
  ]
  
  #v(2.5cm)
  
  #text(size: 19pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL DE PRODUÇÃO AUDIOVISUAL COM IA:\
    VÍDEOS CINEMATOGRÁFICOS A PARTIR DE PLANTAS ARQUITETÔNICAS, MODELOS 3D SKETCHUP E FOTOS
  ]
  
  #v(0.8cm)
  
  #text(size: 12pt, fill: rgb("#475569"), style: "italic")[
    Guia Operacional e Técnico de Renderização 3D, Animação de Obras, Roteirização Neural e Distribuição Multicanal
  ]
  
  #v(4.0cm)
  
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
  
  #v(3.0cm)
  
  #text(size: 16pt, weight: "bold", fill: rgb("#1E40AF"))[
    MANUAL DE PRODUÇÃO AUDIOVISUAL COM IA:\
    VÍDEOS CINEMATOGRÁFICOS A PARTIR DE PLANTAS ARQUITETÔNICAS, MODELOS 3D SKETCHUP E FOTOS
  ]
  
  #v(2.0cm)
  
  #align(right)[
    #block(width: 60%)[
      #set par(justify: true, first-line-indent: 0cm)
      #text(size: 10pt, fill: rgb("#334155"))[
        Documento técnico e normativo elaborado para orientar arquitetos, engenheiros, gestores de marketing e corretores da Construtora e Imobiliária Casa Nova & Kytto ERP na esteira autônoma de geração de vídeos comerciais e laudos audiovisuais de obras a partir de arquivos SketchUp (.SKP), plantas baixas (DWG/PDF) e fotos de alta resolução, integrando Blender Cycles, OpenSKP, locução neural pt-BR e conformidade ABNT.
      ]
    ]
  ]
  
  #v(3.5cm)
  
  #text(size: 10.5pt, weight: "bold")[TANGARÁ DA SERRA - MT\
  2026]
]

#pagebreak()

// -------------------------------------------------------------
// SUMÁRIO E CONTROLE DE VERSÕES
// -------------------------------------------------------------
#text(size: 16pt, weight: "bold", fill: rgb("#0F172A"))[Controle de Versões e Homologação]

#v(0.5em)
#table(
  columns: (45pt, 70pt, 120pt, 1fr),
  align: (center, center, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Versão]],
  [#text(fill: white, weight: "bold")[Data]],
  [#text(fill: white, weight: "bold")[Responsável]],
  [#text(fill: white, weight: "bold")[Escopo da Homologação]],
  [1.0], [26/11/2026], [Rodrigo Ribeiro Gonçalves], [Lançamento do motor de renderização SketchUp .SKP, plantas 3D, fotos de alta resolução, locução pt-BR e exportação multicanal.],
)

#v(1.0em)
#outline(
  title: [Sumário Geral],
  indent: auto,
  depth: 3,
)

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 1: INTRODUÇÃO E ARQUITETURA DO ESTÚDIO DE VÍDEOS
// -------------------------------------------------------------
= 1. INTRODUÇÃO E ARQUITETURA DO ESTÚDIO DE VÍDEOS COM IA

O mercado imobiliário e da construção civil de alto padrão em Tangará da Serra e no estado de Mato Grosso exige instrumentos visuais de alto impacto comercial e rigoroso controle técnico de engenharia. Tradicionalmente, a confecção de um vídeo tour 3D ou animação de canteiro de obras demandava semanas de renderização manual em escritórios de computação gráfica, com custos proibitivos e lentidão incompatível com a velocidade de vendas do agronegócio regional.

A plataforma *Casa Nova & Kytto ERP* desenvolveu o *Estúdio de Vídeos com Inteligência Artificial*, uma solução unificada que transforma arquivos nativos de projetos arquitetônicos (.SKP do SketchUp, DWG, PDF de plantas humanizadas) e fotografias de canteiro em filmes cinematográficos prontos para publicação em redes sociais e TVs corporativas.

#figure(
  image("assets/video3d_01_painel_sketchup.png", width: 92%),
  caption: [Painel Principal do Estúdio de Vídeo 3D SketchUp & Canteiro da Construtora Casa Nova.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Casa Nova & Kytto ERP (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/sketchup-video-obras")

== 1.1. Arquitetura do Motor Híbrido de Renderização

O motor do Estúdio de Vídeos opera em arquitetura híbrida de alto desempenho:
1. *Processamento no Cliente via Web Workers (OpenSKP):* Leitura e decomposição imediata de arquivos `.skp` até 40 MB sem trafegar dados desnecessários na rede. O worker isola a malha poligonal, preservando materiais, camadas e as câmeras configuradas pelo arquiteto;
2. *Renderização Tridimensional Blender Cycles:* Geração de traçados de raio (ray-tracing) fotorealistas com cálculo físico de luz natural, oclusão de ambiente e reflexos PBR em mármores, vidros e esquadrias de alumínio;
3. *VFX Laser Scan e Animação de Obras:* Simulação de construção cronológica sincronizada com boletins de medição NBR 7212 (concreto usinado) e NBR 6118 (estruturas armadas);
4. *Pipeline de Locução Neural e Áudio Multicanal:* Síntese de voz em português brasileiro com entonação regional natural e sincronização harmônica com trilhas sonoras orquestrais.

#alerta_compliance("Conformidade com Normas da Construção Civil", "Todos os vídeos gerados a partir de projetos estruturais incorporam metadados auditáveis vinculados às normas ABNT NBR 15575 (Desempenho Térmico e Acústico de Edificações), NBR 7212 (Concreto Dosado em Central) e NBR 6118 (Dimensionamento de Concreto Armado). É proibida a alteração de cotas estruturais na esteira de marketing sem anuência do engenheiro responsável.")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 2: PRODUÇÃO A PARTIR DE PROJETOS SKETCHUP (.SKP)
// -------------------------------------------------------------
= 2. FLUXO DE PRODUÇÃO A PARTIR DE MODELOS 3D E SKETCHUP (.SKP)

O arquivo do SketchUp (.SKP) é o formato padrão utilizado por 95% dos escritórios de arquitetura e engenharia em Mato Grosso. A plataforma Casa Nova & Kytto ERP permite o carregamento direto do arquivo original do projeto sem necessidade de plugins intermediários complexos.

#figure(
  image("assets/video3d_04_modal_importar_skp.png", width: 88%),
  caption: [Modal de Importação de Arquivos SketchUp (.SKP) e Projetos CAD com Análise Automática de Câmeras.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Casa Nova & Kytto ERP (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/sketchup-video-obras")

== 2.1. Preparação Recomendada no SketchUp Pro

Para que o motor de inteligência artificial extraia o potencial máximo do modelo 3D, o projetista deve observar os seguintes parâmetros antes da exportação:
- *Criação de Páginas de Câmera (Scenes):* No SketchUp, salve pelo menos 4 a 6 cenas estratégicas:
  1. *Fachada Frontal 4K:* Câmera com perspectiva de dois pontos, altura dos olhos de 1,60 m;
  2. *Órbita Aérea (Drone View):* Ponto de fuga superior com inclinação de 35 a 45 graus, mostrando telhado e implantação no lote;
  3. *Living & Pé-Direito Duplo:* Câmera angular posicionada na porta de entrada olhando para a área social;
  4. *Espaço Gourmet & Piscina:* Câmera voltada para a varanda integrada e quintal;
  5. *Suíte Master:* Câmera evidenciando closet e sala de banho.
- *Limpeza de Geometrias e Purge:* Utilize a função nativa `Janela > Informações do Modelo > Estatísticas > Eliminar os não usados` (Purge Unused) para remover texturas duplicadas e componentes órfãos;
- *Limite de Tamanho:* Arquivos de até 40 MB são processados instantaneamente pelo Web Worker local; projetos de grande porte (condomínios fechados ou loteamentos) devem ser fracionados em módulos ou convertidos para `.glb`.

== 2.2. Importação e Extração Inteligente de Parâmetros

Ao arrastar o arquivo `.skp` para a área de importação da plataforma:
1. O sistema lê os metadados do projeto e identifica automaticamente:
   - Quantidade de materiais e malhas poligonais;
   - Número de câmeras salvas e seus vetores de visão (`eye`, `target` e `up`);
   - Área construída estimada e dimensões do lote;
2. As câmeras com ângulos excessivamente inclinados (que focam exclusivamente em lajes ou pisos sem valor comercial) são filtradas pelo algoritmo `selecionarCamerasVisuais()`, retendo apenas os planos com apelo imobiliário;
3. O modelo é convertido internamente para GLB instanciado de alta performance, permitindo visualização fluida a 60 frames por segundo em qualquer dispositivo.

#figure(
  image("assets/video3d_03_sobrado_buritis.png", width: 90%),
  caption: [Projeto Sobrado Buritis Europa 3D com Câmeras Detectadas e Especificações NBR 6118.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Casa Nova & Kytto ERP (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/sketchup-video-obras")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 3: PRODUÇÃO A PARTIR DE PLANTAS ARQUITETÔNICAS
// -------------------------------------------------------------
= 3. FLUXO DE PRODUÇÃO A PARTIR DE PLANTAS ARQUITETÔNICAS (PDF / DWG)

Para empreendimentos imobiliários em fase de lançamento ou casas pré-moldadas vendidas na planta, muitas vezes a construtora dispõe apenas da planta baixa humanizada em PDF ou do arquivo de desenho técnico em DWG/CAD.

== 3.1. Vetorização e Reconhecimento Espacial de Ambientes

O motor de IA da Kytto realiza a interpretação geométrica do documento:
1. *Detecção de Perímetros e Alvenarias:* O algoritmo de visão computacional traça as linhas de paredes externas e divisórias internas, identificando espessuras estruturais de 15 cm a 25 cm;
2. *Identificação de Vãos e Esquadrias:* Reconhecimento automatizado de portas de giro, portas de correr integradas e janelas com indicação de peitoril e altura;
3. *Zoneamento de Cômodos:* Leitura dos nomes e cotas dos ambientes (ex.: "Living 32m²", "Suíte Master 18m²", "Varanda Gourmet 24m²", "Garagem 2 Vagas");
4. *Extrusão 3D e Elevação Volumétrica:* A planta plana é automaticamente erguida em volume tridimensional, aplicando pé-direito padrão de 3,00 metros (ou pé-direito duplo de 4,50 m na área social).

== 3.2. Câmera Cinematográfica Imersiva (Flythrough)

A partir da planta volumétrica, o estúdio compõe uma trajetória contínua de câmera virtual:
- *Take 1 (Corte Superior Isométrico):* A câmera surge a 15 metros de altura com uma visão aérea "planta viva", onde paredes e móveis se materializam através de feixes luminosos de escaneamento laser;
- *Take 2 (Mergulho para o Olho Humano):* A câmera desce em curva suave até a altura de 1,65 m na porta principal, cruzando a soleira da entrada social;
- *Take 3 (Tour de Ambientes):* Deslocamento linear (dolly in / tracking shot) entre o living, cozinha americana e espaço gourmet, evidenciando o conceito aberto e a ventilação cruzada;
- *Take 4 (Área Externa e Quintal):* Abertura angular para a piscina, deck de madeira e área verde.

#dica_pro("Plantas Humanizadas Coloridas", "Sempre que possível, envie plantas humanizadas com paginação de piso e mobiliário sugerido em alta resolução (300 DPI). A inteligência artificial utiliza os tons de cores da planta original para definir o moodboard de iluminação da cena 3D final.")

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 4: PRODUÇÃO A PARTIR DE FOTOGRAFIAS E DRONE
// -------------------------------------------------------------
= 4. FLUXO DE PRODUÇÃO A PARTIR DE FOTOGRAFIAS EM ALTA RESOLUÇÃO

Quando a residência já está concluída ou o canteiro de obras está em pleno andamento, a produção de vídeo com IA pode ser executada a partir de fotografias capturadas por smartphone profissional ou drone.

#figure(
  image("assets/video3d_02_cenas_fases_obra.png", width: 92%),
  caption: [Galeria de Cenas Cronológicas da Evolução da Obra com Timecodes e Fotos Reais.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Casa Nova & Kytto ERP (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/sketchup-video-obras")

#pagebreak()

== 4.1. Curadoria do Acervo Fotográfico Mínimo

Para obter um filme de 30 a 45 segundos fluido e sem repetições, selecione no mínimo 5 e no máximo 8 fotografias representativas seguindo a ordem cronológica do tour:

#table(
  columns: (35pt, 100pt, 90pt, 1fr),
  align: (center, left, center, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Cena]],
  [#text(fill: white, weight: "bold")[Ambiente]],
  [#text(fill: white, weight: "bold")[Timecode]],
  [#text(fill: white, weight: "bold")[Diretriz de Captura e Enquadramento]],
  [01], [Fachada Diurna], [0s - 8s], [Foto frontal aberta mostrando calçada, paisagismo, portão e volumetria arquitetônica em dia claro.],
  [02], [Living / Sala], [8s - 16s], [Perspectiva ampla do canto da sala, capturando o pé-direito duplo e a iluminação natural.],
  [03], [Gourmet & Ilha], [16s - 24s], [Enquadramento médio da churrasqueira, bancada em granito/quartzo e integração com a cozinha.],
  [04], [Piscina & Lazer], [24s - 32s], [Vista externa em ângulo diagonal evidenciando água cristalina, cascata e deck.],
  [05], [Fachada Noturna], [32s - 40s], [Fotografia na "hora azul" (crepúsculo) com iluminação em LED quente acesa.],
)

== 4.2. Efeito Ken Burns 3D Parallax com IA

Diferente de transições estáticas convencionais (slideshow simples), o Estúdio de Vídeos da Kytto aplica a tecnologia *Parallax 3D com Mapeamento de Profundidade*:
- O algoritmo calcula um mapa de profundidade (Depth Map) em escala de cinza para cada fotografia;
- Os elementos em primeiro plano (móveis, plantas, ilha gourmet) se movem em velocidade ligeiramente superior aos elementos de fundo (paredes, janelas, céu);
- Esse deslocamento sutil transmite ao espectador a sensação imersiva de que a câmera estava fisicamente se movendo pelo ambiente.

== 4.3. Tratamento Fotográfico "Direção Visual Casa Nova"

Para preservar o realismo e a conformidade pericial exigida pelo manual da imobiliária, o motor aplica o filtro editorial institucional:
- *Texturas Naturais:* Realce equilibrado de veios de madeira, pedras naturais e acabamento acetinado de porcelanatos;
- *Correção de Verticais:* Alinhamento de paredes e pilares para eliminar a distorção óptica de lentes grande-angulares;
- *Fidelidade Rigorosa:* O sistema proíbe alucinações de IA que inventem cômodos, piscinas ou áreas ausentes na foto de origem.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 5: ROTEIRIZAÇÃO E LOCUÇÃO NEURAL COM IA
// -------------------------------------------------------------
= 5. ROTEIRIZAÇÃO NARRATIVA E LOCUÇÃO NEURAL EM PT-BR

Um vídeo comercial imobiliário de alta conversão necessita de uma narrativa auditiva envolvente que dialogue diretamente com as aspirações do comprador. O módulo de inteligência artificial redige o roteiro narrativo sincronizado e executa a locução profissional em tempo real.

#figure(
  image("assets/video3d_05_estudio_ia_locucao.png", width: 92%),
  caption: [Estúdio de Vídeos com Player Vertical (9:16), Roteiro Narrativo em Cenas e Configurações de Voz.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Plataforma Casa Nova & Kytto ERP (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/estudio-videos")

== 5.1. Estruturação do Roteiro em 5 Atos Emocionais

O motor sintetiza as informações técnicas cadastradas na ficha do imóvel em cinco atos narrativos:
1. *Ato I - O Gancho de Exclusividade (0s - 8s):* Apresentação da localização de prestígio em Tangará da Serra e da imponência arquitetônica da fachada;
2. *Ato II - A Experiência de Convivência (8s - 16s):* Descrição do living com pé-direito duplo, enfatizando amplitude, luminosidade e integração social;
3. *Ato III - O Refúgio Gastronômico (16s - 24s):* Destaque para o espaço gourmet, churrasqueira e bancada, convidando a momentos com família e amigos;
4. *Ato IV - O Lazer Privativo (24s - 32s):* Apresentação da piscina aquecida, paisagismo tropical e privacidade do quintal;
5. *Ato V - Chamada para Ação e Autoridade (32s - 40s):* Conclusão com a marca Casa Nova & Kytto ERP, link de contato e convite para visita presencial.

== 5.2. Catálogo de Vozes Neurais (pt-BR)

O estúdio disponibiliza vozes neurais brasileiras calibradas para o segmento de alto padrão:
- *Mariana (pt-BR):* Voz feminina elegante, tom acolhedor e dicção impecável, ideal para residências familiares, sobrados e vilas de alto padrão;
- *Carlos (pt-BR):* Voz masculina institucional, tom grave e seguro, perfeita para empreendimentos de grande porte, lançamentos de condomínio e relatórios técnicos de engenharia.

== 5.3. Sincronização Harmônica com Trilha Sonora (Auto-Ducking)

O áudio do vídeo é processado através de um sistema de equalização dinâmica:
- Quando a voz do narrador está ativa, o volume da trilha musical de fundo é automaticamente atenuado em -14 dB (*Auto-Ducking*);
- Nos intervalos entre as frases e na transição de cenas, a trilha sonora sobe suavemente ao volume principal, mantendo a energia emocional do vídeo;
- Legendas dinâmicas em alta resolução com realce palavra por palavra (Word-by-word) garantem que 100% dos usuários que assistem no celular sem som compreendam a mensagem.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 6: EFEITOS CINEMATOGRÁFICOS E ANIMAÇÃO VFX
// -------------------------------------------------------------
= 6. EFEITOS CINEMATOGRÁFICOS E ANIMAÇÃO DE CONSTRUÇÃO (VFX)

Para além dos tours fotográficos tradicionais, o Estúdio da Casa Nova integra recursos de computação gráfica de cinema que transformam a experiência visual em um espetáculo tecnológico.

== 6.1. Recurso Laser VFX (Escaneamento e Construção)

Desenvolvido especialmente para o acompanhamento de obras e projetos na planta:
- *Linha de Varredura Laser:* Feixes luminosos azuis ou dourados percorrem as arestas do modelo 3D, simulando o escaneamento pericial do canteiro;
- *Animação de Fundação e Alvenaria:* Pilares e vigas de concreto se elevam em sincronia com o cronograma físico-financeiro cadastrado no ERP, oferecendo ao cliente investidor total transparência sobre a evolução do seu patrimônio.

== 6.2. Cotas Tridimensionais Flutuantes (3D Dimension Labels)

Ao ativar a opção `cotas3d: true`:
- Rótulos elegantes de metragem surgem flutuando suavemente no espaço 3D (ex.: "Pé-direito: 4,50m", "Suíte Master: 22m²", "Piscina: 7,00 x 3,50m");
- As cotas acompanham o movimento da câmera com fixação espacial estável, permitindo ao comprador visualizar imediatamente a dimensão real do ambiente.

== 6.3. Modos de Iluminação Cênica

O administrador pode alternar entre três atmosferas de iluminação com um único clique:
- *Golden Hour / Sunset:* Sol poente suave a 15 graus do horizonte, gerando tons âmbar acolhedores nas paredes externas e reflexos dourados na piscina;
- *Daylight Crisp (10h da manhã):* Iluminação natural límpida e sombras bem definidas, ideal para destacar a pureza das linhas arquitetônicas contemporâneas;
- *Night Illumination (Noturno LED):* Céu crepuscular azul-índigo com destaque para fitas de LED embutidas em sancas de gesso, balizadores de jardim e iluminação subaquática da piscina.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 7: EXPORTAÇÃO E DISTRIBUIÇÃO MULTICANAL
// -------------------------------------------------------------
= 7. GUIA OPERACIONAL PASSO A PASSO: ONDE E COMO GERAR OS VÍDEOS PARA WHATSAPP, INSTAGRAM, TIKTOK E YOUTUBE/TV

O Estúdio de Vídeos da Casa Nova & Kytto ERP foi projetado para que o corretor ou administrador gere, a partir de um único clique, versões sob medida para cada canal de distribuição da imobiliária, sem necessidade de softwares externos de edição como Premiere ou CapCut.

#figure(
  image("assets/multicanal_04_botoes_completos.png", width: 95%),
  caption: [Barra de Controle Multicanal: Seletores de Formato (16:9, 9:16 e 1:1), Compartilhamento no WhatsApp e Pacote ZIP.],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Casa Nova (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/estudio-videos")

== 7.1. Onde Acessar os Módulos de Geração no Sistema

A plataforma oferece dois pontos centrais para geração dos vídeos:
1. *Estúdio Geral de Produção Audiovisual com IA:* Acesse `https://casanova.kytto.com.br/plataforma/estudio-videos`. Este é o módulo completo onde se realiza a curadoria de fotos, plantas em PDF, narração neural e montagem dos vídeos comerciais para imóveis prontos ou em estudo;
2. *Estúdio de Vídeo 3D SketchUp & Canteiro:* Acesse `https://casanova.kytto.com.br/plataforma/sketchup-video-obras`. Este é o módulo especializado em engenharia, acompanhamento de obras e modelos nativos `.skp` do SketchUp.

== 7.2. Passo a Passo: Como Gerar para WhatsApp (Conversas, Grupos e Status)

O WhatsApp é o canal de maior conversão imediata para os corretores de Tangará da Serra. O vídeo deve ser leve, abrir instantaneamente e possuir forte apelo nos primeiros segundos.

*Onde Clicar no Estúdio:*
1. No painel de controle de formatos, clique no botão:
   #rect(fill: rgb("#0284c7"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[💬 1:1 WhatsApp / Feed]] ou no botão #rect(fill: rgb("#0e7490"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[📱 Modulação 9:16 (Status / Stories)]];
2. *Duração Estratégica:* O sistema aplica automaticamente o perfil de *23 segundos* (ou *Teaser 15 segundos*), ideal para consumo ágil sem cansar o cliente;
3. *Envio Direto ao Cliente sem Download Prévio:*
   - Clique no botão branco com borda azul: *📲 Compartilhar no WhatsApp*;
   - O sistema abrirá uma janela com a mensagem comercial padronizada e o link direto de streaming público (ex.: `https://casanova.kytto.com.br/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4`), permitindo ao cliente assistir imediatamente sem precisar efetuar login ou senha;
4. *Download do Arquivo Leve para Envio Manual:*
   - Clique no botão *📥 Baixar 57s* (ou *Baixar MP4*);
   - O arquivo baixado possui bitrate controlado de 2.2 Mbps e tamanho inferior a 15 MB, permitindo o anexo direto na conversa do WhatsApp Web ou celular sem estourar o limite de mídia do aplicativo.

== 7.3. Passo a Passo: Como Gerar para Instagram Reels e TikTok (Vertical 9:16)

Para as redes de vídeos curtos verticais (Reels, TikTok e YouTube Shorts), o algoritmo das plataformas prioriza vídeos com áudio dinâmico, legendas na tela e retenção máxima nos 3 primeiros segundos.

*Onde Clicar no Estúdio:*
1. No painel de formatos, clique no botão azul:
   #rect(fill: rgb("#0284c7"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[📱 9:16 Instagram Reels / TikTok]] ou #rect(fill: rgb("#0369a1"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[📱 Reels Encantar 9:16 (Status / Stories)]];
2. *Ativação de Legendas Estilo Karaoke:*
   - Role até a seção *Qualidade & Entrega*;
   - Certifique-se de que a opção *Legendas: Karaoke Dinâmico* está ativa. A IA transcreverá a locução neural palavra por palavra com realce de cores, garantindo que o usuário entenda 100% da mensagem mesmo com o áudio do celular silenciado;
3. *Efeito Visual de Abertura (Hook de Retenção):*
   - Na seção *Efeitos Especiais*, selecione *⚡ 1. Modulação & Laser Scan Azul*. O feixe laser inicial chama a atenção do espectador imediatamente, impedindo que ele arraste o feed para cima;
4. *Download e Publicação:*
   - Clique em *Baixar MP4*. O vídeo é exportado na resolução nativa vertical *1080 × 1920 pixels* a 30 FPS, pronto para postagem direta no aplicativo do Instagram ou agendamento via Meta Business Suite.

== 7.4. Passo a Passo: Como Gerar para Feed do Instagram e LinkedIn (Quadrado 1:1)

Para postagens no feed tradicional ou carrosséis comerciais onde o vídeo convive com imagens estáticas:
1. Clique no botão: #rect(fill: rgb("#0284c7"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[💬 1:1 WhatsApp / Feed]];
2. A inteligência artificial ajusta o enquadramento de todas as cenas para a proporção central quadrada (*1080 × 1080 pixels*), aplicando corte inteligente que não corta fachadas nem cabeças de pessoas;
3. A duração é ajustada automaticamente para 30 segundos, ideal para rolagem do feed;
4. Clique no botão de download para salvar a versão 1:1.

== 7.5. Passo a Passo: Como Gerar para YouTube, TV Corporativa e Apresentações (16:9)

Para exibição em monitores 4K na recepção da Casa Nova Imóveis, telões em eventos corporativos do agronegócio ou no canal oficial do YouTube:
1. Clique no botão: #rect(fill: rgb("#0284c7"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[🖥️ 16:9 TV / YouTube]] ou #rect(fill: rgb("#0369a1"), radius: 3pt, inset: (x: 8pt, y: 4pt))[#text(fill: white, weight: "bold", size: 9pt)[⭐ Master Completo (92s) · Narração & Logo Detalhado]];
2. O vídeo é gerado em formato *Widescreen 1920 × 1080 Full HD* (ou 4K com bitrate de 9.5 Mbps), com todas as 6 cenas completas e transições suaves de cinema;
3. Ative a opção *🔊 Som Ativo · Locução Neural* para conferir a sincronização entre a voz do narrador e a trilha orquestral antes da exportação;
4. Clique em *Baixar MP4*.

== 7.6. Como Baixar o Pacote Completo de Marketing (ZIP · 47 MB)

Em lançamentos de empreendimentos ou captações de grande porte, o time de marketing frequentemente necessita de todas as peças publicitárias de uma só vez para distribuir à equipe comercial.

*Procedimento:*
1. No topo do Estúdio de Vídeos, clique no botão verde com ícone de pacote:
   #align(center)[#rect(fill: rgb("#059669"), radius: 4pt, inset: (x: 12pt, y: 6pt))[#text(fill: white, weight: "bold", size: 10pt)[📦 Baixar Pacote Completo (ZIP · 47 MB)]]]
2. O sistema compila e faz o download de um arquivo compactado contendo:
   - O vídeo final nos 3 formatos (*Vertical 9:16*, *Quadrado 1:1* e *Widescreen 16:9*);
   - Todas as 5 a 8 perspectivas 3D em resolução ultra-alta 4K avulsas para panfletos e outdoors;
   - O modelo tridimensional interativo em formato `.glb` para realidade aumentada;
   - A faixa de áudio em alta definição com a locução neural pt-BR isolada;
   - O arquivo do QR Code em PNG vetorizado de alta densidade para placas de rua.

#figure(
  image("assets/multicanal_05_seletor_modelo_canal.png", width: 95%),
  caption: [Visão Geral da Esteira de Produção: 4 Etapas de Validação (Referências, Cenas, Locução e Entrega).],
)
#align(center)[#text(size: 8.5pt, fill: rgb("#64748B"))[Fonte: Estúdio de Vídeos Casa Nova (2026).]]
#link_acesso("https://casanova.kytto.com.br/plataforma/estudio-videos")

== 7.7. Tabela Comparativa de Parâmetros Técnicos por Canal

#table(
  columns: (70pt, 65pt, 85pt, 1fr),
  align: (center, center, center, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Canal / Rede]],
  [#text(fill: white, weight: "bold")[Proporção]],
  [#text(fill: white, weight: "bold")[Resolução / Bitrate]],
  [#text(fill: white, weight: "bold")[Objetivo Estratégico e Configuração]],
  [*WhatsApp Fila & Status*], [9:16 ou 16:9], [1080x1920\ 2.2 Mbps], [Tamanho comprimido (< 15 MB) para envio instantâneo no chat sem estourar o limite de dados móveis do cliente.],
  [*Instagram Reels & TikTok*], [9:16 Vertical], [1080x1920\ 8.5 Mbps], [Vídeo vertical de 30s a 45s com legendas dinâmicas amarelas, música em alta e gancho inicial agressivo nos 3 primeiros segundos.],
  [*Feed Instagram & LinkedIn*], [1:1 Quadrado], [1080x1080\ 6.0 Mbps], [Vídeo quadrado com moldura elegante da imobiliária, dados técnicos e chamada comercial para carrossel.],
  [*YouTube & TV Corporativa*], [16:9 Horizontal], [1920x1080 Full HD\ ou 4K (9.5 Mbps)], [Filme completo de 60s a 120s para exibição em monitores 4K da recepção da Casa Nova, reuniões de fechamento e canal oficial do YouTube.],
)

== 7.8. Integração com Placas Físicas e QR Code Tour

Todo vídeo gerado no estúdio recebe uma URL pública permanente de streaming e um QR Code de alta resolução. Ao escanear a placa física afixada na frente da obra ou o panfleto entregue em plantões:
1. O cliente aponta a câmera do celular para o QR Code;
2. Abre-se diretamente a página de exibição do vídeo tour imersivo, sem necessidade de baixar nenhum aplicativo;
3. O botão flutuante *"Falar no WhatsApp com o Corretor"* conecta o interessado diretamente com o plantonista da roleta de leads via Kytto ERP.

#pagebreak()

// -------------------------------------------------------------
// CAPÍTULO 8: MATRIZ DE RESOLUÇÃO DE PROBLEMAS E CHECKLIST
// -------------------------------------------------------------
= 8. MATRIZ DE RESOLUÇÃO DE PROBLEMAS E CHECKLIST DE QUALIDADE

Antes de autorizar o envio do vídeo gerado para os canais públicos, o administrador deve conferir a matriz de integridade:

#table(
  columns: (110pt, 1fr, 1fr),
  align: (left, left, left),
  stroke: 0.5pt + rgb("#CBD5E1"),
  fill: (col, row) => if row == 0 { rgb("#0F172A") } else if calc.odd(row) { rgb("#F8FAFC") } else { rgb("#FFFFFF") },
  [#text(fill: white, weight: "bold")[Sintoma / Erro]],
  [#text(fill: white, weight: "bold")[Causa Provável]],
  [#text(fill: white, weight: "bold")[Ação Corretiva Imediata]],
  [*Modelo 3D sem textura (cinza)*], [Texturas externas do SketchUp salvas em caminhos absolutos locais não incorporadas no arquivo .SKP.], [No SketchUp, salve o arquivo após aplicar materiais nativos. Se necessário, exporte como `.glb` com texturas embutidas.],
  [*Vídeo com cortes abruptos*], [Cenas configuradas com duração inferior a 2,0 segundos no cronograma.], [Ajuste o ritmo do roteiro para "Equilibrado" ou "Cinema". Cada cena deve ter entre 3,5s e 6,0s de duração.],
  [*Locução sobreposta à música*], [Configuração de Auto-Ducking desativada ou ganho da trilha musical acima de 0 dB.], [Ative o controle de atenuação automática de fundo na aba de Sonorização e mantenha a música em -14 dB durante a fala.],
  [*Arquivo muito pesado para WhatsApp*], [Exportação realizada no perfil "Super-Tour 4K" com bitrate acima de 9 Mbps.], [Selecione o perfil de exportação "WhatsApp Ágil", que comprime o arquivo em H.264 para menos de 15 MB mantendo nitidez Full HD.]
)

#v(1.0em)

== 8.1. Checklist de Homologação Final (Critérios de Aceite)

- [ ] Câmeras 3D enquadram os pontos nobres do imóvel (sem cortar tetos ou lajes);
- [ ] Especificações técnicas (área, quartos, normas) conferem exatamente com a matrícula e projeto de prefeitura;
- [ ] Pronúncia dos bairros de Tangará da Serra (Jardim Europa, Tarumã, Buritis) soa natural na voz neural;
- [ ] Logotipo Casa Nova & Kytto ERP posicionado nos cantos superiores com transparência suave;
- [ ] QR Code Tour testado em smartphone físico com link funcionando perfeitamente;
- [ ] Exportação nas três resoluções (9:16, 16:9 e 1:1) armazenada no banco de mídia do imóvel.

#v(2.0cm)

#align(center)[
  #line(length: 60%, stroke: 0.5pt + rgb("#94A3B8"))
  #v(0.3em)
  #text(weight: "bold")[RODRIGO RIBEIRO GONÇALVES]\
  #text(size: 9.5pt, fill: rgb("#64748B"))[Diretoria de Tecnologia e Operações · Casa Nova Imóveis & Kytto ERP]
]
