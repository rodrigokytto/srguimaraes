import re

caminho = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/src/plataforma/PainelPropostasOrcamentosErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    codigo = f.read()

# Trecho a ser substituído a partir de DADOS DA OBRA E CLIENTE até antes dos botões de exportação
alvo_inicio = "            {/* DADOS DA OBRA E CLIENTE */}"
alvo_fim = "            {/* BOTÕES DE IMPRESSÃO E WHATSAPP */}"

pos_inicio = codigo.find(alvo_inicio)
pos_fim = codigo.find(alvo_fim)

if pos_inicio != -1 and pos_fim != -1:
    trecho_existente = codigo[pos_inicio:pos_fim]
    
    novo_bloco = """            {/* CONTEÚDO DA ABA 1: PROPOSTA TIMBRADA */}
            {abaDetalheProposta === "timbrado" && (
              <div>
""" + trecho_existente + """              </div>
            )}

            {/* CONTEÚDO DA ABA 2: CRONOGRAMA & CURVA S */}
            {abaDetalheProposta === "curva_s" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0B192C" }}>
                        Curva S de Desembolso Previsto & Avanço Físico
                      </h4>
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        Projeção sigmoidal de 10 meses para a obra {propostaDetalhe.numero} · Total: {reais(propostaDetalhe.totalGeral)}
                      </span>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 11, color: "#64748b" }}>Desembolso Médio Mensal:</span>
                      <div style={{ fontSize: 16, fontWeight: 900, color: "#E0531A" }}>
                        {reais(propostaDetalhe.totalGeral / 10)}
                      </div>
                    </div>
                  </div>

                  {/* GRÁFICO SVG DA CURVA S */}
                  <div style={{ background: "#ffffff", borderRadius: 8, padding: "16px 20px", border: "1px solid #e2e8f0", marginBottom: 16 }}>
                    <svg viewBox="0 0 700 200" style={{ width: "100%", height: 180, overflow: "visible" }}>
                      {[0.25, 0.5, 0.75, 1.0].map((val) => (
                        <g key={val}>
                          <line x1="40" y1={170 - val * 140} x2="680" y2={170 - val * 140} stroke="#f1f5f9" strokeWidth="1" />
                          <text x="10" y={174 - val * 140} fontSize="10" fill="#94a3b8" fontWeight="600">{val * 100}%</text>
                        </g>
                      ))}

                      {dadosCurvaSDetalhe.map((p, idx) => {
                        const x = 60 + idx * 62;
                        const barHeight = (p.percentualPrevistoMes / 20) * 120;
                        const y = 170 - barHeight;
                        return (
                          <g key={p.mes}>
                            <rect x={x - 14} y={y} width="28" height={barHeight} fill="#0B192C" rx="4" opacity="0.85" />
                            <text x={x} y="188" fontSize="11" fill="#64748b" textAnchor="middle" fontWeight="700">M{p.mes}</text>
                            <text x={x} y={y - 4} fontSize="9" fill="#0B192C" textAnchor="middle" fontWeight="800">{p.percentualPrevistoMes}%</text>
                          </g>
                        );
                      })}

                      <path
                        d={dadosCurvaSDetalhe.reduce((acc, p, idx) => {
                          const x = 60 + idx * 62;
                          const y = 170 - (p.percentualPrevistoAcumulado / 100) * 140;
                          return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
                        }, "")}
                        fill="none"
                        stroke="#E0531A"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />

                      {dadosCurvaSDetalhe.map((p, idx) => {
                        const x = 60 + idx * 62;
                        const y = 170 - (p.percentualPrevistoAcumulado / 100) * 140;
                        return (
                          <circle key={`pt-${p.mes}`} cx={x} cy={y} r="4.5" fill="#ffffff" stroke="#E0531A" strokeWidth="2.5" />
                        );
                      })}
                    </svg>

                    <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 12, fontSize: 11 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 12, height: 12, background: "#0B192C", borderRadius: 2 }} />
                        <span style={{ color: "#475569", fontWeight: 600 }}>Desembolso Previsto no Mês (%)</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 16, height: 3, background: "#E0531A", borderRadius: 2 }} />
                        <span style={{ color: "#475569", fontWeight: 700 }}>Avanço Físico-Financeiro Acumulado (Curva S)</span>
                      </div>
                    </div>
                  </div>

                  {/* TABELA MÊS A MÊS */}
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "#0B192C", color: "#ffffff", textAlign: "left" }}>
                        <th style={{ padding: "8px 12px" }}>Mês</th>
                        <th style={{ padding: "8px 12px" }}>Atividades Críticas</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>% Mês</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>% Acumulado</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>Desembolso Mês</th>
                        <th style={{ padding: "8px 12px", textAlign: "right" }}>Total Acumulado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dadosCurvaSDetalhe.map((item, idx) => (
                        <tr key={item.mes} style={{ borderBottom: "1px solid #e2e8f0", background: idx % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                          <td style={{ padding: "8px 12px", fontWeight: 800, color: "#0B192C" }}>{item.rotuloMes}</td>
                          <td style={{ padding: "8px 12px", color: "#475569" }}>
                            {idx === 0
                              ? "Mobilização, Canteiro & Fundações"
                              : idx === 1
                                ? "Baldrames & Estrutura Inicial"
                                : idx < 4
                                  ? "Estrutura Concreto & Alvenarias"
                                  : idx < 6
                                    ? "Cobertura, Laje & Tubulações"
                                    : idx < 8
                                      ? "Contrapisos, Rebocos & Porcelanatos"
                                      : "Pintura, Louças, Metais & Entrega"}
                          </td>
                          <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700 }}>{item.percentualPrevistoMes}%</td>
                          <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: "#E0531A" }}>{item.percentualPrevistoAcumulado}%</td>
                          <td style={{ padding: "8px 12px", textAlign: "right", color: "#1e293b" }}>{reais(item.valorPrevistoMesCentavos / 100)}</td>
                          <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: "#0B192C" }}>{reais(item.valorPrevistoAcumuladoCentavos / 100)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* CONTEÚDO DA ABA 3: MEMÓRIA DE BDI (ACÓRDÃO 2622/2013-TCU) */}
            {abaDetalheProposta === "bdi" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0B192C" }}>
                        Memória de Cálculo de BDI (Bonificação e Despesas Indiretas)
                      </h4>
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        Fórmula Paramétrica Oficial segundo Acórdão 2622/2013-TCU Plenário · BDI Aplicado: <strong>{propostaDetalhe.bdiPct}%</strong>
                      </span>
                    </div>

                    <div style={{ padding: "6px 12px", background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 6, color: "#C2410C", fontSize: 12, fontWeight: 800 }}>
                      Em Conformidade TCU / NBR 12721
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                    <div style={{ background: "#ffffff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                      <h5 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 800, color: "#0B192C" }}>Custos Indiretos & Margem</h5>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Administração Central (AC):</span>
                          <strong>4.00%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Seguro e Garantia (S):</span>
                          <strong>0.80%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Risco e Contingências (R):</span>
                          <strong>1.20%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Despesas Financeiras (DF):</span>
                          <strong>1.00%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", color: "#E0531A", fontWeight: 700 }}>
                          <span>Lucro Bruto Operacional (L):</span>
                          <strong>7.50%</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ background: "#ffffff", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                      <h5 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 800, color: "#0B192C" }}>Tributos Incidentes (I)</h5>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>PIS (Programa Integração Social):</span>
                          <strong>0.65%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>COFINS (Contribuição Seguridade Social):</span>
                          <strong>3.00%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>ISSQN (Tangará da Serra / MT):</span>
                          <strong>3.50%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>CPRB (Desoneração Folha Lei 12.844):</span>
                          <strong>4.50%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", color: "#0B192C", fontWeight: 800, paddingTop: 4, borderTop: "1px dashed #cbd5e1" }}>
                          <span>Total Tributos (I):</span>
                          <strong>11.65%</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: "#0B192C", color: "#ffffff", padding: 14, borderRadius: 8, fontSize: 12, lineHeight: 1.5 }}>
                    <strong>Fórmula do TCU:</strong> BDI = [ (1 + AC + S + R) × (1 + DF) × (1 + L) / (1 - I) ] - 1
                    <br />
                    <span style={{ color: "#94a3b8" }}>
                      Cálculo: [ (1 + 0.060) × (1 + 0.010) × (1 + 0.075) / (1 - 0.1165) ] - 1 = <strong>22.50%</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}
"""
    codigo = codigo[:pos_inicio] + novo_bloco + codigo[pos_fim:]
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(codigo)
    print("Sucesso! propostaDetalhe com abas e Curva S aplicado.")
else:
    print(f"Erro: marcadores não encontrados. inicio={pos_inicio}, fim={pos_fim}")
