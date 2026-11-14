import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  DollarSign,
  Download,
  Eye,
  FileCheck,
  FileInput,
  FileSpreadsheet,
  FileText,
  Filter,
  HardHat,
  Landmark,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { num, reais } from "../lib/formato";
import "./erp-integrado.css";

type TabErp =
  | "visao_geral"
  | "razao"
  | "pagar_receber"
  | "dre"
  | "conciliacao"
  | "suprimentos"
  | "fiscal"
  | "patrimonio"
  | "propostas_os"
  | "integracao";

type UnidadeFiltro = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos";

interface Lancamento {
  id: string;
  numero: string;
  unidadeNegocio: UnidadeFiltro;
  centroCustoNome: string;
  tipo: "receita" | "despesa";
  categoria: string;
  descricao: string;
  valor: number;
  dataCompetencia: string;
  dataVencimento: string;
  status: "pendente" | "pago" | "cancelado";
  dataPagamento?: string;
  meioPagamento?: string;
  contraparteNome: string;
  origem: string;
}

interface ItemEstoque {
  id: string;
  codigo: string;
  nome: string;
  categoria: string;
  unidade: string;
  custoMedio: number;
  sinapiRef: number;
  saldoTotal: number;
  alocacao: string;
  fornecedor: string;
}

interface NotaFiscal {
  id: string;
  numero: string;
  modelo: string;
  natureza: string;
  destinatario: string;
  data: string;
  valor: number;
  impostos: number;
  status: string;
  unidade: UnidadeFiltro;
}

interface Ativo {
  id: string;
  tombamento: string;
  nome: string;
  categoria: string;
  valorAquisicao: number;
  valorAtual: number;
  depreciacao: number;
  status: string;
  alocacao: string;
  proximaRevisao: string;
}

