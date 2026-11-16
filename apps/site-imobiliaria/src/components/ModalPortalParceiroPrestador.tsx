import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  HardHat,
  MapPin,
  MessageCircle,
  PackagePlus,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import {
  aceitarOrdemServico,
  adicionarPecaNaOrdem,
  calcularFaturamentoParceiro,
  carregarOrdensDisponiveisMural,
  carregarOrdensDoParceiro,
  carregarParceirosPrestadores,
  definirParceiroLogado,
  finalizarOrdemComLaudo,
  type OrdemServicoParceiro,
  obterParceiroLogado,
  type ParceiroPrestador,
  type PecaRetiradaAlmoxarifado,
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
  // Lista de parceiros cadastrados
  const [parceiros, setParceiros] = useState<ParceiroPrestador[]>(() => carregarParceirosPrestadores());
  const [parceiroAtivo, setParceiroAtivo] = useState<ParceiroPrestador | null>(() => obterParceiroLogado());

  // Aba ativa do portal
  const [abaAtiva, setAbaAtiva] = useState<"minhas_os" | "pecas_almoxarifado" | "oportunidades" | "extrato_pix">(
    "minhas_os",
  );

  // Filtros de OS
  const [filtroStatusOs, setFiltroStatusOs] = useState<string>("todas");
  const [buscaOs, setBuscaOs] = useState("");

  // Submodais
  const [modalRequisitarPeca, setModalRequisitarPeca] = useState<OrdemServicoParceiro | null>(null);
  const [modalFinalizarOs, setModalFinalizarOs] = useState<OrdemServicoParceiro | null>(null);
  const [laudoInput, setLaudoInput] = useState("");

  // Formulário de Requisição de Peça no Almoxarifado
  const [pecaDescricao, setPecaDescricao] = useState("");
  const [pecaCodigo, setPecaCodigo] = useState("");
  const [pecaQuantidade, setPecaQuantidade] = useState(1);
  const [pecaValorUnitario, setPecaValorUnitario] = useState(45.0);
  const [pecaUnidade, _setPecaUnidade] = useState("UN");

  // Feedback Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const exibirToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Recarregar dados
  const [_versaoDados, setVersaoDados] = useState(1);
  const recarregar = () => {
    setParceiros(carregarParceirosPrestadores());
    setVersaoDados((v) => v + 1);
  };

  const handleTrocarParceiro = (parc: ParceiroPrestador) => {
    setParceiroAtivo(parc);
    definirParceiroLogado(parc.id);
    exibirToast(`Logado como parceiro: ${parc.nomeCompleto}`);
  };

  // Ordens do parceiro logado
  const ordens = useMemo(() => {
    if (!parceiroAtivo) return [];
    return carregarOrdensDoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Ordens disponíveis para aceitar
  const ordensDisponiveis = useMemo(() => {
    return carregarOrdensDisponiveisMural();
  }, []);

  // Resumo financeiro do parceiro
  const financeiro = useMemo(() => {
    if (!parceiroAtivo) {
      return {
        totalReceberMaoDeObra: 0,
        totalPagarPecas: 0,
        saldoLiquido: 0,
        totalOrdens: 0,
        ordensConcluidas: 0,
        ordensEmAndamento: 0,
        totalPecasRetiradas: 0,
      };
    }
    return calcularFaturamentoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Filtragem de OS
  const ordensFiltradas = useMemo(() => {
    return ordens.filter((os) => {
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
  }, [ordens, buscaOs, filtroStatusOs]);

  // Lista agregada de todas as peças retiradas pelo parceiro
  const todasPecasRetiradas = useMemo(() => {
    const lista: Array<{ peca: PecaRetiradaAlmoxarifado; numeroOs: string; clienteNome: string; bairro: string }> = [];
    for (const os of ordens) {
      for (const p of os.pecasRetiradas) {
        lista.push({ peca: p, numeroOs: os.numeroOs, clienteNome: os.clienteNome, bairro: os.bairro });
      }
    }
    return lista;
  }, [ordens]);

  // Ações
  const handleAceitarOs = (osId: string) => {
    if (!parceiroAtivo) return;
    const ok = aceitarOrdemServico(osId, parceiroAtivo.id);
    if (ok) {
      recarregar();
      exibirToast(`Ordem de serviço ${ok.numeroOs} aceita com sucesso!`);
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
    exibirToast(`OS ${modalFinalizarOs.numeroOs} concluída com sucesso! Faturamento liberado.`);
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
          maxWidth: "1140px",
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

        {/* CABEÇALHO DO PORTAL DO PRESTADOR */}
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
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    textTransform: "uppercase",
                  }}
                >
                  Tangará da Serra · MT
                </span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#e0f2fe" }}>
                Gestão integrada de Ordens de Serviço (OS), Faturamento a Receber e Débito de Peças do Almoxarifado
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Seletor rápido de parceiro logado */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(255,255,255,0.1)",
                padding: "4px 10px",
                borderRadius: "8px",
              }}
            >
              <User size={14} color="#38bdf8" />
              <select
                value={parceiroAtivo?.id || ""}
                onChange={(e) => {
                  const sel = parceiros.find((p) => p.id === e.target.value);
                  if (sel) handleTrocarParceiro(sel);
                }}
                style={{
                  background: "transparent",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 700,
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                {parceiros.map((p) => (
                  <option key={p.id} value={p.id} style={{ color: "#0f172a" }}>
                    {p.nomeCompleto} ({p.protocolo})
                  </option>
                ))}
              </select>
            </div>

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

        {/* SUB-HEADER: DADOS DO PARCEIRO LOGADO */}
        {parceiroAtivo && (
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
                {parceiroAtivo.especialidades.length > 2 && (
                  <span
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "6px",
                    }}
                  >
                    +{parceiroAtivo.especialidades.length - 2}
                  </span>
                )}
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

              {aoAbrirCadastro && (
                <button
                  type="button"
                  onClick={() => {
                    aoFechar();
                    aoAbrirCadastro();
                  }}
                  style={{
                    background: "transparent",
                    border: "1px solid #cbd5e1",
                    color: "#0284c7",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Novo Cadastro
                </button>
              )}
            </div>
          </div>
        )}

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
          {/* CARD 1: FATURAMENTO A RECEBER (MÃO DE OBRA) */}
          <div
            style={{
              background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
              border: "1px solid #86efac",
              borderRadius: "12px",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              boxShadow: "0 2px 6px rgba(34,197,94,0.08)",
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
                <span>FATURAMENTO A RECEBER</span>
              </div>
              <div style={{ fontSize: "22px", fontWeight: 900, color: "#14532d", margin: "4px 0 2px" }}>
                {reais(financeiro.totalReceberMaoDeObra)}
              </div>
              <div style={{ fontSize: "11px", color: "#15803d" }}>
                Mão de obra de {financeiro.totalOrdens} ordens de serviço ({financeiro.ordensConcluidas} concluídas)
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
                boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
              }}
            >
              <DollarSign size={22} color="#16a34a" />
            </div>
          </div>

          {/* CARD 2: FATURAMENTO A PAGAR (PEÇAS DA NOSSA EMPRESA RETIRADAS NO ALMOXARIFADO) */}
          <div
            style={{
              background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
              border: "1px solid #fdba74",
              borderRadius: "12px",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              boxShadow: "0 2px 6px rgba(249,115,22,0.08)",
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
                Peças retiradas no Almoxarifado Casa Nova ({financeiro.totalPecasRetiradas} itens)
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
                boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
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
              boxShadow: "0 2px 6px rgba(2,132,199,0.08)",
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
              <div style={{ fontSize: "11px", color: "#0284c7" }}>
                Repasse líquido via Pix semanal na chave cadastrada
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
                boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
              }}
            >
              <CheckCircle2 size={22} color="#0284c7" />
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO DE ABAS */}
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
              gap: "8px",
            }}
          >
            <FileCheck2 size={16} />
            <span>Minhas Ordens de Serviço ({ordens.length})</span>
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
              gap: "8px",
            }}
          >
            <Boxes size={16} />
            <span>Peças Retiradas no Almoxarifado ({todasPecasRetiradas.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("oportunidades")}
            style={{
              padding: "12px 4px",
              border: "none",
              background: "none",
              color: abaAtiva === "oportunidades" ? "#16a34a" : "#64748b",
              fontWeight: 800,
              fontSize: "13px",
              borderBottom: abaAtiva === "oportunidades" ? "3px solid #16a34a" : "3px solid transparent",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Sparkles size={16} />
            <span>Mural de Chamados Disponíveis ({ordensDisponiveis.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("extrato_pix")}
            style={{
              padding: "12px 4px",
              border: "none",
              background: "none",
              color: abaAtiva === "extrato_pix" ? "#0284c7" : "#64748b",
              fontWeight: 800,
              fontSize: "13px",
              borderBottom: abaAtiva === "extrato_pix" ? "3px solid #0284c7" : "3px solid transparent",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <DollarSign size={16} />
            <span>Extrato Financeiro & Pix</span>
          </button>
        </div>

        {/* CONTEÚDO PRINCIPAL DAS ABAS */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
          {/* ======================================================== */}
          {/* ABA 1: MINHAS ORDENS DE SERVIÇO */}
          {/* ======================================================== */}
          {abaAtiva === "minhas_os" && (
            <div>
              {/* Barra de Filtros */}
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

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {[
                    { rotulo: "Todas", valor: "todas" },
                    { rotulo: "Em Andamento", valor: "em_andamento" },
                    { rotulo: "Aguardando Peças", valor: "aguardando_pecas" },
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

              {/* Lista de Ordens de Serviço */}
              {ordensFiltradas.length === 0 ? (
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "1px dashed #cbd5e1",
                    padding: "40px 20px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  <FileCheck2 size={40} color="#94a3b8" style={{ margin: "0 auto 12px" }} />
                  <div style={{ fontSize: "15px", fontWeight: 700, color: "#1e293b" }}>
                    Nenhuma ordem de serviço encontrada
                  </div>
                  <div style={{ fontSize: "13px", marginTop: "4px" }}>
                    Você pode aceitar novos chamados disponíveis no mural de oportunidades.
                  </div>
                  <button
                    type="button"
                    onClick={() => setAbaAtiva("oportunidades")}
                    style={{
                      marginTop: "16px",
                      background: "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Sparkles size={16} /> Ver Chamados Disponíveis
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {ordensFiltradas.map((os) => {
                    const totalPecasOs = os.pecasRetiradas.reduce((acc, p) => acc + p.valorTotal, 0);
                    const saldoLiquidoOs = os.valorMaoDeObra - totalPecasOs;

                    return (
                      <div
                        key={os.id}
                        style={{
                          background: "#ffffff",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          padding: "16px 20px",
                          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                        }}
                      >
                        {/* Linha Superior: Cabeçalho da OS */}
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
                                background:
                                  os.status === "concluida"
                                    ? "#dcfce7"
                                    : os.status === "em_andamento"
                                      ? "#e0f2fe"
                                      : "#fef3c7",
                                color:
                                  os.status === "concluida"
                                    ? "#166534"
                                    : os.status === "em_andamento"
                                      ? "#0369a1"
                                      : "#92400e",
                              }}
                            >
                              {os.status === "concluida"
                                ? "Concluída"
                                : os.status === "em_andamento"
                                  ? "Em Andamento"
                                  : "Aguardando Peças"}
                            </span>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                              {os.dataAgendada} às {os.horario}
                            </span>
                          </div>
                        </div>

                        {/* Descrição do Serviço */}
                        <div style={{ fontSize: "13px", color: "#1e293b", marginBottom: "12px" }}>
                          <strong>Serviço Contratado:</strong> {os.descricaoServico}
                        </div>

                        {/* Relação de Peças Retiradas na Casa Nova (A PAGAR) */}
                        <div
                          style={{
                            background: "#fafafa",
                            border: "1px solid #f1f5f9",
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
                              <Boxes size={14} color="#ea580c" />
                              Peças & Insumos Retirados na Casa Nova (Débito do Profissional):
                            </span>
                            <span style={{ fontSize: "12px", fontWeight: 800, color: "#c2410c" }}>
                              Total de Peças: {reais(totalPecasOs)}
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
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    fontSize: "12px",
                                    color: "#334155",
                                    borderBottom: "1px dashed #e2e8f0",
                                    paddingBottom: "3px",
                                  }}
                                >
                                  <div>
                                    <span style={{ fontWeight: 700, color: "#091e3a" }}>[{p.codigo}]</span>{" "}
                                    {p.descricao} ({p.quantidade} {p.unidade} × {reais(p.valorUnitario)})
                                  </div>
                                  <div style={{ fontWeight: 800, color: "#b91c1c" }}>- {reais(p.valorTotal)}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Laudo Técnico se houver */}
                        {os.laudoTecnico && (
                          <div
                            style={{
                              background: "#f0fdf4",
                              border: "1px solid #bbf7d0",
                              borderRadius: "8px",
                              padding: "8px 12px",
                              fontSize: "12px",
                              color: "#166534",
                              marginBottom: "12px",
                            }}
                          >
                            <strong>Laudo de Conclusão:</strong> {os.laudoTecnico} (Concluído em: {os.concluidaEm})
                          </div>
                        )}

                        {/* Rodapé da OS: Conciliação Financeira & Ações */}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "12px",
                            paddingTop: "10px",
                            borderTop: "1px solid #f1f5f9",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                            <div>
                              <span style={{ fontSize: "11px", color: "#166534", fontWeight: 700 }}>MÃO DE OBRA: </span>
                              <strong style={{ fontSize: "14px", color: "#15803d" }}>
                                +{reais(os.valorMaoDeObra)}
                              </strong>
                            </div>
                            <div>
                              <span style={{ fontSize: "11px", color: "#9a3412", fontWeight: 700 }}>
                                PEÇAS (CASA NOVA):{" "}
                              </span>
                              <strong style={{ fontSize: "14px", color: "#b91c1c" }}>-{reais(totalPecasOs)}</strong>
                            </div>
                            <div>
                              <span style={{ fontSize: "11px", color: "#0369a1", fontWeight: 700 }}>
                                SALDO LÍQUIDO OS:{" "}
                              </span>
                              <strong style={{ fontSize: "15px", color: "#0284c7" }}>={reais(saldoLiquidoOs)}</strong>
                            </div>
                          </div>

                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {/* Botão de Solicitar/Retirar Peças no Almoxarifado */}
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
                                gap: "6px",
                              }}
                            >
                              <PackagePlus size={14} /> + Retirar Peça Almoxarifado
                            </button>

                            {/* Botão de Concluir com Laudo se em andamento */}
                            {os.status !== "concluida" && (
                              <button
                                type="button"
                                onClick={() => setModalFinalizarOs(os)}
                                style={{
                                  background: "#16a34a",
                                  color: "#ffffff",
                                  border: "none",
                                  padding: "6px 14px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <CheckCircle2 size={14} /> Concluir OS com Laudo
                              </button>
                            )}

                            {/* Contatar cliente no WhatsApp */}
                            <a
                              href={`https://wa.me/55${os.clienteTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                                `Olá, ${os.clienteNome}! Sou o técnico credenciado ${parceiroAtivo?.nomeCompleto || "Parceiro"} da Casa Nova Resolve e estou cuidando da sua Ordem de Serviço ${os.numeroOs} no bairro ${os.bairro}.`,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                background: "#f0fdf4",
                                color: "#166534",
                                border: "1px solid #86efac",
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
                              <MessageCircle size={14} /> WhatsApp
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 2: PEÇAS RETIRADAS NO ALMOXARIFADO (FATURAMENTO A PAGAR) */}
          {/* ======================================================== */}
          {abaAtiva === "pecas_almoxarifado" && (
            <div>
              <div
                style={{
                  background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
                  border: "1px solid #fdba74",
                  padding: "16px 20px",
                  borderRadius: "12px",
                  marginBottom: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#9a3412", margin: "0 0 4px" }}>
                    Regra Exclusiva de Peças & Almoxarifado Casa Nova
                  </h3>
                  <p style={{ fontSize: "12px", color: "#7c2d12", margin: 0 }}>
                    Para manter o padrão de garantia de 90 dias com laudo em Tangará da Serra,{" "}
                    <strong>
                      todas as peças e materiais são retirados exclusivamente no almoxarifado central da nossa empresa
                    </strong>
                    . Os valores a preço de custo são debitados automaticamente do seu repasse semanal de mão de obra.
                  </p>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#9a3412" }}>Total a Pagar (Peças):</div>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: "#b91c1c" }}>
                    {reais(financeiro.totalPagarPecas)}
                  </div>
                </div>
              </div>

              {/* Tabela de Peças Retiradas */}
              {todasPecasRetiradas.length === 0 ? (
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "1px dashed #cbd5e1",
                    padding: "30px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  <Boxes size={36} color="#94a3b8" style={{ margin: "0 auto 10px" }} />
                  <div style={{ fontSize: "14px", fontWeight: 700 }}>Nenhuma peça retirada até o momento</div>
                </div>
              ) : (
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    overflow: "hidden",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                  }}
                >
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Código</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Material / Peça</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>OS Vinculada</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Retirada Em</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Qtd</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800 }}>Valor Unit.</th>
                        <th style={{ padding: "12px 16px", fontWeight: 800, textAlign: "right" }}>Total a Pagar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todasPecasRetiradas.map(({ peca, numeroOs, clienteNome, bairro }) => (
                        <tr key={peca.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "12px 16px", fontWeight: 800, color: "#091e3a" }}>{peca.codigo}</td>
                          <td style={{ padding: "12px 16px", color: "#1e293b" }}>
                            <div style={{ fontWeight: 700 }}>{peca.descricao}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {peca.almoxarifado} · {peca.notaFiscalOuRequisicao}
                            </div>
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{ fontWeight: 700, color: "#0284c7" }}>{numeroOs}</span>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {clienteNome} ({bairro})
                            </div>
                          </td>
                          <td style={{ padding: "12px 16px", color: "#475569" }}>{peca.retiradaEm}</td>
                          <td style={{ padding: "12px 16px", fontWeight: 700 }}>
                            {peca.quantidade} {peca.unidade}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#475569" }}>{reais(peca.valorUnitario)}</td>
                          <td style={{ padding: "12px 16px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}>
                            {reais(peca.valorTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 3: MURAL DE CHAMADOS DISPONÍVEIS (OPORTUNIDADES EM TGA) */}
          {/* ======================================================== */}
          {abaAtiva === "oportunidades" && (
            <div>
              <div
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
                  border: "1px solid #86efac",
                  padding: "14px 18px",
                  borderRadius: "12px",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#14532d", margin: "0 0 2px" }}>
                    Mural de Chamados Abertos em Tangará da Serra
                  </h3>
                  <p style={{ fontSize: "12px", color: "#166534", margin: 0 }}>
                    Selecione chamados abertos na sua região e especialidade. A mão de obra é garantida pela Casa Nova
                    Resolve.
                  </p>
                </div>
                <div
                  style={{
                    background: "#ffffff",
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "12px",
                    color: "#15803d",
                  }}
                >
                  {ordensDisponiveis.length} chamados disponíveis
                </div>
              </div>

              {ordensDisponiveis.length === 0 ? (
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "1px dashed #cbd5e1",
                    padding: "30px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  <Sparkles size={36} color="#94a3b8" style={{ margin: "0 auto 10px" }} />
                  <div style={{ fontSize: "14px", fontWeight: 700 }}>Nenhum chamado aberto no momento</div>
                  <div style={{ fontSize: "12px", marginTop: "4px" }}>
                    Novos chamados chegam diariamente pela central e loja online.
                  </div>
                </div>
              ) : (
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
                        boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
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

                        <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                          {os.clienteNome}
                        </h4>

                        <div
                          style={{
                            fontSize: "12px",
                            color: "#475569",
                            marginBottom: "8px",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <MapPin size={13} color="#0284c7" />
                          <span>
                            Bairro <strong>{os.bairro}</strong> · {os.endereco}
                          </span>
                        </div>

                        <p style={{ fontSize: "12px", color: "#334155", margin: "0 0 12px", lineHeight: "1.4" }}>
                          {os.descricaoServico}
                        </p>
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
                          <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700 }}>
                            VALOR DA MÃO DE OBRA
                          </div>
                          <div style={{ fontSize: "17px", fontWeight: 900, color: "#16a34a" }}>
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
                            padding: "8px 16px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <CheckCircle2 size={14} /> Aceitar Este Chamado
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* ABA 4: EXTRATO FINANCEIRO & REPASSES PIX */}
          {/* ======================================================== */}
          {abaAtiva === "extrato_pix" && (
            <div>
              <div
                style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  padding: "20px",
                  marginBottom: "16px",
                }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px" }}>
                  Demonstrativo de Fechamento & Conciliação Financeira
                </h3>
                <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 16px" }}>
                  O fechamento semanal calcula todas as ordens de serviço executadas e desconta automaticamente os
                  insumos e peças fornecidos pelo almoxarifado da Casa Nova.
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "12px",
                    background: "#f8fafc",
                    padding: "16px",
                    borderRadius: "10px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>MÃO DE OBRA BRUTA</div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#16a34a" }}>
                      +{reais(financeiro.totalReceberMaoDeObra)}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>DÉBITO PEÇAS ALMOXARIFADO</div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#dc2626" }}>
                      -{reais(financeiro.totalPagarPecas)}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>CHAVE PIX CADASTRADA</div>
                    <div style={{ fontSize: "14px", fontWeight: 800, color: "#091e3a" }}>{parceiroAtivo?.chavePix}</div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>Tipo: {parceiroAtivo?.tipoChavePix}</div>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", color: "#0369a1", fontWeight: 800 }}>VALOR LÍQUIDO DO REPASSE</div>
                    <div style={{ fontSize: "20px", fontWeight: 900, color: "#0284c7" }}>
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
                  <span
                    style={{ fontSize: "12px", color: "#166534", display: "flex", alignItems: "center", gap: "6px" }}
                  >
                    <ShieldCheck size={16} color="#16a34a" /> Próximo repasse programado para sexta-feira às 14:00
                    (Frequência Semanal)
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      exibirToast("Solicitação de adiantamento enviada ao setor financeiro da Casa Nova!");
                    }}
                    style={{
                      background: "#091e3a",
                      color: "#38bdf8",
                      border: "1px solid #38bdf8",
                      padding: "8px 16px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Send size={14} /> Solicitar Repasse Imediato no Pix
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* MODAL INTERNO: REQUISITAR PEÇAS NO ALMOXARIFADO CASA NOVA */}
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
                boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Retirar Peças no Almoxarifado Casa Nova
                </h3>
                <button
                  type="button"
                  onClick={() => setModalRequisitarPeca(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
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
                Vinculando retirada à OS <strong>{modalRequisitarPeca.numeroOs}</strong> (
                {modalRequisitarPeca.clienteNome}). O valor será debitado do faturamento do parceiro.
              </div>

              <form onSubmit={handleSalvarPecaNaOs} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Descrição da Peça / Insumo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Disjuntor 32A, Tubo Cobre 1/4, Válvula Retenção..."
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
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      Código Interno (Opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: ELET-32A"
                      value={pecaCodigo}
                      onChange={(e) => setPecaCodigo(e.target.value)}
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
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      Valor Unitário (Custo) *
                    </label>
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

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Total da Requisição</label>
                    <div
                      style={{
                        padding: "8px 10px",
                        background: "#f8fafc",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                        fontSize: "14px",
                        fontWeight: 800,
                        color: "#b91c1c",
                        marginTop: "4px",
                      }}
                    >
                      {reais(pecaQuantidade * pecaValorUnitario)}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalRequisitarPeca(null)}
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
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
        {/* MODAL INTERNO: CONCLUIR OS COM LAUDO TÉCNICO */}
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
                boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Concluir OS {modalFinalizarOs.numeroOs} com Laudo Técnico
                </h3>
                <button
                  type="button"
                  onClick={() => setModalFinalizarOs(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  background: "#f0fdf4",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#166534",
                  marginBottom: "14px",
                }}
              >
                Cliente: <strong>{modalFinalizarOs.clienteNome}</strong> · Mão de obra a faturar:{" "}
                <strong>{reais(modalFinalizarOs.valorMaoDeObra)}</strong>.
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
                    placeholder="Descreva o serviço realizado, testes efetuados, normas atendidas e garantia para o cliente..."
                    value={laudoInput}
                    onChange={(e) => setLaudoInput(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      marginTop: "4px",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalFinalizarOs(null)}
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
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
                    Concluir & Liberar Faturamento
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
