import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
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
  Scale,
  Search,
  ShieldCheck,
  TestTube,
  TrendingUp,
  Truck,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { num, reais } from "../lib/formato";
import "./erp-integrado.css";

export type TabErp =
  | "visao_geral"
  | "razao"
  | "pagar_receber"
  | "dre"
  | "tesouraria"
  | "conciliacao"
  | "supply_chain"
  | "suprimentos"
  | "balanca_concreto"
  | "laboratorio_nbr"
  | "fiscal"
  | "matriz_tributaria"
  | "mde_sefaz"
  | "reforma_tributaria"
  | "boletos_pix"
  | "patrimonio"
  | "propostas_os"
  | "integracao";

export type UnidadeFiltro = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos";

export function ErpIntegradoNegocios() {
  const [tabAtiva, setTabAtiva] = useState<TabErp>("visao_geral");
  const [unidade, setUnidade] = useState<UnidadeFiltro>("todos");
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "receita" | "despesa">("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "pendente" | "pago">("todos");

  // 1. Lançamentos Contábeis
  const [lancamentos, setLancamentos] = useState([
    {
      id: "lan-001",
      numero: "LAN-2026-101",
      unidadeNegocio: "imobiliaria" as UnidadeFiltro,
      centroCustoNome: "Vendas Imobiliárias",
      tipo: "receita" as const,
      categoria: "Comissões de Vendas Imobiliárias",
      descricao: "Comissão Intermediação Venda Casa Parque do Bosque (CA2235)",
      valor: 43500.0,
      dataCompetencia: "2026-11-05",
      dataVencimento: "2026-11-10",
      status: "pago" as const,
      meioPagamento: "Pix",
      contraparteNome: "Dr. Marcelo Vieira",
    },
    {
      id: "lan-002",
      numero: "LAN-2026-102",
      unidadeNegocio: "construtora" as UnidadeFiltro,
      centroCustoNome: "Obra Residencial Fabiano",
      tipo: "receita" as const,
      categoria: "Medições de Obras Habitacionais",
      descricao: "Medição 04/08 Caixa Econômica Federal - Alvenaria & Laje",
      valor: 78900.0,
      dataCompetencia: "2026-11-08",
      dataVencimento: "2026-11-12",
      status: "pago" as const,
      meioPagamento: "Repasse Caixa",
      contraparteNome: "Caixa Econômica Federal",
    },
    {
      id: "lan-003",
      numero: "LAN-2026-103",
      unidadeNegocio: "construtora" as UnidadeFiltro,
      centroCustoNome: "Obra Casa Nova 176m²",
      tipo: "despesa" as const,
      categoria: "Aço & Estrutura",
      descricao: "Compra de Aço CA-50 10mm/12mm + Telhas Termoacústicas",
      valor: 24650.0,
      dataCompetencia: "2026-11-11",
      dataVencimento: "2026-11-25",
      status: "pendente" as const,
      contraparteNome: "Comercial Gerdau Tangará",
    },
    {
      id: "lan-004",
      numero: "LAN-2026-104",
      unidadeNegocio: "construtora" as UnidadeFiltro,
      centroCustoNome: "Obra Residencial Léo Pastel",
      tipo: "despesa" as const,
      categoria: "Concretagem Usinada",
      descricao: "Concreto Usinado FCK 25 MPa c/ Bomba Lança (32 m³)",
      valor: 14720.0,
      dataCompetencia: "2026-11-06",
      dataVencimento: "2026-11-20",
      status: "pendente" as const,
      contraparteNome: "Mix Concreto Tangará Ltda",
    },
    {
      id: "lan-005",
      numero: "LAN-2026-105",
      unidadeNegocio: "corban" as UnidadeFiltro,
      centroCustoNome: "Correspondente Caixa Aqui",
      tipo: "receita" as const,
      categoria: "Repasse Financiamento",
      descricao: "Remuneração Correspondente Caixa - 3 Contratos Aprovados",
      valor: 18200.0,
      dataCompetencia: "2026-11-09",
      dataVencimento: "2026-11-15",
      status: "pago" as const,
      meioPagamento: "TED",
      contraparteNome: "Caixa Econômica Federal",
    },
    {
      id: "lan-006",
      numero: "LAN-2026-106",
      unidadeNegocio: "imobiliaria" as UnidadeFiltro,
      centroCustoNome: "Marketing & Inteligência",
      tipo: "despesa" as const,
      categoria: "Marketing & Tráfego",
      descricao: "Campanhas Meta Ads & Google Ads - Estúdio de Vídeos 3D",
      valor: 4800.0,
      dataCompetencia: "2026-11-01",
      dataVencimento: "2026-11-15",
      status: "pago" as const,
      meioPagamento: "Cartão Corporativo",
      contraparteNome: "Meta Platforms Inc.",
    },
    {
      id: "lan-007",
      numero: "LAN-2026-107",
      unidadeNegocio: "loteamentos" as UnidadeFiltro,
      centroCustoNome: "Loteamento Parque dos Ipês",
      tipo: "receita" as const,
      categoria: "Parcelamento de Lotes",
      descricao: "Recebimento Boletos Registrados - 42 Parcelas Mensais",
      valor: 54600.0,
      dataCompetencia: "2026-11-10",
      dataVencimento: "2026-11-10",
      status: "pago" as const,
      meioPagamento: "Boleto CNAB 240",
      contraparteNome: "Compradores Loteamento",
    },
    {
      id: "lan-008",
      numero: "LAN-2026-108",
      unidadeNegocio: "imobiliaria" as UnidadeFiltro,
      centroCustoNome: "Administrativo & Tributário",
      tipo: "despesa" as const,
      categoria: "Impostos Municipais",
      descricao: "Guia DAM ISSQN Mensal - Prefeitura de Tangará da Serra",
      valor: 3260.0,
      dataCompetencia: "2026-10-31",
      dataVencimento: "2026-11-20",
      status: "pendente" as const,
      contraparteNome: "Prefeitura Tangará da Serra - MT",
    },
  ]);

  // 2. Supply Chain Hub (RFQ, Cotações & 3-Way Matching)
  const [cotacoesRfq] = useState([
    {
      id: "rfq-01",
      numero: "RFQ-2026-089",
      material: "Aço CA-50 10mm e 12.5mm (12 Toneladas)",
      obraDestino: "Obra Casa Nova 176,90m² & Sobrado Europa",
      quantidade: 12000,
      unidade: "KG",
      status: "aprovada",
      alçada: "Diretoria",
      menorPreco: 7.35,
      fornecedorVencedor: "Comercial Gerdau Tangará",
      economiaSinapi: "10,8%",
    },
    {
      id: "rfq-02",
      numero: "RFQ-2026-090",
      material: "Porcelanato Retificado Portobello 84x84 (500 m²)",
      obraDestino: "Obra Casa Nova 176,90m²",
      quantidade: 500,
      unidade: "M2",
      status: "em_analise",
      alçada: "Engenharia",
      menorPreco: 124.0,
      fornecedorVencedor: "Hiperliga Acabamentos Tangará",
      economiaSinapi: "13,2%",
    },
  ]);

  const [matchings3Way] = useState([
    {
      id: "m3w-01",
      po: "PO-2026-441",
      fornecedor: "Comercial Gerdau Tangará",
      nfe: "NF-e 44192",
      valor: 24650.0,
      conferenciaFisica: true,
      divergencia: 0,
      status: "Aprovado (3-Way OK)",
    },
    {
      id: "m3w-02",
      po: "PO-2026-442",
      fornecedor: "Mix Concreto Tangará Ltda",
      nfe: "NF-e 1823",
      valor: 14720.0,
      conferenciaFisica: true,
      divergencia: 0,
      status: "Aprovado (3-Way OK)",
    },
  ]);

  // 3. Central de Concreto & Balança Rodoviária 80t
  const [pesagens] = useState([
    {
      id: "pes-01",
      ticket: "TCK-80T-1142",
      placa: "BT-01 (RRA-4E80)",
      veiculo: "Caminhão Betoneira 8x4",
      motorista: "Marcos Silveira",
      material: "Concreto Usinado FCK 30 MPa (8 m³)",
      bruto: 33480,
      tara: 14280,
      liquido: 19200,
      status: "Concluída",
    },
    {
      id: "pes-02",
      ticket: "TCK-80T-1143",
      placa: "CB-04 (QBE-8819)",
      veiculo: "Carreta Basculante 3 Eixos",
      motorista: "Geraldo Ferreira",
      material: "Brita 1 Granítica Lavada",
      bruto: 46200,
      tara: 15100,
      liquido: 31100,
      status: "Concluída",
    },
  ]);

  const [cargasBetoneira] = useState([
    {
      id: "crg-01",
      numero: "CRG-2026-088",
      placa: "BT-01 (RRA-4E80)",
      obra: "Obra Casa Nova 176,90m²",
      traco: "FCK 30 MPa - Slump 12 ± 2cm",
      volume: 8.0,
      limiteDescarga: "10:50",
      status: "Concluído",
    },
    {
      id: "crg-02",
      numero: "CRG-2026-089",
      placa: "BT-02 (RRA-4E81)",
      obra: "Residencial Léo Pastel",
      traco: "FCK 25 MPa - Slump 10 ± 2cm",
      volume: 8.0,
      limiteDescarga: "16:00",
      status: "Em Trânsito",
    },
  ]);

  // 4. Laboratório Tecnológico NBR 5739
  const [ensaios] = useState([
    {
      id: "ens-01",
      amostra: "CP-2026-0428-A",
      obra: "Obra Casa Nova 176,90m² (Radier)",
      fckProjetado: 30,
      idade: 28,
      mpaRompido: 34.8,
      status: "Aprovado (+16% acima da NBR)",
    },
    {
      id: "ens-02",
      amostra: "CP-2026-0429-B",
      obra: "Residencial Fabiano (Pilares)",
      fckProjetado: 25,
      idade: 14,
      mpaRompido: 23.4,
      status: "Aprovado (93.6% do FCK em 14d)",
    },
  ]);

  // 5. Matriz Tributária & ICMS-ST MT
  const [matrizTributaria] = useState([
    {
      id: "mat-01",
      ncm: "99831100",
      cfop: "5933",
      descricao: "Intermediação Imobiliária e Corretagem (Código 10.05)",
      cst: "41 - Não Tributada ICMS",
      iss: "5,0%",
      pisCofins: "3,65%",
      icmsSt: "Não Aplicável",
      reformaIbsCbs: "12,5% (Estimada)",
    },
    {
      id: "mat-02",
      ncm: "72142000",
      cfop: "1101",
      descricao: "Aço CA-50 em Barras para Construção Civil",
      cst: "60 - ICMS Cobrado por ST",
      iss: "Isento",
      pisCofins: "9,25%",
      icmsSt: "Sim (Regime MT)",
      reformaIbsCbs: "26,5% (Alíquota Padrão)",
    },
    {
      id: "mat-03",
      ncm: "38245000",
      cfop: "5101",
      descricao: "Concreto Usinado e Argamassa Estrutural",
      cst: "00 - Tributada Integralmente",
      iss: "Isento",
      pisCofins: "9,25%",
      icmsSt: "Diferimento MT",
      reformaIbsCbs: "26,5% (Alíquota Padrão)",
    },
  ]);

  // 6. MD-e Manifestação SEFAZ
  const [notasMde] = useState([
    {
      id: "mde-01",
      chave: "5126 1112 3456 7800 0190 5500 2000 0441 9219 8765 4321",
      emitente: "Comercial Gerdau Tangará da Serra",
      data: "11/11/2026",
      valor: 24650.0,
      status: "Confirmada Operação",
      xml: "Disponível",
    },
    {
      id: "mde-02",
      chave: "5126 1105 8192 3400 0111 5500 1000 0018 2312 3456 7890",
      emitente: "Mix Concreto Tangará Ltda",
      data: "06/11/2026",
      valor: 14720.0,
      status: "Confirmada Operação",
      xml: "Disponível",
    },
    {
      id: "mde-03",
      chave: "5126 1133 4455 6600 0188 5500 1000 0099 4112 3456 7890",
      emitente: "Distribuidora Regional Hidráulica Tigre",
      data: "12/11/2026",
      valor: 6507.5,
      status: "Ciência da Emissão",
      xml: "Baixado",
    },
  ]);

  // 7. Boletos Bancários & Pix Híbrido
  const [boletosPix] = useState([
    {
      id: "bol-01",
      numero: "2026000421",
      sacado: "Comprador Lote 14 Q.08 - Pq. Ipês",
      valor: 1300.0,
      vencimento: "20/11/2026",
      status: "Emitido",
      tipo: "Boleto + Pix Híbrido",
    },
    {
      id: "bol-02",
      numero: "2026000422",
      sacado: "Comprador Lote 05 Q.12 - Pq. Ipês",
      valor: 1300.0,
      vencimento: "20/11/2026",
      status: "Emitido",
      tipo: "Boleto + Pix Híbrido",
    },
  ]);

  // Cálculos de KPIs
  const kpis = useMemo(() => {
    let recebido = 0;
    let aReceber = 0;
    let pago = 0;
    let aPagar = 0;
    for (const item of lancamentos) {
      if (item.tipo === "receita") {
        if (item.status === "pago") recebido += item.valor;
        else aReceber += item.valor;
      } else {
        if (item.status === "pago") pago += item.valor;
        else aPagar += item.valor;
      }
    }
    return {
      recebido,
      aReceber,
      pago,
      aPagar,
      saldoCaixa: recebido - pago,
      resultadoPrevisto: recebido + aReceber - (pago + aPagar),
    };
  }, [lancamentos]);

  return (
    <div className="erp-container">
      {/* Top Header */}
      <header className="erp-header">
        <div className="erp-title-group">
          <h1>
            <Landmark size={28} color="#0e6b57" />
            ERP Enterprise 360 · Casa Nova & Negócios
          </h1>
          <p>
            Gestão integrada: Imobiliária, Construtora, Balança 80t, Central de Concreto, Corban Caixa e Loteamentos
          </p>
        </div>

        <div className="erp-business-filter">
          <Building2 size={18} color="#0e6b57" />
          <label htmlFor="unidade-select">Unidade Ativa:</label>
          <select
            id="unidade-select"
            value={unidade}
            onChange={(e) => setUnidade(e.target.value as UnidadeFiltro)}
          >
            <option value="todos">🌐 Holding Consolidada (Todas)</option>
            <option value="imobiliaria">🏡 Casa Nova Imóveis</option>
            <option value="construtora">🏗️ Construtora Casa Nova & Obras</option>
            <option value="corban">🏦 Corban Caixa Aqui</option>
            <option value="loteamentos">📍 Loteamentos Parque dos Ipês</option>
          </select>
        </div>
      </header>

      {/* Top KPI Cards */}
      <section className="erp-kpis-grid">
        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0e6b57" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Caixa Realizado</span>
            <DollarSign size={18} color="#0e6b57" />
          </div>
          <div className="erp-kpi-value">{reais(kpis.saldoCaixa, true)}</div>
          <div className="erp-kpi-sub">Recebido: {reais(kpis.recebido)}</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#16a34a" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Contas a Receber</span>
            <ArrowUpRight size={18} color="#16a34a" />
          </div>
          <div className="erp-kpi-value" style={{ color: "#16a34a" }}>
            {reais(kpis.aReceber, true)}
          </div>
          <div className="erp-kpi-sub">Comissões, Medições e Lotes</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#dc2626" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Contas a Pagar</span>
            <ArrowDownRight size={18} color="#dc2626" />
          </div>
          <div className="erp-kpi-value" style={{ color: "#dc2626" }}>
            {reais(kpis.aPagar, true)}
          </div>
          <div className="erp-kpi-sub">Gerdau, Mix Concreto e Fornecedores</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0284c7" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Balança 80t & Concreto</span>
            <Scale size={18} color="#0284c7" />
          </div>
          <div className="erp-kpi-value">50.300 kg</div>
          <div className="erp-kpi-sub">2 Pesagens · 16 m³ Despachados</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#7c3aed" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Laboratório NBR 5739</span>
            <TestTube size={18} color="#7c3aed" />
          </div>
          <div className="erp-kpi-value">34,8 MPa</div>
          <div className="erp-kpi-sub">100% Corpos de Prova Conformes</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#d97706" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Supply Chain Matching</span>
            <FileCheck size={18} color="#d97706" />
          </div>
          <div className="erp-kpi-value">3-Way 100%</div>
          <div className="erp-kpi-sub">PO x NFe x Canteiro Alinhados</div>
        </div>
      </section>

      {/* Navegação Completa das 18 Abas */}
      <nav className="erp-nav-tabs">
        <button
          className={`erp-tab-btn ${tabAtiva === "visao_geral" ? "active" : ""}`}
          onClick={() => setTabAtiva("visao_geral")}
        >
          <BarChart3 size={16} /> Visão Geral
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "razao" ? "active" : ""}`}
          onClick={() => setTabAtiva("razao")}
        >
          <Layers size={16} /> Razão Contábil
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "pagar_receber" ? "active" : ""}`}
          onClick={() => setTabAtiva("pagar_receber")}
        >
          <DollarSign size={16} /> Pagar & Receber
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "dre" ? "active" : ""}`}
          onClick={() => setTabAtiva("dre")}
        >
          <FileSpreadsheet size={16} /> DRE & EBITDA
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "tesouraria" ? "active" : ""}`}
          onClick={() => setTabAtiva("tesouraria")}
        >
          <Landmark size={16} /> Tesouraria & Cofre
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "supply_chain" ? "active" : ""}`}
          onClick={() => setTabAtiva("supply_chain")}
        >
          <Truck size={16} /> Supply Chain & RFQ
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "suprimentos" ? "active" : ""}`}
          onClick={() => setTabAtiva("suprimentos")}
        >
          <Package size={16} /> Almoxarifado Obras
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "balanca_concreto" ? "active" : ""}`}
          onClick={() => setTabAtiva("balanca_concreto")}
        >
          <Scale size={16} /> Balança 80t & Usina
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "laboratorio_nbr" ? "active" : ""}`}
          onClick={() => setTabAtiva("laboratorio_nbr")}
        >
          <TestTube size={16} /> Laboratório NBR 5739
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "fiscal" ? "active" : ""}`}
          onClick={() => setTabAtiva("fiscal")}
        >
          <FileText size={16} /> Fiscal & Notas
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "matriz_tributaria" ? "active" : ""}`}
          onClick={() => setTabAtiva("matriz_tributaria")}
        >
          <ShieldCheck size={16} /> Matriz Tributária MT
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "mde_sefaz" ? "active" : ""}`}
          onClick={() => setTabAtiva("mde_sefaz")}
        >
          <FileInput size={16} /> MD-e SEFAZ
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "reforma_tributaria" ? "active" : ""}`}
          onClick={() => setTabAtiva("reforma_tributaria")}
        >
          <Zap size={16} /> Reforma Tributária (IBS/CBS)
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "boletos_pix" ? "active" : ""}`}
          onClick={() => setTabAtiva("boletos_pix")}
        >
          <CheckCircle2 size={16} /> Boletos & Pix Híbrido
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "patrimonio" ? "active" : ""}`}
          onClick={() => setTabAtiva("patrimonio")}
        >
          <HardHat size={16} /> Máquinas & Frotas
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "propostas_os" ? "active" : ""}`}
          onClick={() => setTabAtiva("propostas_os")}
        >
          <Wrench size={16} /> Propostas & OS
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "integracao" ? "active" : ""}`}
          onClick={() => setTabAtiva("integracao")}
        >
          <Award size={16} /> Ações Integradas
        </button>
      </nav>

      {/* ── ABA: SUPPLY CHAIN & RFQ ── */}
      {tabAtiva === "supply_chain" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Supply Chain Hub · Cotações RFQ & Comparativo de Preços</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão estratégica de compras, negociação direta com usinas/distribuidores e alçadas de aprovação
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Nova Cotação RFQ Aberta!")}>
              <Plus size={18} /> Nova RFQ (Cotação)
            </button>
          </div>

          <div className="erp-table-responsive" style={{ marginBottom: "28px" }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº RFQ</th>
                  <th>Insumo Requisitado</th>
                  <th>Obra Destino</th>
                  <th>Qtd. Solicitada</th>
                  <th>Menor Preço</th>
                  <th>Fornecedor Indicado</th>
                  <th>Econ. SINAPI</th>
                  <th>Alçada</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {cotacoesRfq.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.numero}</strong>
                    </td>
                    <td>{c.material}</td>
                    <td>{c.obraDestino}</td>
                    <td>
                      {num(c.quantidade)} {c.unidade}
                    </td>
                    <td style={{ fontWeight: 800, color: "#16a34a" }}>{reais(c.menorPreco, true)}</td>
                    <td>
                      <strong>{c.fornecedorVencedor}</strong>
                    </td>
                    <td>
                      <span className="erp-badge" style={{ background: "#dcfce7", color: "#15803d" }}>
                        {c.economiaSinapi}
                      </span>
                    </td>
                    <td>{c.alçada}</td>
                    <td>
                      <span className={`erp-badge ${c.status === "aprovada" ? "autorizada" : "pendente"}`}>
                        {c.status === "aprovada" ? "✓ Aprovada Diretoria" : "Em Análise"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0e6b57", fontSize: "16px" }}>
            <FileCheck size={20} /> Conferência 3-Way Matching (PO x XML da NF-e x Canteiro)
          </h3>
          <div className="erp-table-responsive" style={{ marginTop: "12px" }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Pedido (PO)</th>
                  <th>Fornecedor</th>
                  <th>Nota Fiscal</th>
                  <th>Valor Total</th>
                  <th>Conferência Física</th>
                  <th>Divergência</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matchings3Way.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.po}</strong>
                    </td>
                    <td>{m.fornecedor}</td>
                    <td>{m.nfe}</td>
                    <td>{reais(m.valor, true)}</td>
                    <td>{m.conferenciaFisica ? "✓ Realizada no Canteiro" : "Pendente"}</td>
                    <td style={{ color: m.divergencia === 0 ? "#16a34a" : "#dc2626", fontWeight: "700" }}>
                      {m.divergencia === 0 ? "R$ 0,00 (Perfeita)" : reais(m.divergencia, true)}
                    </td>
                    <td>
                      <span className="erp-badge autorizada">{m.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: BALANÇA 80T & USINA DE CONCRETO ── */}
      {tabAtiva === "balanca_concreto" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Cockpit da Balança Rodoviária 80t & Central de Usinagem</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Pesagem de agregados, cimento a granel, controle de tara e expedição de caminhões betoneira
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Ticket de Pesagem Emitido!")}>
              <Plus size={18} /> Nova Pesagem
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px" }}>
            <div className="erp-action-box" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
              <h3>⚖️ Balança 80t · Plataforma 21m (Status: Operacional)</h3>
              <p>
                Capacidade Máxima: <strong>80.000 kg</strong> · Divisão: <strong>10 kg</strong>
                <br />
                Câmeras CFTV LPR: <strong>Ativas com Reconhecimento de Placas</strong>
                <br />
                Última calibração com aferição IPEM/INMETRO: <strong>Válida até 08/2027</strong>
              </p>
            </div>

            <div className="erp-action-box" style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}>
              <h3>🚛 Central de Despacho de Betoneiras</h3>
              <p>
                Frota Própria: <strong>4 Betoneiras 8x4 ativas</strong>
                <br />
                Volume Entregue Hoje: <strong>16,0 m³ de concreto usinado</strong>
                <br />
                Tempo médio de descarga nos canteiros: <strong>42 minutos</strong>
              </p>
            </div>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº Ticket</th>
                  <th>Placa / Veículo</th>
                  <th>Motorista</th>
                  <th>Material Pesado</th>
                  <th>Peso Bruto</th>
                  <th>Tara</th>
                  <th>Peso Líquido</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pesagens.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.ticket}</strong>
                    </td>
                    <td>
                      <strong>{p.placa}</strong>
                      <div style={{ fontSize: "12px", color: "#666" }}>{p.veiculo}</div>
                    </td>
                    <td>{p.motorista}</td>
                    <td>{p.material}</td>
                    <td>{num(p.bruto)} kg</td>
                    <td>{num(p.tara)} kg</td>
                    <td style={{ fontWeight: 800, color: "#0e6b57" }}>{num(p.liquido)} kg</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {p.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: LABORATÓRIO TECNOLÓGICO NBR 5739 ── */}
      {tabAtiva === "laboratorio_nbr" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Laboratório Tecnológico do Concreto · NBR 5739 & Slump Test</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Ensaio de compressão axial de corpos de prova (7, 14 e 28 dias) e laudos de resistência
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Novo Ensaio de Ruptura Cadastrado!")}>
              <Plus size={18} /> Registrar Ensaio
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Amostra</th>
                  <th>Canteiro de Obras</th>
                  <th>FCK Projetado</th>
                  <th>Idade do Ensaio</th>
                  <th>Resistência Obtida (MPa)</th>
                  <th>Conformidade Normativa</th>
                </tr>
              </thead>
              <tbody>
                {ensaios.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.amostra}</strong>
                    </td>
                    <td>{e.obra}</td>
                    <td>{e.fckProjetado} MPa</td>
                    <td>{e.idade} dias</td>
                    <td style={{ fontWeight: 800, color: "#16a34a", fontSize: "15px" }}>{e.mpaRompido} MPa</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {e.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: MATRIZ TRIBUTÁRIA & ICMS-ST MT ── */}
      {tabAtiva === "matriz_tributaria" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Matriz Tributária Global & Regime ICMS-ST (Mato Grosso)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Classificação fiscal de serviços e materiais por NCM, CFOP, CST e Substituição Tributária SEFAZ/MT
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Nova Regra Tributária Adicionada!")}>
              <Plus size={18} /> Nova Regra Fiscal
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>NCM</th>
                  <th>CFOP</th>
                  <th>Descrição Operacional</th>
                  <th>CST / CSOSN</th>
                  <th>ISSQN</th>
                  <th>PIS/COFINS</th>
                  <th>ICMS-ST (MT)</th>
                  <th>Reforma IBS/CBS</th>
                </tr>
              </thead>
              <tbody>
                {matrizTributaria.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.ncm}</strong>
                    </td>
                    <td>{m.cfop}</td>
                    <td>{m.descricao}</td>
                    <td>{m.cst}</td>
                    <td>{m.iss}</td>
                    <td>{m.pisCofins}</td>
                    <td>
                      <span
                        className="erp-badge"
                        style={{
                          background: m.icmsSt.includes("Sim") ? "#fef3c7" : "#e0f2fe",
                          color: m.icmsSt.includes("Sim") ? "#92400e" : "#0369a1",
                        }}
                      >
                        {m.icmsSt}
                      </span>
                    </td>
                    <td style={{ fontWeight: "700", color: "#0e6b57" }}>{m.reformaIbsCbs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: MD-E MANIFESTAÇÃO SEFAZ ── */}
      {tabAtiva === "mde_sefaz" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Manifestação Eletrônica do Destinatário (MD-e SEFAZ)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Monitoramento automático de NF-e emitidas contra o CNPJ da empresa, ciência da emissão e guarda fiscal
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Sincronização SEFAZ Realizada!")}>
              <RefreshCw size={18} /> Sincronizar SEFAZ
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Chave de Acesso NF-e</th>
                  <th>Fornecedor Emitente</th>
                  <th>Data de Emissão</th>
                  <th>Valor Total</th>
                  <th>Manifestação</th>
                  <th>XML</th>
                </tr>
              </thead>
              <tbody>
                {notasMde.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <code style={{ fontSize: "11px" }}>{n.chave}</code>
                    </td>
                    <td>
                      <strong>{n.emitente}</strong>
                    </td>
                    <td>{n.data}</td>
                    <td style={{ fontWeight: 800 }}>{reais(n.valor, true)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {n.status}</span>
                    </td>
                    <td>
                      <button className="erp-btn-outline" style={{ padding: "4px 8px", fontSize: "12px" }}>
                        <Download size={14} /> XML
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: REFORMA TRIBUTÁRIA (IBS/CBS) ── */}
      {tabAtiva === "reforma_tributaria" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Simulador da Reforma Tributária (IBS / CBS)</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Adequação e cálculo comparativo entre o regime atual (PIS, COFINS, ICMS, ISSQN) e o IVA Dual
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div className="erp-action-box" style={{ background: "#f8faf8" }}>
              <h3>🏛️ Regime Atual (Cumulativo / Não-Cumulativo)</h3>
              <p>
                - <strong>PIS/COFINS</strong>: 3,65% s/ Serviços e 9,25% s/ Mercadorias
                <br />- <strong>ISSQN</strong>: 5,0% Municipal Tangará da Serra (Imobiliária)
                <br />- <strong>ICMS</strong>: 17,0% s/ Insumos e Materiais de Construção
                <br />
                Carga tributária média consolidada: <strong>14,2% da receita bruta</strong>
              </p>
            </div>

            <div className="erp-action-box" style={{ background: "#ecfdf5", border: "1px solid #6ee7b7" }}>
              <h3>🔮 Novo IVA Dual (IBS dos Estados/Municípios + CBS Federal)</h3>
              <p>
                - <strong>CBS Federal</strong>: 8,8% (Alíquota estimada de referência)
                <br />- <strong>IBS Estadual/Municipal</strong>: 17,7% (Partilha federativa)
                <br />- <strong>Regime Especial Imobiliário / Construção</strong>: Redução prevista de 40% a 60%
                para habitação de interesse social e obras residenciais.
                <br />
                Impacto projetado: <strong>Crédito financeiro pleno s/ compras de aço, cimento e maquinário</strong>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── ABA: BOLETOS & PIX HÍBRIDO ── */}
      {tabAtiva === "boletos_pix" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Boletos Bancários Registrados & Pix Híbrido Dinâmico</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão de cobranças com QR Code Pix integrado no corpo do boleto para liquidação em tempo real
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Novo Boleto com Pix Gerado!")}>
              <Plus size={18} /> Emitir Cobrança
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nosso Número</th>
                  <th>Sacado / Comprador</th>
                  <th>Valor</th>
                  <th>Vencimento</th>
                  <th>Meio Híbrido</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {boletosPix.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.numero}</strong>
                    </td>
                    <td>{b.sacado}</td>
                    <td style={{ fontWeight: 800, color: "#16a34a" }}>{reais(b.valor, true)}</td>
                    <td>{b.vencimento}</td>
                    <td>
                      <span className="erp-badge" style={{ background: "#dcfce7", color: "#15803d" }}>
                        ✓ {b.tipo}
                      </span>
                    </td>
                    <td>
                      <span className="erp-badge pendente">{b.status}</span>
                    </td>
                    <td>
                      <button className="erp-btn-outline" style={{ padding: "4px 8px", fontSize: "12px" }}>
                        Visualizar PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── DEMAIS ABAS CONSOLIDADAS (VISÃO GERAL, RAZÃO, PAGAR, DRE, TESOURARIA, ETC.) ── */}
      {tabAtiva === "visao_geral" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Visão Executiva Consolidada · Todas as Operações</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Acompanhamento em tempo real das metas financeiras, obras, suprimentos e intermediações
              </p>
            </div>
          </div>

          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Imobiliária Casa Nova</h3>
              <p>
                Comissões de intermediação e locação: <strong>{reais(43500)}</strong> faturadas em novembro. 14 novos
                imóveis captados no acervo de Tangará da Serra.
              </p>
            </div>

            <div className="erp-action-box">
              <h3>🏗️ Construtora & Central de Obras</h3>
              <p>
                Medições CEF ativas: <strong>{reais(78900)}</strong> creditadas. Canteiros em execução: Radier da Casa
                Nova 176,90m², Residencial Fabiano e Léo Pastel.
              </p>
            </div>

            <div className="erp-action-box">
              <h3>⚖️ Balança 80t & Central de Usinagem</h3>
              <p>
                19.200 kg de concreto e 31.100 kg de brita lavada expedidos com pesagem rodoviária e rastreio LPR
                automático.
              </p>
            </div>

            <div className="erp-action-box">
              <h3>🏦 Corban Caixa Aqui</h3>
              <p>
                <strong>{reais(18200)}</strong> em remuneração de financiamentos habitacionais aprovados pela esteira
                digital.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* RAZÃO CONTÁBIL */}
      {tabAtiva === "razao" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Livro Razão Contábil Consolidado</h2>
            <button className="erp-btn-primary" onClick={() => alert("Novo Lançamento!")}>
              <Plus size={18} /> Novo Lançamento
            </button>
          </div>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Negócio / Centro de Custo</th>
                  <th>Descrição</th>
                  <th>Contraparte</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {lancamentos.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.numero}</strong>
                    </td>
                    <td>{item.centroCustoNome}</td>
                    <td>{item.descricao}</td>
                    <td>{item.contraparteNome}</td>
                    <td>{item.dataVencimento}</td>
                    <td style={{ fontWeight: 800, color: item.tipo === "receita" ? "#16a34a" : "#dc2626" }}>
                      {item.tipo === "receita" ? "+" : "-"} {reais(item.valor, true)}
                    </td>
                    <td>
                      <span className={`erp-badge ${item.status}`}>
                        {item.status === "pago" ? "✓ Pago" : "Pendente"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* DRE & EBITDA */}
      {tabAtiva === "dre" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Demonstrativo do Resultado do Exercício (DRE)</h2>
            <button
              className="erp-btn-primary"
              onClick={() => {
                alert("Download do arquivo DRE_CasaNova_Consolidada.csv concluído!");
              }}
            >
              <Download size={18} /> Exportar DRE (.CSV)
            </button>
          </div>
          <table className="erp-dre-table">
            <thead>
              <tr>
                <th>Cód.</th>
                <th>Estrutura Contábil Oficial</th>
                <th style={{ textAlign: "right" }}>Valor Consolidado (R$)</th>
                <th style={{ textAlign: "right" }}>Análise Vertical (%)</th>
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
                <td>(-) Custos Diretos de Obras / Construtora (Aço, Concreto, Insumos)</td>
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
                <td>(=) EBITDA / LAJIDA CONSOLIDADO</td>
                <td style={{ textAlign: "right" }}>{reais(kpis.resultadoPrevisto, true)}</td>
                <td style={{ textAlign: "right" }}>
                  {((kpis.resultadoPrevisto / (kpis.recebido + kpis.aReceber)) * 100).toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* TESOURARIA & COFRE */}
      {tabAtiva === "tesouraria" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Tesouraria, Cofre & Fechamento Diário</h2>
            <button className="erp-btn-primary" onClick={() => alert("Fechamento de Caixa Realizado!")}>
              <Plus size={18} /> Fechar Caixa do Dia
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div className="erp-action-box">
              <h3>🔒 Cofre Físico & Custódia de Garantias</h3>
              <p>
                Fundo Fixo Obras: <strong>{reais(2500)}</strong> em espécie
                <br />
                Garantias e Cauções de Locação: <strong>{reais(18000)}</strong> sob custódia
                <br />
                Conferência física diária: <strong>Divergência Zero (100% Auditado)</strong>
              </p>
            </div>
            <div className="erp-action-box">
              <h3>💵 Fechamento do Caixa Diário</h3>
              <p>
                Saldo Inicial: <strong>{reais(15400)}</strong>
                <br />
                Entradas Pix & Boletos: <strong>{reais(98100)}</strong>
                <br />
                Sangrias para Banco: <strong>{reais(2500)}</strong>
                <br />
                Status: <span className="erp-badge autorizada">✓ Fechado Conforme</span>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* AÇÕES INTEGRADAS */}
      {tabAtiva === "integracao" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Mesa de Fechamento Integrada aos Negócios</h2>
          </div>
          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Fechar Venda Imobiliária</h3>
              <p>
                Lança automaticamente comissões (40% imobiliária, 30% captador, 30% vendedor) e emite a minuta contratual e NFS-e.
              </p>
              <button
                className="erp-btn-primary"
                onClick={() => {
                  alert("Venda integrada com sucesso! Títulos de comissão lançados no ERP.");
                }}
              >
                Integrar Fechamento de Venda
              </button>
            </div>

            <div className="erp-action-box">
              <h3>🏗️ Faturar Medição de Obra Caixa</h3>
              <p>
                Registra laudo da CEF e credita medição no centro de custo da respectiva obra na Construtora.
              </p>
              <button
                className="erp-btn-primary"
                onClick={() => {
                  alert("Medição de Obra Caixa faturada e creditada no ERP!");
                }}
              >
                Faturar Medição de Obra
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default ErpIntegradoNegocios;
