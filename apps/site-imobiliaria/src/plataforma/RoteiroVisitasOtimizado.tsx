import { Car, CheckCircle2, ExternalLink, MapPin, Navigation, Send, Star } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";

interface TrechoRoteiro {
  sequencia: number;
  imovelCodigo: string;
  titulo: string;
  bairro: string;
  endereco: string;
  distanciaKmTrecho: number;
  tempoEstimadoMinutos: number;
  horarioPrevisto: string;
}

interface OpiniaoCliente {
  imovelCodigo: string;
  estrelas: number;
  avaliacaoPreco: string;
  avaliacaoConservacao: string;
  decisao: string;
  observacoes: string;
}

interface Roteiro {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  dataVisita: string;
  pontoPartida: string;
  imoveisOrdemOtimizada: TrechoRoteiro[];
  distanciaTotalKm: number;
  tempoTotalDeslocamentoMinutos: number;
  opiniaoCliente?: OpiniaoCliente[];
}

export function RoteiroVisitasOtimizado() {
  const [roteiro, setRoteiro] = useState<Roteiro | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [imovelOpinar, setImovelOpinar] = useState<string>("CS1042");
  const [estrelas, setEstrelas] = useState(5);
  const [avaliacaoPreco, setAvaliacaoPreco] = useState("Preço justo");
  const [avaliacaoConservacao, setAvaliacaoConservacao] = useState("Excelente");
  const [decisao, setDecisao] = useState("Gostou e vai enviar proposta");
  const [obs, setObs] = useState("");

  const gerarRoteiro = useCallback(async () => {
    setCarregando(true);
    setMensagem("");
    try {
      const res = await fetch("/api/crm/visitas-roteiro/otimizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clienteNome: "Lucas dos Passos Silva",
          clienteTelefone: "+55 (65) 99877-3311",
          dataVisita: "2026-11-18",
          pontoPartida: "Sede Casa Nova (Av. Brasil, 1200 - Centro, Tangará da Serra/MT)",
          imoveisCodigos: ["CS1042", "SB2080", "AP2670"],
        }),
      });
      const data = await res.json();
      if (data.ok && data.roteiro) {
        setRoteiro(data.roteiro);
        setMensagem(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    gerarRoteiro();
  }, [gerarRoteiro]);

  const enviarOpiniao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roteiro) return;
    try {
      const res = await fetch(`/api/crm/visitas-roteiro/${roteiro.id}/opiniao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imovelCodigo: imovelOpinar,
          estrelas,
          avaliacaoPreco,
          avaliacaoConservacao,
          decisao,
          observacoes: obs,
        }),
      });
      const data = await res.json();
      if (data.ok && data.roteiro) {
        setRoteiro(data.roteiro);
        setMensagem(`Opinião sobre o imóvel ${imovelOpinar} salva no Cliente 360 e notificação enviada ao corretor!`);
        setObs("");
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
            <Navigation style={{ color: "#2563eb" }} />
            Roteiro de Visitas Otimizado & Opinião do Cliente
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Cálculo da menor rota por Tangará da Serra (Tarumã, Buritis, Centro) e formulário pós-visita integrado ao
            Cliente 360.
          </p>
        </div>
        <button
          type="button"
          onClick={gerarRoteiro}
          disabled={carregando}
          style={{
            background: "#2563eb",
            color: "#ffffff",
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            fontWeight: "600",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <Car size={16} /> Recalcular Rota Otimizada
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

      {roteiro && (
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "20px" }}>
          {/* Coluna Esquerda: Roteiro Otimizado */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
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
                  CLIENTE: {roteiro.clienteNome}
                </span>
                <div style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
                  Partida: {roteiro.pontoPartida}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "14px", fontWeight: "bold", color: "#2563eb" }}>
                  {roteiro.distanciaTotalKm} km • ~{roteiro.tempoTotalDeslocamentoMinutos} min
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Tempo total estimado</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {roteiro.imoveisOrdemOtimizada.map((trecho) => (
                <div
                  key={trecho.sequencia}
                  style={{ display: "flex", gap: "14px", alignItems: "flex-start", position: "relative" }}
                >
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      background: "#2563eb",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      fontSize: "14px",
                      flexShrink: 0,
                    }}
                  >
                    {trecho.sequencia}
                  </div>

                  <div
                    style={{
                      flex: 1,
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "12px",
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
                      <span style={{ fontSize: "12px", fontWeight: "bold", color: "#2563eb" }}>
                        {trecho.horarioPrevisto} ({trecho.tempoEstimadoMinutos} min trânsito /{" "}
                        {trecho.distanciaKmTrecho} km)
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          background: "#e2e8f0",
                          color: "#334155",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          fontWeight: "500",
                        }}
                      >
                        Cód: {trecho.imovelCodigo}
                      </span>
                    </div>

                    <div style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", marginBottom: "4px" }}>
                      {trecho.titulo}
                    </div>

                    <div
                      style={{ fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      <MapPin size={13} /> {trecho.endereco} - {trecho.bairro}
                    </div>

                    <div style={{ marginTop: "8px", display: "flex", gap: "8px" }}>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${trecho.endereco}, Tangará da Serra - MT`)}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: "11px",
                          color: "#1d4ed8",
                          textDecoration: "none",
                          fontWeight: "600",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <ExternalLink size={12} /> Abrir no Waze / Maps
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Coluna Direita: Registro da Opinião do Cliente */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <h2
              style={{
                fontSize: "16px",
                fontWeight: "600",
                marginBottom: "16px",
                color: "#1e293b",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Star size={18} style={{ color: "#eab308" }} />
              Registro da Opinião do Cliente (Pós-Visita)
            </h2>

            <form onSubmit={enviarOpiniao} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: "bold", color: "#475569" }}>Imóvel Visitado:</label>
                <select
                  value={imovelOpinar}
                  onChange={(e) => setImovelOpinar(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                >
                  {roteiro.imoveisOrdemOtimizada.map((t) => (
                    <option key={t.imovelCodigo} value={t.imovelCodigo}>
                      {t.sequencia}. {t.imovelCodigo} - {t.bairro} ({t.titulo})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: "bold", color: "#475569" }}>Avaliação Geral:</label>
                <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      type="button"
                      key={num}
                      onClick={() => setEstrelas(num)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        border: estrelas === num ? "2px solid #eab308" : "1px solid #cbd5e1",
                        background: estrelas === num ? "#fef9c3" : "#ffffff",
                        cursor: "pointer",
                        fontWeight: "bold",
                        fontSize: "14px",
                      }}
                    >
                      ★ {num}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Impressão Preço:</label>
                  <select
                    value={avaliacaoPreco}
                    onChange={(e) => setAvaliacaoPreco(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="Abaixo do mercado">Abaixo do mercado</option>
                    <option value="Preço justo">Preço justo</option>
                    <option value="Acima do mercado">Acima do mercado</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Conservação:</label>
                  <select
                    value={avaliacaoConservacao}
                    onChange={(e) => setAvaliacaoConservacao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="Excelente">Excelente</option>
                    <option value="Boa">Boa</option>
                    <option value="Precisa reformas">Precisa reformas</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>Decisão do Cliente:</label>
                <select
                  value={decisao}
                  onChange={(e) => setDecisao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="Gostou e vai enviar proposta">Gostou e vai enviar proposta formal</option>
                  <option value="Gostou mas quer ver mais opções">Gostou mas quer ver mais opções</option>
                  <option value="Descartou o imóvel">Descartou o imóvel</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>
                  Comentários e Feedback:
                </label>
                <textarea
                  value={obs}
                  onChange={(e) => setObs(e.target.value)}
                  placeholder="Ex: Cliente amou a área de lazer, mas achou a suíte um pouco pequena..."
                  rows={4}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  padding: "10px",
                  background: "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Send size={15} /> Gravar Opinião no Cliente 360
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default RoteiroVisitasOtimizado;
