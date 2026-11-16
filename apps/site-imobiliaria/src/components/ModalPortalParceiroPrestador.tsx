import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Calendar,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  HardHat,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  PackagePlus,
  Percent,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import {
  AGENDA_EQUIPE_ADMIN_INICIAL,
  aceitarOrdemServico,
  adicionarPecaNaOrdem,
  autenticarUsuarioPortal,
  calcularFaturamentoParceiro,
  carregarOrdensDisponiveisMural,
  carregarOrdensDoParceiro,
  carregarParceirosPrestadores,
  carregarTodasOrdensParceiros,
  encerrarSessaoPortal,
  finalizarOrdemComLaudo,
  type ItemAgendaAdmin,
  type OrdemServicoParceiro,
  obterSessaoPortal,
  type PecaRetiradaAlmoxarifado,
  type SessaoUsuarioPortal,
} from "../lib/parceirosPrestadoresStorage";

interface ModalPortalParceiroPrestadorProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirCadastro?: () => void;
}

function reais(v: number): string {
  return `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ModalPortalParceiroPrestador({
  aberto,
  aoFechar,
  aoAbrirCadastro,
}: ModalPortalParceiroPrestadorProps) {
  // Sessão atual (null = tela de login)
  const [sessao, setSessao] = useState<SessaoUsuarioPortal | null>(() => obterSessaoPortal());

  // Campos do formulário de login
  const [loginCelular, setLoginCelular] = useState("");
  const [loginSenha, setLoginSenha] = useState("123456");
  const [erroLogin, setErroLogin] = useState<string | null>(null);

  // Aba ativa do portal prestador
  const [abaAtiva, setAbaAtiva] = useState<
    "minhas_os" | "pecas_almoxarifado" | "comissoes" | "atendimentos" | "oportunidades"
  >("minhas_os");

  // Aba ativa do admin
  const [abaAdmin, setAbaAdmin] = useState<"agenda_equipe" | "prestadores" | "almoxarifado_geral" | "repasses_pix">(
    "agenda_equipe",
  );

  // Filtros
  const [filtroStatusOs, setFiltroStatusOs] = useState<string>("todas");
  const [buscaOs, setBuscaOs] = useState("");
  const [filtroBairroAgenda, setFiltroBairroAgenda] = useState<string>("todos");

  // Submodais operacionais
  const [modalRequisitarPeca, setModalRequisitarPeca] = useState<OrdemServicoParceiro | null>(null);
  const [modalFinalizarOs, setModalFinalizarOs] = useState<OrdemServicoParceiro | null>(null);
  const [laudoInput, setLaudoInput] = useState("");

  // Formulário de Requisição de Peça
  const [pecaDescricao, setPecaDescricao] = useState("");
  const [pecaCodigo, setPecaCodigo] = useState("");
  const [pecaQuantidade, setPecaQuantidade] = useState(1);
  const [pecaValorUnitario, setPecaValorUnitario] = useState(45.0);
  const [pecaUnidade, _setPecaUnidade] = useState("UN");

  // Toast Feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const exibirToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Versão dos dados para atualização reativa
  const [_versaoDados, setVersaoDados] = useState(1);
  const recarregar = () => setVersaoDados((v) => v + 1);

  // Lista geral de parceiros
  const parceiros = useMemo(() => carregarParceirosPrestadores(), []);

  // Parceiro logado caso a sessão seja de prestador
  const parceiroAtivo = useMemo(() => {
    if (sessao?.tipo !== "parceiro") return null;
    return parceiros.find((p) => p.id === sessao.parceiro?.id) || sessao.parceiro || null;
  }, [sessao, parceiros]);

  // Ordens do prestador logado
  const ordensPrestador = useMemo(() => {
    if (!parceiroAtivo) return [];
    return carregarOrdensDoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Todas as ordens da empresa (para o Admin)
  const todasOrdens = useMemo(() => carregarTodasOrdensParceiros(), []);

  // Agenda completa do Admin
  const [agendaEquipe, _setAgendaEquipe] = useState<ItemAgendaAdmin[]>(AGENDA_EQUIPE_ADMIN_INICIAL);

  // Chamados abertos no mural
  const ordensDisponiveis = useMemo(() => carregarOrdensDisponiveisMural(), []);

  // Indicadores financeiros do parceiro
  const financeiro = useMemo(() => {
    if (!parceiroAtivo) {
      return {
        totalReceberMaoDeObra: 0,
        totalComissaoLiquida: 0,
        totalTaxaPlataforma: 0,
        totalPagarPecas: 0,
        saldoLiquido: 0,
        totalOrdens: 0,
        ordensConcluidas: 0,
        ordensEmAndamento: 0,
        totalPecasRetiradas: 0,
        percentualComissao: 85,
      };
    }
    return calcularFaturamentoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Filtragem de ordens do prestador
  const ordensFiltradas = useMemo(() => {
    return ordensPrestador.filter((os) => {
      const termo = buscaOs.toLowerCase().trim();
      const bateTexto =
        !termo ||
        os.numeroOs.toLowerCase().includes(termo) ||
        os.clienteNome.toLowerCase().includes(termo) ||
        os.bairro.toLowerCase().includes(termo) ||
        os.descricaoServico.toLowerCase().includes(termo);

      if (!bateTexto) return false;
      if (filtroStatusOs !== "todas" && os.status !== filtroStatusOs) return false;
      return true;
    });
  }, [ordensPrestador, buscaOs, filtroStatusOs]);

  // Filtragem da agenda do Admin por bairro
  const agendaFiltrada = useMemo(() => {
    if (filtroBairroAgenda === "todos") return agendaEquipe;
    return agendaEquipe.filter((a) => a.bairro.toLowerCase().includes(filtroBairroAgenda.toLowerCase()));
  }, [agendaEquipe, filtroBairroAgenda]);

  // Lista agregada de todas as peças retiradas pelo parceiro logado
  const todasPecasRetiradasParceiro = useMemo(() => {
    const lista: Array<{ peca: PecaRetiradaAlmoxarifado; numeroOs: string; clienteNome: string; bairro: string }> = [];
    for (const os of ordensPrestador) {
      for (const p of os.pecasRetiradas) {
        lista.push({ peca: p, numeroOs: os.numeroOs, clienteNome: os.clienteNome, bairro: os.bairro });
      }
    }
    return lista;
  }, [ordensPrestador]);

  // HANDLERS DE AUTENTICAÇÃO
  const handleSubmeterLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErroLogin(null);
    if (!loginCelular.trim()) {
      setErroLogin("Informe o número do celular ou usuário.");
      return;
    }
    const res = autenticarUsuarioPortal(loginCelular, loginSenha);
    if (!res) {
      setErroLogin("Credenciais inválidas. Use seu celular ou admin e a senha padrão 123456.");
      return;
    }
    setSessao(res);
    exibirToast(`Bem-vindo, ${res.nome}!`);
  };

  const handleEntrarAtalho = (celularOuUser: string, _nomeLabel: string) => {
    setLoginCelular(celularOuUser);
    setLoginSenha("123456");
    const res = autenticarUsuarioPortal(celularOuUser, "123456");
    if (res) {
      setSessao(res);
      exibirToast(`Logado com sucesso: ${res.nome}`);
    }
  };

  const handleSair = () => {
    encerrarSessaoPortal();
    setSessao(null);
    setLoginCelular("");
    setLoginSenha("123456");
    exibirToast("Sessão finalizada.");
  };

  // HANDLERS OPERACIONAIS
  const handleAceitarOs = (osId: string) => {
    if (!parceiroAtivo) return;
    const ok = aceitarOrdemServico(osId, parceiroAtivo.id, parceiroAtivo.nomeCompleto);
    if (ok) {
      recarregar();
      exibirToast(`Ordem de serviço ${ok.numeroOs} aceita!`);
      setAbaAtiva("minhas_os");
    }
  };

  const handleSalvarPecaNaOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalRequisitarPeca) return;
    if (!pecaDescricao.trim()) {
      alert("Informe a descrição do material.");
      return;
    }
    const cod = pecaCodigo.trim() || `MAT-${Math.floor(1000 + Math.random() * 9000)}`;
    const valorTot = pecaQuantidade * pecaValorUnitario;

    adicionarPecaNaOrdem(modalRequisitarPeca.id, {
      codigo: cod,
      descricao: pecaDescricao.trim(),
      quantidade: pecaQuantidade,
      unidade: pecaUnidade,
      valorUnitario: pecaValorUnitario,
      valorTotal: valorTot,
      almoxarifado: "Almoxarifado Central Casa Nova Tangará",
    });

    recarregar();
    exibirToast(`Peça adicionada! R$ ${valorTot.toFixed(2)} debitado do faturamento.`);
    setModalRequisitarPeca(null);
    setPecaDescricao("");
    setPecaCodigo("");
    setPecaQuantidade(1);
  };

  const handleSalvarFinalizacao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalFinalizarOs) return;
    if (!laudoInput.trim()) {
      alert("Informe o laudo técnico do serviço executado.");
      return;
    }
    finalizarOrdemComLaudo(modalFinalizarOs.id, laudoInput.trim());
    recarregar();
    exibirToast(`OS ${modalFinalizarOs.numeroOs} concluída! Repasse liberado.`);
    setModalFinalizarOs(null);
    setLaudoInput("");
  };

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(10, 25, 47, 0.88)",
        backdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "1160px",
          maxHeight: "95vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 65px rgba(0,0,0,0.45)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* TOAST DE FEEDBACK */}
        {toastMsg && (
          <div
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              zIndex: 10001,
              background: "#091e3a",
              color: "#38bdf8",
              border: "1px solid #38bdf8",
              padding: "12px 20px",
              borderRadius: "10px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
              fontSize: "13px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={18} color="#22c55e" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* CABEÇALHO DO PORTAL */}
        <div
          style={{
            padding: "16px 24px",
            background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0369a1 100%)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HardHat size={26} color="#f59e0b" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ fontSize: "18px", fontWeight: 900, margin: 0, color: "#ffffff" }}>
                  Portal do Prestador Parceiro · Resolve Casa Nova
                </h2>
                <span
                  style={{
                    background: sessao?.tipo === "admin" ? "#b45309" : "#0284c7",
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    textTransform: "uppercase",
                  }}
                >
                  {sessao?.tipo === "admin" ? "Coordenação Admin" : "Tangará da Serra · MT"}
                </span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#e0f2fe" }}>
                Gestão integrada de Ordens de Serviço (OS), Faturamento a Receber, Débito de Peças e Agenda Completa
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {sessao && (
              <button
                type="button"
                onClick={handleSair}
                style={{
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <LogOut size={14} /> Sair
              </button>
            )}

            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "none",
                color: "#ffffff",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CASO NÃO ESTEJA LOGADO: TELA DE LOGIN COM CELULAR E SENHA */}
        {/* ======================================================== */}
        {!sessao && (
          <div style={{ flex: 1, overflowY: "auto", padding: "36px 24px", background: "#f8fafc" }}>
            <div
              style={{
                maxWidth: "480px",
                margin: "0 auto",
                background: "#ffffff",
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                padding: "32px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
              }}
            >
              <div style={{ textAlign: "center", marginBottom: "24px" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "14px",
                    background: "#091e3a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 12px",
                  }}
                >
                  <Lock size={28} color="#38bdf8" />
                </div>
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Acesso ao Portal Resolve
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                  Área exclusiva para Prestadores Parceiros Homologados e Coordenação Técnica em Tangará da Serra (MT).
                </p>
              </div>

              {erroLogin && (
                <div
                  style={{
                    background: "#fee2e2",
                    border: "1px solid #fca5a5",
                    color: "#991b1b",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    marginBottom: "16px",
                  }}
                >
                  {erroLogin}
                </div>
              )}

              <form onSubmit={handleSubmeterLogin} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155" }}>
                    Número do Celular / WhatsApp ou Usuário *
                  </label>
                  <div style={{ position: "relative", marginTop: "6px" }}>
                    <Smartphone
                      size={16}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Ex: 65999881122 ou admin"
                      value={loginCelular}
                      onChange={(e) => setLoginCelular(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 38px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155" }}>Senha de Acesso *</label>
                  <div style={{ position: "relative", marginTop: "6px" }}>
                    <Lock
                      size={16}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="password"
                      required
                      placeholder="Senha (Padrão: 123456)"
                      value={loginSenha}
                      onChange={(e) => setLoginSenha(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 38px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                    Senha padrão inicial configurada: <strong>123456</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    background: "linear-gradient(135deg, #091e3a, #0369a1)",
                    color: "#ffffff",
                    border: "none",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: 900,
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(9,30,58,0.25)",
                    marginTop: "6px",
                  }}
                >
                  Entrar no Portal
                </button>
              </form>

              {/* ATALHOS RÁPIDOS DE DEMONSTRAÇÃO E ACESSO */}
              <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #f1f5f9" }}>
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#64748b",
                    textTransform: "uppercase",
                    marginBottom: "10px",
                    textAlign: "center",
                  }}
                >
                  Acesso Rápido de Demonstração (1 Clique):
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("admin", "Admin")}
                    style={{
                      background: "#fffbeb",
                      border: "1px solid #fde68a",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#92400e",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>👑 Admin · Coordenação Geral & Agenda Completa</span>
                    <span style={{ fontSize: "11px", color: "#b45309" }}>Entrar →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("65999881122", "Marcos Vinicius")}
                    style={{
                      background: "#f0f9ff",
                      border: "1px solid #bae6fd",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#0369a1",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>❄️ Marcos Vinicius · Climatização & Elétrica</span>
                    <span style={{ fontSize: "11px", color: "#0284c7" }}>Entrar →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("14997462929", "Rodrigo Gonçalves")}
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#166534",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>🚰 Rodrigo Gonçalves · Hidráulica & CFTV</span>
                    <span style={{ fontSize: "11px", color: "#16a34a" }}>Entrar →</span>
                  </button>
                </div>
              </div>

              {aoAbrirCadastro && (
                <div style={{ textAlign: "center", marginTop: "20px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      aoFechar();
                      aoAbrirCadastro();
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#0284c7",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Ainda não é parceiro credenciado? <strong>Cadastre-se aqui</strong>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CASO LOGADO COMO ADMIN: VISÃO GERAL & AGENDA COMPLETA */}
        {/* ======================================================== */}
        {sessao && sessao.tipo === "admin" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* SUB-HEADER ADMIN */}
            <div
              style={{
                padding: "12px 24px",
                background: "#fef3c7",
                borderBottom: "1px solid #fde68a",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    background: "#b45309",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "3px 8px",
                    borderRadius: "4px",
                  }}
                >
                  ADMIN MASTER
                </span>
                <span style={{ fontSize: "13px", fontWeight: 800, color: "#92400e" }}>
                  Visão Global de Coordenação · Gestão de Toda a Equipe de Campo em Tangará da Serra
                </span>
              </div>

              <div style={{ fontSize: "12px", color: "#78350f" }}>
                {parceiros.length} prestadores homologados · {agendaEquipe.length} chamados na agenda hoje
              </div>
            </div>

            {/* ABAS DO ADMIN */}
            <div
              style={{
                padding: "0 24px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                gap: "20px",
                overflowX: "auto",
              }}
            >
              <button
                type="button"
                onClick={() => setAbaAdmin("agenda_equipe")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "agenda_equipe" ? "#b45309" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "agenda_equipe" ? "3px solid #b45309" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Calendar size={16} />
                <span>Agenda Completa da Equipe ({agendaEquipe.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAdmin("prestadores")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "prestadores" ? "#0284c7" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "prestadores" ? "3px solid #0284c7" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Users size={16} />
                <span>Prestadores Credenciados ({parceiros.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAdmin("almoxarifado_geral")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "almoxarifado_geral" ? "#ea580c" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "almoxarifado_geral" ? "3px solid #ea580c" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Boxes size={16} />
                <span>Almoxarifado Central & Saídas de Peças</span>
              </button>
            </div>

            {/* CONTEÚDO DO ADMIN */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
              {/* ABA ADMIN: AGENDA COMPLETA */}
              {abaAdmin === "agenda_equipe" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 2px" }}>
                        Escala e Cronograma Diário de Atendimentos
                      </h3>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                        Acompanhamento em tempo real das rotas, status de execução e técnicos em deslocamento por
                        Tangará da Serra.
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {["todos", "Centro", "Tarumã", "Europa", "Vila Alta", "Distrito"].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setFiltroBairroAgenda(b)}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                            border: "1px solid",
                            borderColor: filtroBairroAgenda === b ? "#b45309" : "#cbd5e1",
                            background: filtroBairroAgenda === b ? "#b45309" : "#ffffff",
                            color: filtroBairroAgenda === b ? "#ffffff" : "#475569",
                            cursor: "pointer",
                          }}
                        >
                          {b === "todos" ? "Todos os Bairros" : b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {agendaFiltrada.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: "#ffffff",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          padding: "16px 20px",
                          boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "14px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                          <div
                            style={{
                              background: "#091e3a",
                              color: "#38bdf8",
                              padding: "8px 12px",
                              borderRadius: "8px",
                              textAlign: "center",
                              minWidth: "70px",
                            }}
                          >
                            <div style={{ fontSize: "14px", fontWeight: 900 }}>{item.horario}</div>
                            <div style={{ fontSize: "10px", color: "#93c5fd" }}>{item.data}</div>
                          </div>

                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontSize: "12px", fontWeight: 800, color: "#0284c7" }}>
                                {item.numeroOs}
                              </span>
                              <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                                {item.clienteNome}
                              </span>
                              <span style={{ fontSize: "12px", color: "#64748b" }}>{item.clienteTelefone}</span>
                            </div>

                            <div style={{ fontSize: "12px", color: "#334155", margin: "3px 0", fontWeight: 600 }}>
                              {item.servico}
                            </div>

                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <MapPin size={12} color="#0284c7" />
                              <span>
                                {item.endereco} · Bairro <strong>{item.bairro}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>Técnico Designado:</div>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#091e3a" }}>
                              {item.tecnicoDesignado}
                            </div>
                            <a
                              href={`https://wa.me/55${item.tecnicoCelular}?text=${encodeURIComponent(
                                `Olá ${item.tecnicoDesignado}! Coordenação Casa Nova falando sobre o chamado ${item.numeroOs} agendado para ${item.horario}.`,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                fontSize: "11px",
                                color: "#16a34a",
                                fontWeight: 700,
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                              }}
                            >
                              <MessageCircle size={12} /> WhatsApp Técnico
                            </a>
                          </div>

                          <div>
                            <span
                              style={{
                                display: "inline-block",
                                padding: "4px 10px",
                                borderRadius: "20px",
                                fontSize: "11px",
                                fontWeight: 800,
                                textTransform: "uppercase",
                                background:
                                  item.status === "concluido"
                                    ? "#dcfce7"
                                    : item.status === "em_execucao"
                                      ? "#e0f2fe"
                                      : item.status === "a_caminho"
                                        ? "#fef3c7"
                                        : "#f1f5f9",
                                color:
                                  item.status === "concluido"
                                    ? "#166534"
                                    : item.status === "em_execucao"
                                      ? "#0369a1"
                                      : item.status === "a_caminho"
                                        ? "#92400e"
                                        : "#475569",
                              }}
                            >
                              {item.status === "concluido"
                                ? "Concluído"
                                : item.status === "em_execucao"
                                  ? "Em Execução"
                                  : item.status === "a_caminho"
                                    ? "A Caminho"
                                    : "Agendado"}
                            </span>
                            <div
                              style={{
                                fontSize: "13px",
                                fontWeight: 900,
                                color: "#166534",
                                marginTop: "4px",
                                textAlign: "right",
                              }}
                            >
                              +{reais(item.valorMaoDeObra)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ABA ADMIN: PRESTADORES */}
              {abaAdmin === "prestadores" && (
                <div
                  style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px" }}>
                    Rede de Prestadores Credenciados ({parceiros.length})
                  </h4>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    {parceiros.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "14px",
                          background: "#f8fafc",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <div style={{ fontWeight: 800, color: "#0f172a" }}>{p.nomeCompleto}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {p.protocolo} · {p.tipoPessoa.toUpperCase()}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: p.status === "homologado_ativo" ? "#dcfce7" : "#fef3c7",
                              color: p.status === "homologado_ativo" ? "#15803d" : "#b45309",
                            }}
                          >
                            {p.status === "homologado_ativo" ? "Ativo" : "Pendente"}
                          </span>
                        </div>

                        <div style={{ fontSize: "12px", color: "#334155", margin: "8px 0 4px" }}>
                          <strong>WhatsApp:</strong> {p.whatsapp}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          Comissão: {p.percentualComissaoPrestador ?? 85}% | Crédito: R${" "}
                          {(p.limiteCreditoAlmoxarifado ?? 3000).toLocaleString("pt-BR")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ABA ADMIN: ALMOXARIFADO GERAL */}
              {abaAdmin === "almoxarifado_geral" && (
                <div
                  style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#9a3412", margin: "0 0 12px" }}>
                    Saída Geral de Peças & Insumos no Almoxarifado Casa Nova Tangará
                  </h4>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>
                    Todas as peças fornecidas para as ordens de serviço executadas pela rede de prestadores
                    credenciados.
                  </p>

                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Código</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Material</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS / Cliente</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Qtd</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Valor Faturado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todasOrdens.flatMap((o) =>
                        o.pecasRetiradas.map((p) => (
                          <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#091e3a" }}>{p.codigo}</td>
                            <td style={{ padding: "10px 14px" }}>{p.descricao}</td>
                            <td style={{ padding: "10px 14px", color: "#0284c7", fontWeight: 700 }}>
                              {o.numeroOs} ({o.clienteNome})
                            </td>
                            <td style={{ padding: "10px 14px" }}>
                              {p.quantidade} {p.unidade}
                            </td>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}>
                              {reais(p.valorTotal)}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CASO LOGADO COMO PRESTADOR HOMOLOGADO */}
        {/* ======================================================== */}
        {sessao && sessao.tipo === "parceiro" && parceiroAtivo && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* SUB-HEADER: DADOS DO PARCEIRO LOGADO */}
            <div
              style={{
                padding: "12px 24px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
                <div>
                  <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                    {parceiroAtivo.nomeCompleto}
                  </span>
                  {parceiroAtivo.razaoSocial && (
                    <span style={{ fontSize: "12px", color: "#64748b", marginLeft: "6px" }}>
                      ({parceiroAtivo.razaoSocial})
                    </span>
                  )}
                  <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>
                    <strong>CPF/CNPJ:</strong> {parceiroAtivo.cpfCnpj} · <strong>WhatsApp:</strong>{" "}
                    {parceiroAtivo.whatsapp} · <strong>Chave Pix:</strong> {parceiroAtivo.chavePix} (
                    {parceiroAtivo.tipoChavePix})
                  </div>
                </div>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {parceiroAtivo.especialidades.slice(0, 2).map((esp) => (
                    <span
                      key={esp}
                      style={{
                        background: "#e0f2fe",
                        color: "#0369a1",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {esp}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "4px 10px",
                    borderRadius: "20px",
                  }}
                >
                  <ShieldCheck size={14} color="#16a34a" /> Homologado Ativo
                </span>
              </div>
            </div>

            {/* CARDS DE RESUMO FINANCEIRO (MÃO DE OBRA A RECEBER vs PEÇAS A PAGAR) */}
            <div
              style={{
                padding: "16px 24px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "14px",
              }}
            >
              {/* CARD 1: FATURAMENTO A RECEBER */}
              <div
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
                  border: "1px solid #86efac",
                  borderRadius: "12px",
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#166534",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <ArrowUpRight size={16} color="#16a34a" />
                    <span>FATURAMENTO A RECEBER (MÃO DE OBRA)</span>
                  </div>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#14532d", margin: "4px 0 2px" }}>
                    {reais(financeiro.totalReceberMaoDeObra)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#15803d" }}>
                    Comissão {financeiro.percentualComissao}% ({reais(financeiro.totalComissaoLiquida)} líquida)
                  </div>
                </div>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <DollarSign size={22} color="#16a34a" />
                </div>
              </div>

              {/* CARD 2: FATURAMENTO A PAGAR (PEÇAS DO ALMOXARIFADO CASA NOVA) */}
              <div
                style={{
                  background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
                  border: "1px solid #fdba74",
                  borderRadius: "12px",
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#9a3412",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <ArrowDownRight size={16} color="#ea580c" />
                    <span>FATURAMENTO A PAGAR (PEÇAS)</span>
                  </div>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#7c2d12", margin: "4px 0 2px" }}>
                    {reais(financeiro.totalPagarPecas)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#c2410c" }}>
                    Insumos retirados na Casa Nova ({financeiro.totalPecasRetiradas} itens)
                  </div>
                </div>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Boxes size={22} color="#ea580c" />
                </div>
              </div>

              {/* CARD 3: SALDO LÍQUIDO A RECEBER */}
              <div
                style={{
                  background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
                  border: "1px solid #7dd3fc",
                  borderRadius: "12px",
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#0369a1",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Receipt size={16} color="#0284c7" />
                    <span>SALDO LÍQUIDO A RECEBER</span>
                  </div>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#0c4a6e", margin: "4px 0 2px" }}>
                    {reais(financeiro.saldoLiquido)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#0284c7" }}>Repasse via Pix semanal toda sexta-feira</div>
                </div>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CheckCircle2 size={22} color="#0284c7" />
                </div>
              </div>
            </div>

            {/* ABAS DO PRESTADOR */}
            <div
              style={{
                padding: "0 24px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                gap: "20px",
                overflowX: "auto",
              }}
            >
              <button
                type="button"
                onClick={() => setAbaAtiva("minhas_os")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAtiva === "minhas_os" ? "#0284c7" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAtiva === "minhas_os" ? "3px solid #0284c7" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <FileCheck2 size={16} />
                <span>Minhas Ordens de Serviço ({ordensPrestador.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("pecas_almoxarifado")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAtiva === "pecas_almoxarifado" ? "#ea580c" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAtiva === "pecas_almoxarifado" ? "3px solid #ea580c" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Boxes size={16} />
                <span>Peças Retiradas ({todasPecasRetiradasParceiro.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("comissoes")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAtiva === "comissoes" ? "#0284c7" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAtiva === "comissoes" ? "3px solid #0284c7" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Percent size={16} />
                <span>Comissões & Repasses Pix</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("atendimentos")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAtiva === "atendimentos" ? "#16a34a" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAtiva === "atendimentos" ? "3px solid #16a34a" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Star size={16} />
                <span>Atendimentos & Avaliações</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("oportunidades")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAtiva === "oportunidades" ? "#f59e0b" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAtiva === "oportunidades" ? "3px solid #f59e0b" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sparkles size={16} />
                <span>Chamados Disponíveis ({ordensDisponiveis.length})</span>
              </button>
            </div>

            {/* CONTEÚDO PRINCIPAL DO PRESTADOR */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
              {/* ABA 1: MINHAS OS */}
              {abaAtiva === "minhas_os" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: "260px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          borderRadius: "8px",
                          padding: "6px 12px",
                          width: "100%",
                        }}
                      >
                        <Search size={16} color="#64748b" />
                        <input
                          type="text"
                          placeholder="Buscar por OS, cliente, bairro ou serviço..."
                          value={buscaOs}
                          onChange={(e) => setBuscaOs(e.target.value)}
                          style={{ border: "none", outline: "none", width: "100%", fontSize: "13px" }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px" }}>
                      {[
                        { rotulo: "Todas", valor: "todas" },
                        { rotulo: "Em Andamento", valor: "em_andamento" },
                        { rotulo: "Concluídas", valor: "concluida" },
                      ].map((f) => (
                        <button
                          key={f.valor}
                          type="button"
                          onClick={() => setFiltroStatusOs(f.valor)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 700,
                            border: "1px solid",
                            borderColor: filtroStatusOs === f.valor ? "#0284c7" : "#cbd5e1",
                            background: filtroStatusOs === f.valor ? "#0284c7" : "#ffffff",
                            color: filtroStatusOs === f.valor ? "#ffffff" : "#475569",
                            cursor: "pointer",
                          }}
                        >
                          {f.rotulo}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {ordensFiltradas.map((os) => {
                      const totalPecasOs = os.pecasRetiradas.reduce((acc, p) => acc + p.valorTotal, 0);
                      const comissaoLiq = (os.valorMaoDeObra * (parceiroAtivo.percentualComissaoPrestador ?? 85)) / 100;
                      const saldoLiqOs = comissaoLiq - totalPecasOs;

                      return (
                        <div
                          key={os.id}
                          style={{
                            background: "#ffffff",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            padding: "16px 20px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              flexWrap: "wrap",
                              gap: "10px",
                              borderBottom: "1px solid #f1f5f9",
                              paddingBottom: "12px",
                              marginBottom: "12px",
                            }}
                          >
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <span
                                  style={{
                                    background: "#091e3a",
                                    color: "#38bdf8",
                                    fontSize: "12px",
                                    fontWeight: 900,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                  }}
                                >
                                  {os.numeroOs}
                                </span>
                                <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                                  {os.clienteNome}
                                </span>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>{os.clienteTelefone}</span>
                              </div>
                              <div
                                style={{
                                  fontSize: "12px",
                                  color: "#475569",
                                  marginTop: "4px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <MapPin size={13} color="#0284c7" />
                                <span>
                                  {os.endereco} · Bairro <strong>{os.bairro}</strong> (Tangará da Serra)
                                </span>
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: "20px",
                                  fontSize: "11px",
                                  fontWeight: 800,
                                  textTransform: "uppercase",
                                  background: os.status === "concluida" ? "#dcfce7" : "#e0f2fe",
                                  color: os.status === "concluida" ? "#166534" : "#0369a1",
                                }}
                              >
                                {os.status === "concluida" ? "Concluída" : "Em Andamento"}
                              </span>
                              <span style={{ fontSize: "12px", color: "#64748b" }}>
                                {os.dataAgendada} às {os.horario}
                              </span>
                            </div>
                          </div>

                          <div style={{ fontSize: "13px", color: "#1e293b", marginBottom: "12px" }}>
                            <strong>Serviço:</strong> {os.descricaoServico}
                          </div>

                          {/* PEÇAS RETIRADAS NA CASA NOVA */}
                          <div
                            style={{
                              background: "#fff7ed",
                              border: "1px solid #fdba74",
                              borderRadius: "8px",
                              padding: "10px 14px",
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
                              <span
                                style={{
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  color: "#9a3412",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <Boxes size={14} color="#ea580c" /> Peças Retiradas no Almoxarifado Casa Nova (Débito do
                                Prestador):
                              </span>
                              <span style={{ fontSize: "12px", fontWeight: 800, color: "#c2410c" }}>
                                Total Peças: {reais(totalPecasOs)}
                              </span>
                            </div>

                            {os.pecasRetiradas.length === 0 ? (
                              <div style={{ fontSize: "12px", color: "#64748b", fontStyle: "italic" }}>
                                Nenhuma peça retirada no almoxarifado para esta OS ainda.
                              </div>
                            ) : (
                              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                {os.pecasRetiradas.map((p) => (
                                  <div
                                    key={p.id}
                                    style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}
                                  >
                                    <span>
                                      <strong>[{p.codigo}]</strong> {p.descricao} ({p.quantidade} {p.unidade})
                                    </span>
                                    <span style={{ fontWeight: 800, color: "#b91c1c" }}>- {reais(p.valorTotal)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* RODAPÉ OS */}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "10px",
                              borderTop: "1px solid #f1f5f9",
                              paddingTop: "10px",
                            }}
                          >
                            <div style={{ display: "flex", gap: "14px", fontSize: "12px" }}>
                              <span>
                                Mão de Obra: <strong style={{ color: "#16a34a" }}>+{reais(os.valorMaoDeObra)}</strong>
                              </span>
                              <span>
                                Sua Comissão ({parceiroAtivo.percentualComissaoPrestador ?? 85}%):{" "}
                                <strong style={{ color: "#0284c7" }}>+{reais(comissaoLiq)}</strong>
                              </span>
                              <span>
                                Saldo Líquido OS: <strong style={{ color: "#0f172a" }}>={reais(saldoLiqOs)}</strong>
                              </span>
                            </div>

                            <div style={{ display: "flex", gap: "8px" }}>
                              <button
                                type="button"
                                onClick={() => setModalRequisitarPeca(os)}
                                style={{
                                  background: "#fff7ed",
                                  color: "#ea580c",
                                  border: "1px solid #fdba74",
                                  padding: "6px 12px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <PackagePlus size={14} /> + Retirar Peça Almoxarifado
                              </button>

                              {os.status !== "concluida" && (
                                <button
                                  type="button"
                                  onClick={() => setModalFinalizarOs(os)}
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <CheckCircle2 size={14} /> Concluir OS
                                </button>
                              )}

                              <a
                                href={`https://maps.google.com/?q=${encodeURIComponent(`${os.endereco}, Tangará da Serra - MT`)}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  background: "#f1f5f9",
                                  color: "#334155",
                                  border: "1px solid #cbd5e1",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 700,
                                  textDecoration: "none",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Navigation size={13} color="#0284c7" /> Rota GPS
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ABA 2: PEÇAS RETIRADAS */}
              {abaAtiva === "pecas_almoxarifado" && (
                <div
                  style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "14px",
                    }}
                  >
                    <div>
                      <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#9a3412", margin: 0 }}>
                        Peças & Insumos Retirados no Almoxarifado Casa Nova Tangará
                      </h4>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                        Valores a preço de custo retirados na nossa loja, debitados automaticamente no repasse semanal.
                      </p>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 900, color: "#b91c1c" }}>
                      Total a Pagar: {reais(financeiro.totalPagarPecas)}
                    </div>
                  </div>

                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Código</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Material</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS Vinculada</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Data Retirada</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Qtd</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Débito</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todasPecasRetiradasParceiro.map(({ peca, numeroOs, clienteNome }) => (
                        <tr key={peca.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "10px 14px", fontWeight: 800, color: "#091e3a" }}>{peca.codigo}</td>
                          <td style={{ padding: "10px 14px" }}>{peca.descricao}</td>
                          <td style={{ padding: "10px 14px", color: "#0284c7", fontWeight: 700 }}>
                            {numeroOs} ({clienteNome})
                          </td>
                          <td style={{ padding: "10px 14px", color: "#64748b" }}>{peca.retiradaEm}</td>
                          <td style={{ padding: "10px 14px" }}>
                            {peca.quantidade} {peca.unidade}
                          </td>
                          <td style={{ padding: "10px 14px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}>
                            {reais(peca.valorTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ABA 3: COMISSÕES & REPASSES */}
              {abaAtiva === "comissoes" && (
                <div
                  style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                    Regras de Comissão e Conciliação Semanal
                  </h4>
                  <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
                    Seu percentual homologado na Casa Nova Resolve é de{" "}
                    <strong>{parceiroAtivo.percentualComissaoPrestador ?? 85}% da mão de obra bruta</strong>.
                  </p>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "12px",
                      background: "#f8fafc",
                      padding: "16px",
                      borderRadius: "10px",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>MÃO DE OBRA BRUTA</div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#16a34a" }}>
                        +{reais(financeiro.totalReceberMaoDeObra)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        SUA COMISSÃO LÍQUIDA ({financeiro.percentualComissao}%)
                      </div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#0284c7" }}>
                        +{reais(financeiro.totalComissaoLiquida)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>DÉBITO PEÇAS ALMOXARIFADO</div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#dc2626" }}>
                        -{reais(financeiro.totalPagarPecas)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#0369a1", fontWeight: 800 }}>
                        VALOR LÍQUIDO DO REPASSE
                      </div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#091e3a" }}>
                        {reais(financeiro.saldoLiquido)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: "16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "#166534" }}>
                      Chave Pix: <strong>{parceiroAtivo.chavePix}</strong> ({parceiroAtivo.tipoChavePix}) · Repasse
                      semanal programado
                    </span>
                    <button
                      type="button"
                      onClick={() => exibirToast("Solicitação de adiantamento Pix enviada ao financeiro!")}
                      style={{
                        background: "#091e3a",
                        color: "#38bdf8",
                        border: "1px solid #38bdf8",
                        padding: "8px 16px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <Send size={14} style={{ display: "inline", marginRight: 4 }} /> Solicitar Repasse Imediato no Pix
                    </button>
                  </div>
                </div>
              )}

              {/* ABA 4: ATENDIMENTOS & AVALIAÇÕES */}
              {abaAtiva === "atendimentos" && (
                <div
                  style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                        Histórico de Atendimentos & Avaliações dos Clientes
                      </h4>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                        Avaliações reais dos moradores de Tangará da Serra sobre a pontualidade e qualidade do serviço.
                      </p>
                    </div>

                    <div
                      style={{
                        background: "#fef3c7",
                        padding: "8px 14px",
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Star size={18} color="#d97706" fill="#d97706" />
                      <span style={{ fontSize: "16px", fontWeight: 900, color: "#92400e" }}>
                        {parceiroAtivo.avaliacoesMedia?.toFixed(1) || "5.0"}
                      </span>
                      <span style={{ fontSize: "11px", color: "#b45309" }}>
                        ({parceiroAtivo.totalAtendimentos || 1} atendimentos)
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {ordensPrestador
                      .filter((o) => o.avaliacaoCliente)
                      .map((o) => (
                        <div
                          key={o.id}
                          style={{
                            background: "#f8fafc",
                            padding: "14px",
                            borderRadius: "10px",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                              <strong style={{ fontSize: "13px", color: "#0f172a" }}>{o.clienteNome}</strong>
                              <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "6px" }}>
                                ({o.bairro}) · {o.numeroOs}
                              </span>
                            </div>
                            <div style={{ display: "flex", gap: "2px" }}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={13}
                                  color={s <= (o.avaliacaoCliente?.estrelas ?? 5) ? "#f59e0b" : "#cbd5e1"}
                                  fill={s <= (o.avaliacaoCliente?.estrelas ?? 5) ? "#f59e0b" : "none"}
                                />
                              ))}
                            </div>
                          </div>
                          <p style={{ fontSize: "12px", color: "#334155", margin: "6px 0 2px", fontStyle: "italic" }}>
                            "{o.avaliacaoCliente?.comentario}"
                          </p>
                          <div style={{ fontSize: "10px", color: "#94a3b8" }}>
                            Avaliado em: {o.avaliacaoCliente?.avaliadoEm}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ABA 5: MURAL DE CHAMADOS */}
              {abaAtiva === "oportunidades" && (
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}
                >
                  {ordensDisponiveis.map((os) => (
                    <div
                      key={os.id}
                      style={{
                        background: "#ffffff",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        padding: "16px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                          <span
                            style={{
                              background: "#091e3a",
                              color: "#38bdf8",
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: "4px",
                            }}
                          >
                            {os.numeroOs}
                          </span>
                          <span
                            style={{
                              background: "#e0f2fe",
                              color: "#0369a1",
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "4px",
                            }}
                          >
                            {os.categoria}
                          </span>
                        </div>
                        <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                          {os.clienteNome}
                        </h4>
                        <div style={{ fontSize: "12px", color: "#475569", marginBottom: "8px" }}>
                          Bairro {os.bairro} · {os.endereco}
                        </div>
                        <p style={{ fontSize: "12px", color: "#334155", margin: "0 0 12px" }}>{os.descricaoServico}</p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: "12px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "10px", color: "#64748b" }}>VALOR DA MÃO DE OBRA</div>
                          <div style={{ fontSize: "16px", fontWeight: 900, color: "#16a34a" }}>
                            +{reais(os.valorMaoDeObra)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAceitarOs(os.id)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          Aceitar Chamado
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBMODAL: REQUISITAR PEÇAS NO ALMOXARIFADO CASA NOVA */}
        {/* ======================================================== */}
        {modalRequisitarPeca && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10002,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "520px",
                padding: "20px 24px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Retirar Peças no Almoxarifado Casa Nova
                </h3>
                <button
                  type="button"
                  onClick={() => setModalRequisitarPeca(null)}
                  style={{ background: "none", border: "none", cursor: "pointer" }}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  background: "#fff7ed",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#9a3412",
                  marginBottom: "14px",
                }}
              >
                Vinculando à OS <strong>{modalRequisitarPeca.numeroOs}</strong> ({modalRequisitarPeca.clienteNome}). O
                valor será debitado a preço de custo no seu repasse semanal.
              </div>

              <form onSubmit={handleSalvarPecaNaOs} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Descrição da Peça / Insumo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Disjuntor 32A, Tubo Cobre 1/4..."
                    value={pecaDescricao}
                    onChange={(e) => setPecaDescricao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Quantidade *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={pecaQuantidade}
                      onChange={(e) => setPecaQuantidade(Number(e.target.value) || 1)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Valor Unitário (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={pecaValorUnitario}
                      onChange={(e) => setPecaValorUnitario(Number(e.target.value) || 0)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalRequisitarPeca(null)}
                    style={{
                      background: "#f1f5f9",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      background: "#ea580c",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 18px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Confirmar Retirada
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBMODAL: CONCLUIR OS COM LAUDO */}
        {/* ======================================================== */}
        {modalFinalizarOs && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10002,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "520px",
                padding: "20px 24px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Concluir OS {modalFinalizarOs.numeroOs}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalFinalizarOs(null)}
                  style={{ background: "none", border: "none", cursor: "pointer" }}
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={handleSalvarFinalizacao}
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Laudo Técnico e Procedimentos Executados *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Descreva o serviço executado e testes realizados..."
                    value={laudoInput}
                    onChange={(e) => setLaudoInput(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalFinalizarOs(null)}
                    style={{
                      background: "#f1f5f9",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      background: "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 18px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Concluir e Liberar Faturamento
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
