#!/usr/bin/env python3
import re

caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/plataforma/PainelServicosPrecosErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Adicionar botão de Histórico na coluna de Ações da tabela
alvo_botoes_acao = '''                          <button
                            type="button"
                            onClick={() => abrirEditarServico(srv)}
                            title="Editar serviço e dados fiscais completos"'''

novo_botoes_acao = '''                          <button
                            type="button"
                            onClick={() => setModalHistoricoServico(srv)}
                            title="Histórico de auditoria e alterações de preços"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 30,
                              height: 30,
                              background: "#eff6ff",
                              border: "1px solid #bfdbfe",
                              borderRadius: 6,
                              color: "#2563eb",
                              cursor: "pointer",
                            }}
                          >
                            <History size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirEditarServico(srv)}
                            title="Editar serviço e dados fiscais completos"'''

if "setModalHistoricoServico(srv)" not in conteudo:
    conteudo = conteudo.replace(alvo_botoes_acao, novo_botoes_acao, 1)

# 2. Exibir badge de materiais sugeridos na coluna de DADOS FISCAIS TGA
alvo_coluna_fiscais = '''                          <span style={{ color: "#16a34a", fontWeight: 700 }}>ISSQN TGA: {srv.issqn || 2.0}%</span>
                          <span style={{ color: "#64748b" }}>CFOP: {srv.cfop || "5.933"}</span>
                        </div>'''

novo_coluna_fiscais = '''                          <span style={{ color: "#16a34a", fontWeight: 700 }}>ISSQN TGA: {srv.issqn || 2.0}%</span>
                          <span style={{ color: "#64748b" }}>CFOP: {srv.cfop || "5.933"}</span>
                          {srv.materiaisSugeridos && srv.materiaisSugeridos.length > 0 && (
                            <span
                              style={{
                                color: "#0284c7",
                                fontWeight: 700,
                                background: "#f0f9ff",
                                border: "1px solid #bae6fd",
                                borderRadius: 4,
                                padding: "1px 4px",
                                width: "fit-content",
                                fontSize: 10,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                              }}
                              title={`Materiais do Almoxarifado sugeridos: ${srv.materiaisSugeridos.join(", ")}`}
                            >
                              <Boxes size={10} /> {srv.materiaisSugeridos.length} insumos viatura
                            </span>
                          )}
                        </div>'''

if "insumos viatura" not in conteudo:
    conteudo = conteudo.replace(alvo_coluna_fiscais, novo_coluna_fiscais, 1)

# 3. Enriquecer o Modal Rápido de Alterar Valor com Decomposição Tributária, Motivo, Responsável e Histórico
alvo_simulador_fiscal = '''              {/* Simulador Fiscal e Pagamentos */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: "12px 14px",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Pix à Vista (-5% desconto):</span>
                  <strong style={{ color: "#16a34a" }}>{reais(valorRapidoInput * 0.95)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Cartão até 12x:</span>
                  <span style={{ color: "#0f172a", fontWeight: 600 }}>12x de {reais(valorRapidoInput / 12)}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderTop: "1px dashed #cbd5e1",
                    paddingTop: 4,
                  }}
                >
                  <span style={{ color: "#64748b" }}>ISSQN Municipal (2% Tangará):</span>
                  <span style={{ color: "#334155", fontWeight: 600 }}>{reais(valorRapidoInput * 0.02)}</span>
                </div>
              </div>'''

