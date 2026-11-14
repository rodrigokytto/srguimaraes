export interface EmojiCasitoItem {
  id: string;
  nome: string;
  significado: string;
  gatilhoEmocional: string;
  emojiPadrao: string;
  stickerUrl: string;
  exemploUso: string;
}

export interface CampanhaPromocionalWhatsApp {
  id: string;
  titulo: string;
  publicoAlvo: "compradores_primeiro_imovel" | "investidores" | "locatarios_ativos" | "leads_recentes" | string;
  totalDestinatarios: number;
  mensagemTemplate: string;
  status: "agendada" | "em_disparo" | "concluida" | "rascunho" | string;
  dataEnvio: string;
  metricas: {
    enviados: number;
    entregues: number;
    lidos: number;
    respostas: number;
    visitasAgendadas: number;
  };
}

export interface AgendamentoVisitaWhatsApp {
  id: string;
  protocolo: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelCodigo: string;
  imovelTitulo: string;
  dataHora: string;
  corretorResponsavel: string;
  status: "solicitada" | "confirmada" | "realizada" | "cancelada" | "reagendada" | string;
  origem: "whatsapp_bot_casito" | "site_publico" | "portal_cliente" | string;
  observacoes: string;
  lembreteEnviadoD1: boolean;
}

export interface MensagemWhatsAppOficial {
  id: string;
  remetente: "cliente" | "casito" | "corretor";
  nomeRemetente: string;
  texto: string;
  horario: string;
  dataHoraIso: string;
  statusEntrega: "pendente" | "enviado" | "entregue" | "lido";
  stickerEmoji?: string;
  stickerNome?: string;
  imovelCodigo?: string;
  linkTour?: string;
  tipoAnexo?: "imagem" | "pdf" | "tour" | "boleto";
}

export interface ConversaWhatsAppOficial {
  id: string;
  telefone: string;
  clienteNome: string;
  clienteAvatar?: string;
  imovelInteresse?: string;
  imovelTitulo?: string;
  ultimaMensagem: string;
  horarioUltimaMensagem: string;
  naoLidas: number;
  modoAtendimento: "ia_casito" | "humano";
  corretorResponsavel?: string;
  protocolo: string;
  mensagens: MensagemWhatsAppOficial[];
}

