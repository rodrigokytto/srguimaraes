import re

caminho = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/src/plataforma/PainelPropostasOrcamentosErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    codigo = f.read()

# Substituir o interior do modalSeletorMaterial
antigo_modal_seletor = """      {/* MODAL SELETOR DE MATERIAIS DO CATÁLOGO SINAPI-MT */}
      {modalSeletorMaterial && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 820,
              width: "100%",
              maxHeight: "86vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0B192C" }}>
                  Catálogo de Materiais & Insumos SINAPI-MT
                </h4>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Selecione materiais homologados com preços de referência de Tangará da Serra e Mato Grosso
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalSeletorMaterial(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <Search
                  size={16}
                  color="#94a3b8"
                  style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                />
                <input
                  type="text"
                  placeholder="Buscar porcelanato, cimento, aço, tubo, telha..."
                  value={buscaMaterial}
                  onChange={(e) => setBuscaMaterial(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <select
                value={categoriaMaterial}
                onChange={(e) => setCategoriaMaterial(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="">Todas as Categorias</option>
                {categoriasDoCatalogo.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {materiaisFiltrados.map((mat) => (
                <div
                  key={mat.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div style={{ flex: 1, paddingRight: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#E0531A",
                          color: "#ffffff",
                        }}
                      >
                        {mat.codigo}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{mat.categoria}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0B192C", marginTop: 2 }}>{mat.descricao}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      Unidade: <strong>{mat.unidade}</strong> · Marcas: {mat.marcaSugerida || "Homologadas"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <strong style={{ fontSize: 15, color: "#0B192C" }}>
                      {reais((mat.precoReferenciaCentavos || 0) / 100)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleSelecionarMaterialCatalogo(mat)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "none",
                        background: "#E0531A",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Inserir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}"""

