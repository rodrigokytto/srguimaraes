#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Atualiza LojaResolvePublica.tsx com categorias e filtros de Decks de Madeira, Marcenaria e Materiais
"""

ARQUIVO = "/home/ubuntu/projects/Imob_facil/apps/site-imobiliaria/src/pages/LojaResolvePublica.tsx"

with open(ARQUIVO, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Atualizar CATEGORIAS
antigo_categorias = '''export const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços (TGA)", icone: Wrench },
  { id: "outros", label: "⚡ Outros / Sob Medida", icone: Sparkles },
  { id: "poco_bomba", label: "Poço Artesiano & Bombas (MT)", icone: Droplets },
  { id: "climatizacao", label: "Climatização & Ar Split (42°C)", icone: SunMedium },
  { id: "telhados_calhas", label: "Telhados & Calhas (Anti-Temporal)", icone: Umbrella },
  { id: "limpeza_pressao", label: "Lavagem VAP Anti-Poeira Vermelha", icone: Sparkles },
  { id: "seguranca", label: "Cercas Elétricas & CFTV", icone: ShieldCheck },
  { id: "eletrica", label: "Elétrica & Padrão Energisa-MT", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & Padrão SAMAE", icone: Flame },
  { id: "alvenaria", label: "Obras Pesadas, Reformas & Lojas", icone: Hammer },
  { id: "pintura", label: "Pintura & Texturas Térmicas", icone: Paintbrush },
  { id: "montagem", label: "Montagem & Marcenaria", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
  { id: "sinapi_obras", label: "📐 Obras SINAPI-MT (2.622)", icone: HardHat },
  { id: "sinapi_materiais", label: "📦 Insumos SINAPI (4.878)", icone: Building2 },
];'''

novo_categorias = '''export const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços & Materiais (TGA)", icone: Wrench },
  { id: "decks_madeira", label: "🪵 Decks de Madeira & Piscinas", icone: Hammer },
  { id: "marcenaria", label: "🪚 Marcenaria & Móveis Planejados", icone: Building2 },
  { id: "materiais_madeira", label: "📦 Insumos & Peças de Madeira", icone: Boxes },
  { id: "outros", label: "⚡ Outros / Sob Medida", icone: Sparkles },
  { id: "poco_bomba", label: "Poço Artesiano & Bombas (MT)", icone: Droplets },
  { id: "climatizacao", label: "Climatização & Ar Split (42°C)", icone: SunMedium },
  { id: "telhados_calhas", label: "Telhados & Calhas (Anti-Temporal)", icone: Umbrella },
  { id: "limpeza_pressao", label: "Lavagem VAP Anti-Poeira Vermelha", icone: Sparkles },
  { id: "seguranca", label: "Cercas Elétricas & CFTV", icone: ShieldCheck },
  { id: "eletrica", label: "Elétrica & Padrão Energisa-MT", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & Padrão SAMAE", icone: Flame },
  { id: "alvenaria", label: "Obras Pesadas, Reformas & Lojas", icone: Hammer },
  { id: "pintura", label: "Pintura & Texturas Térmicas", icone: Paintbrush },
  { id: "montagem", label: "Montagem & Fechaduras", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
  { id: "sinapi_obras", label: "📐 Obras SINAPI-MT (2.622)", icone: HardHat },
  { id: "sinapi_materiais", label: "📦 Insumos SINAPI (4.878)", icone: Boxes },
];'''

if antigo_categorias in conteudo:
    conteudo = conteudo.replace(antigo_categorias, novo_categorias)
    print("CATEGORIAS atualizado!")
else:
    print("Aviso: CATEGORIAS antigo não encontrado.")

# 2. Atualizar tipo de abaFiltroBusca
antigo_aba = '''  const [abaFiltroBusca, setAbaFiltroBusca] = useState<"todos" | "resolve" | "engenharia" | "materiais" | "outros">(
    "todos",
  );'''

novo_aba = '''  const [abaFiltroBusca, setAbaFiltroBusca] = useState<
    "todos" | "decks_marcenaria" | "resolve" | "engenharia" | "materiais" | "outros"
  >("todos");'''

if antigo_aba in conteudo:
    conteudo = conteudo.replace(antigo_aba, novo_aba)
    print("abaFiltroBusca atualizado!")
else:
    print("Aviso: abaFiltroBusca antigo não encontrado.")

# 3. Atualizar servicosFiltrados (quando sem query de busca)
antigo_filtro_sem_query = '''      if (categoriaAtiva === "outros") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "outros");
      }
      if (categoriaAtiva === "sinapi_obras") {'''

novo_filtro_sem_query = '''      if (categoriaAtiva === "outros") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "outros");
      }
      if (categoriaAtiva === "decks_madeira") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "decks_madeira");
      }
      if (categoriaAtiva === "marcenaria") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "marcenaria");
      }
      if (categoriaAtiva === "materiais_madeira") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "materiais_madeira");
      }
      if (categoriaAtiva === "sinapi_obras") {'''

if antigo_filtro_sem_query in conteudo:
    conteudo = conteudo.replace(antigo_filtro_sem_query, novo_filtro_sem_query)
    print("Filtro sem query atualizado!")
else:
    print("Aviso: Filtro sem query antigo não encontrado.")

# 4. Atualizar abaFiltroBusca em servicosFiltrados
antigo_aba_filtro = '''    if (abaFiltroBusca === "resolve") {
      return filtradosFinais.filter((s) => s.origemTipo === "resolve" || s.id.startsWith("srv-"));
    }'''

novo_aba_filtro = '''    if (abaFiltroBusca === "decks_marcenaria") {
      return filtradosFinais.filter(
        (s) =>
          s.categoria === "decks_madeira" ||
          s.categoria === "marcenaria" ||
          s.categoria === "materiais_madeira" ||
          s.tags?.some((t) => ["deck", "marcenaria", "madeira", "cumaru", "stain", "dobradiça", "wpc", "pinus"].includes(t.toLowerCase()))
      );
    }
    if (abaFiltroBusca === "resolve") {
      return filtradosFinais.filter((s) => s.origemTipo === "resolve" || s.id.startsWith("srv-"));
    }'''

if antigo_aba_filtro in conteudo:
    conteudo = conteudo.replace(antigo_aba_filtro, novo_aba_filtro)
    print("abaFiltroBusca condição adicionada!")
else:
    print("Aviso: Condição de abaFiltroBusca não encontrada.")

# 5. Atualizar os botões da aba de busca
antigo_botoes_busca = '''              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "resolve", label: "Pacotes Resolve" },
                  { id: "engenharia", label: "Obras SINAPI" },
                  { id: "materiais", label: "Materiais" },
                  { id: "outros", label: "⚡ Outros" },
                ] as const
              ).map((tab) => {'''

novo_botoes_busca = '''              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "decks_marcenaria", label: "🪵 Decks & Marcenaria" },
                  { id: "resolve", label: "Pacotes Resolve" },
                  { id: "engenharia", label: "Obras SINAPI" },
                  { id: "materiais", label: "Materiais" },
                  { id: "outros", label: "⚡ Outros" },
                ] as const
              ).map((tab) => {'''

if antigo_botoes_busca in conteudo:
    conteudo = conteudo.replace(antigo_botoes_busca, novo_botoes_busca)
    print("Botões da aba de busca atualizados!")
else:
    print("Aviso: Botões da aba de busca não encontrados.")

# 6. Adicionar Banner Destaque acima das pílulas de categorias
alvo_banner = '''        {/* Categorias em Pílulas Horizontais Elegantes */}'''

banner_html = '''        {/* Banner Destaque: Decks & Marcenaria Especializada */}
        <div
          style={{
            background: "linear-gradient(135deg, #451a03 0%, #78350f 100%)",
            color: "#ffffff",
            borderRadius: "16px",
            padding: "18px 24px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            boxShadow: "0 4px 14px rgba(69, 26, 3, 0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: "32px" }}>🪵</span>
            <div>
              <div style={{ fontSize: "16px", fontWeight: 800 }}>
                Novidade: Decks de Madeira, Marcenaria Especializada & Peças Técnicas
              </div>
              <div style={{ fontSize: "13px", color: "#fed7aa" }}>
                Construção e restauração de decks em cumaru, ipê e madeira plástica WPC para piscinas, reparos de móveis planejados, dobradiças com amortecedor slow, corrediças 45kg e venda de insumos com entrega imediata em Tangará da Serra.
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("decks_madeira");
                setBusca("");
              }}
              style={{
                background: "#f59e0b",
                color: "#451a03",
                border: "none",
                fontWeight: 800,
                fontSize: "13px",
                padding: "8px 16px",
                borderRadius: "10px",
                cursor: "pointer",
              }}
            >
              🪵 Decks de Madeira
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("marcenaria");
                setBusca("");
              }}
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.3)",
                fontWeight: 700,
                fontSize: "13px",
                padding: "8px 16px",
                borderRadius: "10px",
                cursor: "pointer",
              }}
            >
              🪚 Marcenaria & Móveis
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("materiais_madeira");
                setBusca("");
              }}
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.3)",
                fontWeight: 700,
                fontSize: "13px",
                padding: "8px 16px",
                borderRadius: "10px",
                cursor: "pointer",
              }}
            >
              📦 Insumos & Peças
            </button>
          </div>
        </div>

'''

if alvo_banner in conteudo:
    conteudo = conteudo.replace(alvo_banner, banner_html + alvo_banner)
    print("Banner destaque adicionado com sucesso!")
else:
    print("Aviso: Alvo do banner não encontrado.")

with open(ARQUIVO, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("LojaResolvePublica.tsx atualizado com êxito!")
