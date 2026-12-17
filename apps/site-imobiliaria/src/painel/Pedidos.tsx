import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Hammer,
  History,
  MessageCircle,
  Users,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import BuscaResponsavel from "../componentes/BuscaResponsavel";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro, type Pedido, SITE } from "../lib/api";
import {
  calcularSlaAtendimento,
  extrairMetadadosCrm,
  obterLabelMotivoPerda,
  paginarColecao,
} from "../lib/crmMetadados";
import { dataCurta, haQuanto, linkWhatsApp, reais, telefone } from "../lib/formato";
import { ehGamaPatrimonial, useCarregar, useSite } from "../lib/marca";
import { ehPedidoResolve } from "../lib/resolveStorage";
import { useBuscaPrivada } from "../lib/useBuscaPrivada";
import { gerarRotaConversaMonitorada } from "../lib/whatsapp-monitorado";
import { AgendarVisita } from "./AgendarVisita";
import { ModalFechamentoNegocio, ModalHistoricoMovimentacoes, ModalMotivoPerda } from "./gestao/ModaisCrm";
import { filtrarOperacao } from "./gestao/operacao";
import { useRaizGestao } from "./gestao/rotas";
import { NovoPedido } from "./NovoPedido";
import { ProximaAcao } from "./ProximaAcao";
import { ErroPainel } from "./Resumo";
import { SelecoesPedido } from "./SelecoesPedido";

const TIPO: Record<string, string> = {
  visita: "Visita",
  proposta: "Proposta",
  interesse: "Dúvida",
  encomenda: "Encomenda",
  anunciar: "Quer anunciar",
  contato: "Contato",
  simulacao: "Financiamento",
};
const SITUACAO: Record<string, string> = {
  novo: "Novo",
  em_atendimento: "Em atendimento",
  visita_agendada: "Visita agendada",
  proposta: "Em proposta",
  ganho: "Negócio fechado",
  perdido: "Encerrado",
};
const PERIODO: Record<string, string> = { manha: "manhã", tarde: "tarde", noite: "fim de tarde" };

