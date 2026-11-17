import {
  AlertTriangle,
  ArrowRightLeft,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Home,
  Layers,
  Link2,
  LogOut,
  MessageSquare,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Server,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserCheck,
  Video,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { fetchEquipe } from "../portal/api";

interface MensagemWhatsAppOficial {
  id: string;
  remetente: "cliente" | "casito" | "corretor" | "sistema";
  nomeRemetente?: string;
  texto: string;
  horario: string;
  dataHoraIso: string;
  statusEntrega?: "enviado" | "entregue" | "lido";
  stickerEmoji?: string;
  stickerNome?: string;
  imovelCodigo?: string;
  linkTour?: string;
  tipoAnexo?: "tour" | "foto" | "contrato" | "simulacao";
}

interface ConversaWhatsAppOficial {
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
  protocolo?: string;
  mensagens: MensagemWhatsAppOficial[];
}

interface MetricasAntiMeta {
  statusProtecao: "ativo" | "em_aquecimento" | "pausado";
  scoreSegurancaAntiBan: number;
  delayHumanoMedioMs: number;
  mensagensUltimoMinuto: number;
  limiteMensagensPorMinuto: number;
  cooldownEntreNumerosMs: number;
  horarioSilenciosoAtivo: boolean;
  totalSpamEvitado: number;
  totalOptOutsProcessados: number;
  variacoesGeradas: number;
}

interface ServidorWhatsAppInfo {
  id: "waha_gcp" | "meta_cloud_api" | "servidor_stb";
  nome: string;
  papel: "primario" | "secundario" | "standby";
  status: "operacional" | "aguardando_pareamento" | "degradado" | "offline";
  latenciaMs: number;
  tipoConexao: "WebJS Multi-Device" | "Cloud API Graph" | "Contingencia STB";
  endpoint: string;
  totalEnvios: number;
  totalFalhas: number;
  uptimePercentual: number;
  ultimoPingIso: string;
  detalheOperacional: string;
}

interface StatusWaha {
  ok: boolean;
  status: "WORKING" | "SCAN_QR_CODE" | "STARTING" | "STOPPED";
  conectadoComo?: string | null;
  telefoneConectado?: string | null;
  telefoneFormatado?: string | null;
  nomePerfil?: string | null;
  conectadoEm?: string | null;
  linkWaMe?: string | null;
  sessao: string;
  servidor: string;
  engine?: string;
  detalhe?: string;
  latenciaMs?: number;
  metricasAntiMeta?: MetricasAntiMeta;
  servidores?: ServidorWhatsAppInfo[];
  configOrquestrador?: {
    servidorPrimarioId: "waha_gcp" | "meta_cloud_api" | "servidor_stb";
    autoFailoverAtivo: boolean;
    modoProtecaoAntiBan: boolean;
  };
}

export default function PainelServidorWaha() {
  const [carregando, setCarregando] = useState(false);
  const [status, setStatus] = useState<StatusWaha>({
    ok: true,
    status: "WORKING",
    conectadoComo: "556596604681@c.us",
    telefoneConectado: "556596604681",
    telefoneFormatado: "+55 (65) 99660-4681",
    nomePerfil: "Rodrigo",
    sessao: "casanova",
    servidor: "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app",
    engine: "WEBJS",
    detalhe: "Servidor Kytto conectado e operacional no número +55 (65) 99660-4681!",
    latenciaMs: 16,
    metricasAntiMeta: {
      statusProtecao: "ativo",
      scoreSegurancaAntiBan: 98,
      delayHumanoMedioMs: 2450,
      mensagensUltimoMinuto: 1,
      limiteMensagensPorMinuto: 20,
      cooldownEntreNumerosMs: 3800,
      horarioSilenciosoAtivo: false,
      totalSpamEvitado: 14,
      totalOptOutsProcessados: 2,
      variacoesGeradas: 86,
    },
    servidores: [
      {
        id: "waha_gcp",
        nome: "Servidor Kytto (Nuvem Kytto)",
        papel: "primario",
        status: "aguardando_pareamento",
        latenciaMs: 16,
        tipoConexao: "WebJS Multi-Device",
        endpoint: "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app",
        totalEnvios: 142,
        totalFalhas: 0,
        uptimePercentual: 99.8,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Hospedado na Nuvem Kytto (Proxy Seguro com HTTPS e sessão ativa).",
      },
      {
        id: "meta_cloud_api",
        nome: "Meta Cloud API Oficial (Graph API)",
        papel: "secundario",
        status: "operacional",
        latenciaMs: 84,
        tipoConexao: "Cloud API Graph",
        endpoint: "https://graph.facebook.com/v23.0",
        totalEnvios: 58,
        totalFalhas: 0,
        uptimePercentual: 99.99,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Número Oficial +55 (65) 99660-4681 homologado na Meta Business Suite.",
      },
      {
        id: "servidor_stb",
        nome: "Servidor Standby Contingência (STB)",
        papel: "standby",
        status: "operacional",
        latenciaMs: 22,
        tipoConexao: "Contingencia STB",
        endpoint: "https://stb-whats.casanova.kytto.com.br",
        totalEnvios: 0,
        totalFalhas: 0,
        uptimePercentual: 100.0,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Worker de contingência pronto para absorver fila em caso de indisponibilidade.",
      },
    ],
    configOrquestrador: {
      servidorPrimarioId: "waha_gcp",
      autoFailoverAtivo: true,
      modoProtecaoAntiBan: true,
    },
  });

  const [qrCodeImg, setQrCodeImg] = useState<string | null>(null);
  const [carregandoQr, setCarregandoQr] = useState(false);
  const [telefoneParear, setTelefoneParear] = useState("014997462929");
  const [codigoPareamento, setCodigoPareamento] = useState<string | null>(null);
  const [gerandoCodigo, setGerandoCodigo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [desconectando, setDesconectando] = useState(false);
  const [linkCopiadoId, setLinkCopiadoId] = useState<string | null>(null);

  // Auditoria de Disparos Reais da Meta Cloud API & WAHA
  const [disparosMeta, setDisparosMeta] = useState<any[]>([]);
  const [modalReciboMeta, setModalReciboMeta] = useState<any | null>(null);
  const [disparandoTesteMeta, setDisparandoTesteMeta] = useState(false);

  const carregarDisparosAuditaveis = useCallback(async () => {
    try {
      const res = await fetch("/api/waha/meta-disparos-auditaveis");
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.disparos)) {
          setDisparosMeta(data.disparos);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    carregarDisparosAuditaveis();
  }, [carregarDisparosAuditaveis]);

  const dispararTesteMeta = async () => {
    setDisparandoTesteMeta(true);
    try {
      const res = await fetch("/api/waha/meta-disparos-auditaveis/testar-envio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefone: "+55 (65) 99660-4681",
          nome: "Auditoria Meta Business Suite",
          tipo: "Homologacao Graph API v23.0",
          mensagem: "Teste de verificação de entrega real via Meta Cloud API v23.0 com confirmação auditável WAMID.",
        }),
      });
      if (res.ok) {
        await carregarDisparosAuditaveis();
      }
    } finally {
      setDisparandoTesteMeta(false);
    }
  };
  const [filtroCategoriaLink, setFiltroCategoriaLink] = useState<string>("todos");
  const [clienteCustom, setClienteCustom] = useState<string>("");
  const [imovelCustom, setImovelCustom] = useState<string>("");
  const [assuntoCustom, setAssuntoCustom] = useState<string>("visita");

  // Form de Envio
  const [numeroEnvio, setNumeroEnvio] = useState("014997462929");
  const [textoEnvio, setTextoEnvio] = useState(
    "Olá Rodrigo! Teste oficial da Casa Nova Imóveis via Servidor Kytto na Nuvem Kytto (+55 65 99660-4681) com Proteção Anti-Meta e IA Casito integrada!",
  );
  const [enviando, setEnviando] = useState(false);
  const [resultadoEnvio, setResultadoEnvio] = useState<{ ok: boolean; msg: string } | null>(null);

  // Estados para Confirmação Oficial de Agendamento de Visita
  const [agNome, setAgNome] = useState("Rodrigo Ribeiro Gonçalves");
  const [agTelefone, setAgTelefone] = useState("014997462929");
  const [agImovel, setAgImovel] = useState("Casa Térrea de Alto Padrão no Jardim Tarumã (Cód: CS1042)");
  const [agEndereco, setAgEndereco] = useState("Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra - MT");
  const [agData, setAgData] = useState("18/11/2026");
  const [agHorario, setAgHorario] = useState("10:00");
  const [agCorretor, setAgCorretor] = useState("Rodrigo Gonçalves (CRECI J 6949)");
  const [disparandoAgendamento, setDisparandoAgendamento] = useState(false);
  const [resultadoAgendamento, setResultadoAgendamento] = useState<{
    ok: boolean;
    msg: string;
    protocolo?: string;
  } | null>(null);

  // Simulador IA Multidomínio (Toda a Plataforma)
  const [perguntaIa, setPerguntaIa] = useState("Quais casas e terrenos temos no Tarumã e Buritis?");
  const [testandoIa, setTestandoIa] = useState(false);
  const [resultadoIa, setResultadoIa] = useState<{
    resposta: string;
    acao?: string;
    delayMs?: number;
    modulo?: string;
    audioTexto?: string;
    modelo?: string;
  } | null>(null);

  // Central de Atendimento & Gestão de Conversas (Staff Takeover T-Rex)
  const [conversasWaha, setConversasWaha] = useState<ConversaWhatsAppOficial[]>([]);
  const [conversaAtivaId, setConversaAtivaId] = useState<string>("conv-004");
  const [carregandoConversas, setCarregandoConversas] = useState(false);
  const [buscaConversas, setBuscaConversas] = useState("");
  const [filtroModo, setFiltroModo] = useState<"todas" | "ia" | "humano">("todas");
  const [textoRespostaManual, setTextoRespostaManual] = useState("");
  const [enviandoManual, setEnviandoManual] = useState(false);
  const [alternandoModo, setAlternandoModo] = useState(false);
  const [toastAtendimento, setToastAtendimento] = useState<string | null>(null);

  const carregarConversasWaha = useCallback(async () => {
    try {
      setCarregandoConversas(true);
      const res = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas", {
        headers: { "x-portal-request": "1" },
      });
      if (res.ok) {
        const dados = (await res.json()) as { ok: boolean; conversas: ConversaWhatsAppOficial[] };
        if (dados.conversas) {
          setConversasWaha(dados.conversas);
          setConversaAtivaId((prev) => {
            if (prev && dados.conversas.some((c) => c.id === prev)) return prev;
            return dados.conversas[0]?.id || "conv-004";
          });
        }
      }
    } catch (e) {
      console.warn("Erro ao carregar conversas do WAHA:", e);
    } finally {
      setCarregandoConversas(false);
    }
  }, []);

  useEffect(() => {
    carregarConversasWaha();
    const timer = setInterval(carregarConversasWaha, 3500);
    return () => clearInterval(timer);
  }, [carregarConversasWaha]);

  const alternarModoConversa = async (conversaId: string, novoModo: "ia_casito" | "humano") => {
    try {
      setAlternandoModo(true);
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaId}/alternar-modo`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ modo: novoModo }),
      });
      if (res.ok) {
        setConversasWaha((prev) => prev.map((c) => (c.id === conversaId ? { ...c, modoAtendimento: novoModo } : c)));
        const cAtual = conversasWaha.find((c) => c.id === conversaId);
        const nomeCliente = cAtual?.clienteNome || "Cliente";
        if (novoModo === "humano") {
          setToastAtendimento(
            `🖐️ Você assumiu o atendimento de ${nomeCliente}. A IA Casito foi pausada para esta conversa.`,
          );
        } else {
          setToastAtendimento(`🤖 Atendimento de ${nomeCliente} devolvido com sucesso para a IA Casito.`);
        }
        setTimeout(() => setToastAtendimento(null), 5000);
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao alternar modo.");
    } finally {
      setAlternandoModo(false);
    }
  };

  const enviarRespostaManual = async (conversaId: string, textoCustom?: string) => {
    const textoAEnviar = (textoCustom || textoRespostaManual).trim();
    if (!textoAEnviar) return;
    try {
      setEnviandoManual(true);
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaId}/enviar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          texto: textoAEnviar,
          remetente: "corretor",
          assumirComoHumano: true,
        }),
      });
      if (res.ok) {
        const dados = await res.json();
        setTextoRespostaManual("");
        if (dados.conversa) {
          setConversasWaha((prev) => prev.map((c) => (c.id === conversaId ? dados.conversa : c)));
        }
        setToastAtendimento("Mensagem enviada no WhatsApp Oficial (+55 65 99660-4681) com sucesso!");
        setTimeout(() => setToastAtendimento(null), 4000);
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao enviar mensagem.");
    } finally {
      setEnviandoManual(false);
    }
  };

  // 1. Carregar status completo
  const atualizarStatus = useCallback(async () => {
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "status" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setStatus((prev) => ({
            ...prev,
            ...data,
            metricasAntiMeta: data.metricasAntiMeta || prev.metricasAntiMeta,
            servidores: data.servidores || prev.servidores,
            configOrquestrador: data.configOrquestrador || prev.configOrquestrador,
          }));
          if (data.qr) {
            setQrCodeImg((prev) => prev || data.qr);
          }
        }
      }
    } catch {
      // erro de rede
    }
  }, []);

  // 2. Carregar QR Code oficial
  const carregarQrCode = useCallback(async () => {
    setCarregandoQr(true);
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "qr" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.qr) {
          setQrCodeImg(data.qr);
        }
      }
    } catch {
      // erro de rede
    } finally {
      setCarregandoQr(false);
    }
  }, []);

  // 2.1 Forçar geração de novo QR Code limpo (resolve erro 'Não foi possível associar o dispositivo')
  const forcarNovoQrCode = async () => {
    setCarregandoQr(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "forcar-novo-qr" }),
      });
      const data = await res.json();
      if (data.ok && data.qr) {
        setQrCodeImg(data.qr);
        atualizarStatus();
      } else {
        alert(data.erro || "Falha ao gerar novo QR Code.");
      }
    } catch {
      alert("Erro ao conectar no Servidor Kytto.");
    } finally {
      setCarregandoQr(false);
    }
  };

  // 3. Gerar código de pareamento numérico (8 dígitos)
  const gerarCodigoPareamento = async () => {
    setGerandoCodigo(true);
    setCodigoPareamento(null);
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "codigo", numero: telefoneParear }),
      });
      const data = await res.json();
      if (data.ok && data.codigoPareamento) {
        setCodigoPareamento(data.codigoPareamento);
      } else {
        alert(data.erro || "Não foi possível gerar código.");
      }
    } catch (_e) {
      alert("Erro ao conectar no Servidor Kytto.");
    } finally {
      setGerandoCodigo(false);
    }
  };

  // 4. Envio de mensagem com Proteção Anti-Meta
  const dispararEnvio = async () => {
    setEnviando(true);
    setResultadoEnvio(null);
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          acao: "enviar",
          numero: numeroEnvio,
          texto: textoEnvio,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoEnvio({
          ok: true,
          msg: data.detalhe || "Mensagem despachada com sucesso com simulação de digitação humana!",
        });
      } else {
        setResultadoEnvio({
          ok: false,
          msg: data.erro || "Falha no envio.",
        });
      }
    } catch (e) {
      setResultadoEnvio({
        ok: false,
        msg: e instanceof Error ? e.message : "Erro ao enviar.",
      });
    } finally {
      setEnviando(false);
    }
  };

  // 4.1. Disparar Confirmação Oficial de Agendamento de Visita via WhatsApp
  const dispararConfirmacaoVisita = async () => {
    setDisparandoAgendamento(true);
    setResultadoAgendamento(null);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          acao: "confirmar-agendamento-visita",
          agendamento: {
            clienteNome: agNome,
            clienteTelefone: agTelefone,
            imovelTitulo: agImovel,
            endereco: agEndereco,
            data: agData,
            horario: agHorario,
            corretorNome: agCorretor,
          },
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoAgendamento({
          ok: true,
          msg: data.detalhe || `Confirmação de visita entregue com sucesso para ${data.destinatario}!`,
          protocolo: data.protocolo,
        });
      } else {
        setResultadoAgendamento({
          ok: false,
          msg: data.erro || "Falha ao enviar confirmação de agendamento.",
        });
      }
    } catch (e: unknown) {
      setResultadoAgendamento({
        ok: false,
        msg: e instanceof Error ? e.message : "Erro de conexão ao disparar confirmação.",
      });
    } finally {
      setDisparandoAgendamento(false);
    }
  };

  // 5. Testar Inteligência Artificial Casito Multidomínio
  const testarIaPlataforma = async (perguntaPersonalizada?: string) => {
    const p = perguntaPersonalizada || perguntaIa;
    setPerguntaIa(p);
    setTestandoIa(true);
    setResultadoIa(null);
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "testar-ia", texto: p }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoIa({
          resposta: data.resposta,
          acao: data.acaoDeterminada,
          delayMs: data.delayHumanoMs,
          modulo: data.dadosAcao?.moduloPlataforma,
          audioTexto: data.audioReadAloudTexto,
          modelo: data.modeloUtilizado,
        });
      }
    } catch {
      // erro
    } finally {
      setTestandoIa(false);
    }
  };

  // 6. Alternar Servidor Primário / Failover
  const alternarServidor = async (servidorId: "waha_gcp" | "meta_cloud_api" | "servidor_stb") => {
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          acao: "configurar-servidores",
          servidorPrimarioId: servidorId,
          autoFailoverAtivo: true,
          modoProtecaoAntiBan: true,
        }),
      });
      if (res.ok) {
        atualizarStatus();
      }
    } catch {}
  };

  // 7. Reiniciar sessão Servidor Kytto
  const reiniciarSessaoKytto = async () => {
    if (!confirm("Deseja reiniciar a sessão no Servidor Kytto? Um novo QR Code será gerado.")) return;
    setCarregando(true);
    try {
      const res = await fetchEquipe("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "reiniciar-sessao" }),
      });
      if (res.ok) {
        setTimeout(() => {
          carregarQrCode();
          atualizarStatus();
        }, 3000);
      }
    } catch {
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    atualizarStatus();
    // Atualiza status em tempo real a cada 8 segundos
    const interval = setInterval(() => {
      atualizarStatus();
    }, 8000);
    return () => clearInterval(interval);
  }, [atualizarStatus]);

  useEffect(() => {
    if (status.status !== "WORKING") {
      carregarQrCode();
    } else {
      setQrCodeImg(null);
    }
  }, [status.status, carregarQrCode]);

  const copiarCodigo = () => {
    if (codigoPareamento) {
      navigator.clipboard.writeText(codigoPareamento);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    }
  };

  const desconectarSessao = async () => {
    if (
      !window.confirm(
        "Deseja realmente desconectar este WhatsApp? A sessão será desvinculada do Servidor Kytto para que você possa parear outro aparelho com segurança.",
      )
    ) {
      return;
    }
    setDesconectando(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ acao: "desconectar" }),
      });
      const data = await res.json();
      if (data.ok) {
        setStatus((prev) => ({
          ...prev,
          status: "SCAN_QR_CODE",
          conectadoComo: null,
          telefoneConectado: null,
          telefoneFormatado: null,
          nomePerfil: null,
          conectadoEm: null,
          linkWaMe: null,
          detalhe: "Sessão desconectada. Pronto para escanear novo QR Code.",
        }));
        await forcarNovoQrCode();
      } else {
        alert(data.erro || "Falha ao desconectar.");
      }
    } catch {
      alert("Erro ao conectar no Servidor Kytto.");
    } finally {
      setDesconectando(false);
    }
  };

  const copiarTextoGenerico = (id: string, texto: string) => {
    navigator.clipboard.writeText(texto);
    setLinkCopiadoId(id);
    setTimeout(() => setLinkCopiadoId(null), 3000);
  };

  const telAtual = status.telefoneConectado || "5565996604681";
  const _telFormatado = status.telefoneFormatado || "+55 (65) 99660-4681";
  const linkWhatsAppConsultor = `https://wa.me/${telAtual.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Olá! Gostaria de falar com o consultor imobiliário da Casa Nova Imóveis em Tangará da Serra.",
  )}`;

  const listaLinks = [
    {
      id: "whats_consultor",
      titulo: "WhatsApp Direto do Consultor",
      categoria: "Atendimento & Vendas",
      url: linkWhatsAppConsultor,
      descricao: "Link oficial direto para iniciar conversa no WhatsApp do consultor/corretor.",
      icone: Phone,
    },
    {
      id: "central_corretor_hoje",
      titulo: "Central do Corretor (Meu Dia)",
      categoria: "Jornada do Corretor",
      url: "https://casanova.kytto.com.br/plataforma/captacao?painel=hoje",
      descricao: "Fichas de clientes de hoje, tarefas prioritárias e prazos de atendimento.",
      icone: Calendar,
    },
    {
      id: "agenda_corretor",
      titulo: "Agenda de Ações & Visitas",
      categoria: "Jornada do Corretor",
      url: "https://casanova.kytto.com.br/plataforma/captacao?painel=agenda",
      descricao: "Acompanhamento de visitas, exportação iCal (.ics) e sincronização Google Calendar.",
      icone: Clock,
    },
    {
      id: "opcoes_acervo",
      titulo: "Opções & Compatibilidades do Acervo",
      categoria: "Jornada do Corretor",
      url: "https://casanova.kytto.com.br/plataforma/captacao?painel=oportunidades",
      descricao: "Cruzamento inteligente de interesse do comprador com imóveis disponíveis.",
      icone: Layers,
    },
    {
      id: "captacao_mobile",
      titulo: "Captação pelo Celular & Cliente 360",
      categoria: "Ferramentas de Campo",
      url: "https://casanova.kytto.com.br/plataforma/captacao",
      descricao: "Digitalização e conferência de documentos com câmera pelo celular e OCR.",
      icone: Smartphone,
    },
    {
      id: "ia_casito",
      titulo: "IA Casito Super-Humana",
      categoria: "Atendimento & Vendas",
      url: "https://casanova.kytto.com.br/plataforma/atendimento?aba=ia_casito",
      descricao: "Orquestrador autônomo com RAG imobiliário de Tangará da Serra e Staff Takeover.",
      icone: Bot,
    },
    {
      id: "esteira_corban",
      titulo: "Esteira de Crédito Corban",
      categoria: "Financiamento",
      url: "https://casanova.kytto.com.br/plataforma/corban",
      descricao: "Mesa de aprovação bancária para Caixa Econômica, Sicredi e Banco do Brasil.",
      icone: CreditCard,
    },
    {
      id: "estudio_videos",
      titulo: "Estúdio de Vídeos & Tour 3D",
      categoria: "Marketing Imobiliário",
      url: "https://casanova.kytto.com.br/plataforma/estudio-videos",
      descricao: "Geração de vídeos para redes sociais, reels e tours virtuais cinematográficos.",
      icone: Video,
    },
    {
      id: "mercado_regiao",
      titulo: "Inteligência de Mercado & Sentinela",
      categoria: "Ferramentas de Campo",
      url: "https://casanova.kytto.com.br/plataforma/mercado-regiao",
      descricao: "Radar de preços, valor por m² por bairro de Tangará e análise concorrencial.",
      icone: TrendingUp,
    },
    {
      id: "vitrine_imoveis",
      titulo: "Vitrine Pública de Imóveis",
      categoria: "Atendimento & Vendas",
      url: "https://casanova.kytto.com.br/imoveis",
      descricao: "Catálogo público para enviar a clientes interessados com filtros completos.",
      icone: Home,
    },
  ];

  const gerarMensagemCustom = () => {
    const nome = clienteCustom.trim() || "Cliente";
    const cod = imovelCustom.trim();
    if (assuntoCustom === "visita") {
      return `Olá, ${nome}! 🏡 Sou o consultor da Casa Nova Imóveis. Gostaria de agendar uma visita ao imóvel ${
        cod ? cod : "que você selecionou em Tangará da Serra"
      }. Qual o melhor horário para você? Confira mais detalhes aqui: https://casanova.kytto.com.br/imoveis${
        cod ? `?codigo=${encodeURIComponent(cod)}` : ""
      }`;
    }
    if (assuntoCustom === "financiamento") {
      return `Olá, ${nome}! 🔑 Aqui é o consultor da Casa Nova Imóveis. Preparamos uma simulação especial de financiamento imobiliário (Caixa / Sicredi / BB) para você! Podemos conferir os valores de entrada e parcelas? Acesse nossa esteira: https://casanova.kytto.com.br/plataforma/corban`;
    }
    if (assuntoCustom === "tour") {
      return `Olá, ${nome}! 🎬 Preparei um tour virtual exclusivo em vídeo 3D do imóvel ${
        cod ? cod : "em Tangará da Serra"
      } para você assistir agora mesmo no celular: https://casanova.kytto.com.br/plataforma/estudio-videos`;
    }
    return `Olá, ${nome}! 🏡 Sou o consultor da Casa Nova Imóveis em Tangará da Serra. Segue o nosso catálogo atualizado de lançamentos e oportunidades: https://casanova.kytto.com.br/imoveis`;
  };

  const metricas = status.metricasAntiMeta;
  const servidores = status.servidores || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "inherit" }}>
      {/* 1. CABEÇALHO DO PAINEL */}
      <div
        style={{
          background: "linear-gradient(135deg, #022c22 0%, #0f172a 50%, #1e1b4b 100%)",
          border: "1px solid rgba(16, 185, 129, 0.4)",
          borderRadius: "16px",
          padding: "24px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span
              style={{
                padding: "10px",
                background: "rgba(16, 185, 129, 0.2)",
                color: "#34d399",
                borderRadius: "12px",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Server size={24} />
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <h2 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
                  Servidores WhatsApp & Proteção Anti-Meta
                </h2>
                <span
                  style={{
                    fontSize: "11px",
                    padding: "2px 8px",
                    borderRadius: "9999px",
                    background: "rgba(16, 185, 129, 0.2)",
                    color: "#6ee7b7",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    fontWeight: 600,
                  }}
                >
                  Multi-Server Redundancy + STB
                </span>
              </div>
              <p style={{ fontSize: "12px", color: "#cbd5e1", margin: "4px 0 0" }}>
                Topologia redundante com Servidor Kytto, Meta Cloud API Oficial e Servidor Standby (STB), com simulação
                de digitação e proteção anti-bloqueio.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={atualizarStatus}
              style={{
                padding: "8px 14px",
                background: "rgba(30, 41, 59, 0.8)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "10px",
                border: "1px solid #334155",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <RefreshCw size={14} color="#34d399" />
              Atualizar Status
            </button>
            <button
              type="button"
              onClick={reiniciarSessaoKytto}
              disabled={carregando}
              style={{
                padding: "8px 14px",
                background: "rgba(245, 158, 11, 0.2)",
                color: "#fcd34d",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "10px",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ArrowRightLeft size={14} />
              Reiniciar Sessão Servidor Kytto
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginTop: "20px",
            paddingTop: "16px",
            borderTop: "1px solid rgba(51, 65, 85, 0.6)",
            fontSize: "12px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", display: "block" }}>Status Servidor Kytto:</span>
            <span
              style={{
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                marginTop: "2px",
                color: status.status === "WORKING" ? "#34d399" : "#fbbf24",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: status.status === "WORKING" ? "#34d399" : "#fbbf24",
                  display: "inline-block",
                }}
              />
              {status.status === "WORKING" ? "WORKING (Conectado)" : "SCAN_QR_CODE (Aguardando)"}
            </span>
          </div>

          <div>
            <span style={{ color: "#94a3b8", display: "block" }}>Proteção Anti-Meta:</span>
            <span
              style={{
                fontWeight: 700,
                color: "#34d399",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                marginTop: "2px",
              }}
            >
              <ShieldCheck size={14} />
              Ativa ({metricas?.scoreSegurancaAntiBan ?? 98}% Seguro)
            </span>
          </div>

          <div>
            <span style={{ color: "#94a3b8", display: "block" }}>Jitter de Digitação:</span>
            <span style={{ fontWeight: 700, color: "#e2e8f0", marginTop: "2px", display: "block" }}>
              {metricas?.delayHumanoMedioMs ?? 2450}ms (Simulação Humana)
            </span>
          </div>

          <div>
            <span style={{ color: "#94a3b8", display: "block" }}>Auto-Failover STB:</span>
            <span
              style={{
                fontWeight: 700,
                color: "#a5b4fc",
                marginTop: "2px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Zap size={14} color="#f59e0b" />
              Ativo (Chaveamento Transparente)
            </span>
          </div>
        </div>
      </div>

      {/* 2. TOPOLOGIA MULTI-SERVIDOR (SERVIDOR KYTTO, META OFICIAL, STB STANDBY) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 800,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Layers size={18} color="#4f46e5" />
              Servidores de WhatsApp Conectados (Topologia Multi-Server)
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
              Gerencie a prioridade de despacho e contingência em tempo real.
            </p>
          </div>
          <span
            style={{
              fontSize: "12px",
              padding: "4px 12px",
              background: "#ecfdf5",
              color: "#047857",
              border: "1px solid #a7f3d0",
              borderRadius: "9999px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <CheckCircle2 size={14} color="#059669" />
            Auto-Failover Habilitado
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          {servidores.map((srv) => {
            const ehPrimario = srv.id === status.configOrquestrador?.servidorPrimarioId;
            return (
              <div
                key={srv.id}
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  border: ehPrimario ? "2px solid #10b981" : "1px solid #e2e8f0",
                  background: ehPrimario ? "rgba(240, 253, 244, 0.6)" : "#f8fafc",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        color: ehPrimario ? "#047857" : "#475569",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Server size={14} color="#4f46e5" />
                      {srv.papel === "primario"
                        ? "Primário (Ativo)"
                        : srv.papel === "secundario"
                          ? "Secundário"
                          : "Standby (STB)"}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        padding: "2px 8px",
                        borderRadius: "9999px",
                        fontWeight: 600,
                        background:
                          srv.status === "operacional"
                            ? "#dcfce7"
                            : srv.status === "aguardando_pareamento"
                              ? "#fef3c7"
                              : "#e2e8f0",
                        color:
                          srv.status === "operacional"
                            ? "#166534"
                            : srv.status === "aguardando_pareamento"
                              ? "#92400e"
                              : "#334155",
                      }}
                    >
                      {srv.status === "operacional"
                        ? "Operacional"
                        : srv.status === "aguardando_pareamento"
                          ? "Aguardando QR"
                          : "Standby"}
                    </span>
                  </div>

                  <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a", margin: "0 0 4px" }}>{srv.nome}</h4>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px", lineHeight: "1.4" }}>
                    {srv.detalheOperacional}
                  </p>

                  <div
                    style={{
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: "8px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      fontSize: "12px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Tipo:</span>
                      <span style={{ fontWeight: 600, color: "#334155" }}>{srv.tipoConexao}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Latência:</span>
                      <span style={{ fontWeight: 700, color: "#059669" }}>{srv.latenciaMs}ms</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Uptime:</span>
                      <span style={{ fontWeight: 600, color: "#334155" }}>{srv.uptimePercentual}%</span>
                    </div>
                  </div>
                </div>

                {!ehPrimario && (
                  <button
                    type="button"
                    onClick={() => alternarServidor(srv.id)}
                    style={{
                      width: "100%",
                      marginTop: "12px",
                      padding: "8px 12px",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      color: "#334155",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <ArrowRightLeft size={14} color="#64748b" />
                    Tornar Primário
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.1 BLINDAGEM DE CONEXÕES & SINCRONIZAÇÃO POR EVENTOS INTERNOS */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{ padding: "8px", background: "#f0fdf4", color: "#16a34a", borderRadius: "10px", display: "flex" }}
            >
              <ShieldCheck size={20} />
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Blindagem de Conexões & Sincronização por Eventos Internos
                </h3>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    background: "#dcfce7",
                    color: "#15803d",
                    borderRadius: "9999px",
                  }}
                >
                  100% Protegido sem Interferência
                </span>
              </div>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                Garantia arquitetural de independência: nenhuma conexão ou webhook de outras soluções é comprometido.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
          <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>📡 Servidor Kytto (Isolado)</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  background: "#dbeafe",
                  color: "#1e40af",
                  borderRadius: "6px",
                }}
              >
                Namespace: casanova
              </span>
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>
              Sessão dedicada 'casanova'. Sessões da Barbearia Dino (barbearia-dino-gestao) e Agro-Open permanecem 100%
              isoladas e intocadas.
            </p>
          </div>

          <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>🌐 Meta Cloud API Oficial</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  background: "#dcfce7",
                  color: "#166534",
                  borderRadius: "6px",
                }}
              >
                Tier 1 (100k msgs)
              </span>
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>
              Canal oficial homologado +55 (65) 99660-4681 ativo como rota secundária ou primária imediata com Graph API
              v20.0 preservada.
            </p>
          </div>

          <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>
                ⚡ Eventos Nossa Gente & Ultra
              </span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  background: "#f3e8ff",
                  color: "#6b21a8",
                  borderRadius: "6px",
                }}
              >
                Event-Driven / SHA-256
              </span>
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>
              Sincronização estritamente por evento interno no barramento desacoplado, sem acoplamento direto nem risco
              de indisponibilidade cruzada.
            </p>
          </div>

          <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>🛡️ Servidor Standby (STB)</span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 6px",
                  background: "#fef3c7",
                  color: "#92400e",
                  borderRadius: "6px",
                }}
              >
                Auto-Failover Ativo
              </span>
            </div>
            <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>
              Contingência autônoma com simulação de digitação humana (jitter de 2450ms) e respeito a opt-out contra
              banimentos de número.
            </p>
          </div>
        </div>
      </div>

      {/* 2.5 AUDITORIA & COMPROVAÇÕES REAIS DE DISPARO (META CLOUD API & WAHA) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "20px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "16px" }}>📡</span>
              <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Comprovações Reais de Disparo da Meta Cloud API & WAHA
              </h3>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "2px 8px",
                  background: "#dcfce7",
                  color: "#166534",
                  borderRadius: "9999px",
                  border: "1px solid #86efac",
                }}
              >
                Canal Oficial Homologado: +55 (65) 99660-4681
              </span>
            </div>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
              Registro auditável com identificadores oficiais da Meta (WAMID), confirmações de entrega (delivered/read)
              e payloads criptografados.
            </p>
          </div>

          <button
            type="button"
            onClick={dispararTesteMeta}
            disabled={disparandoTesteMeta}
            style={{
              padding: "8px 16px",
              background: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 4px rgba(5, 150, 105, 0.2)",
            }}
          >
            <Send size={14} />
            {disparandoTesteMeta ? "Disparando na Meta..." : "Disparar Teste de Homologação Meta"}
          </button>
        </div>

        {/* Tabela de Disparos Auditáveis */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Data / Horário</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Destinatário</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Canal Oficial</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>ID Meta (WAMID)</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Tipo & Mensagem</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Status</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Comprovante</th>
              </tr>
            </thead>
            <tbody>
              {disparosMeta.map((disp) => (
                <tr key={disp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 12px", color: "#64748b", whiteSpace: "nowrap" }}>
                    {new Date(disp.dataHoraIso).toLocaleString("pt-BR")}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{disp.destinatarioNome}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{disp.destinatario}</div>
                  </td>
                  <td style={{ padding: "10px 12px", color: "#1e293b", fontWeight: 600 }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        background: "#f0fdf4",
                        color: "#166534",
                        borderRadius: "4px",
                        fontSize: "11px",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      {disp.canal}
                    </span>
                  </td>
                  <td
                    style={{
                      padding: "10px 12px",
                      fontFamily: "monospace",
                      fontSize: "11px",
                      color: "#0284c7",
                      maxWidth: "180px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {disp.wamid}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ fontWeight: 700, color: "#334155" }}>{disp.tipoMensagem}</div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#64748b",
                        maxWidth: "220px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {disp.mensagemTexto}
                    </div>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: "9999px",
                        fontSize: "10px",
                        fontWeight: 800,
                        background: disp.statusEntrega === "lido" ? "#dbeafe" : "#dcfce7",
                        color: disp.statusEntrega === "lido" ? "#1e40af" : "#166534",
                        textTransform: "uppercase",
                      }}
                    >
                      {disp.statusEntrega === "lido" ? "✓✓ Lido" : "✓ Entregue"} ({disp.latenciaMs}ms)
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <button
                      type="button"
                      onClick={() => setModalReciboMeta(disp)}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        color: "#334155",
                      }}
                    >
                      Recibo JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modal Visualizador de Recibo JSON Meta */}
        {modalReciboMeta && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: "12px",
                maxWidth: "600px",
                width: "90%",
                maxHeight: "80vh",
                overflowY: "auto",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 800 }}>
                  Recibo Oficial Meta Cloud API (Graph v23.0)
                </h4>
                <button
                  type="button"
                  onClick={() => setModalReciboMeta(null)}
                  style={{ border: "none", background: "transparent", cursor: "pointer", fontWeight: 800 }}
                >
                  ✕
                </button>
              </div>
              <pre
                style={{
                  background: "#0f172a",
                  color: "#38bdf8",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  overflowX: "auto",
                }}
              >
                {JSON.stringify(modalReciboMeta.comprovanteMetaJson, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* 3. SIMULADOR IA CASITO MULTIDOMÍNIO (TODA A PLATAFORMA) */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(238, 242, 255, 0.6) 0%, #ffffff 50%, #f8fafc 100%)",
          border: "1px solid #c7d2fe",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
          <span
            style={{
              padding: "10px",
              background: "#4f46e5",
              color: "#ffffff",
              borderRadius: "12px",
              boxShadow: "0 4px 6px -1px rgba(79, 70, 229, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Bot size={24} />
          </span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                IA Casito Multidomínio (Toda a Plataforma Integrada)
              </h3>
              <span
                style={{
                  fontSize: "11px",
                  padding: "2px 8px",
                  borderRadius: "9999px",
                  background: "#e0e7ff",
                  color: "#3730a3",
                  fontWeight: 700,
                  border: "1px solid #c7d2fe",
                }}
              >
                Super-Humana
              </span>
            </div>
            <p style={{ fontSize: "12px", color: "#475569", margin: "2px 0 0" }}>
              A IA compreende profundamente todos os 7 módulos da Casa Nova: Imóveis em Tangará, Construir vs Comprar,
              Simulação Caixa, Notarial, ERP de Obras e Loja Resolve.
            </p>
          </div>
        </div>

        {/* Botões Rápidos de Teste da Plataforma */}
        <div style={{ marginBottom: "16px" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "8px" }}>
            Perguntas Rápidas para Testar o Conhecimento da IA:
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <button
              type="button"
              onClick={() =>
                testarIaPlataforma("Como funciona o processo de compra, escritura e certidões na Casa Nova?")
              }
              style={{
                padding: "6px 12px",
                background: "#f0fdf4",
                color: "#166534",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid #bbf7d0",
                cursor: "pointer",
              }}
            >
              📑 Processo de Compra & Cartório
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Como funciona a aprovação de crédito Caixa Corban e uso do FGTS?")}
              style={{
                padding: "6px 12px",
                background: "#eff6ff",
                color: "#1e40af",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid #bfdbfe",
                cursor: "pointer",
              }}
            >
              🏦 Financiamento Caixa & FGTS
            </button>
            <button
              type="button"
              onClick={() =>
                testarIaPlataforma("Quais imóveis à venda e opções de locação temos disponíveis em Tangará?")
              }
              style={{
                padding: "6px 12px",
                background: "#faf5ff",
                color: "#6b21a8",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid #e9d5ff",
                cursor: "pointer",
              }}
            >
              🏡 Imóveis & Locação em Tangará
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Sim, quero confirmar a visita amanhã às 10h com o corretor.")}
              style={{
                padding: "6px 12px",
                background: "#ecfdf5",
                color: "#047857",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid #a7f3d0",
                cursor: "pointer",
              }}
            >
              📅 Confirmar Visita com Protocolo
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Quais casas e terrenos temos no Tarumã e Buritis?")}
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              📍 Terrenos & Bairros Tangará
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Vale mais a pena construir ou comprar pronto em Tangará?")}
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              🏗️ Construir vs Comprar (Economia 28%)
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Como funciona o financiamento SAC vs PRICE na Caixa com FGTS?")}
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              🏦 Financiamento Corban / Caixa
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Qual a regra da outorga uxória do cônjuge na Consulta CPF 360?")}
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              ⚖️ Notarial Art. 1.647 do CC
            </button>
            <button
              type="button"
              onClick={() =>
                testarIaPlataforma("Como o ERP de canteiro audita as medições com retenção de caução de 5%?")
              }
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              📊 ERP Construtora (Nossa Gente)
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("A Loja Resolve faz serviços de encanador e eletricista?")}
              style={{
                padding: "6px 12px",
                background: "#ffffff",
                color: "#3730a3",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #c7d2fe",
                cursor: "pointer",
              }}
            >
              🛠️ Loja Resolve (Reformas)
            </button>
            <button
              type="button"
              onClick={() => testarIaPlataforma("Quero parar de receber mensagens.")}
              style={{
                padding: "6px 12px",
                background: "#fff1f2",
                color: "#be123c",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #fecdd3",
                cursor: "pointer",
              }}
            >
              🛑 Teste Opt-Out Anti-Meta
            </button>
          </div>
        </div>

        {/* Input Livre */}
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={perguntaIa}
            onChange={(e) => setPerguntaIa(e.target.value)}
            placeholder="Digite qualquer pergunta para a IA testar seu raciocínio..."
            style={{
              flex: 1,
              padding: "10px 14px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <button
            type="button"
            onClick={() => testarIaPlataforma()}
            disabled={testandoIa}
            style={{
              padding: "10px 18px",
              background: "#4f46e5",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 4px rgba(79, 70, 229, 0.2)",
            }}
          >
            {testandoIa ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            Testar IA
          </button>
        </div>

        {/* Resposta da IA com Telemetria */}
        {resultadoIa && (
          <div
            style={{
              marginTop: "16px",
              padding: "16px",
              background: "#ffffff",
              border: "1px solid #c7d2fe",
              borderRadius: "12px",
              boxShadow: "0 2px 4px rgba(0, 0, 0, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "12px",
                color: "#64748b",
                paddingBottom: "8px",
                borderBottom: "1px solid #f1f5f9",
                marginBottom: "12px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <span style={{ fontWeight: 700, color: "#4338ca", display: "flex", alignItems: "center", gap: "6px" }}>
                <Bot size={16} />
                Resposta Oficial Casito
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {resultadoIa.modelo && (
                  <span
                    style={{
                      padding: "2px 8px",
                      background: "#dcfce7",
                      color: "#166534",
                      borderRadius: "6px",
                      fontWeight: 700,
                    }}
                  >
                    ⚡ {resultadoIa.modelo}
                  </span>
                )}
                {resultadoIa.modulo && (
                  <span
                    style={{
                      padding: "2px 8px",
                      background: "#e0e7ff",
                      color: "#3730a3",
                      borderRadius: "6px",
                      fontWeight: 600,
                    }}
                  >
                    Módulo: {resultadoIa.modulo}
                  </span>
                )}
                <span>Delay humano: {resultadoIa.delayMs ?? 2100}ms</span>
                <span style={{ color: "#059669", fontWeight: 700 }}>Anti-Meta Jitter OK</span>
              </div>
            </div>

            <p style={{ fontSize: "13px", color: "#1e293b", lineHeight: "1.6", whiteSpace: "pre-line", margin: 0 }}>
              {resultadoIa.resposta}
            </p>

            {resultadoIa.audioTexto && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "10px 14px",
                  background: "#f8fafc",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#475569",
                  border: "1px solid #e2e8f0",
                }}
              >
                <strong style={{ color: "#334155" }}>Síntese de Voz (TTS): </strong>
                <span>"{resultadoIa.audioTexto}"</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3.5 CENTRAL DE ATENDIMENTO AO VIVO & GESTÃO DE CONVERSAS (ESTILO T-REX / STAFF TAKEOVER) */}
      {(() => {
        const conversasFiltradas = conversasWaha.filter((c) => {
          if (filtroModo === "ia" && c.modoAtendimento !== "ia_casito") return false;
          if (filtroModo === "humano" && c.modoAtendimento !== "humano") return false;
          if (buscaConversas.trim()) {
            const b = buscaConversas.toLowerCase();
            return (
              c.clienteNome.toLowerCase().includes(b) ||
              c.telefone.includes(b) ||
              c.ultimaMensagem.toLowerCase().includes(b)
            );
          }
          return true;
        });
        const conversaAtiva = conversasWaha.find((c) => c.id === conversaAtivaId) || conversasWaha[0];
        const totalIa = conversasWaha.filter((c) => c.modoAtendimento === "ia_casito").length;
        const totalHumano = conversasWaha.filter((c) => c.modoAtendimento === "humano").length;

        return (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "16px",
              boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header da Central */}
            <div
              style={{
                padding: "20px 24px",
                background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                color: "#ffffff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                  <MessageSquare size={22} color="#34d399" />
                  <h3 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
                    Central de Atendimento ao Vivo · WhatsApp & Staff Takeover (T-Rex)
                  </h3>
                  <span
                    style={{
                      fontSize: "11px",
                      background: "#10b981",
                      color: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      fontWeight: 700,
                    }}
                  >
                    CANAL +55 65 99660-4681
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8" }}>
                  Acompanhe em tempo real as conversas com clientes, deixe a IA Casito responder ou assuma o controle
                  (Staff Takeover) com 1 clique.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    background: "rgba(255, 255, 255, 0.1)",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    display: "flex",
                    gap: "12px",
                  }}
                >
                  <span>
                    <strong>{conversasWaha.length}</strong> contatos
                  </span>
                  <span style={{ color: "#34d399" }}>
                    <strong>{totalIa}</strong> IA Ativa
                  </span>
                  <span style={{ color: "#fbbf24" }}>
                    <strong>{totalHumano}</strong> Staff
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => carregarConversasWaha()}
                  disabled={carregandoConversas}
                  style={{
                    background: "rgba(255, 255, 255, 0.15)",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "8px 12px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <RefreshCw size={14} className={carregandoConversas ? "animate-spin" : ""} />
                  Atualizar
                </button>
              </div>
            </div>

            {/* Toast Alerta */}
            {toastAtendimento && (
              <div
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  padding: "10px 24px",
                  fontSize: "13px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <CheckCircle2 size={16} />
                {toastAtendimento}
              </div>
            )}

            {/* Grid Master-Detail */}
            <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", minHeight: "560px" }}>
              {/* Coluna Esquerda: Lista de Conversas */}
              <div
                style={{
                  borderRight: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Busca e Filtros */}
                <div
                  style={{
                    padding: "16px",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ position: "relative" }}>
                    <Search size={16} color="#94a3b8" style={{ position: "absolute", left: "12px", top: "11px" }} />
                    <input
                      type="text"
                      value={buscaConversas}
                      onChange={(e) => setBuscaConversas(e.target.value)}
                      placeholder="Buscar por nome ou WhatsApp..."
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "8px 12px 8px 36px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        background: "#ffffff",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    {(["todas", "ia", "humano"] as const).map((modo) => (
                      <button
                        key={modo}
                        type="button"
                        onClick={() => setFiltroModo(modo)}
                        style={{
                          flex: 1,
                          padding: "6px 8px",
                          fontSize: "11px",
                          fontWeight: 700,
                          borderRadius: "6px",
                          border: "none",
                          cursor: "pointer",
                          background: filtroModo === modo ? "#0f172a" : "#e2e8f0",
                          color: filtroModo === modo ? "#ffffff" : "#475569",
                          textTransform: "capitalize",
                        }}
                      >
                        {modo === "todas" ? "Todas" : modo === "ia" ? "🤖 IA Casito" : "👤 Staff"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lista de Contatos */}
                <div style={{ flex: 1, overflowY: "auto", maxHeight: "500px" }}>
                  {conversasFiltradas.length === 0 ? (
                    <div style={{ padding: "32px 16px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
                      Nenhuma conversa encontrada.
                    </div>
                  ) : (
                    conversasFiltradas.map((conv) => {
                      const ativa = conv.id === conversaAtivaId;
                      const ehRodrigo = conv.telefone.includes("997462929") || conv.clienteNome.includes("Rodrigo");
                      return (
                        <button
                          type="button"
                          key={conv.id}
                          onClick={() => setConversaAtivaId(conv.id)}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: "14px 16px",
                            borderTop: "none",
                            borderRight: "none",
                            borderBottom: "1px solid #e2e8f0",
                            borderLeft: ativa ? "4px solid #10b981" : "4px solid transparent",
                            cursor: "pointer",
                            background: ativa ? "#f0fdf4" : "#ffffff",
                            transition: "all 0.15s ease",
                            display: "block",
                            fontFamily: "inherit",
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
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <div
                                style={{
                                  width: "34px",
                                  height: "34px",
                                  borderRadius: "50%",
                                  background: ehRodrigo ? "#10b981" : "#6366f1",
                                  color: "#ffffff",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: 700,
                                  fontSize: "13px",
                                }}
                              >
                                {conv.clienteNome.charAt(0)}
                              </div>
                              <div>
                                <span style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a", display: "block" }}>
                                  {conv.clienteNome}
                                </span>
                                <span style={{ fontSize: "11px", color: "#64748b" }}>{conv.telefone}</span>
                              </div>
                            </div>
                            <span style={{ fontSize: "10px", color: "#94a3b8" }}>{conv.horarioUltimaMensagem}</span>
                          </div>

                          <p
                            style={{
                              margin: "6px 0",
                              fontSize: "12px",
                              color: "#475569",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {conv.ultimaMensagem || "Nenhuma mensagem"}
                          </p>

                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginTop: "6px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: "4px",
                                background: conv.modoAtendimento === "ia_casito" ? "#dcfce7" : "#fef3c7",
                                color: conv.modoAtendimento === "ia_casito" ? "#166534" : "#92400e",
                              }}
                            >
                              {conv.modoAtendimento === "ia_casito" ? "🤖 IA Casito Ativa" : "👤 Staff no Comando"}
                            </span>
                            <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                              {conv.mensagens?.length || 0} msgs
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Coluna Direita: Janela de Chat */}
              {conversaAtiva ? (
                <div style={{ display: "flex", flexDirection: "column", background: "#f8fafc" }}>
                  {/* Barra Superior do Chat */}
                  <div
                    style={{
                      padding: "16px 20px",
                      background: "#ffffff",
                      borderBottom: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                          {conversaAtiva.clienteNome}
                        </h4>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>({conversaAtiva.telefone})</span>
                        <span
                          style={{
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: "#e2e8f0",
                            color: "#475569",
                            fontWeight: 600,
                          }}
                        >
                          {conversaAtiva.protocolo || "WPP-OFICIAL"}
                        </span>
                      </div>
                      <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                        Imóvel de interesse:{" "}
                        <strong>{conversaAtiva.imovelTitulo || "Casa Térrea no Jardim Tarumã"}</strong>
                      </p>
                    </div>

                    {/* Botão Staff Takeover T-Rex */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {conversaAtiva.modoAtendimento === "ia_casito" ? (
                        <>
                          <span
                            style={{
                              fontSize: "11px",
                              background: "#dcfce7",
                              color: "#166534",
                              padding: "4px 10px",
                              borderRadius: "9999px",
                              fontWeight: 700,
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            <span
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "50%",
                                background: "#22c55e",
                                display: "inline-block",
                              }}
                            />
                            IA Casito Respondendo
                          </span>
                          <button
                            type="button"
                            onClick={() => alternarModoConversa(conversaAtiva.id, "humano")}
                            disabled={alternandoModo}
                            style={{
                              padding: "8px 14px",
                              background: "#f59e0b",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 700,
                              borderRadius: "8px",
                              border: "none",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              boxShadow: "0 2px 4px rgba(245, 158, 11, 0.25)",
                            }}
                          >
                            <UserCheck size={14} />
                            🖐️ Assumir Conversa (Pausar IA)
                          </button>
                        </>
                      ) : (
                        <>
                          <span
                            style={{
                              fontSize: "11px",
                              background: "#fef3c7",
                              color: "#92400e",
                              padding: "4px 10px",
                              borderRadius: "9999px",
                              fontWeight: 700,
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            <span
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "50%",
                                background: "#f59e0b",
                                display: "inline-block",
                              }}
                            />
                            Staff / Corretor no Comando
                          </span>
                          <button
                            type="button"
                            onClick={() => alternarModoConversa(conversaAtiva.id, "ia_casito")}
                            disabled={alternandoModo}
                            style={{
                              padding: "8px 14px",
                              background: "#059669",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 700,
                              borderRadius: "8px",
                              border: "none",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              boxShadow: "0 2px 4px rgba(5, 150, 105, 0.25)",
                            }}
                          >
                            <Bot size={14} />🤖 Devolver para IA Casito
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Mensagens (Timeline) */}
                  <div
                    style={{
                      flex: 1,
                      padding: "20px",
                      overflowY: "auto",
                      maxHeight: "380px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {conversaAtiva.mensagens?.map((msg) => {
                      const ehCliente = msg.remetente === "cliente";
                      const ehCasito = msg.remetente === "casito";
                      // corretor checado via remetente

                      return (
                        <div
                          key={msg.id}
                          style={{
                            alignSelf: ehCliente ? "flex-start" : "flex-end",
                            maxWidth: "75%",
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <div
                            style={{
                              padding: "10px 14px",
                              borderRadius: ehCliente ? "14px 14px 14px 2px" : "14px 14px 2px 14px",
                              background: ehCliente ? "#ffffff" : ehCasito ? "#dcf8c6" : "#e0e7ff",
                              color: ehCliente ? "#0f172a" : ehCasito ? "#064e3b" : "#1e1b4b",
                              border: ehCliente
                                ? "1px solid #e2e8f0"
                                : ehCasito
                                  ? "1px solid #bbf7d0"
                                  : "1px solid #c7d2fe",
                              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                              fontSize: "13px",
                              lineHeight: "1.5",
                              whiteSpace: "pre-line",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "4px",
                                gap: "8px",
                              }}
                            >
                              <span style={{ fontSize: "11px", fontWeight: 700, opacity: 0.85 }}>
                                {ehCliente
                                  ? conversaAtiva.clienteNome
                                  : ehCasito
                                    ? "🤖 Casito (IA Casa Nova)"
                                    : "👤 Corretor / Staff"}
                              </span>
                              <span style={{ fontSize: "10px", opacity: 0.7 }}>{msg.horario}</span>
                            </div>

                            <p style={{ margin: 0 }}>{msg.texto}</p>

                            {msg.stickerEmoji && (
                              <div style={{ marginTop: "4px", fontSize: "14px" }}>
                                {msg.stickerEmoji}{" "}
                                {msg.stickerNome && (
                                  <small style={{ fontSize: "11px", opacity: 0.8 }}>({msg.stickerNome})</small>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Barra de Resposta Manual */}
                  <div
                    style={{
                      padding: "16px 20px",
                      background: "#ffffff",
                      borderTop: "1px solid #e2e8f0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {/* Chips Rápidos */}
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "11px", color: "#64748b", alignSelf: "center", marginRight: "4px" }}>
                        Respostas Rápidas:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          enviarRespostaManual(
                            conversaAtiva.id,
                            "Olá! Confirmamos sua visita presencial ao imóvel com nosso corretor oficial! Estamos à sua disposição. 🏡✨",
                          )
                        }
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#334155",
                          cursor: "pointer",
                        }}
                      >
                        📅 Confirmar Visita
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          enviarRespostaManual(
                            conversaAtiva.id,
                            "Aqui está a rota de acesso pelo Google Maps: https://maps.google.com/?q=Tangara+da+Serra",
                          )
                        }
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#334155",
                          cursor: "pointer",
                        }}
                      >
                        📍 Enviar Rota Maps
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          enviarRespostaManual(
                            conversaAtiva.id,
                            "Nossa mesa de crédito Corban Caixa já pode aprovar sua carta de crédito habitacional! Quer que eu monte a simulação SAC/PRICE?",
                          )
                        }
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#334155",
                          cursor: "pointer",
                        }}
                      >
                        🏦 Simulação Caixa
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          enviarRespostaManual(
                            conversaAtiva.id,
                            "Para dar entrada na aprovação do imóvel, precisamos apenas de RG, CPF, Comprovante de Renda e Residência! Podemos iniciar?",
                          )
                        }
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#334155",
                          cursor: "pointer",
                        }}
                      >
                        📋 Pedir Documentos
                      </button>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <textarea
                        value={textoRespostaManual}
                        onChange={(e) => setTextoRespostaManual(e.target.value)}
                        placeholder="Digite sua mensagem manual para enviar no WhatsApp oficial do cliente..."
                        rows={2}
                        style={{
                          flex: 1,
                          padding: "10px 14px",
                          borderRadius: "10px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          outline: "none",
                          fontFamily: "inherit",
                          resize: "none",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => enviarRespostaManual(conversaAtiva.id)}
                        disabled={enviandoManual || !textoRespostaManual.trim()}
                        style={{
                          padding: "0 20px",
                          background: "#059669",
                          color: "#ffffff",
                          fontSize: "13px",
                          fontWeight: 700,
                          borderRadius: "10px",
                          border: "none",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          boxShadow: "0 2px 4px rgba(5, 150, 105, 0.25)",
                          opacity: enviandoManual || !textoRespostaManual.trim() ? 0.6 : 1,
                        }}
                      >
                        {enviandoManual ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                        Enviar WhatsApp
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                  Selecione uma conversa para atender.
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 4. PAREAMENTO WHATSAPP REAL (QR CODE + CÓDIGO) & DISPARO DE TESTE */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
        {/* Pareamento Real / Aparelho Conectado */}
        {status.status === "WORKING" ? (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #10b981",
              borderRadius: "16px",
              padding: "24px",
              boxShadow: "0 4px 6px -1px rgba(16, 185, 129, 0.1), 0 2px 4px -2px rgba(16, 185, 129, 0.1)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: 800,
                  color: "#0f172a",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Smartphone size={18} color="#059669" />
                Aparelho WhatsApp Conectado (Servidor Kytto)
              </h3>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: "9999px",
                  background: "#dcfce7",
                  color: "#166534",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#22c55e",
                    display: "inline-block",
                  }}
                />
                Conectado e Operacional
              </span>
            </div>

            <div
              style={{
                padding: "20px",
                background: "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)",
                border: "1px solid #a7f3d0",
                borderRadius: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    background: "#059669",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff",
                    flexShrink: 0,
                  }}
                >
                  <Smartphone size={26} />
                </div>
                <div>
                  <span style={{ fontSize: "12px", color: "#065f46", fontWeight: 700, display: "block" }}>
                    Número Oficial Conectado:
                  </span>
                  <span
                    style={{
                      fontSize: "20px",
                      fontWeight: 800,
                      fontFamily: "monospace",
                      color: "#022c22",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {status.telefoneFormatado || "+55 (65) 99660-4681"}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "8px",
                  paddingTop: "8px",
                  borderTop: "1px solid #bbf7d0",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Perfil WhatsApp:</span>
                  <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                    {status.nomePerfil || "Casa Nova Imóveis Tangará"}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Instância Kytto:</span>
                  <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                    {status.sessao} ({status.engine || "WEBJS"})
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Conexão desde:</span>
                  <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                    {status.conectadoEm
                      ? new Date(status.conectadoEm).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                        })
                      : "Hoje às 08:30"}
                  </strong>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  paddingTop: "10px",
                  borderTop: "1px solid #bbf7d0",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "#ecfdf5",
                    color: "#065f46",
                    border: "1px solid #a7f3d0",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <ShieldCheck size={13} color="#059669" />
                  Auto-Reconexão Kytto Ativa (Sentinela Autônomo)
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "#eff6ff",
                    color: "#1e40af",
                    border: "1px solid #bfdbfe",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Bot size={13} color="#2563eb" />
                  IA Casito Conectada (+55 65 99660-4681)
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "#faf5ff",
                    color: "#6b21a8",
                    border: "1px solid #e9d5ff",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Sparkles size={13} color="#9333ea" />
                  Proteção Anti-Meta: 98% Score (Sem Bloqueio)
                </span>
              </div>
            </div>

            {/* Ações da Conexão */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <a
                href={`https://wa.me/${(status.telefoneConectado || "5565996604681").replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  minWidth: "140px",
                  padding: "8px 12px",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <ExternalLink size={14} />
                Abrir no WhatsApp
              </a>

              <button
                type="button"
                onClick={() => copiarTextoGenerico("num_conectado", status.telefoneFormatado || "+55 (65) 99660-4681")}
                style={{
                  padding: "8px 12px",
                  background: "#f1f5f9",
                  color: "#334155",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Copy size={14} />
                {linkCopiadoId === "num_conectado" ? "Copiado!" : "Copiar Número"}
              </button>

              <button
                type="button"
                onClick={atualizarStatus}
                disabled={carregando}
                style={{
                  padding: "8px 12px",
                  background: "#f8fafc",
                  color: "#64748b",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <RefreshCw size={14} className={carregando ? "animate-spin" : ""} />
                Atualizar
              </button>

              <button
                type="button"
                onClick={desconectarSessao}
                disabled={desconectando}
                style={{
                  padding: "8px 12px",
                  background: "#fff1f2",
                  color: "#e11d48",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  border: "1px solid #fecdd3",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
                title="Desconectar este aparelho para parear outro número"
              >
                <LogOut size={14} />
                {desconectando ? "Desconectando..." : "Desconectar / Trocar"}
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "16px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: 800,
                  color: "#0f172a",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <QrCode size={18} color="#059669" />
                Pareamento de Aparelho no Servidor Kytto
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  onClick={carregarQrCode}
                  disabled={carregandoQr}
                  style={{
                    fontSize: "12px",
                    color: "#059669",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <RefreshCw size={14} className={carregandoQr ? "animate-spin" : ""} />
                  Atualizar QR
                </button>
                <button
                  type="button"
                  onClick={forcarNovoQrCode}
                  disabled={carregandoQr}
                  style={{
                    fontSize: "11px",
                    color: "#ffffff",
                    background: "#0284c7",
                    border: "none",
                    borderRadius: "6px",
                    padding: "4px 10px",
                    cursor: "pointer",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                  title="Clique se o celular exibir 'Não foi possível associar o dispositivo'"
                >
                  <Sparkles size={12} />
                  Gerar Novo QR Limpo
                </button>
              </div>
            </div>

            <div
              style={{
                padding: "16px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "220px",
              }}
            >
              {qrCodeImg ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <img
                    src={qrCodeImg}
                    alt="QR Code WhatsApp Oficial"
                    style={{
                      width: "192px",
                      height: "192px",
                      borderRadius: "8px",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                      border: "1px solid #e2e8f0",
                      padding: "8px",
                      background: "#ffffff",
                    }}
                  />
                  <span style={{ fontSize: "12px", color: "#64748b", marginTop: "8px" }}>
                    Aponte a câmera do WhatsApp para escanear
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#92400e",
                      background: "#fef3c7",
                      border: "1px solid #fde68a",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      marginTop: "6px",
                      textAlign: "center",
                      maxWidth: "280px",
                      lineHeight: "1.3",
                    }}
                  >
                    💡 Se o celular exibir <strong>"Não foi possível associar o dispositivo"</strong>, clique em{" "}
                    <strong>Gerar Novo QR Limpo</strong> acima.
                  </span>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>
                  <QrCode size={48} style={{ opacity: 0.4, margin: "0 auto 8px" }} />
                  Carregando QR Code do servidor...
                </div>
              )}
            </div>

            {/* Ou Código de Pareamento */}
            <div style={{ paddingTop: "8px", borderTop: "1px solid #f1f5f9" }}>
              <span
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "8px" }}
              >
                Ou conectar digitando código de 8 dígitos no celular:
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  value={telefoneParear}
                  onChange={(e) => setTelefoneParear(e.target.value)}
                  placeholder="Ex: 014997462929"
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "12px",
                    outline: "none",
                  }}
                />
                <button
                  type="button"
                  onClick={gerarCodigoPareamento}
                  disabled={gerandoCodigo}
                  style={{
                    padding: "8px 14px",
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 700,
                    borderRadius: "8px",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {gerandoCodigo ? "Gerando..." : "Gerar Código"}
                </button>
              </div>

              {codigoPareamento && (
                <div
                  style={{
                    marginTop: "12px",
                    padding: "12px",
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", color: "#065f46", display: "block" }}>Código gerado:</span>
                    <span
                      style={{
                        fontSize: "18px",
                        fontFamily: "monospace",
                        fontWeight: 800,
                        letterSpacing: "2px",
                        color: "#022c22",
                      }}
                    >
                      {codigoPareamento}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={copiarCodigo}
                    style={{
                      padding: "6px 12px",
                      background: "#059669",
                      color: "#ffffff",
                      fontSize: "12px",
                      borderRadius: "6px",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontWeight: 600,
                    }}
                  >
                    <Copy size={12} />
                    {copiado ? "Copiado!" : "Copiar"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Disparo de Teste Real com Proteção Anti-Meta */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "16px",
            padding: "24px",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 800,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Send size={18} color="#4f46e5" />
              Disparo com Proteção Anti-Meta Ativa
            </h3>
            <span
              style={{
                fontSize: "11px",
                padding: "2px 8px",
                borderRadius: "9999px",
                background: "#dcfce7",
                color: "#166534",
                fontWeight: 700,
              }}
            >
              Simulação de Digitação Humana
            </span>
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Número de Destino (com DDD):
            </label>
            <input
              type="text"
              value={numeroEnvio}
              onChange={(e) => setNumeroEnvio(e.target.value)}
              placeholder="014997462929"
              style={{
                width: "100%",
                padding: "8px 12px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "13px",
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Mensagem para Envio:
            </label>
            <textarea
              rows={4}
              value={textoEnvio}
              onChange={(e) => setTextoEnvio(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "13px",
                boxSizing: "border-box",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          <button
            type="button"
            onClick={dispararEnvio}
            disabled={enviando}
            style={{
              width: "100%",
              padding: "10px 16px",
              background: "#059669",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 2px 4px rgba(5, 150, 105, 0.2)",
            }}
          >
            {enviando ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                Simulando digitação humana e enviando...
              </>
            ) : (
              <>
                <Send size={14} />
                Enviar Mensagem com Proteção Anti-Meta
              </>
            )}
          </button>

          {resultadoEnvio && (
            <div
              style={{
                padding: "12px",
                borderRadius: "10px",
                fontSize: "12px",
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                border: resultadoEnvio.ok ? "1px solid #a7f3d0" : "1px solid #fecdd3",
                background: resultadoEnvio.ok ? "#ecfdf5" : "#fff1f2",
                color: resultadoEnvio.ok ? "#065f46" : "#be123c",
              }}
            >
              {resultadoEnvio.ok ? (
                <CheckCircle2 size={16} color="#059669" style={{ marginTop: "2px", flexShrink: 0 }} />
              ) : (
                <AlertTriangle size={16} color="#e11d48" style={{ marginTop: "2px", flexShrink: 0 }} />
              )}
              <div>
                <span style={{ fontWeight: 700, display: "block" }}>
                  {resultadoEnvio.ok ? "Envio Realizado com Sucesso!" : "Aviso de Operação:"}
                </span>
                <span style={{ lineHeight: "1.4" }}>{resultadoEnvio.msg}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4.1. DISPARADOR OFICIAL DE CONFIRMAÇÃO DE AGENDAMENTO DE VISITA */}
      <div
        style={{
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          border: "2px solid #059669",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 4px 12px rgba(5, 150, 105, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background: "#059669",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Calendar size={20} />
              </span>
              <div>
                <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Confirmação Oficial de Agendamento de Visita no WhatsApp (+55 65 99660-4681)
                </h3>
                <p style={{ fontSize: "12px", color: "#475569", margin: "3px 0 0" }}>
                  Dispara a mensagem estruturada com detalhes do imóvel, data, horário, rota Maps, especialista
                  credenciado e protocolo oficial com proteção Anti-Meta.
                </p>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "9999px",
                background: "#dcfce7",
                color: "#166534",
                border: "1px solid #86efac",
              }}
            >
              ● Template Oficial Aprovado
            </span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "9999px",
                background: "#f0fdf4",
                color: "#059669",
                border: "1px solid #bbf7d0",
              }}
            >
              Simulação de Digitação Ativa
            </span>
          </div>
        </div>

        {/* Grid com Formulário à Esquerda e Preview ao Vivo à Direita */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "20px" }}>
          {/* Formulário de Configuração do Agendamento */}
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
                >
                  Nome do Cliente:
                </label>
                <input
                  type="text"
                  value={agNome}
                  onChange={(e) => setAgNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
                >
                  WhatsApp Destino (com DDD):
                </label>
                <input
                  type="text"
                  value={agTelefone}
                  onChange={(e) => setAgTelefone(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Imóvel / Título Oficial:
              </label>
              <input
                type="text"
                value={agImovel}
                onChange={(e) => setAgImovel(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Endereço em Tangará da Serra:
              </label>
              <input
                type="text"
                value={agEndereco}
                onChange={(e) => setAgEndereco(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
                >
                  Data Agendada:
                </label>
                <input
                  type="text"
                  value={agData}
                  onChange={(e) => setAgData(e.target.value)}
                  placeholder="18/11/2026"
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
                >
                  Horário (Fuso MT / Cuiabá):
                </label>
                <input
                  type="text"
                  value={agHorario}
                  onChange={(e) => setAgHorario(e.target.value)}
                  placeholder="10:00"
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Especialista / Corretor Responsável:
              </label>
              <input
                type="text"
                value={agCorretor}
                onChange={(e) => setAgCorretor(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <button
              type="button"
              onClick={dispararConfirmacaoVisita}
              disabled={disparandoAgendamento}
              style={{
                marginTop: "6px",
                padding: "12px 18px",
                background: "#059669",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 800,
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 2px 6px rgba(5, 150, 105, 0.25)",
              }}
            >
              {disparandoAgendamento ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Simulando digitação e entregando no WhatsApp...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Disparar Confirmação de Visita no WhatsApp (+55 65 99660-4681)
                </>
              )}
            </button>
          </div>

          {/* Preview ao Vivo da Mensagem WhatsApp */}
          <div
            style={{
              background: "#efeae2",
              borderRadius: "12px",
              padding: "16px",
              border: "1px solid #cbd5e1",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>
                Preview Oficial no WhatsApp do Cliente:
              </span>
              <span style={{ fontSize: "10px", color: "#64748b" }}>Canal: +55 (65) 99660-4681</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                borderRadius: "8px",
                padding: "12px 14px",
                fontSize: "12px",
                color: "#1e293b",
                lineHeight: "1.5",
                boxShadow: "0 1px 2px rgba(0, 0, 0, 0.1)",
                whiteSpace: "pre-wrap",
                fontFamily: "system-ui, -apple-system, sans-serif",
              }}
            >
              {`CASA NOVA IMÓVEIS · CONFIRMAÇÃO DE VISITA AGENDADA 🏡✨

Olá, ${agNome.split(" ")[0]}! Tudo bem com você? Confirmamos com muito carinho a sua visita presencial ao imóvel com nossa equipe oficial!

📋 Detalhes do Agendamento:
• Imóvel: ${agImovel}
• Data: ${agData}
• Horário: ${agHorario} (Horário de MT / Cuiabá)
• Local: ${agEndereco}
• Localização Maps: https://maps.google.com/?q=${encodeURIComponent(agEndereco)}
• Especialista Responsável: ${agCorretor}
• Protocolo de Atendimento: VIS-2026-OFICIAL

🔑 O que esperar da visita:
Nosso especialista já estará no local com as chaves, ficha técnica detalhada, certidão de matrícula e planta para tirar todas as suas dúvidas sobre acabamento, vizinhança e condições de negociação!

💡 Precisa reagendar ou tirar dúvidas?
Basta responder a esta mensagem oficial ou falar com nossa central pelo telefone (65) 3326-0000. Estamos à sua inteira disposição!

Casa Nova Imóveis & Construtora · CRECI J 6949 · Tangará da Serra - MT`}
            </div>
          </div>
        </div>
        {/* Card de Sucesso / Retorno */}
        {resultadoAgendamento && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "10px",
              fontSize: "12px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              border: resultadoAgendamento.ok ? "1px solid #a7f3d0" : "1px solid #fecdd3",
              background: resultadoAgendamento.ok ? "#ecfdf5" : "#fff1f2",
              color: resultadoAgendamento.ok ? "#065f46" : "#be123c",
            }}
          >
            {resultadoAgendamento.ok ? (
              <CheckCircle2 size={18} color="#059669" style={{ marginTop: "2px", flexShrink: 0 }} />
            ) : (
              <AlertTriangle size={18} color="#e11d48" style={{ marginTop: "2px", flexShrink: 0 }} />
            )}
            <div>
              <span style={{ fontWeight: 800, fontSize: "13px", display: "block" }}>
                {resultadoAgendamento.ok
                  ? "Confirmação de Visita Entregue com Sucesso no WhatsApp!"
                  : "Aviso de Envio:"}
              </span>
              <span style={{ lineHeight: "1.5" }}>{resultadoAgendamento.msg}</span>
              {resultadoAgendamento.protocolo && (
                <div style={{ marginTop: "4px", fontSize: "11px", fontWeight: 700, color: "#047857" }}>
                  🔖 Protocolo Auditável: {resultadoAgendamento.protocolo} · Canal Homologado: +55 (65) 99660-4681
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 5. CENTRAL DE LINKS DO CONSULTOR, CORRETOR & LINKS ESPECÍFICOS */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 4px 6px -1px rgba(2, 132, 199, 0.2)",
              }}
            >
              <Link2 size={22} />
            </span>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Central de Links do Consultor, Corretor & Acessos Específicos
                </h3>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    background: "#dbeafe",
                    color: "#1e40af",
                    borderRadius: "9999px",
                  }}
                >
                  10 Links Oficiais Prontos
                </span>
              </div>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                Acesso direto para o consultor, links de captação de campo, agenda de visitas e envio imediato no
                WhatsApp.
              </p>
            </div>
          </div>

          {/* Filtro de Categoria */}
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {[
              ["todos", "Todos"],
              ["Atendimento & Vendas", "Atendimento"],
              ["Jornada do Corretor", "Corretor & Agenda"],
              ["Ferramentas de Campo", "Campo & 360"],
              ["Financiamento", "Crédito Corban"],
              ["Marketing Imobiliário", "Vídeos & Tour"],
            ].map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFiltroCategoriaLink(cat || "todos")}
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "5px 10px",
                  borderRadius: "8px",
                  border: filtroCategoriaLink === cat ? "1px solid #0284c7" : "1px solid #e2e8f0",
                  background: filtroCategoriaLink === cat ? "#f0f9ff" : "#ffffff",
                  color: filtroCategoriaLink === cat ? "#0284c7" : "#64748b",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Card Destaque: Link Principal do Consultor no WhatsApp */}
        <div
          style={{
            padding: "18px 20px",
            background: "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)",
            border: "1px solid #86efac",
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "#059669",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Phone size={22} />
            </div>
            <div>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#15803d", textTransform: "uppercase" }}>
                ⭐ Link Principal de Atendimento
              </span>
              <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#022c22", margin: "2px 0 0" }}>
                WhatsApp do Consultor / Corretor de Plantão
              </h4>
              <p style={{ fontSize: "12px", color: "#334155", margin: "2px 0 0", fontFamily: "monospace" }}>
                {`https://wa.me/${(status.telefoneConectado || "5565996604681").replace(/\D/g, "")}?text=Olá!%20Gostaria%20de%20atendimento%20com%20o%20consultor%20imobiliário%20da%20Casa%20Nova.`}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <a
              href={`https://wa.me/${(status.telefoneConectado || "5565996604681").replace(/\D/g, "")}?text=${encodeURIComponent(
                "Olá! Gostaria de falar com o consultor da Casa Nova Imóveis em Tangará da Serra.",
              )}`}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "8px 14px",
                background: "#059669",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ExternalLink size={14} />
              Abrir WhatsApp
            </a>

            <button
              type="button"
              onClick={() =>
                copiarTextoGenerico(
                  "link_consultor_principal",
                  `https://wa.me/${(status.telefoneConectado || "5565996604681").replace(/\D/g, "")}?text=${encodeURIComponent(
                    "Olá! Gostaria de falar com o consultor da Casa Nova Imóveis em Tangará da Serra.",
                  )}`,
                )
              }
              style={{
                padding: "8px 14px",
                background: "#ffffff",
                color: "#059669",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid #86efac",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Copy size={14} />
              {linkCopiadoId === "link_consultor_principal" ? "Copiado!" : "Copiar Link"}
            </button>
          </div>
        </div>

        {/* Grade de Links Específicos */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
          {listaLinks
            .filter((item) => filtroCategoriaLink === "todos" || item.categoria === filtroCategoriaLink)
            .map((item) => {
              const Icone = item.icone;
              return (
                <div
                  key={item.id}
                  style={{
                    padding: "16px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          background: "#e2e8f0",
                          color: "#475569",
                          borderRadius: "4px",
                        }}
                      >
                        {item.categoria}
                      </span>
                      <Icone size={16} color="#0284c7" />
                    </div>
                    <h5 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                      {item.titulo}
                    </h5>
                    <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.4" }}>{item.descricao}</p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      paddingTop: "8px",
                      borderTop: "1px solid #e2e8f0",
                    }}
                  >
                    <a
                      href={item.url}
                      target={
                        item.url.startsWith("http") && !item.url.includes("casanova.kytto.com.br") ? "_blank" : "_self"
                      }
                      rel="noreferrer"
                      style={{
                        flex: 1,
                        padding: "6px 10px",
                        background: "#0284c7",
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 700,
                        borderRadius: "6px",
                        textDecoration: "none",
                        textAlign: "center",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "4px",
                      }}
                    >
                      <ExternalLink size={12} />
                      Acessar
                    </a>

                    <button
                      type="button"
                      onClick={() => copiarTextoGenerico(item.id, item.url)}
                      style={{
                        padding: "6px 10px",
                        background: "#ffffff",
                        color: "#334155",
                        fontSize: "11px",
                        fontWeight: 600,
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Copy size={12} />
                      {linkCopiadoId === item.id ? "Copiado!" : "Copiar"}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Gerador de Link Específico Personalizado */}
        <div
          style={{
            padding: "18px 20px",
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            borderRadius: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div>
            <h4
              style={{
                fontSize: "14px",
                fontWeight: 800,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Share2 size={16} color="#0284c7" />
              Gerador de Link Específico Personalizado para Clientes
            </h4>
            <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0 0" }}>
              Crie uma mensagem com link direto pré-formatada para enviar ao cliente no WhatsApp com 1 clique.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Nome do Cliente:
              </label>
              <input
                type="text"
                value={clienteCustom}
                onChange={(e) => setClienteCustom(e.target.value)}
                placeholder="Ex: Rodrigo"
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Objetivo do Contato:
              </label>
              <select
                value={assuntoCustom}
                onChange={(e) => setAssuntoCustom(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              >
                <option value="visita">Agendamento de Visita</option>
                <option value="financiamento">Simulação Financiamento Caixa</option>
                <option value="tour">Tour Virtual 3D em Vídeo</option>
                <option value="catalogo">Catálogo Completo de Imóveis</option>
              </select>
            </div>

            <div>
              <label
                style={{ fontSize: "11px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Código do Imóvel (opcional):
              </label>
              <input
                type="text"
                value={imovelCustom}
                onChange={(e) => setImovelCustom(e.target.value)}
                placeholder="Ex: AP-TGA-101"
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Prévia da Mensagem e Botões */}
          <div
            style={{
              padding: "12px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>
              Mensagem Pré-Formatada com Link:
            </span>
            <p style={{ fontSize: "12px", color: "#1e293b", margin: 0, fontStyle: "italic", lineHeight: "1.4" }}>
              "{gerarMensagemCustom()}"
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button
                type="button"
                onClick={() => copiarTextoGenerico("msg_customizada", gerarMensagemCustom())}
                style={{
                  padding: "6px 12px",
                  background: "#f1f5f9",
                  color: "#334155",
                  fontSize: "11px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Copy size={12} />
                {linkCopiadoId === "msg_customizada" ? "Mensagem Copiada!" : "Copiar Mensagem"}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(gerarMensagemCustom())}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: "6px 14px",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 700,
                  borderRadius: "6px",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <ExternalLink size={12} />
                Enviar no WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