import {
  ArrowLeft,
  Bot,
  Calendar,
  CheckCheck,
  Heart,
  Megaphone,
  MessageCircle,
  Mic,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";

interface MascoteInfo {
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
  emojis: EmojiCasitoItem[];
  promptDiretriz: string;
}

interface MetricasGerais {
  totalContatosWhatsApp: number;
  campanhasAtivas: number;
  visitasAgendadasMes: number;
  taxaConversaoLeads: string;
}

interface ChatMsg {
  id: string;
  remetente: "cliente" | "casito";
  texto: string;
  horario: string;
  stickerEmoji?: string;
  stickerNome?: string;
}

interface StatusWhatsAppConectado {
  status: string;
  numero: string;
  numeroSecundario: string;
  nomeExibicao: string;
  verificado: boolean;
  seloVerde: boolean;
  qualidade: string;
  plataforma: string;
  webhook: {
    url: string;
    status: string;
    latenciaMs: number;
    ultimoEvento: string;
  };
  iaCasito: {
    ativo: boolean;
    taxaResolucao: string;
    tempoMedioResposta: string;
  };
}

export function AtendimentoIaSuperHumana() {
  const [abaAtiva, setAbaAtiva] = useState<"whatsapp_oficial" | "mascote" | "campanhas" | "visitas" | "simulador">(
    "whatsapp_oficial",
  );
  const [mascoteInfo, setMascoteInfo] = useState<MascoteInfo | null>(null);
  const [metricas, setMetricas] = useState<MetricasGerais>({
    totalContatosWhatsApp: 1055,
    campanhasAtivas: 2,
    visitasAgendadasMes: 3,
    taxaConversaoLeads: "34.2%",
  });
  const [campanhas, setCampanhas] = useState<CampanhaPromocionalWhatsApp[]>([]);
  const [visitas, setVisitas] = useState<AgendamentoVisitaWhatsApp[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Status Conexão WhatsApp Oficial
  const [statusConexao, setStatusConexao] = useState<StatusWhatsAppConectado>({
    status: "conectado",
    numero: "+55 (65) 99660-4681",
    numeroSecundario: "+55 (65) 3326-1234",
    nomeExibicao: "Casa Nova Imóveis Tangará",
    verificado: true,
    seloVerde: true,
    qualidade: "ALTA (Tier 1 - 100.000 msgs/dia)",
    plataforma: "Meta Cloud API v20.0 Oficial",
    webhook: {
      url: "https://casanova.kytto.com.br/canais/whatsapp/webhook",
      status: "operacional",
      latenciaMs: 38,
      ultimoEvento: new Date().toISOString(),
    },
    iaCasito: {
      ativo: true,
      taxaResolucao: "96.4%",
      tempoMedioResposta: "5.8s",
    },
  });

  // Fila de Conversas Oficiais do WhatsApp
  const [conversas, setConversas] = useState<ConversaWhatsAppOficial[]>([]);
  const [conversaSelecionadaId, setConversaSelecionadaId] = useState<string>("conv-004");
  const [conversaAbertaMobile, setConversaAbertaMobile] = useState(false);
  const [ouvindoAudio, setOuvindoAudio] = useState(false);
  const [audioAutoAtivo, setAudioAutoAtivo] = useState(true);
  const [termoBuscaConversa, setTermoBuscaConversa] = useState("");
  const [textoMensagemWhats, setTextoMensagemWhats] = useState("");
  const [enviandoWhats, setEnviandoWhats] = useState(false);
  const [modalNovoWhats, setModalNovoWhats] = useState(false);
  const [formNovoWhats, setFormNovoWhats] = useState({
    telefone: "",
    clienteNome: "",
    imovelCodigo: "AP2670",
    mensagemInicial: "",
  });

  const falarTexto = useCallback((texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const limpo = texto.replace(/[#*`_~]/g, "").replace(/https?:\/\/\S+/g, "link do imóvel");
      const ut = new SpeechSynthesisUtterance(limpo);
      ut.lang = "pt-BR";
      ut.rate = 1.05;
      ut.pitch = 1.1;
      window.speechSynthesis.speak(ut);
    } catch {
      // navegador com restrição de autoplay
    }
  }, []);

  const iniciarGravacaoVoz = useCallback((destinatario: "chat" | "whatsapp") => {
    if (typeof window === "undefined") return;
    type SpeechType = {
      new (): {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: { 0: { transcript: string } }[] }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: SpeechType; webkitSpeechRecognition?: SpeechType })
        .SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: SpeechType }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Seu navegador não possui suporte direto a gravação de voz. Digite sua mensagem no campo.");
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.lang = "pt-BR";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setOuvindoAudio(true);
      rec.onresult = (ev) => {
        const trans = (ev as any).results?.[0]?.[0]?.transcript || "";
        if (destinatario === "chat") {
          setTextoEntrada(trans);
        } else {
          setTextoMensagemWhats(trans);
        }
        setOuvindoAudio(false);
      };
      rec.onerror = () => setOuvindoAudio(false);
      rec.onend = () => setOuvindoAudio(false);
      rec.start();
    } catch {
      setOuvindoAudio(false);
    }
  }, []);

  // Chat Simulador
  const [mensagensChat, setMensagensChat] = useState<ChatMsg[]>([
    {
      id: "msg-1",
      remetente: "casito",
      texto:
        "Olá, que alegria enorme ter você por aqui! 🏡✨ Eu sou o Casito, seu consultor e amigo na Casa Nova Imóveis em Tangará da Serra/MT! Estou aqui para encontrar o seu novo lar, simular seu financiamento ou marcar um cafezinho com a gente! ☕💙 Como posso realizar seu sonho hoje?",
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

      // 1. Resumo da IA
      const res = await fetch("/api/gestao-portal/atendimento/resumo-ia");
      if (res.ok) {
        const json = await res.json();
        if (json.ok) {
          setMascoteInfo(json.mascote);
          setMetricas(json.metricasGerais);
          setCampanhas(json.campanhas || []);
          setVisitas(json.visitas || []);
        }
      }

      // 2. Status WhatsApp Oficial
      const resStatus = await fetch("/api/gestao-portal/atendimento/whatsapp/status");
      if (resStatus.ok) {
        const jsonStatus = await resStatus.json();
        if (jsonStatus.ok) {
          setStatusConexao(jsonStatus);
        }
      }

      // 3. Conversas Oficiais
      const resConv = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas");
      if (resConv.ok) {
        const jsonConv = await resConv.json();
        if (jsonConv.ok && jsonConv.conversas) {
          setConversas(jsonConv.conversas);
          if (jsonConv.conversas.length > 0 && !conversaSelecionadaId) {
            setConversaSelecionadaId(jsonConv.conversas[0].id);
          }
        }
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setCarregando(false);
    }
  }, [conversaSelecionadaId]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const conversaAtiva = conversas.find((c) => c.id === conversaSelecionadaId) || conversas[0];

  const conversasFiltradas = conversas.filter((c) => {
    if (!termoBuscaConversa.trim()) return true;
    const t = termoBuscaConversa.toLowerCase();
    return (
      c.clienteNome.toLowerCase().includes(t) ||
      c.telefone.includes(t) ||
      Boolean(c.imovelInteresse?.toLowerCase().includes(t))
    );
  });

  const alternarModoAtendimento = async (novoModo: "ia_casito" | "humano") => {
    if (!conversaAtiva) return;
    try {
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAtiva.id}/alternar-modo`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ modo: novoModo }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.conversa) {
          setConversas((ant) => ant.map((c) => (c.id === json.conversa.id ? json.conversa : c)));
        }
      }
    } catch (err) {
      console.error("Erro ao alternar modo", err);
    }
  };

  const enviarMensagemWhatsOficial = async (opcoes?: {
    texto?: string;
    stickerEmoji?: string;
    stickerNome?: string;
    imovelCodigo?: string;
    linkTour?: string;
    tipoAnexo?: "imagem" | "pdf" | "tour" | "boleto";
  }) => {
    if (!conversaAtiva) return;
    const txt = (opcoes?.texto || textoMensagemWhats).trim();
    if (!txt && !opcoes?.stickerNome && !opcoes?.linkTour) return;

    setEnviandoWhats(true);
    try {
      const payload: Partial<MensagemWhatsAppOficial> = {
        texto: txt,
        remetente: conversaAtiva.modoAtendimento === "humano" ? "corretor" : "casito",
        stickerEmoji: opcoes?.stickerEmoji,
        stickerNome: opcoes?.stickerNome,
        imovelCodigo: opcoes?.imovelCodigo,
        linkTour: opcoes?.linkTour,
        tipoAnexo: opcoes?.tipoAnexo,
      };

      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAtiva.id}/enviar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.conversa) {
          setConversas((ant) => ant.map((c) => (c.id === json.conversa.id ? json.conversa : c)));
          setTextoMensagemWhats("");
          if (audioAutoAtivo && json.conversa.mensagens && json.conversa.mensagens.length > 0) {
            const ult = json.conversa.mensagens[json.conversa.mensagens.length - 1];
            if (ult.remetente === "casito") {
              falarTexto(ult.texto);
            }
          }
        }
      }
    } catch (err) {
      console.error("Erro ao enviar mensagem WhatsApp", err);
    } finally {
      setEnviandoWhats(false);
    }
  };

  const iniciarNovaConversa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas/iniciar", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify(formNovoWhats),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.conversa) {
          setConversas((ant) => [json.conversa, ...ant]);
          setConversaSelecionadaId(json.conversa.id);
          setModalNovoWhats(false);
          setFormNovoWhats({ telefone: "", clienteNome: "", imovelCodigo: "AP2670", mensagemInicial: "" });
        }
      }
    } catch (err) {
      console.error("Erro ao iniciar conversa", err);
    }
  };

  const dispararTesteRodrigo = async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/whatsapp/disparar-teste-rodrigo", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await carregarDados();
        setConversaSelecionadaId("conv-004");
      }
    } catch (err) {
      console.error("Erro ao disparar teste para Rodrigo", err);
    } finally {
      setCarregando(false);
    }
  };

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
        if (audioAutoAtivo && data.resposta) {
          falarTexto(data.resposta);
        }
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
    } catch (err) {
      console.error("Erro ao criar campanha", err);
    }
  };

  const atualizarStatusVisita = async (id: string, novoStatus: "confirmada" | "realizada") => {
    try {
      const res = await fetch("/api/gestao-portal/atendimento/visitas/atualizar-status", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ id, status: novoStatus }),
      });
      if (res.ok) {
        carregarDados();
      }
    } catch (err) {
      console.error("Erro ao atualizar visita", err);
    }
  };

  return (
    <div
      className="grupo-container atendimento-ia-pro"
      style={{ padding: "16px 20px", maxWidth: "1440px", margin: "0 auto" }}
    >
      <style>{`
        .atendimento-ia-pro * {
          box-sizing: border-box;
        }
        @media (max-width: 820px) {
          .atendimento-ia-pro {
            padding: 8px 4px !important;
            width: 100% !important;
            max-width: 100% !important;
            overflow-x: hidden !important;
          }
          .atendimento-banner-hero {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 14px 12px !important;
            gap: 14px !important;
            width: 100% !important;
            max-width: 100% !important;
            overflow: hidden !important;
            min-width: 0 !important;
          }
          .atendimento-banner-corpo {
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            gap: 10px !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
          }
          .atendimento-banner-corpo h1 {
            font-size: 18px !important;
            line-height: 1.25 !important;
            word-break: break-word !important;
          }
          .atendimento-banner-corpo p {
            font-size: 12px !important;
            word-break: break-word !important;
          }
          .atendimento-banner-badges {
            flex-direction: column !important;
            gap: 4px !important;
            align-items: center !important;
            width: 100% !important;
          }
          .atendimento-banner-badges span {
            white-space: normal !important;
            word-break: break-word !important;
            text-align: center !important;
            font-size: 11px !important;
          }
          .atendimento-banner-stats {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
          }
          .atendimento-banner-status-card {
            grid-column: span 2 !important;
            min-width: unset !important;
            width: 100% !important;
            max-width: 100% !important;
            word-break: break-word !important;
          }
          .atendimento-abas-scroll {
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            padding-bottom: 6px !important;
            gap: 4px !important;
            width: 100% !important;
          }
          .atendimento-abas-scroll button {
            padding: 8px 12px !important;
            font-size: 12px !important;
            flex-shrink: 0 !important;
          }
          .atendimento-barra-status {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            padding: 10px 12px !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            overflow: hidden !important;
          }
          .atendimento-barra-botoes {
            flex-direction: column !important;
            width: 100% !important;
            gap: 6px !important;
          }
          .atendimento-barra-botoes > * {
            width: 100% !important;
            justify-content: center !important;
            font-size: 12px !important;
            padding: 10px 12px !important;
          }
          .atendimento-chat-grid {
            display: block !important;
            height: auto !important;
            border-radius: 12px !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            overflow: hidden !important;
          }
          .atendimento-chat-col-lista.esconder-mobile {
            display: none !important;
          }
          .atendimento-chat-col-chat.esconder-mobile {
            display: none !important;
          }
          .atendimento-chat-col-lista {
            width: 100% !important;
            max-width: 100% !important;
            height: 600px !important;
            border-right: none !important;
          }
          .atendimento-chat-col-chat {
            width: 100% !important;
            max-width: 100% !important;
            height: calc(100vh - 140px) !important;
            min-height: 500px !important;
          }
          .btn-voltar-mobile {
            display: inline-flex !important;
          }
          .atendimento-chat-header {
            padding: 10px 12px !important;
            width: 100% !important;
            max-width: 100% !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .atendimento-chat-header-info {
            flex: 1 !important;
            max-width: 220px !important;
          }
          .atendimento-chat-header-acoes {
            width: 100% !important;
            justify-content: space-between !important;
            gap: 4px !important;
          }
          .atendimento-chat-header-acoes button {
            flex: 1 !important;
            justify-content: center !important;
            padding: 6px 4px !important;
            font-size: 11px !important;
          }
          .atendimento-chat-acoes-rapidas {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            width: 100% !important;
          }
          .atendimento-chat-input-container {
            padding: 8px 10px !important;
            gap: 6px !important;
          }
        }
        @media (min-width: 821px) {
          .btn-voltar-mobile {
            display: none !important;
          }
        }
      `}</style>
      {/* Banner Principal com o Mascote Oficial Casito em Azul e Branco */}
      <div
        className="atendimento-banner-hero"
        style={{
          background: "linear-gradient(135deg, #005f7e 0%, #0080a9 50%, #0284c7 100%)",
          borderRadius: "16px",
          padding: "24px 28px",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 10px 25px -5px rgba(0, 128, 169, 0.4)",
          marginBottom: "24px",
          gap: "24px",
          flexWrap: "wrap",
        }}
      >
        <div className="atendimento-banner-corpo" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <img
            src="/mascote_casito_azul_casa_nova.png"
            alt="Mascote Casito Oficial"
            style={{
              width: "100px",
              height: "100px",
              borderRadius: "50%",
              border: "4px solid #38bdf8",
              boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
              background: "#fff",
              objectFit: "contain",
            }}
          />
          <div>
            <div
              className="atendimento-banner-badges"
              style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px", flexWrap: "wrap" }}
            >
              <span
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  padding: "3px 10px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.5px",
                }}
              >
                WHATSAPP OFICIAL (+55 65 99660-4681) · IA SOBERANA CASITO
              </span>
              <span style={{ fontSize: "12px", color: "#e0f2fe" }}>CRECI J 6949 · Tangará da Serra/MT</span>
            </div>
            <h1 style={{ fontSize: "26px", fontWeight: 800, margin: 0, color: "#fff" }}>
              Casito · Inteligência Imobiliária Super-Humana &amp; WhatsApp Oficial
            </h1>
            <p style={{ margin: "4px 0 0", color: "#e0f2fe", fontSize: "14px", maxWidth: "650px" }}>
              Número homologado <strong>+55 65 99660-4681</strong> com Meta Cloud API Oficial. Integra e supera os
              motores de <strong>Isa (NossaGente / UISA)</strong> e <strong>Trex / Dino (Barbearia Dino)</strong> com
              transcrição de áudio, visão de imagens, travas anti-alucinação, agendamento imediato e esteira bancária
              Corban.
            </p>
          </div>
        </div>

        {/* Card do Status Conectado */}
        <div
          className="atendimento-banner-stats"
          style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.15)",
              padding: "10px 16px",
              borderRadius: "12px",
              textAlign: "center",
              backdropFilter: "blur(6px)",
            }}
          >
            <div style={{ fontSize: "18px", fontWeight: 800, color: "#38bdf8" }}>{metricas.totalContatosWhatsApp}</div>
            <div style={{ fontSize: "10px", color: "#e0f2fe", textTransform: "uppercase" }}>Contatos Ativos</div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.15)",
              padding: "10px 16px",
              borderRadius: "12px",
              textAlign: "center",
              backdropFilter: "blur(6px)",
            }}
          >
            <div style={{ fontSize: "18px", fontWeight: 800, color: "#38bdf8" }}>{metricas.taxaConversaoLeads}</div>
            <div style={{ fontSize: "10px", color: "#e0f2fe", textTransform: "uppercase" }}>Conversão IA</div>
          </div>
          <div
            className="atendimento-banner-status-card"
            style={{
              background: "rgba(255,255,255,0.15)",
              padding: "12px 18px",
              borderRadius: "14px",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.25)",
              minWidth: "240px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <span
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "50%",
                  background: "#22c55e",
                  display: "inline-block",
                  boxShadow: "0 0 8px #22c55e",
                }}
              />
              <strong style={{ fontSize: "12px", color: "#a7f3d0", letterSpacing: "0.5px" }}>
                WHATSAPP ATIVO &amp; ONLINE
              </strong>
            </div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>{statusConexao.numero}</div>
            <div style={{ fontSize: "11px", color: "#e0f2fe" }}>
              {statusConexao.nomeExibicao} · Webhook: {statusConexao.webhook.latenciaMs}ms
            </div>
          </div>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div
        className="atendimento-abas-scroll"
        style={{
          display: "flex",
          borderBottom: "2px solid #e5e7eb",
          marginBottom: "24px",
          gap: "8px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("whatsapp_oficial")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "whatsapp_oficial" ? 700 : 500,
            color: abaAtiva === "whatsapp_oficial" ? "#0080a9" : "#6b7280",
            borderBottom: abaAtiva === "whatsapp_oficial" ? "3px solid #0080a9" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Phone size={18} /> WhatsApp Oficial ao Vivo ({conversas.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("mascote")}
          style={{
            padding: "12px 20px",
            border: "none",
            background: "none",
            fontWeight: abaAtiva === "mascote" ? 700 : 500,
            color: abaAtiva === "mascote" ? "#0080a9" : "#6b7280",
            borderBottom: abaAtiva === "mascote" ? "3px solid #0080a9" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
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
            color: abaAtiva === "campanhas" ? "#0080a9" : "#6b7280",
            borderBottom: abaAtiva === "campanhas" ? "3px solid #0080a9" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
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
            color: abaAtiva === "visitas" ? "#0080a9" : "#6b7280",
            borderBottom: abaAtiva === "visitas" ? "3px solid #0080a9" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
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
            color: abaAtiva === "simulador" ? "#0080a9" : "#6b7280",
            borderBottom: abaAtiva === "simulador" ? "3px solid #0080a9" : "3px solid transparent",
            cursor: "pointer",
            fontSize: "15px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <MessageCircle size={18} /> Simulador Conversacional Casito
        </button>
      </div>

      {erro && (
        <div
          style={{
            background: "#fef2f2",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
          }}
        >
          {erro}
        </div>
      )}

      {carregando && (
        <div style={{ textAlign: "center", color: "#0080a9", padding: "8px", fontSize: "13px" }}>
          Sincronizando WhatsApp oficial...
        </div>
      )}

      {/* ABA 0: WHATSAPP OFICIAL CONECTADO & CONVERSAS EM TEMPO REAL */}
      {abaAtiva === "whatsapp_oficial" && (
        <div>
          {/* Barra de Status e Ação Rápida */}
          <div
            className="atendimento-barra-status"
            style={{
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: "14px",
              padding: "16px 20px",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Wifi size={14} /> Meta Cloud API Conectada
                </span>
                <span style={{ fontSize: "13px", color: "#374151", fontWeight: 600 }}>
                  {statusConexao.numero} ({statusConexao.nomeExibicao})
                </span>
              </div>
              <span style={{ color: "#d1d5db" }}>|</span>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>
                SLA Médio: <strong style={{ color: "#0080a9" }}>{statusConexao.iaCasito.tempoMedioResposta}</strong> ·
                Resolução IA: <strong style={{ color: "#0080a9" }}>{statusConexao.iaCasito.taxaResolucao}</strong>
              </div>
            </div>

            <div className="atendimento-barra-botoes" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <a
                href="https://wa.me/5565996604681"
                target="_blank"
                rel="noreferrer"
                style={{
                  background: "#25d366",
                  color: "#fff",
                  textDecoration: "none",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 6px rgba(37, 211, 102, 0.3)",
                }}
              >
                <Phone size={14} /> Abrir WhatsApp Web (+55 65 99660-4681)
              </a>
              <button
                type="button"
                onClick={carregarDados}
                style={{
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  color: "#0080a9",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <RefreshCw size={14} /> Atualizar Inbox
              </button>
              <button
                type="button"
                onClick={() => setModalNovoWhats(true)}
                style={{
                  background: "#0080a9",
                  color: "#fff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <PlusCircle size={15} /> + Iniciar Conversa WhatsApp
              </button>
              <button
                type="button"
                onClick={dispararTesteRodrigo}
                style={{
                  background: "#0284c7",
                  color: "#fff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 6px rgba(2, 132, 199, 0.3)",
                }}
              >
                <Send size={14} /> Disparar Teste: Rodrigo Gonçalves (14-997462929)
              </button>
            </div>
          </div>

          {/* Painel Central: Fila à Esquerda (380px) + Chat Oficial à Direita */}
          <div
            className="atendimento-chat-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "380px 1fr",
              gap: "20px",
              height: "720px",
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: "16px",
              overflow: "hidden",
              boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
            }}
          >
            {/* Coluna da Esquerda: Lista de Conversas do WhatsApp */}
            <div
              className={`atendimento-chat-col-lista ${conversaAbertaMobile ? "esconder-mobile" : ""}`}
              style={{
                borderRight: "1px solid #e5e7eb",
                display: "flex",
                flexDirection: "column",
                background: "#f8fafc",
              }}
            >
              {/* Barra de Busca de Clientes */}
              <div style={{ padding: "14px 16px", borderBottom: "1px solid #e5e7eb", background: "#fff" }}>
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Search size={16} color="#9ca3af" style={{ position: "absolute", left: "12px" }} />
                  <input
                    type="text"
                    value={termoBuscaConversa}
                    onChange={(e) => setTermoBuscaConversa(e.target.value)}
                    placeholder="Buscar cliente, telefone ou imóvel..."
                    style={{
                      width: "100%",
                      padding: "8px 12px 8px 36px",
                      borderRadius: "8px",
                      border: "1px solid #d1d5db",
                      fontSize: "13px",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              {/* Lista Scrollável de Conversas */}
              <div style={{ flex: 1, overflowY: "auto" }}>
                {conversasFiltradas.map((conv) => {
                  const ativa = conv.id === conversaAtiva?.id;
                  return (
                    <button
                      type="button"
                      key={conv.id}
                      onClick={() => {
                        setConversaSelecionadaId(conv.id);
                        setConversaAbertaMobile(true);
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        border: "none",
                        padding: "14px 16px",
                        borderBottom: "1px solid #e2e8f0",
                        background: ativa ? "#e0f2fe" : "#fff",
                        borderLeft: ativa ? "4px solid #0080a9" : "4px solid transparent",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: "4px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <img
                            src={conv.clienteAvatar || "/mascote_casito_azul_casa_nova.png"}
                            alt={conv.clienteNome}
                            style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "14px", color: "#111827" }}>
                              {conv.clienteNome}
                            </div>
                            <div style={{ fontSize: "11px", color: "#0080a9", fontWeight: 600 }}>{conv.telefone}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: "11px", color: "#6b7280" }}>{conv.horarioUltimaMensagem}</span>
                          {conv.naoLidas > 0 && (
                            <div
                              style={{
                                background: "#0080a9",
                                color: "#fff",
                                borderRadius: "10px",
                                fontSize: "11px",
                                padding: "1px 6px",
                                fontWeight: 700,
                                marginTop: "3px",
                                display: "inline-block",
                              }}
                            >
                              {conv.naoLidas}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tag do Imóvel de Interesse */}
                      {conv.imovelInteresse && (
                        <div
                          style={{
                            display: "inline-block",
                            background: "#f0f9ff",
                            color: "#0369a1",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: 700,
                            margin: "4px 0",
                            border: "1px solid #bae6fd",
                          }}
                        >
                          IMÓVEL {conv.imovelInteresse}
                        </div>
                      )}

                      {/* Resumo da Última Mensagem */}
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: "12px",
                          color: "#4b5563",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {conv.ultimaMensagem}
                      </p>

                      {/* Indicador de Modo de Atendimento */}
                      <div
                        style={{
                          marginTop: "6px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "10px",
                            fontWeight: 600,
                            background: conv.modoAtendimento === "ia_casito" ? "#e0f2fe" : "#fef3c7",
                            color: conv.modoAtendimento === "ia_casito" ? "#0369a1" : "#92400e",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          {conv.modoAtendimento === "ia_casito" ? <Bot size={10} /> : <UserCheck size={10} />}
                          {conv.modoAtendimento === "ia_casito" ? "IA Casito Ativo" : "Corretor Humano"}
                        </span>
                        <span style={{ fontSize: "10px", color: "#9ca3af" }}>{conv.protocolo}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Coluna da Direita: Janela de Chat Oficial do WhatsApp */}
            {conversaAtiva ? (
              <div
                className={`atendimento-chat-col-chat ${!conversaAbertaMobile ? "esconder-mobile" : ""}`}
                style={{ display: "flex", flexDirection: "column", height: "100%", background: "#efeae2" }}
              >
                {/* Cabeçalho da Conversa Selecionada */}
                <div
                  className="atendimento-chat-header"
                  style={{
                    background: "#005f7e",
                    color: "#fff",
                    padding: "12px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => setConversaAbertaMobile(false)}
                      className="btn-voltar-mobile"
                      style={{
                        background: "rgba(255,255,255,0.2)",
                        color: "#fff",
                        border: "none",
                        padding: "6px 10px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        alignItems: "center",
                        gap: "4px",
                        cursor: "pointer",
                      }}
                    >
                      <ArrowLeft size={14} /> Voltar
                    </button>
                    <img
                      src={conversaAtiva.clienteAvatar || "/mascote_casito_azul_casa_nova.png"}
                      alt={conversaAtiva.clienteNome}
                      style={{ width: "42px", height: "42px", borderRadius: "50%", objectFit: "cover" }}
                    />
                    <div className="atendimento-chat-header-info">
                      <div
                        style={{ fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "6px" }}
                      >
                        {conversaAtiva.clienteNome}
                        <span
                          style={{ fontSize: "11px", background: "#0284c7", padding: "1px 6px", borderRadius: "4px" }}
                        >
                          {conversaAtiva.imovelInteresse}
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: "#e0f2fe" }}>
                        {conversaAtiva.telefone} · {conversaAtiva.imovelTitulo || "Interesse Imobiliário Tangará"}
                      </div>
                    </div>
                  </div>

                  {/* Controles de Modo: IA Casito vs Corretor Humano */}
                  <div
                    className="atendimento-chat-header-acoes"
                    style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setAudioAutoAtivo(!audioAutoAtivo);
                        if (!audioAutoAtivo) {
                          falarTexto("Voz do Casito ativada com sucesso!");
                        }
                      }}
                      title="Ativar ou desativar reprodução de voz automática do Casito"
                      style={{
                        background: audioAutoAtivo ? "#38bdf8" : "rgba(255,255,255,0.2)",
                        color: audioAutoAtivo ? "#00364d" : "#e0f2fe",
                        border: "none",
                        borderRadius: "6px",
                        padding: "5px 8px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      {audioAutoAtivo ? <Volume2 size={13} /> : <VolumeX size={13} />}
                      <span>{audioAutoAtivo ? "Voz IA: Ligada" : "Voz IA: Mudo"}</span>
                    </button>
                    <div
                      style={{
                        background: "rgba(255,255,255,0.15)",
                        borderRadius: "8px",
                        padding: "3px",
                        display: "flex",
                        gap: "4px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => alternarModoAtendimento("ia_casito")}
                        style={{
                          background: conversaAtiva.modoAtendimento === "ia_casito" ? "#fff" : "transparent",
                          color: conversaAtiva.modoAtendimento === "ia_casito" ? "#005f7e" : "#e0f2fe",
                          border: "none",
                          padding: "5px 10px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Bot size={13} /> IA Casito
                      </button>
                      <button
                        type="button"
                        onClick={() => alternarModoAtendimento("humano")}
                        style={{
                          background: conversaAtiva.modoAtendimento === "humano" ? "#fff" : "transparent",
                          color: conversaAtiva.modoAtendimento === "humano" ? "#005f7e" : "#e0f2fe",
                          border: "none",
                          padding: "5px 10px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <UserCheck size={13} /> Corretor Humano
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAbaAtiva("visitas");
                      }}
                      style={{
                        background: "#38bdf8",
                        color: "#00364d",
                        border: "none",
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Calendar size={13} /> Agendar Visita
                    </button>
                  </div>
                </div>

                {/* Área de Mensagens do WhatsApp com Fundo Clássico */}
                <div
                  style={{
                    flex: 1,
                    padding: "20px",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div style={{ textAlign: "center", margin: "10px 0" }}>
                    <span
                      style={{
                        background: "rgba(255,255,255,0.85)",
                        padding: "4px 12px",
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: "#6b7280",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                      }}
                    >
                      🔒 Mensagens protegidas de ponta a ponta via Meta Cloud API Oficial da Casa Nova
                    </span>
                  </div>

                  {conversaAtiva.mensagens.map((msg) => {
                    const eCliente = msg.remetente === "cliente";
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: eCliente ? "flex-start" : "flex-end",
                          maxWidth: "70%",
                          background: eCliente ? "#fff" : "#e0f2fe",
                          borderRadius: "10px",
                          padding: "10px 14px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                          fontSize: "14px",
                          lineHeight: 1.45,
                          color: "#111827",
                        }}
                      >
                        {/* Identificação do Remetente */}
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: eCliente ? "#0369a1" : "#005f7e",
                            marginBottom: "4px",
                          }}
                        >
                          {msg.nomeRemetente}
                        </div>

                        {/* Sticker do Casito Anexado */}
                        {msg.stickerEmoji && (
                          <div
                            style={{
                              background: "#f0f9ff",
                              border: "1px solid #bae6fd",
                              borderRadius: "8px",
                              padding: "4px 8px",
                              marginBottom: "6px",
                              fontSize: "12px",
                              color: "#0369a1",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <span>{msg.stickerEmoji}</span>
                            <strong>Sticker: {msg.stickerNome}</strong>
                          </div>
                        )}

                        {/* Card do Imóvel / Link Tour */}
                        {msg.linkTour && (
                          <div
                            style={{
                              background: "#fff",
                              border: "1px solid #bae6fd",
                              borderRadius: "8px",
                              padding: "10px",
                              margin: "6px 0",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "10px",
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: "13px", color: "#005f7e" }}>
                                🎬 Vídeo Tour Imóvel {msg.imovelCodigo}
                              </div>
                              <div style={{ fontSize: "11px", color: "#6b7280" }}>Jardim Europa · Tangará da Serra</div>
                            </div>
                            <a
                              href={msg.linkTour}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                background: "#0080a9",
                                color: "#fff",
                                padding: "6px 12px",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: 700,
                                textDecoration: "none",
                              }}
                            >
                              Assistir Tour
                            </a>
                          </div>
                        )}

                        <div>{msg.texto}</div>

                        <div
                          style={{
                            fontSize: "10px",
                            color: "#6b7280",
                            textAlign: "right",
                            marginTop: "4px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: "4px",
                          }}
                        >
                          {!eCliente && (
                            <button
                              type="button"
                              title="Ouvir resposta (Voz do Casito · Read-Aloud)"
                              onClick={() => {
                                if ("speechSynthesis" in window) {
                                  window.speechSynthesis.cancel();
                                  const utterance = new SpeechSynthesisUtterance(
                                    msg.texto.replace(/[\u{1F300}-\u{1F9FF}]/gu, ""),
                                  );
                                  utterance.lang = "pt-BR";
                                  utterance.rate = 1.05;
                                  window.speechSynthesis.speak(utterance);
                                }
                              }}
                              style={{
                                background: "transparent",
                                border: "none",
                                cursor: "pointer",
                                padding: "2px",
                                color: "#0369a1",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <Volume2 size={13} />
                            </button>
                          )}
                          <span>{msg.horario}</span>
                          {!eCliente && (
                            <CheckCheck size={14} color={msg.statusEntrega === "lido" ? "#0284c7" : "#9ca3af"} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Barra de Ações Rápidas Imobiliárias */}
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "8px 16px",
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    gap: "8px",
                    overflowX: "auto",
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      enviarMensagemWhatsOficial({
                        texto: "Aqui está o link do vídeo tour para você conferir cada cômodo com som e narração! 🎬🏡",
                        linkTour: "https://casanova.kytto.com.br/tour/ap2670",
                        imovelCodigo: "AP2670",
                        tipoAnexo: "tour",
                      })
                    }
                    style={{
                      background: "#fff",
                      border: "1px solid #bae6fd",
                      color: "#0369a1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Video size={12} /> Enviar Vídeo Tour (AP2670)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      enviarMensagemWhatsOficial({
                        texto:
                          "Ótima notícia! Seu parecer de crédito bancário foi emitido com sucesso pela nossa esteira Corban! 🛡️📋",
                        stickerEmoji: "🔑😉",
                        stickerNome: "Entrega das Chaves",
                      })
                    }
                    style={{
                      background: "#fff",
                      border: "1px solid #bae6fd",
                      color: "#0369a1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <ShieldCheck size={12} /> Enviar Carta de Crédito Corban
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      enviarMensagemWhatsOficial({
                        texto:
                          "Que tal um café aqui na Casa Nova Imóveis em Tangará da Serra para conversarmos pessoalmente? ☕💙",
                        stickerEmoji: "☕🏠",
                        stickerNome: "Convite para Café",
                      })
                    }
                    style={{
                      background: "#fff",
                      border: "1px solid #bae6fd",
                      color: "#0369a1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    ☕ Convite para Café
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      enviarMensagemWhatsOficial({
                        texto:
                          "Parabéns pelo novo lar! Toda a equipe da Casa Nova celebra essa grande conquista com você e sua família! 🤝🎉",
                        stickerEmoji: "🤝🎉",
                        stickerNome: "Negócio Fechado",
                      })
                    }
                    style={{
                      background: "#fff",
                      border: "1px solid #bae6fd",
                      color: "#0369a1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    🤝 Negócio Fechado!
                  </button>
                </div>

                {/* Formulário de Envio do WhatsApp */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    enviarMensagemWhatsOficial();
                  }}
                  className="atendimento-chat-input-container"
                  style={{
                    background: "#f0f2f5",
                    padding: "12px 18px",
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => iniciarGravacaoVoz("whatsapp")}
                    title="Gravar áudio / Falar com a IA Casito"
                    style={{
                      background: ouvindoAudio ? "#ef4444" : "#0284c7",
                      color: "#fff",
                      border: "none",
                      width: "42px",
                      height: "42px",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                      boxShadow: ouvindoAudio ? "0 0 12px #ef4444" : "0 2px 6px rgba(2, 132, 199, 0.35)",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <Mic size={18} />
                  </button>
                  <input
                    type="text"
                    value={textoMensagemWhats}
                    onChange={(e) => setTextoMensagemWhats(e.target.value)}
                    placeholder={
                      ouvindoAudio
                        ? "🎤 Ouvindo sua voz... pode falar!"
                        : conversaAtiva.modoAtendimento === "humano"
                          ? `Digite sua resposta como corretor para ${conversaAtiva.clienteNome}...`
                          : "Digite uma mensagem rápida para enviar pelo WhatsApp oficial..."
                    }
                    style={{
                      flex: 1,
                      padding: "10px 16px",
                      borderRadius: "20px",
                      border: "1px solid #d1d5db",
                      outline: "none",
                      fontSize: "14px",
                      background: "#fff",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={enviandoWhats || !textoMensagemWhats.trim()}
                    style={{
                      background: "#0080a9",
                      color: "#fff",
                      border: "none",
                      borderRadius: "50%",
                      width: "44px",
                      height: "44px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(0, 128, 169, 0.4)",
                    }}
                  >
                    <Send size={18} />
                  </button>
                </form>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6b7280",
                  fontSize: "14px",
                }}
              >
                Selecione uma conversa ao lado para visualizar o atendimento.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 1: MASCOTE & EMOJIS */}
      {abaAtiva === "mascote" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "28px" }}>
            {/* Card Emblema Oficial em Azul */}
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
                src="/logo_emblema_mascote_azul_casanova.png"
                alt="Emblema Oficial Casito em Azul"
                style={{ width: "140px", height: "140px", borderRadius: "50%", objectFit: "cover" }}
              />
              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#005f7e" }}>Emblema Oficial Casa Nova</h3>
                <p style={{ fontSize: "13px", color: "#4b5563", lineHeight: 1.5, margin: 0 }}>
                  A união da arquitetura tradicional com o acolhimento humano no azul e branco oficial. Representa
                  solidez jurídica em Tangará da Serra e parceria com a família compradora.
                </p>
                <div style={{ marginTop: "10px", display: "flex", gap: "8px" }}>
                  <a
                    href="/logo_emblema_mascote_azul_casanova.png"
                    download="Logo_Emblema_CasaNova_Azul.png"
                    className="btn btn-sm btn-outline"
                    style={{ fontSize: "12px", padding: "4px 10px", borderColor: "#0080a9", color: "#0080a9" }}
                  >
                    Baixar Logo Alta Resolução (PNG)
                  </a>
                </div>
              </div>
            </div>

            {/* Card Mascote 3D em Azul */}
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
                src="/mascote_casito_azul_casa_nova.png"
                alt="Mascote 3D Casito em Azul"
                style={{
                  width: "140px",
                  height: "140px",
                  borderRadius: "12px",
                  objectFit: "contain",
                  background: "#f0f9ff",
                }}
              />
              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#005f7e" }}>
                  Mascote Casito (3D Pixar Style)
                </h3>
                <p style={{ fontSize: "13px", color: "#4b5563", lineHeight: 1.5, margin: 0 }}>
                  Chave de ouro na mão representando a conquista do imóvel, telhado e tênis no azul oficial da Casa Nova
                  e gravata listrada. O Casito é o avatar oficial de atendimento no WhatsApp.
                </p>
                <div style={{ marginTop: "10px", display: "flex", gap: "8px" }}>
                  <a
                    href="/mascote_casito_azul_casa_nova.png"
                    download="Mascote_Casito_Azul_3D.png"
                    className="btn btn-sm btn-outline"
                    style={{ fontSize: "12px", padding: "4px 10px", borderColor: "#0080a9", color: "#0080a9" }}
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
                    color: "#005f7e",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Heart size={20} color="#0080a9" /> Dicionário de Emojis &amp; Stickers da IA Super-Humana
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6b7280" }}>
                  A IA da Casa Nova utiliza gatilhos emocionais programados para transmitir calor humano e acolhimento
                  em cada etapa da negociação.
                </p>
              </div>
              <a
                href="/cartela_emojis_ia_azul_casanova.png"
                download="Cartela_Emojis_Stickers_Casito_Azul.png"
                className="btn btn-sm btn-outline"
                style={{ fontSize: "12px", padding: "6px 12px", borderColor: "#0080a9", color: "#0080a9" }}
              >
                Baixar Cartela de Stickers Completa (PNG 2560px)
              </a>
            </div>

            {/* Imagem da Cartela em Azul */}
            <div
              style={{ marginBottom: "20px", borderRadius: "10px", overflow: "hidden", border: "1px solid #bae6fd" }}
            >
              <img
                src="/cartela_emojis_ia_azul_casanova.png"
                alt="Cartela de Emojis da Casa Nova em Azul"
                style={{ width: "100%", maxHeight: "420px", objectFit: "cover" }}
              />
            </div>

            {/* Grid dos 8 Emojis com Exemplos e Ação de Teste */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
              {(mascoteInfo?.emojis || []).map((emoji) => (
                <div
                  key={emoji.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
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
                      <strong style={{ fontSize: "14px", color: "#005f7e" }}>{emoji.nome}</strong>
                    </div>
                    <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "6px" }}>
                      <strong>Gatilho:</strong> {emoji.gatilhoEmocional}
                    </div>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "#1e293b",
                        background: "#fff",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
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
                      background: "#f0f9ff",
                      border: "1px solid #bae6fd",
                      color: "#0284c7",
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
                  color: "#005f7e",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Megaphone size={20} color="#0080a9" /> Campanhas e Promoções WhatsApp da Casa Nova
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
                background: "#0080a9",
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
              <tr style={{ background: "#f8fafc", textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>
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
                    <div style={{ fontSize: "11px", color: "#6b7280" }}>
                      {new Date(c.dataEnvio).toLocaleDateString("pt-BR")}
                    </div>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span style={{ background: "#f3f4f6", padding: "3px 8px", borderRadius: "4px", fontSize: "11px" }}>
                      {c.publicoAlvo.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        background:
                          c.status === "concluida" ? "#e0f2fe" : c.status === "em_disparo" ? "#fef3c7" : "#f3f4f6",
                        color: c.status === "concluida" ? "#0369a1" : c.status === "em_disparo" ? "#92400e" : "#374151",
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
                    <span style={{ color: "#0080a9" }}>{c.metricas.entregues} ent.</span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <strong>{c.metricas.lidos}</strong> lidos /{" "}
                    <span style={{ color: "#0284c7", fontWeight: 600 }}>{c.metricas.respostas} respostas</span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <span style={{ color: "#0080a9", fontWeight: 700 }}>📅 {c.metricas.visitasAgendadas} visitas</span>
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
                  color: "#005f7e",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Calendar size={20} color="#0080a9" /> Agenda de Visitas Capturadas pelo WhatsApp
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
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#0080a9",
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} /> Atualizar Fila
            </button>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>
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
                    <div style={{ fontWeight: 700, color: "#005f7e" }}>{v.protocolo}</div>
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
                    <div style={{ fontSize: "11px", color: "#0080a9" }}>{v.clienteTelefone}</div>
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
                          v.status === "confirmada" ? "#e0f2fe" : v.status === "solicitada" ? "#fef3c7" : "#f1f5f9",
                        color:
                          v.status === "confirmada" ? "#0369a1" : v.status === "solicitada" ? "#92400e" : "#334155",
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
                            background: "#0080a9",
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
                            background: "#0284c7",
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

      {/* ABA 4: SIMULADOR CONVERSACIONAL CASITO */}
      {abaAtiva === "simulador" && (
        <div
          className="atendimento-simulador-grid"
          style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "24px" }}
        >
          {/* Caixa de Mensagens do WhatsApp em Azul e Branco */}
          <div
            style={{
              background: "#f0f4f8",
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
                background: "#005f7e",
                color: "#fff",
                padding: "12px 18px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <img
                src="/mascote_casito_azul_casa_nova.png"
                alt="Avatar Casito"
                style={{ width: "42px", height: "42px", borderRadius: "50%", background: "#fff", objectFit: "contain" }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: "15px" }}>Casito · Casa Nova Imóveis</div>
                <div style={{ fontSize: "11px", color: "#e0f2fe" }}>Online · Responde em segundos com carinho</div>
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
                      background: souEu ? "#e0f2fe" : "#fff",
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
                          background: "#f0f9ff",
                          border: "1px solid #bae6fd",
                          borderRadius: "8px",
                          padding: "4px 8px",
                          marginBottom: "6px",
                          fontSize: "12px",
                          color: "#0369a1",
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
                    color: "#0080a9",
                  }}
                >
                  Casito está digitando com carinho... 💙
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
                background: "#f8fafc",
                padding: "12px",
                display: "flex",
                gap: "8px",
                alignItems: "center",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <button
                type="button"
                onClick={() => iniciarGravacaoVoz("chat")}
                title="Falar por voz com o Casito"
                style={{
                  background: ouvindoAudio ? "#ef4444" : "#0284c7",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: "42px",
                  height: "42px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  boxShadow: ouvindoAudio ? "0 0 10px #ef4444" : "none",
                  flexShrink: 0,
                }}
              >
                <Mic size={18} />
              </button>
              <input
                type="text"
                value={textoEntrada}
                onChange={(e) => setTextoEntrada(e.target.value)}
                placeholder={
                  ouvindoAudio
                    ? "🎤 Ouvindo sua voz... pode falar!"
                    : "Digite sua mensagem como se fosse um cliente pelo WhatsApp..."
                }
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
                  background: "#0080a9",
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
              <h4 style={{ margin: "0 0 10px", fontSize: "14px", color: "#005f7e" }}>Simular Cenários Rápidos</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() =>
                    dispararMensagemSimulador("Quero agendar uma visita no apartamento do Jardim Europa AP2670")
                  }
                  style={{
                    padding: "8px 10px",
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#0369a1",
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
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#0369a1",
                  }}
                >
                  📣 <strong>Promoção:</strong> "Casas com entrada facilitada"
                </button>
                <button
                  type="button"
                  onClick={() => dispararMensagemSimulador("Quero simular meu financiamento bancário pela Caixa")}
                  style={{
                    padding: "8px 10px",
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#0369a1",
                  }}
                >
                  🔑 <strong>Financiamento:</strong> "Simular crédito Caixa/Corban"
                </button>
                <button
                  type="button"
                  onClick={() => dispararMensagemSimulador("Como funciona o aluguel sem fiador na Casa Nova?")}
                  style={{
                    padding: "8px 10px",
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: "8px",
                    fontSize: "12px",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#0369a1",
                  }}
                >
                  🏡 <strong>Locação:</strong> "Aluguel sem fiador"
                </button>
              </div>
            </div>

            <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "14px", padding: "16px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#005f7e", marginBottom: "4px" }}>
                🛡️ Conformidade &amp; Humanização
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#0369a1", lineHeight: 1.4 }}>
                A IA do Casito é orientada pelo manifesto de atendimento super-humano da Casa Nova: nunca soa como robô
                frio, usa o tom azul institucional, emojis afetivos, conhece as ruas de Tangará da Serra e foca em
                transformar visitantes em visitas presenciais.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL INICIAR NOVA CONVERSA WHATSAPP */}
      {modalNovoWhats && (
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
              maxWidth: "520px",
              width: "90%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: "18px",
                color: "#005f7e",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Phone size={20} color="#0080a9" /> Iniciar Atendimento WhatsApp Oficial
            </h3>
            <form onSubmit={iniciarNovaConversa} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Nome do Cliente / Lead:
                <input
                  type="text"
                  required
                  value={formNovoWhats.clienteNome}
                  onChange={(e) => setFormNovoWhats({ ...formNovoWhats, clienteNome: e.target.value })}
                  placeholder="Ex: Roberto Albuquerque"
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                />
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                WhatsApp com DDD:
                <input
                  type="text"
                  required
                  value={formNovoWhats.telefone}
                  onChange={(e) => setFormNovoWhats({ ...formNovoWhats, telefone: e.target.value })}
                  placeholder="Ex: +55 65 99811-7788"
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                />
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Imóvel de Interesse:
                <select
                  value={formNovoWhats.imovelCodigo}
                  onChange={(e) => setFormNovoWhats({ ...formNovoWhats, imovelCodigo: e.target.value })}
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                >
                  <option value="AP2670">AP2670 - Apartamento 3Q Jardim Europa</option>
                  <option value="CA2235">CA2235 - Casa Térrea Parque do Bosque</option>
                  <option value="SO3102">SO3102 - Sobrado Alto Padrão Tarumã</option>
                  <option value="TE1040">TE1040 - Terreno Comercial Centro</option>
                </select>
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Mensagem Inicial (Disparo Oficial):
                <textarea
                  rows={3}
                  value={formNovoWhats.mensagemInicial}
                  onChange={(e) => setFormNovoWhats({ ...formNovoWhats, mensagemInicial: e.target.value })}
                  placeholder="Olá! 🏡✨ Sou o Casito da Casa Nova Imóveis. Vi seu interesse no imóvel..."
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                    fontFamily: "inherit",
                  }}
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setModalNovoWhats(false)}
                  style={{
                    background: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#0080a9",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Disparar no WhatsApp
                </button>
              </div>
            </form>
          </div>
        </dialog>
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
                color: "#005f7e",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Megaphone size={20} color="#0080a9" /> Criar Campanha Promocional WhatsApp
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
                  min="1"
                  value={formCampanha.totalDestinatarios}
                  onChange={(e) =>
                    setFormCampanha({ ...formCampanha, totalDestinatarios: Number(e.target.value) || 0 })
                  }
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
                />
              </label>

              <label
                style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}
              >
                Mensagem do Casito com Emojis Oficiais:
                <textarea
                  rows={4}
                  required
                  value={formCampanha.mensagemTemplate}
                  onChange={(e) => setFormCampanha({ ...formCampanha, mensagemTemplate: e.target.value })}
                  placeholder="Olá! 🏡✨ O Casito separou uma novidade no Jardim Europa... 🔑😉 Responda para saber mais!"
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                    fontFamily: "inherit",
                  }}
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setModalNovaCampanha(false)}
                  style={{
                    background: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#0080a9",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Disparar Campanha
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
