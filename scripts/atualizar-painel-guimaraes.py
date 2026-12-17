#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys

ARQUIVO = "/home/ubuntu/projects/Imob_facil/apps/site-imobiliaria/src/plataforma/PainelCerebroAprendizadoGuimaraes.tsx"

with open(ARQUIVO, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Adicionar filtroCatResolve nos estados
alvo_estado = "  const [emitindoOS, setEmitindoOS] = useState<boolean>(false);"
novo_estado = """  const [emitindoOS, setEmitindoOS] = useState<boolean>(false);
  const [filtroCatResolve, setFiltroCatResolve] = useState<string>("todas");"""

if alvo_estado in conteudo:
    conteudo = conteudo.replace(alvo_estado, novo_estado, 1)
    print("Estado filtroCatResolve adicionado!")
else:
    print("Aviso: alvo_estado não encontrado.")

# 2. Adicionar pílulas de filtro antes dos checkboxes de serviços
alvo_checkboxes = """            {/* Checkboxes Rápidos dos Serviços */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Selecione os Serviços Tabelados para Compor a OS:
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 10 }}>
                {catalogoResolve.map((item) => {"""

novo_checkboxes = """            {/* Filtro por Categoria de Especialidade Técnica */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                  Selecione os Serviços Tabelados para Compor a OS ({catalogoResolve.length} itens disponíveis):
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[
                    { id: "todas", label: "Todas Especialidades" },
                    { id: "decks_madeira", label: "🪵 Decks de Madeira" },
                    { id: "marcenaria", label: "🪚 Marcenaria" },
                    { id: "materiais_madeira", label: "📦 Insumos & Peças" },
                    { id: "eletrica", label: "⚡ Elétrica" },
                    { id: "hidraulica", label: "💧 Hidráulica" },
                    { id: "climatizacao", label: "❄️ Split" },
                    { id: "pintura_reforma", label: "🎨 Pintura" },
                    { id: "pacotes", label: "📦 Pacotes" },
                  ].map((cat) => {
                    const ativo = filtroCatResolve === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFiltroCatResolve(cat.id)}
                        style={{
                          fontSize: 11,
                          fontWeight: ativo ? 800 : 600,
                          padding: "3px 8px",
                          borderRadius: 6,
                          border: ativo ? "1px solid #1e293b" : "1px solid #cbd5e1",
                          background: ativo ? "#1e293b" : "#ffffff",
                          color: ativo ? "#ffffff" : "#475569",
                          cursor: "pointer",
                        }}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 10 }}>
                {catalogoResolve
                  .filter((item) => filtroCatResolve === "todas" || item.categoria === filtroCatResolve)
                  .map((item) => {"""

if alvo_checkboxes in conteudo:
    conteudo = conteudo.replace(alvo_checkboxes, novo_checkboxes, 1)
    print("Checkboxes e pílulas de filtro adicionadas!")
else:
    print("Aviso: alvo_checkboxes não encontrado.")

# 3. Filtrar também os cards do catálogo geral
alvo_cards = """          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            {catalogoResolve.map((item) => ("""

novo_cards = """          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            {catalogoResolve
              .filter((item) => filtroCatResolve === "todas" || item.categoria === filtroCatResolve)
              .map((item) => ("""

if alvo_cards in conteudo:
    conteudo = conteudo.replace(alvo_cards, novo_cards, 1)
    print("Cards de catálogo filtrados com sucesso!")
else:
    print("Aviso: alvo_cards não encontrado.")

with open(ARQUIVO, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("PainelCerebroAprendizadoGuimaraes.tsx atualizado com êxito!")