type PessoaEquipe = { id: string; nome: string };
export function Pedidos() {
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const [equipe, setEquipe] = useState<PessoaEquipe[]>([]);
  useEffect(() => {
    let vivo = true;
    fetch("/painel/equipe", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((p) => {
        if (vivo) setEquipe(p);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  const raiz = useRaizGestao();
  const local = useLocation();
  const voltar = (local.state as { voltar?: unknown } | null)?.voltar;
  const retorno = typeof voltar === "string" && voltar.startsWith(`${raiz}/`) ? voltar : `${raiz}/pedidos`;
  const [params, setParams] = useSearchParams();
  const statusParametro = params.get("status") ?? "";
  const status = Object.hasOwn(SITUACAO, statusParametro) ? (statusParametro as Pedido["status"]) : "";
  const [abaModulo, setAbaModulo] = useState<"imobiliaria" | "resolve">(() => {
    if (ehGama) return "imobiliaria";
    const m = params.get("modulo") || params.get("origem");
    return m === "resolve" ? "resolve" : "imobiliaria";
  });

  useEffect(() => {
    if (ehGama && (params.has("modulo") || params.has("origem"))) {
      const prox = new URLSearchParams(params);
      prox.delete("modulo");
      prox.delete("origem");
      setParams(prox, { replace: true });
    }
  }, [ehGama, params, setParams]);

  const { termo, pesquisar, filtros } = useBuscaPrivada(params, setParams);
  const id = params.get("id");
  // Paginação e controle de exibição de pedidos
  const [pagina, setPagina] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(15);
  // biome-ignore lint/correctness/useExhaustiveDependencies: resetar pagina quando filtros de busca ou modulo mudam
  useEffect(() => {
    setPagina(1);
  }, [termo, status, abaModulo]);
  const r = useCarregar(
    () => api.imobiliaria.admin.pedidos.listar.query({ site: SITE, status: status ? [status] : undefined }),
    [status],
  );
  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  const todosFiltrados = filtrarOperacao(r.dados ?? [], filtros);
  const pedidosImobiliaria = todosFiltrados.filter((p) => !ehPedidoResolve(p));
  const pedidosResolve = todosFiltrados.filter((p) => ehPedidoResolve(p));
  const visiveis = (ehGama || abaModulo !== "resolve" ? pedidosImobiliaria : pedidosResolve).filter(
    (p) => !id || p.id === id,
  );
  // Paginação da lista de pedidos
  const paginacao = paginarColecao(visiveis, pagina, itensPorPagina);
  const itensExibidos = id ? visiveis : paginacao.itens;
  return (
    <div className="painel-pagina">
      <h1>{id ? "Detalhes do pedido" : "Pedidos"}</h1>
      {!id && <NovoPedido aoSalvar={r.recarregar} />}
      {id ? (
        <Link to={retorno}>← Voltar para o atendimento</Link>
      ) : (
        <label className="gestao-busca">
          <span className="so-leitor">Buscar pedidos</span>
          <input
            placeholder="Nome, telefone, protocolo ou imóvel"
            value={termo}
            onChange={(e) => pesquisar(e.target.value)}
          />
        </label>
      )}
      {!id && !ehGama && (
        <div
          style={{
            display: "flex",
            gap: 12,
            marginBottom: 16,
            borderBottom: "2px solid #e2e8f0",
            paddingBottom: 8,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setAbaModulo("imobiliaria");
              const prox = new URLSearchParams(params);
              prox.delete("modulo");
              setParams(prox);
            }}
            style={{
              background: "none",
              border: "none",
              borderBottom: abaModulo === "imobiliaria" ? "3px solid #0284c7" : "none",
              color: abaModulo === "imobiliaria" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: 14,
              padding: "8px 16px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Building2 size={16} />
            Imobiliária (Imóveis)
            <span
              style={{
                background: abaModulo === "imobiliaria" ? "#0284c7" : "#e2e8f0",
                color: abaModulo === "imobiliaria" ? "#ffffff" : "#475569",
                borderRadius: 12,
                padding: "2px 8px",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {pedidosImobiliaria.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAbaModulo("resolve");
              const prox = new URLSearchParams(params);
              prox.set("modulo", "resolve");
              setParams(prox);
            }}
            style={{
              background: "none",
              border: "none",
              borderBottom: abaModulo === "resolve" ? "3px solid #16a34a" : "none",
              color: abaModulo === "resolve" ? "#16a34a" : "#64748b",
              fontWeight: 700,
              fontSize: 14,
              padding: "8px 16px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Wrench size={16} />
            Resolve Guimarães (Serviços & Manutenção)
            <span
              style={{
                background: abaModulo === "resolve" ? "#16a34a" : "#fed7aa",
                color: abaModulo === "resolve" ? "#ffffff" : "#9a3412",
                borderRadius: 12,
                padding: "2px 8px",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {pedidosResolve.length}
            </span>
          </button>
        </div>
      )}

      {!ehGama && abaModulo === "imobiliaria" && pedidosResolve.length > 0 && !id && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: 8,
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Wrench size={20} color="#059669" />
            <div>
              <strong style={{ color: "#065f46", fontSize: 14 }}>
                {pedidosResolve.length} pedido(s) da Loja Resolve recebido(s)
              </strong>
              <p style={{ margin: "2px 0 0", color: "#047857", fontSize: 12 }}>
                Estes atendimentos foram separados da imobiliária e direcionados ao Módulo Resolve.
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setAbaModulo("resolve")}
              style={{
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Ver Pedidos Resolve ({pedidosResolve.length})
            </button>
            <Link
              to="/plataforma/erp?area=resolve_servicos&tab=operacao_dia"
              style={{
                background: "#0f172a",
                color: "#ffffff",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Abrir no Módulo Resolve (OS 360) →
            </Link>
          </div>
        </div>
      )}

      {!id && (
        <div className="pilulas">
          {["", ...Object.keys(SITUACAO)].map((s) => (
            <button
              key={s || "todos"}
              type="button"
              aria-pressed={status === s}
              className={status === s ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                s ? proximo.set("status", s) : proximo.delete("status");
                setParams(proximo);
              }}
            >
              {s ? SITUACAO[s] : "Todos"}
            </button>
          ))}
        </div>
      )}
      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : visiveis.length === 0 ? (
        <div className="vazio">
          <p>
            Nenhum pedido{" "}
            {id
              ? "encontrado com este identificador"
              : termo
                ? "encontrado nesta busca"
                : status
                  ? `com a situação "${SITUACAO[status]}"`
                  : "ainda"}
            . Os pedidos do site, do WhatsApp e dos portais aparecem aqui.
          </p>
        </div>
      ) : (
        <>
          {/* BARRA SUPERIOR DE PAGINAÇÃO */}
          {!id && visiveis.length > 0 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 14px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                marginBottom: "14px",
                fontSize: "0.82rem",
                color: "#475569",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <strong>
                  Exibindo {paginacao.de}–{paginacao.ate}
                </strong>{" "}
                de <strong>{paginacao.total}</strong> pedidos
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span>Itens por página:</span>
                  <select
                    value={itensPorPagina}
                    onChange={(e) => {
                      setItensPorPagina(Number(e.target.value));
                      setPagina(1);
                    }}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "0.80rem",
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
                <div style={{ display: "flex", gap: "4px" }}>
                  <button
                    type="button"
                    disabled={paginacao.pagina <= 1}
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: paginacao.pagina <= 1 ? "#f1f5f9" : "#ffffff",
                      cursor: paginacao.pagina <= 1 ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    ‹ Anterior
                  </button>
                  <span style={{ padding: "4px 8px", fontWeight: 700 }}>
                    {paginacao.pagina} / {paginacao.totalPaginas}
                  </span>
                  <button
                    type="button"
                    disabled={paginacao.pagina >= paginacao.totalPaginas}
                    onClick={() => setPagina((p) => Math.min(paginacao.totalPaginas, p + 1))}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: paginacao.pagina >= paginacao.totalPaginas ? "#f1f5f9" : "#ffffff",
                      cursor: paginacao.pagina >= paginacao.totalPaginas ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Próxima ›
                  </button>
                </div>
              </div>
            </div>
          )}

          <ul className="pedidos">
            {itensExibidos.map((p) =>
              !ehGama && ehPedidoResolve(p) ? (
                <CartaoPedidoResolve
                  key={p.id}
                  pedido={p}
                  aoMudar={r.recarregar}
                  destaque={params.get("id") === p.id}
                />
              ) : (
                <CartaoPedido
                  equipe={equipe}
                  key={p.id}
                  pedido={p}
                  aoMudar={r.recarregar}
                  destaque={params.get("id") === p.id}
                />
              ),
            )}
          </ul>

          {/* BARRA INFERIOR DE PAGINAÇÃO */}
          {!id && paginacao.totalPaginas > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                marginTop: "20px",
                padding: "12px",
              }}
            >
              <button
                type="button"
                disabled={paginacao.pagina <= 1}
                onClick={() => setPagina(1)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: paginacao.pagina <= 1 ? "#f1f5f9" : "#ffffff",
                  cursor: paginacao.pagina <= 1 ? "not-allowed" : "pointer",
                  fontSize: "0.82rem",
                }}
              >
                « Primeira
              </button>
              <button
                type="button"
                disabled={paginacao.pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: paginacao.pagina <= 1 ? "#f1f5f9" : "#ffffff",
                  cursor: paginacao.pagina <= 1 ? "not-allowed" : "pointer",
                  fontSize: "0.82rem",
                }}
              >
                ‹ Anterior
              </button>
              <span style={{ fontSize: "0.85rem", fontWeight: 700, margin: "0 8px" }}>
                Página {paginacao.pagina} de {paginacao.totalPaginas}
              </span>
              <button
                type="button"
                disabled={paginacao.pagina >= paginacao.totalPaginas}
                onClick={() => setPagina((p) => Math.min(paginacao.totalPaginas, p + 1))}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: paginacao.pagina >= paginacao.totalPaginas ? "#f1f5f9" : "#ffffff",
                  cursor: paginacao.pagina >= paginacao.totalPaginas ? "not-allowed" : "pointer",
                  fontSize: "0.82rem",
                }}
              >
                Próxima ›
              </button>
              <button
                type="button"
                disabled={paginacao.pagina >= paginacao.totalPaginas}
                onClick={() => setPagina(paginacao.totalPaginas)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: paginacao.pagina >= paginacao.totalPaginas ? "#f1f5f9" : "#ffffff",
                  cursor: paginacao.pagina >= paginacao.totalPaginas ? "not-allowed" : "pointer",
                  fontSize: "0.82rem",
                }}
              >
                Última »
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CartaoPedido({
  pedido: p,
  aoMudar,
  destaque,
  equipe,
}: {
  pedido: Pedido;
  aoMudar: () => void;
  destaque: boolean;
  equipe: PessoaEquipe[];
}) {
  const raiz = useRaizGestao();
  const site = useSite();
  const ambiente = useAmbiente();
  const [responsavel, setResponsavel] = useState(p.responsavelId ?? "");
  useEffect(() => setResponsavel(p.responsavelId ?? ""), [p.responsavelId]);
  const [obs, setObs] = useState(p.observacoesInternas ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [modalFechamento, setModalFechamento] = useState(false);
  const [modalPerda, setModalPerda] = useState(false);
  const [modalHistorico, setModalHistorico] = useState(false);
  const [aviso, setAviso] = useState("");
  const emCurso = useRef(false);
  const atualizar = async (mudanca: {
    status?: Pedido["status"];
    observacoesInternas?: string | null;
    responsavelId?: string | null;
    imovelCodigo?: string;
    valorFechamento?: number;
    motivoPerda?: string;
    detalhePerda?: string;
  }) => {
    if (emCurso.current) return;
    emCurso.current = true;
    setSalvando(true);
    setAviso("");
    setErro(null);
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: p.id, ...mudanca });
      setAviso("Pedido atualizado.");
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      emCurso.current = false;
      setSalvando(false);
    }
  };

  const handleTrocarSituacao = (novaSituacao: Pedido["status"]) => {
    if (novaSituacao === p.status) return;

    // Regra de passagem: Fechado exige imóvel e valor
    if (novaSituacao === "ganho" && (!p.proposta?.valor || !p.imovelCodigo)) {
      setModalFechamento(true);
      return;
    }

    // Regra de passagem: Encerrado exige motivo de perda
    if (novaSituacao === "perdido") {
      setModalPerda(true);
      return;
    }

    atualizar({ status: novaSituacao });
  };
  const whats = linkWhatsApp(
    p.telefone,
    `Olá, ${p.nome.split(" ")[0]}! Aqui é da ${site.marca.nomeCurto}, sobre o seu pedido ${p.protocolo}${p.imovelCodigo ? ` do imóvel ${p.imovelCodigo}` : ""}.`,
  );
  return (
    <li className={`pedido ${p.status === "novo" ? "pedido-novo" : ""} ${destaque ? "pedido-destaque" : ""}`}>
      <div className="pedido-cabeca">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span className={`tipo tipo-${p.tipo}`}>{TIPO[p.tipo]}</span>
          <strong>{p.nome}</strong>

          {/* SLA E PRAZOS DE ATENDIMENTO VISÍVEIS */}
          {(() => {
            const sla = calcularSlaAtendimento(p);
            return (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: "12px",
                  background: sla.badgeCor.bg,
                  color: sla.badgeCor.text,
                  border: `1px solid ${sla.badgeCor.border}`,
                }}
                title="SLA de Atendimento"
              >
                <Clock size={11} />
                {sla.badgeTexto}
              </span>
            );
          })()}

          {/* RESPONSÁVEL VISÍVEL NO CARTÃO */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "0.74rem",
              padding: "2px 8px",
              borderRadius: "12px",
              background: p.responsavelId ? "#eff6ff" : "#fefce8",
              color: p.responsavelId ? "#1d4ed8" : "#854d0e",
              border: `1px solid ${p.responsavelId ? "#bfdbfe" : "#fef08a"}`,
              fontWeight: 600,
            }}
          >
            <Users size={12} />
            {p.responsavelId ? `Corretor: ${p.responsavelId}` : "Sem responsável atribuído"}
          </span>
        </div>
        <span className="nota">
          {haQuanto(p.criadoEm)} · {p.protocolo} · via {p.origem}
        </span>
      </div>
      <div className="pedido-corpo">
        {(() => {
          const meta = extrairMetadadosCrm(p.observacoesInternas);
          if (p.status === "perdido" && meta.motivoPerda) {
            return (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "6px",
                  padding: "6px 10px",
                  marginBottom: "8px",
                  fontSize: "0.80rem",
                  color: "#991b1b",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AlertCircle size={14} />
                <span>
                  <strong>Motivo do encerramento:</strong> {obterLabelMotivoPerda(meta.motivoPerda)}
                  {meta.detalhePerda ? ` (${meta.detalhePerda})` : ""}
                </span>
              </div>
            );
          }
          if (p.status === "ganho" && (meta.valorFechamento || meta.imovelCodigoFechamento)) {
            return (
              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  borderRadius: "6px",
                  padding: "6px 10px",
                  marginBottom: "8px",
                  fontSize: "0.80rem",
                  color: "#065f46",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle2 size={14} />
                <span>
                  <strong>Negócio Fechado:</strong> Imóvel{" "}
                  {meta.imovelCodigoFechamento || p.imovelCodigo || "Vinculado"} · Valor:{" "}
                  {reais(meta.valorFechamento || p.proposta?.valor || 0)}
                </span>
              </div>
            );
          }
          return null;
        })()}
        <p>
          <a href={`tel:${p.telefone}`}>{telefone(p.telefone)}</a>
          {p.email && (
            <>
              {" "}
              · <a href={`mailto:${p.email}`}>{p.email}</a>
            </>
          )}
        </p>
        {p.imovelCodigo && (
          <p>
            Imóvel <Link to={`${raiz}/imoveis/${p.imovelId}`}>{p.imovelCodigo}</Link>
          </p>
        )}
        {p.visita && (
          <p>
            Quer visitar em <strong>{dataCurta(`${p.visita.data}T12:00:00`)}</strong>, de {PERIODO[p.visita.periodo]}
          </p>
        )}
        {p.proposta && (
          <p>
            Oferece <strong>{reais(p.proposta.valor)}</strong> ({p.proposta.forma.replace("_", " ")})
          </p>
        )}
        {p.anuncio && (
          <p>
            {p.anuncio.finalidade === "venda" ? "Vender" : "Alugar"} {p.anuncio.tipo.replace("_", " ")} no{" "}
            {p.anuncio.bairro}
            {p.anuncio.valorPretendido ? `, pede ${reais(p.anuncio.valorPretendido)}` : ""}
          </p>
        )}
        {p.tipo === "simulacao" && p.encomenda?.precoMax !== undefined && (
          <p>
            Faixa de compra informada na simulação:{" "}
            <strong>
              {reais(p.encomenda.precoMin ?? 0)} a {reais(p.encomenda.precoMax)}
            </strong>
            . A renda exata não foi armazenada neste pedido; crédito sujeito à análise.
          </p>
        )}
        {p.mensagem && <p className="pedido-mensagem">{p.mensagem}</p>}
        {p.consentimentoGrupo && <p className="nota">Aceita ofertas das outras empresas do grupo.</p>}
      </div>
      <div className="pedido-acoes">
        {whats && (
          <a className="botao botao-whats botao-pequeno" href={whats} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> Responder
          </a>
        )}
        <label className="so-leitor" htmlFor={`sit-${p.id}`}>
          Situação
        </label>
        <select
          disabled={salvando}
          id={`sit-${p.id}`}
          value={p.status}
          onChange={(e) => handleTrocarSituacao(e.target.value as Pedido["status"])}
        >
          {Object.entries(SITUACAO).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>

        {/* BOTÃO PARA VISUALIZAR HISTÓRICO DE QUEM MOVEU E QUANDO */}
        <button
          type="button"
          className="botao botao-contorno botao-pequeno"
          onClick={() => setModalHistorico(true)}
          style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
          title="Histórico de movimentações de etapas"
        >
          <History size={13} /> Histórico
        </button>
      </div>
      <div className="linha-acao">
        <BuscaResponsavel
          id={`responsavel-${p.id}`}
          rotulo="Responsável pelo atendimento"
          equipe={equipe}
          anterior={p.responsavelId}
          valor={responsavel}
          vazio="Sem responsável"
          desabilitado={salvando || !!p.visita?.agendamento}
          aoMudar={setResponsavel}
        />
        <button
          type="button"
          className="botao botao-contorno botao-pequeno"
          disabled={salvando || !!p.visita?.agendamento || responsavel.trim() === (p.responsavelId ?? "")}
          onClick={() => atualizar({ responsavelId: responsavel.trim() || null })}
        >
          Salvar responsável
        </button>
      </div>
      <div className="linha-acao">
        <label className="so-leitor" htmlFor={`obs-${p.id}`}>
          Anotação da equipe
        </label>
        <input
          id={`obs-${p.id}`}
          placeholder="Anotação da equipe (o cliente não vê)"
          value={obs}
          onChange={(e) => setObs(e.target.value)}
        />
        <button
          type="button"
          className="botao botao-contorno botao-pequeno"
          disabled={salvando || obs === (p.observacoesInternas ?? "")}
          onClick={() => atualizar({ observacoesInternas: obs || null })}
        >
          Salvar
        </button>
      </div>
      {temPermissao(ambiente, "fiscal.rascunho.gravar") && (
        <Link to={`/plataforma/fiscal?pedido=${p.id}&novo=1`}>Preparar documento deste atendimento</Link>
      )}
      {destaque && <SelecoesPedido pedidoId={p.id} />}
      <AgendarVisita pedido={p} aoMudar={aoMudar} />
      <ProximaAcao
        key={`${p.id}-${p.proximaAcao?.id ?? "sem"}-${String(p.proximaAcao?.concluidaEm ?? "pendente")}`}
        pedido={p}
        aoMudar={aoMudar}
      />
      {aviso && (
        <p role="status" className="nota">
          {aviso}
        </p>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      {/* MODAIS DE FECHAMENTO, PERDA E HISTÓRICO */}
      {modalFechamento && (
        <ModalFechamentoNegocio
          pedido={p}
          aoFechar={() => setModalFechamento(false)}
          aoConfirmar={async (dados) => {
            await atualizar({ status: "ganho", ...dados });
          }}
        />
      )}

      {modalPerda && (
        <ModalMotivoPerda
          pedido={p}
          aoFechar={() => setModalPerda(false)}
          aoConfirmar={async (dados) => {
            await atualizar({ status: "perdido", ...dados });
          }}
        />
      )}

      {modalHistorico && <ModalHistoricoMovimentacoes pedido={p} aoFechar={() => setModalHistorico(false)} />}
    </li>
  );
}

function CartaoPedidoResolve({
  pedido: p,
  aoMudar,
  destaque,
}: {
  pedido: Pedido;
  aoMudar: () => void;
  destaque: boolean;
}) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  const msg = p.mensagem || "";
  const ehEmergencial = msg.includes("EMERGENCIAL");
  const ehUrgente = msg.includes("URGENTE");

  const osMatch = msg.match(/OS:\s*([^\s|]+)/);
  const numeroOs = osMatch ? osMatch[1] : `OS-RESOLVE-${p.protocolo}`;

  const protocoloResMatch = msg.match(/Protocolo:\s*([^\s\n]+)/);
  const protocoloRes = protocoloResMatch ? protocoloResMatch[1] : p.protocolo;

  const enderecoMatch = msg.match(/Endereço:\s*([^\n]+)/);
  const endereco = enderecoMatch ? enderecoMatch[1] : "Tangará da Serra / MT";

  const totalMatch = msg.match(/Total Estimado:\s*([^\n]+)/);
  const total = totalMatch ? totalMatch[1] : "";

  const atualizarStatus = async (novoStatus: Pedido["status"]) => {
    setSalvando(true);
    setAviso("");
    setErro(null);
    try {
      await api.imobiliaria.admin.pedidos.atualizar.mutate({ site: SITE, id: p.id, status: novoStatus });
      setAviso("Status atualizado.");
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  };

  const _whatsResolve = linkWhatsApp(
    p.telefone,
    `Olá, ${p.nome.split(" ")[0]}! Aqui é da Central Resolve Guimarães sobre o seu pedido de atendimento ${numeroOs} (${protocoloRes}). Como podemos ajudar?`,
  );

  return (
    <li
      className={`pedido ${p.status === "novo" ? "pedido-novo" : ""} ${destaque ? "pedido-destaque" : ""}`}
      style={{
        borderLeft: ehEmergencial ? "6px solid #dc2626" : ehUrgente ? "6px solid #ea580c" : "6px solid #16a34a",
        background: "#ffffff",
      }}
    >
      <div className="pedido-cabeca" style={{ flexWrap: "wrap", gap: 8 }}>
        <span
          style={{
            background: "#16a34a",
            color: "#ffffff",
            padding: "3px 8px",
            borderRadius: 6,
            fontWeight: 800,
            fontSize: 11,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <Wrench size={12} /> RESOLVE GUIMARÃES
        </span>
        {ehEmergencial ? (
          <span
            style={{
              background: "#fee2e2",
              color: "#b91c1c",
              padding: "3px 8px",
              borderRadius: 6,
              fontWeight: 800,
              fontSize: 11,
            }}
          >
            🚨 ATENDIMENTO EMERGENCIAL (1 HORA)
          </span>
        ) : ehUrgente ? (
          <span
            style={{
              background: "#fef3c7",
              color: "#b45309",
              padding: "3px 8px",
              borderRadius: 6,
              fontWeight: 800,
              fontSize: 11,
            }}
          >
            ⚡ URGENTE (MESMO DIA)
          </span>
        ) : (
          <span
            style={{
              background: "#FFF7ED",
              color: "#0369a1",
              padding: "3px 8px",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 11,
            }}
          >
            AGENDAMENTO NORMAL
          </span>
        )}
        <strong>{p.nome}</strong>
        <span className="nota">
          {haQuanto(p.criadoEm)} · {numeroOs} ({protocoloRes}) · via Loja Resolve
        </span>
      </div>

      <div className="pedido-corpo">
        <p style={{ margin: "4px 0" }}>
          <a href={`tel:${p.telefone}`}>{telefone(p.telefone)}</a>
          {p.email && (
            <>
              {" "}
              · <a href={`mailto:${p.email}`}>{p.email}</a>
            </>
          )}
          <span style={{ marginLeft: 12, color: "#64748b", fontSize: 13 }}>📍 {endereco}</span>
          {total && <span style={{ marginLeft: 12, fontWeight: 700, color: "#166534", fontSize: 13 }}>💰 {total}</span>}
        </p>

        {p.mensagem && (
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: "10px 14px",
              fontSize: 13,
              color: "#1e293b",
              lineHeight: 1.5,
              whiteSpace: "pre-wrap",
              marginTop: 8,
            }}
          >
            {p.mensagem}
          </div>
        )}
      </div>

      <div
        className="pedido-acoes"
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          marginTop: 12,
          paddingTop: 12,
          borderTop: "1px solid #f1f5f9",
          alignItems: "center",
        }}
      >
        <Link
          to={`/plataforma/erp?area=resolve_servicos&tab=operacao_dia&busca=${encodeURIComponent(p.nome)}`}
          style={{
            background: "linear-gradient(135deg, #0284c7, #0369a1)",
            color: "#ffffff",
            padding: "8px 14px",
            borderRadius: 6,
            fontWeight: 700,
            fontSize: 12,
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            boxShadow: "0 2px 4px rgba(2, 132, 199, 0.2)",
          }}
        >
          <Hammer size={14} /> Atender no Módulo Resolve (OS 360) →
        </Link>

        <Link
          to={`/plataforma/erp?area=resolve_servicos&tab=agendamentos_central&busca=${encodeURIComponent(p.nome)}`}
          style={{
            background: "#16a34a",
            color: "#ffffff",
            padding: "8px 14px",
            borderRadius: 6,
            fontWeight: 700,
            fontSize: 12,
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Calendar size={14} /> Agendamentos Backoffice →
        </Link>

        {p.telefone && (
          <Link
            to={gerarRotaConversaMonitorada({
              telefone: p.telefone,
              nome: p.nome,
              pedidoId: p.id,
              mensagem: `Olá, ${p.nome.split(" ")[0]}! Aqui é da Guimarães Construtora Resolve, sobre o seu pedido de serviços ${p.protocolo}.`,
              origem: "painel_pedidos_resolve",
            })}
            title="Abrir conversa monitorada no WhatsApp Oficial"
            style={{
              background: "#059669",
              color: "#ffffff",
              padding: "8px 14px",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 12,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <MessageCircle size={14} /> WhatsApp (Monitorado)
          </Link>
        )}

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748b" }}>Status da OS:</span>
          <select
            value={p.status}
            disabled={salvando}
            onChange={(e) => atualizarStatus(e.target.value as Pedido["status"])}
            style={{
              padding: "6px 10px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {Object.entries(SITUACAO).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {aviso && (
        <p role="status" className="nota" style={{ color: "#16a34a" }}>
          {aviso}
        </p>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}
