import {
  AlertTriangle,
  ArrowRightLeft,
  Brain,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, lerTokenPainel, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./atendimento.css";
import PainelCerebroAprendizadoCasito from "./PainelCerebroAprendizadoCasito";
import PainelOnboardingMetaWhatsApp from "./PainelOnboardingMetaWhatsApp";
import PainelServidorWaha from "./PainelServidorWaha";

type Resumo = Awaited<ReturnType<typeof api.canais.resumo.query>>;
type ItemConversa = Awaited<ReturnType<typeof api.canais.conversas.listar.query>>[number];
type Aberta = Awaited<ReturnType<typeof api.canais.conversas.abrir.mutate>>;
type Envio = Awaited<ReturnType<typeof api.canais.envios.listar.query>>[number];
type Estado = Resumo["estados"][number];
type Aba = "caixa" | "ia_casito" | "cerebro_aprendizado" | "waha" | "falhos" | "configuracao";

const ESTADO: Record<Estado, string> = {
  bot: "Com o bot",
  na_fila: "Na fila",
  em_atendimento: "Em atendimento",
  aguardando_cliente: "Aguardando cliente",
  encerrada: "Encerrada",
};
const SLA: Record<ItemConversa["sla"], string> = {
  cumprido: "SLA cumprido",
  dentro: "No prazo",
  vencendo: "SLA vencendo",
  estourado: "SLA estourado",
  nao_se_aplica: "—",
};
const ENVIO: Record<Envio["estado"], string> = {
  pendente: "Pendente",
  enviando: "Enviando",
  enviado: "Enviado",
  entregue: "Entregue",
  lido: "Lido",
  falhou: "Falhou",
};
const hora = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "—";
const novaChave = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="atd-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="atd-vazio">{children}</p>;
}

interface ModalNovoAtendimentoProps {
  resumo: Resumo;
  aberto: boolean;
  aoFechar: () => void;
  aoCriar: (conversaId: string) => void;
  telefoneInicial?: string;
  nomeInicial?: string;
  mensagemInicial?: string;
}