novo_simulador_fiscal = '''              {/* Motivo e Responsável pelo Reajuste */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Motivo da Alteração
                  </label>
                  <input
                    type="text"
                    value={motivoRapidoInput}
                    onChange={(e) => setMotivoRapidoInput(e.target.value)}
                    placeholder="Ex: Reajuste anual combustíveis, correção de margem..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                      color: "#0f172a",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Responsável / Autorizante
                  </label>
                  <input
                    type="text"
                    value={responsavelRapidoInput}
                    onChange={(e) => setResponsavelRapidoInput(e.target.value)}
                    placeholder="Ex: Diretoria Comercial"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                      color: "#0f172a",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              {/* Decomposição Tributária Oficial Tangará da Serra */}
              {(() => {
                const trib = decomporTributosMaoDeObra(valorRapidoInput, modalAlterarValor.issqn || 2.0);
                return (
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: 10,
                      padding: "12px 14px",
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ fontWeight: 800, color: "#0f172a", display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", paddingBottom: 4 }}>
                      <span>Decomposição Tributária & Financeira (TGA)</span>
                      <span style={{ color: "#0284c7" }}>LC 116 / CFOP 5.933</span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>ISSQN Municipal TGA (2,00%):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.issqn)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>PIS / COFINS / CSLL (4,65% federal):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.pisCofinsCsll)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>IRRF PJ (1,50%):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.irrfPj)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed #cbd5e1", paddingTop: 4 }}>
                      <span style={{ color: "#16a34a", fontWeight: 700 }}>Margem Líquida Estimada:</span>
                      <strong style={{ color: "#16a34a" }}>
                        {reais(trib.liquidoAproximado)} ({((trib.liquidoAproximado / (valorRapidoInput || 1)) * 100).toFixed(1)}%)
                      </strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Pix à Vista (-5% desconto):</span>
                      <strong style={{ color: "#16a34a" }}>{reais(trib.descontoPix)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Parcelamento no Cartão (até 12x):</span>
                      <span style={{ color: "#0f172a", fontWeight: 600 }}>12x de {reais(trib.parcelaCartao12x)}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Materiais Vinculados da Viatura */}
              {modalAlterarValor.materiaisSugeridos && modalAlterarValor.materiaisSugeridos.length > 0 && (
                <div style={{ background: "#f0f9ff", borderRadius: 8, padding: "10px 12px", border: "1px solid #bae6fd", fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: "#0369a1", marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
                    <Boxes size={13} /> Insumos do Almoxarifado sugeridos para as viaturas:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {modalAlterarValor.materiaisSugeridos.map((cod) => (
                      <span key={cod} style={{ background: "#ffffff", padding: "2px 8px", borderRadius: 4, border: "1px solid #93c5fd", fontWeight: 700, color: "#1e40af", fontSize: 11 }}>
                        {cod}
                      </span>
                    ))}
                    {onNavegarParaMateriais && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalAlterarValor(null);
                          onNavegarParaMateriais();
                        }}
                        style={{ background: "#0284c7", color: "#ffffff", border: "none", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                      >
                        Abrir Almoxarifado →
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Histórico Recente de Alterações */}
              {modalAlterarValor.historicoPrecos && modalAlterarValor.historicoPrecos.length > 0 && (
                <div style={{ background: "#fffbeb", borderRadius: 8, padding: "10px 12px", border: "1px solid #fef3c7", fontSize: 11 }}>
                  <div style={{ fontWeight: 800, color: "#92400e", marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
                    <History size={13} /> Histórico de Alterações Recentes:
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {modalAlterarValor.historicoPrecos.slice(0, 3).map((hist, idx) => (
                      <div key={idx} style={{ display: "flex", justifyContent: "space-between", color: "#78350f" }}>
                        <span>{hist.data}: {reais(hist.precoAnterior)} → <strong>{reais(hist.novoPreco)}</strong> ({hist.responsavel})</span>
                        <span style={{ fontSize: 10, color: "#a16207" }}>{hist.motivo}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}'''

if "Decomposição Tributária & Financeira (TGA)" not in conteudo:
    conteudo = conteudo.replace(alvo_simulador_fiscal, novo_simulador_fiscal, 1)

# 4. Adicionar campo de materiais sugeridos no Modal de Edição Completa
alvo_modal_edicao_botoes = '''              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalEdicaoAberto(false)}'''

