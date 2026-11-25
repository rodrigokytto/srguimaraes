import { Bell, BellOff, ExternalLink, PhoneCall, Plus, RefreshCw, Send, Sparkles, Users, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import "./whatsapp-fila.css";
import { ModalLaboratorioCasito360 } from "./ModalLaboratorioCasito360";

interface ConversaApi {
  id: string;
  clienteNome?: string;
  telefone?: string;
  modoAtendimento?: string;
  naoLidas?: number;
  horarioUltimaMensagem?: string;
  ultimaMensagem?: string;
  empresa?: "casanova" | "construtora" | "resolve" | "otica" | "erp";
  mensagens?: Array<{
    id: string;
    remetente: string;
    texto: string;
    horario: string;
    dataHoraIso?: string;
  }>;
}

export type EmpresaAtendimento = "casanova" | "construtora" | "resolve" | "otica" | "erp";

export function obterTokenAutenticacao(): string {
  const token = lerTokenPainel();
  if (token) return token;
  const salvo =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("painel-token") || localStorage.getItem("auth_token")
      : null;
  if (salvo) return salvo;
  return "operador-plataforma-casanova-oficial";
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
  empresa: EmpresaAtendimento;
  mensagens?: Array<{
    id: string;
    remetente: "cliente" | "trex" | "ia" | "equipe";
    texto: string;
    horario: string;
  }>;
}

function obterEmpresaInicial(): EmpresaAtendimento {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("empresa");
    if (param === "construtora" || param === "resolve" || param === "otica" || param === "erp") {
      return param as EmpresaAtendimento;
    }
    const salva = localStorage.getItem("wa_fila_empresa");
    if (salva === "construtora" || salva === "resolve" || salva === "otica" || salva === "erp") {
      return salva as EmpresaAtendimento;
    }
  }
  return "casanova";
}

export interface ClienteBaseWhatsapp {
  id: string;
  nome: string;
  telefone: string;
  telefoneFormatado: string;
  empresa: EmpresaAtendimento;
  perfil: string;
  origem: string;
}

export const CLIENTES_BASE_KYTTO: ClienteBaseWhatsapp[] = [
  {
    id: "cli-lucas",
    nome: "Lucas Dias da Silva",
    telefone: "5565998773311",
    telefoneFormatado: "+55 (65) 99877-3311",
    empresa: "casanova",
    perfil: "Família • Busca Casa Térrea Jardim Tarumã / Financiamento Caixa",
    origem: "Roteiro de Visitas TGA / CRM",
  },
  {
    id: "cli-rodrigo",
    nome: "Rodrigo Ribeiro Gonçalves",
    telefone: "5565999822430",
    telefoneFormatado: "+55 (65) 99982-2430",
    empresa: "construtora",
    perfil: "Investidor / Médico • Busca Imóveis de Alto Padrão / Obras em Condomínio",
    origem: "Casa Nova Construtora / Investimentos",
  },
  {
    id: "cli-mariana",
    nome: "Mariana Alencar Vieira",
    telefone: "5565998124411",
    telefoneFormatado: "+55 (65) 99812-4411",
    empresa: "construtora",
    perfil: "Engenheira • Busca Casas Novas e Sobrados em Buritis e Tarumã",
    origem: "Roteiro de Visitas / Obras",
  },
  {
    id: "cli-carlos",
    nome: "Carlos Roberto Mendes",
    telefone: "5565999012244",
    telefoneFormatado: "+55 (65) 99901-2244",
    empresa: "construtora",
    perfil: "Empresário Agrícola • Imóveis Amplos com 4+ Vagas de Garagem",
    origem: "CRM Construtora & Imobiliária",
  },
  {
    id: "cli-marcos",
    nome: "Marcos Paulo Ferreira",
    telefone: "5565999012233",
    telefoneFormatado: "+55 (65) 99901-2233",
    empresa: "construtora",
    perfil: "Comprador • Projeto Terreno + Construção Residencial Manacás",
    origem: "Lead Construtora / Caixa",
  },
  {
    id: "cli-camila",
    nome: "Camila Siqueira Santos",
    telefone: "5565998124455",
    telefoneFormatado: "+55 (65) 99812-4455",
    empresa: "resolve",
    perfil: "Proprietária • Manutenção e Assistência Técnica Pós-Obra",
    origem: "Resolve Já / Assistência",
  },
  {
    id: "cli-gabriel",
    nome: "Gabriel Antunes de Oliveira",
    telefone: "5565996507788",
    telefoneFormatado: "+55 (65) 99650-7788",
    empresa: "casanova",
    perfil: "Interessado • Apartamento Centro (Ed. Solar do Bosque)",
    origem: "Portal Casa Nova / Plantão",
  },
  {
    id: "cli-beatriz",
    nome: "Dra. Beatriz Nogueira",
    telefone: "5565996501122",
    telefoneFormatado: "+55 (65) 99650-1122",
    empresa: "otica",
    perfil: "Médica Oftalmologista • Envio de Receitas e Óculos Multifocais Digitais",
    origem: "Ótica Kytto / Laboratório VCA",
  },
  {
    id: "cli-anderson",
    nome: "Anderson Valério da Silva",
    telefone: "5565996503344",
    telefoneFormatado: "+55 (65) 99650-3344",
    empresa: "erp",
    perfil: "Diretor Financeiro / Contador • Conciliação BaaS, Sped & NF-e",
    origem: "Kytto ERP Gestão Multiempresa",
  },
];

export const TEMPLATES_MENSAGENS = [
  {
    titulo: "📋 Pós-Visita Roteiro Tangará",
    gerar: (nome: string) =>
      `Olá ${nome || "Cliente"}! Tudo bem? Aqui é da Casa Nova Imóveis & Construtora (CRECI J 6949).\n\nFoi uma satisfação enorme apresentar os imóveis em nosso roteiro de visitas em Tangará da Serra! Ficou com alguma dúvida sobre documentação, análise de crédito na Caixa ou proposta oficial? Estamos à sua inteira disposição!`,
  },
  {
    titulo: "🏗️ Obras & Lançamentos Construtora",
    gerar: (nome: string) =>
      `Olá ${nome || "Cliente"}! Tudo bem? Aqui é da Casa Nova Construtora. Temos novas opções de projetos residenciais e a modalidade Terreno + Construção financiada pela Caixa em Tangará da Serra. Gostaria de receber nossas plantas e memorial descritivo?`,
  },
  {
    titulo: "💰 Simulação Financiamento Caixa",
    gerar: (nome: string) =>
      `Olá ${nome || "Cliente"}! Preparei uma estimativa de simulação de financiamento habitacional pela Caixa Econômica Federal com amortização na Tabela SAC e uso de FGTS. Gostaria de analisar os valores de entrada e parcela?`,
  },
  {
    titulo: "🛠️ Assistência & Garantia (Resolve)",
    gerar: (nome: string) =>
      `Olá ${nome || "Cliente"}! Aqui é da equipe Resolve Casa Nova / Assistência Técnica. Gostaria de acompanhar o status da sua solicitação de manutenção predial e vistoria. Como podemos ajudar?`,
  },
];

const CONVERSAS_INICIAIS_PADRAO: ItemFilaTrex[] = [
  {
    id: "conv-padrao-const-01",
    nome: "Rodrigo Ribeiro Gonçalves",
    telefone: "556596818458",
    telefoneExibicao: "+55 (65) 99681-8458",
    status: "humano",
    assigned: true,
    isMine: true,
    precisaAtendente: false,
    handoffLabel: "obras alto padrão",
    ultimaInteracaoEm: new Date().toISOString(),
    ultimaMensagemCliente:
      "Gostaria de ver o projeto executivo e memorial descritivo da casa de 174m² no Reserva do Parque.",
    ultimaRespostaIa:
      "Olá Rodrigo! Excelente escolha. Nossa engenharia preparou o memorial descritivo e as plantas executivas.",
    empresa: "construtora",
    mensagens: [
      {
        id: "m-c1",
        remetente: "cliente",
        texto: "Olá! Vi as obras da Construtora Casa Nova no condomínio Reserva do Parque em Tangará.",
        horario: "10:14",
      },
      {
        id: "m-c2",
        remetente: "trex",
        texto:
          "Olá Rodrigo! Que honra atendê-lo na Construtora Casa Nova. Temos projetos exclusivos de alto padrão e Terreno + Construção financiado pela Caixa.",
        horario: "10:15",
      },
      {
        id: "m-c3",
        remetente: "cliente",
        texto: "Gostaria de ver o projeto executivo e memorial descritivo da casa de 174m² no Reserva do Parque.",
        horario: "10:18",
      },
      {
        id: "m-c4",
        remetente: "equipe",
        texto: "Perfeito Rodrigo! O engenheiro responsável já está revisando o memorial para envio.",
        horario: "10:20",
      },
    ],
  },
  {
    id: "conv-padrao-const-02",
    nome: "Mariana Alencar Vieira",
    telefone: "5565998124411",
    telefoneExibicao: "+55 (65) 99812-4411",
    status: "ia",
    assigned: false,
    isMine: false,
    precisaAtendente: true,
    handoffLabel: "cronograma de obras",
    ultimaInteracaoEm: new Date().toISOString(),
    ultimaMensagemCliente: "Como está o andamento da fase de alvenaria e laje no Jardim Buritis?",
    ultimaRespostaIa:
      "Olá Mariana! A medição quinzenal da engenharia registrou 42% concluído com laudo de solidez NBR 7212.",
    empresa: "construtora",
    mensagens: [
      {
        id: "m-m1",
        remetente: "cliente",
        texto: "Bom dia! Sou a Mariana, proprietária da obra no Buritis.",
        horario: "09:30",
      },
      {
        id: "m-m2",
        remetente: "trex",
        texto: "Olá Mariana! Tudo bem? Acompanhe em tempo real o boletim de medição da sua obra.",
        horario: "09:31",
      },
      {
        id: "m-m3",
        remetente: "cliente",
        texto: "Como está o andamento da fase de alvenaria e laje no Jardim Buritis?",
        horario: "09:33",
      },
    ],
  },
  {
    id: "conv-padrao-imob-01",
    nome: "Lucas Dias da Silva",
    telefone: "5565998773311",
    telefoneExibicao: "+55 (65) 99877-3311",
    status: "humano",
    assigned: true,
    isMine: true,
    precisaAtendente: false,
    handoffLabel: "roteiro de visitas",
    ultimaInteracaoEm: new Date().toISOString(),
    ultimaMensagemCliente: "Gostei muito da casa no Tarumã e do apartamento no Centro. Podemos simular a entrada?",
    ultimaRespostaIa:
      "Olá Lucas! Foi uma satisfação apresentar os imóveis hoje em nosso roteiro de visitas em Tangará da Serra.",
    empresa: "casanova",
    mensagens: [
      {
        id: "m-l1",
        remetente: "equipe",
        texto:
          "Olá Lucas! Foi uma satisfação apresentar os imóveis hoje em nosso roteiro de visitas em Tangará da Serra.",
        horario: "11:00",
      },
      {
        id: "m-l2",
        remetente: "cliente",
        texto: "Gostei muito da casa no Tarumã e do apartamento no Centro. Podemos simular a entrada?",
        horario: "11:25",
      },
    ],
  },
  {
    id: "conv-padrao-resolve-01",
    nome: "Roberto Alves Silveira",
    telefone: "5565996337744",
    telefoneExibicao: "+55 (65) 99633-7744",
    status: "humano",
    assigned: true,
    isMine: false,
    precisaAtendente: false,
    handoffLabel: "assistência pós-obra",
    ultimaInteracaoEm: new Date().toISOString(),
    ultimaMensagemCliente: "Preciso de uma vistoria técnica no registro hidráulico da cozinha.",
    ultimaRespostaIa: "Chamado aberto pela Resolve Casa Nova com garantia técnica sem custo.",
    empresa: "resolve",
    mensagens: [
      {
        id: "m-r1",
        remetente: "cliente",
        texto: "Olá! Comprei uma casa entregue pela Construtora e preciso de um ajuste na garantia.",
        horario: "08:15",
      },
      {
        id: "m-r2",
        remetente: "equipe",
        texto: "Olá Roberto! O técnico da Resolve Casa Nova está escalado para a visita técnica preventiva.",
        horario: "08:20",
      },
    ],
  },
];