export function ErpIntegradoNegocios() {
  const [tabAtiva, setTabAtiva] = useState<TabErp>("visao_geral");
  const [unidade, setUnidade] = useState<UnidadeFiltro>("todos");
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "receita" | "despesa">("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "pendente" | "pago">("todos");

  // Estado dos Lançamentos do Razão Contábil
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([
    {
      id: "lan-001",
      numero: "LAN-2026-101",
      unidadeNegocio: "imobiliaria",
      centroCustoNome: "Vendas Imobiliárias",
      tipo: "receita",
      categoria: "Comissão de Venda",
      descricao: "Comissão Intermediação Venda Casa Parque do Bosque (CA2235)",
      valor: 43500.0,
      dataCompetencia: "2026-11-05",
      dataVencimento: "2026-11-10",
      status: "pago",
      dataPagamento: "2026-11-10",
      meioPagamento: "Pix",
      contraparteNome: "Dr. Marcelo Vieira",
      origem: "Venda Imóvel",
    },
    {
      id: "lan-002",
      numero: "LAN-2026-102",
      unidadeNegocio: "construtora",
      centroCustoNome: "Obra Residencial Fabiano",
      tipo: "receita",
      categoria: "Medição de Obra",
      descricao: "Medição 04/08 Caixa Econômica Federal - Alvenaria & Laje",
      valor: 78900.0,
      dataCompetencia: "2026-11-08",
      dataVencimento: "2026-11-12",
      status: "pago",
      dataPagamento: "2026-11-12",
      meioPagamento: "Repasse Caixa",
      contraparteNome: "Caixa Econômica Federal",
      origem: "Medição CEF",
    },
    {
      id: "lan-003",
      numero: "LAN-2026-103",
      unidadeNegocio: "construtora",
      centroCustoNome: "Obra Casa Nova 176m²",
      tipo: "despesa",
      categoria: "Aço & Estrutura",
      descricao: "Compra de Aço CA-50 10mm/12mm + Telhas Termoacústicas",
      valor: 24650.0,
      dataCompetencia: "2026-11-11",
      dataVencimento: "2026-11-25",
      status: "pendente",
      contraparteNome: "Comercial Gerdau Tangará",
      origem: "Suprimento",
    },
    {
      id: "lan-004",
      numero: "LAN-2026-104",
      unidadeNegocio: "construtora",
      centroCustoNome: "Obra Residencial Léo Pastel",
      tipo: "despesa",
      categoria: "Concretagem",
      descricao: "Concreto Usinado FCK 25 MPa c/ Bomba Lança (32 m³)",
      valor: 14720.0,
      dataCompetencia: "2026-11-06",
      dataVencimento: "2026-11-20",
      status: "pendente",
      contraparteNome: "Mix Concreto Tangará Ltda",
      origem: "Suprimento",
    },
    {
      id: "lan-005",
      numero: "LAN-2026-105",
      unidadeNegocio: "corban",
      centroCustoNome: "Correspondente Caixa Aqui",
      tipo: "receita",
      categoria: "Repasse Financiamento",
      descricao: "Comissão Correspondente Caixa - 3 Contratos Aprovados",
      valor: 18200.0,
      dataCompetencia: "2026-11-09",
      dataVencimento: "2026-11-15",
      status: "pago",
      dataPagamento: "2026-11-13",
      meioPagamento: "TED",
      contraparteNome: "Caixa Econômica Federal",
      origem: "Corban Caixa",
    },
    {
      id: "lan-006",
      numero: "LAN-2026-106",
      unidadeNegocio: "imobiliaria",
      centroCustoNome: "Marketing & Inteligência",
      tipo: "despesa",
      categoria: "Marketing & Tráfego",
      descricao: "Campanhas Meta Ads & Google Ads - Estúdio de Vídeos 3D",
      valor: 4800.0,
      dataCompetencia: "2026-11-01",
      dataVencimento: "2026-11-15",
      status: "pago",
      dataPagamento: "2026-11-05",
      meioPagamento: "Cartão Corporativo",
      contraparteNome: "Meta Platforms Inc.",
      origem: "Marketing",
    },
    {
      id: "lan-007",
      numero: "LAN-2026-107",
      unidadeNegocio: "loteamentos",
      centroCustoNome: "Loteamento Parque dos Ipês",
      tipo: "receita",
      categoria: "Parcelamento de Lotes",
      descricao: "Recebimento Boletos Registrados - 42 Parcelas Mensais",
      valor: 54600.0,
      dataCompetencia: "2026-11-10",
      dataVencimento: "2026-11-10",
      status: "pago",
      dataPagamento: "2026-11-10",
      meioPagamento: "Boleto CNAB 240",
      contraparteNome: "Compradores Loteamento",
      origem: "Carteira Lotes",
    },
    {
      id: "lan-008",
      numero: "LAN-2026-108",
      unidadeNegocio: "imobiliaria",
      centroCustoNome: "Administrativo & Tributário",
      tipo: "despesa",
      categoria: "Impostos Municipais",
      descricao: "Guia DAM ISSQN Mensal - Prefeitura de Tangará da Serra",
      valor: 3260.0,
      dataCompetencia: "2026-10-31",
      dataVencimento: "2026-11-20",
      status: "pendente",
      contraparteNome: "Prefeitura Tangará da Serra - MT",
      origem: "Fiscal",
    },
  ]);

  // Itens de Estoque e Suprimentos
  const [estoque] = useState<ItemEstoque[]>([
    {
      id: "mat-01",
      codigo: "MAT-001",
      nome: "Aço CA-50 10.0mm (Barra 12m)",
      categoria: "Estrutura & Armação",
      unidade: "KG",
      custoMedio: 7.38,
      sinapiRef: 8.24,
      saldoTotal: 4200,
      alocacao: "Almoxarifado Central & Obra 176m²",
      fornecedor: "Comercial Gerdau Tangará",
    },
    {
      id: "mat-02",
      codigo: "MAT-002",
      nome: "Cimento Portland CP II-E-32 (Saco 50kg)",
      categoria: "Aglomerantes",
      unidade: "SC",
      custoMedio: 38.0,
      sinapiRef: 42.0,
      saldoTotal: 380,
      alocacao: "Residencial Fabiano & Léo Pastel",
      fornecedor: "Telhanorte Tangará Materiais",
    },
    {
      id: "mat-03",
      codigo: "MAT-003",
      nome: "Concreto Usinado FCK 25 MPa c/ Bomba Lança",
      categoria: "Concretagem",
      unidade: "M3",
      custoMedio: 460.0,
      sinapiRef: 518.0,
      saldoTotal: 32,
      alocacao: "Residencial Léo Pastel",
      fornecedor: "Mix Concreto Tangará",
    },
    {
      id: "mat-04",
      codigo: "MAT-004",
      nome: "Porcelanato Acetinado 84x84 Retificado Portobello",
      categoria: "Acabamentos Finos",
      unidade: "M2",
      custoMedio: 126.0,
      sinapiRef: 143.0,
      saldoTotal: 320,
      alocacao: "Sobrado Europa & Casa Nova 176m²",
      fornecedor: "Hiperliga Acabamentos Tangará",
    },
    {
      id: "mat-05",
      codigo: "MAT-005",
      nome: "Tubos e Conexões PVC Esgoto 100mm Tigre",
      categoria: "Hidrossanitário",
      unidade: "UN",
      custoMedio: 68.5,
      sinapiRef: 76.5,
      saldoTotal: 95,
      alocacao: "Residencial Patrícia",
      fornecedor: "Distribuidora Regional Hidráulica",
    },
  ]);

  // Documentos Fiscais
  const [fiscais] = useState<NotaFiscal[]>([
    {
      id: "fisc-01",
      numero: "202600188",
      modelo: "NFS-e",
      natureza: "Intermediação Imobiliária (10.05)",
      destinatario: "Dr. Marcelo Vieira",
      data: "10/11/2026",
      valor: 43500.0,
      impostos: 3762.75,
      status: "autorizada",
      unidade: "imobiliaria",
    },
    {
      id: "fisc-02",
      numero: "000044192",
      modelo: "NF-e",
      natureza: "Compra Aço Construção (1101)",
      destinatario: "Casa Nova Engenharia Ltda",
      data: "11/11/2026",
      valor: 24650.0,
      impostos: 5238.12,
      status: "autorizada",
      unidade: "construtora",
    },
    {
      id: "fisc-03",
      numero: "202600189",
      modelo: "NFS-e",
      natureza: "Gestão de Obras (07.02)",
      destinatario: "Fabiano Rezende",
      data: "08/11/2026",
      valor: 78900.0,
      impostos: 6824.85,
      status: "autorizada",
      unidade: "construtora",
    },
  ]);

  // Ativos e Patrimônio
  const [ativos] = useState<Ativo[]>([
    {
      id: "pat-01",
      tombamento: "PAT-CN-001",
      nome: "Retroescavadeira 4x4 Caterpillar 416F2 Turbo",
      categoria: "Máquinas Pesadas",
      valorAquisicao: 420000.0,
      valorAtual: 294000.0,
      depreciacao: 126000.0,
      status: "ativo_operacional",
      alocacao: "Terraplanagem Obra 176m²",
      proximaRevisao: "10/12/2026",
    },
    {
      id: "pat-02",
      tombamento: "PAT-CN-002",
      nome: "Caminhão Caçamba 14m³ Mercedes Atego 2730",
      categoria: "Veículos Pesados",
      valorAquisicao: 580000.0,
      valorAtual: 464000.0,
      depreciacao: 116000.0,
      status: "ativo_operacional",
      alocacao: "Transporte de Agregados",
      proximaRevisao: "30/11/2026",
    },
    {
      id: "pat-03",
      tombamento: "PAT-CN-003",
      nome: "Betoneira Autocarregável Fiori DB 260 2.5m³",
      categoria: "Usina Móvel",
      valorAquisicao: 310000.0,
      valorAtual: 248000.0,
      depreciacao: 62000.0,
      status: "ativo_operacional",
      alocacao: "Obras Casa Nova Tangará",
      proximaRevisao: "05/12/2026",
    },
    {
      id: "pat-04",
      tombamento: "PAT-CN-004",
      nome: "Camionete Hilux CD SRX 4x4 (Apoio Engenharia)",
      categoria: "Frota Leve",
      valorAquisicao: 325000.0,
      valorAtual: 276250.0,
      depreciacao: 48750.0,
      status: "ativo_operacional",
      alocacao: "Supervisão Técnica Obras",
      proximaRevisao: "15/12/2026",
    },
  ]);

  // Modal Novo Lançamento
  const [modalNovoLancamento, setModalNovoLancamento] = useState(false);
  const [novoForm, setNovoForm] = useState({
    unidadeNegocio: "imobiliaria" as UnidadeFiltro,
    centroCustoNome: "Casa Nova Imóveis - Matriz Tangará",
    tipo: "despesa" as "receita" | "despesa",
    categoria: "Serviços e Manutenção",
    descricao: "",
    valor: "",
    dataCompetencia: new Date().toISOString().slice(0, 10),
    dataVencimento: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    contraparteNome: "",
    meioPagamento: "Pix",
  });

  // Modal Baixar Título
  const [itemBaixar, setItemBaixar] = useState<Lancamento | null>(null);

  // Cálculos Consolidados
  const kpis = useMemo(() => {
    const lista = unidade === "todos" ? lancamentos : lancamentos.filter((l) => l.unidadeNegocio === unidade);
    let recebido = 0;
    let aReceber = 0;
    let pago = 0;
    let aPagar = 0;

    for (const item of lista) {
      if (item.status === "cancelado") continue;
      if (item.tipo === "receita") {
        if (item.status === "pago") recebido += item.valor;
        else aReceber += item.valor;
      } else {
        if (item.status === "pago") pago += item.valor;
        else aPagar += item.valor;
      }
    }

    const saldoCaixa = recebido - pago;
    const resultadoPrevisto = recebido + aReceber - (pago + aPagar);
    const estoqueTotal = estoque.reduce((t, e) => t + e.saldoTotal * e.custoMedio, 0);
    const patrimonioTotal = ativos.reduce((t, a) => t + a.valorAtual, 0);

    return {
      recebido,
      aReceber,
      pago,
      aPagar,
      saldoCaixa,
      resultadoPrevisto,
      estoqueTotal,
      patrimonioTotal,
    };
  }, [lancamentos, estoque, ativos, unidade]);

  // Lançamentos Filtrados
  const lancamentosFiltrados = useMemo(() => {
    return lancamentos.filter((l) => {
      if (unidade !== "todos" && l.unidadeNegocio !== unidade) return false;
      if (filtroTipo !== "todos" && l.tipo !== filtroTipo) return false;
      if (filtroStatus !== "todos" && l.status !== filtroStatus) return false;
      if (busca) {
        const q = busca.toLowerCase();
        const texto =
          `${l.numero} ${l.descricao} ${l.contraparteNome} ${l.categoria} ${l.centroCustoNome}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [lancamentos, unidade, filtroTipo, filtroStatus, busca]);

  // Ações de Baixa
  const confirmarBaixa = (id: string) => {
    setLancamentos((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              status: "pago",
              dataPagamento: new Date().toISOString().slice(0, 10),
            }
          : l,
      ),
    );
    setItemBaixar(null);
  };

  // Salvar Novo Lançamento
  const salvarLancamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoForm.descricao || !novoForm.valor) return;
    const novo: Lancamento = {
      id: `lan-${Date.now()}`,
      numero: `LAN-2026-${Math.floor(200 + Math.random() * 800)}`,
      unidadeNegocio: novoForm.unidadeNegocio,
      centroCustoNome: novoForm.centroCustoNome,
      tipo: novoForm.tipo,
      categoria: novoForm.categoria,
      descricao: novoForm.descricao,
      valor: parseFloat(novoForm.valor.replace(",", ".")),
      dataCompetencia: novoForm.dataCompetencia,
      dataVencimento: novoForm.dataVencimento,
      status: "pendente",
      contraparteNome: novoForm.contraparteNome || "Diversos",
      meioPagamento: novoForm.meioPagamento,
      origem: "Manual ERP",
    };
    setLancamentos([novo, ...lancamentos]);
    setModalNovoLancamento(false);
  };

  // Exportar DRE como CSV
  const exportarDreCsv = () => {
    const linhas = [
      "Código;Estrutura DRE;Valor (R$);Análise Vertical (%)",
      `1.0;RECEITA OPERACIONAL BRUTA;${(kpis.recebido + kpis.aReceber).toFixed(2)};100%`,
      `1.1;(-) Deduções e Impostos S/ Serviços;${(3260.0).toFixed(2)};1.7%`,
      `2.0;(=) RECEITA OPERACIONAL LÍQUIDA;${(kpis.recebido + kpis.aReceber - 3260).toFixed(2)};98.3%`,
      `3.0;(-) Custos Diretos de Obras / Construtora;${(39370.0).toFixed(2)};20.2%`,
      `4.0;(=) LUCRO BRUTO OPERACIONAL;${(kpis.recebido + kpis.aReceber - 3260 - 39370).toFixed(2)};78.1%`,
      `5.0;(-) Despesas Operacionais e Marketing;${(4800.0).toFixed(2)};2.5%`,
      `6.0;(=) EBITDA / LAJIDA CONSOLIDADO;${(kpis.resultadoPrevisto).toFixed(2)};${((kpis.resultadoPrevisto / (kpis.recebido + kpis.aReceber)) * 100).toFixed(1)}%`,
    ];
    const blob = new Blob([linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `DRE_CasaNova_Consolidada_Novembro_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="erp-container">
      {/* Cabeçalho Superior com Seletor Multi-Negócio */}
      <header className="erp-header">
        <div className="erp-title-group">
          <h1>
            <Landmark size={28} color="#0e6b57" />
            ERP Integrado aos Negócios
          </h1>
          <p>Plataforma Unificada de Gestão: Imobiliária Casa Nova, Construtora, Corban Habitacional e Loteamentos</p>
        </div>

        <div className="erp-business-filter">
          <Building2 size={18} color="#0e6b57" />
          <label htmlFor="select-unidade">Unidade:</label>
          <select id="select-unidade" value={unidade} onChange={(e) => setUnidade(e.target.value as UnidadeFiltro)}>
            <option value="todos">🌐 Todos os Negócios (Consolidado)</option>
            <option value="imobiliaria">🏡 Casa Nova Imóveis (Vendas & Locação)</option>
            <option value="construtora">🏗️ Construtora Casa Nova (Obras)</option>
            <option value="corban">🏦 Corban Caixa Aqui (Crédito)</option>
            <option value="loteamentos">📍 Loteamentos & Novos Negócios</option>
          </select>
        </div>
      </header>

      {/* Grid de KPIs Financeiros em Tempo Real */}
      <section className="erp-kpis-grid">
        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0e6b57" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Saldo Realizado em Caixa</span>
            <DollarSign size={18} color="#0e6b57" />
          </div>
          <div className="erp-kpi-value">{reais(kpis.saldoCaixa, true)}</div>
          <div className="erp-kpi-sub">
            Recebido: {reais(kpis.recebido)} · Pago: {reais(kpis.pago)}
          </div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#16a34a" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Contas a Receber</span>
            <ArrowUpRight size={18} color="#16a34a" />
          </div>
          <div className="erp-kpi-value" style={{ color: "#16a34a" }}>
            {reais(kpis.aReceber, true)}
          </div>
          <div className="erp-kpi-sub">Comissões, Medições e Parcelas</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#dc2626" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Contas a Pagar</span>
            <ArrowDownRight size={18} color="#dc2626" />
          </div>
          <div className="erp-kpi-value" style={{ color: "#dc2626" }}>
            {reais(kpis.aPagar, true)}
          </div>
          <div className="erp-kpi-sub">Suprimentos Gerdau, Mix & Tributos</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0284c7" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Resultado Previsto</span>
            <TrendingUp size={18} color="#0284c7" />
          </div>
          <div className="erp-kpi-value">{reais(kpis.resultadoPrevisto, true)}</div>
          <div className="erp-kpi-sub">EBITDA Projetado Mês Atual</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#d97706" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Estoque em Obras</span>
            <Package size={18} color="#d97706" />
          </div>
          <div className="erp-kpi-value">{reais(kpis.estoqueTotal)}</div>
          <div className="erp-kpi-sub">5 Insumos Críticos Controlados</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#7c3aed" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Ativos & Patrimônio</span>
            <Truck size={18} color="#7c3aed" />
          </div>
          <div className="erp-kpi-value">{reais(kpis.patrimonioTotal)}</div>
          <div className="erp-kpi-sub">Máquinas, Frotas & Equipamentos</div>
        </div>
      </section>

      {/* Menu de Abas do ERP (Navegação Rápida) */}
      <nav className="erp-nav-tabs">
        <button
          className={`erp-tab-btn ${tabAtiva === "visao_geral" ? "active" : ""}`}
          onClick={() => setTabAtiva("visao_geral")}
        >
          <BarChart3 size={17} /> Visão Geral & Caixa
        </button>
        <button className={`erp-tab-btn ${tabAtiva === "razao" ? "active" : ""}`} onClick={() => setTabAtiva("razao")}>
          <Layers size={17} /> Razão Contábil
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "pagar_receber" ? "active" : ""}`}
          onClick={() => setTabAtiva("pagar_receber")}
        >
          <DollarSign size={17} /> Contas a Pagar & Receber
        </button>
        <button className={`erp-tab-btn ${tabAtiva === "dre" ? "active" : ""}`} onClick={() => setTabAtiva("dre")}>
          <FileSpreadsheet size={17} /> DRE & EBITDA
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "suprimentos" ? "active" : ""}`}
          onClick={() => setTabAtiva("suprimentos")}
        >
          <Truck size={17} /> Suprimentos & Obras
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "fiscal" ? "active" : ""}`}
          onClick={() => setTabAtiva("fiscal")}
        >
          <FileText size={17} /> Fiscal & Tributos
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "patrimonio" ? "active" : ""}`}
          onClick={() => setTabAtiva("patrimonio")}
        >
          <HardHat size={17} /> Máquinas & Frotas
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "propostas_os" ? "active" : ""}`}
          onClick={() => setTabAtiva("propostas_os")}
        >
          <Wrench size={17} /> Propostas & O.S.
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "integracao" ? "active" : ""}`}
          onClick={() => setTabAtiva("integracao")}
        >
          <CheckCircle2 size={17} /> Ações Integradas
        </button>
      </nav>

      {/* Conteúdo da Aba 1: Visão Geral & Caixa */}
      {tabAtiva === "visao_geral" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Demonstrativo Executivo de Fluxo de Caixa</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Movimentação financeira por centro de custo e previsibilidade para os próximos 30 dias
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => setModalNovoLancamento(true)}>
              <Plus size={18} /> Novo Lançamento Financeiro
            </button>
          </div>

          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Imobiliária Casa Nova</h3>
              <p>
                Comissões de vendas do mês somam <strong>{reais(43500)}</strong> realizadas e{" "}
                <strong>{reais(65000)}</strong> em negociações finais no funil.
              </p>
              <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: "700" }}>
                ✓ 100% dos rateios de corretores em dia
              </div>
            </div>

            <div className="erp-action-box">
              <h3>🏗️ Construtora Casa Nova</h3>
              <p>
                Medições CEF ativas: <strong>{reais(78900)}</strong> creditadas em novembro. Compras de insumos e aço
                programadas em <strong>{reais(39370)}</strong>.
              </p>
              <div style={{ fontSize: "12px", color: "#0e6b57", fontWeight: "700" }}>
                ✓ Obra 176,90m² com alocação liberada
              </div>
            </div>

            <div className="erp-action-box">
              <h3>🏦 Corban Caixa Aqui</h3>
              <p>
                Repasses de contratos habitacionais atingiram <strong>{reais(18200)}</strong>, com taxa de aprovação de
                crédito de 82% na agência Tangará.
              </p>
              <div style={{ fontSize: "12px", color: "#0284c7", fontWeight: "700" }}>✓ Esteira automatizada ativa</div>
            </div>

            <div className="erp-action-box">
              <h3>📍 Loteamento Parque dos Ipês</h3>
              <p>
                Receita recorrente de boletos: <strong>{reais(54600)}</strong> recebidos de 42 compradores, com
                inadimplência reduzida a 2,1%.
              </p>
              <div style={{ fontSize: "12px", color: "#d97706", fontWeight: "700" }}>
                ✓ Conciliação CNAB 240 processada
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 2: Razão Contábil & Lançamentos */}
      {tabAtiva === "razao" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Livro Razão Contábil & Extrato Consolidado</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Registro analítico de lançamentos de débito, crédito e competência
              </p>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="erp-btn-primary" onClick={() => setModalNovoLancamento(true)}>
                <Plus size={18} /> Novo Lançamento
              </button>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                background: "#f8faf8",
                padding: "6px 12px",
                borderRadius: "8px",
                border: "1px solid #dde1da",
                flex: 1,
                minWidth: "220px",
              }}
            >
              <Search size={16} color="#666" />
              <input
                type="text"
                placeholder="Buscar por descrição, cliente, número..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: "13px" }}
              />
            </div>

            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as any)}
              style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #dde1da", fontSize: "13px" }}
            >
              <option value="todos">Todos os Tipos</option>
              <option value="receita">Apenas Receitas (+)</option>
              <option value="despesa">Apenas Despesas (-)</option>
            </select>

            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value as any)}
              style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #dde1da", fontSize: "13px" }}
            >
              <option value="todos">Todos os Status</option>
              <option value="pago">Já Pagos / Recebidos</option>
              <option value="pendente">Pendentes</option>
            </select>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº Lançamento</th>
                  <th>Negócio / Centro de Custo</th>
                  <th>Descrição / Finalidade</th>
                  <th>Contraparte</th>
                  <th>Competência</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {lancamentosFiltrados.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.numero}</strong>
                    </td>
                    <td>
                      <div>{item.centroCustoNome}</div>
                      <small style={{ color: "#666", textTransform: "capitalize" }}>{item.unidadeNegocio}</small>
                    </td>
                    <td>
                      <div>{item.descricao}</div>
                      <small style={{ color: "#0e6b57" }}>{item.categoria}</small>
                    </td>
                    <td>{item.contraparteNome}</td>
                    <td>{item.dataCompetencia}</td>
                    <td>{item.dataVencimento}</td>
                    <td style={{ fontWeight: 800, color: item.tipo === "receita" ? "#16a34a" : "#dc2626" }}>
                      {item.tipo === "receita" ? "+" : "-"} {reais(item.valor, true)}
                    </td>
                    <td>
                      <span className={`erp-badge ${item.status}`}>
                        {item.status === "pago" ? "✓ Pago" : "Pendente"}
                      </span>
                    </td>
                    <td>
                      {item.status === "pendente" ? (
                        <button
                          className="erp-btn-outline"
                          style={{ padding: "4px 8px", fontSize: "12px" }}
                          onClick={() => setItemBaixar(item)}
                        >
                          <Check size={14} /> Baixar
                        </button>
                      ) : (
                        <span style={{ fontSize: "12px", color: "#666" }}>{item.meioPagamento || "Liquidado"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 3: Contas a Pagar & Receber */}
      {tabAtiva === "pagar_receber" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Gestão de Contas a Pagar e Contas a Receber</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Fluxo diário de compromissos com fornecedores, corretores, parceiros e clientes
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => setModalNovoLancamento(true)}>
              <Plus size={18} /> Cadastrar Título
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
            {/* Contas a Pagar */}
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#dc2626", fontSize: "16px" }}>
                <ArrowDownRight size={20} /> Contas a Pagar Pendentes ({reais(kpis.aPagar)})
              </h3>
              <div className="erp-table-responsive" style={{ marginTop: "12px" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Fornecedor</th>
                      <th>Vencimento</th>
                      <th>Valor</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lancamentos
                      .filter((l) => l.tipo === "despesa" && l.status === "pendente")
                      .map((p) => (
                        <tr key={p.id}>
                          <td>
                            <strong>{p.contraparteNome}</strong>
                            <div style={{ fontSize: "12px", color: "#666" }}>{p.descricao}</div>
                          </td>
                          <td>{p.dataVencimento}</td>
                          <td style={{ color: "#dc2626", fontWeight: "700" }}>{reais(p.valor, true)}</td>
                          <td>
                            <button
                              className="erp-btn-outline"
                              style={{ padding: "4px 8px", fontSize: "12px" }}
                              onClick={() => setItemBaixar(p)}
                            >
                              Pagar
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Contas a Receber */}
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#16a34a", fontSize: "16px" }}>
                <ArrowUpRight size={20} /> Contas a Receber Pendentes ({reais(kpis.aReceber)})
              </h3>
              <div className="erp-table-responsive" style={{ marginTop: "12px" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Cliente / Origem</th>
                      <th>Vencimento</th>
                      <th>Valor</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lancamentos
                      .filter((l) => l.tipo === "receita" && l.status === "pendente")
                      .map((r) => (
                        <tr key={r.id}>
                          <td>
                            <strong>{r.contraparteNome}</strong>
                            <div style={{ fontSize: "12px", color: "#666" }}>{r.descricao}</div>
                          </td>
                          <td>{r.dataVencimento}</td>
                          <td style={{ color: "#16a34a", fontWeight: "700" }}>{reais(r.valor, true)}</td>
                          <td>
                            <button
                              className="erp-btn-outline"
                              style={{ padding: "4px 8px", fontSize: "12px" }}
                              onClick={() => setItemBaixar(r)}
                            >
                              Receber
                            </button>
                          </td>
                        </tr>
                      ))}
                    {lancamentos.filter((l) => l.tipo === "receita" && l.status === "pendente").length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", color: "#999", padding: "24px" }}>
                          ✓ Nenhum título a receber pendente neste momento.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 4: DRE & EBITDA */}
      {tabAtiva === "dre" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Demonstrativo do Resultado do Exercício (DRE)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Estrutura contábil oficial com Análise Vertical (%) e apuração de EBITDA
              </p>
            </div>
            <button className="erp-btn-primary" onClick={exportarDreCsv}>
              <Download size={18} /> Exportar DRE (.CSV)
            </button>
          </div>

          <table className="erp-dre-table">
            <thead>
              <tr>
                <th style={{ width: "10%" }}>Cód.</th>
                <th>Conta Contábil / Descrição</th>
                <th style={{ width: "22%", textAlign: "right" }}>Valor Consolidado (R$)</th>
                <th style={{ width: "15%", textAlign: "right" }}>Análise Vertical (%)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="erp-dre-row-total">
                <td>1.0</td>
                <td>RECEITA OPERACIONAL BRUTA</td>
                <td style={{ textAlign: "right" }}>{reais(kpis.recebido + kpis.aReceber, true)}</td>
                <td style={{ textAlign: "right" }}>100.0%</td>
              </tr>
              <tr>
                <td>1.1</td>
                <td>(-) Deduções da Receita e Impostos Municipais (ISSQN)</td>
                <td style={{ textAlign: "right", color: "#dc2626" }}>- {reais(3260, true)}</td>
                <td style={{ textAlign: "right" }}>1.7%</td>
              </tr>
              <tr className="erp-dre-row-subtotal">
                <td>2.0</td>
                <td>(=) RECEITA OPERACIONAL LÍQUIDA</td>
                <td style={{ textAlign: "right" }}>{reais(kpis.recebido + kpis.aReceber - 3260, true)}</td>
                <td style={{ textAlign: "right" }}>98.3%</td>
              </tr>
              <tr>
                <td>3.0</td>
                <td>(-) Custos Diretos de Obras / Suprimentos (Aço, Concreto, Insumos)</td>
                <td style={{ textAlign: "right", color: "#dc2626" }}>- {reais(39370, true)}</td>
                <td style={{ textAlign: "right" }}>20.2%</td>
              </tr>
              <tr className="erp-dre-row-subtotal">
                <td>4.0</td>
                <td>(=) LUCRO BRUTO OPERACIONAL (MARGEM DE CONTRIBUIÇÃO)</td>
                <td style={{ textAlign: "right", color: "#16a34a" }}>
                  {reais(kpis.recebido + kpis.aReceber - 3260 - 39370, true)}
                </td>
                <td style={{ textAlign: "right" }}>78.1%</td>
              </tr>
              <tr>
                <td>5.0</td>
                <td>(-) Despesas Operacionais, Marketing & Estúdio 3D</td>
                <td style={{ textAlign: "right", color: "#dc2626" }}>- {reais(4800, true)}</td>
                <td style={{ textAlign: "right" }}>2.5%</td>
              </tr>
              <tr className="erp-dre-row-total" style={{ background: "#e0f2fe", color: "#0369a1" }}>
                <td>6.0</td>
                <td>(=) EBITDA / LAJIDA OPERACIONAL</td>
                <td style={{ textAlign: "right" }}>{reais(kpis.resultadoPrevisto, true)}</td>
                <td style={{ textAlign: "right" }}>
                  {((kpis.resultadoPrevisto / (kpis.recebido + kpis.aReceber)) * 100).toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* Conteúdo da Aba 5: Suprimentos & Obras */}
      {tabAtiva === "suprimentos" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Suprimentos, Compras & Estoque em Obras</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão de compras comparada com a tabela SINAPI/MT e alocação por canteiro
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Novo Pedido de Suprimento!")}>
              <Plus size={18} /> Novo Pedido de Compra
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Insumo / Descrição</th>
                  <th>Categoria</th>
                  <th>Unid.</th>
                  <th>Custo Médio</th>
                  <th>Ref. SINAPI</th>
                  <th>Saldo Geral</th>
                  <th>Obras Alocadas</th>
                  <th>Fornecedor Principal</th>
                </tr>
              </thead>
              <tbody>
                {estoque.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.codigo}</strong>
                    </td>
                    <td>{item.nome}</td>
                    <td>{item.categoria}</td>
                    <td>{item.unidade}</td>
                    <td style={{ fontWeight: "700" }}>{reais(item.custoMedio, true)}</td>
                    <td style={{ color: "#0e6b57" }}>{reais(item.sinapiRef, true)}</td>
                    <td style={{ fontWeight: "700", color: "#0e6b57" }}>
                      {num(item.saldoTotal)} {item.unidade}
                    </td>
                    <td>{item.alocacao}</td>
                    <td>{item.fornecedor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 6: Fiscal & Tributos */}
      {tabAtiva === "fiscal" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Módulo Fiscal & Emissão Eletrônica (NFS-e / NF-e / MDF-e)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Emissão, guarda de XMLs e auditoria de tributos (ISSQN, ICMS, PIS, COFINS e IBS/CBS)
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Emissão de Documento Fiscal!")}>
              <Plus size={18} /> Emitir NFS-e / NF-e
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Modelo</th>
                  <th>Número</th>
                  <th>Natureza de Operação</th>
                  <th>Destinatário</th>
                  <th>Data Emissão</th>
                  <th>Valor Total</th>
                  <th>Impostos</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {fiscais.map((nf) => (
                  <tr key={nf.id}>
                    <td>
                      <span className="erp-badge" style={{ background: "#e0f2fe", color: "#0369a1" }}>
                        {nf.modelo}
                      </span>
                    </td>
                    <td>
                      <strong>{nf.numero}</strong>
                    </td>
                    <td>{nf.natureza}</td>
                    <td>{nf.destinatario}</td>
                    <td>{nf.data}</td>
                    <td style={{ fontWeight: "700" }}>{reais(nf.valor, true)}</td>
                    <td style={{ color: "#666" }}>{reais(nf.impostos, true)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ Autorizada SEFAZ</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 7: Patrimônio, Máquinas & Frotas */}
      {tabAtiva === "patrimonio" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Patrimônio, Equipamentos & Frotas Pesadas</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Controle de imobilizado, tombamento, manutenções e depreciação acumulada
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Cadastrar Ativo!")}>
              <Plus size={18} /> Cadastrar Ativo
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tombamento</th>
                  <th>Equipamento / Veículo</th>
                  <th>Categoria</th>
                  <th>Valor Aquisição</th>
                  <th>Valor Contábil Atual</th>
                  <th>Depreciação</th>
                  <th>Alocação / Canteiro</th>
                  <th>Próx. Revisão</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ativos.map((at) => (
                  <tr key={at.id}>
                    <td>
                      <strong>{at.tombamento}</strong>
                    </td>
                    <td>{at.nome}</td>
                    <td>{at.categoria}</td>
                    <td>{reais(at.valorAquisicao)}</td>
                    <td style={{ fontWeight: "700", color: "#0e6b57" }}>{reais(at.valorAtual)}</td>
                    <td style={{ color: "#dc2626" }}>- {reais(at.depreciacao)}</td>
                    <td>{at.alocacao}</td>
                    <td>{at.proximaRevisao}</td>
                    <td>
                      <span className="erp-badge ativo_operacional">✓ Operacional</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 8: Propostas & O.S. */}
      {tabAtiva === "propostas_os" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Propostas Comerciais & Ordens de Serviço (OS 360)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Cotações com clientes, propostas de construção chave na mão e manutenções
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Nova Proposta Comercial!")}>
              <Plus size={18} /> Nova Proposta
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div className="erp-action-box">
              <h3>📄 Proposta PROP-2026-042 (Construção 176,90m²)</h3>
              <p>
                Cliente: <strong>Dr. Marcelo Vieira & Esposa</strong>
                <br />
                Valor: <strong>{reais(760000)}</strong> · Prazo: 10 meses
                <br />
                Escopo: Construção completa casa térrea alto padrão contemporânea com piscina em hijau e energia solar.
              </p>
              <span className="erp-badge pendente">Em Negociação Final</span>
            </div>

            <div className="erp-action-box">
              <h3>🔧 Ordem de Serviço OS-2026-088 (Elétrica Trifásica)</h3>
              <p>
                Obra: <strong>Residencial Fabiano (Tarumã)</strong>
                <br />
                Técnico: Mestre Odair · Valor: <strong>{reais(7120)}</strong>
                <br />
                Escopo: Montagem de quadro de distribuição geral e cabeamento estruturado 16mm².
              </p>
              <span className="erp-badge em_execucao">Em Execução</span>
            </div>
          </div>
        </section>
      )}

      {/* Conteúdo da Aba 9: Ações Integradas */}
      {tabAtiva === "integracao" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Mesa de Fechamento Integrado aos Negócios</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gere automaticamente contratos, lançamentos no Razão, comissões de corretores e NFS-e
              </p>
            </div>
          </div>

          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Fechar Venda Imobiliária</h3>
              <p>
                Lança automaticamente a comissão de 6%, divide os percentuais do captador e do vendedor, programa os
                títulos a pagar aos corretores e gera a minuta de contrato.
              </p>
              <button
                className="erp-btn-primary"
                onClick={() => {
                  const valorVenda = 725000;
                  const comissao = valorVenda * 0.06;
                  const novo: Lancamento = {
                    id: `lan-${Date.now()}`,
                    numero: `LAN-2026-${Math.floor(300 + Math.random() * 500)}`,
                    unidadeNegocio: "imobiliaria",
                    centroCustoNome: "Vendas Imobiliárias",
                    tipo: "receita",
                    categoria: "Comissão de Venda",
                    descricao: "Comissão Fechamento Venda Imóvel CA2235",
                    valor: comissao,
                    dataCompetencia: new Date().toISOString().slice(0, 10),
                    dataVencimento: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                    status: "pendente",
                    contraparteNome: "Comprador Residencial Tarumã",
                    meioPagamento: "Pix",
                    origem: "Venda Imóvel",
                  };
                  setLancamentos([novo, ...lancamentos]);
                  alert(`✓ Venda de R$ 725.000 integrada com sucesso! Comissão gerada no valor de ${reais(comissao)}.`);
                }}
              >
                Simular Fechamento de Venda (CA2235)
              </button>
            </div>

            <div className="erp-action-box">
              <h3>🏗️ Faturar Medição de Obra Caixa</h3>
              <p>
                Registra o laudo de engenharia da Caixa Econômica Federal, credita o valor aprovado no centro de custo
                da respectiva obra e programa os pagamentos dos subempreiteiros.
              </p>
              <button
                className="erp-btn-primary"
                onClick={() => {
                  const valorMedicao = 65000;
                  const novo: Lancamento = {
                    id: `lan-${Date.now()}`,
                    numero: `LAN-2026-${Math.floor(300 + Math.random() * 500)}`,
                    unidadeNegocio: "construtora",
                    centroCustoNome: "Obra Casa Nova 176m²",
                    tipo: "receita",
                    categoria: "Medição de Obra",
                    descricao: "Medição 02/06 CEF - Fundação e Baldrame Concluídos",
                    valor: valorMedicao,
                    dataCompetencia: new Date().toISOString().slice(0, 10),
                    dataVencimento: new Date().toISOString().slice(0, 10),
                    status: "pago",
                    dataPagamento: new Date().toISOString().slice(0, 10),
                    contraparteNome: "Caixa Econômica Federal",
                    meioPagamento: "Repasse Caixa",
                    origem: "Medição CEF",
                  };
                  setLancamentos([novo, ...lancamentos]);
                  alert(`✓ Medição da Caixa de ${reais(valorMedicao)} creditada no centro de custo da Obra 176m²!`);
                }}
              >
                Faturar Medição (Obra 176,90m²)
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Modal de Novo Lançamento */}
      {modalNovoLancamento && (
        <div className="erp-modal-overlay">
          <div className="erp-modal-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "18px", color: "#17201b" }}>Novo Lançamento Financeiro</h3>
              <button
                style={{ background: "transparent", border: "none", cursor: "pointer" }}
                onClick={() => setModalNovoLancamento(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarLancamento} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="erp-form-group">
                <label>Unidade de Negócio</label>
                <select
                  value={novoForm.unidadeNegocio}
                  onChange={(e) => setNovoForm({ ...novoForm, unidadeNegocio: e.target.value as UnidadeFiltro })}
                >
                  <option value="imobiliaria">Casa Nova Imóveis</option>
                  <option value="construtora">Construtora Casa Nova</option>
                  <option value="corban">Corban Caixa Aqui</option>
                  <option value="loteamentos">Loteamentos</option>
                </select>
              </div>

              <div className="erp-form-group">
                <label>Tipo de Lançamento</label>
                <select
                  value={novoForm.tipo}
                  onChange={(e) => setNovoForm({ ...novoForm, tipo: e.target.value as "receita" | "despesa" })}
                >
                  <option value="receita">Receita (Entrada no Caixa)</option>
                  <option value="despesa">Despesa (Saída do Caixa)</option>
                </select>
              </div>

              <div className="erp-form-group">
                <label>Descrição do Lançamento</label>
                <input
                  type="text"
                  placeholder="Ex: Pagamento Fornecedor Aço Gerdau"
                  value={novoForm.descricao}
                  onChange={(e) => setNovoForm({ ...novoForm, descricao: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="erp-form-group">
                  <label>Valor (R$)</label>
                  <input
                    type="text"
                    placeholder="Ex: 12500,00"
                    value={novoForm.valor}
                    onChange={(e) => setNovoForm({ ...novoForm, valor: e.target.value })}
                    required
                  />
                </div>
                <div className="erp-form-group">
                  <label>Data de Vencimento</label>
                  <input
                    type="date"
                    value={novoForm.dataVencimento}
                    onChange={(e) => setNovoForm({ ...novoForm, dataVencimento: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="erp-form-group">
                <label>Contraparte (Cliente / Fornecedor)</label>
                <input
                  type="text"
                  placeholder="Ex: Gerdau Tangará / Dr. Marcelo"
                  value={novoForm.contraparteNome}
                  onChange={(e) => setNovoForm({ ...novoForm, contraparteNome: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button type="button" className="erp-btn-outline" onClick={() => setModalNovoLancamento(false)}>
                  Cancelar
                </button>
                <button type="submit" className="erp-btn-primary">
                  Salvar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Baixar Título */}
      {itemBaixar && (
        <div className="erp-modal-overlay">
          <div className="erp-modal-box" style={{ maxWidth: "450px" }}>
            <h3 style={{ margin: 0, fontSize: "18px", color: "#17201b" }}>Confirmar Baixa do Título</h3>
            <p style={{ margin: "4px 0", fontSize: "14px", color: "#666" }}>
              Você está liquidando o título <strong>{itemBaixar.numero}</strong> no valor de{" "}
              <strong style={{ color: itemBaixar.tipo === "receita" ? "#16a34a" : "#dc2626" }}>
                {reais(itemBaixar.valor, true)}
              </strong>
              .
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
              <button className="erp-btn-outline" onClick={() => setItemBaixar(null)}>
                Voltar
              </button>
              <button className="erp-btn-primary" onClick={() => confirmarBaixa(itemBaixar.id)}>
                Confirmar Liquidação
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ErpIntegradoNegocios;