novo_modal_edicao_campo_materiais = '''              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Códigos de Insumos Sugeridos do Almoxarifado (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={formMateriaisSugeridosTexto}
                  onChange={(e) => setFormMateriaisSugeridosTexto(e.target.value)}
                  placeholder="Ex: MAT-001, MAT-005, MAT-012"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    color: "#0f172a",
                    outline: "none",
                  }}
                />
                <span style={{ fontSize: 11, color: "#64748b", marginTop: 2, display: "block" }}>
                  Vincula automaticamente as peças e ferramentas que a viatura do técnico deve carregar para esta ordem.
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalEdicaoAberto(false)}'''

if "Códigos de Insumos Sugeridos do Almoxarifado" not in conteudo:
    conteudo = conteudo.replace(alvo_modal_edicao_botoes, novo_modal_edicao_campo_materiais, 1)

# 5. Adicionar Modal Dedicado de Histórico de Auditoria antes do final do componente
modal_historico_completo = '''      {/* ========================================================================= */}
      {/* MODAL 5: HISTÓRICO DE AUDITORIA E ALTERAÇÕES DE PREÇOS                    */}
      {/* ========================================================================= */}
      {modalHistoricoServico && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 580,
              width: "100%",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#eff6ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#2563eb",
                  }}
                >
                  <History size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Histórico de Auditoria de Preços
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {modalHistoricoServico.id} · {modalHistoricoServico.titulo}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalHistoricoServico(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <div style={{ background: "#f1f5f9", padding: "12px 16px", borderRadius: 8, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Preço Vigente Atual</span>
                  <span style={{ fontSize: 20, fontWeight: 900, color: "#16a34a" }}>{reais(modalHistoricoServico.preco)}</span>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Tributação Municipal</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>ISSQN {modalHistoricoServico.issqn || 2.0}% (TGA)</span>
                </div>
              </div>

              <h4 style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 12 }}>
                Linha do Tempo de Alterações
              </h4>

              {modalHistoricoServico.historicoPrecos && modalHistoricoServico.historicoPrecos.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {modalHistoricoServico.historicoPrecos.map((hist, idx) => {
                    const diff = hist.novoPreco - hist.precoAnterior;
                    const diffPercent = hist.precoAnterior > 0 ? ((diff / hist.precoAnterior) * 100).toFixed(1) : "0";
                    return (
                      <div
                        key={idx}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: 8,
                          padding: "12px 14px",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                            {hist.data}
                          </span>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: diff >= 0 ? "#dcfce7" : "#fee2e2",
                              color: diff >= 0 ? "#16a34a" : "#dc2626",
                            }}
                          >
                            {diff >= 0 ? `+${diffPercent}%` : `${diffPercent}%`}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 14 }}>
                          <span style={{ color: "#64748b", textDecoration: "line-through" }}>{reais(hist.precoAnterior)}</span>
                          <span style={{ fontWeight: 900, color: "#0f172a" }}>→ {reais(hist.novoPreco)}</span>
                        </div>

                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2, display: "flex", justifyContent: "space-between" }}>
                          <span><strong>Responsável:</strong> {hist.responsavel}</span>
                          <span><strong>Motivo:</strong> {hist.motivo || "Ajuste operacional"}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "24px 0", color: "#64748b", fontSize: 13 }}>
                  <History size={32} color="#cbd5e1" style={{ marginBottom: 8 }} />
                  <p style={{ margin: 0 }}>Nenhuma alteração registrada após a homologação inicial deste serviço.</p>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setModalHistoricoServico(null)}
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    background: "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Fechar Histórico
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
'''

if "MODAL 5: HISTÓRICO DE AUDITORIA" not in conteudo:
    # Inserir antes de "</main>" ou no final antes do último div
    pos = conteudo.rfind("    </div>\n  );\n}")
    if pos != -1:
        conteudo = conteudo[:pos] + modal_historico_completo + "\n" + conteudo[pos:]

with open(caminho, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("PainelServicosPrecosErpKytto.tsx enriquecido com sucesso com histórico, decomposição e materiais!")
