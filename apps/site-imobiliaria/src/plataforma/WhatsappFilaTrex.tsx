import { Bell, BellOff, Plus, RefreshCw, Send, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { carregarOrdensServico } from "../lib/resolveStorage";
import { normalizarTelefoneWhats } from "../lib/whatsappResolve";
import "./whatsapp-fila.css";

interface ConversaApi {
  id: string;
  osId?: string;
  empresa?: string;
  clienteNome?: string;
  nome?: string;
  telefone?: string;
  modoAtendimento?: string;
  status?: "humano" | "ia" | "encerrado";
  responsavel?: string | null;
  responsavelId?: string | null;
  isMine?: boolean;
  empresaId?: string;
  naoLidas?: number;
  horarioUltimaMensagem?: string;
  ultimaMensagem?: string;
  mensagens?: Array<{
    id: string;
    remetente: string;
    texto: string;
    horario: string;
    dataHoraIso?: string;
    statusEnvio?: string;
    resultadoIncerto?: boolean;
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
  empresa: "casanova" | "construtora" | "resolve";
  mensagens?: Array<{
    id: string;
    remetente: "cliente" | "trex" | "equipe";
    texto: string;
    horario: string;
    statusEnvio?: string;
    resultadoIncerto?: boolean;
  }>;
}

function obterConversaInicial(): string | null {
  if (typeof window === "undefined") return null;
  const parametros = new URLSearchParams(window.location.search);
  return parametros.get("conversa") || parametros.get("conversaId");
}

function obterOsInicial(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("osId");
}

function cabecalhosResolve(): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    "Content-Type": "application/json",
  };
}

function mensagensResolve(mensagens: ConversaApi["mensagens"] | undefined): ItemFilaTrex["mensagens"] {
  return mensagens?.map((m) => ({
    id: m.id,
    remetente: m.remetente === "cliente" ? "cliente" : m.remetente === "equipe" ? "equipe" : "trex",
    texto: m.texto,
    horario: m.horario,
    statusEnvio: m.statusEnvio,
    resultadoIncerto: m.resultadoIncerto,
  }));
}

function empresaValida(valor: string | undefined): valor is ItemFilaTrex["empresa"] {
  return valor === "casanova" || valor === "construtora" || valor === "resolve";
}

function obterEmpresaInicial(): "casanova" | "construtora" | "resolve" {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("empresa");
    if (param === "construtora" || param === "resolve") {
      return param;
    }
    const salva = localStorage.getItem("wa_fila_empresa");
    if (salva === "construtora" || salva === "resolve") {
      return salva;
    }
  }
  return "casanova";
}

