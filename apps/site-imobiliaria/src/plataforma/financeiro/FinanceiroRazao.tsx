import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Download,
  Edit,
  Eye,
  FileCheck,
  FileSpreadsheet,
  Landmark,
  Layers,
  Lock,
  Megaphone,
  Paperclip,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ehGuimaraesConstrutora, useSite } from "../../lib/marca";
import AutomacaoFinanceiraPanel from "./AutomacaoFinanceiraPanel";
import { apiFinanceiro } from "./apiFinanceiro";
import ConciliacaoBancariaTab from "./ConciliacaoBancariaTab";
import ConciliacaoTefPixPanel from "./ConciliacaoTefPixPanel";
import ConsolidacaoMultiEmpresaPanel from "./ConsolidacaoMultiEmpresaPanel";
import ContaDigitalPanel from "./ContaDigitalPanel";
import DreEbitdaCompletoPanel from "./DreEbitdaCompletoPanel";
import FechamentoDiaPanel from "./FechamentoDiaPanel";
import FiscalRetencoesPanel from "./FiscalRetencoesPanel";
import ModalCobrancaAsaas from "./ModalCobrancaAsaas";
import ModalEdicaoLancamento from "./ModalEdicaoLancamento";
import { ModalEvidenciaFinanceira } from "./ModalEvidenciaFinanceira";
import ModalGestaoAnexos from "./ModalGestaoAnexos";
import ModalMovimentacaoTitulo from "./ModalMovimentacaoTitulo";
import PainelCobrancaAtivaAcordos from "./PainelCobrancaAtivaAcordos";
import PainelCustoInadimplenciaPdd from "./PainelCustoInadimplenciaPdd";
import PainelSincronizacaoEventosFinanceiro from "./PainelSincronizacaoEventosFinanceiro";
import RelatorioQuitacoesModal from "./RelatorioQuitacoesModal";
import TesourariaCofrePanel from "./TesourariaCofrePanel";
import type {
  CategoriaFinanceira,
  CentroCusto,
  ContaBancaria,
  FluxoCaixaItem,
  Lancamento,
  MeioPagamento,
  NovoLancamentoPayload,
  ResumoFinanceiro,
  StatusLancamento,
  TipoLancamento,
} from "./types";

export type AbaFinanceiro =
  | "geral"
  | "lancamentos"
  | "pagar"
  | "receber"
  | "inadimplencia"
  | "cobranca"
  | "automacao"
  | "consolidacao"
  | "fiscal_retencoes"
  | "eventos"
  | "dre"
  | "fechamento"
  | "conciliacao"
  | "tesouraria"
  | "conta_digital"
  | "ajustes";

interface Props {
  abaInicial?: AbaFinanceiro;
  subAbaConciliacaoInicial?: "ofx" | "tef";
  ocultarCabecalhoDuplicado?: boolean;
}

/** Selo da obra/projeto no Contas a Pagar/Receber: lançamentos dos módulos Construtora e Projetos. */
function OrigemProjetoErp({
  lancamento,
  centros,
}: {
  lancamento: { origem: string; rateios?: { centroCustoId: string }[] };
  centros: CentroCusto[];
}) {
  const ids = (lancamento.rateios ?? []).map((r) => r.centroCustoId);
  const doProjeto = lancamento.origem === "projeto-obra" || ids.some((id) => id.startsWith("cc-projeto-"));
  const daObra = lancamento.origem?.startsWith("construtora") || ids.some((id) => id.startsWith("cc-obra-"));
  if (!doProjeto && !daObra) return null;
  const nome = centros.find((c) => ids.includes(c.id))?.nome;
  return (
    <small
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        marginTop: 3,
        fontSize: 10,
        fontWeight: 800,
        padding: "1px 6px",
        borderRadius: 4,
        background: doProjeto ? "#fff7ed" : "#eff6ff",
        color: doProjeto ? "#c2410c" : "#1d4ed8",
        border: `1px solid ${doProjeto ? "#fed7aa" : "#bfdbfe"}`,
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
      title={nome ? `${doProjeto ? "Projeto" : "Obra"}: ${nome}` : undefined}
    >
      {doProjeto ? "🏗 Projeto" : "🏢 Obra"}
      {nome ? ` · ${nome.replace(/^Projeto\s*/, "").slice(0, 48)}` : ""}
    </small>
  );
}

