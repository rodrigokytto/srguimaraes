#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Atualiza guimaraes-dados-reais.ts com os serviços e materiais de Decks de Madeira e Marcenaria
"""

ARQUIVO = "/home/ubuntu/projects/Imob_facil/packages/mod-canais/src/guimaraes-dados-reais.ts"

with open(ARQUIVO, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Atualizar categoria em ItemCatalogoResolveServicos
antigo_tipo = 'categoria: "eletrica" | "hidraulica" | "climatizacao" | "pintura_reforma" | "pacotes";'
novo_tipo = 'categoria: "eletrica" | "hidraulica" | "climatizacao" | "pintura_reforma" | "pacotes" | "decks_madeira" | "marcenaria" | "materiais_madeira";'

if antigo_tipo in conteudo:
    conteudo = conteudo.replace(antigo_tipo, novo_tipo)
    print("Tipo de categoria atualizado em ItemCatalogoResolveServicos!")
else:
    print("Aviso: Tipo de categoria antigo não encontrado.")

# 2. Adicionar novos itens ao CATALOGO_RESOLVE_SERVICOS
novos_itens_catalogo = ''',
  {
    id: "resolve_deck_cumaru_ipe",
    categoria: "decks_madeira",
    titulo: "Construção de Deck de Madeira Cumaru / Ipê para Piscinas",
    descricao: "Estrutura de vigas de lei tratadas, réguas secas em estufa, fixação em parafusos inox 304 ocultos e acabamento com 3 demãos de Stain UV náutico para sol forte.",
    precoEstimado: "R$ 380,00 / m²",
    unidadeOuPrazo: "Execução em 4 a 6 dias úteis",
    garantiaDias: 90,
    tags: ["deck", "piscina", "cumaru", "ipê", "madeira nobre", "área gourmet"]
  },
  {
    id: "resolve_deck_ecologico_wpc",
    categoria: "decks_madeira",
    titulo: "Construção de Deck Ecológico em Madeira Plástica (WPC Anti-Térmico)",
    descricao: "Réguas frisadas antiderrapantes imunes a cupins, não empenam e não requerem verniz. Alta durabilidade sob o sol e chuvas de Tangará da Serra.",
    precoEstimado: "R$ 420,00 / m²",
    unidadeOuPrazo: "Execução em 3 a 5 dias úteis",
    garantiaDias: 90,
    tags: ["deck ecológico", "wpc", "madeira plástica", "piscina", "sem manutenção"]
  },
  {
    id: "resolve_deck_restauracao_lixamento",
    categoria: "decks_madeira",
    titulo: "Restauração, Lixamento Pesado e Revitalização de Deck Envelhecido",
    descricao: "Lixamento mecânico em 3 grãos, substituição de parafusos frouxos, aplicação de clareador de madeira e 3 demãos de Stain Osmocolor UV com fungicida.",
    precoEstimado: "R$ 85,00 / m²",
    unidadeOuPrazo: "Conclusão em 1 a 2 dias úteis",
    garantiaDias: 90,
    tags: ["lixamento deck", "restauração", "stain uv", "verniz náutico", "deck velho"]
  },
  {
    id: "resolve_deck_reparo_pontual",
    categoria: "decks_madeira",
    titulo: "Reparo Pontual de Réguas Podres, Barrotes e Fixações de Deck",
    descricao: "Troca cirúrgica de tábuas podres, reforço estrutural de barrotes de apoio e reaperto com parafusos inox 304 com calafetação em PU.",
    precoEstimado: "R$ 290,00",
    unidadeOuPrazo: "Atendimento em até 4 horas",
    garantiaDias: 90,
    tags: ["reparo deck", "tábua podre", "madeira solta", "conserto piscina"]
  },
  {
    id: "resolve_marcenaria_ajuste_portas_gavetas",
    categoria: "marcenaria",
    titulo: "Ajuste Fino, Alinhamento e Regulagem de Portas e Gavetas Planejadas",
    descricao: "Regulagem milimétrica de dobradiças e corrediças em armários de cozinha, banheiros e closets. Eliminação de desníveis e portas que raspam.",
    precoEstimado: "R$ 160,00",
    unidadeOuPrazo: "Atendimento em 2 a 3 horas",
    garantiaDias: 90,
    tags: ["marcenaria", "ajuste de porta", "gaveta emperrada", "cozinha planejada", "guarda-roupa"]
  },
  {
    id: "resolve_marcenaria_troca_dobradicas_slow",
    categoria: "marcenaria",
    titulo: "Troca de Dobradiças com Amortecedor Slow-Motion (Fechamento Suave)",
    descricao: "Substituição de dobradiças caneco 35mm simples por dobradiças com pistão de amortecimento hidráulico integrado. Portas fecham sem bater.",
    precoEstimado: "R$ 35,00",
    unidadeOuPrazo: "Execução imediata",
    garantiaDias: 90,
    tags: ["dobradiça", "slow motion", "amortecedor", "móveis planejados"]
  },
  {
    id: "resolve_marcenaria_troca_corredicas_telescopicas",
    categoria: "marcenaria",
    titulo: "Troca de Corrediças Telescópicas Reforçadas (45kg)",
    descricao: "Instalação de trilhos telescópicos de extração total em aço com esferas e alta resistência para gavetas pesadas de panelas ou escritório.",
    precoEstimado: "R$ 75,00",
    unidadeOuPrazo: "Conclusão em 1 hora por gaveta",
    garantiaDias: 90,
    tags: ["corrediça telescópica", "gaveta pesada", "trilho", "marcenaria"]
  },
  {
    id: "resolve_marcenaria_painel_ripado",
    categoria: "marcenaria",
    titulo: "Fabricação e Instalação de Painel Ripado sob Medida",
    descricao: "Painel ripado em madeira nobre ou MDF melamínico com espaçamento milimétrico, passa-fios embutido para TV e preparação para iluminação LED.",
    precoEstimado: "R$ 340,00 / m²",
    unidadeOuPrazo: "Instalação em 1 a 2 dias úteis",
    garantiaDias: 90,
    tags: ["painel ripado", "sala tv", "cabeceira", "marcenaria sob medida"]
  },
  {
    id: "resolve_marcenaria_plainamento_porta",
    categoria: "marcenaria",
    titulo: "Plainamento e Ajuste de Portas de Madeira que Raspam no Piso",
    descricao: "Aplainamento elétrico inferior e lateral de portas de madeira maciça que emperram pelo calor ou umidade, com lixamento e selador.",
    precoEstimado: "R$ 140,00",
    unidadeOuPrazo: "Atendimento em 1h30",
    garantiaDias: 90,
    tags: ["plainar porta", "porta emperrada", "madeira maciça", "carpintaria"]
  },
  {
    id: "resolve_madeira_pergolado",
    categoria: "decks_madeira",
    titulo: "Construção de Pergolado em Madeira Nobre Maciça (Garapeira / Itaúba)",
    descricao: "Pilares 15x15cm maciços com sapatas metálicas elevadas, vigas aparelhadas e acabamento com verniz triplo filtro solar UV para áreas gourmet.",
    precoEstimado: "R$ 450,00 / m²",
    unidadeOuPrazo: "Execução em 5 a 8 dias úteis",
    garantiaDias: 90,
    tags: ["pergolado", "madeira maciça", "garapeira", "itaúba", "área gourmet"]
  },
  {
    id: "resolve_material_regua_cumaru",
    categoria: "materiais_madeira",
    titulo: "Régua de Deck Cumaru Extra Seca em Estufa (Metro Linear)",
    descricao: "Madeira nobre cumaru champanhe seca em estufa (10cm x 2cm), cantos boleados e imunizada. Venda por metro linear com entrega em Tangará.",
    precoEstimado: "R$ 38,50 / m",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["régua cumaru", "madeira deck", "piscina", "metro linear"]
  },
  {
    id: "resolve_material_stain_osmocolor",
    categoria: "materiais_madeira",
    titulo: "Stain Preservativo Osmocolor Montana UV Gold (Galão 3,6L)",
    descricao: "Stain impregnante de alta performance com triplo filtro solar UV e fungicida para proteção máxima de madeiras expostas ao clima de MT.",
    precoEstimado: "R$ 265,00",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["stain", "osmocolor", "montana", "verniz deck", "filtro uv"]
  },
  {
    id: "resolve_material_parafusos_inox_deck",
    categoria: "materiais_madeira",
    titulo: "Parafusos Inox 304 Especial para Deck (Caixa com 100 un)",
    descricao: "Parafusos autoperfurantes em aço inoxidável 304 com cabeça cônica e fenda Torx. Não enferrujam em contato com água clorada de piscina.",
    precoEstimado: "R$ 89,00",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["parafusos inox", "deck inox 304", "não enferruja", "torx"]
  }'''

alvo_fim_catalogo = '''    tags: ["entrega fácil", "desocupação", "caução devolvida", "vistoria aprovada"]
  }
];'''

subst_fim_catalogo = f'''    tags: ["entrega fácil", "desocupação", "caução devolvida", "vistoria aprovada"]
  }}{novos_itens_catalogo}
];'''

if alvo_fim_catalogo in conteudo:
    conteudo = conteudo.replace(alvo_fim_catalogo, subst_fim_catalogo)
    print("Novos itens de decks e marcenaria adicionados ao CATALOGO_RESOLVE_SERVICOS!")
else:
    print("Aviso: Alvo de fechamento do CATALOGO_RESOLVE_SERVICOS não encontrado.")

with open(ARQUIVO, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("guimaraes-dados-reais.ts atualizado com êxito!")