novo_modal_seletor = """      {/* MODAL SELETOR DE MATERIAIS & COMPOSIÇÕES ANALÍTICAS DE ENGENHARIA */}
      {modalSeletorMaterial && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 880,
              width: "100%",
              maxHeight: "88vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0B192C" }}>
                  Catálogo Técnico Guimarães Construtora & SINAPI-MT
                </h4>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Selecione composições unitárias completas com coeficientes ou insumos pontuais de Mato Grosso
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalSeletorMaterial(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            {/* SELETOR DE MODO: COMPOSIÇÕES ANALÍTICAS vs. INSUMOS SINAPI */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => setTipoSeletor("composicoes")}
                style={{
                  flex: 1,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  background: tipoSeletor === "composicoes" ? "#ffffff" : "transparent",
                  color: tipoSeletor === "composicoes" ? "#E0531A" : "#64748b",
                  boxShadow: tipoSeletor === "composicoes" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Composições Analíticas Guimarães ({COMPOSICOES_GUIMARAES.length} CPUs com Insumos + Mão de Obra)
              </button>
              <button
                type="button"
                onClick={() => setTipoSeletor("materiais")}
                style={{
                  flex: 1,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  background: tipoSeletor === "materiais" ? "#ffffff" : "transparent",
                  color: tipoSeletor === "materiais" ? "#E0531A" : "#64748b",
                  boxShadow: tipoSeletor === "materiais" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Insumos Isolados SINAPI-MT (7.549 Itens)
              </button>
            </div>

            {/* BUSCA E FILTROS */}
            {tipoSeletor === "composicoes" ? (
              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <Search
                    size={16}
                    color="#94a3b8"
                    style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                  />
                  <input
                    type="text"
                    placeholder="Buscar composição (ex: alvenaria, concreto fck 30, porcelanato, telha, pintura)..."
                    value={buscaComposicao}
                    onChange={(e) => setBuscaComposicao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px 8px 36px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <select
                  value={etapaComposicaoFiltro}
                  onChange={(e) => setEtapaComposicaoFiltro(e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="">Todas as Etapas</option>
                  <option value="preliminares">01. Serviços Preliminares</option>
                  <option value="fundacoes">02. Fundações & Contenções</option>
                  <option value="estrutura">03. Estrutura de Concreto</option>
                  <option value="alvenaria">04. Alvenarias & Fechamentos</option>
                  <option value="cobertura">05. Cobertura & Impermeabilização</option>
                  <option value="instalacoes">06. Instalações Hidro/Elétricas</option>
                  <option value="revestimentos">08. Revestimentos & Porcelanatos</option>
                  <option value="pintura">09. Pinturas & Vernizes</option>
                  <option value="esquadrias">10. Esquadrias & Vidros</option>
                  <option value="loucas">11. Louças & Bancadas</option>
                  <option value="limpeza">12. Limpeza Pós-Obra</option>
                </select>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <Search
                    size={16}
                    color="#94a3b8"
                    style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                  />
                  <input
                    type="text"
                    placeholder="Buscar material (porcelanato, cimento, aço, tubo, telha...)"
                    value={buscaMaterial}
                    onChange={(e) => setBuscaMaterial(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px 8px 36px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <select
                  value={categoriaMaterial}
                  onChange={(e) => setCategoriaMaterial(e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="">Todas as Categorias</option>
                  {categoriasDoCatalogo.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* LISTAGEM CONFORME O MODO SELECIONADO */}
            {tipoSeletor === "composicoes" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {composicoesFiltradas.map((comp) => {
                  const estaExpandida = cpuExpandidaId === comp.codigo;
                  return (
                    <div
                      key={comp.codigo}
                      style={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                        padding: "14px 16px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div style={{ flex: 1, paddingRight: 16 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 800,
                                padding: "2px 8px",
                                borderRadius: 4,
                                background: "#0B192C",
                                color: "#ffffff",
                              }}
                            >
                              {comp.codigo}
                            </span>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: 4,
                                background: "#FFF7ED",
                                color: "#E0531A",
                                border: "1px solid #FED7AA",
                              }}
                            >
                              SINAPI {comp.sinapiReferencia}
                            </span>
                            <span style={{ fontSize: 11, color: "#64748b" }}>{comp.etapaNome}</span>
                            <span style={{ fontSize: 11, color: "#94a3b8" }}>· {comp.normaAbnt}</span>
                          </div>

                          <div style={{ fontSize: 14, fontWeight: 800, color: "#0B192C" }}>{comp.titulo}</div>
                          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                            {comp.descricaoTecnica}
                          </p>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, minWidth: 160 }}>
                          <div style={{ textAlign: "right" }}>
                            <span style={{ fontSize: 11, color: "#64748b" }}>Custo Direto:</span>
                            <div style={{ fontSize: 15, fontWeight: 900, color: "#0B192C" }}>
                              {reais(comp.custoDireto)}/{comp.unidade}
                            </div>
                            <span style={{ fontSize: 10, color: "#E0531A", fontWeight: 700 }}>
                              + BDI {comp.bdiPct}% = {reais(comp.precoVendaUnitario)}/{comp.unidade}
                            </span>
                          </div>

                          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                            <button
                              type="button"
                              onClick={() => setCpuExpandidaId(estaExpandida ? null : comp.codigo)}
                              style={{
                                padding: "5px 10px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#475569",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {estaExpandida ? "Ocultar Insumos" : `Ver ${comp.insumos.length} Insumos`}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSelecionarComposicaoCatalogo(comp, 1)}
                              style={{
                                padding: "6px 12px",
                                borderRadius: 6,
                                border: "none",
                                background: "#E0531A",
                                color: "#ffffff",
                                fontSize: 12,
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              Inserir CPU
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* DETALHAMENTO ANALÍTICO DA COMPOSIÇÃO (INSUMOS E MÃO DE OBRA) */}
                      {estaExpandida && (
                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #cbd5e1" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                            <thead>
                              <tr style={{ background: "#e2e8f0", color: "#334155", textAlign: "left" }}>
                                <th style={{ padding: "4px 8px" }}>Código</th>
                                <th style={{ padding: "4px 8px" }}>Tipo</th>
                                <th style={{ padding: "4px 8px" }}>Descrição do Insumo / Mão de Obra</th>
                                <th style={{ padding: "4px 8px", textAlign: "right" }}>Coeficiente</th>
                                <th style={{ padding: "4px 8px", textAlign: "right" }}>Preço Unit.</th>
                                <th style={{ padding: "4px 8px", textAlign: "right" }}>Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {comp.insumos.map((ins, iIdx) => (
                                <tr key={iIdx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                  <td style={{ padding: "4px 8px", fontFamily: "monospace", color: "#64748b" }}>{ins.codigo}</td>
                                  <td style={{ padding: "4px 8px" }}>
                                    <span
                                      style={{
                                        fontSize: 9,
                                        fontWeight: 800,
                                        padding: "1px 5px",
                                        borderRadius: 3,
                                        background: ins.tipo === "mao_de_obra" ? "#FEF3C7" : ins.tipo === "equipamento" ? "#F1F5F9" : "#E0F2FE",
                                        color: ins.tipo === "mao_de_obra" ? "#B45309" : ins.tipo === "equipamento" ? "#475569" : "#0369A1",
                                      }}
                                    >
                                      {ins.tipo === "mao_de_obra" ? "Mão de Obra" : ins.tipo === "equipamento" ? "Equip." : "Material"}
                                    </span>
                                  </td>
                                  <td style={{ padding: "4px 8px", color: "#1e293b", fontWeight: 600 }}>{ins.descricao}</td>
                                  <td style={{ padding: "4px 8px", textAlign: "right" }}>{ins.coeficiente} {ins.unidade}</td>
                                  <td style={{ padding: "4px 8px", textAlign: "right" }}>{reais(ins.precoUnitario)}</td>
                                  <td style={{ padding: "4px 8px", textAlign: "right", fontWeight: 700, color: "#0B192C" }}>{reais(ins.subtotal)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {materiaisFiltrados.map((mat) => (
                  <div
                    key={mat.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                    }}
                  >
                    <div style={{ flex: 1, paddingRight: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "#E0531A",
                            color: "#ffffff",
                          }}
                        >
                          {mat.codigo}
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>{mat.categoria}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0B192C", marginTop: 2 }}>{mat.descricao}</div>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        Unidade: <strong>{mat.unidade}</strong> · Marcas: {mat.marcaSugerida || "Homologadas"}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <strong style={{ fontSize: 15, color: "#0B192C" }}>
                        {reais((mat.precoReferenciaCentavos || 0) / 100)}
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleSelecionarMaterialCatalogo(mat)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "#E0531A",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Inserir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}"""

