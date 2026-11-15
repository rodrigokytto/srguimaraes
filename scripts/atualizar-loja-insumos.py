#!/usr/bin/env python3
import re

caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/pages/LojaResolvePublica.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Lista de insumos rápidos recomendados para viatura
insumos_sugeridos_jsx = '''                {/* Insumos Homologados Recomendados para a Viatura Levar */}
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#15803d", display: "flex", alignItems: "center", gap: 5 }}>
                      <Boxes size={14} /> Peças & Insumos Homologados na Viatura (Opcional):
                    </span>
                    <span style={{ fontSize: "11px", color: "#166534", fontWeight: 600 }}>Pronta-entrega em TGA</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {[
                      { id: "mat-fita-auto", titulo: "Fita Autofusão 3M Scotch 23", preco: 38 },
                      { id: "mat-reparo-hydra", titulo: "Kit Reparo Válvula Hydra Max Deca", preco: 65 },
                      { id: "mat-disjuntor-din", titulo: "Disjuntor DIN 20A/40A Schneider", preco: 48 },
                      { id: "mat-pu40-selante", titulo: "Selante PU 40 Calhas Quartzolit", preco: 40 },
                      { id: "mat-fita-asfalto", titulo: "Fita Asfáltica Vedatudo 20cm", preco: 100 },
                      { id: "mat-capacitor-split", titulo: "Capacitor 35uF Motor/Split", preco: 35 },
                    ].map((item) => {
                      const jaAdicionado = servicosAgendando.some((s) => s.id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (jaAdicionado) {
                              setServicosAgendando(servicosAgendando.filter((s) => s.id !== item.id));
                            } else {
                              setServicosAgendando([
                                ...servicosAgendando,
                                {
                                  id: item.id,
                                  titulo: item.titulo,
                                  categoria: "sinapi_materiais",
                                  precoUnitario: item.preco,
                                  quantidade: 1,
                                  tempoEstimadoMinutos: 0,
                                },
                              ]);
                            }
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "6px 8px",
                            borderRadius: "6px",
                            border: jaAdicionado ? "2px solid #16a34a" : "1px solid #cbd5e1",
                            background: jaAdicionado ? "#dcfce7" : "#ffffff",
                            fontSize: "11px",
                            fontWeight: jaAdicionado ? 800 : 600,
                            color: jaAdicionado ? "#15803d" : "#334155",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "160px" }}>
                            {jaAdicionado ? "✓ " : "+ "}{item.titulo}
                          </span>
                          <span style={{ fontWeight: 800, color: "#16a34a", whiteSpace: "nowrap" }}>+R$ {item.preco}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>'''

alvo_lista_servicos = '''                {/* Lista de Serviços */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                  {servicosAgendando.map((s, _idx) => (
                    <div
                      key={`${s.id}-${s.titulo}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        background: "#f8fafc",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                        {s.quantidade}x {s.titulo}
                      </div>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a" }}>
                        R$ {s.precoUnitario * s.quantidade}
                      </div>
                    </div>
                  ))}
                </div>'''

novo_lista_servicos = '''                {/* Lista de Serviços e Insumos */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                  {servicosAgendando.map((s, idx) => (
                    <div
                      key={`${s.id}-${s.titulo}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        background: s.categoria === "sinapi_materiais" ? "#f0fdf4" : "#f8fafc",
                        borderRadius: "8px",
                        border: s.categoria === "sinapi_materiais" ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                          {s.quantidade}x {s.titulo}
                        </div>
                        {s.categoria === "sinapi_materiais" && (
                          <span style={{ fontSize: "10px", fontWeight: 700, color: "#16a34a" }}>
                            📦 Insumo original transportado na Viatura
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a" }}>
                          R$ {s.precoUnitario * s.quantidade}
                        </div>
                        {servicosAgendando.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setServicosAgendando(servicosAgendando.filter((_, i) => i !== idx))}
                            title="Remover item do agendamento"
                            style={{
                              background: "none",
                              border: "none",
                              color: "#ef4444",
                              cursor: "pointer",
                              padding: "2px",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>'''

if "Insumo original transportado na Viatura" not in conteudo:
    conteudo = conteudo.replace(alvo_lista_servicos, novo_lista_servicos + "\n\n" + insumos_sugeridos_jsx, 1)

with open(caminho, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("LojaResolvePublica.tsx atualizada com sucesso com sugestão de peças opcionais na Etapa 1!")
