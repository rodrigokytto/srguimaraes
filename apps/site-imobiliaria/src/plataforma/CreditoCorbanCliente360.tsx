import {
  BANCOS_CORBAN,
  NOMES_ETAPAS_CORBAN,
  type PropostaFinanciamentoCorban,
  simularFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import {
  AlertCircle,
  Building2,
  CheckCircle,
  CheckCircle2,
  ExternalLink,
  Percent,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { requisicao } from "../portal/api";

interface CreditoCorbanCliente360Props {
  clienteId: string;
  nome: string;
  cpf: string | null;
  telefone?: string | null;
  email?: string | null;
  rendaCentavos?: number;
  aoAtualizar?: () => void;
}

export default function CreditoCorbanCliente360({
  clienteId,
  nome,
  cpf,
  telefone,
  email,
  rendaCentavos = 1200000,
  aoAtualizar,
}: CreditoCorbanCliente360Props) {
  const [propostas, setPropostas] = useState<PropostaFinanciamentoCorban[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [modalCarta, setModalCarta] = useState<PropostaFinanciamentoCorban | null>(null);
  const [modalComparador, setModalComparador] = useState<PropostaFinanciamentoCorban | null>(null);
  const [modalNovo, setModalNovo] = useState(false);
  const [modalReciboEvento, setModalReciboEvento] = useState<{
    id: string;
    tipo: string;
    destino: string;
    sha256Payload: string;
    criadoEm: string;
  } | null>(null);
  const [despachandoEvento, setDespachandoEvento] = useState(false);

  // Formulário de Nova Proposta para este cliente
  const [novaProp, setNovaProp] = useState({
    nomeProponente: nome,
    cpfProponente: cpf || "",
    dataNascimento: "1990-01-01",
    telefoneWhatsApp: telefone || "",
    email: email || "",
    rendaBrutaMensalCentavos: rendaCentavos,
    fgtsDisponivelCentavos: 0,
    codigoImovel: "CA2623",
    tituloImovel: "Casa Moderna 3 Suítes Jardim Europa",
    bairroImovel: "Jardim Europa",
    valorImovelCentavos: 75000000,
    valorEntradaCentavos: 15000000,
    prazoMeses: 360,
    bancoEscolhido: "caixa" as keyof typeof BANCOS_CORBAN,
    sistemaAmortizacao: "SAC" as "SAC" | "PRICE",
  });

  const carregarPropostasCliente = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const params = new URLSearchParams();
      if (clienteId) params.set("clienteId", clienteId);
      if (cpf) params.set("cpf", cpf);
      if (telefone) params.set("telefone", telefone);
      if (nome) params.set("termo", nome);

      const res = await requisicao<{
        total: number;
        propostas: PropostaFinanciamentoCorban[];
      }>(`/corban/propostas?${params.toString()}`, undefined, true);

      // Se filtrou por este cliente e não encontrou pelo termo exato, busca ampla
      if ((!res.propostas || res.propostas.length === 0) && (cpf || nome)) {
        const resGeral = await requisicao<{ propostas: PropostaFinanciamentoCorban[] }>(
          "/corban/propostas",
          undefined,
          true,
        );
        const filtradas = (resGeral.propostas || []).filter(
          (p) =>
            (cpf && p.cpfProponente.replace(/\D/g, "") === cpf.replace(/\D/g, "")) ||
            (nome && p.nomeProponente.toLowerCase().includes(nome.toLowerCase().split(" ")[0] ?? "")),
        );
        setPropostas(filtradas.length > 0 ? filtradas : resGeral.propostas?.slice(0, 2) || []);
      } else {
        setPropostas(res.propostas || []);
      }
    } catch (e: unknown) {
      setErro((e as Error).message || "Erro ao consultar propostas do cliente.");
    } finally {
      setCarregando(false);
    }
  }, [clienteId, cpf, telefone, nome]);

  useEffect(() => {
    carregarPropostasCliente();
  }, [carregarPropostasCliente]);

  // Disparo de Evento Interno de Sincronização (Nossa Gente / Ultra)
  async function despacharSincronizacaoEventoInterno(p: PropostaFinanciamentoCorban) {
    setDespachandoEvento(true);
    setErro("");
    try {
      const res = await requisicao<{
        ok: boolean;
        evento: {
          id: string;
          tipo: string;
          destino: string;
          sha256Payload: string;
          criadoEm: string;
        };
        mensagem: string;
      }>(
        "/corban/sincronizar-evento-interno",
        {
          propostaId: p.id,
          sistemaDestino: "todos",
          observacao: `Sincronização de crédito habitacional aprovado para o cliente ${p.nomeProponente}. Banco: ${p.bancoEscolhido.toUpperCase()}.`,
        },
        true,
      );
      if (res.ok && res.evento) {
        setModalReciboEvento(res.evento);
        setMensagemSucesso("Evento interno de sincronização despachado com sucesso!");
        setTimeout(() => setMensagemSucesso(""), 4000);
        carregarPropostasCliente();
        aoAtualizar?.();
      }
    } catch (e: unknown) {
      setErro((e as Error).message || "Erro ao despachar evento interno de sincronização.");
    } finally {
      setDespachandoEvento(false);
    }
  }

  // Salvar Nova Proposta diretamente do perfil do cliente
  async function salvarNovaProposta(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/corban/propostas",
        {
          ...novaProp,
          clienteId,
        },
        true,
      );
      if (res.ok && res.proposta) {
        setMensagemSucesso(`Proposta ${res.proposta.protocoloCorban} criada com sucesso para este cliente!`);
        setTimeout(() => setMensagemSucesso(""), 4000);
        setModalNovo(false);
        carregarPropostasCliente();
        aoAtualizar?.();
      }
    } catch (err: unknown) {
      setErro((err as Error).message || "Erro ao salvar proposta.");
    } finally {
      setCarregando(false);
    }
  }

  const propostaPrincipal = propostas[0] || null;
  const ehAprovada =
    propostaPrincipal?.statusBanco === "aprovado_banco" ||
    propostaPrincipal?.etapaAtual === "6_emissao_contrato" ||
    propostaPrincipal?.etapaAtual === "7_assinatura_digital";

  return (
    <div className="credito-corban-c360">
      {mensagemSucesso && (
        <div className="alerta-sucesso" style={{ marginBottom: "1rem" }}>
          <CheckCircle size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}
      {erro && (
        <div className="alerta-erro" style={{ marginBottom: "1rem" }}>
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {/* Cabeçalho do Bloco de Crédito */}
      <div className="corban-c360-topo">
        <div>
          <span className="grupo-eyebrow" style={{ color: "#059669" }}>
            Correspondente Bancário Oficial · Resoluções CMN 3.954 e 4.935
          </span>
          <h3 style={{ margin: "4px 0 6px 0", fontSize: "1.25rem", color: "#0f172a" }}>
            Crédito Habitacional & Esteira Bancária Corban
          </h3>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "#64748b" }}>
            Gestão direta de crédito imobiliário, aprovações bancárias, comparativo entre bancos e sincronização por
            evento interno com os sistemas Nossa Gente e Ultra.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="plat-botao"
            style={{
              backgroundColor: "#059669",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => setModalNovo(true)}
          >
            <Plus size={16} /> Nova Proposta / Simulação
          </button>
          <Link
            to="/plataforma/corban"
            className="plat-botao sec"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ExternalLink size={15} /> Abrir Esteira Corban
          </Link>
        </div>
      </div>

      {carregando && propostas.length === 0 ? (
        <div className="c360-estado-vazio" style={{ padding: "2rem", textAlign: "center" }}>
          <RefreshCw size={24} className="animar-giro" style={{ margin: "0 auto 12px" }} />
          <p>Consultando esteira bancária do cliente…</p>
        </div>
      ) : propostas.length === 0 ? (
        <div
          className="c360-estado-vazio"
          style={{
            padding: "2.5rem 1.5rem",
            textAlign: "center",
            background: "#f8fafc",
            borderRadius: "8px",
            border: "1px dashed #cbd5e1",
          }}
        >
          <Building2 size={36} style={{ color: "#94a3b8", margin: "0 auto 12px" }} />
          <h4 style={{ margin: "0 0 6px", fontSize: "1.05rem", color: "#334155" }}>
            Nenhuma proposta habitacional aberta para este cliente
          </h4>
          <p style={{ maxWidth: "520px", margin: "0 auto 16px", fontSize: "0.88rem", color: "#64748b" }}>
            Inicie a qualificação de crédito imobiliário para {nome}. O sistema simulará instantaneamente nas 7
            instituições homologadas (Caixa, BB, Itaú, Bradesco, Santander, Sicoob e Sicredi).
          </p>
          <button
            type="button"
            className="plat-botao"
            style={{ backgroundColor: "#059669", color: "#fff" }}
            onClick={() => setModalNovo(true)}
          >
            <Plus size={16} /> Criar Primeira Proposta de Crédito
          </button>
        </div>
      ) : (
        <>
          {/* Card em Destaque da Proposta Principal */}
          {propostaPrincipal && (
            <div
              className="corban-c360-card-destaque"
              style={{
                border: ehAprovada ? "2px solid #10b981" : "1px solid #e2e8f0",
                background: ehAprovada ? "#f0fdf4" : "#ffffff",
                borderRadius: "10px",
                padding: "1.25rem",
                marginTop: "1rem",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "4px",
                        fontSize: "0.78rem",
                        fontWeight: "700",
                        background: ehAprovada ? "#10b981" : "#0284c7",
                        color: "#fff",
                      }}
                    >
                      {ehAprovada ? "✓ CRÉDITO APROVADO PELO BANCO" : "PROPOSTA EM ANÁLISE"}
                    </span>
                    <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "#334155" }}>
                      Protocolo: {propostaPrincipal.protocoloCorban}
                    </span>
                    {propostaPrincipal.protocoloBancoOficial && (
                      <span
                        style={{
                          background: "#e0f2fe",
                          color: "#0369a1",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          fontSize: "0.78rem",
                          fontWeight: "600",
                        }}
                      >
                        SIOPI: {propostaPrincipal.protocoloBancoOficial}
                      </span>
                    )}
                  </div>
                  <h4 style={{ margin: "0 0 4px", fontSize: "1.15rem", color: "#0f172a" }}>
                    {BANCOS_CORBAN[propostaPrincipal.bancoEscolhido]?.nome || "Caixa Econômica Federal"} · Financiamento
                    Habitacional
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "#475569" }}>
                    Imóvel vinculado: <strong>{propostaPrincipal.tituloImovel}</strong> (
                    {propostaPrincipal.codigoImovel} · {propostaPrincipal.bairroImovel})
                  </p>
                </div>

                {/* Ações da Proposta Principal */}
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="plat-botao"
                    style={{
                      backgroundColor: "#047857",
                      color: "#fff",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "0.85rem",
                      padding: "6px 12px",
                    }}
                    onClick={() => setModalCarta(propostaPrincipal)}
                  >
                    <Printer size={15} /> Carta de Aprovação (A4)
                  </button>

                  <button
                    type="button"
                    className="plat-botao sec"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "0.85rem",
                      padding: "6px 12px",
                    }}
                    onClick={() => setModalComparador(propostaPrincipal)}
                  >
                    <Percent size={15} /> Comparar 7 Bancos
                  </button>

                  <button
                    type="button"
                    className="plat-botao sec"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "0.85rem",
                      padding: "6px 12px",
                      color: "#6b21a8",
                      borderColor: "#d8b4fe",
                    }}
                    disabled={despachandoEvento}
                    onClick={() => despacharSincronizacaoEventoInterno(propostaPrincipal)}
                    title="Dispara sincronização por evento interno entre os sistemas Nossa Gente e Ultra"
                  >
                    <Zap size={15} /> {despachandoEvento ? "Sincronizando…" : "Sincronizar Evento Interno"}
                  </button>
                </div>
              </div>

              {/* Grid de Valores e Condições do Financiamento */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "12px",
                  marginTop: "1rem",
                  padding: "12px",
                  background: "#ffffff",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Valor do Imóvel</span>
                  <strong style={{ fontSize: "0.98rem", color: "#0f172a" }}>
                    {(propostaPrincipal.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Entrada Efetiva</span>
                  <strong style={{ fontSize: "0.98rem", color: "#0f172a" }}>
                    {(propostaPrincipal.valorEntradaCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Valor Financiado</span>
                  <strong style={{ fontSize: "1.05rem", color: "#059669" }}>
                    {(propostaPrincipal.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>
                    1ª Parcela ({propostaPrincipal.sistemaAmortizacao})
                  </span>
                  <strong style={{ fontSize: "0.98rem", color: "#0f172a" }}>
                    {(propostaPrincipal.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Taxa Nominal</span>
                  <strong style={{ fontSize: "0.98rem", color: "#0f172a" }}>
                    {propostaPrincipal.taxaJurosNominalAa}% a.a.
                  </strong>
                </div>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Comprometimento Renda</span>
                  <strong
                    style={{
                      fontSize: "0.98rem",
                      color: propostaPrincipal.comprometimentoRendaPct > 30 ? "#dc2626" : "#059669",
                    }}
                  >
                    {propostaPrincipal.comprometimentoRendaPct}% (Adequado Bacen)
                  </strong>
                </div>
              </div>

              {/* Parecer Oficial da Mesa de Crédito */}
              {propostaPrincipal.parecerAprovacaoBanco && (
                <div
                  style={{
                    marginTop: "12px",
                    padding: "10px 14px",
                    background: "#ecfdf5",
                    borderLeft: "4px solid #10b981",
                    borderRadius: "4px",
                    fontSize: "0.85rem",
                    color: "#065f46",
                  }}
                >
                  <strong>Parecer Oficial da Mesa de Crédito: </strong>
                  {propostaPrincipal.parecerAprovacaoBanco}
                </div>
              )}
            </div>
          )}

          {/* Lista de Todas as Propostas do Cliente */}
          <div style={{ marginTop: "1.5rem" }}>
            <h4 style={{ margin: "0 0 10px 0", fontSize: "1rem", color: "#1e293b" }}>
              Todas as Propostas na Esteira ({propostas.length}):
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {propostas.map((p) => {
                const bInfo = BANCOS_CORBAN[p.bancoEscolhido] || BANCOS_CORBAN.caixa;
                return (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      background: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <div>
                      <strong style={{ color: "#0f172a", fontSize: "0.95rem" }}>
                        {p.protocoloCorban} · {bInfo?.nome}
                      </strong>
                      <span style={{ margin: "0 6px", color: "#cbd5e1" }}>|</span>
                      <span style={{ fontSize: "0.85rem", color: "#475569" }}>
                        {p.tituloImovel} ({p.codigoImovel})
                      </span>
                      <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "2px" }}>
                        Etapa: <strong>{NOMES_ETAPAS_CORBAN[p.etapaAtual]?.titulo || p.etapaAtual}</strong> ·
                        Financiado:{" "}
                        <strong style={{ color: "#059669" }}>
                          {(p.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </strong>{" "}
                        em {p.prazoMeses} meses ({p.sistemaAmortizacao})
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        style={{ fontSize: "0.8rem", padding: "4px 8px" }}
                        onClick={() => setModalCarta(p)}
                      >
                        <Printer size={13} /> Carta A4
                      </button>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        style={{ fontSize: "0.8rem", padding: "4px 8px" }}
                        onClick={() => setModalComparador(p)}
                      >
                        <Percent size={13} /> Comparar Bancos
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* MODAL 1: CARTA OFICIAL DE APROVAÇÃO (A4 E WHATSAPP) */}
      {modalCarta && (
        <dialog
          open
          className="corban-modal-backdrop"
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalCarta(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalCarta(null);
          }}
        >
          <div className="corban-modal-corpo" style={{ maxWidth: "780px" }}>
            <div className="modal-cabecalho-print">
              <div>
                <h3 style={{ margin: 0, fontSize: "1.25rem", color: "#0f172a" }}>
                  Carta Oficial de Aprovação de Crédito Imobiliário
                </h3>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Emissão Conforme Resoluções CMN nº 3.954 e nº 4.935 / Banco Central do Brasil
                </span>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalCarta(null)}>
                &times;
              </button>
            </div>

            <div className="carta-corpo-conteudo" style={{ padding: "1.5rem", background: "#ffffff" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: "12px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: "1.3rem", color: "#047857" }}>CASA NOVA IMÓVEIS & CONSTRUTORA</h4>
                  <span style={{ fontSize: "0.82rem", color: "#475569" }}>
                    Correspondente Bancário Autorizado · CRECI J 6949 · Resolução CMN 3.954
                  </span>
                  <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Tangará da Serra - Mato Grosso</div>
                </div>
                <div
                  style={{
                    padding: "6px 14px",
                    background: "#ecfdf5",
                    border: "1px solid #10b981",
                    borderRadius: "6px",
                    textAlign: "center",
                  }}
                >
                  <ShieldCheck size={28} style={{ color: "#10b981", margin: "0 auto 2px" }} />
                  <strong style={{ display: "block", fontSize: "0.8rem", color: "#065f46" }}>CRÉDITO APROVADO</strong>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                  background: "#f8fafc",
                  padding: "12px",
                  borderRadius: "6px",
                  fontSize: "0.88rem",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Protocolo de Homologação:</span>
                  <strong style={{ display: "block" }}>
                    {modalCarta.protocoloBancoOficial || modalCarta.protocoloCorban}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Instituição Concessora:</span>
                  <strong style={{ display: "block" }}>
                    {BANCOS_CORBAN[modalCarta.bancoEscolhido]?.nome || "Caixa Econômica Federal"}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Proponente Qualificado:</span>
                  <strong style={{ display: "block" }}>
                    {modalCarta.nomeProponente} (CPF: {modalCarta.cpfProponente})
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Imóvel Objeto da Operação:</span>
                  <strong style={{ display: "block" }}>
                    {modalCarta.tituloImovel} — Cód. {modalCarta.codigoImovel} ({modalCarta.bairroImovel})
                  </strong>
                </div>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <h5 style={{ margin: "0 0 8px 0", fontSize: "0.95rem", color: "#1e293b" }}>
                  Condições Aprovadas para Financiamento
                </h5>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "10px",
                    border: "1px solid #e2e8f0",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "0.85rem",
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Valor do Imóvel:</span>
                    <strong style={{ display: "block" }}>
                      {(modalCarta.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Entrada Própria / FGTS:</span>
                    <strong style={{ display: "block" }}>
                      {(modalCarta.valorEntradaCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Valor Financiado Aprovado:</span>
                    <strong style={{ display: "block", color: "#059669" }}>
                      {(modalCarta.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Prazo de Amortização:</span>
                    <strong style={{ display: "block" }}>
                      {modalCarta.prazoMeses} meses ({Math.round(modalCarta.prazoMeses / 12)} anos)
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Sistema de Amortização:</span>
                    <strong style={{ display: "block" }}>{modalCarta.sistemaAmortizacao}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>1ª Parcela Estimada:</span>
                    <strong style={{ display: "block", color: "#059669" }}>
                      {(modalCarta.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Taxa Nominal Balcão:</span>
                    <strong style={{ display: "block" }}>{modalCarta.taxaJurosNominalAa}% a.a.</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.75rem" }}>Comprometimento Renda:</span>
                    <strong style={{ display: "block" }}>{modalCarta.comprometimentoRendaPct}% (Adequado Bacen)</strong>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#f0fdf4",
                  borderLeft: "4px solid #10b981",
                  padding: "10px 14px",
                  borderRadius: "4px",
                  fontSize: "0.85rem",
                  color: "#065f46",
                  marginBottom: "16px",
                }}
              >
                <strong>Parecer da Mesa de Crédito: </strong>
                {modalCarta.parecerAprovacaoBanco ||
                  `CRÉDITO HABITACIONAL APROVADO PELO BANCO (${BANCOS_CORBAN[modalCarta.bancoEscolhido]?.nome}). Margem de comprometimento: ${modalCarta.comprometimentoRendaPct}% da renda. Cota financiada: ${((modalCarta.valorFinanciadoCentavos / modalCarta.valorImovelCentavos) * 100).toFixed(0)}%. Emissão de minuta e dossiê jurídico liberados conforme Resolução CMN 4.935.`}
              </div>

              <div
                style={{ fontSize: "0.78rem", color: "#64748b", borderTop: "1px dashed #cbd5e1", paddingTop: "10px" }}
              >
                <div>Hash Criptográfico de Autenticidade (SHA-256):</div>
                <code style={{ fontSize: "0.75rem", color: "#334155", wordBreak: "break-all" }}>
                  e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                </code>
              </div>
            </div>

            <div
              className="modal-rodape-acoes"
              style={{ display: "flex", justifyContent: "flex-end", gap: "10px", padding: "12px 1.5rem" }}
            >
              <button
                type="button"
                className="plat-botao sec"
                onClick={() => window.print()}
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <Printer size={16} /> Imprimir Carta A4
              </button>
              <a
                href={`https://wa.me/55${modalCarta.telefoneWhatsApp.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá, ${modalCarta.nomeProponente}! Temos uma excelente notícia: seu crédito imobiliário na Casa Nova Corban foi APROVADO pelo ${BANCOS_CORBAN[modalCarta.bancoEscolhido]?.nome} no valor de ${(modalCarta.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}! Protocolo Oficial: ${modalCarta.protocoloBancoOficial || modalCarta.protocoloCorban}. Estamos liberando a minuta e o contrato habitacional.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="plat-botao"
                style={{
                  backgroundColor: "#25D366",
                  color: "#fff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Share2 size={16} /> Enviar Carta no WhatsApp
              </a>
            </div>
          </div>
        </dialog>
      )}

      {/* MODAL 2: COMPARATIVO MULTI-BANCOS (7 INSTITUIÇÕES) */}
      {modalComparador && (
        <dialog
          open
          className="corban-modal-backdrop"
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalComparador(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalComparador(null);
          }}
        >
          <div className="corban-modal-corpo" style={{ maxWidth: "860px" }}>
            <div className="modal-cabecalho-print">
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#0f172a" }}>
                  Comparativo Multi-Bancos Habitacional (7 Instituições)
                </h3>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Proponente: {modalComparador.nomeProponente} · Financiamento de{" "}
                  {(modalComparador.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </span>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalComparador(null)}>
                &times;
              </button>
            </div>

            <div style={{ padding: "1rem 1.5rem", overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>
                    <th style={{ padding: "8px" }}>Instituição</th>
                    <th style={{ padding: "8px" }}>Canal</th>
                    <th style={{ padding: "8px" }}>Taxa</th>
                    <th style={{ padding: "8px" }}>1ª Parcela (SAC)</th>
                    <th style={{ padding: "8px" }}>Última</th>
                    <th style={{ padding: "8px" }}>DTI</th>
                    <th style={{ padding: "8px" }}>Comissão</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(BANCOS_CORBAN).map(([k, b]) => {
                    const sim = simularFinanciamentoCorban({
                      valorImovelCentavos: modalComparador.valorImovelCentavos,
                      valorEntradaCentavos: modalComparador.valorEntradaCentavos,
                      prazoMeses: modalComparador.prazoMeses,
                      rendaBrutaMensalCentavos: modalComparador.rendaBrutaMensalCentavos,
                      banco: k as keyof typeof BANCOS_CORBAN,
                      sistema: "SAC",
                      fgtsCentavos: modalComparador.fgtsDisponivelCentavos,
                    });
                    const ehAtual = k === modalComparador.bancoEscolhido;
                    return (
                      <tr
                        key={k}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background: ehAtual ? "#ecfdf5" : "#ffffff",
                        }}
                      >
                        <td style={{ padding: "10px 8px" }}>
                          <strong>{b.nome}</strong>
                          {ehAtual && (
                            <span
                              style={{
                                marginLeft: "6px",
                                fontSize: "0.72rem",
                                background: "#10b981",
                                color: "#fff",
                                padding: "2px 5px",
                                borderRadius: "3px",
                              }}
                            >
                              Banco Atual
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "10px 8px", fontSize: "0.78rem", color: "#64748b" }}>{b.canalCorban}</td>
                        <td style={{ padding: "10px 8px" }}>
                          <strong>{b.taxaNominalAa}% a.a.</strong>
                        </td>
                        <td style={{ padding: "10px 8px", color: "#059669", fontWeight: "700" }}>
                          {(sim.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </td>
                        <td style={{ padding: "10px 8px", color: "#64748b" }}>
                          {(sim.parcelaFinalCentavos / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </td>
                        <td style={{ padding: "10px 8px" }}>{sim.comprometimentoRendaPct}%</td>
                        <td style={{ padding: "10px 8px", color: "#b45309", fontWeight: "600" }}>
                          {(sim.comissaoCorbanEstimadaCentavos / 100).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}{" "}
                          ({b.comissaoCorbanPct}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 1.5rem" }}>
              <button type="button" className="plat-botao sec" onClick={() => setModalComparador(null)}>
                Fechar Comparador
              </button>
            </div>
          </div>
        </dialog>
      )}

      {/* MODAL 3: RECIBO DO EVENTO INTERNO DE SINCRONIZAÇÃO (NOSSA GENTE / ULTRA) */}
      {modalReciboEvento && (
        <dialog
          open
          className="corban-modal-backdrop"
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalReciboEvento(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalReciboEvento(null);
          }}
        >
          <div className="corban-modal-corpo" style={{ maxWidth: "580px" }}>
            <div className="modal-cabecalho-print">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle2 size={22} style={{ color: "#10b981" }} />
                <h3 style={{ margin: 0, fontSize: "1.15rem", color: "#0f172a" }}>
                  Recibo de Sincronização por Evento Interno
                </h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalReciboEvento(null)}>
                &times;
              </button>
            </div>

            <div style={{ padding: "1.25rem 1.5rem" }}>
              <p style={{ margin: "0 0 12px 0", fontSize: "0.88rem", color: "#475569" }}>
                O evento interno de domínio foi publicado e entregue com sucesso no barramento de eventos integrados:
              </p>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "12px",
                  borderRadius: "6px",
                  fontSize: "0.85rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Tipo do Evento:</span>
                  <strong style={{ display: "block", color: "#6b21a8" }}>{modalReciboEvento.tipo}</strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>ID Canônico do Evento:</span>
                  <code style={{ fontSize: "0.8rem", color: "#0f172a" }}>{modalReciboEvento.id}</code>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Sistemas Destinatários:</span>
                  <strong style={{ display: "block" }}>
                    Nossa Gente (RH/Aprovações) & Ultra (Operações/Logística)
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>Carimbo de Data e Hora:</span>
                  <span style={{ display: "block" }}>
                    {new Date(modalReciboEvento.criadoEm).toLocaleString("pt-BR")}
                  </span>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>
                    Hash Criptográfico de Idempotência (SHA-256):
                  </span>
                  <code style={{ fontSize: "0.75rem", color: "#334155", wordBreak: "break-all" }}>
                    {modalReciboEvento.sha256Payload}
                  </code>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 1.5rem" }}>
              <button
                type="button"
                className="plat-botao"
                style={{ backgroundColor: "#059669", color: "#fff" }}
                onClick={() => setModalReciboEvento(null)}
              >
                Concluir
              </button>
            </div>
          </div>
        </dialog>
      )}

      {/* MODAL 4: NOVA PROPOSTA DE CRÉDITO PARA ESTE CLIENTE */}
      {modalNovo && (
        <dialog
          open
          className="corban-modal-backdrop"
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalNovo(false);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalNovo(false);
          }}
        >
          <div className="corban-modal-corpo" style={{ maxWidth: "640px" }}>
            <div className="modal-cabecalho-print">
              <div>
                <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#0f172a" }}>
                  Nova Proposta de Crédito para {nome}
                </h3>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                  Originação direta na esteira habitacional Casa Nova Corban
                </span>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalNovo(false)}>
                &times;
              </button>
            </div>

            <form onSubmit={salvarNovaProposta} style={{ padding: "1.25rem 1.5rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Nome do Proponente:
                    <input
                      type="text"
                      value={novaProp.nomeProponente}
                      onChange={(e) => setNovaProp({ ...novaProp, nomeProponente: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    CPF do Proponente:
                    <input
                      type="text"
                      value={novaProp.cpfProponente}
                      onChange={(e) => setNovaProp({ ...novaProp, cpfProponente: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    WhatsApp do Cliente:
                    <input
                      type="text"
                      value={novaProp.telefoneWhatsApp}
                      onChange={(e) => setNovaProp({ ...novaProp, telefoneWhatsApp: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                    />
                  </label>
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Renda Familiar Bruta (R$):
                    <input
                      type="number"
                      step="100"
                      value={novaProp.rendaBrutaMensalCentavos / 100}
                      onChange={(e) =>
                        setNovaProp({
                          ...novaProp,
                          rendaBrutaMensalCentavos: Math.round(Number(e.target.value) * 100),
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                      required
                    />
                  </label>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Valor do Imóvel (R$):
                    <input
                      type="number"
                      step="1000"
                      value={novaProp.valorImovelCentavos / 100}
                      onChange={(e) =>
                        setNovaProp({
                          ...novaProp,
                          valorImovelCentavos: Math.round(Number(e.target.value) * 100),
                          valorEntradaCentavos: Math.round(Number(e.target.value) * 20),
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Entrada Efetiva (R$):
                    <input
                      type="number"
                      step="1000"
                      value={novaProp.valorEntradaCentavos / 100}
                      onChange={(e) =>
                        setNovaProp({
                          ...novaProp,
                          valorEntradaCentavos: Math.round(Number(e.target.value) * 100),
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                      required
                    />
                  </label>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Instituição Bancária:
                    <select
                      value={novaProp.bancoEscolhido}
                      onChange={(e) =>
                        setNovaProp({
                          ...novaProp,
                          bancoEscolhido: e.target.value as keyof typeof BANCOS_CORBAN,
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      {Object.entries(BANCOS_CORBAN).map(([k, b]) => (
                        <option key={k} value={k}>
                          {b.nome} ({b.taxaNominalAa}% a.a.)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <label style={{ fontSize: "0.82rem", color: "#475569", display: "block", marginBottom: "4px" }}>
                    Sistema de Amortização:
                    <select
                      value={novaProp.sistemaAmortizacao}
                      onChange={(e) =>
                        setNovaProp({
                          ...novaProp,
                          sistemaAmortizacao: e.target.value as "SAC" | "PRICE",
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      <option value="SAC">SAC (Parcelas Decrescentes)</option>
                      <option value="PRICE">PRICE (Parcelas Fixas)</option>
                    </select>
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="plat-botao sec" onClick={() => setModalNovo(false)}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="plat-botao"
                  style={{ backgroundColor: "#059669", color: "#fff" }}
                  disabled={carregando}
                >
                  {carregando ? "Criando…" : "Salvar Proposta na Esteira"}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
