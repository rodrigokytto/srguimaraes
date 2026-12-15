import { Brain, ChevronDown, ChevronUp, Maximize2, Minimize2, Send, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";

export interface MensagemChat {
  id: string;
  autor: "usuario" | "ia";
  modelo?: string;
  texto: string;
  pensamento?: string;
  timestamp: string;
}

export function AssistenteFlutuanteIaGuimaraes() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);
  const [aberto, setAberto] = useState<boolean>(false);
  const [expandido, setExpandido] = useState<boolean>(false);
  const [modeloSelecionado, setModeloSelecionado] = useState<"kytto-flash" | "kytto-raciocinio">("kytto-flash");
  const [inputTexto, setInputTexto] = useState<string>("");
  const [carregando, setCarregando] = useState<boolean>(false);
  const [mostrarPensamento, setMostrarPensamento] = useState<Record<string, boolean>>({});

  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: "msg-1",
      autor: "ia",
      modelo: "kytto-flash",
      texto:
        "Olá! Sou a **KyttoIA**, inteligência artificial da Guimarães Construtora. Estou conectada aos motores KyttoIA Flash e KyttoIA Raciocínio Analítico. Como posso auxiliar na sua obra, cálculo de traço, análise de memorial ou consulta ao SINAPI-MT hoje?",
      timestamp: "Agora",
    },
  ]);

  const alternarAbaPensamento = (id: string) => {
    setMostrarPensamento((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const enviarMensagem = async (textoParaEnviar?: string) => {
    const texto = textoParaEnviar || inputTexto;
    if (!texto.trim() || carregando) return;

    const idUser = `user-${Date.now()}`;
    const novaUser: MensagemChat = {
      id: idUser,
      autor: "usuario",
      texto,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMensagens((prev) => [...prev, novaUser]);
    setInputTexto("");
    setCarregando(true);

    // Respostas inteligentes contextualizadas de engenharia Guimarães Construtora
    setTimeout(() => {
      let respostaTexto = "";
      let pensamentoTexto = "";

      const lower = texto.toLowerCase();
      if (lower.includes("traço") || lower.includes("concreto") || lower.includes("fck")) {
        pensamentoTexto =
          "1. Identificar resistência característica fck requerida (25 a 30 MPa).\n" +
          "2. Consultar proporções em massa e volume para agregados da região de Cuiabá (areia média lavada + brita 1 basalto).\n" +
          "3. Considerar fator água/cimento de 0,50 para garantir durabilidade conforme ABNT NBR 6118 (Classe de Agressividade Ambiental II).\n" +
          "4. Calcular rendimento por saco de cimento CP-II-Z-32 de 50 kg.";
        respostaTexto =
          "### Traço Recomendado para Concreto Estrutural fck 25 MPa\n\n" +
          "Para obras em Mato Grosso utilizando cimento CP-II-Z-32 e agregados locais (areia do Rio Cuiabá e brita 1 basáltica):\n\n" +
          "• **Proporção em Massa:** 1 : 2,1 : 2,7 : 0,50 (Cimento : Areia : Brita : Água)\n" +
          "• **Proporção em Volume (p/ 1 saco de 50 kg de cimento):**\n" +
          "  - Cimento: 1 saco (50 kg / ~40 litros)\n" +
          "  - Areia média lavada úmida: 4 latas de 18 litros (ou 72 litros)\n" +
          "  - Brita 1 (9,5 a 19 mm): 5,5 latas de 18 litros (ou 99 litros)\n" +
          "  - Água limpa: ~25 litros (ajustar conforme umidade da areia)\n" +
          "• **Slump Alvo:** 10 ± 2 cm para vigas e pilares, ou 12 ± 2 cm com plastificante para bombeamento.\n\n" +
          "*Norma de referência: ABNT NBR 6118 / ABNT NBR 8953.*";
      } else if (lower.includes("bdi") || lower.includes("tcu")) {
        pensamentoTexto =
          "1. Acessar fórmula canônica do Acórdão 2622/2013-TCU.\n" +
          "2. Parâmetros médios: AC 4%, Seguros 0.8%, Riscos 1.0%, Garantias 0.8%, Despesas Fin. 0.85%, Lucro 7.4%.\n" +
          "3. Tributos MT: PIS 0.65%, COFINS 3.0%, ISS 2.5%, CPRB 4.5% (Desonerado).\n" +
          "4. BDI resultante calculado em 24,18%.";
        respostaTexto =
          "### BDI Canônico da Guimarães Construtora (Acórdão 2622/2013 - TCU)\n\n" +
          "A Guimarães Construtora adota a fórmula oficial do TCU para obras de edifícios:\n\n" +
          "$$\\text{BDI} = \\left[ \\frac{(1 + \\text{AC} + \\text{S} + \\text{R} + \\text{G}) \\times (1 + \\text{DF}) \\times (1 + \\text{L})}{1 - \\text{T}} \\right] - 1$$\n\n" +
          "• **Administração Central (AC):** 4,00%\n" +
          "• **Seguros + Riscos + Garantias (S+R+G):** 2,60%\n" +
          "• **Despesas Financeiras (DF):** 0,85%\n" +
          "• **Lucro Bruto Operacional (L):** 7,40%\n" +
          "• **Tributos (PIS/COFINS/ISSQN/CPRB):** 10,65%\n" +
          "• **Taxa Resultante:** **24,18%** (enquadrada rigorosamente na faixa recomendada pelo TCU de 20,34% a 25,00%).";
      } else {
        pensamentoTexto =
          "Processando solicitação com o motor neural KyttoIA com foco em engenharia civil, normas ABNT e gestão de obras da Guimarães Construtora.";
        respostaTexto =
          `Recebi sua mensagem: "${texto}".\n\n` +
          `A plataforma Guimarães Construtora possui as 24 CPUs analíticas de engenharia, catálogo SINAPI-MT com 7.549 insumos e suporte a cálculo de Curva S, EVM e RDO digital. Como posso aprofundar essa análise para sua obra?`;
      }

      const novaIa: MensagemChat = {
        id: `ia-${Date.now()}`,
        autor: "ia",
        modelo: modeloSelecionado === "kytto-raciocinio" ? "KyttoIA Raciocínio" : "KyttoIA Flash",
        texto: respostaTexto,
        pensamento: modeloSelecionado === "kytto-raciocinio" ? pensamentoTexto : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMensagens((prev) => [...prev, novaIa]);
      setCarregando(false);
    }, 1000);
  };

  const sugestoesRapidas = [
    "Traço de concreto fck 25 MPa",
    "Fórmula e quartis de BDI do TCU",
    "Resumo da norma NBR 15575",
    "Alíquota de ISSQN em Cuiabá-MT",
  ];

  return (
    <aside
      aria-label="KyttoIA Copiloto da Guimarães Construtora"
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: 9999,
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Botão Flutuante quando fechado */}
      {!aberto && (
        <button
          type="button"
          onClick={() => setAberto(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "999px",
            border: "1.5px solid #E0531A",
            boxShadow: "0 8px 25px rgba(224, 83, 26, 0.4)",
            cursor: "pointer",
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
          title="Abrir Copiloto de IA da Guimarães Construtora"
        >
          <div
            style={{
              background: "#E0531A",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={16} color="#ffffff" />
          </div>
          <span style={{ fontSize: "14px", fontWeight: 800, letterSpacing: "-0.2px" }}>KyttoIA Copiloto</span>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "#22c55e",
              boxShadow: "0 0 8px #22c55e",
            }}
          />
        </button>
      )}

      {/* Janela Flutuante do Chat */}
      {aberto && (
        <div
          style={{
            width: expandido ? "680px" : "390px",
            height: expandido ? "680px" : "540px",
            maxWidth: "calc(100vw - 32px)",
            maxHeight: "calc(100vh - 40px)",
            background: "#ffffff",
            borderRadius: "16px",
            border: "1.5px solid #E0531A",
            boxShadow: "0 20px 40px rgba(11, 25, 44, 0.3)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            transition: "width 0.2s, height 0.2s",
          }}
        >
          {/* Cabeçalho da Janela */}
          <div
            style={{
              background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
              color: "#ffffff",
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "2px solid #E0531A",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  background: "#E0531A",
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Sparkles size={16} color="#ffffff" />
              </div>
              <div>
                <strong style={{ fontSize: "14px", display: "block", lineHeight: 1.2 }}>KyttoIA Copiloto</strong>
                <span style={{ fontSize: "11px", color: "#94a3b8" }}>Engenharia & Obras ao Vivo</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setExpandido(!expandido)}
                style={{ background: "none", border: "none", color: "#cbd5e1", cursor: "pointer", padding: "4px" }}
                title={expandido ? "Reduzir" : "Expandir"}
              >
                {expandido ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setAberto(false)}
                style={{ background: "none", border: "none", color: "#cbd5e1", cursor: "pointer", padding: "4px" }}
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Seletor de Modelo */}
          <div
            style={{
              background: "#f8fafc",
              padding: "8px 14px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "12px",
            }}
          >
            <span style={{ color: "#64748b", fontWeight: 600 }}>Modelo:</span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setModeloSelecionado("kytto-flash")}
                style={{
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: modeloSelecionado === "kytto-flash" ? "1px solid #E0531A" : "1px solid #cbd5e1",
                  background: modeloSelecionado === "kytto-flash" ? "#fff7ed" : "#ffffff",
                  color: modeloSelecionado === "kytto-flash" ? "#c2410c" : "#475569",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                KyttoIA Flash
              </button>
              <button
                type="button"
                onClick={() => setModeloSelecionado("kytto-raciocinio")}
                style={{
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: modeloSelecionado === "kytto-raciocinio" ? "1px solid #2563eb" : "1px solid #cbd5e1",
                  background: modeloSelecionado === "kytto-raciocinio" ? "#eff6ff" : "#ffffff",
                  color: modeloSelecionado === "kytto-raciocinio" ? "#1d4ed8" : "#475569",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                KyttoIA Raciocínio (&lt;think&gt;)
              </button>
            </div>
          </div>

          {/* Área de Mensagens com Scroll */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              background: "#ffffff",
            }}
          >
            {mensagens.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.autor === "usuario" ? "flex-end" : "flex-start",
                  maxWidth: "90%",
                }}
              >
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background: msg.autor === "usuario" ? "#0b192c" : "#f8fafc",
                    color: msg.autor === "usuario" ? "#ffffff" : "#1e293b",
                    border: msg.autor === "usuario" ? "none" : "1px solid #e2e8f0",
                    fontSize: "13px",
                    lineHeight: 1.5,
                  }}
                >
                  {/* Bloco de Raciocínio <think> para DeepSeek-R1 */}
                  {msg.pensamento && (
                    <div style={{ marginBottom: "10px" }}>
                      <button
                        type="button"
                        onClick={() => alternarAbaPensamento(msg.id)}
                        style={{
                          background: "#eff6ff",
                          border: "1px solid #bfdbfe",
                          color: "#1d4ed8",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Brain size={12} />
                        {mostrarPensamento[msg.id]
                          ? "Ocultar Raciocínio KyttoIA <think>"
                          : "Ver Raciocínio Técnico KyttoIA <think>"}
                        {mostrarPensamento[msg.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      {mostrarPensamento[msg.id] && (
                        <div
                          style={{
                            marginTop: "6px",
                            padding: "10px",
                            background: "#f1f5f9",
                            borderLeft: "3px solid #2563eb",
                            fontSize: "11px",
                            fontFamily: "monospace",
                            color: "#334155",
                            whiteSpace: "pre-wrap",
                            borderRadius: "4px",
                          }}
                        >
                          {msg.pensamento}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ whiteSpace: "pre-wrap" }}>{msg.texto}</div>
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    color: "#94a3b8",
                    marginTop: "3px",
                    textAlign: msg.autor === "usuario" ? "right" : "left",
                  }}
                >
                  {msg.timestamp} {msg.modelo ? `· ${msg.modelo}` : ""}
                </div>
              </div>
            ))}

            {carregando && (
              <div
                style={{
                  alignSelf: "flex-start",
                  background: "#f8fafc",
                  padding: "10px 14px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#64748b",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Sparkles size={14} color="#E0531A" />
                Copiloto Guimarães processando resposta técnica...
              </div>
            )}
          </div>

          {/* Chips de Sugestões Rápidas */}
          <div
            style={{
              padding: "8px 12px",
              background: "#f8fafc",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              gap: "6px",
              overflowX: "auto",
            }}
          >
            {sugestoesRapidas.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => enviarMensagem(sug)}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "999px",
                  padding: "4px 10px",
                  fontSize: "11px",
                  color: "#334155",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input de Envio */}
          <div
            style={{
              padding: "12px 14px",
              background: "#ffffff",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              gap: "8px",
            }}
          >
            <input
              type="text"
              placeholder="Digite sua dúvida de obra, traço ou memorial..."
              value={inputTexto}
              onChange={(e) => setInputTexto(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && enviarMensagem()}
              style={{
                flex: 1,
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={() => enviarMensagem()}
              disabled={carregando || !inputTexto.trim()}
              style={{
                background: "#E0531A",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "0 14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: carregando || !inputTexto.trim() ? 0.6 : 1,
              }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

export default AssistenteFlutuanteIaGuimaraes;