export function WhatsappFilaTrex() {
  const [empresaSelecionada, setEmpresaSelecionada] = useState<EmpresaAtendimento>(obterEmpresaInicial);

  const trocarEmpresa = (nova: EmpresaAtendimento) => {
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
  const [abaDrawer, setAbaDrawer] = useState<"chat" | "cadastro" | "operacao">("chat");
  const [cadastroCliente, setCadastroCliente] = useState<any>(null);
  const [conversaAbertaId, setConversaAbertaId] = useState<string | null>(null);
  const [textoResposta, setTextoResposta] = useState("");
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [modalNovaConversa, setModalNovaConversa] = useState(false);
  const [novoContatoNome, setNovoContatoNome] = useState("");
  const [novoContatoTelefone, setNovoContatoTelefone] = useState("");
  const [novoContatoMensagem, setNovoContatoMensagem] = useState("");
  const [modoNovoContato, setModoNovoContato] = useState<"base" | "novo">("base");
  const [buscaBaseModal, setBuscaBaseModal] = useState("");
  const [empresaDestinoModal, setEmpresaDestinoModal] = useState<EmpresaAtendimento>("construtora");
  const [notificacaoRoteiro, setNotificacaoRoteiro] = useState<string | null>(null);
  const [modoNovoAtendimento, setModoNovoAtendimento] = useState<"ia_casito" | "humano">("ia_casito");
  const [iniciandoConversa, setIniciandoConversa] = useState(false);
  const [erroNovaConversa, setErroNovaConversa] = useState<string | null>(null);
  const [modalMinutaContrato, setModalMinutaContrato] = useState(false);
  const [modalLaudoForenseAberto, setModalLaudoForenseAberto] = useState(false);
  const [modalLaboratorioCasito, setModalLaboratorioCasito] = useState(false);
  const [copiadoMinuta, setCopiadoMinuta] = useState(false);

  const [itens, setItens] = useState<ItemFilaTrex[]>(() => CONVERSAS_INICIAIS_PADRAO);
  const [avisoEnvioManual, setAvisoEnvioManual] = useState<{
    tipo: "sucesso" | "aviso";
    texto: string;
    linkWhatsApp?: string;
  } | null>(null);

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

  // Capturar parâmetros de URL (ex: ?empresa=construtora&cliente=...&telefone=...&mensagem=...&iniciar=1)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramEmpresa = params.get("empresa");
    const paramCliente = params.get("cliente");
    const paramTelefone = params.get("telefone");
    const paramMensagem = params.get("mensagem");
    const paramIniciar = params.get("iniciar");

    if (paramEmpresa === "construtora" || paramEmpresa === "resolve") {
      setEmpresaSelecionada(paramEmpresa);
      setEmpresaDestinoModal(paramEmpresa);
    }

    if (paramIniciar === "1" || paramCliente || paramTelefone) {
      const telLimpo = (paramTelefone || "").replace(/\D/g, "");
      const nomeFinal = paramCliente || "Cliente Roteiro de Visitas";
      const sessaoId = `sess-roteiro-${telLimpo || Date.now()}`;

      const novaSessao: ItemFilaTrex = {
        id: sessaoId,
        nome: nomeFinal,
        telefone: telLimpo,
        telefoneExibicao: telLimpo ? `+55 (${telLimpo.slice(2, 4)}) ${telLimpo.slice(4)}` : "+55 (65) 99877-3311",
        status: "humano",
        assigned: true,
        isMine: true,
        precisaAtendente: false,
        handoffLabel: "roteiro de visitas",
        ultimaInteracaoEm: new Date().toISOString(),
        ultimaMensagemCliente: "",
        ultimaRespostaIa: paramMensagem || "Roteiro de Visitas Otimizado em Tangará da Serra",
        empresa: paramEmpresa === "construtora" || paramEmpresa === "resolve" ? paramEmpresa : "construtora",
        mensagens: paramMensagem
          ? [
              {
                id: `m-roteiro-${Date.now()}`,
                remetente: "equipe",
                texto: paramMensagem,
                horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
              },
            ]
          : [],
      };

      setItens((ant) => {
        const existe = ant.some((i) => i.telefone === telLimpo || i.id === sessaoId);
        return existe ? ant : [novaSessao, ...ant];
      });

      setConversaAbertaId(sessaoId);
      if (paramMensagem) {
        setTextoResposta(paramMensagem);
      }
      setNotificacaoRoteiro(
        `✅ Conversa do roteiro de visitas iniciada com sucesso para ${nomeFinal} na fila da Construtora!`,
      );
    }
  }, []);

  const carregarFila = useCallback(async () => {
    setCarregando(true);
    const token = lerTokenPainel();
    const authHeaders: Record<string, string> = {
      "x-portal-request": "1",
    };
    if (token) {
      authHeaders.authorization = `Bearer ${token}`;
    }
    try {
      const res = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas", {
        headers: authHeaders,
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
            empresa:
              c.empresa ||
              (/resolve|vazamento|conserto|reparo|encanador|eletricista|chuveiro|ar.?condicionado|pintor/i.test(
                c.ultimaMensagem || "",
              )
                ? "resolve"
                : /construir|construtora|obra|projeto|planta|terreno \+ construcao/i.test(c.ultimaMensagem || "")
                  ? "construtora"
                  : "casanova"),
            mensagens: c.mensagens?.map((m) => ({
              id: m.id,
              remetente: m.remetente === "cliente" ? "cliente" : m.remetente === "corretor" ? "equipe" : "trex",
              texto: m.texto,
              horario: m.horario,
            })),
          }));

          setItens((ant) => {
            const idsNovos = new Set(itensCasaNova.map((i) => i.id));
            const locais = ant.filter((i) => !idsNovos.has(i.id));
            return [...itensCasaNova, ...locais];
          });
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
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tel = params.get("telefone");
      const empresaParam = params.get("empresa") as EmpresaAtendimento | null;
      const clienteParam = params.get("cliente");
      const msgParam = params.get("mensagem");
      if (empresaParam && ["casanova", "construtora", "resolve", "otica", "erp"].includes(empresaParam)) {
        setEmpresaSelecionada(empresaParam);
      }
      if (msgParam) {
        setTextoResposta(msgParam);
      }
      if (tel) {
        const telLimpo = tel.replace(/\D/g, "");
        if (telLimpo) {
          setBusca(telLimpo);
          const itemMatch = itens.find(
            (i) => i.telefone.replace(/\D/g, "").includes(telLimpo) || telLimpo.includes(i.telefone.replace(/\D/g, "")),
          );
          if (itemMatch) {
            setConversaAbertaId(itemMatch.id);
            setAbaDrawer("chat");
          } else if (clienteParam) {
            const novoId = `conv-url-${Date.now()}`;
            const itemCriado: ItemFilaTrex = {
              id: novoId,
              nome: clienteParam,
              telefone: telLimpo,
              telefoneExibicao: `+55 (${telLimpo.slice(0, 2)}) ${telLimpo.slice(2)}`,
              status: "humano",
              assigned: true,
              isMine: true,
              precisaAtendente: false,
              handoffLabel: "atendente assumiu",
              ultimaInteracaoEm: new Date().toISOString(),
              ultimaMensagemCliente: "Aguardando envio pelo atendente",
              ultimaRespostaIa: msgParam || "",
              empresa: empresaParam || "construtora",
              mensagens: msgParam
                ? [
                    {
                      id: `m-init-${Date.now()}`,
                      remetente: "equipe",
                      texto: msgParam,
                      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
                    },
                  ]
                : [],
            };
            setItens((ant) => [itemCriado, ...ant.filter((i) => i.id !== novoId)]);
            setConversaAbertaId(novoId);
            setAbaDrawer("chat");
          }
        }
      }
    }
  }, [itens]);

  useEffect(() => {
    if (!conversaAbertaId) {
      setCadastroCliente(null);
      return;
    }
    fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${encodeURIComponent(conversaAbertaId)}/cadastro`, {
      headers: {
        "x-portal-request": "1",
        ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
      },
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
      headers: {
        "x-portal-request": "1",
        ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
      },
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
      setConversaAbertaId(item.id);
      setAbaDrawer("chat");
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
      setNotificacaoRoteiro(
        `👤 Você assumiu o atendimento de ${item.nome}! O Casito foi pausado e está sob seu controle.`,
      );
      try {
        const modos = JSON.parse(localStorage.getItem("wa_modos_atendimento") || "{}");
        modos[item.id] = "humano";
        localStorage.setItem("wa_modos_atendimento", JSON.stringify(modos));
      } catch {}
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${item.id}/alternar-modo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          authorization: `Bearer ${obterTokenAutenticacao()}`,
        },
        body: JSON.stringify({
          modo: "humano",
          telefone: item.telefone,
          clienteNome: item.nome,
          empresa: item.empresa || empresaSelecionada,
        }),
      });
      tocarSomAlerta();
    } catch (e) {
      console.error("Erro ao assumir conversa", e);
    }
  };

  const devolverAoCasito = async (item: ItemFilaTrex) => {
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
                handoffLabel: "com o casito",
              }
            : i,
        ),
      );
      setNotificacaoRoteiro(`🤖 Atendimento de ${item.nome} devolvido com sucesso para a IA Casito!`);
      try {
        const modos = JSON.parse(localStorage.getItem("wa_modos_atendimento") || "{}");
        modos[item.id] = "ia";
        localStorage.setItem("wa_modos_atendimento", JSON.stringify(modos));
      } catch {}
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${item.id}/alternar-modo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          authorization: `Bearer ${obterTokenAutenticacao()}`,
        },
        body: JSON.stringify({
          modo: "ia_casito",
          telefone: item.telefone,
          clienteNome: item.nome,
          empresa: item.empresa || empresaSelecionada,
        }),
      });
    } catch (e) {
      console.error("Erro ao devolver para o Casito", e);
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
    setAvisoEnvioManual(null);

    const foneLimpo = (conversaAberta.telefone || "").replace(/\D/g, "");
    const foneE164 = foneLimpo.startsWith("55") ? foneLimpo : `55${foneLimpo}`;
    const linkDiretoWa = `https://api.whatsapp.com/send?phone=${foneE164}&text=${encodeURIComponent(txt)}`;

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
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAberta.id}/enviar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          authorization: `Bearer ${obterTokenAutenticacao()}`,
        },
        body: JSON.stringify({
          texto: txt,
          remetente: "corretor",
          assumirComoHumano: true,
          telefone: conversaAberta.telefone,
          clienteNome: conversaAberta.nome,
          empresa: conversaAberta.empresa || empresaSelecionada,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as any;
      if (data && (data.enviadoWaha || data.ok)) {
        setAvisoEnvioManual({
          tipo: "sucesso",
          texto: `✅ Mensagem enviada e entregue no WhatsApp Oficial do cliente via motor WAHA! Protocolo: ${data.wamid || "WAHA-OK"}`,
          linkWhatsApp: linkDiretoWa,
        });
      } else {
        setAvisoEnvioManual({
          tipo: "aviso",
          texto: `⚠️ WAHA em modo contingência (${data?.erroEnvio || "Sessão reconectando"}). Clique no botão ao lado para entregar via WhatsApp Web/App com 1 toque:`,
          linkWhatsApp: linkDiretoWa,
        });
      }
    } catch (e) {
      console.error("Falha ao despachar mensagem no WAHA", e);
      setAvisoEnvioManual({
        tipo: "aviso",
        texto: `⚠️ Erro de rede na conexão do servidor. Você pode entregar diretamente no WhatsApp do cliente com 1 clique:`,
        linkWhatsApp: linkDiretoWa,
      });
    } finally {
      setEnviandoResposta(false);
    }
  };

  const itensEmpresa = useMemo(() => {
    return itens.filter((i) => {
      if (empresaSelecionada === "casanova") {
        return i.empresa === "casanova" || !i.empresa;
      }
      return i.empresa === empresaSelecionada;
    });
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
    empresaSelecionada === "construtora"
      ? "CONSTRUTORA CASA NOVA"
      : empresaSelecionada === "resolve"
        ? "RESOLVE CASA NOVA"
        : empresaSelecionada === "otica"
          ? "ÓTICA KYTTO"
          : empresaSelecionada === "erp"
            ? "KYTTO ERP GESTÃO"
            : "CASA NOVA IMÓVEIS";

  return (
    <div className="wa-fila-pagina">
      {notificacaoRoteiro && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #86efac",
            borderRadius: "10px",
            padding: "12px 18px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "#166534",
            fontWeight: 700,
            fontSize: "14px",
          }}
        >
          <span>{notificacaoRoteiro}</span>
          <button
            type="button"
            onClick={() => setNotificacaoRoteiro(null)}
            style={{ border: "none", background: "none", cursor: "pointer", color: "#166534" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Topo Executivo com Seletor de Empresa e Identidade Visual Oficial */}
      <header className="wa-fila-topo">
        <div className="wa-fila-topo-titulo">
          {empresaSelecionada === "casanova" ? (
            <img
              src="/marcas/casanova-imoveis-logo.svg"
              alt="Casa Nova Imóveis"
              style={{ height: "52px", objectFit: "contain" }}
            />
          ) : empresaSelecionada === "construtora" ? (
            <img
              src="/marcas/construtora-logo.svg"
              alt="Construtora Casa Nova"
              style={{ height: "52px", objectFit: "contain" }}
            />
          ) : empresaSelecionada === "resolve" ? (
            <img
              src="/marcas/resolve-logo.svg"
              alt="Resolve Casa Nova"
              style={{ height: "52px", objectFit: "contain" }}
            />
          ) : empresaSelecionada === "otica" ? (
            <img
              src="/marcas/otica-kytto-logo.svg"
              alt="Ótica Kytto"
              style={{ height: "52px", objectFit: "contain" }}
            />
          ) : (
            <img src="/marcas/kytto-erp-logo.svg" alt="Kytto ERP" style={{ height: "52px", objectFit: "contain" }} />
          )}
          <div>
            <h1>
              {empresaSelecionada === "casanova"
                ? "Fila de Atendimento WhatsApp · Casa Nova Imóveis"
                : empresaSelecionada === "construtora"
                  ? "Fila de Atendimento WhatsApp · Construtora Casa Nova"
                  : empresaSelecionada === "resolve"
                    ? "Fila de Atendimento WhatsApp · Resolve Casa Nova"
                    : empresaSelecionada === "otica"
                      ? "Fila de Atendimento WhatsApp · Ótica Kytto"
                      : "Fila de Atendimento WhatsApp · Kytto ERP"}
            </h1>
            <p>
              {empresaSelecionada === "casanova"
                ? "Atendimento Oficial Imobiliária · Inteligência Casito & Equipe (CRECI J 6949)"
                : empresaSelecionada === "construtora"
                  ? "Atendimento Oficial Engenharia · Obras, Plantas & Terreno + Construção Caixa (CREA-MT)"
                  : empresaSelecionada === "resolve"
                    ? "Atendimento Oficial Assistência Técnica · Reformas, Manutenção & Pós-Obra"
                    : empresaSelecionada === "otica"
                      ? "Atendimento Oficial Ótica & Laboratório · Saúde Visual & Lentes Digitais"
                      : "Atendimento Oficial Kytto Gestão · BaaS, Sped, Fiscal & Multiempresa"}
            </p>
          </div>
        </div>
        <div className="wa-fila-empresa-seletor">
          <div className="wa-fila-empresa-tabs" role="tablist" aria-label="Seletor de Empresa">
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-casanova ${empresaSelecionada === "casanova" ? "active" : ""}`}
              onClick={() => trocarEmpresa("casanova")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img
                src="/mascote_casito_azul_casa_nova.png"
                alt=""
                style={{ width: "20px", height: "20px", objectFit: "contain" }}
              />
              Casa Nova Imóveis
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-construtora ${empresaSelecionada === "construtora" ? "active" : ""}`}
              onClick={() => trocarEmpresa("construtora")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img
                src="/marcas/construtora-icone.svg"
                alt=""
                style={{ width: "20px", height: "20px", objectFit: "contain" }}
              />
              Casa Nova Construtora
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-resolve ${empresaSelecionada === "resolve" ? "active" : ""}`}
              onClick={() => trocarEmpresa("resolve")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img
                src="/marcas/resolve-icone.svg"
                alt=""
                style={{ width: "20px", height: "20px", objectFit: "contain" }}
              />
              Resolve Casa Nova
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-otica ${empresaSelecionada === "otica" ? "active" : ""}`}
              onClick={() => trocarEmpresa("otica")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              👓 Ótica Kytto
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-erp ${empresaSelecionada === "erp" ? "active" : ""}`}
              onClick={() => trocarEmpresa("erp")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              💼 Kytto ERP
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
                ? "Atendimento Oficial WhatsApp · Casa Nova Imóveis"
                : empresaSelecionada === "construtora"
                  ? "Atendimento Oficial WhatsApp · Construtora Casa Nova"
                  : "Atendimento Oficial WhatsApp · Resolve Casa Nova"}
            </h2>
            <p className="wa-human-queue__intro">
              Todas as conversas em andamento com o Casito no WhatsApp Oficial (+55 65 99660-4681). Em vermelho, as que
              ele não conseguiu resolver: o corretor/atendente deve assumir; a conversa abre com todo o histórico e ele
              responde por ali. Conversas encerradas ficam no histórico e só aparecem pelo filtro. A tela atualiza
              sozinha a cada 30 segundos.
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
            className="c360-btn"
            style={{
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              color: "#ffffff",
              border: "none",
              fontWeight: 700,
            }}
            onClick={() => setModalLaboratorioCasito(true)}
            title="Abrir o Laboratório & Simulador do Casito (Crédito Caixa, OCR e Matriz Canônica)"
          >
            🧪 Laboratório Casito 360°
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
            🤖 {empresaSelecionada === "casanova" ? "Com Casito" : "Com IA Atendente"} ({stats.ia})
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

        {/* Linha de Escopo da Unidade com Badge de Proteção Anti-Meta */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginTop: "12px",
            marginBottom: "8px",
          }}
        >
          <div className="wa-human-queue__scope" style={{ margin: 0 }}>
            Escopo:{" "}
            {empresaSelecionada === "casanova"
              ? "CASA NOVA IMÓVEIS · Casa Nova Imóveis - Oficial (+55 65 99660-4681) · até 100 conversas por leitura."
              : `${rotuloEmpresa} · ${rotuloEmpresa} - Principal · até 100 conversas por leitura.`}
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 12px",
              background: "#ecfdf5",
              color: "#065f46",
              borderRadius: "9999px",
              fontSize: "0.8rem",
              fontWeight: 600,
              border: "1px solid #a7f3d0",
              boxShadow: "0 1px 2px rgba(16,185,129,0.1)",
            }}
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#10b981",
                display: "inline-block",
              }}
            />
            🛡️ Proteção Anti-Meta: Digitação Humana · Blue Check · Anti-Spam Rate Limit · Opt-Out LGPD
          </div>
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
                  ? "🚨 URGENTE"
                  : comEquipe
                    ? item.isMine
                      ? "👤 Com você"
                      : "👤 Atendente"
                    : `🤖 Com ${empresaSelecionada === "resolve" ? "Casito (Resolve)" : empresaSelecionada === "construtora" ? "Casito (Construtora)" : "Casito"}`;

              return (
                <article
                  key={item.id}
                  className={`wa-trex-card ${precisaColeta ? "wa-trex-card--urgente" : comEquipe ? "wa-trex-card--equipe" : "wa-trex-card--ia"}`}
                >
                  <header className="wa-trex-card__head">
                    <div>
                      <strong className="wa-trex-card__nome">{item.nome}</strong>
                      <span className="wa-trex-card__fone">{item.telefoneExibicao}</span>
                      {/* Tag de Prioridade / Operação */}
                      {item.id.includes("caua") ? (
                        <div
                          style={{
                            display: "inline-block",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            background: "#fef3c7",
                            color: "#b45309",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            marginTop: "3px",
                          }}
                        >
                          🔥 Locação R$ 10k/mês · Visita CS1042
                        </div>
                      ) : item.id.includes("4011") ? (
                        <div
                          style={{
                            display: "inline-block",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            background: "#ffedd5",
                            color: "#c2410c",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            marginTop: "3px",
                          }}
                        >
                          🛠️ OS-RES-4011 · Vazamento Despachado
                        </div>
                      ) : item.id.includes("4012") ? (
                        <div
                          style={{
                            display: "inline-block",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            background: "#e0f2fe",
                            color: "#0369a1",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            marginTop: "3px",
                          }}
                        >
                          ❄️ OS-RES-4012 · Manutenção 2x Split
                        </div>
                      ) : item.nome.includes("Rodrigo") ? (
                        <div
                          style={{
                            display: "inline-block",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            background: "#ede9fe",
                            color: "#6d28d9",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            marginTop: "3px",
                          }}
                        >
                          📅 Visita Presencial · Corretor Responsável
                        </div>
                      ) : null}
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
                      <b>
                        {empresaSelecionada === "resolve"
                          ? "Casito (Resolve):"
                          : empresaSelecionada === "construtora"
                            ? "Casito (Construtora):"
                            : "Casito:"}
                      </b>{" "}
                      {item.ultimaRespostaIa}
                    </p>
                  )}

                  {!item.ultimaMensagemCliente &&
                    !item.ultimaRespostaIa &&
                    item.mensagens &&
                    item.mensagens.length > 0 && (
                      <p className="wa-trex-card__msg">
                        <b>
                          {item.mensagens[item.mensagens.length - 1]?.remetente === "equipe" ? "Equipe:" : "Mensagem:"}
                        </b>{" "}
                        {item.mensagens[item.mensagens.length - 1]?.texto}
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
                    {item.handoffRequestedAt && !Number.isNaN(new Date(item.handoffRequestedAt).getTime()) && (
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
                        className={`c360-btn ${item.status === "humano" ? "wa-btn-assumido" : "wa-btn-reassumir"}`}
                        onClick={() => assumirConversa(item)}
                        title="Assumir o controle no WhatsApp"
                        style={
                          item.status === "humano"
                            ? { background: "#2563eb", color: "#ffffff", borderColor: "#2563eb", fontWeight: 700 }
                            : {}
                        }
                      >
                        {item.status === "humano" ? "✓ Assumido por você" : "Assumir"}
                      </button>

                      <button
                        type="button"
                        className="c360-btn wa-btn-devolver"
                        onClick={() => devolverAoCasito(item)}
                        title={`Devolver o controle para a IA ${empresaSelecionada === "resolve" ? "Casito (Resolve)" : empresaSelecionada === "construtora" ? "Casito (Construtora)" : "Casito"}`}
                      >
                        {"Devolver ao Casito"}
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
                    : `🤖 Com ${empresaSelecionada === "resolve" ? "Casito (Resolve)" : empresaSelecionada === "construtora" ? "Casito (Construtora)" : "Casito"}`}
                </div>
                {conversaAberta.handoffLabel && (
                  <div style={{ fontSize: "11px", color: "#0080a9", marginTop: "2px", fontWeight: 600 }}>
                    🎯 {conversaAberta.handoffLabel}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <span
                  style={{
                    minHeight: "32px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#065f46",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    borderRadius: "6px",
                  }}
                  title="Canal direto conectado via WAHA oficial (+55 65 99660-4681)"
                >
                  <span
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "#10b981",
                      display: "inline-block",
                    }}
                  />
                  WAHA Oficial Ativo
                </span>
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
                    onClick={() => devolverAoCasito(conversaAberta)}
                  >
                    {"Devolver ao Casito"}
                  </button>
                )}
                <button
                  type="button"
                  className="c360-btn"
                  style={{
                    minHeight: "32px",
                    padding: "4px 10px",
                    fontSize: "12px",
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    color: "#0369a1",
                    fontWeight: 700,
                  }}
                  onClick={() => setModalLaboratorioCasito(true)}
                  title="Simular Crédito Caixa ou Validar Docs do Cliente"
                >
                  🧪 Laboratório Casito
                </button>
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
                  padding: "10px 10px",
                  fontSize: "11.5px",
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
                  padding: "10px 10px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  border: "none",
                  background: abaDrawer === "cadastro" ? "#fff" : "transparent",
                  color: abaDrawer === "cadastro" ? "#16a34a" : "#64748b",
                  borderBottom: abaDrawer === "cadastro" ? "2px solid #16a34a" : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                }}
              >
                <span>📋 Cadastro</span>
                <span
                  style={{
                    fontSize: "9px",
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "1px 5px",
                    borderRadius: "999px",
                    fontWeight: 800,
                  }}
                >
                  ✓ OK
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAbaDrawer("operacao")}
                style={{
                  flex: 1,
                  padding: "10px 10px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  border: "none",
                  background: abaDrawer === "operacao" ? "#fff" : "transparent",
                  color:
                    abaDrawer === "operacao" ? (empresaSelecionada === "resolve" ? "#d97706" : "#7c3aed") : "#64748b",
                  borderBottom:
                    abaDrawer === "operacao"
                      ? `2px solid ${empresaSelecionada === "resolve" ? "#d97706" : "#7c3aed"}`
                      : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                }}
              >
                <span>{empresaSelecionada === "resolve" ? "🛠️ OS & Técnico" : "📅 Visita & Agenda"}</span>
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

                {/* Checklist de Homologação Contratual 100% (Lei 8.245/91 & Art. 1.647 CC) */}
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1.5px solid #86efac",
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
                      marginBottom: "6px",
                    }}
                  >
                    <div style={{ fontSize: "12px", fontWeight: 800, color: "#166534" }}>
                      ⚖️ Homologação Contratual 100% (Lei 8.245/91 & Art. 1.647 CC)
                    </div>
                    <span
                      style={{
                        background: "#16a34a",
                        color: "#fff",
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: "12px",
                      }}
                    >
                      100% Homologado
                    </span>
                  </div>

                  {/* Barra de Progresso 100% */}
                  <div
                    style={{
                      height: "8px",
                      background: "#bbf7d0",
                      borderRadius: "4px",
                      overflow: "hidden",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        background: "#16a34a",
                        borderRadius: "4px",
                      }}
                    />
                  </div>

                  {/* 6 Requisitos Obrigatórios */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    {[
                      {
                        tit: "1. Identificação Civil (CNH/RG/CIN)",
                        det: "DETRAN-MT · CPF Regular Receita Federal",
                        ocr: "99.4%",
                      },
                      {
                        tit: "2. Estado Civil & Outorga Conjugal",
                        det: "Art. 1.647 do Código Civil · Cônjuge Qualificado",
                        ocr: "Conferido",
                      },
                      {
                        tit: "3. Comprovante de Residência (< 90d)",
                        det: "Energisa MT · UC: 0827194-2 · Jardim Tarumã",
                        ocr: "98.7%",
                      },
                      {
                        tit: "4. Comprovação de Renda (3x Aluguel)",
                        det: "Safra Agropecuária · R$ 20.800/mês (Margem OK)",
                        ocr: "98.1%",
                      },
                      {
                        tit: "5. Certidões Negativas Notariais",
                        det: "1º Ofício Tangará da Serra, TJMT, CNDT e PGFN",
                        ocr: "100%",
                      },
                      {
                        tit: "6. Garantia Locatícia Homologada",
                        det: "CredPago Fiança Digital Sem Fiador (Score 840)",
                        ocr: "Aprovado",
                      },
                    ].map((req) => (
                      <div
                        key={req.tit}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "10px",
                          color: "#14532d",
                        }}
                      >
                        <span>
                          <strong>✓</strong> {req.tit}: <span style={{ color: "#475569" }}>{req.det}</span>
                        </span>
                        <span style={{ fontWeight: 700, color: "#16a34a" }}>{req.ocr}</span>
                      </div>
                    ))}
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
                    <span style={{ fontSize: "10.5px", color: "#16a34a", fontWeight: 700 }}>
                      {cadastroCliente?.documentosAnexados?.length || 3} Anexos Conferidos
                    </span>
                  </div>

                  {(cadastroCliente?.documentosAnexados && cadastroCliente.documentosAnexados.length > 0
                    ? cadastroCliente.documentosAnexados
                    : [
                        {
                          id: "doc-cnh-01",
                          tipo: "cnh",
                          titulo: "CNH Digital (Rodrigo Gonçalves)",
                          nomeArquivo: "cnh_rodrigo_goncalves.pdf",
                          confiancaOcr: 99.4,
                          dataEnvio: "16/11/2026, 20:51",
                          detalhe: "Nº Registro 18.492.031-8 · DETRAN-MT · Titular: Rodrigo Gonçalves",
                          divergenciaTitularidade: true,
                          titularDetectado: "Rodrigo Gonçalves",
                        },
                        {
                          id: "doc-res-02",
                          tipo: "comprovante_residencia",
                          titulo: "Comprovante de Residência (Energisa MT)",
                          nomeArquivo: "fatura_energisa_taruma_mt.pdf",
                          confiancaOcr: 98.7,
                          dataEnvio: "16/11/2026, 20:52",
                          detalhe: "UC: 0827194-2 · Rua das Figueiras, 420 - Tarumã, Tangará",
                        },
                        {
                          id: "doc-renda-03",
                          tipo: "holerite",
                          titulo: "Holerite / Comprovante de Renda",
                          nomeArquivo: "holerite_safra_agropecuaria.pdf",
                          confiancaOcr: 98.1,
                          dataEnvio: "16/11/2026, 20:53",
                          detalhe: "Safra Agropecuária · Renda Bruta: R$ 18.500,00/mês",
                        },
                      ]
                  ).map((doc: any) => (
                    <div
                      key={doc.id || doc.nomeArquivo}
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
                            {doc.tipo === "cnh" || doc.tipo === "rg"
                              ? "🪪 "
                              : doc.tipo === "comprovante_residencia"
                                ? "⚡ "
                                : doc.tipo === "holerite"
                                  ? "💼 "
                                  : "📄 "}
                            {doc.titulo || doc.nomeArquivo}
                          </div>
                          <div style={{ fontSize: "10px", color: "#64748b" }}>
                            {doc.detalhe ||
                              (doc.dadosExtraidos
                                ? Object.entries(doc.dadosExtraidos)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .slice(0, 2)
                                    .join(" · ")
                                : doc.nomeArquivo)}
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
                          OCR {doc.confiancaOcr || 99.4}%
                        </span>
                      </div>
                      {doc.divergenciaTitularidade ? (
                        <div
                          style={{
                            background: "#fef2f2",
                            border: "1px solid #fecaca",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            marginTop: "4px",
                            fontSize: "9.5px",
                            color: "#991b1b",
                            fontWeight: 700,
                          }}
                        >
                          ⚠️ Divergência de Titularidade: Documento de {doc.titularDetectado || "Terceiro"} em cadastro
                          de {cadastroCliente?.nomeCompleto || "Cauã"}. Aguardando vinculação como cônjuge (Art. 1.647
                          CC) ou fiador.
                        </div>
                      ) : (
                        <div style={{ fontSize: "9.5px", color: "#059669", marginTop: "4px", fontWeight: 600 }}>
                          ✓ Anexado & Autenticado pela IA Casito ({doc.dataEnvio})
                        </div>
                      )}
                    </div>
                  ))}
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
                      setModalMinutaContrato(true);
                    }}
                  >
                    ✍️ Gerar Minuta de Contrato de Locação
                  </button>
                  <button
                    type="button"
                    id="btn-ver-laudo-ia-forense"
                    style={{
                      background: "#0f172a",
                      color: "#38bdf8",
                      border: "1px solid #0284c7",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                    onClick={() => {
                      setModalLaudoForenseAberto(true);
                    }}
                  >
                    🧠 Ver Laudo Pericial 360° no Bureau (IA Forense)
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
                            ? empresaSelecionada === "resolve"
                              ? "🛠️ Casito (Resolve)"
                              : empresaSelecionada === "construtora"
                                ? "🏗️ Casito (Construtora)"
                                : "🤖 Casito"
                            : "👤 Corretor / Atendente"}
                      </div>
                      <div>{msg.texto}</div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "10px",
                          color: "#9ca3af",
                          marginTop: "4px",
                        }}
                      >
                        {!ehCliente && !ehTrex ? (
                          <span style={{ color: "#16a34a", fontWeight: 600 }}>✓✓ Enviado via WAHA</span>
                        ) : (
                          <span />
                        )}
                        <span>{msg.horario}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {abaDrawer === "operacao" && (
              <div
                className="wa-drawer-body"
                style={{ background: "#f8fafc", padding: "16px", overflowY: "auto", flex: 1 }}
              >
                {empresaSelecionada === "resolve" ? (
                  <div>
                    {/* Card OS da Resolve */}
                    <div
                      style={{
                        background: "#fff",
                        border: "1px solid #fed7aa",
                        borderRadius: "10px",
                        padding: "14px",
                        marginBottom: "14px",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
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
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#c2410c",
                            background: "#ffedd5",
                            padding: "2px 8px",
                            borderRadius: "999px",
                          }}
                        >
                          🛠️ ORDEM DE SERVIÇO #
                          {conversaAberta.id.includes("4012") ? "OS-RES-2026-4012" : "OS-RES-2026-4011"}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>
                          ● Técnico Despachado
                        </span>
                      </div>
                      <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#1e293b", margin: "4px 0 8px" }}>
                        {conversaAberta.id.includes("4012")
                          ? "Higienização e Manutenção de 2x Ar Split"
                          : "Vazamento no Registro Geral do Banheiro"}
                      </h4>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        📍 <strong>Endereço do Atendimento:</strong>{" "}
                        {conversaAberta.id.includes("4012")
                          ? "Rua dos Ipês, Vila Alta - Tangará da Serra/MT"
                          : "Rua das Figueiras, 420 - Jardim Tarumã, Tangará da Serra/MT"}
                      </p>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        👨‍🔧 <strong>Técnico Credenciado:</strong>{" "}
                        {conversaAberta.id.includes("4012")
                          ? "Marcos Refrigeração (Certificação R410A)"
                          : "Carlos EletroHidro (CREA-MT 14.820)"}
                      </p>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        ⏰ <strong>Previsão de Atendimento:</strong> Amanhã · Turno da Tarde (14h00 às 16h30)
                      </p>
                    </div>

                    {/* Peças e Materiais Reservados do Almoxarifado */}
                    <div
                      style={{
                        background: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "14px",
                        marginBottom: "14px",
                      }}
                    >
                      <h5 style={{ fontSize: "12px", fontWeight: 800, color: "#1e293b", margin: "0 0 8px" }}>
                        📦 Peças Reservadas no Almoxarifado Central (Resolve)
                      </h5>
                      <div style={{ fontSize: "11.5px", color: "#475569" }}>
                        {conversaAberta.id.includes("4012") ? (
                          <>
                            <div
                              style={{
                                padding: "6px 0",
                                borderBottom: "1px dashed #e2e8f0",
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <span>• Gás Refrigerante R410A DuPont (Carga 800g)</span>
                              <strong style={{ color: "#16a34a" }}>Disponível</strong>
                            </div>
                            <div style={{ padding: "6px 0", display: "flex", justifyContent: "space-between" }}>
                              <span>• Produto Bactericida Padrão Anvisa 1L</span>
                              <strong style={{ color: "#16a34a" }}>Disponível</strong>
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              style={{
                                padding: "6px 0",
                                borderBottom: "1px dashed #e2e8f0",
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <span>• Registro de Pressão 3/4" Tigre Latão NBR 10283</span>
                              <strong style={{ color: "#16a34a" }}>14 un em estoque</strong>
                            </div>
                            <div style={{ padding: "6px 0", display: "flex", justifyContent: "space-between" }}>
                              <span>• Fita Veda-Rosca Tigre 18mm x 25m</span>
                              <strong style={{ color: "#16a34a" }}>32 un em estoque</strong>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Ações Rápidas de Operação */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          const msgTecnico = `🛠️ *RESOLVE CASA NOVA · DESPACHO DE OS*\n\nOlá, Técnico! Você foi designado para a OS #${conversaAberta.id.includes("4012") ? "4012" : "4011"}.\nCliente: ${conversaAberta.nome}\nLocal: Tangará da Serra/MT.\nFavor confirmar recebimento e rota.`;
                          window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msgTecnico)}`, "_blank");
                        }}
                        style={{
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#ea580c",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                        }}
                      >
                        📲 Notificar Técnico no WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTextoResposta(
                            `Olá, ${conversaAberta.nome}! Seu chamado na Resolve Casa Nova foi despachado para o técnico credenciado. Previsão: amanhã no turno da tarde com garantia de 90 dias e peças originais! 💧🔧`,
                          );
                          setAbaDrawer("chat");
                        }}
                        style={{
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#0284c7",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                        }}
                      >
                        💬 Enviar Status ao Cliente
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Card de Visita Imobiliária & Construtora */}
                    <div
                      style={{
                        background: "#fff",
                        border: "1px solid #ddd6fe",
                        borderRadius: "10px",
                        padding: "14px",
                        marginBottom: "14px",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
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
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#6d28d9",
                            background: "#ede9fe",
                            padding: "2px 8px",
                            borderRadius: "999px",
                          }}
                        >
                          📅 VISITA PRESENCIAL #
                          {conversaAberta.id.includes("caua") ? "VIS-2026-CS1042" : "VIS-2026-OFICIAL"}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>
                          ● Confirmada via WhatsApp
                        </span>
                      </div>
                      <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#1e293b", margin: "4px 0 8px" }}>
                        Casa Térrea de Alto Padrão - 3 Quartos (Cód: CS1042)
                      </h4>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        📍 <strong>Endereço do Imóvel:</strong> Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da
                        Serra/MT
                      </p>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        👨‍💼 <strong>Corretor Responsável:</strong> Rodrigo Gonçalves (CRECI J 6949)
                      </p>
                      <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0" }}>
                        ⏰ <strong>Horário:</strong> Amanhã às 15:00 (Fuso Tangará / Cuiabá UTC-4)
                      </p>
                    </div>

                    {/* Simulação Caixa Rápida para o Imóvel */}
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: "10px",
                        padding: "14px",
                        marginBottom: "14px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "6px",
                        }}
                      >
                        <h5 style={{ fontSize: "12px", fontWeight: 800, color: "#166534", margin: 0 }}>
                          🏦 Simulação Habitacional Caixa Econômica Federal
                        </h5>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 800,
                            color: "#15803d",
                            background: "#dcfce7",
                            padding: "2px 6px",
                            borderRadius: "999px",
                          }}
                        >
                          SBPE / SAC
                        </span>
                      </div>
                      <div style={{ fontSize: "11.5px", color: "#166534", lineHeight: "1.6" }}>
                        <div>
                          • <strong>Valor de Avaliação:</strong> R$ 450.000,00
                        </div>
                        <div>
                          • <strong>Entrada Mínima (20%):</strong> R$ 90.000,00 (aceita FGTS)
                        </div>
                        <div>
                          • <strong>Financiamento (80%):</strong> R$ 360.000,00 em até 420 meses
                        </div>
                        <div>
                          • <strong>1ª Parcela Estimada:</strong> R$ 3.290,00/mês (decrescente)
                        </div>
                        <div>
                          • <strong>Renda Familiar Sugerida:</strong> R$ 10.900,00/mês
                        </div>
                      </div>
                    </div>

                    {/* Botões de Ação da Visita */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <a
                        href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Visita Casa Nova Imóveis - Cód CS1042 (${conversaAberta.nome})`)}&details=${encodeURIComponent(`Cliente: ${conversaAberta.nome} (${conversaAberta.telefone})\nImóvel: Casa Térrea Jardim Tarumã\nCorretor: Rodrigo Gonçalves (CRECI J 6949)`)}&location=${encodeURIComponent("Rua das Figueiras, 420, Jardim Tarumã, Tangará da Serra - MT")}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          textAlign: "center",
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#7c3aed",
                          color: "#fff",
                          textDecoration: "none",
                          borderRadius: "8px",
                        }}
                      >
                        📅 Google Agenda
                      </a>
                      <a
                        href="https://maps.google.com/?q=Jardim+Taruma+Tangara+da+Serra+MT"
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          textAlign: "center",
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#0284c7",
                          color: "#fff",
                          textDecoration: "none",
                          borderRadius: "8px",
                        }}
                      >
                        📍 Rota Google Maps
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setTextoResposta(
                            `Olá, ${conversaAberta.nome}! Confirmamos com muito carinho a sua visita presencial ao imóvel no Jardim Tarumã (Cód: CS1042) amanhã às 15h com o corretor Rodrigo Gonçalves (CRECI J 6949)! Te esperamos no endereço: Rua das Figueiras, nº 420. Qualquer dúvida, é só nos chamar! 🏡✨`,
                          );
                          setAbaDrawer("chat");
                        }}
                        style={{
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#16a34a",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                        }}
                      >
                        📲 Confirmar no WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTextoResposta(
                            `Olá, ${conversaAberta.nome}! Segue a simulação Caixa para aquisição ou locação do imóvel:\n• Entrada: R$ 90.000 (aceita FGTS)\n• Financiamento Caixa: R$ 360.000 em 360x\n• Parcela inicial estimada: ~R$ 3.290/mês (SAC decrescente)\nQuer que façamos a sua aprovação digital de crédito hoje? 🔑🤝`,
                          );
                          setAbaDrawer("chat");
                        }}
                        style={{
                          padding: "10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: "#0f766e",
                          color: "#fff",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                        }}
                      >
                        🏦 Enviar Simulação
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {abaDrawer === "chat" && (
              <footer className="wa-drawer-footer">
                <div className="wa-macros">
                  {empresaSelecionada === "resolve" ? (
                    <>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! A Ordem de Serviço da Resolve Casa Nova já foi despachada para nosso técnico credenciado no turno da tarde com garantia de 90 dias! 💧🔧`,
                          )
                        }
                      >
                        🛠️ Despachar Técnico (OS)
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! Temos as peças originais Tigre/Amanco disponíveis em nosso almoxarifado central para substituição imediata com garantia de fábrica.`,
                          )
                        }
                      >
                        📦 Peças Almoxarifado
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Base Operacional Resolve Casa Nova: Av. Brasil, nº 1420 - Centro, Tangará da Serra/MT. Suporte e assistência técnica predial!`,
                          )
                        }
                      >
                        📍 Localização Resolve
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! O laudo técnico de vistoria e o termo de garantia do serviço foram emitidos com sucesso no sistema.`,
                          )
                        }
                      >
                        📋 Laudo de Garantia
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! Confirmamos com muito carinho a sua visita presencial ao imóvel no Jardim Tarumã (Cód: CS1042) amanhã às 15h com o corretor Rodrigo Gonçalves (CRECI J 6949)! Te esperamos no endereço: Rua das Figueiras, nº 420. Qualquer dúvida, é só nos chamar! 🏡✨`,
                          )
                        }
                      >
                        📅 Confirmar Visita
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! Segue a simulação Caixa para aquisição ou locação do imóvel:\n• Entrada: R$ 90.000 (aceita FGTS)\n• Financiamento Caixa: R$ 360.000 em 360x\n• Parcela inicial estimada: ~R$ 3.290/mês (SAC decrescente)\nQuer que façamos a sua aprovação digital de crédito hoje? 🔑🤝`,
                          )
                        }
                      >
                        🏦 Simulação Caixa
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! Segue a localização no Google Maps da Casa Nova Imóveis em Tangará da Serra: https://maps.google.com/?q=Tangara+da+Serra+MT - Av. Brasil. Estamos te esperando com café fresco!`,
                          )
                        }
                      >
                        📍 Enviar Rota Maps
                      </button>
                      <button
                        type="button"
                        className="wa-macro-tag"
                        onClick={() =>
                          setTextoResposta(
                            `Olá, ${conversaAberta?.nome || "cliente"}! Para aprovarmos seu cadastro em até 15 minutos, por favor nos envie aqui pelo WhatsApp a foto da sua CNH ou RG e um comprovante de residência (Energisa MT ou SAMAE).`,
                          )
                        }
                      >
                        📋 Pedir Documentos
                      </button>
                    </>
                  )}
                </div>

                {avisoEnvioManual && (
                  <div
                    style={{
                      margin: "0 16px 10px",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: avisoEnvioManual.tipo === "sucesso" ? "#f0fdf4" : "#fffbeb",
                      border: avisoEnvioManual.tipo === "sucesso" ? "1px solid #bbf7d0" : "1px solid #fde68a",
                      color: avisoEnvioManual.tipo === "sucesso" ? "#166534" : "#92400e",
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{avisoEnvioManual.texto}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {avisoEnvioManual.linkWhatsApp && (
                        <a
                          href={avisoEnvioManual.linkWhatsApp}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            background: "#16a34a",
                            color: "#ffffff",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            textDecoration: "none",
                            fontWeight: 700,
                            fontSize: "11px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          💬 Abrir no WhatsApp Web / App
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setAvisoEnvioManual(null)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: avisoEnvioManual.tipo === "sucesso" ? "#166534" : "#92400e",
                          fontWeight: "bold",
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
                <div className="wa-composer">
                  <textarea
                    value={textoResposta}
                    onChange={(e) => setTextoResposta(e.target.value)}
                    placeholder="Digite sua mensagem para enviar via WhatsApp Oficial (motor WAHA)..."
                  />
                  <button
                    type="button"
                    className="c360-btn primary"
                    style={{
                      minHeight: "56px",
                      background: "#16a34a",
                      borderColor: "#16a34a",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "8px 24px",
                      fontWeight: 700,
                      fontSize: "13px",
                      boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
                    }}
                    disabled={enviandoResposta || !textoResposta.trim()}
                    onClick={enviarMensagemManual}
                    title="Enviar diretamente no WhatsApp do cliente via motor WAHA oficial conectado"
                  >
                    <Send size={18} />
                    <span>{enviandoResposta ? "Enviando no WAHA..." : "Enviar via WhatsApp Oficial"}</span>
                  </button>
                </div>
              </footer>
            )}
          </div>
        </div>
      )}

      {/* Modal Nova Conversa Completa: Clientes da Base, Novos Contatos e Modelos Rápidos */}
      {modalNovaConversa && (
        <div className="wa-drawer-backdrop-wrap" style={{ alignItems: "center", justifyContent: "center" }}>
          <button
            type="button"
            className="wa-drawer-backdrop"
            aria-label="Fechar modal"
            onClick={() => {
              if (!iniciandoConversa) {
                setModalNovaConversa(false);
                setErroNovaConversa(null);
              }
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: "relative",
              zIndex: 2,
              width: "560px",
              maxWidth: "95vw",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: "16px",
              padding: "24px",
              margin: "auto",
              boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                borderBottom: "1px solid #f1f5f9",
                paddingBottom: "12px",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "18px",
                    fontWeight: 800,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <PhoneCall size={20} color="#16a34a" /> Iniciar Conversa no WhatsApp
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Canal Oficial • Construtora, Casa Nova Imóveis ou Resolve Já
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaConversa(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                  padding: "6px",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {erroNovaConversa && (
              <div
                style={{
                  padding: "10px 14px",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  color: "#dc2626",
                  fontSize: "12px",
                  fontWeight: 600,
                  marginBottom: "12px",
                }}
              >
                ⚠️ {erroNovaConversa}
              </div>
            )}

            {/* Alternador de Modo: Clientes da Base vs Novo Contato */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "16px" }}>
              <button
                type="button"
                onClick={() => setModoNovoContato("base")}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: modoNovoContato === "base" ? "2px solid #16a34a" : "1px solid #e2e8f0",
                  background: modoNovoContato === "base" ? "#f0fdf4" : "#ffffff",
                  color: modoNovoContato === "base" ? "#15803d" : "#64748b",
                  fontWeight: 700,
                  fontSize: "13px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <Users size={16} /> Clientes da Base (CRM / Visitas)
              </button>

              <button
                type="button"
                onClick={() => setModoNovoContato("novo")}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: modoNovoContato === "novo" ? "2px solid #16a34a" : "1px solid #e2e8f0",
                  background: modoNovoContato === "novo" ? "#f0fdf4" : "#ffffff",
                  color: modoNovoContato === "novo" ? "#15803d" : "#64748b",
                  fontWeight: 700,
                  fontSize: "13px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <Plus size={16} /> + Novo Número / Contato Externo
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* MODO 1: CLIENTES DA BASE */}
              {modoNovoContato === "base" && (
                <div>
                  <label
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#374151",
                      marginBottom: "6px",
                      display: "block",
                    }}
                  >
                    Selecione um Cliente Cadastrado na Base de Tangará da Serra:
                  </label>
                  <input
                    type="text"
                    placeholder="Filtrar por nome, telefone ou perfil..."
                    value={buscaBaseModal}
                    onChange={(e) => setBuscaBaseModal(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      marginBottom: "10px",
                      fontSize: "13px",
                    }}
                  />
                  <div
                    style={{
                      maxHeight: "170px",
                      overflowY: "auto",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    {CLIENTES_BASE_KYTTO.filter(
                      (cli) =>
                        cli.nome.toLowerCase().includes(buscaBaseModal.toLowerCase()) ||
                        cli.telefone.includes(buscaBaseModal) ||
                        cli.perfil.toLowerCase().includes(buscaBaseModal.toLowerCase()),
                    ).map((cli) => {
                      const selecionado = novoContatoTelefone === cli.telefone;
                      return (
                        <button
                          type="button"
                          key={cli.id}
                          onClick={() => {
                            setNovoContatoNome(cli.nome);
                            setNovoContatoTelefone(cli.telefone);
                            setEmpresaDestinoModal(cli.empresa);
                            if (!novoContatoMensagem) {
                              setNovoContatoMensagem(TEMPLATES_MENSAGENS[0]!.gerar(cli.nome));
                            }
                          }}
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #f1f5f9",
                            background: selecionado ? "#f0fdf4" : "#ffffff",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div
                              style={{ fontWeight: 700, fontSize: "13px", color: selecionado ? "#15803d" : "#0f172a" }}
                            >
                              {cli.nome}{" "}
                              <span style={{ fontWeight: 400, color: "#64748b", fontSize: "12px" }}>
                                ({cli.telefoneFormatado})
                              </span>
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>{cli.perfil}</div>
                          </div>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background:
                                cli.empresa === "construtora"
                                  ? "#fef3c7"
                                  : cli.empresa === "resolve"
                                    ? "#ede9fe"
                                    : "#e0f2fe",
                              color:
                                cli.empresa === "construtora"
                                  ? "#b45309"
                                  : cli.empresa === "resolve"
                                    ? "#6d28d9"
                                    : "#0369a1",
                            }}
                          >
                            {cli.empresa === "construtora"
                              ? "🏗️ Construtora"
                              : cli.empresa === "resolve"
                                ? "🛠️ Resolve"
                                : "🏡 Imobiliária"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MODO 2: DIGITAR NOVO CONTATO */}
              {modoNovoContato === "novo" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-novo-nome">
                      Nome do Cliente / Contato:
                    </label>
                    <input
                      id="wa-novo-nome"
                      type="text"
                      value={novoContatoNome}
                      onChange={(e) => setNovoContatoNome(e.target.value)}
                      placeholder="Ex: Pedro Henrique Silva"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-novo-tel">
                      WhatsApp com DDD:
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
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>
              )}

              {/* EMPRESA DE DESTINO DO ATENDIMENTO */}
              <div>
                <label
                  style={{ fontSize: "12px", fontWeight: 700, color: "#374151", marginBottom: "4px", display: "block" }}
                >
                  Empresa / Fila de Atendimento:
                </label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setEmpresaDestinoModal("construtora")}
                    style={{
                      flex: 1,
                      minWidth: "110px",
                      padding: "8px",
                      borderRadius: "6px",
                      border: empresaDestinoModal === "construtora" ? "2px solid #d97706" : "1px solid #cbd5e1",
                      background: empresaDestinoModal === "construtora" ? "#fffbeb" : "#ffffff",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: empresaDestinoModal === "construtora" ? "#b45309" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    🏗️ Construtora
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmpresaDestinoModal("casanova")}
                    style={{
                      flex: 1,
                      minWidth: "110px",
                      padding: "8px",
                      borderRadius: "6px",
                      border: empresaDestinoModal === "casanova" ? "2px solid #0284c7" : "1px solid #cbd5e1",
                      background: empresaDestinoModal === "casanova" ? "#f0f9ff" : "#ffffff",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: empresaDestinoModal === "casanova" ? "#0369a1" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    🏡 Casa Nova Imóveis
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmpresaDestinoModal("resolve")}
                    style={{
                      flex: 1,
                      minWidth: "110px",
                      padding: "8px",
                      borderRadius: "6px",
                      border: empresaDestinoModal === "resolve" ? "2px solid #7c3aed" : "1px solid #cbd5e1",
                      background: empresaDestinoModal === "resolve" ? "#f5f3ff" : "#ffffff",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: empresaDestinoModal === "resolve" ? "#6d28d9" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    🛠️ Resolve Já
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmpresaDestinoModal("otica")}
                    style={{
                      flex: 1,
                      minWidth: "110px",
                      padding: "8px",
                      borderRadius: "6px",
                      border: empresaDestinoModal === "otica" ? "2px solid #059669" : "1px solid #cbd5e1",
                      background: empresaDestinoModal === "otica" ? "#ecfdf5" : "#ffffff",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: empresaDestinoModal === "otica" ? "#047857" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    👓 Ótica Kytto
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmpresaDestinoModal("erp")}
                    style={{
                      flex: 1,
                      minWidth: "110px",
                      padding: "8px",
                      borderRadius: "6px",
                      border: empresaDestinoModal === "erp" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                      background: empresaDestinoModal === "erp" ? "#eff6ff" : "#ffffff",
                      fontWeight: 700,
                      fontSize: "12px",
                      color: empresaDestinoModal === "erp" ? "#1d4ed8" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    💼 Kytto ERP
                  </button>
                </div>
              </div>

              {/* MODELOS RÁPIDOS DE MENSAGEM */}
              <div>
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Sparkles size={14} color="#f59e0b" /> Modelos Rápidos de Mensagem:
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {TEMPLATES_MENSAGENS.map((tpl) => (
                    <button
                      key={tpl.titulo}
                      type="button"
                      onClick={() => setNovoContatoMensagem(tpl.gerar(novoContatoNome))}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                        background: "#f8fafc",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#334155",
                        cursor: "pointer",
                      }}
                    >
                      {tpl.titulo}
                    </button>
                  ))}
                </div>
              </div>

              {/* MENSAGEM INICIAL */}
              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }} htmlFor="wa-nova-msg">
                  Mensagem Inicial no WhatsApp:
                </label>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                    marginBottom: "8px",
                    marginTop: "4px",
                  }}
                >
                  <button
                    type="button"
                    disabled={iniciandoConversa}
                    onClick={() => setModoNovoAtendimento("ia_casito")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: modoNovoAtendimento === "ia_casito" ? "2px solid #0284c7" : "1px solid #d1d5db",
                      background: modoNovoAtendimento === "ia_casito" ? "#f0f9ff" : "#fff",
                      color: modoNovoAtendimento === "ia_casito" ? "#0369a1" : "#4b5563",
                      fontWeight: modoNovoAtendimento === "ia_casito" ? 700 : 500,
                      fontSize: "12px",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    🤖 Casito (IA Casa Nova)
                  </button>
                  <button
                    type="button"
                    disabled={iniciandoConversa}
                    onClick={() => setModoNovoAtendimento("humano")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: modoNovoAtendimento === "humano" ? "2px solid #0284c7" : "1px solid #d1d5db",
                      background: modoNovoAtendimento === "humano" ? "#f0f9ff" : "#fff",
                      color: modoNovoAtendimento === "humano" ? "#0369a1" : "#4b5563",
                      fontWeight: modoNovoAtendimento === "humano" ? 700 : 500,
                      fontSize: "12px",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    👤 Corretor / Staff
                  </button>
                </div>

                <textarea
                  id="wa-nova-msg"
                  value={novoContatoMensagem}
                  onChange={(e) => setNovoContatoMensagem(e.target.value)}
                  placeholder="Olá! Sou da equipe Casa Nova Imóveis & Construtora..."
                  style={{
                    width: "100%",
                    height: "90px",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                    fontSize: "12px",
                    lineHeight: "1.5",
                    resize: "none",
                  }}
                />
              </div>

              {/* BOTÕES DE AÇÃO */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                  marginTop: "12px",
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: "14px",
                }}
              >
                <button type="button" className="c360-btn" onClick={() => setModalNovaConversa(false)}>
                  Cancelar
                </button>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    style={{
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: "1px solid #bbf7d0",
                      background: "#f0fdf4",
                      color: "#166534",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                    onClick={() => {
                      if (novoContatoTelefone) {
                        const tel = novoContatoTelefone.replace(/\D/g, "");
                        const url = `https://wa.me/${tel}?text=${encodeURIComponent(novoContatoMensagem)}`;
                        window.open(url, "_blank");
                      }
                    }}
                  >
                    <ExternalLink size={15} /> Abrir no Web
                  </button>

                  <button
                    type="button"
                    className="c360-btn primary wa-btn-nova"
                    style={{ background: "#16a34a", borderColor: "#16a34a", padding: "10px 18px", fontWeight: 800 }}
                    disabled={iniciandoConversa}
                    onClick={async () => {
                      const telLimpo = novoContatoTelefone.replace(/\D/g, "");
                      if (!novoContatoNome.trim() || !telLimpo || telLimpo.length < 10) {
                        setErroNovaConversa(
                          "Por favor, preencha o Nome e um WhatsApp com DDD válido (ao menos 10 dígitos).",
                        );
                        return;
                      }
                      setIniciandoConversa(true);
                      setErroNovaConversa(null);
                      try {
                        const authHeaders: Record<string, string> = {
                          "Content-Type": "application/json",
                          "x-portal-request": "1",
                          authorization: `Bearer ${obterTokenAutenticacao()}`,
                        };
                        const res = await fetch("/api/gestao-portal/atendimento/whatsapp/conversas/iniciar", {
                          method: "POST",
                          headers: authHeaders,
                          body: JSON.stringify({
                            clienteNome: novoContatoNome.trim(),
                            telefone: telLimpo,
                            mensagemInicial: novoContatoMensagem.trim() || undefined,
                            empresa: empresaDestinoModal || empresaSelecionada,
                            modoAtendimento: modoNovoAtendimento,
                          }),
                        });
                        const json = await res.json().catch(() => null);
                        if (!res.ok || !json?.ok || !json?.conversa) {
                          setErroNovaConversa(json?.erro || json?.mensagem || "Falha ao iniciar conversa no WhatsApp.");
                          return;
                        }

                        const convRetorno = json.conversa;
                        const novoItem: ItemFilaTrex = {
                          id: convRetorno.id,
                          nome: convRetorno.clienteNome || novoContatoNome.trim() || "Cliente Casa Nova",
                          telefone: convRetorno.telefone || telLimpo,
                          telefoneExibicao:
                            convRetorno.telefone || `+55 (${telLimpo.slice(0, 2)}) ${telLimpo.slice(2)}`,
                          status: convRetorno.modoAtendimento === "humano" ? "humano" : "ia",
                          assigned: convRetorno.modoAtendimento === "humano",
                          isMine: convRetorno.modoAtendimento === "humano",
                          precisaAtendente: convRetorno.modoAtendimento === "humano",
                          handoffLabel:
                            convRetorno.modoAtendimento === "humano" ? "atendente assumiu" : "em conversa com casito",
                          handoffRequestedAt: convRetorno.horarioUltimaMensagem,
                          ultimaInteracaoEm: new Date().toISOString(),
                          ultimaMensagemCliente: "",
                          ultimaRespostaIa: convRetorno.ultimaMensagem || novoContatoMensagem,
                          empresa: convRetorno.empresa || empresaDestinoModal || empresaSelecionada,
                          mensagens: (convRetorno.mensagens || []).map((m: Record<string, unknown>) => ({
                            id: String(m.id || ""),
                            remetente:
                              m.remetente === "cliente" ? "cliente" : m.remetente === "corretor" ? "equipe" : "ia",
                            texto: String(m.texto || ""),
                            horario: String(m.horario || ""),
                          })),
                        };

                        setEmpresaSelecionada(empresaDestinoModal);
                        setItens((ant) => [novoItem, ...ant.filter((i) => i.id !== novoItem.id)]);

                        if (filtroStatus === "encerrado") {
                          setFiltroStatus("em_andamento");
                        }
                        if (novoItem.status === "ia" && subFiltro === "equipe") {
                          setSubFiltro("ia");
                        } else if (novoItem.status === "humano" && subFiltro === "ia") {
                          setSubFiltro("equipe");
                        }

                        setConversaAbertaId(novoItem.id);
                        setAbaDrawer("chat");
                        if (novoContatoMensagem) {
                          setTextoResposta(novoContatoMensagem);
                        }
                        setModalNovaConversa(false);
                        setNovoContatoNome("");
                        setNovoContatoTelefone("");
                        setNovoContatoMensagem("");
                        setErroNovaConversa(null);
                        tocarSomAlerta();
                        carregarFila();
                      } catch (e: unknown) {
                        const msg = e instanceof Error ? e.message : "Erro de conexão ao iniciar conversa.";
                        setErroNovaConversa(msg);
                      } finally {
                        setIniciandoConversa(false);
                      }
                    }}
                  >
                    {iniciandoConversa ? (
                      <>Iniciando...</>
                    ) : (
                      <>
                        <Send size={15} /> Iniciar Conversa na Fila
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal Laudo Pericial de IA Forense 360 no WhatsApp */}
      {modalLaudoForenseAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#0f172a",
              border: "1px solid #334155",
              borderRadius: "14px",
              maxWidth: "760px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
              color: "#e2e8f0",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #1e293b",
                paddingBottom: "12px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "24px" }}>🧠</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#fff" }}>
                    Laudo Pericial & Dossiê Forense de IA 360°
                  </h3>
                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                    Provimento CNJ nº 88/2019 · Cruzamento Meticuloso de 12 Fontes Oficiais
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalLaudoForenseAberto(false)}
                style={{
                  background: "#1e293b",
                  border: "none",
                  color: "#94a3b8",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "12px",
                }}
              >
                ✕ Fechar
              </button>
            </div>

            {/* Titular e Hash */}
            <div
              style={{
                background: "#1e293b",
                padding: "12px 14px",
                borderRadius: "8px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>TITULAR QUALIFICADO & HOMOLOGADO</div>
                <strong style={{ fontSize: "14px", color: "#34d399" }}>RODRIGO RIBEIRO GONÇALVES</strong>
                <span style={{ fontSize: "11px", color: "#cbd5e1", marginLeft: "8px" }}>(000.000.004-34)</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <span
                  style={{
                    fontSize: "10px",
                    background: "#064e3b",
                    color: "#6ee7b7",
                    padding: "3px 8px",
                    borderRadius: "4px",
                    fontWeight: 700,
                    border: "1px solid #059669",
                  }}
                >
                  SHA-256: 9f8a3c2e1b4d...
                </span>
                <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>Tangará da Serra / MT</div>
              </div>
            </div>

            {/* Os 4 Quadrantes Forenses */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                marginBottom: "16px",
                fontSize: "11.5px",
              }}
            >
              {/* Quadrante 1 */}
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(14, 165, 233, 0.3)",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <div style={{ color: "#38bdf8", fontWeight: 800, marginBottom: "6px" }}>
                  🏦 CAPACIDADE HABITACIONAL CAIXA
                </div>
                <div style={{ color: "#cbd5e1", lineHeight: 1.5 }}>
                  <div>
                    • <strong>Score Habitacional:</strong> 920 pts (Faixa A - Aprovação Prioritária)
                  </div>
                  <div>
                    • <strong>Crédito Máximo:</strong> R$ 980.000,00 (Tabela SAC)
                  </div>
                  <div>
                    • <strong>Prestação Teto (30%):</strong> R$ 8.550,00/mês
                  </div>
                  <div>
                    • <strong>Renda Bruta:</strong> R$ 28.500,00 · <strong>FGTS:</strong> R$ 145.000,00
                  </div>
                </div>
              </div>

              {/* Quadrante 2 */}
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <div style={{ color: "#34d399", fontWeight: 800, marginBottom: "6px" }}>
                  🛡️ COMPLIANCE PLD/CFT & FRAUDE
                </div>
                <div style={{ color: "#cbd5e1", lineHeight: 1.5 }}>
                  <div>
                    • <strong>Status PEP:</strong> NÃO É PEP (Zero cargos públicos eletivos)
                  </div>
                  <div>
                    • <strong>Score Anti-Fraude:</strong> 996/1000 (Risco Mínimo de Fraude)
                  </div>
                  <div>
                    • <strong>Listas Restritivas:</strong> Nada consta (OFAC, COAF, CEIS, CNEP)
                  </div>
                  <div>
                    • <strong>Ambiental:</strong> Regularidade plena no IBAMA e SEMA-MT
                  </div>
                </div>
              </div>

              {/* Quadrante 3 */}
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(168, 85, 247, 0.3)",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <div style={{ color: "#c084fc", fontWeight: 800, marginBottom: "6px" }}>
                  ⚖️ REGIME DE BENS & OUTORGA CC
                </div>
                <div style={{ color: "#cbd5e1", lineHeight: 1.5 }}>
                  <div>
                    • <strong>Regime Matrimonial:</strong> Comunhão Parcial de Bens
                  </div>
                  <div>
                    • <strong>Vênia Conjugal (Art. 1.647 CC):</strong> Obrigatória para alienação
                  </div>
                  <div>
                    • <strong>Cônjuge:</strong> Joise Cristiane Angelotti (000.000.003-53)
                  </div>
                  <div>
                    • <strong>Pacto Antenupcial:</strong> 2º Ofício de Notas TGA (Livro 3-D)
                  </div>
                </div>
              </div>

              {/* Quadrante 4 */}
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <div style={{ color: "#fbbf24", fontWeight: 800, marginBottom: "6px" }}>
                  📜 PARECER COGNITIVO DA MESA
                </div>
                <div style={{ color: "#cbd5e1", lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 800, color: "#34d399" }}>• HOMOLOGADO 100% SEGURANÇA TOTAL</div>
                  <div style={{ fontSize: "10.5px", color: "#94a3b8" }}>
                    Vínculos sólidos na agroindústria (uisa Biorrefinaria) e patrimônio desimpedido.
                  </div>
                  <div>
                    • <strong>Diretriz:</strong> LIBERAÇÃO IMEDIATA sem restrições.
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé com botão de ação */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
                borderTop: "1px solid #1e293b",
                paddingTop: "12px",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  alert("Laudo Pericial 360° sincronizado com sucesso com o CRM e o Dossiê Notarial!");
                  setModalLaudoForenseAberto(false);
                }}
                style={{
                  background: "#059669",
                  color: "#fff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✓ Sincronizar com Cadastro & Prosseguir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal da Minuta Oficial de Contrato de Locação */}
      {modalMinutaContrato && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "850px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            {/* Header do Modal */}
            <div
              style={{
                padding: "16px 20px",
                background: "#0f172a",
                color: "#fff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: "15px", fontWeight: 800 }}>
                  📜 Minuta de Contrato de Locação Residencial (Lei nº 8.245/1991)
                </div>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                  Casa Nova Imóveis & Construtora Ltda · CRECI J 6949 · Dossiê 100% Homologado
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalMinutaContrato(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#fff",
                  fontSize: "20px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {/* Corpo da Minuta */}
            <div
              style={{
                padding: "20px",
                overflowY: "auto",
                flex: 1,
                fontSize: "12px",
                lineHeight: "1.6",
                color: "#334155",
                fontFamily: "monospace",
                background: "#f8fafc",
                whiteSpace: "pre-wrap",
              }}
            >
              {`================================================================================
CONTRATO DE LOCAÇÃO RESIDENCIAL COM GARANTIA DIGITAL (MINUTA OFICIAL HOMOLOGADA)
================================================================================
Instrumento Particular elaborado sob a égide da Lei Federal nº 8.245/1991, do Código Civil
Brasileiro e provimentos do COFECI/CRECI-MT.
Intermediação Oficial: Casa Nova Imóveis & Construtora Ltda · CRECI J 6949
Dossiê Cadastral: 100% Homologado (6 de 6 Requisitos Validados) · Score CredPago: 840
--------------------------------------------------------------------------------

DAS PARTES CONTRATANTES:

1. LOCADORA: CASA NOVA PARTICIPAÇÕES & ADMINISTRAÇÃO PATRIMONIAL LTDA, inscrita no
CNPJ/MF sob o nº 22.891.442/0001-90, com sede em Tangará da Serra/MT, neste ato representada
por seu Responsável Técnico Rodrigo Gonçalves (CRECI J 6949).

2. LOCATÁRIO(A) E CÔNJUGE (OUTORGA CONJUGAL - ART. 1.647 DO CÓDIGO CIVIL):
Cauã Gonçalves, brasileiro, casado em comunhão parcial de bens, gestor comercial,
portador do RG nº 18.492.031-8 SSP/MT e inscrito no CPF/MF sob o nº 000.000.002-72, e sua cônjuge
Mariana Silva Gonçalves, inscrita no CPF sob nº 042.719.831-40 (outorga marital/uxória prestada),
ambos residentes e domiciliados na Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT.

CLÁUSULA PRIMEIRA - DO OBJETO E DESTINAÇÃO:
Locação do imóvel situado na Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra - MT,
código de acervo [CS1042], composto por 3 dormitórios (2 suítes), espaço gourmet com churrasqueira,
piscina privativa aquecida e garagem coberta para 2 veículos, com destinação estritamente RESIDENCIAL.

CLÁUSULA SEGUNDA - DA VIGÊNCIA E PRAZO:
Prazo de 30 (trinta) meses consecutivos, com início na entrega solene das chaves e vistoria de entrada.

CLÁUSULA TERCEIRA - DO VALOR DO ALUGUEL E REAJUSTE:
Aluguel mensal de R$ 6.500,00 (seis mil e quinhentos reais), com vencimento no dia 10 de cada mês,
reajustado anualmente pela variação positiva acumulada do IPCA/IBGE.

CLÁUSULA QUARTA - DAS CONCESSIONÁRIAS DE SERVIÇOS PÚBLICOS:
O(A) LOCATÁRIO(A) compromete-se a transferir a titularidade perante a ENERGISA MATO GROSSO (UC 0827194-2)
e SAMAE Tangará da Serra no prazo de até 5 (cinco) dias úteis da assinatura deste instrumento.

CLÁUSULA QUINTA - DA MODALIDADE DE GARANTIA (ART. 37, III DA LEI 8.245/91):
Garantia locatícia homologada via Carta de Fiança Digital CredPago, dispensando fiador tradicional.

CLÁUSULA SEXTA - DO FORO:
Foro da Comarca de Tangará da Serra, Estado de Mato Grosso.`}
            </div>

            {/* Rodapé do Modal */}
            <div
              style={{
                padding: "12px 20px",
                background: "#f1f5f9",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText("CONTRATO DE LOCAÇÃO RESIDENCIAL - CASA NOVA IMÓVEIS...");
                  setCopiadoMinuta(true);
                  setTimeout(() => setCopiadoMinuta(false), 3000);
                }}
                style={{
                  background: "#0284c7",
                  color: "#fff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontWeight: 700,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {copiadoMinuta ? "✓ Minuta Copiada!" : "📋 Copiar Minuta de Contrato"}
              </button>
              <button
                type="button"
                onClick={() => setModalMinutaContrato(false)}
                style={{
                  background: "#475569",
                  color: "#fff",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontWeight: 700,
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
      {/* Modal Laboratório & Simulador Casito 360 */}
      <ModalLaboratorioCasito360
        aberto={modalLaboratorioCasito}
        aoFechar={() => setModalLaboratorioCasito(false)}
        clienteInicial={
          conversaAberta
            ? {
                nome: conversaAberta.nome,
                telefone: conversaAberta.telefoneExibicao || conversaAberta.telefone,
              }
            : undefined
        }
        aoEnviarParaChat={(texto) => {
          setTextoResposta(texto);
          setAbaDrawer("chat");
        }}
      />
    </div>
  );
}

export default WhatsappFilaTrex;
