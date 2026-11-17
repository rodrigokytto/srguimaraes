#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Adiciona serviços e materiais de Decks de Madeira, Marcenaria e Insumos ao catalogoServicosStorage.ts
"""
import sys

ARQUIVO = "/home/ubuntu/projects/Imob_facil/apps/site-imobiliaria/src/lib/catalogoServicosStorage.ts"

with open(ARQUIVO, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Atualizar CategoriaResolve union
antiga_categoria = '''export type CategoriaResolve =
  | "poco_bomba"
  | "climatizacao"
  | "telhados_calhas"
  | "limpeza_pressao"
  | "seguranca"
  | "eletrica"
  | "hidraulica"
  | "alvenaria"
  | "pintura"
  | "montagem"
  | "gesso_drywall"
  | "vidros_esquadrias"
  | "jardinagem_lotes"
  | "desentupimento_fossas"
  | "diarias"
  | "outros"
  | "sinapi_obras"
  | "sinapi_materiais";'''

nova_categoria = '''export type CategoriaResolve =
  | "poco_bomba"
  | "climatizacao"
  | "telhados_calhas"
  | "limpeza_pressao"
  | "seguranca"
  | "eletrica"
  | "hidraulica"
  | "alvenaria"
  | "pintura"
  | "montagem"
  | "decks_madeira"
  | "marcenaria"
  | "materiais_madeira"
  | "gesso_drywall"
  | "vidros_esquadrias"
  | "jardinagem_lotes"
  | "desentupimento_fossas"
  | "diarias"
  | "outros"
  | "sinapi_obras"
  | "sinapi_materiais";'''

if antiga_categoria in conteudo:
    conteudo = conteudo.replace(antiga_categoria, nova_categoria)
    print("CategoriaResolve atualizado com sucesso!")
else:
    print("Aviso: CategoriaResolve já atualizado ou não encontrado exatamente.")

# 2. Novos itens de decks, marcenaria e materiais
novos_itens = '''  // ==========================================
  // 15. DECKS DE MADEIRA & ÁREAS EXTERNAS (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-043",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck de Madeira Cumaru / Ipê Nobre para Piscinas e Varandas",
    descricao:
      "Estrutura de barrotes em madeira de lei imunizada, réguas de cumaru ou ipê secas em estufa, fixação em parafuso inox 304 oculto, lixamento e 3 demãos de verniz/stain náutico UV.",
    incluso: [
      "Barrotes nivelados e isolados do piso com calços de PU anti-umidade",
      "Réguas de cumaru/ipê aparelhadas com cantos arredondados",
      "Fixação com parafusos de aço inox 304 resistentes a cloro de piscina",
      "Acabamento completo com stain naval Osmocolor UV Gold triplo filtro",
      "Garantia formal de 90 dias com emissão de ART/NFS-e",
    ],
    tempoEstimado: "3 a 7 dias úteis",
    preco: 380,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck", "madeira", "cumaru", "ipê", "piscina", "varanda", "área gourmet", "stain", "verniz"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-055", "MAT-056", "MAT-057", "MAT-066"],
  },
  {
    id: "srv-044",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck Ecológico em Madeira Plástica (WPC Anti-Térmico)",
    descricao:
      "Instalação de deck ecológico WPC em réguas frisadas resistentes ao calor de até 42°C de Tangará da Serra. Zero manutenção com verniz, não solta farpas e é imune a cupins e umidade de piscina.",
    incluso: [
      "Estrutura de suporte com barrotes em composite/alumínio",
      "Réguas WPC frisadas antiderrapantes de alta durabilidade",
      "Presilhas e clips de fixação invisível em aço inoxidável",
      "Acabamento de cantoneiras perimetrais na mesma tonalidade",
      "Termo de garantia de 90 dias e ART de engenharia",
    ],
    tempoEstimado: "2 a 5 dias úteis",
    preco: 420,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "3925.90.90",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck ecológico", "madeira plástica", "wpc", "piscina", "sem verniz", "anti-térmico"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-045",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Deck em Pinus Autoclavado Tratado (Linha Econômica)",
    descricao:
      "Madeira de reflorestamento imunizada sob alta pressão em autoclave contra brocas e cupins. Excelente custo-benefício para decks de chácaras, pergolados e spas residenciais em Tangará da Serra.",
    incluso: [
      "Madeira tratada com garantia contra cupins e apodrecimento",
      "Parafusos bicromatizados de alta fixação estrutural",
      "Aplicação de 2 demãos de stain impregnante castanho/imbuia",
      "Nivelamento e ancoragem mecânica em contrapiso ou terra compactada",
    ],
    tempoEstimado: "2 a 4 dias úteis",
    preco: 220,
    tipoPreco: "m2",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.11.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck pinus", "madeira tratada", "autoclave", "econômico", "chácara", "spa"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-046",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Restauração, Lixamento Pesado e Revitalização de Deck de Madeira Envelhecido",
    descricao:
      "Recuperação de decks acinzentados ou manchados pelo sol e chuvas de Tangará da Serra. Lixamento mecânico em 3 etapas (grãos 40, 80 e 120), clareamento de fibras, reaperto de tábuas e 3 demãos de Stain Náutico Montana.",
    incluso: [
      "Lixamento mecânico completo com aspiração de pó",
      "Substituição de parafusos frouxos ou espanados",
      "Aplicação de neutralizador e clareador de madeira",
      "3 demãos de Stain Osmocolor UV com fungicida e hidrorrepelente",
      "Termo de garantia de 90 dias Resolve Casa Nova",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 85,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.05",
    cnae: "4330-4/99",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["restauração de deck", "lixamento deck", "verniz deck", "stain náutico", "clareador", "revitalização"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-056", "MAT-060"],
  },
  {
    id: "srv-047",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Reparo Pontual de Réguas Podres, Barrotes e Fixações de Deck",
    descricao:
      "Conserto emergencial para áreas de deck com tábuas soltas, podres ou afundando. Troca das réguas danificadas, calçamento de barrotes de apoio e calafetação com PU estrutural.",
    incluso: [
      "Desmontagem cirúrgica da seção danificada sem abalar o restante",
      "Substituição de até 3 réguas lineares e reforço de viga",
      "Parafusamento novo em aço inox 304",
      "Aplicação de selador e acabamento na tonalidade original",
    ],
    tempoEstimado: "3h a 5h",
    preco: 290,
    tipoPreco: "a_partir",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4407.29.90",
    lc116: "07.05",
    cnae: "4330-4/99",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["reparo deck", "tábua podre", "conserto deck", "madeira solta", "barrote"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-055", "MAT-057"],
  },
  {
    id: "srv-064",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Deck Modular Removível em Madeira Maciça para Sacadas e Spas (Placas 50x50cm)",
    descricao:
      "Instalação de pisos em réguas de madeira maciça sobre base de polietileno de alta densidade com engate rápido e dreno integrado. Não necessita de cola nem furos no piso, perfeito para apartamentos e sacadas.",
    incluso: [
      "Placas modulares 50x50cm pré-envernizadas com stain",
      "Montagem rápida com encaixe por clique sem quebrar piso",
      "Recortes perimetrais para ralos e colunas",
      "Fácil remoção para lavagem ou mudança de imóvel",
    ],
    tempoEstimado: "4h a 8h",
    preco: 195,
    tipoPreco: "m2",
    destaque: false,
    popular: true,
    iconeRegional: "deck",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["deck modular", "deck sacada", "placa 50x50", "apartamento deck", "piso removível madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-054",
    categoria: "decks_madeira",
    categoriaNome: "Decks de Madeira & Piscinas",
    titulo: "Construção de Pergolado em Madeira Nobre Maciça (Garapeira / Itaúba)",
    descricao:
      "Execução de pergolado decorativo e sombreado para jardins, áreas gourmet e garagens. Pilares maciços 15x15cm chumbados com sapatas metálicas elevadas, vigas e caibros aparelhados e envernizados.",
    incluso: [
      "Projeto executivo e dimensionamento estrutural",
      "Sapatas galvanizadas para isolamento de umidade do solo",
      "Cortes e encaixes respigados de alta precisão",
      "Aplicação de 3 demãos de verniz filtro solar náutico",
      "Garantia de 90 dias com ART de engenharia",
    ],
    tempoEstimado: "4 a 8 dias úteis",
    preco: 450,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "deck",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4399-1/03",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["pergolado", "madeira maciça", "garapeira", "itaúba", "área gourmet", "jardim", "sombreamento"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // ==========================================
  // 16. MARCENARIA & MÓVEIS PLANEJADOS (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-048",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Ajuste Fino, Alinhamento e Regulagem de Portas e Gavetas Planejadas",
    descricao:
      "Regulagem milimétrica das dobradiças e corrediças em armários de cozinha, banheiros, quartos e closets. Eliminação de desníveis, portas que batem e gavetas que emperram.",
    incluso: [
      "Regulagem de até 8 portas ou gavetas por chamado",
      "Aperto e calço de parafusos frouxos no MDF",
      "Lubrificação de corrediças com silicone seco",
      "Alinhamento estético das folgas frontais",
    ],
    tempoEstimado: "2h a 3h",
    preco: 160,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.90.90",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["marcenaria", "ajuste de porta", "gaveta emperrada", "cozinha planejada", "guarda-roupa", "armário"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-049",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Troca de Dobradiças Convencionais por Dobradiças com Amortecedor Slow-Motion",
    descricao:
      "Substituição de dobradiças caneco 35mm simples por dobradiças com pistão de amortecimento integrado. Fechamento suave, silencioso e sem impacto que protege as portas dos móveis planejados.",
    incluso: [
      "Remoção das dobradiças antigas oxidadas ou frouxas",
      "Instalação de dobradiça niquelada com pistão hidráulico slow-motion",
      "Regulagem tridimensional de altura, profundidade e alinhamento",
      "Garantia de 90 dias Resolve Casa Nova",
    ],
    tempoEstimado: "15min por porta",
    preco: 35,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.10.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["dobradiça amortecedor", "slow motion", "fechamento suave", "móveis planejados", "troca de dobradiça"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-058"],
  },
  {
    id: "srv-050",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Troca de Corrediças Simples por Corrediças Telescópicas Reforçadas (45kg)",
    descricao:
      "Substituição de trilhos plásticos ou de roldana simples por corrediças telescópicas de extração total com esferas de aço e capacidade para 45kg em gaveteiros de cozinha e escritório.",
    incluso: [
      "Desmontagem da gaveta e remoção do trilho antigo desgastado",
      "Furação e instalação do trilho telescópico 35cm a 55cm",
      "Ajuste do esquadro da frente da gaveta",
      "Teste com peso e garantia de deslizamento macio sem emperrar",
    ],
    tempoEstimado: "45min por gaveta",
    preco: 75,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.42.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["corrediça telescópica", "gaveta pesada", "trilho gaveta", "extração total", "marcenaria gaveta"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-059"],
  },
  {
    id: "srv-051",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Reforma de Gabinete de Pia e Substituição de MDF Inchado por Compensado Naval",
    descricao:
      "Salvação de gabinetes de cozinha e banheiro danificados por vazamento de sifão ou encanamento. Substituição da base estufada por compensado naval imunizado ou MDF Ultra anti-umidade.",
    incluso: [
      "Corte sob medida da nova base/fundo em compensado naval 18mm",
      "Selamento perimetral de bordas com fita PVC 1mm",
      "Aplicação de silicone anti-mofo nas junções com a parede",
      "Remontagem e fixação estrutural reforçada",
    ],
    tempoEstimado: "3h a 5h",
    preco: 280,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.90.90",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["mdf inchado", "gabinete pia", "compensado naval", "mdf ultra", "conserto armário cozinha"],
    garantiaDias: 90,
    status: "ATIVO",
    materiaisSugeridos: ["MAT-061", "MAT-062"],
  },
  {
    id: "srv-052",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Fabricação e Instalação de Painel Ripado sob Medida (MDF ou Madeira Nobre)",
    descricao:
      "Criação e fixação de painel ripado para salas de TV, cabeceiras de cama, halls de entrada e recepções comerciais. Ripas com espaçamento padronizado, passagem embutida para cabos e opção de LED.",
    incluso: [
      "Estrutura de barramento oculto para ancoragem na parede",
      "Ripas com acabamento melamínico nobre ou madeira maciça",
      "Corte e acabamento para tomadas e interruptores",
      "Passa-cabos para televisão sem fios aparentes",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 340,
    tipoPreco: "m2",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "4418.99.00",
    lc116: "07.02",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "M2",
    tags: ["painel ripado", "ripado madeira", "painel tv", "marcenaria sob medida", "cabeceira ripada"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-053",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Plainamento e Ajuste de Portas de Madeira Maciça que Raspam ou Emperram",
    descricao:
      "Serviço de carpintaria fina para portas de entrada ou internas que empenaram com a umidade ou calor. Retirada da folha, aplainamento milimétrico, refilamento e repintura/selamento das bordas.",
    incluso: [
      "Desencaixe e transporte cuidadoso da porta até a bancada",
      "Aplainamento elétrico inferior, superior ou lateral",
      "Lixamento e retoque com selador/verniz no corte exposto",
      "Reinstalação com teste de fechadura e trinco sem folga",
    ],
    tempoEstimado: "1h30 a 2h",
    preco: 140,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "4418.10.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["porta raspando", "plainar porta", "porta madeira emperrada", "carpintaria", "marcenaria porta"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-063",
    categoria: "marcenaria",
    categoriaNome: "Marcenaria & Móveis Planejados",
    titulo: "Restauração e Envernizamento de Móveis Rústicos e Mesas em Madeira Maciça",
    descricao:
      "Recuperação de mesas de jantar, aparadores, bancos de praça e cadeiras em madeira de demolição, peroba rosa ou ipê. Remoção de manchas, lixamento e selamento com cera de carnaúba ou verniz poliuretano.",
    incluso: [
      "Lixamento gradual em 4 etapas para restaurar o veio original",
      "Aplicação de cera de abelha/carnaúba ou verniz PU bicomponente",
      "Reaperto de parafusos e colagem estrutural de travessas frouxas",
      "Garantia formal de 90 dias",
    ],
    tempoEstimado: "1 a 2 dias úteis",
    preco: 350,
    tipoPreco: "a_partir",
    destaque: false,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "9403.60.00",
    lc116: "14.01",
    cnae: "4330-4/02",
    cfop: "5.933",
    issqn: 2.0,
    unidade: "UN",
    tags: ["móvel rústico", "mesa de madeira", "restauração móvel", "cera carnaúba", "verniz pu", "peroba rosa"],
    garantiaDias: 90,
    status: "ATIVO",
  },

  // ==========================================
  // 17. MATERIAIS & PEÇAS PARA DECKS E MARCENARIA (TANGARÁ DA SERRA)
  // ==========================================
  {
    id: "srv-055",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Régua de Deck Cumaru Extra Seca em Estufa (10cm x 2cm x Metro Linear)",
    descricao:
      "Madeira nobre cumaru champanhe de alta densidade (madeira-ferro), aparelhada nos 4 lados com cantos arredondados, pronta para instalação em decks de piscinas em Tangará da Serra.",
    incluso: [
      "Madeira legalizada com DOF / Nota Fiscal SEMA-MT",
      "Secagem controlada em estufa (teor umidade 12% a 14%)",
      "Resistente ao ataque de brocas, cupins e apodrecimento",
      "Venda fracionada por metro linear",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 38.5,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4407.29.90",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "M",
    tags: ["régua deck", "cumaru", "madeira deck", "metro linear", "piscina cumaru"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-056",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Stain Preservativo Osmocolor Montana UV Gold Castanho / Natural (Galão 3,6L)",
    descricao:
      "Stain impregnante premium com triplo filtro solar UV, hidrorrepelente e fungicida. Não forma película plástica que descasca, ideal para decks, pergolados e fachadas de madeira expostas ao sol forte de MT.",
    incluso: [
      "Rendimento de até 72m² por demão",
      "Ação hidro-repelente com microporosidade respirável",
      "Filtro UV contra degradação solar de Tangará da Serra",
      "Pronto para uso sem necessidade de diluição",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 265,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3208.90.10",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["stain", "osmocolor", "montana", "verniz deck", "filtro uv", "castanho", "proteção madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-057",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Kit de Parafusos Inox 304 Especial para Deck de Madeira (Caixa com 100 Unidades)",
    descricao:
      "Parafusos em aço inoxidável AISI 304 autoperfurantes com cabeça cônica e fenda Torx anti-espanamento. Não enferrujam mesmo em contato direto com a água tratada com cloro de piscinas.",
    incluso: [
      "100 parafusos inox 304 (dimensão 4,5mm x 50mm)",
      "Bit Torx magnético incluso na caixa",
      "Rosca especial para madeira nobre com ponta broca",
      "Embalagem lacrada com laudo de composição inox",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 89,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "7318.15.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "CX",
    tags: ["parafuso inox", "parafuso deck", "inox 304", "não enferruja", "piscina", "torx"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-058",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Par de Dobradiças Caneco 35mm com Pistão Amortecedor Slow-Motion + Calço 3D",
    descricao:
      "Dobradiças metálicas niqueladas com sistema de amortecimento hidráulico embutido no braço. Abertura 105° e calço com regulagem excêntrica tridimensional para portas de armários planejados.",
    incluso: [
      "2 dobradiças caneco 35mm slow motion",
      "2 calços com ajuste milimétrico de profundidade",
      "Capa de acabamento para parafuso",
      "Kit de parafusos de fixação em MDF",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 28,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.10.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "PAR",
    tags: ["dobradiça 35mm", "slow motion", "amortecedor armário", "mdf", "ferragem marcenaria"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-059",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Par de Corrediças Telescópicas Largas 45mm Zincadas Carga 45kg (45cm / 50cm)",
    descricao:
      "Corrediças telescópicas de extração total com três estágios e trilho em esferas de aço de alta precisão. Acabamento zincado brilhante com trava de segurança anti-desarme.",
    incluso: [
      "1 par de trilhos telescópicos completos (esquerdo + direito)",
      "Capacidade de suporte testada para 45kg dinâmicos",
      "Extensão de 100% da profundidade da gaveta",
      "Parafusos auto-atarraxantes para MDF inclusos",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 46,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "marcenaria",
    ncm: "8302.42.00",
    lc116: "",
    cnae: "4744-0/01",
    cfop: "5.405",
    issqn: 0,
    unidade: "PAR",
    tags: ["corrediça telescópica", "trilho gaveta", "45kg", "marcenaria", "ferragem gaveta"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-060",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Massa Especial para Calafetar Madeira F12 Viapol / Cumaru / Ipê (Pote 400g)",
    descricao:
      "Massa à base de emulsão acrílica e farinha de madeira para preenchimento de trincas, furos de parafusos, juntas de deck e imperfeições em móveis. Aceita verniz, stain e lixa.",
    incluso: [
      "Pote de 400g pronto para aplicação com espátula",
      "Secagem rápida (2 horas ao toque)",
      "Compatível com seladores, vernizes e óleos",
      "Tonalidades disponíveis: Cumaru, Ipê, Sucupira e Mogno",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 24,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3214.10.10",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["massa f12", "calafetar madeira", "tapar furo deck", "massa cumaru", "marcenaria reparo"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-061",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Cola para Madeira Resistente à Umidade PVA D3 / Adesivo PU Wood (500g)",
    descricao:
      "Adesivo profissional para colagem estrutural de madeiras, compensados, MDF e juntas de espiga. Norma internacional D3 com alta resistência à umidade em cozinhas e áreas externas.",
    incluso: [
      "Frasco de 500g com bico dosador aplicador",
      "Força de colagem superior à resistência das fibras da madeira",
      "Secagem transparente e sem manchas",
      "Lixável e pintável após a cura total",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 38,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3506.91.90",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["cola madeira", "cola pva d3", "adesivo pu", "marcenaria cola", "resistente umidade"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-062",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Chapa de Compensado Naval Imunizado e Fenólico 18mm (Placa 2,20m x 1,60m)",
    descricao:
      "Chapa de compensado com lâminas de madeira selecionada prensadas com cola fenólica naval WBP resistente à fervura e água. Não delamina, ideal para bases de gabinetes de pia e furgões.",
    incluso: [
      "Painel de 2,20m x 1,60m (espessura 18mm)",
      "Tratamento antifúngico e anticupim nas camadas internas",
      "Superfície lixada e calibrada nos dois lados",
      "Certificação florestal e procedência garantida",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 310,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4412.33.00",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "CH",
    tags: ["compensado naval", "18mm", "resistente água", "gabinete pia", "chapa madeira naval"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-065",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Imunizante e Preservativo Cupinicida Concentrado Penetrol Montana (Frasco 1 Litro)",
    descricao:
      "Inseticida e fungicida organossolúvel concentrado com alto poder de penetração nas fibras da madeira. Previne e combate cupins de madeira seca, brocas e fungos apodrecedores.",
    incluso: [
      "Rendimento de 8m² a 10m² por litro",
      "Não altera a cor natural da madeira",
      "Fixação permanente nas fibras após evaporação do solvente",
      "Pronto para uso por trincha, pulverização ou imersão",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 68,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "3808.99.99",
    lc116: "",
    cnae: "4744-0/05",
    cfop: "5.405",
    issqn: 0,
    unidade: "UN",
    tags: ["cupinicida", "penetrol", "montana", "mata cupim", "imunizante madeira", "broca"],
    garantiaDias: 90,
    status: "ATIVO",
  },
  {
    id: "srv-066",
    categoria: "materiais_madeira",
    categoriaNome: "Insumos & Peças de Madeira",
    titulo: "Barrote de Madeira Nobre Aparelhada para Estrutura de Deck (5cm x 5cm x Metro Linear)",
    descricao:
      "Vigas e barrotes de sustentação em itaúba ou garapeira tratada, imunes à umidade e ao contato com o contrapiso ou grama. Base sólida para aparafusar as réguas de deck de piscina.",
    incluso: [
      "Bitola regular 5cm x 5cm aparelhada",
      "Madeira dura de alta densidade sem nós soltos",
      "Venda fracionada por metro linear",
      "Imunizado com tratamento cupinicida",
    ],
    tempoEstimado: "Pronta Entrega em Tangará",
    preco: 22.5,
    tipoPreco: "fixo",
    destaque: false,
    popular: true,
    iconeRegional: "madeira",
    ncm: "4407.29.90",
    lc116: "",
    cnae: "4744-0/02",
    cfop: "5.102",
    issqn: 0,
    unidade: "M",
    tags: ["barrote deck", "viga de madeira", "itaúba barrote", "estrutura deck", "metro linear madeira"],
    garantiaDias: 90,
    status: "ATIVO",
  },
'''

# Injetar os novos itens antes do encerramento de ITENS_RAW
alvo_fechamento_itens = "];\n\nexport const SERVICOS_RESOLVE_PADRAO"
if alvo_fechamento_itens in conteudo:
    conteudo = conteudo.replace(alvo_fechamento_itens, novos_itens + alvo_fechamento_itens)
    print("Novos itens adicionados a ITENS_RAW com sucesso!")
else:
    print("Erro: Alvo de fechamento de ITENS_RAW não encontrado!")
    sys.exit(1)

# 3. Atualizar CNAE fallback em SERVICOS_RESOLVE_PADRAO
alvo_cnae = ''': s.categoria === "alvenaria"
              ? "4399-1/03"
              : "4330-4/99"),'''

novo_cnae = ''': s.categoria === "alvenaria"
              ? "4399-1/03"
              : s.categoria === "decks_madeira" || s.categoria === "marcenaria"
                ? "4330-4/02"
                : s.categoria === "materiais_madeira"
                  ? "4744-0/02"
                  : "4330-4/99"),'''

if alvo_cnae in conteudo:
    conteudo = conteudo.replace(alvo_cnae, novo_cnae)
    print("CNAE fallback atualizado!")
else:
    print("Aviso: Trecho de CNAE não encontrado.")

# 4. Atualizar carregarServicosCatalogo para mesclar novos serviços automaticamente
alvo_carregar = '''    const salvo = localStorage.getItem(CHAVE_STORAGE_SERVICOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }'''

novo_carregar = '''    const salvo = localStorage.getItem(CHAVE_STORAGE_SERVICOS);
    if (salvo) {
      const parsed = JSON.parse(salvo);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const idsSalvos = new Set(parsed.map((p: ServicoResolve) => p.id));
        const novosNaoPresentes = SERVICOS_RESOLVE_PADRAO.filter((p) => !idsSalvos.has(p.id));
        if (novosNaoPresentes.length > 0) {
          const mesclado = [...parsed, ...novosNaoPresentes];
          salvarServicosCatalogo(mesclado);
          return mesclado;
        }
        return parsed;
      }
    }'''

if alvo_carregar in conteudo:
    conteudo = conteudo.replace(alvo_carregar, novo_carregar)
    print("Mesclagem inteligente em carregarServicosCatalogo implementada!")
else:
    print("Aviso: Trecho de carregarServicosCatalogo não encontrado.")

with open(ARQUIVO, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("Arquivo catalogoServicosStorage.ts atualizado com êxito!")
