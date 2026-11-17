import { CheckCircle2, FileText, PieChart, Plus, Printer } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface SplitItem {
  papel: string;
  nome: string;
  creci?: string;
  percentual: number;
  valorBruto: number;
  retencaoIss: number;
  retencaoIrrf: number;
  valorLiquido: number;
  chavePix: string;
  statusPagamento: string;
  reciboRpaEmitido: boolean;
}

interface Rateio {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: string;
  valorNegocio: number;
  comissaoBrutaTotal: number;
  percentualComissaoTotal: number;
  split: SplitItem[];
  dataFechamento: string;
}

export function RateioComissoesPage() {
  const [rateios, setRateios] = useState<Rateio[]>([]);
  const [selecionado, setSelecionado] = useState<Rateio | null>(null);
  const [_carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState("");
  const [rpaModal, setRpaModal] = useState<SplitItem | null>(null);
  const [modalNovoRateio, setModalNovoRateio] = useState(false);
  const [formNovo, setFormNovo] = useState({
    imovelCodigo: "CS1042",
    valorVenda: 850000,
    percentualComissao: 6,
    corretorCaptadorNome: "Rodrigo Gonçalves",
    corretorVendedorNome: "Lucas dos Passos",
    parceiroExternoNome: "",
  });

  const carregarRateios = useCallback(async () => {
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/contratos/rateio-comissoes", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.ok && data.rateios) {
        setRateios(data.rateios);
        if (data.rateios.length > 0 && !selecionado) {
          setSelecionado(data.rateios[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregando(false);
    }
  }, [selecionado]);

  useEffect(() => {
    carregarRateios();
  }, [carregarRateios]);

  const calcularNovoRateioServidor = async () => {
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/contratos/rateio-comissoes/calcular", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(formNovo),
      });
      const data = await res.json();
      if (data.ok && data.rateio) {
        setRateios((prev) => [data.rateio, ...prev]);
        setSelecionado(data.rateio);
        setMensagem(data.mensagem || "Rateio calculado e recibos RPA gerados no servidor!");
        setModalNovoRateio(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <PieChart style={{ color: "#2563eb" }} />
            Rateio de Comissões & Recibos RPA de Corretores
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Divisão transparente de honorários por fechamento (Captador, Vendedor, Imobiliária e Parceiro), retenção
            legal de ISS/IRRF e emissão de RPA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalNovoRateio(true)}
          style={{
            padding: "10px 16px",
            background: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            fontWeight: "600",
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Plus size={16} /> Calcular Novo Rateio + RPA
        </button>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Grid Principal */}
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "20px" }}>
        {/* Lista de Fechamentos com Rateio */}
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "16px" }}>
          <h2 style={{ fontSize: "15px", fontWeight: "600", marginBottom: "12px", color: "#1e293b" }}>
            Fechamentos com Rateio
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {rateios.map((r) => {
              const ativo = selecionado?.id === r.id;
              return (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setSelecionado(r)}
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    border: ativo ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    background: ativo ? "#eff6ff" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#2563eb" }}>{r.contratoCodigo}</span>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>{r.dataFechamento}</span>
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a" }}>{r.imovelTitulo}</div>
                  <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: "600", marginTop: "4px" }}>
                    Comissão Total: R$ {r.comissaoBrutaTotal.toLocaleString("pt-BR")},00 ({r.percentualComissaoTotal}%)
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalhe do Split do Fechamento Selecionado */}
        {selecionado && (
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "24px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "16px",
                marginBottom: "20px",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "#e0f2fe",
                    color: "#0369a1",
                    padding: "2px 6px",
                    borderRadius: "4px",
                  }}
                >
                  {selecionado.contratoCodigo}
                </span>
                <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: "6px 0 4px 0", color: "#0f172a" }}>
                  {selecionado.imovelTitulo}
                </h2>
                <div style={{ fontSize: "13px", color: "#64748b" }}>
                  Valor da Negociação: <strong>R$ {selecionado.valorNegocio.toLocaleString("pt-BR")},00</strong>
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "20px", fontWeight: "bold", color: "#16a34a" }}>
                  R$ {selecionado.comissaoBrutaTotal.toLocaleString("pt-BR")},00
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Comissão Bruta (6% COFECI)</div>
              </div>
            </div>

            {/* Cards de Divisão (Split) */}
            <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#1e293b", marginBottom: "12px" }}>
              Divisão de Honorários e Extrato por Parte
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
              {selecionado.split.map((item) => (
                <div
                  key={item.papel + item.nome}
                  style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "bold",
                          background: "#e2e8f0",
                          color: "#334155",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {item.papel}
                      </span>
                      <span style={{ fontWeight: "bold", fontSize: "14px", color: "#0f172a", marginLeft: "8px" }}>
                        {item.nome}
                      </span>
                      {item.creci && (
                        <span style={{ fontSize: "12px", color: "#64748b", marginLeft: "4px" }}>({item.creci})</span>
                      )}
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "14px", fontWeight: "bold", color: "#16a34a" }}>
                        R$ {item.valorLiquido.toLocaleString("pt-BR")},00 líquido
                      </span>
                      <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "6px" }}>
                        ({item.percentual}%)
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "8px",
                      fontSize: "11px",
                      color: "#64748b",
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: "8px",
                    }}
                  >
                    <div>
                      Bruto: <strong>R$ {item.valorBruto.toLocaleString("pt-BR")},00</strong>
                    </div>
                    <div>
                      ISS TGA: <strong>- R$ {item.retencaoIss.toLocaleString("pt-BR")},00</strong>
                    </div>
                    <div>
                      IRRF Retido: <strong>- R$ {item.retencaoIrrf.toLocaleString("pt-BR")},00</strong>
                    </div>
                    <div>
                      Pix: <strong>{item.chavePix}</strong>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "10px",
                      paddingTop: "8px",
                      borderTop: "1px dashed #cbd5e1",
                    }}
                  >
                    <span style={{ fontSize: "11px", color: "#166534", fontWeight: "bold" }}>
                      ✓ {item.statusPagamento === "pago_pix" ? "Pago via Pix com sucesso" : "Aguardando pagamento"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRpaModal(item)}
                      style={{
                        padding: "4px 10px",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "600",
                        color: "#2563eb",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <FileText size={12} /> Ver Recibo RPA Oficial
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal do Recibo RPA */}
      {rpaModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "24px",
              borderRadius: "10px",
              maxWidth: "600px",
              width: "90%",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>
                Recibo de Pagamento de Autônomo (RPA nº {Math.floor(1000 + Math.random() * 9000)}/2026)
              </h3>
              <button
                type="button"
                onClick={() => setRpaModal(null)}
                style={{ border: "none", background: "none", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                fontSize: "13px",
                lineHeight: "1.6",
                color: "#334155",
                background: "#f8fafc",
                padding: "16px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
              }}
            >
              <p>
                <strong>FONTE PAGADORA:</strong> CASA NOVA IMÓVEIS E CONSTRUTORA LTDA (CNPJ 31.442.890/0001-92 - CRECI J
                6949)
              </p>
              <p>
                <strong>BENEFICIÁRIO:</strong> {rpaModal.nome} {rpaModal.creci && `(${rpaModal.creci})`}
              </p>
              <p>
                <strong>CHAVE PIX:</strong> {rpaModal.chavePix}
              </p>
              <hr style={{ border: "none", borderTop: "1px solid #cbd5e1", margin: "12px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Valor dos Serviços Prestados (Bruto):</span>
                <strong>R$ {rpaModal.valorBruto.toLocaleString("pt-BR")},00</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#b91c1c" }}>
                <span>(-) Imposto Sobre Serviços (ISS Tangará da Serra):</span>
                <span>R$ {rpaModal.retencaoIss.toLocaleString("pt-BR")},00</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#b91c1c" }}>
                <span>(-) IRRF Retido na Fonte (Tabela Progressiva RFB):</span>
                <span>R$ {rpaModal.retencaoIrrf.toLocaleString("pt-BR")},00</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "15px",
                  fontWeight: "bold",
                  color: "#166534",
                  marginTop: "8px",
                  paddingTop: "8px",
                  borderTop: "1px solid #cbd5e1",
                }}
              >
                <span>Valor Líquido Recebido:</span>
                <span>R$ {rpaModal.valorLiquido.toLocaleString("pt-BR")},00</span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: "8px 14px",
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  fontSize: "12px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Printer size={14} /> Imprimir Recibo RPA
              </button>
              <button
                type="button"
                onClick={() => setRpaModal(null)}
                style={{
                  padding: "8px 14px",
                  background: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {modalNovoRateio && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{ background: "#ffffff", padding: "24px", borderRadius: "10px", maxWidth: "480px", width: "90%" }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 14px 0" }}>
              Novo Cálculo de Rateio de Comissão no Servidor
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
              <label>
                Código do Imóvel:
                <input
                  type="text"
                  value={formNovo.imovelCodigo}
                  onChange={(e) => setFormNovo({ ...formNovo, imovelCodigo: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Valor da Venda (R$):
                <input
                  type="number"
                  value={formNovo.valorVenda}
                  onChange={(e) => setFormNovo({ ...formNovo, valorVenda: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Percentual Comissão COFECI (%):
                <input
                  type="number"
                  value={formNovo.percentualComissao}
                  onChange={(e) => setFormNovo({ ...formNovo, percentualComissao: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Corretor Captador:
                <input
                  type="text"
                  value={formNovo.corretorCaptadorNome}
                  onChange={(e) => setFormNovo({ ...formNovo, corretorCaptadorNome: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Corretor Vendedor:
                <input
                  type="text"
                  value={formNovo.corretorVendedorNome}
                  onChange={(e) => setFormNovo({ ...formNovo, corretorVendedorNome: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Parceiro Externo (opcional - Co-corretagem):
                <input
                  type="text"
                  value={formNovo.parceiroExternoNome}
                  onChange={(e) => setFormNovo({ ...formNovo, parceiroExternoNome: e.target.value })}
                  placeholder="Ex: Marcos Antônio Oliveira"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => setModalNovoRateio(false)}
                style={{
                  padding: "8px 14px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={calcularNovoRateioServidor}
                style={{
                  padding: "8px 14px",
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Calcular e Emitir RPA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default RateioComissoesPage;