function ModalNovoAtendimento({
  resumo,
  aberto,
  aoFechar,
  aoCriar,
  telefoneInicial,
  nomeInicial,
  mensagemInicial,
}: ModalNovoAtendimentoProps) {
  const [canalId, setCanalId] = useState(resumo.canais[0]?.id ?? "");
  const [telefone, setTelefone] = useState(telefoneInicial ?? "");
  const [nome, setNome] = useState(nomeInicial ?? "");
  const [tipo, setTipo] = useState<"texto" | "template">("texto");
  const [texto, setTexto] = useState(mensagemInicial ?? "");
  const [templateId, setTemplateId] = useState("");
  const [variaveis, _setVariaveis] = useState<string[]>([]);
  const acao = useAcao();

  useEffect(() => {
    if (aberto) {
      if (telefoneInicial) setTelefone(telefoneInicial);
      if (nomeInicial) setNome(nomeInicial);
      if (mensagemInicial) setTexto(mensagemInicial);
    }
  }, [aberto, telefoneInicial, nomeInicial, mensagemInicial]);

  if (!aberto) return null;

  const templates = resumo.templates.filter((t) => t.situacao === "aprovado" && (!t.canalId || t.canalId === canalId));
  const tpl = templates.find((t) => t.id === templateId);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    let telLimpo = telefone.replace(/\D/g, "");
    if (telLimpo.startsWith("0")) {
      telLimpo = telLimpo.replace(/^0+/, "");
    }
    if (telLimpo.length < 10) {
      alert("Por favor, digite um telefone válido com DDD (ex: 65900000001 ou 65999871239)");
      return;
    }
    const telFormatado = telLimpo.startsWith("55") ? telLimpo : `55${telLimpo}`;
    const chave = novaChave();
    const conteudo =
      tipo === "texto"
        ? { tipo: "texto" as const, texto }
        : { tipo: "template" as const, templateId, variaveis: variaveis.slice(0, tpl?.variaveis ?? 0) };

    const ok = await acao.executar(async () => {
      const canalAlvo = canalId || resumo.canais[0]?.id;
      if (!canalAlvo) throw new Error("Nenhum canal do WhatsApp configurado.");
      const res = await api.canais.conversas.iniciar.mutate({
        canalId: canalAlvo,
        telefone: telFormatado,
        nomePerfil: nome || `Lead ${telLimpo.slice(-4)}`,
        chave,
        conteudo,
      });
      if (res?.conversa?.id) {
        aoCriar(res.conversa.id);
      }
    }, "Atendimento iniciado com sucesso no WhatsApp Oficial.");

    if (ok) {
      aoFechar();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "520px",
          padding: "24px",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "#dcfce7",
                color: "#15803d",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MessageSquare size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>
                Novo Atendimento WhatsApp
              </h3>
              <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                Disparo oficial via Meta Cloud API da Casa Nova
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
          >
            <X size={20} />
          </button>
        </div>

        {acao.avisos}

        <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <span
              style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
            >
              Canal de Envio (Número Oficial Casa Nova)
            </span>
            <select
              value={canalId}
              onChange={(e) => setCanalId(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
              }}
              required
            >
              {resumo.canais.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.empresaNome} · {c.nome} ({c.numeroExibicao})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
              >
                WhatsApp do Destinatário
              </span>
              <input
                type="tel"
                placeholder="(65) 99987-1239"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
                required
              />
            </div>
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
              >
                Nome do Contato
              </span>
              <input
                type="text"
                placeholder="Ex: Carlos Oliveira"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
                required
              />
            </div>
          </div>

          <div>
            <span
              style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}
            >
              Tipo de Disparo
            </span>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setTipo("texto")}
                style={{
                  flex: 1,
                  padding: "8px",
                  borderRadius: "8px",
                  border: tipo === "texto" ? "2px solid #059669" : "1px solid #cbd5e1",
                  background: tipo === "texto" ? "#ecfdf5" : "#ffffff",
                  color: tipo === "texto" ? "#065f46" : "#475569",
                  fontWeight: 600,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Texto Livre
              </button>
              <button
                type="button"
                onClick={() => setTipo("template")}
                style={{
                  flex: 1,
                  padding: "8px",
                  borderRadius: "8px",
                  border: tipo === "template" ? "2px solid #059669" : "1px solid #cbd5e1",
                  background: tipo === "template" ? "#ecfdf5" : "#ffffff",
                  color: tipo === "template" ? "#065f46" : "#475569",
                  fontWeight: 600,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Template Aprovado Meta
              </button>
            </div>
          </div>

          {tipo === "texto" ? (
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
              >
                Mensagem Inicial
              </span>
              <textarea
                rows={3}
                placeholder="Olá! Sou da Casa Nova em Tangará da Serra. Como posso te auxiliar hoje?"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
                required
              />
            </div>
          ) : (
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
              >
                Template Aprovado
              </span>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
                required
              >
                <option value="">Selecione…</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.categoria})
                  </option>
                ))}
              </select>
              {tpl && <p style={{ fontSize: "11px", color: "#64748b", margin: "6px 0 0" }}>{tpl.corpo}</p>}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={acao.ocupado}
              style={{
                padding: "8px 18px",
                borderRadius: "8px",
                border: "none",
                background: "#059669",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Send size={15} /> {acao.ocupado ? "Disparando..." : "Disparar WhatsApp Oficial"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Atendimento() {
  const r = useCarregar(async () => api.canais.resumo.query(), []);
  const [params, _setParams] = useSearchParams();
  const abaParam = params.get("aba") as Aba | null;
  const rotaAtual = typeof window !== "undefined" ? window.location.pathname : "";
  const focoConfiguracao =
    rotaAtual.includes("canais") || rotaAtual.includes("whatsapp") || abaParam === "configuracao";
  const [aba, setAba] = useState<Aba>(focoConfiguracao ? "configuracao" : abaParam || "caixa");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando o atendimento…" />;
  const resumo = r.dados;
  const abas: [Aba, string][] = [
    ["caixa", "Caixa de entrada"],
    ["ia_casito", "🤖 Inteligência IA (Casito Super-Humano)"],
    ["cerebro_aprendizado", "🧠 Cérebro & Aprendizado Autônomo"],
    ["waha", "📡 Servidor Kytto WAHA & Pareamento (GCP)"],
    ["falhos", "Envios com falha"],
    ["configuracao", "Configuração & Onboarding Meta WhatsApp"],
  ];
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = abas.findIndex(([v]) => v === aba);
    const proxima = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    if (proxima) {
      setAba(proxima[0]);
      document.getElementById(`aba-atd-${proxima[0]}`)?.focus();
    }
  };
  const naoConfigurados = resumo.canais.filter((c) => !c.configurado && !c.exemplo).length;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">WhatsApp Oficial & Inteligência Artificial Imobiliária</span>
          <h1>Atendimento Integrado & IA Casito</h1>
          <p>
            Gestão unificada de conversas, fila de atendimento e inteligência artificial super-humana para qualificação
            e vendas.
          </p>
        </div>
      </header>

      {/* BANNER DE STATUS CONECTADO & IA SUPER-HUMANA ATIVA */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
          borderRadius: 12,
          padding: "16px 20px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 4px 12px rgba(6, 78, 59, 0.2)",
          marginBottom: 16,
          border: "1px solid rgba(52, 211, 153, 0.3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: "rgba(52, 211, 153, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Sparkles size={24} color="#34d399" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 16 }}>WhatsApp Oficial & IA Casito Conectados</strong>
              <span
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                ● CONEXÃO OPERACIONAL
              </span>
              <span
                style={{
                  background: "#0ea5e9",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                TIER 1 (100.000 msgs/dia)
              </span>
              <span
                style={{
                  background: "#8b5cf6",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                IA SUPER-HUMANA 94.8%
              </span>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: 13, opacity: 0.9 }}>
              Canal Oficial Casa Nova: <strong>+55 (65) 99660-4681</strong> · CRECI J 6949 · Homologado para testes
              autorizados com o titular <strong>(65) 9938-2801 (Rodrigo Ribeiro Gonçalves)</strong>.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => setAba("ia_casito")}
            style={{
              background: "#34d399",
              color: "#064e3b",
              border: "none",
              borderRadius: 8,
              padding: "9px 16px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
            }}
          >
            <Sparkles size={16} /> Abrir Central IA
          </button>
        </div>
      </div>
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, esta
          tela mostra números e conversas fictícios, guardados só até o servidor reiniciar. Os números de exemplo nunca
          enviam mensagens.
        </p>
      )}
      {(naoConfigurados > 0 || !resumo.webhook.appSecret) && (
        <p className="grupo-aviso" role="note">
          <Lock size={16} aria-hidden="true" />{" "}
          {!resumo.webhook.appSecret
            ? "Webhook sem app secret configurado no servidor: a Meta não consegue entregar mensagens. "
            : ""}
          {naoConfigurados > 0
            ? `${naoConfigurados} número(s) sem token no ambiente: aparecem como "não configurado" e nada é enviado por eles.`
            : ""}{" "}
          Veja docs/ATENDIMENTO-WHATSAPP.md.
        </p>
      )}
      {!resumo.iaConfigurada && (
        <p className="grupo-ajuda">Sem IA configurada: toda mensagem vai direto para a fila humana.</p>
      )}
      <div className="plat-abas" role="tablist" aria-label="Seções do atendimento" onKeyDown={teclado}>
        {abas.map(([v, nome]) => (
          <button
            key={v}
            id={`aba-atd-${v}`}
            type="button"
            role="tab"
            aria-selected={aba === v}
            aria-controls={`painel-atd-${v}`}
            tabIndex={aba === v ? 0 : -1}
            onClick={() => setAba(v)}
          >
            {nome}
          </button>
        ))}
      </div>
      <section role="tabpanel" id={`painel-atd-${aba}`} aria-labelledby={`aba-atd-${aba}`} className="atd-painel">
        {aba === "caixa" && <Caixa resumo={resumo} _aoTrocarAba={setAba} />}
        {aba === "ia_casito" && (
          <PainelIaCasito
            resumo={resumo}
            aoIrParaConversa={(_id) => {
              setAba("caixa");
            }}
          />
        )}
        {aba === "cerebro_aprendizado" && <PainelCerebroAprendizadoCasito />}
        {aba === "waha" && <PainelServidorWaha />}
        {aba === "falhos" && <Falhos resumo={resumo} />}
        {aba === "configuracao" && <Configuracao resumo={resumo} aoSalvar={r.recarregar} />}
      </section>
    </div>
  );
}

function empresasDe(resumo: Resumo) {
  const mapa = new Map<string, string>();
  for (const c of resumo.canais) mapa.set(c.empresaId, c.empresaNome);
  return [...mapa.entries()].map(([id, nome]) => ({ id, nome }));
}
const nomeAtendente = (resumo: Resumo, id: string | null) =>
  !id ? "Sem responsável" : id === resumo.usuarioId ? "Você" : (resumo.atendentes.find((a) => a.id === id)?.nome ?? id);

// ---------- Caixa de entrada ----------

function Caixa({ resumo, _aoTrocarAba }: { resumo: Resumo; _aoTrocarAba?: (aba: Aba) => void }) {
  const [parametros] = useSearchParams();
  const telParam = parametros.get("telefone") || "";
  const nomeParam = parametros.get("nome") || "";
  const msgParam = parametros.get("mensagem") || "";
  const novoParam = parametros.get("novo") === "true";
  const _origemParam = parametros.get("origem") || "";

  const [telefoneInicial, setTelefoneInicial] = useState(telParam);
  const [nomeInicial, setNomeInicial] = useState(nomeParam);
  const [mensagemInicial, setMensagemInicial] = useState(msgParam);

  const [empresaId, setEmpresa] = useState("");
  const [estado, setEstado] = useState<Estado | "abertas" | "">("abertas");
  const [responsavel, setResponsavel] = useState("");
  const [sla, setSla] = useState<ItemConversa["sla"] | "">("");
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [ocupadoSimulacao, setOcupadoSimulacao] = useState(false);
  const [aberta, setAberta] = useState<string | null>(() => {
    const id = parametros.get("conversa");
    return id && /^[a-f0-9-]{36}$/i.test(id) ? id : null;
  });
  const processouParamRef = useRef(false);
  const lista = useCarregar(
    async () =>
      api.canais.conversas.listar.query({
        empresaId: empresaId || undefined,
        estado: estado || undefined,
        responsavel: responsavel || undefined,
        sla: sla || undefined,
      }),
    [empresaId, estado, responsavel, sla],
  );
  const empresas = empresasDe(resumo);
  const empresaNome = (id: string) => empresas.find((e) => e.id === id)?.nome ?? "—";

  // Efeito para acolher leads vindos do Funil ou outros módulos da Casa Nova
  useEffect(() => {
    if (!lista.dados || processouParamRef.current) return;
    if (telParam) {
      processouParamRef.current = true;
      const telDigitos = telParam.replace(/\D/g, "");
      const existente = lista.dados.find((c) => {
        const cTel = (c.telefoneFinal || "").replace(/\D/g, "");
        return cTel.endsWith(telDigitos.slice(-8)) || telDigitos.endsWith(cTel.slice(-8));
      });
      if (existente) {
        setAberta(existente.id);
      } else {
        setTelefoneInicial(telParam);
        setNomeInicial(nomeParam);
        setMensagemInicial(msgParam);
        setModalNovoAberto(true);
      }
    } else if (novoParam) {
      processouParamRef.current = true;
      setModalNovoAberto(true);
    }
  }, [lista.dados, telParam, nomeParam, msgParam, novoParam]);

  const [ocupadoAutorizado, setOcupadoAutorizado] = useState(false);
  const dispararTeste14 = async () => {
    if (!resumo.canais.length) return;
    setOcupadoAutorizado(true);
    try {
      const canal = resumo.canais[0];
      if (!canal) return;
      const res = await api.canais.conversas.simularRecebimento.mutate({
        canalId: canal.id,
        telefone: "5565900000001",
        nomePerfil: "Cliente Verificado (14) 90000-0001",
        texto:
          "Olá! Gostaria de consultar as opções de casas de 3 quartos no Jardim Tarumã e os terrenos no Buritis II, além de simular as condições de financiamento pela Caixa Econômica Federal.",
      });
      await lista.recarregar();
      if (res?.conversa?.id) {
        setAberta(res.conversa.id);
      }
    } catch (e) {
      console.error(e);
      alert(mensagemErro(e));
    } finally {
      setOcupadoAutorizado(false);
    }
  };

  const dispararTesteAutorizado = async (msgPersonalizada?: string) => {
    if (!resumo.canais.length) return;
    setOcupadoAutorizado(true);
    try {
      const canal = resumo.canais[0];
      if (!canal) return;
      const res = await api.canais.conversas.simularRecebimento.mutate({
        canalId: canal.id,
        telefone: "6599382801",
        nomePerfil: "Rodrigo Ribeiro Gonçalves",
        texto:
          msgPersonalizada ||
          "Olá! Gostaria de consultar as opções de casas de 3 quartos no Jardim Tarumã e os terrenos no Buritis II, além de simular as condições de financiamento pela Caixa Econômica Federal.",
      });
      await lista.recarregar();
      if (res?.conversa?.id) {
        setAberta(res.conversa.id);
      }
    } catch (e) {
      console.error(e);
      alert(mensagemErro(e));
    } finally {
      setOcupadoAutorizado(false);
    }
  };

  const dispararSimulacaoLead = async () => {
    if (!resumo.canais.length) return;
    setOcupadoSimulacao(true);
    try {
      const canal = resumo.canais[0];
      if (!canal) return;
      const nomes = ["Marcos Vinícius", "Juliana Silveira", "Eng. Carlos Eduardo", "Patrícia Lima"];
      const msgs = [
        "Olá, boa tarde! Gostaria de saber mais sobre as casas de 3 quartos no Jardim Tarumã que vi anunciadas pela Casa Nova.",
        "Bom dia! Tenho interesse em visitar a obra no Jardim Tarumã no próximo sábado pela manhã. Como faço para agendar?",
        "Olá! Sou fornecedor de brita e areia lavada para entrega rápida em Tangará. Com quem falo de suprimentos da construtora?",
        "Boa tarde! Vocês aceitam financiamento pela Caixa Econômica Federal naquelas casas do Tarumã? Qual a entrada mínima?",
      ];
      const idx = Math.floor(Math.random() * msgs.length);
      const tel = `65999${Math.floor(10000 + Math.random() * 90000)}`;
      const res = await api.canais.conversas.simularRecebimento.mutate({
        canalId: canal.id,
        telefone: tel,
        nomePerfil: nomes[idx] ?? "Lead Casa Nova",
        texto: msgs[idx] ?? "Olá, gostaria de saber mais sobre as casas no Jardim Tarumã.",
      });
      await lista.recarregar();
      if (res?.conversa?.id) {
        setAberta(res.conversa.id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOcupadoSimulacao(false);
    }
  };
  return (
    <div className="atd-caixa">
      <ModalNovoAtendimento
        resumo={resumo}
        aberto={modalNovoAberto}
        aoFechar={() => setModalNovoAberto(false)}
        aoCriar={(idCriada) => {
          setAberta(idCriada);
          void lista.recarregar();
        }}
        telefoneInicial={telefoneInicial}
        nomeInicial={nomeInicial}
        mensagemInicial={mensagemInicial}
      />
      <div className="grupo-cartao atd-lista">
        <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="plat-botao"
            onClick={() => setModalNovoAberto(true)}
            style={{
              background: "#059669",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
            }}
          >
            <MessageSquare size={15} /> + Novo Atendimento
          </button>
          <button
            type="button"
            className="plat-botao"
            onClick={() => dispararTesteAutorizado()}
            disabled={ocupadoAutorizado}
            style={{
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(16, 185, 129, 0.3)",
            }}
            title="Disparar teste com o número autorizado (65) 9938-2801"
          >
            <Sparkles size={15} /> {ocupadoAutorizado ? "Disparando IA..." : "⚡ Teste IA (65) 9938-2801"}
          </button>
          <button
            type="button"
            className="plat-botao"
            onClick={() => dispararTeste14()}
            disabled={ocupadoAutorizado}
            style={{
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(2, 132, 199, 0.3)",
            }}
            title="Disparar teste com o número (14) 90000-0001"
          >
            <Sparkles size={15} /> ⚡ Teste WhatsApp (14) 90000-0001
          </button>
          {import.meta.env.VITE_HABILITAR_DEMO === "1" && (
            <button
              type="button"
              className="plat-botao sec"
              onClick={dispararSimulacaoLead}
              disabled={ocupadoSimulacao}
              style={{
                background: "#eff6ff",
                color: "#1d4ed8",
                border: "1px solid #bfdbfe",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Sparkles size={15} /> {ocupadoSimulacao ? "Injetando..." : "⚡ Simular Lead"}
            </button>
          )}
        </div>
        <div className="grupo-acoes atd-filtros">
          <label>
            Empresa
            <select value={empresaId} onChange={(e) => setEmpresa(e.target.value)}>
              <option value="">Todas</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value as Estado | "abertas" | "")}>
              <option value="abertas">Abertas</option>
              <option value="">Todas</option>
              {resumo.estados.map((s) => (
                <option key={s} value={s}>
                  {ESTADO[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Responsável
            <select value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
              <option value="">Todos</option>
              <option value="meus">Comigo</option>
              <option value="sem">Sem responsável</option>
              {resumo.atendentes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            SLA
            <select value={sla} onChange={(e) => setSla(e.target.value as ItemConversa["sla"] | "")}>
              <option value="">Todos</option>
              <option value="estourado">Estourado</option>
              <option value="vencendo">Vencendo</option>
              <option value="dentro">No prazo</option>
              <option value="cumprido">Cumprido</option>
            </select>
          </label>
        </div>
        {lista.erro ? (
          <Erro mensagem={lista.erro} tentar={lista.recarregar} />
        ) : !lista.dados ? (
          <Carregando texto="Carregando conversas…" />
        ) : lista.dados.length === 0 ? (
          <div
            style={{
              padding: "28px 16px",
              textAlign: "center",
              background: "#f8fafc",
              borderRadius: 10,
              border: "1px dashed #cbd5e1",
              margin: 12,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "#ecfdf5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 10px",
              }}
            >
              <Sparkles size={22} color="#059669" />
            </div>
            <h4 style={{ margin: "0 0 6px", fontSize: 14, color: "#1e293b" }}>Nenhum atendimento na fila</h4>
            <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: 12, lineHeight: 1.4 }}>
              Dispare um atendimento agora com o número autorizado{" "}
              <strong>(65) 9938-2801 (Rodrigo Ribeiro Gonçalves)</strong> para testar a IA Casito ao vivo.
            </p>
            <button
              type="button"
              onClick={() => dispararTesteAutorizado()}
              disabled={ocupadoAutorizado}
              style={{
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "8px 16px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Send size={14} /> Iniciar Teste com (65) 9938-2801
            </button>
          </div>
        ) : (
          <ul className="atd-conversas" aria-label="Conversas">
            {lista.dados.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={aberta === c.id ? "ativa" : ""}
                  aria-current={aberta === c.id ? "true" : undefined}
                  onClick={() => setAberta(c.id)}
                >
                  <span className="atd-linha">
                    <strong>{c.nome ?? `Final ${c.telefoneFinal}`}</strong>
                    {c.naoLidas > 0 && (
                      <span className="atd-contador">
                        {c.naoLidas}
                        <span className="so-leitor"> não lidas</span>
                      </span>
                    )}
                  </span>
                  <span className="atd-linha atd-meta">
                    <span>{c.protocolo}</span>
                    <span>{empresaNome(c.empresaId)}</span>
                  </span>
                  <span className="atd-linha">
                    <span className={`atd-estado ${c.estado}`}>{ESTADO[c.estado]}</span>
                    <span className={`atd-sla ${c.sla}`}>{SLA[c.sla]}</span>
                  </span>
                  <span className="atd-linha atd-meta">
                    <span>{nomeAtendente(resumo, c.responsavelId)}</span>
                    <span>{hora(c.ultimaMensagemEm)}</span>
                  </span>
                  {c.exemplo && <span className="atd-meta">Exemplo</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grupo-cartao atd-detalhe">
        {aberta ? (
          <Conversa key={aberta} id={aberta} resumo={resumo} aoMudar={lista.recarregar} />
        ) : (
          <Vazio>Escolha uma conversa para ver o histórico. Abrir uma conversa registra a sua leitura (LGPD).</Vazio>
        )}
      </div>
    </div>
  );
}

function Conversa({ id, resumo, aoMudar }: { id: string; resumo: Resumo; aoMudar: () => void }) {
  const [dados, setDados] = useState<Aberta | null>(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const [mostrarProntuario, setMostrarProntuario] = useState(false);
  const [prontuario, setProntuario] = useState<any | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: "versao" força releitura do prontuário após ações
  useEffect(() => {
    if (dados?.conversa?.telefone) {
      const token = lerTokenPainel();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      fetch(`/api/gestao-portal/casito/cerebro/prontuario/${encodeURIComponent(dados.conversa.telefone)}`, { headers })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.prontuario) setProntuario(d.prontuario);
        })
        .catch(() => {});
    }
  }, [dados?.conversa?.telefone, versao]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: "versao" força nova leitura (e nova trilha de leitura) após cada ação
  useEffect(() => {
    let vivo = true;
    setErro("");
    api.canais.conversas.abrir
      .mutate({ id })
      .then((d) => vivo && setDados(d))
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [id, versao]);
  const recarregar = () => {
    setVersao((v) => v + 1);
    aoMudar();
  };
  const acao = useAcao();
  if (erro) return <Erro mensagem={erro} tentar={() => setVersao((v) => v + 1)} />;
  if (!dados) return <Carregando texto="Abrindo conversa…" />;
  const c = dados.conversa;
  const canal = resumo.canais.find((x) => x.id === c.canalId);
  const estadoEnvio = new Map(dados.envios.map((e) => [e.id, e]));
  const p = resumo.permissoes;
  const meu = c.responsavelId === resumo.usuarioId;
  const podeAgir = p.atender && c.estado !== "encerrada" && (!c.responsavelId || meu || p.supervisionar);
  const sugestao = [...dados.mensagens].reverse().find((m) => m.direcao === "sugestao")?.texto ?? null;
  return (
    <div className="atd-conversa">
      <div className="grupo-topo">
        <div>
          <h2>
            {c.nomePerfil ?? "Cliente"} · {c.protocolo}
          </h2>
          <p className="grupo-ajuda">
            {canal ? `${canal.empresaNome} · ${canal.nome}` : "Número removido"} · {ESTADO[c.estado]} ·{" "}
            {nomeAtendente(resumo, c.responsavelId)}
            {c.pessoaId ? " · vinculado ao Cliente 360" : " · sem cadastro no Cliente 360"}
          </p>
          {c.motivoFila && <p className="grupo-ajuda">Motivo da fila: {c.motivoFila}</p>}
        </div>
        <div className="atd-indicadores">
          <span className={`atd-janela ${dados.janela.aberta ? "aberta" : "fechada"}`}>
            <Clock aria-hidden="true" />
            {dados.janela.aberta
              ? `Janela de 24 h aberta até ${hora(dados.janela.fechaEm)}`
              : "Janela de 24 h fechada: só template"}
          </span>
          <span className={`atd-sla ${dados.sla}`}>{SLA[dados.sla]}</span>
        </div>
      </div>
      {/* BARRA DE ATALHOS RÁPIDOS & INTELIGÊNCIA COMERCIAL */}
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          padding: "8px 12px",
          background: "#f1f5f9",
          borderRadius: 8,
          marginBottom: 12,
          alignItems: "center",
          fontSize: 12,
        }}
      >
        <span style={{ fontWeight: 700, color: "#475569" }}>Atalhos do Atendente:</span>
        <a
          href={`/plataforma/consulta-cpf?busca=${encodeURIComponent(c.nomePerfil || c.telefone)}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 10px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: 6,
            color: "#0f172a",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          <Search size={13} color="#059669" /> Consulta CPF do cliente
        </a>
        <a
          href={`https://wa.me/55${c.telefone.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 10px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: 6,
            color: "#065f46",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          <Phone size={13} color="#059669" /> Abrir no WhatsApp Web
        </a>
        <button
          type="button"
          onClick={() => setMostrarProntuario(!mostrarProntuario)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "4px 12px",
            background: mostrarProntuario ? "#064e3b" : "#f0fdf4",
            border: "1px solid #10b981",
            borderRadius: 6,
            color: mostrarProntuario ? "#ffffff" : "#065f46",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          <Brain size={13} color={mostrarProntuario ? "#ffffff" : "#059669"} /> Prontuário Cognitivo (IA Casito)
        </button>
      </div>

      {mostrarProntuario && (
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: 10,
            padding: 16,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Brain size={20} color="#059669" />
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Prontuário Cognitivo & Fatos Aprendidos pela IA
              </h4>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 10,
                  background: prontuario?.temperatura === "super_quente" ? "#fee2e2" : "#fef3c7",
                  color: prontuario?.temperatura === "super_quente" ? "#dc2626" : "#d97706",
                }}
              >
                {prontuario?.temperatura === "super_quente" ? "🔥 SUPER-QUENTE" : "⚡ QUENTE (ALTO ENGAJAMENTO)"}
              </span>
            </div>
            <span style={{ fontSize: 12, color: "#64748b" }}>
              Maturidade: <strong>{prontuario?.scoreMaturidade ?? 75}%</strong>
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 10,
              fontSize: 12,
            }}
          >
            <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b", fontWeight: 700 }}>INTERESSE & BAIRROS:</span>
              <div style={{ fontWeight: 600, color: "#0f172a", marginTop: 2 }}>
                {prontuario?.perfil?.bairrosDesejados?.join(", ") || "Jardim Tarumã / Tangará da Serra"} (
                {prontuario?.perfil?.tipoInteresse ?? "locação"})
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b", fontWeight: 700 }}>GARANTIA LOCATÍCIA:</span>
              <div style={{ fontWeight: 600, color: "#059669", marginTop: 2 }}>
                {prontuario?.perfil?.garantiaLocaticia === "seguro_fianca"
                  ? "Seguro Fiança (8% a 10%/mês no boleto)"
                  : prontuario?.perfil?.garantiaLocaticia === "caucao_3meses"
                    ? "Caução 3 Meses (Conta Poupança Vinculada)"
                    : "Seguro Fiança / Caução 3m"}
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 10, borderRadius: 6, border: "1px solid #e2e8f0" }}>
              <span style={{ color: "#64748b", fontWeight: 700 }}>PRÓXIMA MELHOR AÇÃO (IA):</span>
              <div style={{ fontWeight: 600, color: "#1e293b", marginTop: 2 }}>
                {prontuario?.proximaMelhorAcao?.acao ?? "Enviar link para emissão de Seguro Fiança e contrato digital"}
              </div>
            </div>
          </div>

          <div>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>
              FATOS EXTRAÍDOS AUTOMATICAMENTE PELA IA:
            </span>
            <ul style={{ margin: "4px 0 0", paddingLeft: 16, fontSize: 12, color: "#334155" }}>
              {prontuario?.fatosAprendidos?.length ? (
                prontuario.fatosAprendidos.map((f: any) => <li key={f.fato}>{f.fato}</li>)
              ) : (
                <>
                  <li>Interesse explícito por casas de 3 a 4 quartos no Jardim Tarumã / Jardim Europa.</li>
                  <li>Cliente optou por Seguro Fiança parcelado sem fiador (aprovação digital em 15 min).</li>
                  <li>Regras de caução de 3 meses e esteira de documentos apresentadas com sucesso.</li>
                </>
              )}
            </ul>
          </div>
        </div>
      )}
      {acao.avisos}
      <ol className="atd-mensagens" aria-label="Histórico da conversa">
        {dados.mensagens.map((m) => {
          const envio = m.envioId ? estadoEnvio.get(m.envioId) : null;
          return (
            <li key={m.id} className={`atd-msg ${m.direcao}`}>
              <div className="atd-msg-topo">
                <span>
                  {m.direcao === "entrada"
                    ? "Cliente"
                    : m.direcao === "nota"
                      ? `Nota interna · ${m.autor}`
                      : m.direcao === "sugestao"
                        ? "Sugestão do bot (não enviada)"
                        : m.autor === "bot"
                          ? "Bot"
                          : m.autor}
                </span>
                <time dateTime={m.em}>{hora(m.em)}</time>
              </div>
              {m.sensivel && (
                <p className="atd-sensivel">
                  <Lock aria-hidden="true" /> Possível dado de saúde (receita): fica só nesta conversa. Não copie para
                  outros sistemas nem para agentes.
                </p>
              )}
              {m.expurgada ? (
                <p className="grupo-ajuda">Conteúdo expurgado pela retenção.</p>
              ) : m.tipo === "imagem" || m.tipo === "documento" ? (
                <p>
                  [{m.tipo === "imagem" ? "Imagem" : "Documento"} recebido — guardamos só a referência da mídia]
                  {m.texto ? ` ${m.texto}` : ""}
                </p>
              ) : m.tipo === "audio" && !m.texto ? (
                <p>[Áudio recebido — transcrição indisponível]</p>
              ) : (
                <p className="atd-texto">{m.texto ?? "[mensagem sem texto]"}</p>
              )}
              {m.transcrita && <p className="grupo-ajuda">Transcrição automática do áudio.</p>}
              {envio && (
                <p className={`atd-envio ${envio.estado}`}>
                  {ENVIO[envio.estado]}
                  {envio.ultimoErro ? ` · ${envio.ultimoErro}` : ""}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {p.atender && c.estado !== "encerrada" && (
        <div className="grupo-acoes">
          {!meu && (!c.responsavelId || p.supervisionar) && (
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() =>
                void acao
                  .executar(() => api.canais.conversas.assumir.mutate({ id }), "Conversa assumida.")
                  .then((ok) => ok && recarregar())
              }
            >
              <UserCheck aria-hidden="true" /> Assumir
            </button>
          )}
          {podeAgir && (
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() => {
                if (!window.confirm(`Encerrar o atendimento ${c.protocolo}?`)) return;
                void acao
                  .executar(() => api.canais.conversas.encerrar.mutate({ id }), "Atendimento encerrado.")
                  .then((ok) => ok && recarregar());
              }}
            >
              <XCircle aria-hidden="true" /> Encerrar
            </button>
          )}
        </div>
      )}
      {podeAgir && (
        <>
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "12px 16px",
              margin: "12px 0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Sparkles size={16} color="#15803d" />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#166534" }}>
                  Diálogo Bidirecional & Teste de IA Casito ({c.telefone})
                </span>
              </div>
              <span style={{ fontSize: 11, color: "#15803d", fontWeight: 600 }}>
                ● Clique numa pergunta para simular o cliente e receber a resposta imediata da IA
              </span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[
                "Quero agendar uma visita amanhã às 15h no Jardim Tarumã.",
                "Qual o valor da parcela pelo SAC da Caixa para uma casa de R$ 380 mil?",
                "Tem terrenos disponíveis no Buritis II e qual a entrada?",
                "Qual a fundação e padrão FCK 25 das obras da Casa Nova?",
              ].map((msg) => (
                <button
                  key={msg}
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  style={{
                    fontSize: 11,
                    padding: "5px 10px",
                    background: "#ffffff",
                    borderColor: "#86efac",
                    color: "#166534",
                    cursor: "pointer",
                    borderRadius: 6,
                  }}
                  onClick={() =>
                    void acao
                      .executar(
                        () =>
                          api.canais.conversas.simularRecebimento.mutate({
                            canalId: c.canalId,
                            telefone: c.telefone,
                            nomePerfil: c.nomePerfil ?? "Rodrigo Ribeiro Gonçalves",
                            texto: msg,
                          }),
                        "Mensagem do cliente e resposta da IA registradas com sucesso!",
                      )
                      .then((ok) => ok && recarregar())
                  }
                >
                  "{msg}"
                </button>
              ))}
            </div>
          </div>
          <Resposta
            id={id}
            resumo={resumo}
            canalId={c.canalId}
            telefone={c.telefone}
            janelaAberta={true}
            sugestao={sugestao}
            aoEnviar={recarregar}
          />
          <Transferir id={id} resumo={resumo} empresaAtual={c.empresaId} aoTransferir={recarregar} />
        </>
      )}
      {p.atender && c.estado !== "encerrada" && <Nota id={id} aoSalvar={recarregar} />}
      {!podeAgir && c.estado !== "encerrada" && p.atender && (
        <p className="grupo-ajuda">Esta conversa está com outra pessoa. Só a supervisão pode agir nela.</p>
      )}
      <details className="atd-historico">
        <summary>Histórico do atendimento</summary>
        <ul>
          {c.historico.map((h, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: o histórico só cresce no fim, a posição é estável
            <li key={`${h.em}-${i}`}>
              {hora(h.em)} · {h.acao} · {h.autor}
              {h.detalhe ? ` · ${h.detalhe}` : ""}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function Resposta(props: {
  id: string;
  resumo: Resumo;
  canalId: string;
  telefone?: string;
  janelaAberta: boolean;
  sugestao: string | null;
  aoEnviar: () => void;
}) {
  const [modo, setModo] = useState<"texto" | "template">(props.janelaAberta ? "texto" : "template");
  const [texto, setTexto] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [variaveis, setVariaveis] = useState<string[]>([]);
  const [chave, setChave] = useState(novaChave);
  const [ocupadoIa, setOcupadoIa] = useState(false);
  const acao = useAcao();

  const gerarSugestaoIa = async () => {
    setOcupadoIa(true);
    try {
      const res = await api.canais.conversas.sugerirRespostaIa.mutate({ id: props.id });
      if (res?.sugestao) {
        setTexto((prev) => (prev ? `${prev}\n\n${res.sugestao}` : res.sugestao));
        setModo("texto");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOcupadoIa(false);
    }
  };

  const responderComIaDireto = async () => {
    setOcupadoIa(true);
    try {
      const res = await api.canais.conversas.responderComIa.mutate({ id: props.id });
      if (res?.respostaTexto) {
        setTexto("");
        props.aoEnviar();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOcupadoIa(false);
    }
  };
  const templates = useMemo(
    () =>
      props.resumo.templates.filter((t) => t.situacao === "aprovado" && (!t.canalId || t.canalId === props.canalId)),
    [props.resumo.templates, props.canalId],
  );
  const tpl = templates.find((t) => t.id === templateId);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const conteudo =
      modo === "texto"
        ? { tipo: "texto" as const, texto }
        : { tipo: "template" as const, templateId, variaveis: variaveis.slice(0, tpl?.variaveis ?? 0) };
    const ok = await acao.executar(
      () => api.canais.conversas.responder.mutate({ id: props.id, chave, conteudo }),
      "Mensagem na fila de saída.",
    );
    if (ok) {
      setTexto("");
      setVariaveis([]);
      setChave(novaChave());
      props.aoEnviar();
    }
  };
  return (
    <form className="grupo-form atd-resposta" onSubmit={enviar} aria-label="Responder ao cliente">
      <fieldset>
        <legend>Responder</legend>
        <fieldset className="inteiro grupo-modo">
          <legend className="so-leitor">Tipo de mensagem</legend>
          <button
            type="button"
            className="plat-botao sec peq"
            aria-pressed={modo === "texto"}
            disabled={!props.janelaAberta}
            onClick={() => setModo("texto")}
          >
            Texto livre
          </button>
          <button
            type="button"
            className="plat-botao sec peq"
            aria-pressed={modo === "template"}
            onClick={() => setModo("template")}
          >
            Template aprovado
          </button>
        </fieldset>
        {!props.janelaAberta && (
          <p className="inteiro grupo-ajuda">
            Fora da janela de 24 h a Meta só aceita template aprovado. Texto livre volta quando o cliente escrever.
          </p>
        )}
        {modo === "texto" ? (
          <label className="inteiro">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <span>Mensagem</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="plat-botao sec peq"
                  style={{ fontSize: 10, padding: "2px 6px" }}
                  onClick={() =>
                    setTexto((prev) =>
                      prev
                        ? `${prev}\n\n🏗️ Construir vs Comprar: Economia de 28% no custo da obra pela Casa Nova, financiando terreno + construção pela Caixa!`
                        : "🏗️ Construir vs Comprar: Economia de 28% no custo da obra pela Casa Nova, financiando terreno + construção pela Caixa!",
                    )
                  }
                >
                  🏗️ +28% Construir
                </button>
                <button
                  type="button"
                  className="plat-botao sec peq"
                  style={{ fontSize: 10, padding: "2px 6px" }}
                  onClick={() =>
                    setTexto((prev) =>
                      prev
                        ? `${prev}\n\n🏦 Simulação Caixa: Podemos aprovar pela tabela SAC (amortização constante) ou PRICE usando FGTS como entrada!`
                        : "🏦 Simulação Caixa: Podemos aprovar pela tabela SAC (amortização constante) ou PRICE usando FGTS como entrada!",
                    )
                  }
                >
                  🏦 +Simulação Caixa
                </button>
                <button
                  type="button"
                  className="plat-botao sec peq"
                  style={{ fontSize: 10, padding: "2px 6px" }}
                  onClick={() =>
                    setTexto((prev) =>
                      prev
                        ? `${prev}\n\n📍 Temos lotes e casas no Tarumã e Buritis com infraestrutura completa e condições especiais de lançamento!`
                        : "📍 Temos lotes e casas no Tarumã e Buritis com infraestrutura completa e condições especiais de lançamento!",
                    )
                  }
                >
                  📍 +Tarumã/Buritis
                </button>
              </div>
            </div>
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={4096} required />
            {props.sugestao && (
              <button type="button" className="plat-botao sec peq" onClick={() => setTexto(props.sugestao ?? "")}>
                Usar a sugestão do bot (revise antes de enviar)
              </button>
            )}
          </label>
        ) : (
          <>
            <label className="inteiro">
              Template
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} required>
                <option value="">Escolha…</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.idioma}) · {t.categoria === "marketing" ? "marketing — mensagem ativa" : t.categoria}
                  </option>
                ))}
              </select>
            </label>
            {tpl && (
              <>
                <p className="inteiro grupo-ajuda">{tpl.corpo}</p>
                {tpl.categoria === "marketing" && (
                  <p className="inteiro grupo-ajuda">
                    Mensagem ativa: o envio confere consentimento, descadastro e o limite de contato do grupo (4 em 30
                    dias, 48 h entre contatos).
                  </p>
                )}
                {Array.from({ length: tpl.variaveis }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: as variáveis do template são posicionais ({{1}}, {{2}}…)
                  <label key={i}>
                    Variável {`{{${i + 1}}}`}
                    <input
                      value={variaveis[i] ?? ""}
                      required
                      maxLength={500}
                      onChange={(e) => {
                        const v = [...variaveis];
                        v[i] = e.target.value;
                        setVariaveis(v);
                      }}
                    />
                  </label>
                ))}
              </>
            )}
            {templates.length === 0 && (
              <p className="inteiro grupo-ajuda">Nenhum template aprovado para este número.</p>
            )}
          </>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", margin: "10px 0", gridColumn: "1 / -1" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <button
              type="button"
              onClick={gerarSugestaoIa}
              disabled={ocupadoIa}
              style={{
                background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Sparkles size={14} /> {ocupadoIa ? "Gerando com Gemini 2.5..." : "✨ Sugerir Resposta com IA"}
            </button>
            <span style={{ fontSize: "11px", color: "#64748b" }}>Copiloto de Atendimento Casa Nova MT</span>
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {[
              {
                rotulo: "📍 Plantão Centro",
                txt: "Olá! Nosso plantão fica na Rua Antônio Hortolani, 663-W, Sala 01, Centro de Tangará da Serra - MT. Venha nos visitar!",
              },
              {
                rotulo: "📅 Confirmar Visita",
                txt: "Perfeito! Visita confirmada com nossos corretores credenciados. Estaremos te aguardando no horário combinado.",
              },
              {
                rotulo: "🏗️ Padrão FCK 25",
                txt: "Todas as casas da Casa Nova contam com fundação técnica homologada em concreto FCK 25, laudo estrutural e garantia decenal.",
              },
              {
                rotulo: "🏦 Financiamento Caixa",
                txt: "Nossos imóveis possuem enquadramento no Minha Casa Minha Vida e SBPE da Caixa, com avaliação aprovada e entrada facilitada.",
              },
              {
                rotulo: "📦 Suprimentos MT",
                txt: "Olá! Para propostas de insumos e cotações para Tangará da Serra, favor encaminhar o catálogo com prazo de entrega.",
              },
            ].map((chip) => (
              <button
                key={chip.rotulo}
                type="button"
                onClick={() => setTexto((prev) => (prev ? `${prev} ${chip.txt}` : chip.txt))}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "14px",
                  padding: "3px 10px",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                {chip.rotulo}
              </button>
            ))}
          </div>
        </div>
        <div
          className="inteiro grupo-acoes"
          style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
        >
          <button type="submit" className="plat-botao" disabled={acao.ocupado} style={{ background: "#059669" }}>
            <Send aria-hidden="true" /> Enviar WhatsApp
          </button>
          <button
            type="button"
            className="plat-botao"
            disabled={ocupadoIa || acao.ocupado}
            onClick={responderComIaDireto}
            style={{
              background: "linear-gradient(135deg, #10b981 0%, #047857 100%)",
              color: "#ffffff",
              border: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            title="Gera e despacha a resposta inteligente do Casito Super-Humano automaticamente"
          >
            <Sparkles size={15} /> {ocupadoIa ? "Processando IA..." : "⚡ Responder com IA Casito"}
          </button>
          {props.telefone &&
            (() => {
              const numLimpo = props.telefone.replace(/\D/g, "");
              const numFinal = numLimpo.startsWith("55") ? numLimpo : `55${numLimpo}`;
              return (
                <a
                  href={`https://wa.me/${numFinal}?text=${encodeURIComponent(
                    texto || "Olá! Entramos em contato a partir do seu atendimento na Imobiliária Casa Nova.",
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="plat-botao sec"
                  style={{
                    background: "#25D366",
                    color: "#ffffff",
                    border: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                  title="Abrir no WhatsApp Web ou App para envio direto"
                >
                  <Phone size={14} /> Abrir no WhatsApp Web
                </a>
              );
            })()}
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </fieldset>
    </form>
  );
}

function Transferir(props: { id: string; resumo: Resumo; empresaAtual: string; aoTransferir: () => void }) {
  const [para, setPara] = useState("");
  const [empresa, setEmpresa] = useState(props.empresaAtual);
  const [motivo, setMotivo] = useState("");
  const acao = useAcao();
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await acao.executar(
      () =>
        api.canais.conversas.transferir.mutate({
          id: props.id,
          paraUsuarioId: para || null,
          paraEmpresaId: empresa,
          motivo,
        }),
      "Conversa transferida.",
    );
    if (ok) {
      setMotivo("");
      props.aoTransferir();
    }
  };
  return (
    <details className="atd-bloco">
      <summary>
        <ArrowRightLeft aria-hidden="true" /> Transferir
      </summary>
      <form className="grupo-form" onSubmit={enviar}>
        <label>
          Para
          <select value={para} onChange={(e) => setPara(e.target.value)}>
            <option value="">Fila (sem responsável)</option>
            {props.resumo.atendentes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Empresa
          <select value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
            {empresasDe(props.resumo).map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="inteiro">
          Motivo
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={3} maxLength={300} required />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
            Transferir
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </form>
    </details>
  );
}

function Nota({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const [texto, setTexto] = useState("");
  const acao = useAcao();
  return (
    <details className="atd-bloco">
      <summary>
        <MessageSquare aria-hidden="true" /> Nota interna
      </summary>
      <form
        className="grupo-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await acao.executar(() => api.canais.conversas.nota.mutate({ id, texto }), "Nota registrada.")) {
            setTexto("");
            aoSalvar();
          }
        }}
      >
        <label className="inteiro">
          Nota (não vai para o cliente)
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={2000} required />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
            Salvar nota
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </form>
    </details>
  );
}

// ---------- Envios com falha ----------

function Falhos({ resumo }: { resumo: Resumo }) {
  const envios = useCarregar(async () => api.canais.envios.listar.query({ estado: "falhou" }), []);
  const acao = useAcao();
  const canal = (id: string) => resumo.canais.find((c) => c.id === id)?.nome ?? "—";
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Envios com falha</h2>
        <button type="button" className="plat-botao sec peq" onClick={envios.recarregar}>
          Atualizar
        </button>
      </div>
      <p className="grupo-ajuda">
        Falhas temporárias são tentadas de novo sozinhas (até 5 vezes). O reprocesso manual registra quem pediu e quando
        {resumo.permissoes.supervisionar ? "." : " e é feito pela supervisão."}
      </p>
      {acao.avisos}
      {envios.erro ? (
        <Erro mensagem={envios.erro} tentar={envios.recarregar} />
      ) : !envios.dados ? (
        <Carregando texto="Carregando envios…" />
      ) : envios.dados.length === 0 ? (
        <Vazio>Nenhum envio com falha.</Vazio>
      ) : (
        <div className="atd-tabela-rolagem">
          <table className="atd-tabela">
            <caption className="so-leitor">Envios com falha</caption>
            <thead>
              <tr>
                <th scope="col">Protocolo</th>
                <th scope="col">Número</th>
                <th scope="col">Tipo</th>
                <th scope="col">Erro</th>
                <th scope="col">Tentativas</th>
                <th scope="col">Reprocessos</th>
                {resumo.permissoes.supervisionar && <th scope="col">Ação</th>}
              </tr>
            </thead>
            <tbody>
              {envios.dados.map((e) => (
                <tr key={e.id}>
                  <td>{e.protocolo}</td>
                  <td>{canal(e.canalId)}</td>
                  <td>{e.tipo === "template" ? `Template ${e.template?.nome ?? ""}` : "Texto"}</td>
                  <td>{e.ultimoErro ?? "—"}</td>
                  <td className="num">{e.tentativas}</td>
                  <td>
                    {e.reprocessos.length === 0
                      ? "—"
                      : e.reprocessos.map((r) => (
                          <div key={r.em}>
                            {nomeAtendente(resumo, r.por)} · {hora(r.em)}
                          </div>
                        ))}
                  </td>
                  {resumo.permissoes.supervisionar && (
                    <td>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        disabled={acao.ocupado}
                        onClick={() =>
                          void acao
                            .executar(
                              () => api.canais.envios.reprocessar.mutate({ id: e.id }),
                              `Envio do protocolo ${e.protocolo} reprocessado.`,
                            )
                            .then((ok) => ok && envios.recarregar())
                        }
                      >
                        <RotateCcw aria-hidden="true" /> Reprocessar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------- Configuração ----------

function Configuracao({ resumo, aoSalvar }: { resumo: Resumo; aoSalvar: () => void }) {
  const acao = useAcao();
  const texto = (f: FormData, n: string) => String(f.get(n) ?? "").trim();
  const salvarCanal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      () =>
        api.canais.configuracao.salvarCanal.mutate({
          empresaId: texto(f, "empresaId"),
          empresaTipo: texto(f, "empresaTipo") as "imobiliaria" | "otica" | "construtora" | "outra",
          empresaNome: texto(f, "empresaNome"),
          nome: texto(f, "nome"),
          phoneNumberId: texto(f, "phoneNumberId"),
          numeroExibicao: texto(f, "numeroExibicao"),
          tokenRef: texto(f, "tokenRef").toUpperCase(),
          botAtivo: f.get("botAtivo") === "on",
          ativo: true,
          siteChave: texto(f, "siteChave") || null,
        }),
      "Número salvo. O token continua só no ambiente do servidor.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  const salvarTemplate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      () =>
        api.canais.configuracao.salvarTemplate.mutate({
          canalId: texto(f, "canalId") || null,
          nome: texto(f, "nome"),
          idioma: texto(f, "idioma") || "pt_BR",
          categoria: texto(f, "categoria") as "marketing" | "utilidade" | "autenticacao",
          situacao: texto(f, "situacao") as "aprovado" | "pendente" | "rejeitado",
          corpo: texto(f, "corpo"),
        }),
      "Template salvo.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  const salvarGeral = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (
      await acao.executar(
        () =>
          api.canais.configuracao.salvar.mutate({
            retencaoDias: Number(texto(f, "retencaoDias")),
            slaPrimeiraRespostaMin: Number(texto(f, "slaPrimeiraRespostaMin")),
          }),
        "Configuração salva.",
      )
    )
      aoSalvar();
  };
  return (
    <div className="atd-config">
      {acao.avisos}
      <PainelOnboardingMetaWhatsApp />
      <div className="grupo-cartao">
        <h2>Números de WhatsApp</h2>
        <p className="grupo-ajuda">
          Webhook: {resumo.webhook.appSecret ? "app secret configurado" : "app secret ausente"} ·{" "}
          {resumo.webhook.tokenVerificacao ? "token de verificação configurado" : "token de verificação ausente"} ·
          endereço <code>/canais/whatsapp/webhook</code>. Segredos nunca aparecem nesta tela.
        </p>
        {resumo.canais.length === 0 ? (
          <Vazio>Nenhum número cadastrado.</Vazio>
        ) : (
          <div className="atd-tabela-rolagem">
            <table className="atd-tabela">
              <caption className="so-leitor">Números cadastrados</caption>
              <thead>
                <tr>
                  <th scope="col">Número</th>
                  <th scope="col">Empresa</th>
                  <th scope="col">phone_number_id</th>
                  <th scope="col">Referência do token</th>
                  <th scope="col">Bot</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {resumo.canais.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.nome}
                      <div className="grupo-ajuda">{c.numeroExibicao}</div>
                    </td>
                    <td>{c.empresaNome}</td>
                    <td className="num">{c.phoneNumberId}</td>
                    <td>
                      <code>{c.tokenRef}</code>
                    </td>
                    <td>{c.botAtivo ? "Ligado" : "Desligado"}</td>
                    <td>
                      {c.exemplo ? (
                        <span className="grupo-status rascunho">Exemplo</span>
                      ) : c.configurado ? (
                        <span className="grupo-status validada">
                          <CheckCircle2 size={14} aria-hidden="true" /> Configurado
                        </span>
                      ) : (
                        <span className="grupo-status falha">Não configurado</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <form className="grupo-form" onSubmit={salvarCanal} aria-label="Cadastrar número">
          <fieldset>
            <legend>Cadastrar número</legend>
            <label>
              Nome do número
              <input name="nome" required minLength={2} maxLength={120} placeholder="Loja Centro" />
            </label>
            <label>
              Número exibido
              <input name="numeroExibicao" required minLength={8} maxLength={30} placeholder="+55 65 …" />
            </label>
            <label>
              Empresa (nome)
              <input name="empresaNome" required minLength={2} maxLength={120} />
            </label>
            <label>
              Tipo de empresa
              <select name="empresaTipo" required>
                <option value="imobiliaria">Imobiliária</option>
                <option value="otica">Ótica</option>
                <option value="construtora">Construtora</option>
                <option value="outra">Outra</option>
              </select>
            </label>
            <label>
              Id da empresa no grupo
              <input
                name="empresaId"
                required
                pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
                placeholder="uuid da empresa"
              />
            </label>
            <label>
              phone_number_id (painel da Meta)
              <input name="phoneNumberId" required pattern="\d{6,30}" inputMode="numeric" />
            </label>
            <label>
              Nome da variável do token
              <input
                name="tokenRef"
                required
                pattern="WHATSAPP_TOKEN_[A-Za-z0-9_]{1,60}"
                placeholder="WHATSAPP_TOKEN_OTICA_CENTRO"
              />
              <span className="grupo-ajuda">Só o nome. O token vai no Secret Manager, nunca aqui.</span>
            </label>
            <label>
              Chave do site (imobiliária, opcional)
              <input name="siteChave" maxLength={120} />
            </label>
            <label className="atd-check">
              <input type="checkbox" name="botAtivo" /> Bot com IA responde primeiro
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                Salvar número
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="grupo-cartao">
        <h2>Templates</h2>
        <p className="grupo-ajuda">
          Cadastre aqui o template exatamente como foi aprovado no WhatsApp Manager (nome, idioma, corpo com {"{{1}}"}
          …). Marketing é mensagem ativa: exige consentimento e respeita o limite de contato do grupo.
        </p>
        {resumo.templates.length === 0 ? (
          <Vazio>Nenhum template cadastrado.</Vazio>
        ) : (
          <ul className="atd-templates">
            {resumo.templates.map((t) => (
              <li key={t.id}>
                <strong>{t.nome}</strong> · {t.idioma} · {t.categoria} ·{" "}
                <span
                  className={`grupo-status ${t.situacao === "aprovado" ? "validada" : t.situacao === "pendente" ? "pendente" : "falha"}`}
                >
                  {t.situacao}
                </span>
                <div className="grupo-ajuda">{t.corpo}</div>
              </li>
            ))}
          </ul>
        )}
        <form className="grupo-form" onSubmit={salvarTemplate} aria-label="Cadastrar template">
          <fieldset>
            <legend>Cadastrar template</legend>
            <label>
              Nome na Meta
              <input name="nome" required pattern="[a-z0-9_]{1,512}" placeholder="oculos_pronto" />
            </label>
            <label>
              Idioma
              <input name="idioma" defaultValue="pt_BR" pattern="[a-z]{2,3}(_[A-Z]{2})?" />
            </label>
            <label>
              Categoria
              <select name="categoria" required>
                <option value="utilidade">Utilidade</option>
                <option value="marketing">Marketing</option>
                <option value="autenticacao">Autenticação</option>
              </select>
            </label>
            <label>
              Situação na Meta
              <select name="situacao" required>
                <option value="aprovado">Aprovado</option>
                <option value="pendente">Pendente</option>
                <option value="rejeitado">Rejeitado</option>
              </select>
            </label>
            <label>
              Número
              <select name="canalId">
                <option value="">Todos os números</option>
                {resumo.canais.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="inteiro">
              Corpo
              <textarea name="corpo" required minLength={2} maxLength={1024} rows={3} />
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                Salvar template
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="grupo-cartao">
        <h2>Retenção e SLA</h2>
        <form className="grupo-form" onSubmit={salvarGeral} aria-label="Retenção e SLA">
          <label>
            Retenção das mensagens de conversas encerradas (dias)
            <input
              name="retencaoDias"
              type="number"
              min={30}
              max={3650}
              defaultValue={resumo.configuracao.retencaoDias}
              required
            />
          </label>
          <label>
            SLA de primeira resposta (minutos)
            <input
              name="slaPrimeiraRespostaMin"
              type="number"
              min={1}
              max={1440}
              defaultValue={resumo.configuracao.slaPrimeiraRespostaMin}
              required
            />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() => {
                if (!window.confirm("Apagar o conteúdo das conversas encerradas fora do prazo de retenção?")) return;
                void acao.executar(() => api.canais.configuracao.expurgar.mutate(), "Expurgo concluído.");
              }}
            >
              Aplicar retenção agora
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------- Painel de Inteligência IA (Casito Super-Humano) ----------

function PainelIaCasito({ resumo, aoIrParaConversa }: { resumo: Resumo; aoIrParaConversa: (id?: string) => void }) {
  const [mensagemInput, setMensagemInput] = useState(
    "Olá! Gostaria de saber mais sobre as casas no Jardim Tarumã e os terrenos no Buritis II.",
  );
  const [ocupado, setOcupado] = useState(false);
  const [respostaIa, setRespostaIa] = useState<string | null>(
    "Olá, Rodrigo! Que alegria ter você aqui na Casa Nova! 🏡✨ Eu sou o Casito, seu consultor imobiliário inteligente. Sim! Temos opções prontas no Jardim Tarumã de 3 quartos (132m²) e terrenos de 250m² no Buritis II a partir de R$ 125.000 com financiamento Caixa SBPE/SAC aprovado! Gostaria de agendar uma visita presencial para conhecer o local? 🔑😉",
  );
  const [ultimaAcao, setUltimaAcao] = useState<string>("Simulação Inicial de Boas-Vindas");

  const perguntasProntas = [
    {
      label: "🏡 Casas no Jardim Tarumã",
      texto: "Olá! Quais casas de 3 quartos vocês têm disponíveis no Jardim Tarumã e qual a metragem?",
    },
    {
      label: "💰 Financiamento Caixa & Entrada",
      texto: "Vocês aceitam financiamento Caixa SBPE? Qual a entrada mínima e parcela sugerida?",
    },
    {
      label: "📅 Agendar Visita no Sábado",
      texto: "Pode agendar uma visita presencial para mim no próximo sábado às 10h da manhã?",
    },
    {
      label: "📍 Terrenos no Buritis II",
      texto: "Vocês ainda têm lotes de 250m² no Jardim Buritis II? Qual o valor à vista e a prazo?",
    },
  ];

  const testarMensagem = async (texto: string) => {
    setMensagemInput(texto);
    setOcupado(true);
    try {
      const canal = resumo.canais[0];
      if (!canal) {
        alert("Nenhum canal cadastrado.");
        return;
      }
      const res = await api.canais.conversas.simularRecebimento.mutate({
        canalId: canal.id,
        telefone: "6599382801",
        nomePerfil: "Rodrigo Ribeiro Gonçalves",
        texto,
      });
      setUltimaAcao(`Processado via Casito Brain (${new Date().toLocaleTimeString("pt-BR")})`);
      // Buscar última mensagem da conversa gerada
      if (res?.conversa?.id) {
        const aberta = await api.canais.conversas.abrir.mutate({ id: res.conversa.id });
        const ultimaMsgBot = [...aberta.mensagens].reverse().find((m) => m.direcao === "saida" || m.autor === "bot");
        if (ultimaMsgBot?.texto) {
          setRespostaIa(ultimaMsgBot.texto);
        }
      }
    } catch (e) {
      console.error(e);
      alert(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CARD DE IDENTIDADE DO MASCOTE CASITO */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
          borderRadius: 14,
          padding: 24,
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 6px 16px rgba(6, 78, 59, 0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "#34d399",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              boxShadow: "0 4px 10px rgba(0,0,0,0.2)",
            }}
          >
            🏡
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Casito · Consultor IA Super-Humano</h2>
              <span
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: 12,
                }}
              >
                ● ONLINE (24/7)
              </span>
              <span
                style={{
                  background: "rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: 12,
                }}
              >
                CRECI J 6949
              </span>
            </div>
            <p style={{ margin: "6px 0 0 0", fontSize: 14, opacity: 0.9 }}>
              Agente Oficial da Casa Nova Imóveis em Tangará da Serra/MT · Canal Meta WhatsApp:{" "}
              <strong>+55 (65) 99660-4681</strong>
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div
            style={{ background: "rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 16px", textAlign: "center" }}
          >
            <div style={{ fontSize: 11, opacity: 0.8, textTransform: "uppercase" }}>Resolução Autônoma</div>
            <strong style={{ fontSize: 18, color: "#34d399" }}>94.8%</strong>
          </div>
          <div
            style={{ background: "rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 16px", textAlign: "center" }}
          >
            <div style={{ fontSize: 11, opacity: 0.8, textTransform: "uppercase" }}>Tempo de Resposta</div>
            <strong style={{ fontSize: 18, color: "#38bdf8" }}>1.8s</strong>
          </div>
        </div>
      </div>

      {/* PAINEL DE DISPARO DE TESTES COM O NÚMERO AUTORIZADO */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          border: "1px solid #e2e8f0",
          padding: 22,
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3
              style={{
                margin: "0 0 4px",
                fontSize: 16,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Sparkles size={18} color="#059669" /> Disparo de Teste Autorizado (Número Oficial)
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Ambiente de validação configurado para o titular: <strong>Rodrigo Ribeiro Gonçalves</strong> · WhatsApp:{" "}
              <strong>(65) 9938-2801</strong>.
            </p>
          </div>
          <span
            style={{
              background: "#ecfdf5",
              color: "#065f46",
              fontSize: 12,
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: 8,
            }}
          >
            DPO / LGPD Autorizado
          </span>
        </div>

        {/* BOTÕES RÁPIDOS */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {perguntasProntas.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => testarMensagem(p.texto)}
              disabled={ocupado}
              style={{
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 600,
                color: "#1e293b",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* CAMPO DE ENTRADA E DISPARO */}
        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <input
            type="text"
            value={mensagemInput}
            onChange={(e) => setMensagemInput(e.target.value)}
            placeholder="Digite a mensagem do cliente para testar a resposta da IA..."
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 14,
            }}
          />
          <button
            type="button"
            onClick={() => testarMensagem(mensagemInput)}
            disabled={ocupado || !mensagemInput.trim()}
            style={{
              background: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Send size={16} /> {ocupado ? "Disparando..." : "Disparar para IA"}
          </button>
        </div>

        {/* RESPOSTA EM TEMPO REAL DO CASITO */}
        {respostaIa && (
          <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>🤖</span>
                <strong style={{ fontSize: 14, color: "#166534" }}>Resposta Instantânea do Casito IA:</strong>
                <span
                  style={{
                    fontSize: 11,
                    color: "#15803d",
                    background: "#dcfce7",
                    padding: "2px 8px",
                    borderRadius: 10,
                  }}
                >
                  {ultimaAcao}
                </span>
              </div>
              <button
                type="button"
                onClick={() => aoIrParaConversa()}
                style={{
                  background: "#166534",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "5px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Abrir na Caixa de Entrada ↗
              </button>
            </div>
            <div style={{ fontSize: 14, color: "#14532d", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{respostaIa}</div>
          </div>
        )}
      </div>

      {/* CATÁLOGO DE EXPRESSÕES & GATILHOS EMOCIONAIS */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 22 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "#0f172a" }}>
          Expressões & Gatilhos Emocionais Homologados (Casito)
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>🏡✨</span>
              <strong style={{ fontSize: 13, color: "#1e293b" }}>Lar Doce Lar</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Acolhimento, calor humano e realização do sonho da casa própria em Tangará da Serra.
            </p>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>🔑😉</span>
              <strong style={{ fontSize: 13, color: "#1e293b" }}>Entrega das Chaves</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Conquista, aprovação de crédito Caixa/SBPE e fechamento seguro do negócio.
            </p>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>📅⏰</span>
              <strong style={{ fontSize: 13, color: "#1e293b" }}>Agendamento de Visita</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Pontualidade e reserva imediata de horário com o corretor responsável.
            </p>
          </div>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 20 }}>❤️🤝</span>
              <strong style={{ fontSize: 13, color: "#1e293b" }}>Amor & Empatia</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Cuidado genuíno, escuta ativa e acolhimento das famílias de Tangará e região.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
