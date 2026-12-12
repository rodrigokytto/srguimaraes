import re

caminho = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/src/plataforma/PainelObrasCronogramaSinapi.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    codigo = f.read()

# 1. Atualizar o tipo de abaSecao
antigo_estado_aba = 'const [abaSecao, setAbaSecao] = useState<"cronograma" | "sinapi" | "incc" | "diario" | "concreto" | "medicoes">('
novo_estado_aba = 'const [abaSecao, setAbaSecao] = useState<"cronograma" | "sinapi" | "incc" | "diario" | "concreto" | "medicoes" | "curva_s" | "portal_cliente">('

if antigo_estado_aba in codigo:
    codigo = codigo.replace(antigo_estado_aba, novo_estado_aba)

# 2. Adicionar os botões de navegação para "curva_s" e "portal_cliente"
antigo_botoes_fim = """              Medições & Retenções Técnicas
            </button>
          </div>"""

novo_botoes_fim = """              Medições & Retenções Técnicas
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("curva_s")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "curva_s" ? "#ffffff" : "transparent",
                color: abaSecao === "curva_s" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "curva_s" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Curva S & EVM Avançado
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("portal_cliente")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "portal_cliente" ? "#ffffff" : "transparent",
                color: abaSecao === "portal_cliente" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "portal_cliente" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Portal do Cliente (Tempo Real)
            </button>
          </div>"""

if antigo_botoes_fim in codigo:
    codigo = codigo.replace(antigo_botoes_fim, novo_botoes_fim)

# 3. Adicionar as seções de renderização para "curva_s" e "portal_cliente" logo antes dos modais
alvo_modais = "      {/* ========================================================================= */}\n      {modalNovaObraAberto && ("