if antigo_modal_seletor in codigo:
    codigo = codigo.replace(antigo_modal_seletor, novo_modal_seletor)

# Agora no modal propostaDetalhe, adicionar abas e botão de imprimir
antigo_botao_fechar_detalhe = """              <button
                type="button"
                onClick={() => setPropostaDetalhe(null)}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>"""

novo_botao_fechar_detalhe = """              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#0B192C",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPropostaDetalhe(null)}
                  style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#94a3b8" }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* ABAS DO DETALHE DA PROPOSTA TIMBRADA */}
            <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 3, borderRadius: 8, marginBottom: 18 }}>
              <button
                type="button"
                onClick={() => setAbaDetalheProposta("timbrado")}
                style={{
                  flex: 1,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: abaDetalheProposta === "timbrado" ? "#ffffff" : "transparent",
                  color: abaDetalheProposta === "timbrado" ? "#E0531A" : "#64748b",
                  boxShadow: abaDetalheProposta === "timbrado" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Proposta Timbrada
              </button>
              <button
                type="button"
                onClick={() => setAbaDetalheProposta("curva_s")}
                style={{
                  flex: 1,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: abaDetalheProposta === "curva_s" ? "#ffffff" : "transparent",
                  color: abaDetalheProposta === "curva_s" ? "#E0531A" : "#64748b",
                  boxShadow: abaDetalheProposta === "curva_s" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Cronograma & Curva S (EVM)
              </button>
              <button
                type="button"
                onClick={() => setAbaDetalheProposta("bdi")}
                style={{
                  flex: 1,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: abaDetalheProposta === "bdi" ? "#ffffff" : "transparent",
                  color: abaDetalheProposta === "bdi" ? "#E0531A" : "#64748b",
                  boxShadow: abaDetalheProposta === "bdi" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                BDI Regulatório TCU
              </button>
            </div>"""

if antigo_botao_fechar_detalhe in codigo:
    codigo = codigo.replace(antigo_botao_fechar_detalhe, novo_botao_fechar_detalhe)

with open(caminho, "w", encoding="utf-8") as f:
    f.write(codigo)

print("PainelPropostasOrcamentosErpKytto.tsx atualizado com sucesso (Parte 2)!")
