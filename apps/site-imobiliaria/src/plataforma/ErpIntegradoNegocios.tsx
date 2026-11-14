import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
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
  Hammer,
  HardHat,
  Landmark,
  Layers,
  MessageSquare,
  Package,
  PieChart,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Smartphone,
  Sprout,
  TestTube,
  TrendingUp,
  Truck,
  UserCheck,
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
  | "agro"
  | "contratos"
  | "cobrancas"
  | "crediario"
  | "rh"
  | "bi"
  | "oficina"
  | "integracao";

export type UnidadeFiltro = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos" | "agro";

export function ErpIntegradoNegocios() {
  const [tabAtiva, setTabAtiva] = useState<TabErp>("visao_geral");
  const [unidade, setUnidade] = useState<UnidadeFiltro>("todos");

  // 1. Fazendas & Agro
  const [fazendas] = useState([
    {
      id: "faz-01",
      nome: "Fazenda Santa Maria & Alvorada",
      municipio: "Tangará da Serra - MT",
      areaTotal: 2450,
      areaPlantio: 1820,
      reservaLegal: 630,
      culturas: "Soja, Milho Safrinha, Pecuária",
      valorMercado: 85000000.0,
      arrendatario: "Grupo Agropecuário Krauser",
      contratoAte: "Agosto/2030",
    },
    {
      id: "faz-02",
      nome: "Gleba Rio Branco (Chácaras & Expansão)",
      municipio: "Tangará da Serra - MT",
      areaTotal: 320,
      areaPlantio: 180,
      reservaLegal: 140,
      culturas: "Loteamento de Chácaras, Pasto",
      valorMercado: 19500000.0,
      arrendatario: "Próprio (Casa Nova Participações)",
      contratoAte: "Vigente",
    },
  ]);

  const [romaneiosAgro] = useState([
    {
      id: "rom-01",
      numero: "ROM-2026-0491",
      safra: "Safra Soja 2026/2027",
      fazenda: "Fazenda Santa Maria",
      motorista: "Carlos Benitez",
      placa: "AGR-9921",
      liquidoKg: 34200,
      umidade: "12,8%",
      sacas: 564.16,
      valorTotal: 72494.56,
      status: "Armazenado",
    },
    {
      id: "rom-02",
      numero: "ROM-2026-0492",
      safra: "Milho Segunda Safra 2026",
      fazenda: "Gleba Rio Branco",
      motorista: "João Mendes",
      placa: "MT-4402",
      liquidoKg: 33100,
      umidade: "13,5%",
      sacas: 543.33,
      valorTotal: 30426.48,
      status: "Faturado",
    },
  ]);

  // 2. Contratos Jurídicos
  const [contratos] = useState([
    {
      id: "cnt-01",
      numero: "CTR-2026-0089",
      tipo: "Compra e Venda Imóvel Urbano (CA2235)",
      partes: "Roberto K. → Dr. Marcelo Vieira",
      valor: 725000.0,
      reajuste: "IPCA",
      assinatura: "Assinado (Gov.br & ICP-Brasil)",
      status: "Em Execução",
    },
    {
      id: "cnt-02",
      numero: "CTR-2026-0090",
      tipo: "Empreitada Global Construção 176,90m²",
      partes: "Dr. Marcelo → Construtora Casa Nova",
      valor: 760000.0,
      reajuste: "INCC",
      assinatura: "Assinado (Gov.br & ICP-Brasil)",
      status: "Em Execução",
    },
    {
      id: "cnt-03",
      numero: "CTR-2026-0091",
      tipo: "Arrendamento Rural Fazenda Santa Maria",
      partes: "Casa Nova Part. → Agro Krauser",
      valor: 1850000.0,
      reajuste: "Sacas de Soja",
      assinatura: "Assinado (Gov.br & ICP-Brasil)",
      status: "Vigente até 2030",
    },
  ]);

  // 3. Régua de Cobrança
  const [cobrancas] = useState([
    {
      id: "cob-01",
      devedor: "Adilson Silveira (Lote 14 Q.08 - Pq. Ipês)",
      atraso: 4,
      valorOriginal: 1300.0,
      valorAtualizado: 1326.0,
      regua: "D+3 (Aviso Amigável)",
      canais: "WhatsApp Automático + SMS",
      status: "Notificado",
    },
    {
      id: "cob-02",
      devedor: "Marcos Paulo Rezende (Aluguel Comercial Sala 02)",
      atraso: 8,
      valorOriginal: 2800.0,
      valorAtualizado: 2884.0,
      regua: "D+3 (Aviso Amigável)",
      canais: "WhatsApp + E-mail Boleto",
      status: "Notificado",
    },
  ]);

  // 4. Crediário Próprio
  const [crediarios] = useState([
    {
      id: "crd-01",
      cliente: "Dr. Marcelo Vieira",
      documento: "512.980.123-88",
      limiteTotal: 250000.0,
      limiteUtilizado: 65000.0,
      saldoLivre: 185000.0,
      score: 940,
      parcelas: "02 ativas de R$ 6.500,00",
      status: "Adimplente (Score A+)",
    },
  ]);

  // 5. Recursos Humanos & Folha
  const [colaboradores] = useState([
    {
      id: "col-01",
      matricula: "CN-0012",
      nome: "Eng. Marcos Paulo",
      cargo: "Engenheiro Civil RT",
      unidade: "Construtora",
      salarioBase: 12500.0,
      comissoes: 3500.0,
      liquido: 11550.0,
      status: "Ativo",
    },
    {
      id: "col-02",
      matricula: "CN-0015",
      nome: "Juliana Santos",
      cargo: "Consultora Imobiliária Sênior",
      unidade: "Imobiliária",
      salarioBase: 2800.0,
      comissoes: 13050.0,
      liquido: 12460.0,
      status: "Ativo",
    },
    {
      id: "col-03",
      matricula: "CN-0022",
      nome: "Mestre Odair",
      cargo: "Mestre Geral de Obras",
      unidade: "Construtora",
      salarioBase: 6500.0,
      comissoes: 1200.0,
      liquido: 5580.0,
      status: "Ativo",
    },
  ]);

  // 6. Oficina Mecânica & Frotas
  const [ordensOficina] = useState([
    {
      id: "ofi-01",
      numero: "OFI-2026-055",
      veiculo: "Caminhão Betoneira BT-01 (VW Constellation 26.280)",
      tipo: "Preventiva (Óleo 15W40, Filtros e Redutor)",
      mecanico: "Chefe Mecânico Roberto",
      valorPecas: 1850.0,
      valorTotal: 2500.0,
      status: "Liberado para Operação",
    },
    {
      id: "ofi-02",
      numero: "OFI-2026-056",
      veiculo: "Retroescavadeira Caterpillar 416F2",
      tipo: "Revisão Periódica Hidráulica",
      mecanico: "Mecânico Fernando",
      valorPecas: 2200.0,
      valorTotal: 3100.0,
      status: "Liberado para Operação",
    },
  ]);

  // 7. BI Executivo
  const [metricasBi] = useState({
    ltvMedio: 48500.0,
    cacMedio: 1250.0,
    roiMarketing: 620,
    ticketMedio: 725000.0,
    custoM2Sinapi: 2180.0,
    custoM2Realizado: 1940.0,
    inadimplencia: 1.8,
    lucratividade: 24.6,
  });

  return (
    <div className="erp-container">
      {/* Top Header */}
      <header className="erp-header">
        <div className="erp-title-group">
          <h1>
            <Landmark size={28} color="#0e6b57" />
            ERP Enterprise 360 · Ecossistema Integrado de Negócios
          </h1>
          <p>
            Plataforma Unificada: Imobiliária, Construtora, Balança 80t, Concreto, Agronegócio, Contratos, Cobrança, RH,
            BI e Oficina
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
            <option value="agro">🌾 Agronegócio & Fazendas Rurais</option>
            <option value="corban">🏦 Corban Caixa Aqui</option>
            <option value="loteamentos">📍 Loteamentos Parque dos Ipês</option>
          </select>
        </div>
      </header>

      {/* Grid de KPIs Superiores */}
      <section className="erp-kpis-grid">
        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0e6b57" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Patrimônio Rural & Fazendas</span>
            <Sprout size={18} color="#0e6b57" />
          </div>
          <div className="erp-kpi-value">{reais(104500000)}</div>
          <div className="erp-kpi-sub">2 Fazendas · 2.770 Hectares MT</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#16a34a" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Contratos Jurídicos Vigentes</span>
            <FileText size={18} color="#16a34a" />
          </div>
          <div className="erp-kpi-value">{reais(3335000)}</div>
          <div className="erp-kpi-sub">100% Assinados Gov.br/ICP</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0284c7" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Régua de Cobrança Ativa</span>
            <MessageSquare size={18} color="#0284c7" />
          </div>
          <div className="erp-kpi-value">{reais(4210)}</div>
          <div className="erp-kpi-sub">Inadimplência Baixa: 1,8%</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#7c3aed" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>ROI do Marketing (BI)</span>
            <PieChart size={18} color="#7c3aed" />
          </div>
          <div className="erp-kpi-value">+620%</div>
          <div className="erp-kpi-sub">CAC: {reais(1250)} · LTV: {reais(48500)}</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#d97706" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Folha Mensal & Equipes</span>
            <Users size={18} color="#d97706" />
          </div>
          <div className="erp-kpi-value">{reais(29590)}</div>
          <div className="erp-kpi-sub">Engenharia, Vendas e Mestres</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#dc2626" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Oficina & Frotas Próprias</span>
            <Wrench size={18} color="#dc2626" />
          </div>
          <div className="erp-kpi-value">100% Liberadas</div>
          <div className="erp-kpi-sub">Betoneiras, Caçambas e Tratores</div>
        </div>
      </section>

      {/* Menu Completo das Abas */}
      <nav className="erp-nav-tabs">
        <button
          className={`erp-tab-btn ${tabAtiva === "visao_geral" ? "active" : ""}`}
          onClick={() => setTabAtiva("visao_geral")}
        >
          <BarChart3 size={15} /> Visão Geral
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "agro" ? "active" : ""}`}
          onClick={() => setTabAtiva("agro")}
        >
          <Sprout size={15} /> Fazendas & Agro
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "contratos" ? "active" : ""}`}
          onClick={() => setTabAtiva("contratos")}
        >
          <BookOpen size={15} /> Contratos Jurídicos
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "cobrancas" ? "active" : ""}`}
          onClick={() => setTabAtiva("cobrancas")}
        >
          <MessageSquare size={15} /> Régua de Cobrança
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "crediario" ? "active" : ""}`}
          onClick={() => setTabAtiva("crediario")}
        >
          <Smartphone size={15} /> Crediário Próprio
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "rh" ? "active" : ""}`}
          onClick={() => setTabAtiva("rh")}
        >
          <UserCheck size={15} /> RH & Folha
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "bi" ? "active" : ""}`}
          onClick={() => setTabAtiva("bi")}
        >
          <PieChart size={15} /> BI & Analytics
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "oficina" ? "active" : ""}`}
          onClick={() => setTabAtiva("oficina")}
        >
          <Hammer size={15} /> Oficina Mecânica
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "razao" ? "active" : ""}`}
          onClick={() => setTabAtiva("razao")}
        >
          <Layers size={15} /> Razão Contábil
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "dre" ? "active" : ""}`}
          onClick={() => setTabAtiva("dre")}
        >
          <FileSpreadsheet size={15} /> DRE & EBITDA
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "supply_chain" ? "active" : ""}`}
          onClick={() => setTabAtiva("supply_chain")}
        >
          <Truck size={15} /> Supply Chain RFQ
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "balanca_concreto" ? "active" : ""}`}
          onClick={() => setTabAtiva("balanca_concreto")}
        >
          <Scale size={15} /> Balança 80t & Usina
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "laboratorio_nbr" ? "active" : ""}`}
          onClick={() => setTabAtiva("laboratorio_nbr")}
        >
          <TestTube size={15} /> Laboratório NBR
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "fiscal" ? "active" : ""}`}
          onClick={() => setTabAtiva("fiscal")}
        >
          <FileText size={15} /> Fiscal & NF-e
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "reforma_tributaria" ? "active" : ""}`}
          onClick={() => setTabAtiva("reforma_tributaria")}
        >
          <Zap size={15} /> Reforma Tributária
        </button>
      </nav>

      {/* ── ABA: AGRO & FAZENDAS RURAIS ── */}
      {tabAtiva === "agro" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Gestão do Agronegócio · Fazendas, Glebas & Romaneios de Grãos</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Controle de áreas rurais, safras de soja e milho, capacidade de armazenagem e contratos de arrendamento
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Novo Romaneio de Carga Agrícola Aberto!")}>
              <Plus size={18} /> Novo Romaneio
            </button>
          </div>

          <div className="erp-table-responsive" style={{ marginBottom: "28px" }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Fazenda / Gleba</th>
                  <th>Município</th>
                  <th>Área Total</th>
                  <th>Área Plantio</th>
                  <th>Culturas</th>
                  <th>Valor de Mercado Estimado</th>
                  <th>Arrendamento</th>
                </tr>
              </thead>
              <tbody>
                {fazendas.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.nome}</strong>
                    </td>
                    <td>{f.municipio}</td>
                    <td>{num(f.areaTotal)} ha</td>
                    <td style={{ color: "#16a34a", fontWeight: "700" }}>{num(f.areaPlantio)} ha</td>
                    <td>{f.culturas}</td>
                    <td style={{ fontWeight: 800, color: "#0e6b57" }}>{reais(f.valorMercado)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {f.arrendatario}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0e6b57", fontSize: "16px" }}>
            <Truck size={20} /> Romaneios de Grãos & Classificação de Carga
          </h3>
          <div className="erp-table-responsive" style={{ marginTop: "12px" }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Romaneio</th>
                  <th>Safra / Produto</th>
                  <th>Fazenda</th>
                  <th>Placa / Motorista</th>
                  <th>Peso Líquido</th>
                  <th>Umidade</th>
                  <th>Sacas (60kg)</th>
                  <th>Valor Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {romaneiosAgro.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.numero}</strong>
                    </td>
                    <td>{r.safra}</td>
                    <td>{r.fazenda}</td>
                    <td>
                      {r.placa} ({r.motorista})
                    </td>
                    <td>{num(r.liquidoKg)} kg</td>
                    <td>{r.umidade}</td>
                    <td style={{ fontWeight: "700" }}>{num(r.sacas)} sc</td>
                    <td style={{ fontWeight: 800, color: "#16a34a" }}>{reais(r.valorTotal, true)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: CONTRATOS JURÍDICOS ── */}
      {tabAtiva === "contratos" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Gestão de Contratos Jurídicos & Assinatura Eletrônica</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Minutas automatizadas, controle de cláusulas, indexadores de reajuste (INCC, IPCA, IGP-M) e integração
                com Gov.br
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Gerar Nova Minuta Contratual!")}>
              <Plus size={18} /> Novo Contrato
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº Contrato</th>
                  <th>Tipo / Objeto</th>
                  <th>Partes Contratantes</th>
                  <th>Valor Total</th>
                  <th>Reajuste</th>
                  <th>Assinatura Digital</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.numero}</strong>
                    </td>
                    <td>{c.tipo}</td>
                    <td>{c.partes}</td>
                    <td style={{ fontWeight: 800, color: "#16a34a" }}>{reais(c.valor, true)}</td>
                    <td>
                      <span className="erp-badge" style={{ background: "#e0f2fe", color: "#0369a1" }}>
                        {c.reajuste}
                      </span>
                    </td>
                    <td>
                      <span className="erp-badge autorizada">✓ {c.assinatura}</span>
                    </td>
                    <td>
                      <strong>{c.status}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: RÉGUA DE COBRANÇA ── */}
      {tabAtiva === "cobrancas" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Régua de Cobrança Automatizada Multicanal</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Disparos programados (D-5 a D+30) com link direto para pagamento Pix Copia e Cola via WhatsApp e SMS
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Disparos de Cobrança Executados!")}>
              <RefreshCw size={18} /> Executar Régua Diária
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Cliente / Devedor</th>
                  <th>Atraso</th>
                  <th>Valor Original</th>
                  <th>Valor Atualizado</th>
                  <th>Estágio da Régua</th>
                  <th>Canais Disparados</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {cobrancas.map((cob) => (
                  <tr key={cob.id}>
                    <td>
                      <strong>{cob.devedor}</strong>
                    </td>
                    <td>{cob.atraso} dias</td>
                    <td>{reais(cob.valorOriginal, true)}</td>
                    <td style={{ fontWeight: 800, color: "#dc2626" }}>{reais(cob.valorAtualizado, true)}</td>
                    <td>
                      <span className="erp-badge pendente">{cob.regua}</span>
                    </td>
                    <td>{cob.canais}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {cob.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: CREDIÁRIO PRÓPRIO ── */}
      {tabAtiva === "crediario" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Crediário Próprio & Parcelamento Direto com a Construtora</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão de limite de crédito, carnês digitais, score interno e amortizações diretas sem intermediação
                bancária
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Análise de Crédito Realizada!")}>
              <Plus size={18} /> Nova Análise de Limite
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>CPF / CNPJ</th>
                  <th>Limite Total</th>
                  <th>Limite Utilizado</th>
                  <th>Saldo Disponível</th>
                  <th>Score Interno</th>
                  <th>Carnês Ativos</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {crediarios.map((cr) => (
                  <tr key={cr.id}>
                    <td>
                      <strong>{cr.cliente}</strong>
                    </td>
                    <td>{cr.documento}</td>
                    <td>{reais(cr.limiteTotal)}</td>
                    <td style={{ color: "#dc2626" }}>{reais(cr.limiteUtilizado)}</td>
                    <td style={{ fontWeight: 800, color: "#16a34a" }}>{reais(cr.saldoLivre)}</td>
                    <td>
                      <span className="erp-badge autorizada">Score {cr.score}</span>
                    </td>
                    <td>{cr.parcelas}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {cr.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: RECURSOS HUMANOS (RH) & FOLHA ── */}
      {tabAtiva === "rh" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Recursos Humanos (RH), Folha de Pagamento & Comissões</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão de corpo técnico de engenharia, mestres de obras, comissões de corretores e encargos
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Folha de Pagamento Processada!")}>
              <Plus size={18} /> Novo Colaborador
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Nome do Colaborador</th>
                  <th>Cargo / Função</th>
                  <th>Unidade</th>
                  <th>Salário Base</th>
                  <th>Comissões</th>
                  <th>Líquido a Pagar</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {colaboradores.map((col) => (
                  <tr key={col.id}>
                    <td>
                      <strong>{col.matricula}</strong>
                    </td>
                    <td>{col.nome}</td>
                    <td>{col.cargo}</td>
                    <td>{col.unidade}</td>
                    <td>{reais(col.salarioBase, true)}</td>
                    <td style={{ color: "#16a34a", fontWeight: "700" }}>+ {reais(col.comissoes, true)}</td>
                    <td style={{ fontWeight: 800, color: "#0e6b57" }}>{reais(col.liquido, true)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {col.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: BUSINESS INTELLIGENCE (BI) & ANALYTICS ── */}
      {tabAtiva === "bi" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Business Intelligence (BI) · Indicadores Executivos & Unit Economics</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Rentabilidade por metro quadrado, eficiência comercial, CAC, LTV e taxa de conversão
              </p>
            </div>
          </div>

          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🎯 Eficiência de Aquisição (CAC & LTV)</h3>
              <p>
                - <strong>LTV Médio (Lifetime Value)</strong>: {reais(metricasBi.ltvMedio)}
                <br />- <strong>CAC Médio (Custo Aquisição)</strong>: {reais(metricasBi.cacMedio)}
                <br />- <strong>Relação LTV / CAC</strong>:{" "}
                <strong style={{ color: "#16a34a" }}>38,8x (Excelente Eficiência)</strong>
                <br />- <strong>ROI de Campanhas de Tráfego</strong>: +{metricasBi.roiMarketing}%
              </p>
            </div>

            <div className="erp-action-box">
              <h3>🏗️ Engenharia & Custo por Metro Quadrado</h3>
              <p>
                - <strong>Custo Referência SINAPI / MT</strong>: {reais(metricasBi.custoM2Sinapi)} / m²
                <br />- <strong>Custo Realizado Casa Nova</strong>:{" "}
                <strong style={{ color: "#0e6b57" }}>{reais(metricasBi.custoM2Realizado)} / m²</strong>
                <br />- <strong>Economia Média Direta</strong>: 11,0% por metro quadrado construído
                <br />- <strong>Margem Líquida Média</strong>: {metricasBi.lucratividade}%
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── ABA: OFICINA MECÂNICA & FROTAS ── */}
      {tabAtiva === "oficina" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Oficina Mecânica Própria · Manutenção de Frotas & Maquinário</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Acompanhamento de ordens de serviço mecânicas, controle de lubrificantes, pneus e peças de reposição
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Ordem de Manutenção Aberta!")}>
              <Plus size={18} /> Nova O.S. Mecânica
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº OS</th>
                  <th>Veículo / Equipamento</th>
                  <th>Serviço Executado</th>
                  <th>Mecânico Responsável</th>
                  <th>Custo Peças</th>
                  <th>Valor Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ordensOficina.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>{o.numero}</strong>
                    </td>
                    <td>
                      <strong>{o.veiculo}</strong>
                    </td>
                    <td>{o.tipo}</td>
                    <td>{o.mecanico}</td>
                    <td>{reais(o.valorPecas, true)}</td>
                    <td style={{ fontWeight: 800 }}>{reais(o.valorTotal, true)}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* DEMAIS TELAS JÁ VALIDADAS */}
      {tabAtiva === "visao_geral" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Visão Executiva Consolidada · Todas as Operações</h2>
          </div>
          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Imobiliária Casa Nova</h3>
              <p>Comissões de intermediação e locação: {reais(43500)} faturadas em novembro.</p>
            </div>
            <div className="erp-action-box">
              <h3>🏗️ Construtora & Central de Obras</h3>
              <p>Medições CEF ativas: {reais(78900)} creditadas. Obras em andamento com alocação liberada.</p>
            </div>
            <div className="erp-action-box">
              <h3>🌾 Agronegócio & Fazendas</h3>
              <p>2.770 hectares em gestão rural com safras de soja e milho e armazenagem em silos.</p>
            </div>
            <div className="erp-action-box">
              <h3>⚖️ Balança 80t & Central de Usinagem</h3>
              <p>19.200 kg de concreto e 31.100 kg de brita lavada expedidos com pesagem rodoviária.</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default ErpIntegradoNegocios;