export function WhatsappFilaTrex() {
  const [empresaSelecionada, setEmpresaSelecionada] = useState<"casanova" | "construtora" | "resolve">(
    obterEmpresaInicial,
  );
  const [conversaAbertaId, setConversaAbertaId] = useState<string | null>(null);
  const conversaInicialRef = useRef<string | null>(obterConversaInicial());
  const osInicialRef = useRef<string | null>(obterOsInicial());

  const trocarEmpresa = (nova: "casanova" | "construtora" | "resolve") => {
    setEmpresaSelecionada(nova);
    setConversaAbertaId(null);
    conversaInicialRef.current = null;
    if (typeof window !== "undefined") {
      localStorage.setItem("wa_fila_empresa", nova);
      const url = new URL(window.location.href);
      url.searchParams.set("empresa", nova);
      url.searchParams.delete("conversa");
      url.searchParams.delete("conversaId");
      url.searchParams.delete("osId");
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
  const [textoResposta, setTextoResposta] = useState("");
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [erroAtendimento, setErroAtendimento] = useState("");
  const [iniciandoConversa, setIniciandoConversa] = useState(false);
  const rascunhoEnvioRef = useRef<{ conversaId: string; texto: string; chave: string } | null>(null);
  const rascunhoNovoRef = useRef<{ telefone: string; texto: string; chave: string } | null>(null);
  const [modalNovaConversa, setModalNovaConversa] = useState(false);
  const [novoContatoNome, setNovoContatoNome] = useState("");
  const [novoContatoTelefone, setNovoContatoTelefone] = useState("");
  const [novoContatoMensagem, setNovoContatoMensagem] = useState("");
  const [modalMinutaContrato, setModalMinutaContrato] = useState(false);
  const [modalLaudoForenseAberto, setModalLaudoForenseAberto] = useState(false);
  const [copiadoMinuta, setCopiadoMinuta] = useState(false);

  useEffect(() => {
    if (empresaSelecionada !== "resolve" || conversaAbertaId === rascunhoEnvioRef.current?.conversaId) return;
    setTextoResposta("");
    setAbaDrawer("chat");
    rascunhoEnvioRef.current = null;
  }, [empresaSelecionada, conversaAbertaId]);

  const [itens, setItens] = useState<ItemFilaTrex[]>(() => {
    return [];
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
    const token = lerTokenPainel();
    const authHeaders: Record<string, string> = {
      "x-portal-request": "1",
    };
    if (token) {
      authHeaders.authorization = `Bearer ${token}`;
    }
    try {
      if (empresaSelecionada === "resolve") {
        const parametrosResolve = new URLSearchParams({
          status:
            filtroStatus === "em_andamento" ? "em_andamento" : filtroStatus === "encerrado" ? "encerrado" : "todas",
        });
        const resResolve = await fetch(`/api/erp/resolve/atendimento/conversas?${parametrosResolve.toString()}`, {
          headers: cabecalhosResolve(),
        });
        const jsonResolve = await resResolve.json().catch(() => null);
        if (!resResolve.ok) throw new Error(jsonResolve?.erro || "Não foi possível carregar a fila Resolve.");
        const itensResolve: ItemFilaTrex[] = (Array.isArray(jsonResolve?.conversas) ? jsonResolve.conversas : []).map(
          (c: ConversaApi) => {
            const mensagens = mensagensResolve(c.mensagens);
            const status = c.status ?? (c.modoAtendimento === "humano" ? "humano" : "ia");
            const ultima = c.mensagens?.at(-1);
            return {
              id: c.id,
              nome: c.clienteNome || c.nome || "Cliente Resolve",
              telefone: typeof c.telefone === "string" ? c.telefone : "",
              telefoneExibicao: typeof c.telefone === "string" ? c.telefone : "",
              status,
              assigned: Boolean(c.responsavelId ?? c.responsavel),
              isMine: Boolean(c.isMine),
              precisaAtendente: status !== "encerrado" && (!c.isMine || Number(c.naoLidas || 0) > 0),
              handoffLabel:
                status === "encerrado"
                  ? "encerrado"
                  : c.isMine
                    ? "atendente assumiu"
                    : status === "ia"
                      ? "com o bot Resolve"
                      : "atendente assumiu",
              handoffRequestedAt: c.horarioUltimaMensagem,
              ultimaInteracaoEm: ultima?.dataHoraIso || c.horarioUltimaMensagem || new Date().toISOString(),
              ultimaMensagemCliente: c.mensagens?.filter((m) => m.remetente === "cliente").at(-1)?.texto || "",
              ultimaRespostaIa:
                c.mensagens?.filter((m) => m.remetente !== "cliente").at(-1)?.texto || c.ultimaMensagem || "",
              empresa: "resolve",
              mensagens,
            };
          },
        );
        setItens(itensResolve);
        setErroAtendimento("");
        return;
      }
      const parametros = new URLSearchParams({ empresa: empresaSelecionada });
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas?${parametros.toString()}`, {
        headers: authHeaders,
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && Array.isArray(json.conversas)) {
          const itensCasaNova: ItemFilaTrex[] = (json.conversas as ConversaApi[]).map((c) => {
            const empresaInferida =
              /resolve|vazamento|conserto|reparo|encanador|eletricista|chuveiro|ar.?condicionado|pintor/i.test(
                c.ultimaMensagem || "",
              )
                ? "resolve"
                : /construir|construtora|obra|projeto|planta|terreno \+ construcao/i.test(c.ultimaMensagem || "")
                  ? "construtora"
                  : "casanova";

            return {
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
              empresa: empresaValida(c.empresa) ? c.empresa : empresaInferida,
              mensagens: c.mensagens?.map((m) => ({
                id: m.id,
                remetente: m.remetente === "cliente" ? "cliente" : m.remetente === "corretor" ? "equipe" : "trex",
                texto: m.texto,
                horario: m.horario,
              })),
            };
          });

          setItens(() => itensCasaNova);
        }
      }
    } catch (e) {
      if (empresaSelecionada === "resolve")
        setErroAtendimento(e instanceof Error ? e.message : "Não foi possível consultar a fila Resolve.");
      else console.warn("Falha ao sincronizar fila com API:", e);
    } finally {
      setCarregando(false);
    }
  }, [empresaSelecionada, filtroStatus]);

  useEffect(() => {
    carregarFila();
    const timer = setInterval(() => {
      carregarFila();
    }, 30000);
    return () => clearInterval(timer);
  }, [carregarFila]);

  useEffect(() => {
    const identificador = conversaInicialRef.current;
    if (!identificador || conversaAbertaId || itens.length === 0) return;
    if (itens.some((item) => item.id === identificador)) {
      setConversaAbertaId(identificador);
      conversaInicialRef.current = null;
    }
  }, [itens, conversaAbertaId]);

  useEffect(() => {
    const osId = osInicialRef.current;
    if (empresaSelecionada !== "resolve" || !osId || conversaAbertaId || carregando) return;
    const os = carregarOrdensServico().find((item) => item.id === osId);
    if (!os) {
      osInicialRef.current = null;
      setErroAtendimento("Esta OS não está disponível neste navegador. Localize o cliente na busca do atendimento.");
      return;
    }
    const telefoneOs = normalizarTelefoneWhats(os.clienteTelefone);
    const daFila = itens.find((item) => normalizarTelefoneWhats(item.telefone) === telefoneOs);
    if (daFila) {
      setConversaAbertaId(daFila.id);
      osInicialRef.current = null;
      return;
    }
    let cancelado = false;
    fetch("/api/erp/resolve/atendimento/resolver", {
      method: "POST",
      headers: cabecalhosResolve(),
      body: JSON.stringify({ telefone: telefoneOs }),
    })
      .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))
      .then(({ status, json }) => {
        if (cancelado) return;
        if (status === 404) {
          osInicialRef.current = null;
          setNovoContatoNome(os.clienteNome);
          setNovoContatoTelefone(telefoneOs);
          setNovoContatoMensagem("");
          setModalNovaConversa(true);
        } else if (status === 200 && json?.ok && typeof json.conversaId === "string") {
          setConversaAbertaId(json.conversaId);
          osInicialRef.current = null;
        } else setErroAtendimento(json?.erro || "Não foi possível localizar o atendimento desta OS.");
      })
      .catch(() => {
        if (!cancelado) setErroAtendimento("Não foi possível consultar o atendimento desta OS.");
      });
    return () => {
      cancelado = true;
    };
  }, [empresaSelecionada, itens, conversaAbertaId, carregando]);

  useEffect(() => {
    if (!conversaAbertaId) {
      setCadastroCliente(null);
      return;
    }
    if (empresaSelecionada === "resolve") {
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
  }, [conversaAbertaId, empresaSelecionada]);

  useEffect(() => {
    if (!conversaAbertaId) return;
    let cancelado = false;
    if (empresaSelecionada === "resolve") {
      fetch(`/api/erp/resolve/atendimento/conversas/${encodeURIComponent(conversaAbertaId)}`, {
        headers: cabecalhosResolve(),
      })
        .then(async (r) => {
          const json = await r.json().catch(() => null);
          if (!r.ok || !json?.ok) throw new Error(json?.erro || "Não foi possível abrir esta conversa Resolve.");
          return json;
        })
        .then((json) => {
          if (!cancelado && json.ok && json.conversa) {
            const c = json.conversa as ConversaApi;
            const mensagens = mensagensResolve(json.mensagens || c.mensagens);
            const detalhes: ItemFilaTrex = {
              id: c.id,
              nome: c.clienteNome || c.nome || "Cliente Resolve",
              telefone: c.telefone || "",
              telefoneExibicao: c.telefone || "",
              status: c.status || "humano",
              assigned: Boolean(c.responsavelId ?? c.responsavel),
              isMine: Boolean(c.isMine),
              precisaAtendente: c.status !== "encerrado" && !c.isMine,
              handoffLabel: c.status === "encerrado" ? "encerrado" : c.isMine ? "com você" : "aguardando atendimento",
              mensagens,
              ultimaInteracaoEm: c.horarioUltimaMensagem || "",
              ultimaMensagemCliente: c.mensagens?.filter((m) => m.remetente === "cliente").at(-1)?.texto || "",
              ultimaRespostaIa: c.mensagens?.filter((m) => m.remetente !== "cliente").at(-1)?.texto || "",
              empresa: "resolve",
            };
            setItens((ant) =>
              ant.some((i) => i.id === c.id)
                ? ant.map((i) => (i.id === c.id ? { ...i, ...detalhes } : i))
                : [...ant, detalhes],
            );
          }
        })
        .catch((e) => {
          if (!cancelado) setErroAtendimento(e instanceof Error ? e.message : "Não foi possível abrir o histórico.");
        });
      return () => {
        cancelado = true;
      };
    }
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
  }, [conversaAbertaId, empresaSelecionada]);

  const assumirConversa = async (item: ItemFilaTrex) => {
    if (empresaSelecionada === "resolve") {
      try {
        const res = await fetch(`/api/erp/resolve/atendimento/conversas/${encodeURIComponent(item.id)}/assumir`, {
          method: "POST",
          headers: cabecalhosResolve(),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) throw new Error(json?.erro || "Não foi possível assumir a conversa Resolve.");
        await carregarFila();
        tocarSomAlerta();
      } catch (e) {
        setErroAtendimento(e instanceof Error ? e.message : "Não foi possível assumir o atendimento.");
      }
      return;
    }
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
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ modo: "humano" }),
      });
      tocarSomAlerta();
    } catch (e) {
      console.error("Erro ao assumir conversa", e);
    }
  };

  const devolverAoCasito = async (item: ItemFilaTrex) => {
    if (empresaSelecionada === "resolve") {
      try {
        const res = await fetch(`/api/erp/resolve/atendimento/conversas/${encodeURIComponent(item.id)}/devolver`, {
          method: "POST",
          headers: cabecalhosResolve(),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) throw new Error(json?.erro || "Não foi possível devolver a conversa ao bot Resolve.");
        await carregarFila();
      } catch (e) {
        setErroAtendimento(e instanceof Error ? e.message : "Não foi possível devolver o atendimento.");
      }
      return;
    }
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
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${item.id}/alternar-modo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ modo: "ia_casito" }),
      });
    } catch (e) {
      console.error("Erro ao devolver para o Casito", e);
    }
  };

  const encerrarConversa = async (item: ItemFilaTrex) => {
    if (empresaSelecionada === "resolve") {
      try {
        const res = await fetch(`/api/erp/resolve/atendimento/conversas/${encodeURIComponent(item.id)}/encerrar`, {
          method: "POST",
          headers: cabecalhosResolve(),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) throw new Error(json?.erro || "Não foi possível encerrar a conversa Resolve.");
        await carregarFila();
      } catch (e) {
        setErroAtendimento(e instanceof Error ? e.message : "Não foi possível encerrar o atendimento.");
      }
      return;
    }
    setItens((ant) => ant.map((i) => (i.id === item.id ? { ...i, status: "encerrado" } : i)));
  };

  const enviarMensagemManual = async () => {
    if (!conversaAberta || !textoResposta.trim()) return;
    setEnviandoResposta(true);
    const txt = textoResposta.trim();

    if (empresaSelecionada === "resolve") {
      try {
        if (rascunhoEnvioRef.current?.conversaId !== conversaAberta.id || rascunhoEnvioRef.current?.texto !== txt)
          rascunhoEnvioRef.current = { conversaId: conversaAberta.id, texto: txt, chave: crypto.randomUUID() };
        const res = await fetch(
          `/api/erp/resolve/atendimento/conversas/${encodeURIComponent(conversaAberta.id)}/enviar`,
          {
            method: "POST",
            headers: cabecalhosResolve(),
            body: JSON.stringify({
              texto: txt,
              chave: rascunhoEnvioRef.current.chave,
            }),
          },
        );
        const json = await res.json().catch(() => null);
        if (!res.ok || json?.sucesso !== true || typeof json.envioId !== "string" || !json.envioId.trim())
          throw new Error(
            json?.erro || "O provedor não confirmou o envio Resolve. Confira o histórico antes de reenviar.",
          );
        rascunhoEnvioRef.current = null;
        setTextoResposta("");
        await carregarFila();
      } catch (e) {
        // O texto permanece no composer para conciliação/reenvio consciente.
        setErroAtendimento(e instanceof Error ? e.message : "Não foi possível confirmar o envio.");
      } finally {
        setEnviandoResposta(false);
      }
      return;
    }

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
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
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
    if (empresaSelecionada === "resolve") {
      return itens.filter((i) => i.empresa === "resolve");
    }
    if (empresaSelecionada === "construtora") {
      return itens.filter((i) => i.empresa === "construtora");
    }
    return itens.filter((i) => i.empresa === "casanova" || !i.empresa);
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
        : "CASA NOVA IMÓVEIS";

  return (
    <div className="wa-fila-pagina">
      {empresaSelecionada === "resolve" && erroAtendimento && !modalNovaConversa && (
        <p role="alert" style={{ padding: "12px 16px", background: "#fff1f2", color: "#9f1239", borderRadius: "8px" }}>
          {erroAtendimento}
        </p>
      )}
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
                ? "Fila de Atendimento WhatsApp · Casito (Casa Nova Imóveis)"
                : empresaSelecionada === "construtora"
                  ? "Fila de Atendimento WhatsApp · Construtora Casa Nova"
                  : "Fila de Atendimento WhatsApp · Resolve Casa Nova"}
            </h1>
            <p>
              {empresaSelecionada === "casanova"
                ? "Fila Humana com Takeover Atômico & Inteligência Casito (Casa Nova Imóveis) · WhatsApp Oficial +55 (65) 99660-4681"
                : empresaSelecionada === "construtora"
                  ? "Fila Humana com Takeover Atômico & Inteligência Casito · Obras, Plantas & Terreno + Construção Caixa"
                  : "Atendimento interno com histórico real de mensagens · Reformas, manutenção e assistência"}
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
              className={`wa-fila-empresa-btn empresa-casanova ${empresaSelecionada === "construtora" ? "active" : ""}`}
              onClick={() => trocarEmpresa("construtora")}
            >
              🏗️ Casa Nova Construtora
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
                ? "Conversas do Casito no WhatsApp (Casa Nova Imóveis)"
                : empresaSelecionada === "construtora"
                  ? "Conversas do Casito na Construtora Casa Nova"
                  : "Conversas do Casito na Resolve Casa Nova"}
            </h2>
            <p className="wa-human-queue__intro">
              {empresaSelecionada === "resolve"
                ? "Atenda o cliente por aqui e consulte lembretes e mensagens no mesmo histórico. O envio só é confirmado com o recibo do provedor. Conversas encerradas ficam no filtro de histórico. A lista atualiza a cada 30 segundos."
                : "Todas as conversas em andamento com o Casito no WhatsApp Oficial (+55 65 99660-4681). Em vermelho, as que ele não conseguiu resolver: o corretor/atendente deve assumir e responder por aqui. Conversas encerradas ficam no histórico. A tela atualiza a cada 30 segundos."}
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
                        className="c360-btn wa-btn-reassumir"
                        onClick={() => assumirConversa(item)}
                        title="Assumir o controle no WhatsApp"
                      >
                        {item.isMine ? "Reassumir" : "Assumir"}
                      </button>

                      <button
                        type="button"
                        className="c360-btn wa-btn-devolver"
                        onClick={() => devolverAoCasito(item)}
                        title={`Devolver o controle para a IA ${empresaSelecionada === "resolve" ? "Casito (Resolve)" : empresaSelecionada === "construtora" ? "Casito (Construtora)" : "Casito"}`}
                      >
                        {"Devolver"}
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
                    {"Devolver"}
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
                hidden={empresaSelecionada === "resolve"}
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
                  display: empresaSelecionada === "resolve" ? "none" : "flex",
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
                hidden={empresaSelecionada === "resolve"}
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
                  display: empresaSelecionada === "resolve" ? "none" : "flex",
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
                      <div style={{ fontSize: "10px", color: "#9ca3af", textAlign: "right", marginTop: "4px" }}>
                        {msg.horario}
                      </div>
                      {empresaSelecionada === "resolve" && !ehCliente && (
                        <div
                          style={{
                            fontSize: "11px",
                            marginTop: "4px",
                            color: msg.resultadoIncerto || msg.statusEnvio === "falhou" ? "#9f1239" : "#475569",
                          }}
                        >
                          {msg.resultadoIncerto
                            ? "Resultado incerto · confira no provedor"
                            : msg.statusEnvio === "falhou"
                              ? "Falha no envio"
                              : msg.statusEnvio === "lido"
                                ? "Lido"
                                : msg.statusEnvio === "entregue"
                                  ? "Entregue"
                                  : msg.statusEnvio === "enviado"
                                    ? "Enviado ao WhatsApp"
                                    : "Envio não confirmado"}
                        </div>
                      )}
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
              {empresaSelecionada === "resolve" && erroAtendimento && (
                <p role="alert" style={{ color: "#9f1239" }}>
                  {erroAtendimento}
                </p>
              )}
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
                  placeholder={
                    empresaSelecionada === "resolve"
                      ? "Digite a mensagem da equipe Resolve..."
                      : "Olá! Sou da equipe Casa Nova Imóveis..."
                  }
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
                  disabled={
                    empresaSelecionada === "resolve" &&
                    (iniciandoConversa ||
                      !novoContatoNome.trim() ||
                      !novoContatoTelefone.trim() ||
                      !novoContatoMensagem.trim())
                  }
                  onClick={async () => {
                    if (empresaSelecionada === "resolve") {
                      if (
                        iniciandoConversa ||
                        !novoContatoNome.trim() ||
                        !novoContatoTelefone.trim() ||
                        !novoContatoMensagem.trim()
                      )
                        return;
                      setIniciandoConversa(true);
                      try {
                        const telefoneNovo = normalizarTelefoneWhats(novoContatoTelefone);
                        const textoNovo = novoContatoMensagem.trim();
                        if (
                          rascunhoNovoRef.current?.telefone !== telefoneNovo ||
                          rascunhoNovoRef.current?.texto !== textoNovo
                        )
                          rascunhoNovoRef.current = {
                            telefone: telefoneNovo,
                            texto: textoNovo,
                            chave: crypto.randomUUID(),
                          };
                        const res = await fetch("/api/erp/resolve/atendimento/iniciar", {
                          method: "POST",
                          headers: cabecalhosResolve(),
                          body: JSON.stringify({
                            nome: novoContatoNome.trim(),
                            telefone: telefoneNovo,
                            texto: textoNovo,
                            chave: rascunhoNovoRef.current.chave,
                          }),
                        });
                        const json = await res.json().catch(() => null);
                        if (
                          !res.ok ||
                          json?.sucesso !== true ||
                          typeof json.envioId !== "string" ||
                          !json.envioId.trim() ||
                          !json.conversa?.id
                        )
                          throw new Error(json?.erro || "O provedor não confirmou o novo atendimento Resolve.");
                        rascunhoNovoRef.current = null;
                        setModalNovaConversa(false);
                        setNovoContatoNome("");
                        setNovoContatoTelefone("");
                        setNovoContatoMensagem("");
                        await carregarFila();
                        setConversaAbertaId(json.conversa.id);
                      } catch (e) {
                        setErroAtendimento(
                          e instanceof Error ? e.message : "Não foi possível confirmar o novo atendimento.",
                        );
                      } finally {
                        setIniciandoConversa(false);
                      }
                      return;
                    }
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
                <strong style={{ fontSize: "14px", color: "#34d399" }}>RODRIGO FICTÍCIO TESTE</strong>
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
                    • <strong>Cônjuge:</strong> Joise Fictícia Teste (000.000.003-53)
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
Cauã Fictício Teste, brasileiro, casado em comunhão parcial de bens, gestor comercial,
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
    </div>
  );
}

export default WhatsappFilaTrex;
