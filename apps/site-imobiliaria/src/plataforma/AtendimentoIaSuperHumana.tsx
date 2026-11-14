import { Calendar, Heart, Megaphone, MessageCircle, PlusCircle, RefreshCw, Send, Sparkles } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./atendimento.css";

interface EmojiItem {
  id: string;
  nome: string;
  significado: string;
  gatilhoEmocional: string;
  emojiPadrao: string;
  exemploUso: string;
}

interface CampanhaItem {
  id: string;
  titulo: string;
  publicoAlvo: string;
  totalDestinatarios: number;
  mensagemTemplate: string;
  status: "agendada" | "em_disparo" | "concluida" | "rascunho";
  dataEnvio: string;
  metricas: {
    enviados: number;
    entregues: number;
    lidos: number;
    respostas: number;
    visitasAgendadas: number;
  };
}

interface VisitaItem {
  id: string;
  protocolo: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelCodigo: string;
  imovelTitulo: string;
  dataHora: string;
  corretorResponsavel: string;
  status: "solicitada" | "confirmada" | "realizada" | "cancelada" | "reagendada";
  origem: string;
  observacoes: string;
  lembreteEnviadoD1: boolean;
}

interface ChatMsg {
  id: string;
  remetente: "cliente" | "casito";
  texto: string;
  horario: string;
  stickerEmoji?: string;
  stickerNome?: string;
}

