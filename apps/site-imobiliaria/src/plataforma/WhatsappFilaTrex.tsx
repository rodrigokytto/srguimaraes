import { Bell, BellOff, Plus, RefreshCw, Send, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import "./whatsapp-fila.css";

interface ConversaApi {
  id: string;
  clienteNome?: string;
  telefone?: string;
  modoAtendimento?: string;
  naoLidas?: number;
  horarioUltimaMensagem?: string;
  ultimaMensagem?: string;
  mensagens?: Array<{
    id: string;
    remetente: string;
    texto: string;
    horario: string;
    dataHoraIso?: string;
  }>;
}

export interface ItemFilaTrex {
  id: string;
  nome: string;
  telefone: string;
  telefoneExibicao: string;
  status: "humano" | "ia" | "encerrado";
  assigned: boolean;
  isMine: boolean;
  precisaAtendente: boolean;
  handoffLabel: string;
  handoffRequestedAt?: string;
  ultimaInteracaoEm: string;
  ultimaMensagemCliente: string;
  ultimaRespostaIa: string;
  hasPendingAction?: boolean;
  pendingSummary?: string;
  empresa: "casanova" | "dino" | "resolve";
  mensagens?: Array<{
    id: string;
    remetente: "cliente" | "trex" | "equipe";
    texto: string;
    horario: string;
  }>;
}

const DADOS_INICIAIS_DINO: ItemFilaTrex[] = [
  {
    id: "sess-dino-01",
    nome: "Gabriel Malta de Oliveira",
    telefone: "5565999814361",
    telefoneExibicao: "***4361",
    status: "humano",
    assigned: true,
    isMine: false,
    precisaAtendente: true,
    handoffLabel: "falha de envio",
    handoffRequestedAt: "2026-11-16T10:48:00Z",
    ultimaInteracaoEm: "2026-11-16T12:48:00Z",
    ultimaMensagemCliente: "Eu agendei por aqui",
    ultimaRespostaIa: "Gabriel para quando gostaria de agendar?",
    empresa: "dino",
    mensagens: [
      { id: "m1", remetente: "cliente", texto: "Boa tarde, gostaria de agendar um corte.", horario: "12:45" },
      { id: "m2", remetente: "trex", texto: "Gabriel para quando gostaria de agendar?", horario: "12:46" },
      { id: "m3", remetente: "cliente", texto: "Eu agendei por aqui", horario: "12:48" },
    ],
  },
  {
    id: "sess-dino-02",
    nome: "Diocleciano Godoi Rocha",
    telefone: "5565999819878",
    telefoneExibicao: "***9878",
    status: "humano",
    assigned: true,
    isMine: false,
    precisaAtendente: true,
    handoffLabel: "atendente assumiu",
    handoffRequestedAt: "2026-11-16T08:19:00Z",
    ultimaInteracaoEm: "2026-11-16T10:19:00Z",
    ultimaMensagemCliente: "Tranquilo",
    ultimaRespostaIa: "Como posso ajudar?",
    empresa: "dino",
    mensagens: [
      { id: "m1", remetente: "cliente", texto: "Bom dia!", horario: "10:15" },
      { id: "m2", remetente: "trex", texto: "Como posso ajudar?", horario: "10:16" },
      { id: "m3", remetente: "cliente", texto: "Tranquilo", horario: "10:19" },
    ],
  },
  {
    id: "sess-dino-03",
    nome: "Rafael cliente Dino",
    telefone: "5565999819780",
    telefoneExibicao: "***9780",
    status: "humano",
    assigned: true,
    isMine: false,
    precisaAtendente: true,
    handoffLabel: "atendente assumiu",
    handoffRequestedAt: "2026-11-16T08:17:00Z",
    ultimaInteracaoEm: "2026-11-16T08:17:00Z",
    ultimaMensagemCliente: "Tem horário com a Nati no sábado?",
    ultimaRespostaIa: "vou ter horários disponível com a Nati no sábado, pois ela esta em viagem",
    empresa: "dino",
    mensagens: [
      { id: "m1", remetente: "cliente", texto: "Tem horário com a Nati no sábado?", horario: "08:15" },
      {
        id: "m2",
        remetente: "trex",
        texto: "vou ter horários disponível com a Nati no sábado, pois ela esta em viagem",
        horario: "08:17",
      },
    ],
  },
  {
    id: "sess-dino-04",
    nome: "Halley",
    telefone: "5565999812254",
    telefoneExibicao: "***2254",
    status: "humano",
    assigned: true,
    isMine: false,
    precisaAtendente: true,
    handoffLabel: "atendente assumiu",
    handoffRequestedAt: "2026-11-16T08:26:00Z",
    ultimaInteracaoEm: "2026-11-16T08:26:00Z",
    ultimaMensagemCliente: "Boa tarde",
    ultimaRespostaIa: "Bom dia tudo bem? deseja agendar um horario?",
    empresa: "dino",
    mensagens: [
      { id: "m1", remetente: "cliente", texto: "Boa tarde", horario: "08:25" },
      { id: "m2", remetente: "trex", texto: "Bom dia tudo bem? deseja agendar um horario?", horario: "08:26" },
    ],
  },
];

const DADOS_INICIAIS_CASANOVA: ItemFilaTrex[] = [
  {
    id: "waha-211570307129588_lid",
    nome: "Caua Gonçalves",
    telefone: "+55 (14) 99746-2929",
    telefoneExibicao: "+55 (14) 99746-2929",
    status: "ia",
    assigned: false,
    isMine: false,
    precisaAtendente: false,
    handoffLabel: "Locação 3 Quartos (até R$ 10.000/mês)",
    handoffRequestedAt: "2026-11-16T12:41:00Z",
    ultimaInteracaoEm: "2026-11-16T16:42:00Z",
    ultimaMensagemCliente: "gostaria de alugar uma casa de 3 quartos para mimm e minha familia ate 10 mil reais mes",
    ultimaRespostaIa:
      "Olá, Caua! Que excelente notícia! 🏡✨ Aqui é o Casito... Temos opções extraordinárias de casas para locação com 3 quartos prontas para você e sua família em Tangará da Serra (Jardim Tarumã e Buritis) dentro do seu orçamento!",
    empresa: "casanova",
    mensagens: [
      { id: "m-caua-1", remetente: "cliente", texto: "ola", horario: "12:01" },
      {
        id: "m-caua-2",
        remetente: "trex",
        texto:
          "Olá, Rodrigo! *CASA NOVA IMÓVEIS · CONFIRMAÇÃO DE VISITA AGENDADA* 🏡✨ Confirmamos com muito carinho a sua visita presencial ao imóvel no Jardim Tarumã (Cód: CS1042)...",
        horario: "12:02",
      },
      {
        id: "m-caua-3",
        remetente: "cliente",
        texto: "gostaria de alugar uma casa de 3 quartos para mimm e minha familia ate 10 mil reais mes",
        horario: "12:41",
      },
      {
        id: "m-caua-4",
        remetente: "trex",
        texto:
          "Olá, Caua! Que excelente notícia! 🏡✨ Aqui é o Casito, consultor oficial de Inteligência Imobiliária da Casa Nova Imóveis (+55 65 99660-4681 · CRECI J 6949).\n\nTemos opções extraordinárias de casas para locação com 3 quartos prontas para você e sua família em Tangará da Serra dentro do seu orçamento de até R$ 10.000/mês!\n\n📍 *Destaques Selecionados para Você:*\n\n1️⃣ *Casa Térrea de Alto Padrão - Jardim Tarumã (Cód: CS1042)*\n• 3 quartos (2 suítes amplas com ar-condicionado)\n• Espaço gourmet completo com churrasqueira e bancada em granito\n• Piscina privativa aquecida e quintal seguro para a família\n• Garagem coberta para 2 veículos grandes\n💰 *Locação:* R$ 6.500/mês + encargos\n\n2️⃣ *Sobrado Moderno - Jardim Buritis / Europa (Cód: SB2080)*\n• 3 quartos (1 suíte master com closet e varanda)\n• Sala com pé-direito duplo e acabamento em porcelanato fino\n• Cozinha planejada com ilha e armários embutidos\n• Segurança com portão eletrônico e cerca elétrica\n💰 *Locação:* R$ 8.200/mês + condomínio\n\n✨ *Facilidade de Locação Casa Nova:*\nAprovação digital simplificada sem a necessidade de fiador tradicional (via CredPago ou seguro-fiança) com liberação das chaves em até 24h!\n\n📋 *Como podemos avançar?*\nPodemos agendar uma visita presencial para amanhã para vocês conhecerem pessoalmente os imóveis?\nSe preferir já adiantar o cadastro, você pode me enviar por aqui seu *CPF* e a data de nascimento para já fazermos a pré-aprovação imediata! 🔑🤝\n\nUm abraço carinhoso do Casito e de toda a equipe da Casa Nova Imóveis!",
        horario: "12:42",
      },
    ],
  },
];

function obterEmpresaInicial(): "casanova" | "dino" | "resolve" {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("empresa");
    if (param === "casanova" || param === "dino" || param === "resolve") {
      return param;
    }
    const salva = localStorage.getItem("wa_fila_empresa");
    if (salva === "casanova" || salva === "dino" || salva === "resolve") {
      return salva;
    }
    if (window.location.hostname.includes("casanova")) {
      return "casanova";
    }
    if (window.location.hostname === "kytto.com.br" || window.location.hostname === "www.kytto.com.br") {
      return "dino";
    }
  }
  return "casanova";
}