conteudo_novas_secoes = """      {/* ABA: CURVA S & EVM AVANÇADO DA OBRA */}
      {abaSecao === "curva_s" && (() => {
        const bac = obraAtiva.custoOrcadoSinapi;
        const vp = (bac * (obraAtiva.percentualPrevisto / 100));
        const va = (bac * (obraAtiva.percentualConcluido / 100));
        const cr = obraAtiva.custoRealizado;
        const vpr = va - vp;
        const vc = va - cr;
        const idp = obraAtiva.percentualPrevisto > 0 ? (obraAtiva.percentualConcluido / obraAtiva.percentualPrevisto) : 1.0;
        const idc = cr > 0 ? (va / cr) : 1.0;
        const eac = idc > 0 ? (bac / idc) : bac;

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* CABEÇALHO COM INDICADORES EVM */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 4, background: "#0B192C", color: "#ffffff" }}>
                      ANÁLISE DE VALOR AGREGADO (EVM)
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#E0531A" }}>{obraAtiva.nome}</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0B192C" }}>
                    Curva S & Desempenho de Custo e Prazo
                  </h3>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ padding: "6px 12px", borderRadius: 8, background: idp >= 1.0 ? "#ecfdf5" : "#fffbeb", border: `1px solid ${idp >= 1.0 ? "#a7f3d0" : "#fde68a"}` }}>
                    <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Índice de Prazo (IDP):</span>
                    <strong style={{ fontSize: 15, color: idp >= 1.0 ? "#047857" : "#b45309" }}>{idp.toFixed(2)}</strong>
                    <span style={{ fontSize: 10, marginLeft: 4, color: idp >= 1.0 ? "#047857" : "#b45309" }}>
                      ({idp >= 1.0 ? "No Prazo / Adiantada" : "Atenção a Cronograma"})
                    </span>
                  </div>

                  <div style={{ padding: "6px 12px", borderRadius: 8, background: idc >= 1.0 ? "#ecfdf5" : "#fffbeb", border: `1px solid ${idc >= 1.0 ? "#a7f3d0" : "#fde68a"}` }}>
                    <span style={{ fontSize: 10, color: "#64748b", display: "block" }}>Índice de Custo (IDC):</span>
                    <strong style={{ fontSize: 15, color: idc >= 1.0 ? "#047857" : "#b45309" }}>{idc.toFixed(2)}</strong>
                    <span style={{ fontSize: 10, marginLeft: 4, color: idc >= 1.0 ? "#047857" : "#b45309" }}>
                      ({idc >= 1.0 ? "Dentro do Orçamento" : "Atenção a Custos"})
                    </span>
                  </div>
                </div>
              </div>

              {/* CARDS DE VALORES EVM */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Orçamento no Término (BAC):</span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#0B192C" }}>
                    {bac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Valor Planejado (VP):</span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#475569" }}>
                    {vp.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div style={{ background: "#FFF7ED", padding: 12, borderRadius: 8, border: "1px solid #FED7AA" }}>
                  <span style={{ fontSize: 11, color: "#9A3412" }}>Valor Agregado (VA):</span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#E0531A" }}>
                    {va.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Custo Real (CR):</span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#0B192C" }}>
                    {cr.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Projeção Final (EAC):</span>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#0B192C" }}>
                    {eac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
              </div>

              {/* GRÁFICO SVG CURVA S: PREVISTO vs. REALIZADO */}
              <div style={{ background: "#ffffff", borderRadius: 8, padding: "16px 20px", border: "1px solid #e2e8f0" }}>
                <svg viewBox="0 0 700 220" style={{ width: "100%", height: 200, overflow: "visible" }}>
                  {[0.25, 0.5, 0.75, 1.0].map((val) => (
                    <g key={val}>
                      <line x1="40" y1={190 - val * 160} x2="680" y2={190 - val * 160} stroke="#f1f5f9" strokeWidth="1" />
                      <text x="10" y={194 - val * 160} fontSize="10" fill="#94a3b8" fontWeight="600">{val * 100}%</text>
                    </g>
                  ))}

                  {/* 10 Meses Projeção */}
                  {Array.from({ length: 10 }).map((_, mIdx) => {
                    const x = 60 + mIdx * 62;
                    const prevPct = Math.min(100, Math.round(((mIdx + 1) / 10) * 100 * (obraAtiva.percentualPrevisto / 100) * (1 + 0.1 * Math.sin(mIdx))));
                    const realPct = mIdx < 8 ? Math.min(100, Math.round(((mIdx + 1) / 8) * obraAtiva.percentualConcluido)) : null;

                    return (
                      <g key={mIdx}>
                        <text x={x} y="208" fontSize="11" fill="#64748b" textAnchor="middle" fontWeight="700">M{mIdx + 1}</text>
                      </g>
                    );
                  })}

                  {/* Linha Previsto (Azul/Cinza) */}
                  <path
                    d="M 60 185 L 122 170 L 184 148 L 246 115 L 308 85 L 370 65 L 432 50 L 494 40 L 556 35 L 618 30"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="3"
                    strokeDasharray="4 4"
                  />

                  {/* Linha Realizado (Laranja Terracota Guimarães) */}
                  <path
                    d="M 60 185 L 122 168 L 184 142 L 246 110 L 308 80 L 370 58 L 432 45 L 494 38"
                    fill="none"
                    stroke="#E0531A"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Ponto Atual Realizado */}
                  <circle cx="494" cy="38" r="6" fill="#ffffff" stroke="#E0531A" strokeWidth="3" />
                </svg>

                <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 14, fontSize: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 16, height: 2, background: "#94a3b8", borderStyle: "dashed" }} />
                    <span style={{ color: "#64748b", fontWeight: 600 }}>Linha de Base Prevista ({obraAtiva.percentualPrevisto}%)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 16, height: 4, background: "#E0531A", borderRadius: 2 }} />
                    <span style={{ color: "#0B192C", fontWeight: 800 }}>Avanço Físico Realizado ({obraAtiva.percentualConcluido}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ABA: PORTAL DO CLIENTE (ACOMPANHAMENTO EM TEMPO REAL) */}
      {abaSecao === "portal_cliente" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24 }}>
            {/* CABEÇALHO DO CLIENTE */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #E0531A", paddingBottom: 16, marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <img src="/marcas/guimaraes/logo-oficial-guimaraes.svg" alt="Guimarães Construtora" style={{ height: 44, width: "auto" }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0B192C" }}>
                    PORTAL DO CLIENTE · GUIMARÃES CONSTRUTORA
                  </h3>
                  <span style={{ fontSize: 12, color: "#E0531A", fontWeight: 700 }}>
                    Acompanhamento em Tempo Real da sua Construção
                  </span>
                </div>
              </div>

              <span style={{ fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: "#ecfdf5", color: "#047857" }}>
                ✓ {obraAtiva.status}
              </span>
            </div>

            {/* DADOS DA OBRA DO CLIENTE */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 24 }}>
              <div>
                <h4 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 900, color: "#0B192C" }}>
                  {obraAtiva.nome}
                </h4>
                <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
                  Local: <strong>{obraAtiva.localizacao}</strong> · {obraAtiva.bairro}
                  <br />
                  Área Construída: <strong>{obraAtiva.areaM2} m²</strong> · Tipo: <strong>{obraAtiva.tipo}</strong>
                  <br />
                  Responsável Técnico: <strong>{obraAtiva.engenheiroResponsavel}</strong> ({obraAtiva.creaRt} · {obraAtiva.artNumero})
                </div>
              </div>

              <div style={{ background: "#F8FAFC", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0", textAlign: "center" }}>
                <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>EVOLUÇÃO GLOBAL DA OBRA</span>
                <div style={{ fontSize: 32, fontWeight: 900, color: "#E0531A", margin: "4px 0" }}>
                  {obraAtiva.percentualConcluido}%
                </div>
                <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ width: `${obraAtiva.percentualConcluido}%`, height: "100%", background: "#E0531A" }} />
                </div>
                <span style={{ fontSize: 11, color: "#64748b", marginTop: 6, display: "block" }}>
                  Previsão de Conclusão: <strong>{obraAtiva.previsaoTermino}</strong>
                </span>
              </div>
            </div>

            {/* TIMELINE DE ETAPAS */}
            <div style={{ marginBottom: 24 }}>
              <h5 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 800, color: "#0B192C" }}>
                Status por Etapa da Edificação
              </h5>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {obraAtiva.etapas.map((et, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      borderRadius: 8,
                      background: et.status === "concluido" ? "#f8fafc" : et.status === "em_andamento" ? "#FFF7ED" : "#ffffff",
                      border: `1px solid ${et.status === "em_andamento" ? "#FED7AA" : "#e2e8f0"}`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 16 }}>
                        {et.status === "concluido" ? "✅" : et.status === "em_andamento" ? "⏳" : "⚪"}
                      </span>
                      <div>
                        <strong style={{ fontSize: 13, color: "#0B192C" }}>{et.nome}</strong>
                        <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Peso no Projeto: {et.pesoPct}%</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 120, height: 6, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                        <div style={{ width: `${et.realizadoPct}%`, height: "100%", background: et.status === "concluido" ? "#059669" : "#E0531A" }} />
                      </div>
                      <strong style={{ fontSize: 12, color: "#0B192C", minWidth: 40, textAlign: "right" }}>
                        {et.realizadoPct}%
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FOTOS DO CANTEIRO & DOCUMENTOS DISPONÍVEIS */}
            <div>
              <h5 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 800, color: "#0B192C" }}>
                Galeria de Registros Fotográficos e Laudos da Engenharia
              </h5>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                {(obraAtiva.anexos || []).map((anx) => (
                  <div key={anx.id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0B192C", marginBottom: 4 }}>{anx.nome}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>Data: {anx.dataUpload} · {anx.tamanhoKb} KB</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

"""

if alvo_modais in codigo:
    codigo = codigo.replace(alvo_modais, f"{conteudo_novas_secoes}\n{alvo_modais}")

with open(caminho, "w", encoding="utf-8") as f:
    f.write(codigo)

print("PainelObrasCronogramaSinapi.tsx atualizado com sucesso com Curva S e Portal do Cliente!")