export function AtendimentoIaSuperHumana() {
  const [abaAtiva, setAbaAtiva] = useState<"mascote" | "campanhas" | "visitas" | "simulador">("mascote");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [mascoteInfo, setMascoteInfo] = useState<{
    nome: string;
    cargo: string;
    empresa: string;
    creci: string;
    avatarUrl: string;
    emblemaUrl: string;
    cartelaEmojisUrl: string;
    status: string;
    taxaResolucao: string;
    tempoMedioResposta: string;
    emojis: EmojiItem[];
  } | null>(null);

  const [metricas, setMetricas] = useState({
    totalContatosWhatsApp: 1055,
    campanhasAtivas: 2,
    visitasAgendadasMes: 47,
    taxaConversaoLeads: "34.2%",
  });

  const [campanhas, setCampanhas] = useState<CampanhaItem[]>([]);
  const [visitas, setVisitas] = useState<VisitaItem[]>([]);

  // Estado do Simulador
  const [mensagensChat, setMensagensChat] = useState<ChatMsg[]>([
    {
      id: "msg-0",
      remetente: "casito",
      texto:
        "Olá, que alegria enorme ter você por aqui! 🏡✨ Eu sou o Casito, seu consultor e amigo na Casa Nova Imóveis em Tangará da Serra/MT! Estou aqui para encontrar o seu novo lar, simular seu financiamento ou marcar um cafezinho com a gente! ☕💚 Como posso realizar seu sonho hoje?",
      horario: "Agora",
      stickerEmoji: "🏡✨",
      stickerNome: "Lar Doce Lar",
    },
  ]);
  const [textoEntrada, setTextoEntrada] = useState("");
  const [enviandoChat, setEnviandoChat] = useState(false);

  // Modal Nova Campanha
  const [modalNovaCampanha, setModalNovaCampanha] = useState(false);
  const [formCampanha, setFormCampanha] = useState({
    titulo: "",
    publicoAlvo: "leads_recentes",
    totalDestinatarios: 350,
    mensagemTemplate: "",
  });

  const carregarDados = useCallback(async () => {
    try {
      setCarregando(true);
      setErro(null);
      const res = await fetch("/api/gestao-portal/atendimento/resumo-ia");
      if (!res.ok) throw new Error("Falha ao carregar dados do atendimento super-humano.");
      const json = await res.json();
      if (json.ok) {
        setMascoteInfo(json.mascote);
        setMetricas(json.metricasGerais);
        setCampanhas(json.campanhas || []);
        setVisitas(json.visitas || []);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const dispararMensagemSimulador = async (textoPersonalizado?: string) => {
    const textoFinal = (textoPersonalizado || textoEntrada).trim();
    if (!textoFinal) return;

    const novaCliente: ChatMsg = {
      id: `msg-${Date.now()}-c`,
      remetente: "cliente",
      texto: textoFinal,
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setMensagensChat((ant) => [...ant, novaCliente]);
    setTextoEntrada("");
    setEnviandoChat(true);

    try {
      const res = await fetch("/api/gestao-portal/atendimento/simular-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ mensagem: textoFinal, nomeCliente: "Cliente" }),
      });
      const data = await res.json();
      if (data.ok) {
        const respostaCasito: ChatMsg = {
          id: `msg-${Date.now()}-bot`,
          remetente: "casito",
          texto: data.resposta,
          horario: data.horario,
          stickerEmoji: data.sticker?.emojiPadrao,
          stickerNome: data.sticker?.nome,
        };
        setMensagensChat((ant) => [...ant, respostaCasito]);
      }
    } catch (err) {
      console.error("Erro no simulador", err);
    } finally {
      setEnviandoChat(false);
    }
  };

  const criarNovaCampanha = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/gestao-portal/atendimento/campanhas/disparar", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify(formCampanha),
      });
      const data = await res.json();
      if (data.ok) {
        setModalNovaCampanha(false);
        carregarDados();
      }
    } catch {
      alert("Erro ao disparar campanha");
    }
  };

  const atualizarStatusVisita = async (id: string, status: VisitaItem["status"]) => {
    try {
      await fetch("/api/gestao-portal/atendimento/visitas/atualizar-status", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ id, status }),
      });
      carregarDados();
    } catch {
      alert("Erro ao atualizar visita");
    }
  };

  if (carregando) return <Carregando texto="Carregando Inteligência Super-Humana Casa Nova..." />;
  if (erro) return <Erro mensagem={erro} />;

  return (
    <div
      className="grupo-container atendimento-ia-pro"
      style={{ padding: "20px 24px", maxWidth: "1440px", margin: "0 auto" }}
    >
      {/* Banner Principal com o Mascote Oficial Casito */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)",
          borderRadius: "16px",
          padding: "24px 28px",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 10px 25px -5px rgba(5, 150, 105, 0.4)",
          marginBottom: "24px",
          gap: "24px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <img
            src="/mascote_casito_casa_nova.png"
            alt="Mascote Casito Oficial"
            style={{
              width: "100px",
              height: "100px",
              borderRadius: "50%",
              border: "4px solid #34d399",
              boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
              background: "#fff",
              objectFit: "contain",
            }}
          />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
              <span
                style={{
                  background: "#10b981",
                  color: "#064e3b",
                  padding: "3px 10px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.5px",
                }}
              >
                MASCOTE &amp; IA SUPER-HUMANA
              </span>
              <span style={{ fontSize: "12px", color: "#a7f3d0" }}>CRECI J 6949 · Tangará da Serra/MT</span>
            </div>
            <h1 style={{ fontSize: "26px", fontWeight: 800, margin: 0, color: "#fff" }}>
              Casito · Consultor Imobiliário Inteligente &amp; Amigo
            </h1>
            <p style={{ margin: "4px 0 0", color: "#d1fae5", fontSize: "14px", maxWidth: "650px" }}>
              Atendimento caloroso, empático e proativo no WhatsApp para promoções, captação de clientes, esteira de
              vendas e agendamento de visitas presenciais.
            </p>
          </div>
        </div>

        {/* Indicadores do Mascote */}
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.12)",
              padding: "10px 16px",
              borderRadius: "12px",
              textAlign: "center",
              backdropFilter: "blur(6px)",
            }}
          >
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#6ee7b7" }}>{metricas.totalContatosWhatsApp}</div>
            <div style={{ fontSize: "11px", color: "#d1fae5", textTransform: "uppercase" }}>Contatos WhatsApp</div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.12)",
              padding: "10px 16px",
              borderRadius: "12px",
              textAlign: "center",
              backdropFilter: "blur(6px)",
            }}
          >
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#6ee7b7" }}>{metricas.visitasAgendadasMes}</div>
            <div style={{ fontSize: "11px", color: "#d1fae5", textTransform: "uppercase" }}>Visitas Agendadas</div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.12)",
              padding: "10px 16px",
              borderRadius: "12px",
              textAlign: "center",
              backdropFilter: "blur(6px)",
            }}
          >
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#6ee7b7" }}>
              {mascoteInfo?.taxaResolucao || "96.4%"}
            </div>
            <div style={{ fontSize: "11px", color: "#d1fae5", textTransform: "uppercase" }}>Resolução com IA</div>
          </div>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div
        style={{
          display: "flex",
          borderBottom: "2px solid #e5e7eb",
          marginBottom: "24px",
          gap: "8px",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("mascote")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "mascote" ? 700 : 500,
            color: abaAtiva === "mascote" ? "#047857" : "#6b7280",
            borderBottom: abaAtiva === "mascote" ? "3px solid #047857" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Sparkles size={18} /> Mascote &amp; Emojis Super-Humanos
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("campanhas")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "campanhas" ? 700 : 500,
            color: abaAtiva === "campanhas" ? "#047857" : "#6b7280",
            borderBottom: abaAtiva === "campanhas" ? "3px solid #047857" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Megaphone size={18} /> Promoções &amp; Campanhas WhatsApp
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("visitas")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "visitas" ? 700 : 500,
            color: abaAtiva === "visitas" ? "#047857" : "#6b7280",
            borderBottom: abaAtiva === "visitas" ? "3px solid #047857" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Calendar size={18} /> Agenda de Visitas Inteligente ({visitas.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("simulador")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "simulador" ? 700 : 500,
            color: abaAtiva === "simulador" ? "#047857" : "#6b7280",
            borderBottom: abaAtiva === "simulador" ? "3px solid #047857" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <MessageCircle size={18} /> Simulador WhatsApp Casito
        </button>
      </div>

      {/* ABA 1: MASCOTE & EMOJIS */}
      {abaAtiva === "mascote" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "28px" }}>
            {/* Card Emblema Oficial */}
            <div
              style={{
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "20px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                display: "flex",
                gap: "20px",
                alignItems: "center",
              }}
            >
              <img
                src="/logo_emblema_mascote_casanova.png"
                alt="Emblema Oficial Casito"
                style={{ width: "140px", height: "140px", borderRadius: "50%", objectFit: "cover" }}
              />
              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#064e3b" }}>Emblema da Marca Casa Nova</h3>
                <p style={{ fontSize: "13px", color: "#4b5563", lineHeight: 1.5, margin: 0 }}>
                  A união da arquitetura tradicional com o calor humano e modernidade tecnológica. Representa
                  acolhimento em Tangará da Serra, segurança jurídica e proximidade com a família compradora.
                </p>
                <div style={{ marginTop: "10px", display: "flex", gap: "8px" }}>
                  <a
                    href="/logo_emblema_mascote_casanova.png"
                    download="Logo_Emblema_CasaNova_Casito.png"
                    className="btn btn-sm btn-outline"
                    style={{ fontSize: "12px", padding: "4px 10px" }}
                  >
                    Baixar Logo Alta Resolução (PNG)
                  </a>
                </div>
              </div>
            </div>

            {/* Card Mascote 3D */}
            <div
              style={{
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "20px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                display: "flex",
                gap: "20px",
                alignItems: "center",
              }}
            >
              <img
                src="/mascote_casito_casa_nova.png"
                alt="Mascote 3D Casito"
                style={{
                  width: "140px",
                  height: "140px",
                  borderRadius: "12px",
                  objectFit: "contain",
                  background: "#f0fdf4",
                }}
              />
              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#064e3b" }}>
                  Mascote Casito (3D Pixar Style)
                </h3>
                <p style={{ fontSize: "13px", color: "#4b5563", lineHeight: 1.5, margin: 0 }}>
                  Chave de ouro na mão representando a conquista do imóvel, gravata nas cores oficiais da imobiliária e
                  sorriso acolhedor. O Casito atua como avatar oficial nas mensagens de WhatsApp e redes sociais.
                </p>
                <div style={{ marginTop: "10px", display: "flex", gap: "8px" }}>
                  <a
                    href="/mascote_casito_casa_nova.png"
                    download="Mascote_Casito_CasaNova_3D.png"
                    className="btn btn-sm btn-outline"
                    style={{ fontSize: "12px", padding: "4px 10px" }}
                  >
                    Baixar Mascote 3D (PNG 1920px)
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Cartela de Emojis e Stickers 3D */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: "14px",
              padding: "24px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    color: "#111827",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Heart size={20} color="#059669" /> Dicionário de Emojis &amp; Stickers da IA Super-Humana
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
                  A IA da Casa Nova utiliza gatilhos emocionais programados para transmitir calor humano e acolhimento
                  em cada etapa.
                </p>
              </div>
              <a
                href="/cartela_emojis_ia_casanova.png"
                download="Cartela_Emojis_Stickers_Casito.png"
                className="btn btn-sm btn-outline"
                style={{ fontSize: "12px", padding: "6px 12px" }}
              >
                Baixar Cartela de Stickers Completa (PNG 2560px)
              </a>
            </div>

            {/* Imagem da Cartela */}
            <div
              style={{ marginBottom: "20px", borderRadius: "10px", overflow: "hidden", border: "1px solid #d1fae5" }}
            >
              <img
                src="/cartela_emojis_ia_casanova.png"
                alt="Cartela de Emojis da Casa Nova"
                style={{ width: "100%", maxHeight: "380px", objectFit: "cover" }}
              />
            </div>

            {/* Grid dos 8 Emojis com Exemplos e Ação de Teste */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
              {(mascoteInfo?.emojis || []).map((emoji) => (
                <div
                  key={emoji.id}
                  style={{
                    background: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <span style={{ fontSize: "24px" }}>{emoji.emojiPadrao}</span>
                      <strong style={{ fontSize: "14px", color: "#064e3b" }}>{emoji.nome}</strong>
                    </div>
                    <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "6px" }}>
                      <strong>Gatilho:</strong> {emoji.gatilhoEmocional}
                    </div>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "#1f2937",
                        background: "#fff",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #e5e7eb",
                        margin: "6px 0",
                        fontStyle: "italic",
                      }}
                    >
                      "{emoji.exemploUso}"
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAbaAtiva("simulador");
                      dispararMensagemSimulador(emoji.exemploUso);
                    }}
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      color: "#047857",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      marginTop: "6px",
                    }}
                  >
                    Testar no Simulador &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: CAMPANHAS & PROMOÇÕES WHATSAPP */}
      {abaAtiva === "campanhas" && (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "14px", padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: "18px",
                  color: "#111827",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Megaphone size={20} color="#059669" /> Campanhas e Promoções WhatsApp da Casa Nova
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
                Disparos inteligentes pelo WhatsApp oficial com o tom caloroso do Casito, segmentação por perfil e
                métricas em tempo real.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalNovaCampanha(true)}
              style={{
                background: "#047857",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "10px 16px",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <PlusCircle size={16} /> Nova Campanha WhatsApp
            </button>
          </div>

          {/* Tabela de Campanhas */}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f9fafb", textAlign: "left", borderBottom: "2px solid #e5e7eb" }}>
                <th style={{ padding: "12px" }}>Título da Campanha</th>
                <th style={{ padding: "12px" }}>Público-Alvo</th>
                <th style={{ padding: "12px" }}>Status</th>
                <th style={{ padding: "12px" }}>Enviados / Entregues</th>
                <th style={{ padding: "12px" }}>Lidos / Respostas</th>
                <th style={{ padding: "12px" }}>Visitas Geradas</th>
              </tr>
            </thead>
            <tbody>
              {campanhas.map((c) => (
                <tr key={c.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "12px" }}>
                    <div style={{ fontWeight: 600, color: "#111827" }}>{c.titulo}</div>
                    <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>
                      {new Date(c.dataEnvio).toLocaleDateString("pt-BR")}
                    </div>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span style={{ background: "#f3f4f6", padding: "4px 8px", borderRadius: "12px", fontSize: "12px" }}>
                      {c.publicoAlvo.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        background:
                          c.status === "concluida" ? "#d1fae5" : c.status === "em_disparo" ? "#fef3c7" : "#e5e7eb",
                        color: c.status === "concluida" ? "#065f46" : c.status === "em_disparo" ? "#92400e" : "#374151",
                        padding: "3px 8px",
                        borderRadius: "10px",
                        fontSize: "11px",
                        fontWeight: 600,
                      }}
                    >
                      {c.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <strong>{c.metricas.enviados}</strong> env. /{" "}
                    <span style={{ color: "#059669" }}>{c.metricas.entregues}</span> ent.
                  </td>
                  <td style={{ padding: "12px" }}>
                    <strong>{c.metricas.lidos}</strong> lidos /{" "}
                    <span style={{ color: "#2563eb", fontWeight: 700 }}>{c.metricas.respostas}</span> respostas
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        background: "#ecfdf5",
                        color: "#047857",
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontWeight: 700,
                        fontSize: "12px",
                      }}
                    >
                      📅 {c.metricas.visitasAgendadas} visitas
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 3: AGENDA DE VISITAS INTELIGENTE */}
      {abaAtiva === "visitas" && (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "14px", padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: "18px",
                  color: "#111827",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Calendar size={20} color="#059669" /> Agenda de Visitas Capturadas pelo WhatsApp
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
                Visitas pré-agendadas pelo Casito via WhatsApp com qualificação de interesse, confirmação automática e
                lembrete D-1.
              </p>
            </div>
            <button
              type="button"
              onClick={carregarDados}
              style={{
                background: "#f3f4f6",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <RefreshCw size={14} /> Atualizar Fila
            </button>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f9fafb", textAlign: "left", borderBottom: "2px solid #e5e7eb" }}>
                <th style={{ padding: "12px" }}>Protocolo / Data</th>
                <th style={{ padding: "12px" }}>Cliente</th>
                <th style={{ padding: "12px" }}>Imóvel</th>
                <th style={{ padding: "12px" }}>Corretor Responsável</th>
                <th style={{ padding: "12px" }}>Status</th>
                <th style={{ padding: "12px" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {visitas.map((v) => (
                <tr key={v.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "12px" }}>
                    <div style={{ fontWeight: 700, color: "#064e3b" }}>{v.protocolo}</div>
                    <div style={{ fontSize: "12px", color: "#374151", marginTop: "2px" }}>
                      📅{" "}
                      {new Date(v.dataHora).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <div style={{ fontWeight: 600 }}>{v.clienteNome}</div>
                    <div style={{ fontSize: "11px", color: "#059669" }}>{v.clienteTelefone}</div>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span style={{ fontWeight: 600, color: "#111827" }}>{v.imovelCodigo}</span>
                    <div style={{ fontSize: "11px", color: "#6b7280" }}>{v.imovelTitulo}</div>
                  </td>
                  <td style={{ padding: "12px", color: "#4b5563" }}>{v.corretorResponsavel}</td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        background:
                          v.status === "confirmada" ? "#d1fae5" : v.status === "solicitada" ? "#fef3c7" : "#e0e7ff",
                        color:
                          v.status === "confirmada" ? "#065f46" : v.status === "solicitada" ? "#92400e" : "#3730a3",
                        padding: "3px 8px",
                        borderRadius: "10px",
                        fontSize: "11px",
                        fontWeight: 600,
                      }}
                    >
                      {v.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {v.status !== "confirmada" && (
                        <button
                          type="button"
                          onClick={() => atualizarStatusVisita(v.id, "confirmada")}
                          style={{
                            background: "#047857",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Confirmar
                        </button>
                      )}
                      {v.status !== "realizada" && (
                        <button
                          type="button"
                          onClick={() => atualizarStatusVisita(v.id, "realizada")}
                          style={{
                            background: "#2563eb",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Realizada
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA 4: SIMULADOR DE ATENDIMENTO WHATSAPP CASITO */}
      {abaAtiva === "simulador" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "24px" }}>
          {/* Caixa de Mensagens do WhatsApp */}
          <div
            style={{
              background: "#efeae2",
              border: "1px solid #d1d5db",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              height: "600px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              overflow: "hidden",
            }}
          >
            {/* Cabeçalho da Conversa */}
            <div
              style={{
                background: "#075e54",
                color: "#fff",
                padding: "12px 18px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <img
                src="/mascote_casito_casa_nova.png"
                alt="Avatar Casito"
                style={{ width: "42px", height: "42px", borderRadius: "50%", background: "#fff", objectFit: "contain" }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: "15px" }}>Casito · Casa Nova Imóveis</div>
                <div style={{ fontSize: "11px", color: "#a7f3d0" }}>Online · Responde em segundos com carinho</div>
              </div>
            </div>

            {/* Histórico do Chat */}
            <div
              style={{
                flex: 1,
                padding: "18px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {mensagensChat.map((m) => {
                const souEu = m.remetente === "cliente";
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: souEu ? "flex-end" : "flex-start",
                      maxWidth: "75%",
                      background: souEu ? "#d9fdd3" : "#fff",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                      fontSize: "14px",
                      lineHeight: 1.45,
                      color: "#111827",
                    }}
                  >
                    {!souEu && m.stickerEmoji && (
                      <div
                        style={{
                          background: "#ecfdf5",
                          border: "1px solid #a7f3d0",
                          borderRadius: "8px",
                          padding: "4px 8px",
                          marginBottom: "6px",
                          fontSize: "12px",
                          color: "#065f46",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span>{m.stickerEmoji}</span>
                        <strong>Sticker: {m.stickerNome}</strong>
                      </div>
                    )}
                    <div>{m.texto}</div>
                    <div style={{ fontSize: "10px", color: "#6b7280", textAlign: "right", marginTop: "4px" }}>
                      {m.horario}
                    </div>
                  </div>
                );
              })}
              {enviandoChat && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    background: "#fff",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#6b7280",
                  }}
                >
                  Casito está digitando com carinho... 💚
                </div>
              )}
            </div>

            {/* Input de Mensagem */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                dispararMensagemSimulador();
              }}
              style={{
                background: "#f0f2f5",
                padding: "12px",
                display: "flex",
                gap: "8px",
                alignItems: "center",
              }}
            >
              <input
                type="text"
                value={textoEntrada}
                onChange={(e) => setTextoEntrada(e.target.value)}
                placeholder="Digite sua mensagem como se fosse um cliente pelo WhatsApp..."
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "20px",
                  border: "1px solid #d1d5db",
                  outline: "none",
                  fontSize: "14px",
                  background: "#fff",
                }}
              />
              <button
                type="submit"
                disabled={enviandoChat || !textoEntrada.trim()}
                style={{
                  background: "#075e54",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: "42px",
                  height: "42px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Send size={18} />
              </button>
            </form>
          </div>

          {/* Painel Lateral com Sugestões de Teste */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "14px", padding: "18px" }}>
              <h4 style={{ margin: "0 0 10px", fontSize: "14px", color: "#064e3b" }}>Simular Cenários Rápidos</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() =>
                    dispararMensagemSimulador("Quero agendar uma visita no apartamento do Jardim Europa AP2670")
                  }
                  style={{
                    padding: "8px 10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#065f46",
                  }}
                >
                  📅 <strong>Agendamento:</strong> "Quero visitar o AP2670"
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispararMensagemSimulador("Vocês têm alguma promoção com entrada facilitada nesta semana?")
                  }
                  style={{
                    padding: "8px 10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#065f46",
                  }}
                >
                  📣 <strong>Promoção:</strong> "Casas com entrada facilitada"
                </button>
                <button
                  type="button"
                  onClick={() => dispararMensagemSimulador("Quero simular meu financiamento bancário pela Caixa")}
                  style={{
                    padding: "8px 10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#065f46",
                  }}
                >
                  🔑 <strong>Financiamento:</strong> "Simular crédito Caixa/Corban"
                </button>
                <button
                  type="button"
                  onClick={() => dispararMensagemSimulador("Como funciona o aluguel sem fiador na Casa Nova?")}
                  style={{
                    padding: "8px 10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#065f46",
                  }}
                >
                  🏡 <strong>Locação:</strong> "Aluguel sem fiador"
                </button>
              </div>
            </div>

            <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "14px", padding: "16px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#064e3b", marginBottom: "4px" }}>
                🛡️ Conformidade &amp; Humanização
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#047857", lineHeight: 1.4 }}>
                A IA do Casito é orientada pelo manifesto de atendimento super-humano da Casa Nova: nunca soa como robô
                frio, usa emojis afetivos, conhece as ruas de Tangará da Serra e foca em transformar visitantes em
                visitas presenciais.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVA CAMPANHA WHATSAPP */}
      {modalNovaCampanha && (
        <dialog
          open
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            border: "none",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "550px",
              width: "90%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: "18px",
                color: "#064e3b",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Megaphone size={20} color="#059669" /> Criar Campanha Promocional WhatsApp
            </h3>
            <form onSubmit={criarNovaCampanha} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Título da Campanha:
                <input
                  type="text"
                  required
                  value={formCampanha.titulo}
                  onChange={(e) => setFormCampanha({ ...formCampanha, titulo: e.target.value })}
                  placeholder="Ex: Plantão Especial de Casas no Jardim Europa"
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                />
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Público-Alvo Segmentado:
                <select
                  value={formCampanha.publicoAlvo}
                  onChange={(e) => setFormCampanha({ ...formCampanha, publicoAlvo: e.target.value })}
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                >
                  <option value="leads_recentes">Leads Recentes dos Últimos 30 Dias</option>
                  <option value="compradores_primeiro_imovel">Compradores de Primeiro Imóvel (MCMV / SBPE)</option>
                  <option value="investidores">Investidores de Terrenos e Locação Comercial</option>
                  <option value="locatarios_ativos">Locatários Ativos Prontos para Comprar</option>
                </select>
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Total de Destinatários na Fila:
                <input
                  type="number"
                  min="10"
                  max="5000"
                  value={formCampanha.totalDestinatarios}
                  onChange={(e) => setFormCampanha({ ...formCampanha, totalDestinatarios: Number(e.target.value) })}
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                />
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Texto da Mensagem (Tom Casito Super-Humano):
                <textarea
                  required
                  rows={4}
                  value={formCampanha.mensagemTemplate}
                  onChange={(e) => setFormCampanha({ ...formCampanha, mensagemTemplate: e.target.value })}
                  placeholder="Olá! 🏡✨ O Casito separou grandes oportunidades em Tangará da Serra esta semana! 📣🏷️ Responda SIM para conferir!"
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setModalNovaCampanha(false)}
                  style={{
                    background: "#f3f4f6",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#047857",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Iniciar Disparo WhatsApp
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}

export default AtendimentoIaSuperHumana;