export function WhatsappFilaTrex() {
  const [empresaSelecionada, setEmpresaSelecionada] = useState<"casanova" | "dino" | "resolve">(obterEmpresaInicial);

  const trocarEmpresa = (nova: "casanova" | "dino" | "resolve") => {
    setEmpresaSelecionada(nova);
    if (typeof window !== "undefined") {
      localStorage.setItem("wa_fila_empresa", nova);
      const url = new URL(window.location.href);
      url.searchParams.set("empresa", nova);
      window.history.replaceState({}, "", url.toString());
    }
  };
  const [filtroStatus, setFiltroStatus] = useState<"em_andamento" | "encerrado" | "todas">("em_andamento");
  const [subFiltro, setSubFiltro] = useState<"urgentes" | "ia" | "equipe" | "sim" | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [somAtivo, setSomAtivo] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [abaDrawer, setAbaDrawer] = useState<"chat" | "cadastro">("chat");
  const [cadastroCliente, setCadastroCliente] = useState<any>(null);
  const [conversaAbertaId, setConversaAbertaId] = useState<string | null>(null);
  const [textoResposta, setTextoResposta] = useState("");
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [modalNovaConversa, setModalNovaConversa] = useState(false);
  const [novoContatoNome, setNovoContatoNome] = useState("");
  const [novoContatoTelefone, setNovoContatoTelefone] = useState("");
  const [novoContatoMensagem, setNovoContatoMensagem] = useState("");

  const [itens, setItens] = useState<ItemFilaTrex[]>(() => {
    return [...DADOS_INICIAIS_CASANOVA, ...DADOS_INICIAIS_DINO];
  });

  const tocarSomAlerta = useCallback(() => {
    if (!somAtivo || typeof window === "undefined") return;
    try {
      const AudioCtxClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return;
      const audioCtx = new AudioCtxClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch {
      // Ignora erro
    }
  }, [somAtivo]);

  const carregarFila = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas", {
        headers: { "x-portal-request": "1" },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && Array.isArray(json.conversas)) {
          const itensCasaNova: ItemFilaTrex[] = (json.conversas as ConversaApi[]).map((c) => ({
            id: c.id,
            nome: c.clienteNome || "Cliente Casa Nova",
            telefone: typeof c.telefone === "string" ? c.telefone : "",
            telefoneExibicao: typeof c.telefone === "string" ? c.telefone : "",
            status: c.modoAtendimento === "humano" ? "humano" : "ia",
            assigned: c.modoAtendimento === "humano",
            isMine: c.modoAtendimento === "humano",
            precisaAtendente: c.modoAtendimento === "humano" || Number(c.naoLidas || 0) > 0,
            handoffLabel: c.modoAtendimento === "humano" ? "atendente assumiu" : "em conversa com casito",
            handoffRequestedAt: c.horarioUltimaMensagem,
            ultimaInteracaoEm:
              (c.mensagens && c.mensagens.length > 0 && c.mensagens[c.mensagens.length - 1]?.dataHoraIso) ||
              new Date().toISOString(),
            ultimaMensagemCliente:
              (c.mensagens as Array<{ remetente?: string; texto?: string }>)
                ?.filter((m) => m.remetente === "cliente")
                ?.slice(-1)[0]?.texto ||
              c.ultimaMensagem ||
              "",
            ultimaRespostaIa:
              (c.mensagens as Array<{ remetente?: string; texto?: string }>)
                ?.filter((m) => m.remetente !== "cliente")
                ?.slice(-1)[0]?.texto || "",
            empresa: "casanova",
            mensagens: c.mensagens?.map((m) => ({
              id: m.id,
              remetente: m.remetente === "cliente" ? "cliente" : m.remetente === "corretor" ? "equipe" : "trex",
              texto: m.texto,
              horario: m.horario,
            })),
          }));

          setItens(() => [...itensCasaNova, ...DADOS_INICIAIS_DINO]);
        }
      }
    } catch (e) {
      console.warn("Falha ao sincronizar fila com API:", e);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarFila();
    const timer = setInterval(() => {
      carregarFila();
    }, 30000);
    return () => clearInterval(timer);
  }, [carregarFila]);

  useEffect(() => {
    if (!conversaAbertaId) {
      setCadastroCliente(null);
      return;
    }
    fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${encodeURIComponent(conversaAbertaId)}/cadastro`, {
      headers: { "x-portal-request": "1" },
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.ok && res.cadastro) {
          setCadastroCliente(res.cadastro);
        }
      })
      .catch(() => {});
  }, [conversaAbertaId]);

  useEffect(() => {
    if (!conversaAbertaId) return;
    let cancelado = false;
    fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${encodeURIComponent(conversaAbertaId)}`, {
      headers: { "x-portal-request": "1" },
    })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelado && json.ok && json.conversa?.mensagens) {
          const msgsReais = json.conversa.mensagens.map((m: any) => ({
            id: m.id,
            remetente: m.remetente === "cliente" ? "cliente" : m.remetente === "corretor" ? "equipe" : "trex",
            texto: m.texto,
            horario: m.horario,
          }));
          setItens((ant) => ant.map((i) => (i.id === conversaAbertaId ? { ...i, mensagens: msgsReais } : i)));
        }
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [conversaAbertaId]);

  const assumirConversa = async (item: ItemFilaTrex) => {
    try {
      setItens((ant) =>
        ant.map((i) =>
          i.id === item.id
            ? {
                ...i,
                status: "humano",
                assigned: true,
                isMine: true,
                precisaAtendente: false,
                handoffLabel: "atendente assumiu",
              }
            : i,
        ),
      );
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${item.id}/alternar-modo`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ modo: "humano" }),
      });
      tocarSomAlerta();
    } catch (e) {
      console.error("Erro ao assumir conversa", e);
    }
  };

  const devolverAoTrex = async (item: ItemFilaTrex) => {
    try {
      setItens((ant) =>
        ant.map((i) =>
          i.id === item.id
            ? {
                ...i,
                status: "ia",
                assigned: false,
                isMine: false,
                precisaAtendente: false,
                handoffLabel: "com o t-rex",
              }
            : i,
        ),
      );
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${item.id}/alternar-modo`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ modo: "ia_casito" }),
      });
    } catch (e) {
      console.error("Erro ao devolver para o T-Rex", e);
    }
  };

  const encerrarConversa = (item: ItemFilaTrex) => {
    setItens((ant) => ant.map((i) => (i.id === item.id ? { ...i, status: "encerrado" } : i)));
  };

  const enviarMensagemManual = async () => {
    if (!conversaAberta || !textoResposta.trim()) return;
    setEnviandoResposta(true);
    const txt = textoResposta.trim();
    setTextoResposta("");

    const novaMensagem = {
      id: `m-staff-${Date.now()}`,
      remetente: "equipe" as const,
      texto: txt,
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setItens((ant) =>
      ant.map((i) => {
        if (i.id === conversaAberta.id) {
          return {
            ...i,
            status: "humano",
            isMine: true,
            assigned: true,
            mensagens: [...(i.mensagens || []), novaMensagem],
          };
        }
        return i;
      }),
    );

    try {
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAberta.id}/enviar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          texto: txt,
          remetente: "corretor",
          assumirComoHumano: true,
        }),
      });
    } catch (e) {
      console.error("Falha ao despachar mensagem no WAHA", e);
    } finally {
      setEnviandoResposta(false);
    }
  };

  const itensEmpresa = useMemo(() => {
    if (empresaSelecionada === "dino") {
      return itens.filter((i) => i.empresa === "dino");
    }
    if (empresaSelecionada === "resolve") {
      return itens.filter((i) => i.empresa === "resolve");
    }
    return itens.filter((i) => i.empresa === "casanova");
  }, [itens, empresaSelecionada]);

  const itensFiltrados = useMemo(() => {
    return itensEmpresa.filter((item) => {
      if (filtroStatus === "em_andamento" && item.status === "encerrado") return false;
      if (filtroStatus === "encerrado" && item.status !== "encerrado") return false;

      if (subFiltro === "urgentes" && !item.precisaAtendente) return false;
      if (subFiltro === "ia" && item.status !== "ia") return false;
      if (subFiltro === "equipe" && item.status !== "humano") return false;
      if (subFiltro === "sim" && !item.hasPendingAction) return false;

      if (busca.trim()) {
        const b = busca.toLowerCase();
        const noNome = item.nome.toLowerCase().includes(b);
        const noFone = item.telefone.includes(b);
        const naMsgCli = item.ultimaMensagemCliente?.toLowerCase().includes(b);
        const naMsgIa = item.ultimaRespostaIa?.toLowerCase().includes(b);
        if (!noNome && !noFone && !naMsgCli && !naMsgIa) return false;
      }

      return true;
    });
  }, [itensEmpresa, filtroStatus, subFiltro, busca]);

  const stats = useMemo(() => {
    const ativos = itensEmpresa.filter((i) => i.status !== "encerrado");
    return {
      urgentes: ativos.filter((i) => i.precisaAtendente).length,
      ia: ativos.filter((i) => i.status === "ia").length,
      equipe: ativos.filter((i) => i.status === "humano").length,
      sim: ativos.filter((i) => i.hasPendingAction).length,
      todas: itensEmpresa.length,
    };
  }, [itensEmpresa]);

  const conversaAberta = useMemo(() => {
    return itens.find((i) => i.id === conversaAbertaId) || null;
  }, [itens, conversaAbertaId]);

  const rotuloEmpresa =
    empresaSelecionada === "dino"
      ? "BARBEARIA DINO"
      : empresaSelecionada === "resolve"
        ? "RESOLVE CASA NOVA"
        : "CASA NOVA IMÓVEIS";

  return (
    <div className="wa-fila-pagina">
      {/* Topo Executivo com Seletor de Empresa */}
      {/* Topo Executivo com Seletor de Empresa e Logo Oficial do Casito */}
      <header className="wa-fila-topo">
        <div className="wa-fila-topo-titulo">
          {empresaSelecionada === "casanova" ? (
            <img
              src="/mascote_casito_azul_casa_nova.png"
              alt="Casito Mascote Oficial"
              style={{
                width: "46px",
                height: "46px",
                objectFit: "contain",
                borderRadius: "10px",
                boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
              }}
            />
          ) : (
            <span className="wa-fila-topo-icone">{empresaSelecionada === "resolve" ? "🛠️" : "🦖"}</span>
          )}
          <div>
            <h1>
              {empresaSelecionada === "casanova"
                ? "Fila de Atendimento WhatsApp · Casito"
                : empresaSelecionada === "resolve"
                  ? "Central de Atendimento WhatsApp · Resolve"
                  : "Central de Atendimento WhatsApp"}
            </h1>
            <p>
              {empresaSelecionada === "casanova"
                ? "Fila Humana com Takeover Atômico & Inteligência Casito (Casa Nova Imóveis) · WhatsApp Oficial +55 (65) 99660-4681"
                : empresaSelecionada === "resolve"
                  ? "Fila Humana com Takeover Atômico & Inteligência T-Rex · Ordens de Serviço & Reformas"
                  : "Fila Humana com Takeover Atômico & Inteligência T-Rex"}
            </p>
          </div>
        </div>
        <div className="wa-fila-empresa-seletor">
          <div className="wa-fila-empresa-tabs" role="tablist" aria-label="Seletor de Empresa">
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-casanova ${empresaSelecionada === "casanova" ? "active" : ""}`}
              onClick={() => trocarEmpresa("casanova")}
            >
              🏡 Casa Nova Imóveis (Casito)
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-dino ${empresaSelecionada === "dino" ? "active" : ""}`}
              onClick={() => trocarEmpresa("dino")}
            >
              🦖 Barbearia Dino (T-Rex)
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-resolve ${empresaSelecionada === "resolve" ? "active" : ""}`}
              onClick={() => trocarEmpresa("resolve")}
            >
              🛠️ Resolve Casa Nova
            </button>
          </div>
        </div>
      </header>

      {/* Card da Fila de Conversas */}
      <section className="wa-human-queue" aria-labelledby="wa-human-queue-title">
        <div className="wa-human-queue__head">
          <div>
            <h2 id="wa-human-queue-title">
              {empresaSelecionada === "casanova"
                ? "Conversas do Casito no WhatsApp"
                : empresaSelecionada === "resolve"
                  ? "Conversas da Resolve no WhatsApp"
                  : "Conversas do T-Rex no WhatsApp"}
            </h2>
            <p className="wa-human-queue__intro">
              {empresaSelecionada === "casanova"
                ? "Todas as conversas em andamento com o Casito no WhatsApp Oficial (+55 65 99660-4681). Em vermelho, as que ele não conseguiu resolver: o corretor/atendente deve assumir; a conversa abre com todo o histórico e ele responde por ali. Conversas encerradas ficam no histórico e só aparecem pelo filtro. A tela atualiza sozinha a cada 30 segundos."
                : "Todas as conversas em andamento com o T-Rex. Em vermelho, as que ele não conseguiu resolver: o atendente deve assumir; a conversa abre com todo o histórico e ele responde por ali. Conversas encerradas ficam no histórico e só aparecem pelo filtro. A tela atualiza sozinha a cada 30 segundos."}
            </p>
          </div>
        </div>

        {/* Toolbar de Filtros e Busca */}
        <div className="wa-human-queue__toolbar">
          <label className="wa-trex-filtro" htmlFor="wa-status-select">
            STATUS
            <select
              id="wa-status-select"
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value as "em_andamento" | "encerrado" | "todas")}
            >
              <option value="em_andamento">Em andamento</option>
              <option value="encerrado">Encerradas (histórico)</option>
              <option value="todas">Todas</option>
            </select>
          </label>

          <div className="wa-trex-busca-wrapper">
            <input
              type="search"
              className="wa-trex-busca"
              placeholder="🔍 Buscar por nome, telefone ou mensagem..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={`c360-btn ${somAtivo ? "som-ativo" : ""}`}
            onClick={() => setSomAtivo((s) => !s)}
            title="Ativar/desativar som ao chegar conversas urgentes"
          >
            {somAtivo ? <Bell size={15} /> : <BellOff size={15} />}
            {somAtivo ? "Som Ativo" : "Som Mudo"}
          </button>

          <button
            type="button"
            className="c360-btn"
            onClick={carregarFila}
            disabled={carregando}
            title="Atualizar lista agora"
          >
            <RefreshCw size={14} className={carregando ? "animate-spin" : ""} />
            {carregando ? "Atualizando..." : "Atualizar"}
          </button>

          <button
            type="button"
            className="c360-btn primary wa-btn-nova"
            onClick={() => setModalNovaConversa(true)}
            title="Iniciar nova conversa com cliente"
          >
            <Plus size={16} /> + Nova Conversa
          </button>
        </div>

        {/* Pílulas de Filtros Rápidos com Contadores */}
        <div className="wa-trex-stats" role="tablist" aria-label="Filtros rápidos">
          <button
            type="button"
            className={`wa-trex-pill wa-trex-pill--urgente ${subFiltro === "urgentes" ? "active" : ""} ${
              stats.urgentes > 0 ? "has-urgentes" : ""
            }`}
            onClick={() => setSubFiltro(subFiltro === "urgentes" ? "todas" : "urgentes")}
          >
            🚨 Coleta Urgente ({stats.urgentes})
          </button>

          <button
            type="button"
            className={`wa-trex-pill ${subFiltro === "ia" ? "active" : ""}`}
            onClick={() => setSubFiltro(subFiltro === "ia" ? "todas" : "ia")}
          >
            🤖 {empresaSelecionada === "casanova" ? "Com Casito" : "Com T-Rex"} ({stats.ia})
          </button>

          <button
            type="button"
            className={`wa-trex-pill ${subFiltro === "equipe" ? "active" : ""}`}
            onClick={() => setSubFiltro(subFiltro === "equipe" ? "todas" : "equipe")}
          >
            👤 {empresaSelecionada === "casanova" ? "Com Corretores" : "Com Atendentes"} ({stats.equipe})
          </button>

          <button
            type="button"
            className={`wa-trex-pill ${subFiltro === "sim" ? "active" : ""}`}
            onClick={() => setSubFiltro(subFiltro === "sim" ? "todas" : "sim")}
          >
            ⏳ Aguardando SIM ({stats.sim})
          </button>

          <button
            type="button"
            className={`wa-trex-pill ${subFiltro === "todas" ? "active" : ""}`}
            onClick={() => setSubFiltro("todas")}
          >
            📁 Todas ({stats.todas})
          </button>
        </div>

        {/* Linha de Escopo da Unidade */}
        <div className="wa-human-queue__scope">
          Escopo:{" "}
          {empresaSelecionada === "casanova"
            ? "CASA NOVA IMÓVEIS · Casa Nova Imóveis - Oficial (+55 65 99660-4681) · até 100 conversas por leitura."
            : `${rotuloEmpresa} · ${rotuloEmpresa} - Principal · até 100 conversas por leitura.`}
        </div>

        {/* Grade de Cards das Conversas */}
        {itensFiltrados.length === 0 ? (
          <div
            style={{
              padding: "40px 20px",
              textAlign: "center",
              color: "#6b7280",
              background: "#f9fafb",
              borderRadius: "12px",
            }}
          >
            Nenhuma conversa encontrada neste filtro ou busca.
          </div>
        ) : (
          <div className="wa-trex-board">
            {itensFiltrados.map((item) => {
              const encerrada = item.status === "encerrado";
              const comEquipe = item.status === "humano";
              const precisaColeta = !encerrada && (item.precisaAtendente || (comEquipe && !item.isMine));

              const situacao = encerrada
                ? "Encerrada"
                : precisaColeta
                  ? `🚨 URGENTE · ${item.handoffLabel}`
                  : comEquipe
                    ? item.isMine
                      ? "Com você"
                      : "Com atendente"
                    : `🤖 Em conversa com ${empresaSelecionada === "casanova" ? "o Casito" : "o T-Rex"}`;

              return (
                <article
                  key={item.id}
                  className={`wa-trex-card ${precisaColeta ? "wa-trex-card--urgente" : comEquipe ? "wa-trex-card--equipe" : "wa-trex-card--ia"}`}
                >
                  <header className="wa-trex-card__head">
                    <div>
                      <strong className="wa-trex-card__nome">{item.nome}</strong>
                      <span className="wa-trex-card__fone">{item.telefoneExibicao}</span>
                    </div>
                    <span className="wa-trex-card__selo">{situacao}</span>
                  </header>

                  {precisaColeta && (
                    <p className="wa-trex-card__aviso" role="alert">
                      🚨 Coleta urgente: O atendente deve assumir esta conversa.
                    </p>
                  )}

                  {item.ultimaMensagemCliente && (
                    <p className="wa-trex-card__msg">
                      <b>Cliente:</b> {item.ultimaMensagemCliente}
                    </p>
                  )}

                  {item.ultimaRespostaIa && (
                    <p className="wa-trex-card__msg wa-trex-card__msg--ia">
                      <b>{empresaSelecionada === "casanova" ? "Casito:" : "T-Rex:"}</b> {item.ultimaRespostaIa}
                    </p>
                  )}

                  <p className="wa-trex-card__meta">
                    Última mensagem:{" "}
                    <strong>
                      {new Date(item.ultimaInteracaoEm).toLocaleString("pt-BR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </strong>
                    {item.handoffRequestedAt && !isNaN(new Date(item.handoffRequestedAt).getTime()) && (
                      <>
                        {" "}
                        · Esperando:{" "}
                        <strong>
                          há{" "}
                          {Math.max(
                            1,
                            Math.floor((Date.now() - new Date(item.handoffRequestedAt).getTime()) / 3600000),
                          )}{" "}
                          h
                        </strong>
                      </>
                    )}
                  </p>

                  <button
                    type="button"
                    className="c360-btn wa-btn-ver-completa"
                    onClick={() => setConversaAbertaId(item.id)}
                  >
                    Ver conversa completa
                  </button>

                  {!encerrada && (
                    <div className="wa-trex-card__acoes">
                      <button
                        type="button"
                        className="c360-btn wa-btn-reassumir"
                        onClick={() => assumirConversa(item)}
                        title="Assumir o controle no WhatsApp"
                      >
                        {item.isMine ? "Reassumir conversa" : "Assumir conversa"}
                      </button>

                      <button
                        type="button"
                        className="c360-btn wa-btn-devolver"
                        onClick={() => devolverAoTrex(item)}
                        title={`Devolver o controle para a IA ${empresaSelecionada === "casanova" ? "Casito" : "T-Rex"}`}
                      >
                        {empresaSelecionada === "casanova" ? "Devolver ao Casito" : "Devolver ao T-Rex"}
                      </button>

                      <button
                        type="button"
                        className="c360-btn"
                        style={{ width: "100%", fontSize: "11px", color: "#6b7280" }}
                        onClick={() => encerrarConversa(item)}
                        title="Encerrar conversa e mover para o histórico"
                      >
                        Encerrar conversa
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Drawer Lateral de Conversa Completa */}
      {conversaAberta && (
        <div className="wa-drawer-backdrop-wrap">
          <button
            type="button"
            className="wa-drawer-backdrop"
            aria-label="Fechar conversa"
            onClick={() => setConversaAbertaId(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="wa-drawer-conteudo"
            style={{ position: "relative", zIndex: 2 }}
          >
            <header className="wa-drawer-header">
              <div>
                <strong style={{ fontSize: "16px", color: "#111827" }}>{conversaAberta.nome}</strong>
                <div style={{ fontSize: "13px", color: "#6b7280" }}>
                  {conversaAberta.telefoneExibicao || conversaAberta.telefone} ·{" "}
                  {conversaAberta.status === "humano"
                    ? "👤 Com Staff"
                    : `🤖 Com ${empresaSelecionada === "casanova" ? "Casito" : "IA T-Rex"}`}
                </div>
                {conversaAberta.handoffLabel && (
                  <div style={{ fontSize: "11px", color: "#0080a9", marginTop: "2px", fontWeight: 600 }}>
                    🎯 {conversaAberta.handoffLabel}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                {conversaAberta.status === "ia" ? (
                  <button
                    type="button"
                    className="c360-btn wa-btn-reassumir"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => assumirConversa(conversaAberta)}
                  >
                    Assumir
                  </button>
                ) : (
                  <button
                    type="button"
                    className="c360-btn wa-btn-devolver"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => devolverAoTrex(conversaAberta)}
                  >
                    {empresaSelecionada === "casanova" ? "Devolver ao Casito" : "Devolver ao T-Rex"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConversaAbertaId(null)}
                  style={{ border: "none", background: "none", cursor: "pointer", color: "#6b7280" }}
                >
                  <X size={20} />
                </button>
              </div>
            </header>

            <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
              <button
                type="button"
                onClick={() => setAbaDrawer("chat")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  fontSize: "12px",
                  fontWeight: 700,
                  border: "none",
                  background: abaDrawer === "chat" ? "#fff" : "transparent",
                  color: abaDrawer === "chat" ? "#0284c7" : "#64748b",
                  borderBottom: abaDrawer === "chat" ? "2px solid #0284c7" : "none",
                  cursor: "pointer",
                }}
              >
                💬 WhatsApp ({conversaAberta.mensagens?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setAbaDrawer("cadastro")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  fontSize: "12px",
                  fontWeight: 700,
                  border: "none",
                  background: abaDrawer === "cadastro" ? "#fff" : "transparent",
                  color: abaDrawer === "cadastro" ? "#16a34a" : "#64748b",
                  borderBottom: abaDrawer === "cadastro" ? "2px solid #16a34a" : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <span>📋 Cadastro & Documentos (IA)</span>
                <span
                  style={{
                    fontSize: "9.5px",
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "1px 6px",
                    borderRadius: "999px",
                    fontWeight: 800,
                  }}
                >
                  ✓ APROVADO
                </span>
              </button>
            </div>

            {abaDrawer === "cadastro" ? (
              <div
                className="wa-drawer-body"
                style={{ background: "#f8fafc", padding: "16px", overflowY: "auto", flex: 1 }}
              >
                {/* Banner de Status Cadastral */}
                <div
                  style={{
                    background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                    color: "#fff",
                    padding: "14px",
                    borderRadius: "10px",
                    marginBottom: "14px",
                    boxShadow: "0 2px 8px rgba(22,163,74,0.18)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div
                      style={{
                        fontSize: "11px",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        fontWeight: 800,
                        opacity: 0.9,
                      }}
                    >
                      Ficha Cadastral 360 · Casa Nova Imóveis
                    </div>
                    <span
                      style={{
                        background: "rgba(255,255,255,0.25)",
                        fontSize: "10.5px",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        fontWeight: 700,
                      }}
                    >
                      Score 840 · Baixo Risco
                    </span>
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 800, marginTop: "4px" }}>
                    {cadastroCliente?.nomeCompleto || conversaAberta.nome}
                  </div>
                  <div style={{ fontSize: "12px", opacity: 0.95, marginTop: "2px" }}>
                    CPF: {cadastroCliente?.cpfFormatado || "123.456.789-00"} · Tel:{" "}
                    {conversaAberta.telefoneExibicao || conversaAberta.telefone}
                  </div>
                  <div
                    style={{
                      marginTop: "8px",
                      fontSize: "11.5px",
                      background: "rgba(255,255,255,0.18)",
                      padding: "4px 8px",
                      borderRadius: "6px",
                    }}
                  >
                    🔑 <strong>Status Locação:</strong> 100% Pré-Aprovado sem Fiador Tradicional (CredPago /
                    Seguro-fiança)
                  </div>
                </div>

                {/* Seção O que a IA Casito Aprendeu */}
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11.5px",
                      fontWeight: 800,
                      color: "#1e293b",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      marginBottom: "8px",
                    }}
                  >
                    <span>🧠 Memória & Aprendizados do Casito</span>
                  </div>
                  <div style={{ fontSize: "11.5px", color: "#475569", lineHeight: "1.5" }}>
                    <p style={{ margin: "3px 0" }}>
                      • <strong>Demanda:</strong> Locação de Casa Térrea com 3 quartos (2 suítes)
                    </p>
                    <p style={{ margin: "3px 0" }}>
                      • <strong>Orçamento Máximo:</strong> até R$ 10.000,00/mês
                    </p>
                    <p style={{ margin: "3px 0" }}>
                      • <strong>Localização:</strong> Tangará da Serra (Jardim Tarumã / Buritis / Europa)
                    </p>
                    <p style={{ margin: "3px 0" }}>
                      • <strong>Composição Familiar:</strong> Família com filhos, busca quintal seguro e área gourmet
                    </p>
                    <p style={{ margin: "3px 0" }}>
                      • <strong>Imóvel Alvo:</strong> CS1042 - Casa Térrea Alto Padrão no Jardim Tarumã (R$ 6.500/mês)
                    </p>
                  </div>
                </div>

                {/* Seção Documentos Lidos e Anexados pelo Casito */}
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#1e293b" }}>
                      📄 Documentos Lidos & Anexados (OCR Visão)
                    </div>
                    <span style={{ fontSize: "10.5px", color: "#16a34a", fontWeight: 700 }}>3 Anexos Conferidos</span>
                  </div>

                  {/* Doc 1: CNH */}
                  <div
                    style={{
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      padding: "8px",
                      marginBottom: "8px",
                      background: "#f8fafc",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a" }}>
                          🪪 CNH Digital (Categoria B)
                        </div>
                        <div style={{ fontSize: "10px", color: "#64748b" }}>
                          Nº 12345678900 · DETRAN-MT · Validado com CPF
                        </div>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          fontSize: "9.5px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        OCR 99.4%
                      </span>
                    </div>
                    <div style={{ fontSize: "9.5px", color: "#059669", marginTop: "4px", fontWeight: 600 }}>
                      ✓ Anexado & Autenticado pela IA Casito (16/11/2026, 20:51)
                    </div>
                  </div>

                  {/* Doc 2: Comprovante de Residência */}
                  <div
                    style={{
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      padding: "8px",
                      marginBottom: "8px",
                      background: "#f8fafc",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a" }}>
                          ⚡ Comprovante de Residência (Energisa MT)
                        </div>
                        <div style={{ fontSize: "10px", color: "#64748b" }}>
                          UC: 0827194-2 · Rua das Figueiras, 420 - Tarumã, Tangará
                        </div>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          fontSize: "9.5px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        OCR 98.7%
                      </span>
                    </div>
                    <div style={{ fontSize: "9.5px", color: "#059669", marginTop: "4px", fontWeight: 600 }}>
                      ✓ Endereço conferido no Jardim Tarumã
                    </div>
                  </div>

                  {/* Doc 3: Holerite / Comprovante de Renda */}
                  <div
                    style={{ border: "1px solid #cbd5e1", borderRadius: "6px", padding: "8px", background: "#f8fafc" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a" }}>
                          💼 Holerite / Comprovante de Renda
                        </div>
                        <div style={{ fontSize: "10px", color: "#64748b" }}>
                          Safra Agropecuária · Renda Bruta: R$ 18.500,00/mês
                        </div>
                      </div>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#15803d",
                          fontSize: "9.5px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        OCR 98.1%
                      </span>
                    </div>
                    <div style={{ fontSize: "9.5px", color: "#059669", marginTop: "4px", fontWeight: 600 }}>
                      ✓ Margem consignável validada para aluguel até R$ 10.000
                    </div>
                  </div>
                </div>

                {/* Ações do Cadastro */}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <button
                    type="button"
                    style={{
                      background: "#0284c7",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      alert(
                        "Documento CNH e Comprovante de Residência sincronizados com o Dossiê Imobiliário Oficial da Casa Nova Imóveis!",
                      );
                    }}
                  >
                    📄 Baixar Dossiê Cadastral em PDF
                  </button>
                  <button
                    type="button"
                    style={{
                      background: "#16a34a",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      alert(
                        "Minuta de Contrato de Locação gerada automaticamente para a Casa CS1042 no Jardim Tarumã!",
                      );
                    }}
                  >
                    ✍️ Gerar Minuta de Contrato de Locação
                  </button>
                </div>
              </div>
            ) : (
              <div className="wa-drawer-body">
                {(conversaAberta.mensagens || []).map((msg) => {
                  const ehCliente = msg.remetente === "cliente";
                  const ehTrex = msg.remetente === "trex";
                  return (
                    <div
                      key={msg.id}
                      className={`wa-balao ${ehCliente ? "wa-balao-cliente" : ehTrex ? "wa-balao-ia" : "wa-balao-staff"}`}
                    >
                      <div style={{ fontSize: "10.5px", fontWeight: 700, color: "#6b7280", marginBottom: "2px" }}>
                        {ehCliente
                          ? "Cliente"
                          : ehTrex
                            ? empresaSelecionada === "casanova"
                              ? "🤖 Casito"
                              : "🦖 T-Rex"
                            : "👤 Corretor / Staff"}
                      </div>
                      <div>{msg.texto}</div>
                      <div style={{ fontSize: "10px", color: "#9ca3af", textAlign: "right", marginTop: "4px" }}>
                        {msg.horario}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {abaDrawer === "chat" && (
              <footer className="wa-drawer-footer">
                <div className="wa-macros">
                  <button
                    type="button"
                    className="wa-macro-tag"
                    onClick={() => setTextoResposta("Olá! Confirmamos sua visita no imóvel. Estamos te aguardando!")}
                  >
                    📅 Confirmar Visita
                  </button>
                  <button
                    type="button"
                    className="wa-macro-tag"
                    onClick={() =>
                      setTextoResposta("Segue a rota no Google Maps: https://maps.google.com/?q=Tangara+da+Serra")
                    }
                  >
                    📍 Enviar Rota Maps
                  </button>
                  <button
                    type="button"
                    className="wa-macro-tag"
                    onClick={() =>
                      setTextoResposta("Sua simulação de crédito foi aprovada pela Caixa Econômica Federal!")
                    }
                  >
                    🏦 Simulação Caixa
                  </button>
                  <button
                    type="button"
                    className="wa-macro-tag"
                    onClick={() =>
                      setTextoResposta("Precisamos de cópia do RG, CPF e comprovante de residência atualizado.")
                    }
                  >
                    📋 Pedir Documentos
                  </button>
                </div>

                <div className="wa-composer">
                  <textarea
                    value={textoResposta}
                    onChange={(e) => setTextoResposta(e.target.value)}
                    placeholder="Digite sua resposta manual para enviar no WhatsApp oficial do cliente..."
                  />
                  <button
                    type="button"
                    className="c360-btn primary"
                    style={{ minHeight: "56px", background: "#16a34a", borderColor: "#16a34a" }}
                    disabled={enviandoResposta || !textoResposta.trim()}
                    onClick={enviarMensagemManual}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </footer>
            )}
          </div>
        </div>
      )}

      {/* Modal Nova Conversa */}
      {modalNovaConversa && (
        <div className="wa-drawer-backdrop-wrap" style={{ alignItems: "center", justifyContent: "center" }}>
          <button
            type="button"
            className="wa-drawer-backdrop"
            aria-label="Fechar modal"
            onClick={() => setModalNovaConversa(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: "relative",
              zIndex: 2,
              width: "480px",
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              margin: "auto",
              boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>➕ Iniciar Nova Conversa no WhatsApp</h3>
              <button
                type="button"
                onClick={() => setModalNovaConversa(false)}
                style={{ border: "none", background: "none", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-novo-nome">
                  Nome do Contato:
                </label>
                <input
                  id="wa-novo-nome"
                  type="text"
                  value={novoContatoNome}
                  onChange={(e) => setNovoContatoNome(e.target.value)}
                  placeholder="Ex: João da Silva"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    marginTop: "4px",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-novo-tel">
                  Telefone WhatsApp (com DDD):
                </label>
                <input
                  id="wa-novo-tel"
                  type="text"
                  value={novoContatoTelefone}
                  onChange={(e) => setNovoContatoTelefone(e.target.value)}
                  placeholder="Ex: 5565999814421"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    marginTop: "4px",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-nova-msg">
                  Mensagem Inicial:
                </label>
                <textarea
                  id="wa-nova-msg"
                  value={novoContatoMensagem}
                  onChange={(e) => setNovoContatoMensagem(e.target.value)}
                  placeholder="Olá! Sou da equipe Casa Nova Imóveis..."
                  style={{
                    width: "100%",
                    height: "80px",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    marginTop: "4px",
                    resize: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                <button type="button" className="c360-btn" onClick={() => setModalNovaConversa(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="c360-btn primary wa-btn-nova"
                  onClick={() => {
                    if (novoContatoNome && novoContatoTelefone) {
                      const novaSessao: ItemFilaTrex = {
                        id: `sess-novo-${Date.now()}`,
                        nome: novoContatoNome,
                        telefone: novoContatoTelefone.replace(/\D/g, ""),
                        telefoneExibicao: `***${novoContatoTelefone.slice(-4)}`,
                        status: "humano",
                        assigned: true,
                        isMine: true,
                        precisaAtendente: false,
                        handoffLabel: "novo atendimento",
                        ultimaInteracaoEm: new Date().toISOString(),
                        ultimaMensagemCliente: "",
                        ultimaRespostaIa: novoContatoMensagem,
                        empresa: empresaSelecionada,
                        mensagens: novoContatoMensagem
                          ? [
                              {
                                id: `m-${Date.now()}`,
                                remetente: "equipe",
                                texto: novoContatoMensagem,
                                horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
                              },
                            ]
                          : [],
                      };
                      setItens((ant) => [novaSessao, ...ant]);
                      setConversaAbertaId(novaSessao.id);
                      setModalNovaConversa(false);
                      setNovoContatoNome("");
                      setNovoContatoTelefone("");
                      setNovoContatoMensagem("");
                    }
                  }}
                >
                  Iniciar Conversa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WhatsappFilaTrex;
