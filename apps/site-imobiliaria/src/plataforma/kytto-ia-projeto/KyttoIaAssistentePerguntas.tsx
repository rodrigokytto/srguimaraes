import { Bot, CheckCircle2, ChevronDown, ChevronUp, MessageSquare, Send, TrendingDown, TrendingUp } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { formatarMoedaCentavos } from "../../lib/formatadores";
import type { OpcaoRespostaIa, PerguntaKyttoIa } from "./tiposKyttoIaPerguntas";

interface Props {
  perguntas: PerguntaKyttoIa[];
  onResponderPergunta: (perguntaId: string, opcao: OpcaoRespostaIa) => void;
  onEnviarMensagemLivre: (mensagem: string) => void;
}

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaAssistentePerguntas({ perguntas, onResponderPergunta, onEnviarMensagemLivre }: Props) {
  const [perguntaAbertaId, setPerguntaAbertaId] = useState<string | null>(
    perguntas.find((p) => !p.respondida)?.id || perguntas[0]?.id || null,
  );
  const [mensagemLivre, setMensagemLivre] = useState("");
  const [enviandoMensagem, setEnviandoMensagem] = useState(false);

  const totalRespondidas = perguntas.filter((p) => p.respondida).length;
  const totalPerguntas = perguntas.length;
  const progressoPct = Math.round((totalRespondidas / totalPerguntas) * 100);

  const handleSubmitMensagem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mensagemLivre.trim()) return;
    setEnviandoMensagem(true);
    onEnviarMensagemLivre(mensagemLivre.trim());
    setMensagemLivre("");
    setTimeout(() => setEnviandoMensagem(false), 500);
  };

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: 12,
        border: "1px solid #E2E8F0",
        padding: "20px 22px",
        boxShadow: "0 2px 10px rgba(15, 32, 54, 0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Cabeçalho do Assistente KyttoIA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          borderBottom: "1px solid #F1F5F9",
          paddingBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              background: "linear-gradient(135deg, #0F2036 0%, #B85828 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(15, 32, 54, 0.2)",
            }}
          >
            <Bot size={22} color="#C5A059" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 800,
                  letterSpacing: 1.2,
                  color: "#B85828",
                  textTransform: "uppercase",
                }}
              >
                ASSISTENTE DE ESPECIFICAÇÃO TÉCNICA
              </span>
              <span
                style={{
                  fontSize: "0.72rem",
                  padding: "2px 8px",
                  borderRadius: 10,
                  background: totalRespondidas === totalPerguntas ? "#DCFCE7" : "#FEF3C7",
                  color: totalRespondidas === totalPerguntas ? "#166534" : "#92400E",
                  fontWeight: 700,
                }}
              >
                {totalRespondidas} de {totalPerguntas} especificações definidas ({progressoPct}%)
              </span>
            </div>
            <h3 style={{ margin: "2px 0 0 0", fontSize: "1.18rem", color: "#0F2036", fontWeight: 800 }}>
              Perguntas da KyttoIA para Refinamento de Prazos, Materiais & Marcas
            </h3>
          </div>
        </div>

        {/* Barra de Progresso das Perguntas */}
        <div style={{ width: 180, display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", color: "#64748B" }}>
            <span>Refinamento da Obra</span>
            <strong>{progressoPct}%</strong>
          </div>
          <div style={{ width: "100%", height: 6, background: "#E2E8F0", borderRadius: 4, overflow: "hidden" }}>
            <div
              style={{
                width: `${progressoPct}%`,
                height: "100%",
                background: "linear-gradient(90deg, #B85828 0%, #166534 100%)",
                transition: "width 0.4s ease",
              }}
            />
          </div>
        </div>
      </div>

      <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.5 }}>
        Para garantir o cálculo orçamentário exato por fase e evitar surpresas no canteiro de obras, a KyttoIA analisou
        o projeto e identificou decisões técnicas cruciais (como a presença de laje ou sem laje, e preferências de
        marcas como Tigre vs Amanco). Responda abaixo para que o sistema recalcule os quantitativos, marcas e custos por
        fase.
      </p>

      {/* Lista de Perguntas Técnicas da KyttoIA */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {perguntas.map((p, idx) => {
          const aberta = perguntaAbertaId === p.id;
          const opcaoAtiva = p.opcoes.find((o) => o.id === p.opcaoSelecionadaId);

          return (
            <div
              key={p.id}
              style={{
                borderRadius: 10,
                border: aberta ? "1.5px solid #B85828" : "1px solid #E2E8F0",
                background: p.respondida ? "#F8FAFC" : "#FFFFFF",
                overflow: "hidden",
                transition: "border 0.2s ease, box-shadow 0.2s ease",
              }}
            >
              {/* Cabeçalho da Pergunta */}
              <div
                onClick={() => setPerguntaAbertaId(aberta ? null : p.id)}
                style={{
                  padding: "12px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  background: aberta ? "#F8FAFC" : p.respondida ? "#F8FAFC" : "#FFFFFF",
                  borderBottom: aberta ? "1px solid #E2E8F0" : "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: p.respondida ? "#166534" : "#0F2036",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.78rem",
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {p.respondida ? <CheckCircle2 size={16} /> : idx + 1}
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 700, textTransform: "uppercase" }}
                      >
                        {p.faseNome}
                      </span>
                      {p.respondida && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            padding: "1px 6px",
                            borderRadius: 6,
                            background: "#DCFCE7",
                            color: "#166534",
                          }}
                        >
                          Definido: {opcaoAtiva?.rotulo || "Personalizado"}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "0.92rem", fontWeight: 700, color: "#0F2036" }}>{p.titulo}</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#64748B" }}>
                  {p.respondida && opcaoAtiva && (
                    <span
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        color: opcaoAtiva.impactoCentavos < 0 ? "#166534" : "#B85828",
                      }}
                    >
                      {opcaoAtiva.impactoCentavos < 0 ? "-" : "+"} {reais(Math.abs(opcaoAtiva.impactoCentavos))}
                    </span>
                  )}
                  {aberta ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </div>

              {/* Corpo da Pergunta Aberta */}
              {aberta && (
                <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Pergunta da IA com Justificativa Técnica */}
                  <div
                    style={{
                      background: "#F0FDF4",
                      border: "1px solid #BBF7D0",
                      borderRadius: 8,
                      padding: "12px 14px",
                      display: "flex",
                      gap: 10,
                      alignItems: "flex-start",
                    }}
                  >
                    <Bot size={18} color="#166534" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div style={{ fontSize: "0.84rem", color: "#166534", lineHeight: 1.5 }}>
                      <strong>KyttoIA pergunta:</strong> {p.perguntaTexto}
                      <div style={{ marginTop: 6, fontSize: "0.78rem", color: "#15803D" }}>
                        <strong>Por que perguntamos:</strong> {p.justificativaIa}
                      </div>
                    </div>
                  </div>

                  {/* Cards de Opções para Escolha com Impacto Orçamentário */}
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}
                  >
                    {p.opcoes.map((op) => {
                      const selecionada = p.opcaoSelecionadaId === op.id;
                      const ehEconomia = op.impactoCentavos < 0;
                      const ehNeutra = op.impactoCentavos === 0;

                      return (
                        <div
                          key={op.id}
                          onClick={() => onResponderPergunta(p.id, op)}
                          style={{
                            borderRadius: 8,
                            padding: "12px 14px",
                            cursor: "pointer",
                            border: selecionada ? "2px solid #B85828" : "1px solid #CBD5E1",
                            background: selecionada ? "#FFFBEB" : "#FFFFFF",
                            boxShadow: selecionada ? "0 2px 8px rgba(184, 88, 40, 0.15)" : "none",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 10,
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                marginBottom: 6,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "0.72rem",
                                  fontWeight: 800,
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                  background:
                                    op.padrao === "premium"
                                      ? "#EDE9FE"
                                      : op.padrao === "padrao"
                                        ? "#E0F2FE"
                                        : "#F1F5F9",
                                  color:
                                    op.padrao === "premium"
                                      ? "#6D28D9"
                                      : op.padrao === "padrao"
                                        ? "#0369A1"
                                        : "#475569",
                                  textTransform: "uppercase",
                                }}
                              >
                                {op.padrao}
                              </span>
                              {selecionada && (
                                <span
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 3,
                                    fontSize: "0.74rem",
                                    fontWeight: 700,
                                    color: "#B85828",
                                  }}
                                >
                                  <CheckCircle2 size={13} /> Selecionado
                                </span>
                              )}
                            </div>
                            <h4 style={{ margin: "0 0 6px 0", fontSize: "0.88rem", color: "#0F2036", fontWeight: 700 }}>
                              {op.rotulo}
                            </h4>
                            <p style={{ margin: 0, fontSize: "0.78rem", color: "#475569", lineHeight: 1.4 }}>
                              {op.descricaoDetalhada}
                            </p>
                          </div>

                          <div
                            style={{
                              borderTop: "1px dashed #E2E8F0",
                              paddingTop: 8,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                color: ehEconomia ? "#166534" : ehNeutra ? "#64748B" : "#B85828",
                              }}
                            >
                              {ehEconomia ? <TrendingDown size={14} /> : ehNeutra ? null : <TrendingUp size={14} />}
                              {op.impactoTexto}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onResponderPergunta(p.id, op);
                              }}
                              style={{
                                padding: "4px 10px",
                                borderRadius: 6,
                                border: "none",
                                background: selecionada ? "#B85828" : "#0F2036",
                                color: "#ffffff",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {selecionada ? "Ativo" : "Aplicar"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Caixa de Mensagem Livre para a KyttoIA */}
      <form
        onSubmit={handleSubmitMensagem}
        style={{
          marginTop: 6,
          background: "#F8FAFC",
          borderRadius: 8,
          border: "1px solid #E2E8F0",
          padding: "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: "0.82rem",
            fontWeight: 700,
            color: "#0F2036",
          }}
        >
          <MessageSquare size={15} color="#B85828" />
          <span>Fazer observação ou pergunta livre para a KyttoIA:</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="text"
            placeholder="Exemplo: 'Kytto, quero a casa sem laje com gesso tabicado e tubulação Tigre para toda a rede hidráulica'..."
            value={mensagemLivre}
            onChange={(e) => setMensagemLivre(e.target.value)}
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: 6,
              border: "1px solid #CBD5E1",
              fontSize: "0.84rem",
              outline: "none",
              background: "#ffffff",
            }}
          />
          <button
            type="submit"
            disabled={enviandoMensagem || !mensagemLivre.trim()}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: "#0F2036",
              color: "#ffffff",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Send size={14} /> Enviar à KyttoIA
          </button>
        </div>
      </form>
    </div>
  );
}