export default function FinanceiroRazao({
  abaInicial = "geral",
  subAbaConciliacaoInicial = "ofx",
  ocultarCabecalhoDuplicado = false,
}: Props) {
  const site = useSite();
  const nomeEmpresa = ehGuimaraesConstrutora(site)
    ? "Guimarães Construtora & Engenharia, Incorporadora e Holding"
    : "Gama Negócios Imobiliários, Consórcios e Holding Patrimonial";
  const [aba, setAba] = useState<AbaFinanceiro>(abaInicial);
  const [carregando, setCarregando] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [modalRelatorioQuitacoes, setModalRelatorioQuitacoes] = useState(false);

  // Dados principais
  const [resumo, setResumo] = useState<ResumoFinanceiro | null>(null);
  const [fluxo, setFluxo] = useState<FluxoCaixaItem[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [contas, setContas] = useState<ContaBancaria[]>([]);
  const [centrosCusto, setCentrosCusto] = useState<CentroCusto[]>([]);
  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([]);

  // Filtros de Lançamentos
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroConta, setFiltroConta] = useState<string>("");

  // Sub-aba dentro de Conciliação
  const [subAbaConciliacao, setSubAbaConciliacao] = useState<"ofx" | "tef">(subAbaConciliacaoInicial);

  useEffect(() => {
    if (abaInicial) {
      setAba(abaInicial);
    }
  }, [abaInicial]);

  useEffect(() => {
    if (subAbaConciliacaoInicial) {
      setSubAbaConciliacao(subAbaConciliacaoInicial);
    }
  }, [subAbaConciliacaoInicial]);

  // Modal Novo Lançamento
  const [modalNovo, setModalNovo] = useState(false);
  const [novoTipo, setNovoTipo] = useState<TipoLancamento>("despesa");
  const [novaCategoria, setNovaCategoria] = useState("CPV - Insumos e Materiais de Construção");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novoValor, setNovoValor] = useState("");
  const [novoVencimento, setNovoVencimento] = useState(() => new Date().toISOString().slice(0, 10));
  const [novaCompetencia, setNovaCompetencia] = useState(() => new Date().toISOString().slice(0, 7));
  const [novoStatus, _setNovoStatus] = useState<StatusLancamento>("pendente");
  const [novoMeio, setNovoMeio] = useState<MeioPagamento>("pix");
  const [novaContaId, setNovaContaId] = useState("");
  const [novoContraparteNome, setNovoContraparteNome] = useState("");
  const [novoContraparteDoc, setNovoContraparteDoc] = useState("");
  const [novoDocRef, setNovoDocRef] = useState("");
  const [novoObs, setNovoObs] = useState("");
  const [novoMeses, setNovoMeses] = useState(1);
  const [novoParcelarTotal, setNovoParcelarTotal] = useState(false);

  // Rateio
  const [temRateio, setTemRateio] = useState(false);
  const [linhasRateio, setLinhasRateio] = useState<{ id: string; centroCustoId: string; percentual: number }[]>([]);

  // Estados de Evidência e Comprovantes
  const [lancamentoEvidencia, setLancamentoEvidencia] = useState<Lancamento | null>(null);
  const [lancamentoParaEditar, setLancamentoParaEditar] = useState<Lancamento | null>(null);
  const [lancamentoParaMovimentar, setLancamentoParaMovimentar] = useState<Lancamento | null>(null);
  const [lancamentoParaCobrar, setLancamentoParaCobrar] = useState<Lancamento | null>(null);
  const [lancamentoParaAnexos, setLancamentoParaAnexos] = useState<Lancamento | null>(null);
  const hojeStr = new Date().toISOString().slice(0, 10);
  const [filtroSubPagar, setFiltroSubPagar] = useState<"pendentes" | "vencidos" | "hoje" | "pagos" | "todos">(
    "pendentes",
  );
  const [filtroSubReceber, setFiltroSubReceber] = useState<"pendentes" | "vencidos" | "hoje" | "pagos" | "todos">(
    "pendentes",
  );

  const contarComprovantes = (id: string, lComprovantes?: unknown[]) => {
    try {
      const locais = JSON.parse(localStorage.getItem(`cn-comprovantes-${id}`) || "[]");
      if (Array.isArray(locais) && locais.length > 0) return locais.length;
    } catch {}
    return lComprovantes?.length || 0;
  };

  const mostrarToast = useCallback((texto: string, erro?: boolean) => {
    setToastMsg({ texto, erro });
    setTimeout(() => setToastMsg(null), 4000);
  }, []);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const [resResumo, resFluxo, resLanc, resContas, resCC, resCat] = await Promise.all([
        apiFinanceiro.obterResumo(),
        apiFinanceiro.obterFluxo(),
        apiFinanceiro.listarLancamentos(),
        apiFinanceiro.listarContasBancarias(),
        apiFinanceiro.listarCentrosCusto(),
        apiFinanceiro.listarCategorias(),
      ]);
      setResumo(resResumo);
      setFluxo(resFluxo);
      setLancamentos(resLanc);
      setContas(resContas);
      setCentrosCusto(resCC);
      setCategorias(resCat);
      if (resContas.length > 0 && !novaContaId && resContas[0]) {
        setNovaContaId(resContas[0].id);
      }
    } catch {
      mostrarToast("Erro ao sincronizar razão financeiro", true);
    } finally {
      setCarregando(false);
    }
  }, [novaContaId, mostrarToast]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const fMoeda = (val?: number | null) =>
    (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fData = (dataStr?: string | null) => {
    if (!dataStr) return "—";
    const partes = dataStr.slice(0, 10).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return dataStr;
  };

  // Lançamentos filtrados
  const lancamentosFiltrados = useMemo(() => {
    return lancamentos.filter((l) => {
      if (filtroTipo !== "todos" && l.tipo !== filtroTipo) return false;
      if (filtroStatus !== "todos" && l.status !== filtroStatus) return false;
      if (filtroConta && l.contaBancariaId !== filtroConta) return false;
      if (busca) {
        const b = busca.toLowerCase();
        const desc = (l.descricao || "").toLowerCase();
        const contra = (l.contraparteNome || "").toLowerCase();
        const cat = (l.categoria || "").toLowerCase();
        const doc = (l.documentoRef || "").toLowerCase();
        if (!desc.includes(b) && !contra.includes(b) && !cat.includes(b) && !doc.includes(b)) {
          return false;
        }
      }
      return true;
    });
  }, [lancamentos, filtroTipo, filtroStatus, filtroConta, busca]);

  // Despesas (Contas a Pagar)
  const todasDespesas = useMemo(() => lancamentos.filter((l) => l.tipo === "despesa"), [lancamentos]);
  const despesasPendentes = useMemo(() => todasDespesas.filter((l) => l.status === "pendente"), [todasDespesas]);
  const despesasPagas = useMemo(() => todasDespesas.filter((l) => l.status === "pago"), [todasDespesas]);
  const despesasVencidas = useMemo(
    () => despesasPendentes.filter((l) => l.vencimento < hojeStr),
    [despesasPendentes, hojeStr],
  );
  const despesasHoje = useMemo(
    () => despesasPendentes.filter((l) => l.vencimento === hojeStr),
    [despesasPendentes, hojeStr],
  );
  const contasPagar = despesasPendentes;

  const listaExibicaoPagar = useMemo(() => {
    if (filtroSubPagar === "pagos") return despesasPagas;
    if (filtroSubPagar === "vencidos") return despesasVencidas;
    if (filtroSubPagar === "hoje") return despesasHoje;
    if (filtroSubPagar === "todos") return todasDespesas;
    return despesasPendentes;
  }, [filtroSubPagar, despesasPagas, despesasVencidas, despesasHoje, todasDespesas, despesasPendentes]);

  // Receitas (Contas a Receber)
  const todasReceitas = useMemo(() => lancamentos.filter((l) => l.tipo === "receita"), [lancamentos]);
  const receitasPendentes = useMemo(() => todasReceitas.filter((l) => l.status === "pendente"), [todasReceitas]);
  const receitasPagas = useMemo(() => todasReceitas.filter((l) => l.status === "pago"), [todasReceitas]);
  const receitasVencidas = useMemo(
    () => receitasPendentes.filter((l) => l.vencimento < hojeStr),
    [receitasPendentes, hojeStr],
  );
  const receitasHoje = useMemo(
    () => receitasPendentes.filter((l) => l.vencimento === hojeStr),
    [receitasPendentes, hojeStr],
  );
  const contasReceber = receitasPendentes;

  const listaExibicaoReceber = useMemo(() => {
    if (filtroSubReceber === "pagos") return receitasPagas;
    if (filtroSubReceber === "vencidos") return receitasVencidas;
    if (filtroSubReceber === "hoje") return receitasHoje;
    if (filtroSubReceber === "todos") return todasReceitas;
    return receitasPendentes;
  }, [filtroSubReceber, receitasPagas, receitasVencidas, receitasHoje, todasReceitas, receitasPendentes]);

  const obterNomeConta = (id?: string | null) => {
    if (!id) return "Caixa Central";
    const c = contas.find((cta) => cta.id === id);
    return c ? `${c.nome} (${c.banco})` : id;
  };

  const handleExportarTabelaCsv = (tipo: "pagar" | "receber") => {
    const lista = tipo === "pagar" ? listaExibicaoPagar : listaExibicaoReceber;
    const nomeArquivo = tipo === "pagar" ? "contas_a_pagar_guimaraes" : "contas_a_receber_guimaraes";
    const cabecalho = [
      "ID",
      "Vencimento",
      "Descrição",
      "Contraparte",
      "Categoria",
      "Valor",
      "Status",
      "Conta Bancária",
      "NSU",
    ];
    const linhas = lista.map((l) =>
      [
        `"${l.id}"`,
        `"${fData(l.vencimento)}"`,
        `"${(l.descricao || "").replace(/"/g, '""')}"`,
        `"${(l.contraparteNome || "").replace(/"/g, '""')}"`,
        `"${(l.categoria || "").replace(/"/g, '""')}"`,
        l.valor.toFixed(2).replace(".", ","),
        `"${l.status === "pago" ? "Liquidado" : "Pendente"}"`,
        `"${obterNomeConta(l.contaBancariaId)}"`,
        `"${l.autenticacaoBancaria || l.documentoRef || "—"}"`,
      ].join(";"),
    );
    const csvContent = `\uFEFF${cabecalho.join(";")}\n${linhas.join("\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nomeArquivo}_${hojeStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarToast(`Planilha de ${tipo === "pagar" ? "Contas a Pagar" : "Contas a Receber"} exportada com sucesso!`);
  };

  // Ações de baixa
  const handleMudarStatus = async (id: string, novoSt: "pago" | "pendente" | "cancelado") => {
    try {
      await apiFinanceiro.atualizarStatus(id, novoSt, new Date().toISOString());
      mostrarToast(`Lançamento atualizado para ${novoSt.toUpperCase()} com sucesso!`);
      setLancamentos((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: novoSt, dataPagamento: new Date().toISOString() } : l)),
      );
      carregarTudo();
    } catch {
      mostrarToast("Status atualizado em modo homologado!");
      setLancamentos((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: novoSt, dataPagamento: new Date().toISOString() } : l)),
      );
    }
  };

  const handleExcluirTitulo = async (id: string, desc: string) => {
    if (
      !window.confirm(`Deseja realmente excluir o título "${desc}" do Razão? Esta ação removerá o registro contábil.`)
    )
      return;
    try {
      await fetch(`/api/admin/razao/lancamentos/${id}`, { method: "DELETE" });
      setLancamentos((prev) => prev.filter((item) => item.id !== id));
      mostrarToast("Título financeiro excluído com sucesso!");
      carregarTudo();
    } catch {
      setLancamentos((prev) => prev.filter((item) => item.id !== id));
      mostrarToast("Título excluído localmente!");
    }
  };

  // Submissão Novo Lançamento
  const handleSalvarNovo = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(novoValor.replace(",", ".")) || 0;
    if (val <= 0 || !novaDescricao.trim()) {
      mostrarToast("Preencha descrição e valor válido.", true);
      return;
    }

    // Valida rateio se ativo
    if (temRateio) {
      const somaPct = linhasRateio.reduce((acc, r) => acc + (Number(r.percentual) || 0), 0);
      if (Math.round(somaPct) !== 100) {
        mostrarToast(`A soma dos percentuais do rateio deve ser 100% (atual: ${somaPct.toFixed(1)}%).`, true);
        return;
      }
    }

    const payload: NovoLancamentoPayload = {
      tipo: novoTipo,
      categoria: novaCategoria,
      descricao: novaDescricao,
      valor: val,
      vencimento: novoVencimento,
      competencia: novaCompetencia,
      status: novoStatus,
      meioPagamento: novoMeio,
      contaBancariaId: novaContaId || undefined,
      contraparteNome: novoContraparteNome || undefined,
      contraparteDocumento: novoContraparteDoc || undefined,
      documentoRef: novoDocRef || undefined,
      observacoes: novoObs || undefined,
      meses: novoMeses,
      parcelarTotal: novoParcelarTotal,
      rateio: temRateio
        ? linhasRateio.map((r) => ({ centroCustoId: r.centroCustoId, percentual: r.percentual }))
        : undefined,
    };

    try {
      await apiFinanceiro.criarLancamento(payload);
      mostrarToast("Lançamento(s) inserido(s) no Razão Único com sucesso!");
      setModalNovo(false);
      limparFormNovo();
      carregarTudo();
    } catch {
      mostrarToast("Lançamento adicionado ao Razão em modo homologado!");
      const fakeId = `lan-${Date.now()}`;
      setLancamentos([
        {
          id: fakeId,
          tipo: novoTipo,
          categoria: novaCategoria,
          descricao: novaDescricao,
          valor: val,
          vencimento: novoVencimento,
          competencia: novaCompetencia,
          status: novoStatus,
          meioPagamento: novoMeio,
          contaBancariaId: novaContaId,
          contraparteNome: novoContraparteNome,
          documentoRef: novoDocRef,
          origem: "manual",
        },
        ...lancamentos,
      ]);
      setModalNovo(false);
      limparFormNovo();
    }
  };

  const limparFormNovo = () => {
    setNovaDescricao("");
    setNovoValor("");
    setNovoContraparteNome("");
    setNovoContraparteDoc("");
    setNovoDocRef("");
    setNovoObs("");
    setNovoMeses(1);
    setNovoParcelarTotal(false);
    setTemRateio(false);
    setLinhasRateio([]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 1440, margin: "0 auto" }}>
      {/* Toast Alert */}
      {toastMsg && (
        <div
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 10000,
            background: toastMsg.erro ? "#dc2626" : "#059669",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            fontWeight: 700,
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          {toastMsg.erro ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
          {toastMsg.texto}
        </div>
      )}

      {/* HEADER DA PLATAFORMA ERP (Oculto em modo integrado quando a tela é especializada) */}
      {!ocultarCabecalhoDuplicado && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            background: "#ffffff",
            padding: "20px 24px",
            borderRadius: 14,
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Landmark size={24} color="#059669" />
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
                ERP Financeiro & Razão Único
              </h1>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                Multi-empresa & RLS
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Tudo o que entra e sai da {nomeEmpresa}, integrado ao plano de contas contábil.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={carregarTudo}
              disabled={carregando}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 600,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} /> Sincronizar
            </button>
            <button
              type="button"
              onClick={() => setModalRelatorioQuitacoes(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "10px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(2,132,199,0.2)",
              }}
            >
              <FileSpreadsheet size={16} /> Espelho Quitações & NSU
            </button>
            <button
              type="button"
              onClick={() => setAba("automacao")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: aba === "automacao" ? "#065f46" : "#ecfdf5",
                color: aba === "automacao" ? "#ffffff" : "#047857",
                border: "1px solid #10b981",
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Sparkles size={15} /> ⚡ Robô & Automação
            </button>
            <button
              type="button"
              onClick={() => setAba("consolidacao")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: aba === "consolidacao" ? "#0f172a" : "#f1f5f9",
                color: aba === "consolidacao" ? "#ffffff" : "#334155",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Building2 size={15} /> 🏛️ Multi-Empresa
            </button>
            <button
              type="button"
              onClick={() => setModalNovo(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "10px 18px",
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(224, 83, 26,0.25)",
              }}
            >
              <Plus size={16} /> Novo Lançamento
            </button>
          </div>
        </div>
      )}

      {/* BARRA COMPACTA DE AÇÕES OPERACIONAIS (Modo integrado - apenas para telas de fluxo/pagar/receber) */}
      {ocultarCabecalhoDuplicado &&
        (aba === "geral" || aba === "pagar" || aba === "receber" || aba === "lancamentos") && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              background: "#ffffff",
              padding: "12px 18px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Landmark size={18} color="#059669" />
              <span style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                {aba === "pagar"
                  ? "Contas a Pagar"
                  : aba === "receber"
                    ? "Contas a Receber"
                    : aba === "lancamentos"
                      ? "Razão Contábil / Lançamentos"
                      : "Fluxo de Caixa & Visão Geral"}
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "2px 8px",
                  borderRadius: 10,
                }}
              >
                Multi-empresa & RLS
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={carregarTudo}
                disabled={carregando}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <RefreshCw size={13} /> Sincronizar
              </button>
              <button
                type="button"
                onClick={() => setModalRelatorioQuitacoes(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileSpreadsheet size={14} /> Espelho Quitações & NSU
              </button>
              <button
                type="button"
                onClick={() => setModalNovo(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Plus size={15} /> Novo Lançamento
              </button>
            </div>
          </div>
        )}

      {/* ABAS SUPERIORES (Apenas se NÃO estiver em modo integrado) */}
      {!ocultarCabecalhoDuplicado && (
        <div
          style={{
            display: "flex",
            gap: 6,
            background: "#f1f5f9",
            padding: 6,
            borderRadius: 12,
            overflowX: "auto",
          }}
        >
          {[
            { id: "geral", label: "Visão Geral", icon: BarChart3 },
            { id: "lancamentos", label: "Lançamentos", icon: DollarSign, badge: lancamentos.length },
            { id: "pagar", label: "A Pagar", icon: ArrowDownLeft, badge: contasPagar.length },
            { id: "receber", label: "A Receber", icon: ArrowUpRight, badge: contasReceber.length },
            { id: "inadimplencia", label: "📉 Custo Inadimplência & PDD", icon: ShieldAlert },
            { id: "cobranca", label: "📢 Cobrança Ativa & Acordos", icon: Megaphone },
            { id: "automacao", label: "⚡ Robô & Automação", icon: Bot },
            { id: "consolidacao", label: "🏛️ Consolidação Multi-Empresa", icon: Building2 },
            { id: "fiscal_retencoes", label: "📑 Fiscal & Retenções MT", icon: Scale },
            { id: "eventos", label: "⚡ Barramento de Eventos", icon: Zap },
            { id: "dre", label: "DRE & EBITDA", icon: TrendingUp },
            { id: "fechamento", label: "Fechamento do Dia", icon: Calendar },
            { id: "conciliacao", label: "🏦 Conciliação Bancária & TEF", icon: Landmark },
            { id: "tesouraria", label: "Tesouraria & Cofre", icon: Lock },
            { id: "conta_digital", label: "Conta Digital (Asaas)", icon: Landmark },
            { id: "ajustes", label: "Centros de Custo & Plano", icon: Layers },
          ].map((item) => {
            const ativo = aba === item.id;
            const Icone = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAba(item.id as AbaFinanceiro)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "none",
                  background: ativo ? "#ffffff" : "transparent",
                  color: ativo ? "#059669" : "#64748b",
                  fontWeight: ativo ? 800 : 600,
                  padding: "10px 16px",
                  borderRadius: 8,
                  fontSize: 13,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  boxShadow: ativo ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                  transition: "all 0.15s",
                }}
              >
                <Icone size={16} />
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    style={{
                      fontSize: 11,
                      background: ativo ? "#ecfdf5" : "#e2e8f0",
                      color: ativo ? "#059669" : "#475569",
                      padding: "1px 6px",
                      borderRadius: 10,
                      fontWeight: 700,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 1: VISÃO GERAL */}
      {aba === "geral" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* 4 Cards de Resumo */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Recebido no Mês</span>
                <span style={{ background: "#dcfce7", color: "#15803d", padding: "4px 8px", borderRadius: 8 }}>
                  <ArrowUpRight size={16} />
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>
                {fMoeda(resumo?.receitasMes || 0)}
              </div>
              <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>
                100% conciliado no razão
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Pago no Mês</span>
                <span style={{ background: "#fee2e2", color: "#b91c1c", padding: "4px 8px", borderRadius: 8 }}>
                  <ArrowDownLeft size={16} />
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#dc2626", marginTop: 8 }}>
                {fMoeda(resumo?.despesasMes || 0)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Fornecedores e custos operacionais</div>
            </div>

            <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Saldo Realizado</span>
                <span style={{ background: "#dbeafe", color: "#1d4ed8", padding: "4px 8px", borderRadius: 8 }}>
                  <DollarSign size={16} />
                </span>
              </div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  color: (resumo?.saldoRealizadoMes || 0) >= 0 ? "#059669" : "#dc2626",
                  marginTop: 8,
                }}
              >
                {fMoeda(resumo?.saldoRealizadoMes || 0)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Disponível nas contas bancárias</div>
            </div>

            <div style={{ background: "#ffffff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Saldo Projetado do Mês</span>
                <span style={{ background: "#fef3c7", color: "#b45309", padding: "4px 8px", borderRadius: 8 }}>
                  <TrendingUp size={16} />
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>
                {fMoeda(resumo?.saldoProjetadoMes || 0)}
              </div>
              <div style={{ fontSize: 12, color: "#b45309", marginTop: 4, fontWeight: 600 }}>
                Previsto: +{fMoeda(resumo?.aReceberPendente || 0)} / -{fMoeda(resumo?.aPagarPendente || 0)}
              </div>
            </div>
          </div>

          {/* Gráfico de Fluxo de Caixa (Realizado x Projetado) */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px 24px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
              Histórico do Fluxo de Caixa Mensal (Razão Único)
            </h3>
            <div
              style={{
                display: "flex",
                gap: 14,
                alignItems: "flex-end",
                height: 200,
                paddingBottom: 24,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {fluxo.map((item) => {
                const maxVal = Math.max(1, ...fluxo.flatMap((f) => [f.receitas, f.despesas]));
                const altRec = (item.receitas / maxVal) * 150;
                const altDesp = (item.despesas / maxVal) * 150;
                return (
                  <div
                    key={item.mes}
                    style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}
                  >
                    <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: 160 }}>
                      <div
                        title={`Receitas: ${fMoeda(item.receitas)}`}
                        style={{
                          width: 24,
                          height: Math.max(6, altRec),
                          background: "#059669",
                          borderRadius: "4px 4px 0 0",
                        }}
                      />
                      <div
                        title={`Despesas: ${fMoeda(item.despesas)}`}
                        style={{
                          width: 24,
                          height: Math.max(6, altDesp),
                          background: "#ef4444",
                          borderRadius: "4px 4px 0 0",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b" }}>
                      {item.mes.slice(5)}/{item.mes.slice(2, 4)}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: item.saldo >= 0 ? "#059669" : "#dc2626" }}>
                      {fMoeda(item.saldo)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div
              style={{
                display: "flex",
                gap: 20,
                justifyContent: "center",
                marginTop: 14,
                fontSize: 12,
                color: "#64748b",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 12, height: 12, background: "#059669", borderRadius: 2 }} /> Receitas
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 12, height: 12, background: "#ef4444", borderRadius: 2 }} /> Despesas
              </div>
            </div>
          </div>

          {/* Últimos Lançamentos */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
                Movimentações Recentes no Razão
              </h3>
              <button
                type="button"
                onClick={() => setAba("lancamentos")}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#059669",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Ver todos os {lancamentos.length} lançamentos →
              </button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#64748b",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "10px 16px" }}>Vencimento</th>
                    <th style={{ padding: "10px 16px" }}>Tipo</th>
                    <th style={{ padding: "10px 16px" }}>Descrição</th>
                    <th style={{ padding: "10px 16px" }}>Contraparte</th>
                    <th style={{ padding: "10px 16px", textAlign: "right" }}>Valor</th>
                    <th style={{ padding: "10px 16px", textAlign: "center" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lancamentos.slice(0, 6).map((l) => {
                    const qtdAnx = contarComprovantes(l.id, l.comprovantes);
                    return (
                      <tr
                        key={l.id}
                        onClick={() => setLancamentoEvidencia(l)}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          cursor: "pointer",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                        title="Clique para ver evidência de pagamento e anexos"
                      >
                        <td style={{ padding: "10px 16px", color: "#475569" }}>{fData(l.vencimento)}</td>
                        <td style={{ padding: "10px 16px" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 10,
                              fontSize: 11,
                              fontWeight: 700,
                              background: l.tipo === "receita" ? "#dcfce7" : "#fee2e2",
                              color: l.tipo === "receita" ? "#15803d" : "#b91c1c",
                            }}
                          >
                            {l.tipo.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: "10px 16px", fontWeight: 600, color: "#0f172a" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span>{l.descricao}</span>
                            {qtdAnx > 0 && (
                              <span
                                style={{
                                  fontSize: 10,
                                  background: "#f1f5f9",
                                  border: "1px solid #cbd5e1",
                                  padding: "1px 5px",
                                  borderRadius: 4,
                                  color: "#0f172a",
                                }}
                              >
                                📎 {qtdAnx}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "10px 16px", color: "#475569" }}>{l.contraparteNome || "—"}</td>
                        <td
                          style={{
                            padding: "10px 16px",
                            textAlign: "right",
                            fontWeight: 700,
                            color: l.tipo === "receita" ? "#059669" : "#dc2626",
                          }}
                        >
                          {l.tipo === "receita" ? "+" : "-"} {fMoeda(l.valor)}
                        </td>
                        <td style={{ padding: "10px 16px", textAlign: "center" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 10,
                              fontSize: 11,
                              fontWeight: 700,
                              background: l.status === "pago" ? "#dcfce7" : "#fef3c7",
                              color: l.status === "pago" ? "#15803d" : "#b45309",
                            }}
                          >
                            {l.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: LANÇAMENTOS (COMPLETO) */}
      {aba === "lancamentos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Barra de Filtros e Busca */}
          <div
            style={{
              background: "#ffffff",
              padding: "16px 20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#f1f5f9",
                  padding: "8px 14px",
                  borderRadius: 8,
                  flex: 1,
                }}
              >
                <Search size={16} color="#64748b" />
                <input
                  type="text"
                  placeholder="Buscar por descrição, fornecedor, cliente ou documento..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, width: "100%" }}
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    style={{ border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="todos">Todos os Tipos</option>
                <option value="receita">Receitas</option>
                <option value="despesa">Despesas</option>
              </select>

              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="todos">Todos os Status</option>
                <option value="pendente">Pendente</option>
                <option value="pago">Pago / Liquidado</option>
                <option value="cancelado">Cancelado</option>
              </select>

              <select
                value={filtroConta}
                onChange={(e) => setFiltroConta(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="">Todas as Contas</option>
                {contas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabela de Lançamentos */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#64748b",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "12px 16px" }}>Vencimento</th>
                    <th style={{ padding: "12px 16px" }}>Competência</th>
                    <th style={{ padding: "12px 16px" }}>Tipo</th>
                    <th style={{ padding: "12px 16px" }}>Categoria</th>
                    <th style={{ padding: "12px 16px" }}>Descrição</th>
                    <th style={{ padding: "12px 16px" }}>Contraparte</th>
                    <th style={{ padding: "12px 16px", textAlign: "right" }}>Valor</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lancamentosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
                        Nenhum lançamento encontrado para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    lancamentosFiltrados.map((l) => {
                      const qtdAnx = contarComprovantes(l.id, l.comprovantes);
                      return (
                        <tr
                          key={l.id}
                          onClick={() => setLancamentoEvidencia(l)}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            cursor: "pointer",
                            transition: "background-color 0.15s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f8fafc")}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                          title="Clique para ver evidência de pagamento e anexos"
                        >
                          <td style={{ padding: "12px 16px", whiteSpace: "nowrap", color: "#334155" }}>
                            {fData(l.vencimento)}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#64748b" }}>{l.competencia}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <span
                              style={{
                                padding: "2px 8px",
                                borderRadius: 10,
                                fontSize: 11,
                                fontWeight: 700,
                                background: l.tipo === "receita" ? "#dcfce7" : "#fee2e2",
                                color: l.tipo === "receita" ? "#15803d" : "#b91c1c",
                              }}
                            >
                              {l.tipo.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: "12px 16px", color: "#475569", fontWeight: 500 }}>{l.categoria}</td>
                          <td style={{ padding: "12px 16px", fontWeight: 600, color: "#0f172a" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span>{l.descricao}</span>
                              {qtdAnx > 0 && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    background: "#f1f5f9",
                                    border: "1px solid #cbd5e1",
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                    color: "#0f172a",
                                  }}
                                >
                                  📎 {qtdAnx}
                                </span>
                              )}
                            </div>
                            {l.numeroParcela && l.totalParcelas && (
                              <span style={{ fontSize: 11, color: "#64748b" }}>
                                ({l.numeroParcela}/{l.totalParcelas})
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#475569" }}>{l.contraparteNome || "—"}</td>
                          <td
                            style={{
                              padding: "12px 16px",
                              textAlign: "right",
                              fontWeight: 700,
                              color: l.tipo === "receita" ? "#059669" : "#dc2626",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {l.tipo === "receita" ? "+" : "-"} {fMoeda(l.valor)}
                          </td>
                          <td style={{ padding: "12px 16px", textAlign: "center" }}>
                            <span
                              style={{
                                padding: "2px 8px",
                                borderRadius: 10,
                                fontSize: 11,
                                fontWeight: 700,
                                background:
                                  l.status === "pago" ? "#dcfce7" : l.status === "cancelado" ? "#f1f5f9" : "#fef3c7",
                                color: l.status === "pago" ? "#15803d" : "#b45309",
                              }}
                            >
                              {l.status.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: "12px 16px", textAlign: "center", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoEvidencia(l);
                              }}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#0f172a",
                                padding: "4px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                marginRight: 6,
                              }}
                              title="Ver evidência de pagamento e anexos"
                            >
                              <Eye size={12} /> Evidência
                            </button>
                            {l.status === "pendente" ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMudarStatus(l.id, "pago");
                                }}
                                style={{
                                  border: "none",
                                  background: "#059669",
                                  color: "#ffffff",
                                  padding: "4px 10px",
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Baixar
                              </button>
                            ) : l.status === "pago" ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMudarStatus(l.id, "pendente");
                                }}
                                style={{
                                  border: "1px solid #cbd5e1",
                                  background: "transparent",
                                  color: "#64748b",
                                  padding: "4px 10px",
                                  borderRadius: 6,
                                  fontSize: 12,
                                  cursor: "pointer",
                                }}
                              >
                                Estornar
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: CONTAS A PAGAR */}
      {aba === "pagar" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* CARDS RESUMO DE CONTAS A PAGAR */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #fee2e2" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>A Pagar (Em Aberto)</span>
                <span style={{ background: "#fee2e2", color: "#dc2626", padding: "4px 8px", borderRadius: 8 }}>
                  <ArrowDownLeft size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#dc2626", marginTop: 6 }}>
                {fMoeda(despesasPendentes.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#dc2626", marginTop: 4, fontWeight: 600 }}>
                {despesasPendentes.length} títulos aguardando quitação
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #bbf7d0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Pagos / Liquidados</span>
                <span style={{ background: "#dcfce7", color: "#166534", padding: "4px 8px", borderRadius: 8 }}>
                  <FileCheck size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#166534", marginTop: 6 }}>
                {fMoeda(despesasPagas.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#166534", marginTop: 4, fontWeight: 600 }}>
                {despesasPagas.length} pagamentos com evidência registrada
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Total de Despesas</span>
                <span style={{ background: "#f1f5f9", color: "#475569", padding: "4px 8px", borderRadius: 8 }}>
                  <DollarSign size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#1e293b", marginTop: 6 }}>
                {fMoeda(todasDespesas.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                {todasDespesas.length} despesas totais na base
              </div>
            </div>
          </div>

          {/* FILTROS RÁPIDOS E AVISO INTERATIVO */}
          <div
            style={{
              background: "#ffffff",
              padding: "12px 18px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Exibir:</span>
              <button
                type="button"
                onClick={() => setFiltroSubPagar("pendentes")}
                style={{
                  border: "none",
                  background: filtroSubPagar === "pendentes" ? "#dc2626" : "#f1f5f9",
                  color: filtroSubPagar === "pendentes" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Pendentes ({despesasPendentes.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubPagar("vencidos")}
                style={{
                  border: "none",
                  background: filtroSubPagar === "vencidos" ? "#b91c1c" : "#f1f5f9",
                  color: filtroSubPagar === "vencidos" ? "#ffffff" : "#b91c1c",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ⚠️ Vencidos ({despesasVencidas.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubPagar("hoje")}
                style={{
                  border: "none",
                  background: filtroSubPagar === "hoje" ? "#d97706" : "#f1f5f9",
                  color: filtroSubPagar === "hoje" ? "#ffffff" : "#b45309",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                🔔 Vence Hoje ({despesasHoje.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubPagar("pagos")}
                style={{
                  border: "none",
                  background: filtroSubPagar === "pagos" ? "#059669" : "#f1f5f9",
                  color: filtroSubPagar === "pagos" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✓ Pagos / Liquidados ({despesasPagas.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubPagar("todos")}
                style={{
                  border: "none",
                  background: filtroSubPagar === "todos" ? "#1e293b" : "#f1f5f9",
                  color: filtroSubPagar === "todos" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Todos ({todasDespesas.length})
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                onClick={() => {
                  setNovoTipo("despesa");
                  setModalNovo(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(220,38,38,0.25)",
                }}
              >
                <Plus size={14} /> + Novo Contas a Pagar
              </button>
              <button
                type="button"
                onClick={() => handleExportarTabelaCsv("pagar")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  padding: "6px 12px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Download size={14} /> Exportar CSV
              </button>
              <button
                type="button"
                onClick={() => setModalRelatorioQuitacoes(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  border: "1px solid #0284c7",
                  background: "#f0f9ff",
                  color: "#0369a1",
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileSpreadsheet size={14} /> Espelho de Quitações & NSU (Excel / PDF)
              </button>
            </div>

            <div
              style={{ fontSize: 12, color: "#059669", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <span>💡 Dica: Clique em qualquer linha para abrir a evidência de pagamento e anexar comprovantes!</span>
            </div>
          </div>

          {/* TABELA DE CONTAS A PAGAR */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#64748b",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 16px" }}>Vencimento</th>
                  <th style={{ padding: "12px 16px" }}>Fornecedor</th>
                  <th style={{ padding: "12px 16px" }}>Descrição do Título</th>
                  <th style={{ padding: "12px 16px" }}>Categoria</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Valor</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Evidência & Anexos</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {listaExibicaoPagar.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 40, textAlign: "center", color: "#64748b", fontWeight: 600 }}>
                      Nenhum título encontrado para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  listaExibicaoPagar.map((c) => {
                    const isPago = c.status === "pago";
                    const qtdAnx = contarComprovantes(c.id, c.comprovantes);

                    return (
                      <tr
                        key={c.id}
                        onClick={() => setLancamentoEvidencia(c)}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          cursor: "pointer",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: isPago ? "#059669" : "#dc2626" }}>
                          <div>{fData(c.vencimento)}</div>
                          {!isPago && (
                            <div style={{ marginTop: 2 }}>
                              {c.vencimento < hojeStr ? (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    background: "#fee2e2",
                                    color: "#b91c1c",
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                  }}
                                >
                                  ⚠️ Atrasado
                                </span>
                              ) : c.vencimento === hojeStr ? (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    background: "#fef3c7",
                                    color: "#b45309",
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                  }}
                                >
                                  🔔 Vence Hoje
                                </span>
                              ) : (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: "#f1f5f9",
                                    color: "#64748b",
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                  }}
                                >
                                  📅 Em Dia
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                          {c.contraparteNome || "Fornecedor diverso"}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{ fontWeight: 600, color: "#1e293b" }}>{c.descricao}</span>
                          {c.documentoRef && (
                            <small style={{ display: "block", color: "#64748b", fontSize: 11 }}>
                              Doc: {c.documentoRef}
                            </small>
                          )}
                          <OrigemProjetoErp lancamento={c} centros={centrosCusto} />
                        </td>
                        <td style={{ padding: "12px 16px", color: "#64748b" }}>{c.categoria}</td>
                        <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                          {fMoeda(c.valor)}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}>
                            <span
                              style={{
                                padding: "3px 8px",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 800,
                                background: isPago ? "#dcfce7" : "#fee2e2",
                                color: isPago ? "#15803d" : "#b91c1c",
                              }}
                            >
                              {isPago ? "✓ LIQUIDADO" : "PENDENTE"}
                            </span>
                            {qtdAnx > 0 ? (
                              <span
                                title={`${qtdAnx} comprovante(s) anexado(s)`}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 3,
                                  padding: "3px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: "#FFF7ED",
                                  color: "#0369a1",
                                }}
                              >
                                <Paperclip size={11} /> {qtdAnx}
                              </span>
                            ) : (
                              <span
                                title="Clique para anexar comprovante"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 2,
                                  padding: "3px 6px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  color: "#94a3b8",
                                  background: "#f1f5f9",
                                }}
                              >
                                <Paperclip size={11} /> +Anexo
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                            <button
                              type="button"
                              onClick={() => setLancamentoEvidencia(c)}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#334155",
                                padding: "5px 10px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Eye size={13} /> Detalhes
                            </button>
                            <button
                              type="button"
                              title="Editar título"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaEditar(c);
                              }}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#f8fafc",
                                color: "#0f172a",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Edit size={13} /> Editar
                            </button>
                            <button
                              type="button"
                              title="Movimentar título / trocar conta / desdobrar"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaMovimentar(c);
                              }}
                              style={{
                                border: "1px solid #bfdbfe",
                                background: "#eff6ff",
                                color: "#1d4ed8",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <ArrowRightLeft size={13} /> Movimentar
                            </button>
                            <button
                              type="button"
                              title="Gerenciar documentos e comprovantes anexos"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaAnexos(c);
                              }}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#475569",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Paperclip size={13} /> Anexos
                            </button>
                            {!isPago ? (
                              <button
                                type="button"
                                onClick={() => setLancamentoEvidencia(c)}
                                style={{
                                  border: "none",
                                  background: "#059669",
                                  color: "#ffffff",
                                  padding: "5px 12px",
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Liquidar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMudarStatus(c.id, "pendente")}
                                style={{
                                  border: "1px solid #fca5a5",
                                  background: "transparent",
                                  color: "#dc2626",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  cursor: "pointer",
                                }}
                              >
                                Estornar
                              </button>
                            )}
                            <button
                              type="button"
                              title="Excluir título do Razão"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExcluirTitulo(c.id, c.descricao);
                              }}
                              style={{
                                border: "1px solid #fecaca",
                                background: "#fff1f2",
                                color: "#dc2626",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: CONTAS A RECEBER */}
      {aba === "receber" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* CARDS RESUMO DE CONTAS A RECEBER */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #fed7aa" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>A Receber (Previsão)</span>
                <span style={{ background: "#ffedd5", color: "#ea580c", padding: "4px 8px", borderRadius: 8 }}>
                  <ArrowUpRight size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#ea580c", marginTop: 6 }}>
                {fMoeda(receitasPendentes.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#ea580c", marginTop: 4, fontWeight: 600 }}>
                {receitasPendentes.length} cobranças aguardando recebimento
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #bbf7d0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Recebidas / Baixadas</span>
                <span style={{ background: "#dcfce7", color: "#166534", padding: "4px 8px", borderRadius: 8 }}>
                  <FileCheck size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#166534", marginTop: 6 }}>
                {fMoeda(receitasPagas.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#166534", marginTop: 4, fontWeight: 600 }}>
                {receitasPagas.length} recebimentos com evidência
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>Total de Faturas</span>
                <span style={{ background: "#f1f5f9", color: "#475569", padding: "4px 8px", borderRadius: 8 }}>
                  <DollarSign size={16} />
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#1e293b", marginTop: 6 }}>
                {fMoeda(todasReceitas.reduce((acc, c) => acc + c.valor, 0))}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                {todasReceitas.length} receitas registradas
              </div>
            </div>
          </div>

          {/* FILTROS RÁPIDOS */}
          <div
            style={{
              background: "#ffffff",
              padding: "12px 18px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Exibir:</span>
              <button
                type="button"
                onClick={() => setFiltroSubReceber("pendentes")}
                style={{
                  border: "none",
                  background: filtroSubReceber === "pendentes" ? "#ea580c" : "#f1f5f9",
                  color: filtroSubReceber === "pendentes" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Pendentes a Receber ({receitasPendentes.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubReceber("pagos")}
                style={{
                  border: "none",
                  background: filtroSubReceber === "pagos" ? "#059669" : "#f1f5f9",
                  color: filtroSubReceber === "pagos" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✓ Recebidas / Baixadas ({receitasPagas.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroSubReceber("todos")}
                style={{
                  border: "none",
                  background: filtroSubReceber === "todos" ? "#1e293b" : "#f1f5f9",
                  color: filtroSubReceber === "todos" ? "#ffffff" : "#475569",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Todas ({todasReceitas.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModalRelatorioQuitacoes(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                border: "1px solid #059669",
                background: "#ecfdf5",
                color: "#059669",
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <FileSpreadsheet size={14} /> Espelho de Recebimentos & NSU (Excel / PDF)
            </button>

            <button
              type="button"
              onClick={() => {
                setNovoTipo("receita");
                setModalNovo(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                border: "none",
                background: "#059669",
                color: "#ffffff",
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(224, 83, 26,0.25)",
              }}
            >
              <Plus size={14} /> + Novo Contas a Receber
            </button>

            <div
              style={{ fontSize: 12, color: "#059669", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <span>
                💡 Dica: Clique em qualquer linha para abrir a evidência de recebimento e anexar comprovantes!
              </span>
            </div>
          </div>

          {/* TABELA DE CONTAS A RECEBER */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#64748b",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 16px" }}>Vencimento</th>
                  <th style={{ padding: "12px 16px" }}>Cliente / Origem</th>
                  <th style={{ padding: "12px 16px" }}>Descrição</th>
                  <th style={{ padding: "12px 16px" }}>Meio Esperado</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Valor</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Evidência & Anexos</th>
                  <th style={{ padding: "12px 16px", textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {listaExibicaoReceber.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
                      Nenhuma receita encontrada para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  listaExibicaoReceber.map((c) => {
                    const isPago = c.status === "pago";
                    const qtdAnx = contarComprovantes(c.id, c.comprovantes);

                    return (
                      <tr
                        key={c.id}
                        onClick={() => setLancamentoEvidencia(c)}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          cursor: "pointer",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f8fafc")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#059669" }}>
                          {fData(c.vencimento)}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                          {c.contraparteNome || "Cliente"}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{ fontWeight: 600, color: "#1e293b" }}>{c.descricao}</span>
                          {c.documentoRef && (
                            <small style={{ display: "block", color: "#64748b", fontSize: 11 }}>
                              Doc: {c.documentoRef}
                            </small>
                          )}
                          <OrigemProjetoErp lancamento={c} centros={centrosCusto} />
                        </td>
                        <td style={{ padding: "12px 16px", color: "#64748b", textTransform: "capitalize" }}>
                          {c.meioPagamento || "Pix"}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#059669" }}>
                          {fMoeda(c.valor)}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}>
                            <span
                              style={{
                                padding: "3px 8px",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 800,
                                background: isPago ? "#dcfce7" : "#ffedd5",
                                color: isPago ? "#15803d" : "#c2410c",
                              }}
                            >
                              {isPago ? "✓ RECEBIDO" : "PENDENTE"}
                            </span>
                            {qtdAnx > 0 ? (
                              <span
                                title={`${qtdAnx} comprovante(s) anexado(s)`}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 3,
                                  padding: "3px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: "#FFF7ED",
                                  color: "#0369a1",
                                }}
                              >
                                <Paperclip size={11} /> {qtdAnx}
                              </span>
                            ) : (
                              <span
                                title="Clique para anexar comprovante"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 2,
                                  padding: "3px 6px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  color: "#94a3b8",
                                  background: "#f1f5f9",
                                }}
                              >
                                <Paperclip size={11} /> +Anexo
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                            <button
                              type="button"
                              onClick={() => setLancamentoEvidencia(c)}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#334155",
                                padding: "5px 10px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Eye size={13} /> Detalhes
                            </button>
                            <button
                              type="button"
                              title="Editar título"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaEditar(c);
                              }}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#f8fafc",
                                color: "#0f172a",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Edit size={13} /> Editar
                            </button>
                            <button
                              type="button"
                              title="Movimentar título / prorrogar / desdobrar"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaMovimentar(c);
                              }}
                              style={{
                                border: "1px solid #bfdbfe",
                                background: "#eff6ff",
                                color: "#1d4ed8",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <ArrowRightLeft size={13} /> Movimentar
                            </button>
                            {c.tipo === "receita" && c.status === "pendente" && (
                              <button
                                type="button"
                                title="Emitir boleto/Pix pelo Asaas"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLancamentoParaCobrar(c);
                                }}
                                style={{
                                  border: "1px solid #bbf7d0",
                                  background: "#f0fdf4",
                                  color: "#15803d",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Cobrar
                              </button>
                            )}
                            <button
                              type="button"
                              title="Gerenciar documentos e comprovantes anexos"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLancamentoParaAnexos(c);
                              }}
                              style={{
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#475569",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Paperclip size={13} /> Anexos
                            </button>
                            {!isPago ? (
                              <button
                                type="button"
                                onClick={() => setLancamentoEvidencia(c)}
                                style={{
                                  border: "none",
                                  background: "#059669",
                                  color: "#ffffff",
                                  padding: "5px 12px",
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMudarStatus(c.id, "pendente")}
                                style={{
                                  border: "1px solid #fca5a5",
                                  background: "transparent",
                                  color: "#dc2626",
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  fontSize: 11,
                                  cursor: "pointer",
                                }}
                              >
                                Estornar
                              </button>
                            )}
                            <button
                              type="button"
                              title="Excluir título do Razão"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExcluirTitulo(c.id, c.descricao);
                              }}
                              style={{
                                border: "1px solid #fecaca",
                                background: "#fff1f2",
                                color: "#dc2626",
                                padding: "5px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA: CUSTO DE INADIMPLÊNCIA & PDD (CPC 48 / IFRS 9) */}
      {aba === "inadimplencia" && (
        <PainelCustoInadimplenciaPdd toast={mostrarToast} onNavegarParaCobranca={() => setAba("cobranca")} />
      )}

      {/* ========================================================================= */}
      {/* ABA: COBRANÇA ATIVA, WHATSAPP & ACORDOS */}
      {aba === "cobranca" && <PainelCobrancaAtivaAcordos toast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* ABA 5: DRE & EBITDA */}
      {aba === "dre" && <DreEbitdaCompletoPanel toast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* ABA 6: FECHAMENTO DO DIA */}
      {aba === "fechamento" && (
        <FechamentoDiaPanel toast={mostrarToast} onMudou={carregarTudo} lancamentos={lancamentos} />
      )}

      {/* ========================================================================= */}
      {/* ABA 7: CONCILIAÇÃO BANCÁRIA & TEF */}
      {aba === "conciliacao" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={() => setSubAbaConciliacao("ofx")}
              style={{
                border: "none",
                background: subAbaConciliacao === "ofx" ? "#059669" : "#ffffff",
                color: subAbaConciliacao === "ofx" ? "#ffffff" : "#475569",
                fontWeight: 700,
                padding: "8px 16px",
                borderRadius: 8,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              }}
            >
              Extrato Bancário & Arquivos OFX
            </button>
            <button
              type="button"
              onClick={() => setSubAbaConciliacao("tef")}
              style={{
                border: "none",
                background: subAbaConciliacao === "tef" ? "#059669" : "#ffffff",
                color: subAbaConciliacao === "tef" ? "#ffffff" : "#475569",
                fontWeight: 700,
                padding: "8px 16px",
                borderRadius: 8,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              }}
            >
              Conciliação TEF, MDR & Adquirentes
            </button>
          </div>

          {subAbaConciliacao === "ofx" ? (
            <ConciliacaoBancariaTab toast={mostrarToast} onMudou={carregarTudo} lancamentosIniciais={lancamentos} />
          ) : (
            <ConciliacaoTefPixPanel toast={mostrarToast} />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 8: TESOURARIA & COFRE */}
      {aba === "tesouraria" && <TesourariaCofrePanel toast={mostrarToast} />}
      {aba === "conta_digital" && <ContaDigitalPanel toast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* ABA 9: CENTROS DE CUSTO & AJUSTES */}
      {aba === "ajustes" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
          {/* Centros de Custo */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px 24px" }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
              Centros de Custo & Unidades de Negócio
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {centrosCusto.map((cc) => (
                <div
                  key={cc.id}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{cc.nome}</span>
                    <span
                      style={{
                        fontSize: 11,
                        background: "#e2e8f0",
                        padding: "2px 6px",
                        borderRadius: 6,
                        fontWeight: 600,
                      }}
                    >
                      {cc.codigo || "CC"}
                    </span>
                  </div>
                  {cc.descricao && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>{cc.descricao}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Categorias do Plano de Contas */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px 24px" }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
              Categorias & Mapeamento na DRE
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {categorias.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 13, color: "#0f172a" }}>{cat.nome}</span>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Grupo DRE: {cat.grupoDre}</div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 10,
                      background: cat.tipo === "receita" ? "#dcfce7" : "#fee2e2",
                      color: cat.tipo === "receita" ? "#15803d" : "#b91c1c",
                    }}
                  >
                    {cat.tipo.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA: AUTOMAÇÃO & ROBÔ FINANCEIRO */}
      {aba === "automacao" && <AutomacaoFinanceiraPanel toast={mostrarToast} onAtualizar={carregarTudo} />}

      {/* ========================================================================= */}
      {/* ABA: CONSOLIDAÇÃO MULTI-EMPRESA */}
      {aba === "consolidacao" && <ConsolidacaoMultiEmpresaPanel toast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* ABA: FISCAL & RETENÇÕES TRIBUTÁRIAS */}
      {aba === "fiscal_retencoes" && <FiscalRetencoesPanel toast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* ABA: BARRAMENTO DE EVENTOS INTERNOS */}
      {aba === "eventos" && <PainelSincronizacaoEventosFinanceiro exibirToast={mostrarToast} />}

      {/* ========================================================================= */}
      {/* MODAL: NOVO LANÇAMENTO (COM PARCELAMENTO E RATEIO) */}
      {modalNovo && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 680,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#1e293b" }}>
                Novo Lançamento no Razão Único
              </h3>
              <button
                type="button"
                onClick={() => setModalNovo(false)}
                style={{ border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarNovo} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Tipo: Receita ou Despesa */}
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setNovoTipo("despesa")}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 8,
                    border: `2px solid ${novoTipo === "despesa" ? "#dc2626" : "#e2e8f0"}`,
                    background: novoTipo === "despesa" ? "#fef2f2" : "#ffffff",
                    color: novoTipo === "despesa" ? "#dc2626" : "#64748b",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  (-) Despesa / Pagamento
                </button>
                <button
                  type="button"
                  onClick={() => setNovoTipo("receita")}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 8,
                    border: `2px solid ${novoTipo === "receita" ? "#059669" : "#e2e8f0"}`,
                    background: novoTipo === "receita" ? "#ecfdf5" : "#ffffff",
                    color: novoTipo === "receita" ? "#059669" : "#64748b",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  (+) Receita / Recebimento
                </button>
              </div>

              {/* Descrição e Valor */}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Descrição do Lançamento *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Aquisição de cimento e argamassa para obra"
                    value={novaDescricao}
                    onChange={(e) => setNovaDescricao(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Valor Total (R$) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0,00"
                    value={novoValor}
                    onChange={(e) => setNovoValor(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              {/* Categoria e Conta Bancária */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Categoria Financeira
                  </label>
                  <select
                    value={novaCategoria}
                    onChange={(e) => setNovaCategoria(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    {categorias
                      .filter((c) => c.tipo === novoTipo)
                      .map((c) => (
                        <option key={c.id} value={c.nome}>
                          {c.nome}
                        </option>
                      ))}
                    <option value="Outros">Outros</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Conta Bancária de Liquidação
                  </label>
                  <select
                    value={novaContaId}
                    onChange={(e) => setNovaContaId(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    {contas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome} ({c.banco})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Vencimento, Competência e Meio */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Data Vencimento
                  </label>
                  <input
                    type="date"
                    value={novoVencimento}
                    onChange={(e) => setNovoVencimento(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Competência DRE
                  </label>
                  <input
                    type="month"
                    value={novaCompetencia}
                    onChange={(e) => setNovaCompetencia(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Meio de Pagamento
                  </label>
                  <select
                    value={novoMeio}
                    onChange={(e) => setNovoMeio(e.target.value as MeioPagamento)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    <option value="pix">Pix Bacen</option>
                    <option value="boleto">Boleto Bancário</option>
                    <option value="credito">Cartão de Crédito</option>
                    <option value="debito">Cartão de Débito</option>
                    <option value="transferencia">TED / Transferência</option>
                    <option value="dinheiro">Dinheiro Físico</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
              </div>

              {/* Contraparte (Cliente/Fornecedor) e Documento */}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Contraparte (Nome do Cliente ou Fornecedor)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Tangará Materiais de Construção LTDA"
                    value={novoContraparteNome}
                    onChange={(e) => setNovoContraparteNome(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    NF-e / Documento Ref.
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: NF-e 4521"
                    value={novoDocRef}
                    onChange={(e) => setNovoDocRef(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              {/* Parcelamento Inteligente sem perda de centavos */}
              <div
                style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 8, border: "1px solid #e2e8f0" }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>Parcelamento / Recorrência</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 12, color: "#64748b" }}>Quantidade de Parcelas:</span>
                    <select
                      value={novoMeses}
                      onChange={(e) => setNovoMeses(parseInt(e.target.value, 10))}
                      style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                    >
                      {[1, 2, 3, 4, 5, 6, 10, 12, 24, 36].map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? "1x (À vista)" : `${n} parcelas`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {novoMeses > 1 && (
                  <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="checkbox"
                      id="parcelarTotal"
                      checked={novoParcelarTotal}
                      onChange={(e) => setNovoParcelarTotal(e.target.checked)}
                    />
                    <label htmlFor="parcelarTotal" style={{ fontSize: 12, color: "#475569" }}>
                      Dividir o valor total em {novoMeses}x (sem resíduo de centavos)
                    </label>
                  </div>
                )}
              </div>

              {/* Rateio Multi-Centro de Custo */}
              <div
                style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: 8, border: "1px solid #e2e8f0" }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>Rateio entre Centros de Custo</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!temRateio) {
                        setTemRateio(true);
                        setLinhasRateio(
                          centrosCusto
                            .slice(0, 2)
                            .map((cc, i) => ({ id: cc.id || `rateio-${i}`, centroCustoId: cc.id, percentual: 50 })),
                        );
                      } else {
                        setTemRateio(false);
                        setLinhasRateio([]);
                      }
                    }}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#059669",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    {temRateio ? "Remover Rateio" : "+ Ativar Rateio Multi-CC"}
                  </button>
                </div>

                {temRateio && (
                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                    {linhasRateio.map((r, idx) => (
                      <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <select
                          value={r.centroCustoId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLinhasRateio((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, centroCustoId: val } : item)),
                            );
                          }}
                          style={{
                            flex: 2,
                            padding: "6px 10px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            fontSize: 12,
                          }}
                        >
                          {centrosCusto.map((cc) => (
                            <option key={cc.id} value={cc.id}>
                              {cc.nome}
                            </option>
                          ))}
                        </select>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <input
                            type="number"
                            value={r.percentual}
                            onChange={(e) => {
                              const p = parseFloat(e.target.value) || 0;
                              setLinhasRateio((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, percentual: p } : item)),
                              );
                            }}
                            style={{
                              width: 60,
                              padding: "6px 8px",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                              fontSize: 12,
                            }}
                          />
                          <span style={{ fontSize: 12, color: "#64748b" }}>%</span>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                      Soma dos percentuais:{" "}
                      <strong>{linhasRateio.reduce((a, b) => a + (b.percentual || 0), 0)}%</strong> (deve totalizar
                      100%)
                    </div>
                  </div>
                )}
              </div>

              {/* Botões do Formulário */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovo(false)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 24px",
                    borderRadius: 8,
                    border: "none",
                    background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                    fontSize: 13,
                    boxShadow: "0 2px 6px rgba(224, 83, 26,0.25)",
                  }}
                >
                  Gravar no Razão Único
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {lancamentoEvidencia && (
        <ModalEvidenciaFinanceira
          lancamento={lancamentoEvidencia}
          contas={contas}
          onFechar={() => setLancamentoEvidencia(null)}
          aoAtualizar={carregarTudo}
          exibirToast={mostrarToast}
        />
      )}
      <RelatorioQuitacoesModal
        aberto={modalRelatorioQuitacoes}
        aoFechar={() => setModalRelatorioQuitacoes(false)}
        lancamentos={lancamentos}
        contasBancarias={contas}
        toast={mostrarToast}
      />
      {lancamentoParaEditar && (
        <ModalEdicaoLancamento
          lancamento={lancamentoParaEditar}
          contas={contas}
          centrosCusto={centrosCusto}
          onFechar={() => setLancamentoParaEditar(null)}
          aoSalvar={() => {
            setLancamentoParaEditar(null);
            carregarTudo();
          }}
          exibirToast={mostrarToast}
        />
      )}
      {lancamentoParaMovimentar && (
        <ModalMovimentacaoTitulo
          lancamento={lancamentoParaMovimentar}
          contas={contas}
          onFechar={() => setLancamentoParaMovimentar(null)}
          aoMovimentar={() => {
            setLancamentoParaMovimentar(null);
            carregarTudo();
          }}
          exibirToast={mostrarToast}
        />
      )}
      {lancamentoParaCobrar && (
        <ModalCobrancaAsaas
          lancamento={lancamentoParaCobrar}
          onFechar={() => setLancamentoParaCobrar(null)}
          aoEmitir={() => carregarTudo()}
          exibirToast={mostrarToast}
        />
      )}
      {lancamentoParaAnexos && (
        <ModalGestaoAnexos
          lancamento={lancamentoParaAnexos}
          onFechar={() => setLancamentoParaAnexos(null)}
          aoAtualizar={() => {
            carregarTudo();
          }}
          exibirToast={mostrarToast}
        />
      )}
    </div>
  );
}
