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
  Camera,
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
  MapPin,
  MessageSquare,
  Package,
  PieChart,
  Plus,
  QrCode,
  RefreshCw,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  Sprout,
  TestTube,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Video,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { num, reais } from "../lib/formato";
import "./erp-integrado.css";

export type TabErp =
  | "visao_geral"
  | "governanca"
  | "campo"
  | "vision_ai"
  | "agro"
  | "contratos"
  | "cobrancas"
  | "crediario"
  | "rh"
  | "bi"
  | "oficina"
  | "razao"
  | "dre"
  | "supply_chain"
  | "balanca_concreto"
  | "laboratorio_nbr"
  | "fiscal"
  | "reforma_tributaria";

export type UnidadeFiltro = "todos" | "imobiliaria" | "construtora" | "corban" | "loteamentos" | "agro";

export function ErpIntegradoNegocios() {
  const [tabAtiva, setTabAtiva] = useState<TabErp>("visao_geral");
  const [unidade, setUnidade] = useState<UnidadeFiltro>("todos");

  // 1. Governança da Holding
  const [governanca] = useState({
    razaoSocial: "Casa Nova Participações & Negócios S/A",
    cnpj: "18.992.341/0001-09",
    capitalSocial: 18500000.0,
    socios: [
      { socio: "Diretoria Executiva / Fundador", participacao: "60%", funcao: "Diretor-Presidente" },
      { socio: "Sócios Investidores Regionais MT", participacao: "40%", funcao: "Conselho Consultivo" },
    ],
    dividendos: {
      exercicio: "2025/2026",
      lucroLiquido: 3420000.0,
      dividendosDistribuidos: 1881000.0,
      retencaoObras: 1539000.0,
      jcp: 420000.0,
    },
    licencas: [
      {
        orgao: "SEMA-MT",
        numero: "LAU-MT-2024/9912",
        descricao: "Licença Ambiental Única Fazendas & Usina",
        vencimento: "15/10/2028",
        status: "Vigente",
      },
      {
        orgao: "Prefeitura Tangará",
        numero: "ALV-OBR-2026/04",
        descricao: "Alvará Geral de Obras e Instalação Industrial",
        vencimento: "31/12/2027",
        status: "Vigente",
      },
      {
        orgao: "Corpo de Bombeiros",
        numero: "AVCB-TGA-2026-88",
        descricao: "Auto de Vistoria contra Incêndio",
        vencimento: "30/06/2027",
        status: "Vigente",
      },
    ],
  });

  // 2. Canhotos do App de Campo
  const [canhotos] = useState([
    {
      id: "cnh-01",
      carga: "CRG-2026-088",
      obra: "Obra Casa Nova 176,90m² (Radier)",
      motorista: "Marcos Silveira",
      placa: "BT-01 (RRA-4E80)",
      mestre: "Mestre Odair",
      horario: "13/11/2026 09:15",
      slump: "12,0 cm",
      volume: "8,0 m³",
      status: "Assinado no Celular (Georreferenciado)",
      coordenadas: "-14.6225, -57.4912",
    },
  ]);

  // 3. Câmeras Vision AI & CFTV
  const [cameras] = useState([
    {
      id: "cam-01",
      nome: "CAM-01 · Balança 80t (Totem LPR Entrada)",
      tecnologia: "Reconhecimento Óptico LPR + OCR de Placas",
      status: "Online (30 FPS)",
      deteccao: "BT-01 (RRA-4E80) - Entrada Autorizada (99,6% precisão)",
    },
    {
      id: "cam-02",
      nome: "CAM-02 · Canteiro Obra Casa Nova 176m²",
      tecnologia: "ColorVu 4K Vision AI",
      status: "Online (25 FPS)",
      deteccao: "100% dos operários com EPI (Capacete e Colete)",
    },
  ]);

  // 4. Fazendas & Agro
  const [fazendas] = useState([
    {
      id: "faz-01",
      nome: "Fazenda Santa Maria & Alvorada",
      municipio: "Tangará da Serra - MT",
      areaTotal: 2450,
      areaPlantio: 1820,
      culturas: "Soja, Milho Safrinha, Pecuária",
      valorMercado: 85000000.0,
      arrendatario: "Grupo Agropecuário Krauser",
    },
    {
      id: "faz-02",
      nome: "Gleba Rio Branco (Chácaras & Expansão)",
      municipio: "Tangará da Serra - MT",
      areaTotal: 320,
      areaPlantio: 180,
      culturas: "Loteamento de Chácaras, Pasto",
      valorMercado: 19500000.0,
      arrendatario: "Casa Nova Participações",
    },
  ]);

  return (
    <div className="erp-container">
      {/* Header Corporativo */}
      <header className="erp-header">
        <div className="erp-title-group">
          <h1>
            <Landmark size={28} color="#0e6b57" />
            ERP Enterprise Master 360 · Casa Nova & Coligadas
          </h1>
          <p>
            Controle Integrado Total: Governança, App de Campo, Vision AI, Agro, Obras, Balança 80t, Concreto,
            Contratos, RH e Fiscal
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
            <option value="agro">🌾 Agronegócio & Fazendas</option>
            <option value="corban">🏦 Corban Caixa Aqui</option>
            <option value="loteamentos">📍 Loteamentos Parque dos Ipês</option>
          </select>
        </div>
      </header>

      {/* KPIs Consolidados */}
      <section className="erp-kpis-grid">
        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0e6b57" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Capital Social da Holding</span>
            <Landmark size={18} color="#0e6b57" />
          </div>
          <div className="erp-kpi-value">{reais(governanca.capitalSocial)}</div>
          <div className="erp-kpi-sub">4 Empresas Coligadas · Tangará MT</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#16a34a" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Patrimônio sob Gestão</span>
            <Sprout size={18} color="#16a34a" />
          </div>
          <div className="erp-kpi-value">{reais(104500000)}</div>
          <div className="erp-kpi-sub">2 Fazendas · 2.770 ha MT</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#0284c7" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Canhotos Digitais</span>
            <Smartphone size={18} color="#0284c7" />
          </div>
          <div className="erp-kpi-value">100% Georreferenciados</div>
          <div className="erp-kpi-sub">Assinatura no Celular na Obra</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#7c3aed" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Vision AI & Câmeras LPR</span>
            <Video size={18} color="#7c3aed" />
          </div>
          <div className="erp-kpi-value">2 Câmeras Online</div>
          <div className="erp-kpi-sub">LPR 99,6% · Detecção de EPI</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#d97706" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Dividendos & JCP</span>
            <DollarSign size={18} color="#d97706" />
          </div>
          <div className="erp-kpi-value">{reais(governanca.dividendos.dividendosDistribuidos)}</div>
          <div className="erp-kpi-sub">Retenção Obras: {reais(governanca.dividendos.retencaoObras)}</div>
        </div>

        <div className="erp-kpi-card" style={{ "--kpi-cor": "#dc2626" } as React.CSSProperties}>
          <div className="erp-kpi-header">
            <span>Licenças SEMA / Prefeitura</span>
            <ShieldCheck size={18} color="#dc2626" />
          </div>
          <div className="erp-kpi-value">100% Regulares</div>
          <div className="erp-kpi-sub">LAU, AVCB e Alvarás Vigentes</div>
        </div>
      </section>

      {/* Menu das Abas */}
      <nav className="erp-nav-tabs">
        <button
          className={`erp-tab-btn ${tabAtiva === "visao_geral" ? "active" : ""}`}
          onClick={() => setTabAtiva("visao_geral")}
        >
          <BarChart3 size={15} /> Visão Geral
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "governanca" ? "active" : ""}`}
          onClick={() => setTabAtiva("governanca")}
        >
          <Building2 size={15} /> Holding & Governança
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "campo" ? "active" : ""}`}
          onClick={() => setTabAtiva("campo")}
        >
          <Smartphone size={15} /> App de Campo & Canhotos
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "vision_ai" ? "active" : ""}`}
          onClick={() => setTabAtiva("vision_ai")}
        >
          <Video size={15} /> Vision AI & Câmeras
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
          <CreditCardIcon size={15} /> Crediário Próprio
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
          className={`erp-tab-btn ${tabAtiva === "supply_chain" ? "active" : ""}`}
          onClick={() => setTabAtiva("supply_chain")}
        >
          <Truck size={15} /> Supply Chain RFQ
        </button>
        <button
          className={`erp-tab-btn ${tabAtiva === "balanca_concreto" ? "active" : ""}`}
          onClick={() => setTabAtiva("balanca_concreto")}
        >
          <Scale size={15} /> Balança 80t & Concreto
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

      {/* ── ABA: HOLDING & GOVERNANÇA ── */}
      {tabAtiva === "governanca" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Holding Corporativa & Governança Societária</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Gestão de participações societárias, distribuição de dividendos, Juros sobre Capital Próprio (JCP) e
                licenças
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Ata de Reunião de Sócios Gerada!")}>
              <Plus size={18} /> Nova Ata Societária
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px" }}>
            <div className="erp-action-box">
              <h3>🏛️ Quadro Societário & Capital Social</h3>
              <p>
                Razão Social: <strong>{governanca.razaoSocial}</strong>
                <br />
                CNPJ: <strong>{governanca.cnpj}</strong> · Capital Social:{" "}
                <strong style={{ color: "#0e6b57" }}>{reais(governanca.capitalSocial)}</strong>
                <br />
                {governanca.socios.map((s) => (
                  <span key={s.socio}>
                    • {s.socio}: <strong>{s.participacao}</strong> ({s.funcao})<br />
                  </span>
                ))}
              </p>
            </div>

            <div className="erp-action-box">
              <h3>💰 Distribuição de Dividendos & Reinvestimento</h3>
              <p>
                Exercício: <strong>{governanca.dividendos.exercicio}</strong>
                <br />
                Lucro Líquido Apurado: <strong>{reais(governanca.dividendos.lucroLiquido)}</strong>
                <br />
                Dividendos Distribuídos aos Sócios:{" "}
                <strong style={{ color: "#16a34a" }}>{reais(governanca.dividendos.dividendosDistribuidos)}</strong>
                <br />
                Retenção para Reinvestimento em Obras:{" "}
                <strong>{reais(governanca.dividendos.retencaoObras)}</strong>
                <br />
                JCP (Juros sobre Capital Próprio): <strong>{reais(governanca.dividendos.jcp)}</strong>
              </p>
            </div>
          </div>

          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0e6b57", fontSize: "16px" }}>
            <ShieldCheck size={20} /> Licenças Ambientais (SEMA-MT), Bombeiros e Alvarás
          </h3>
          <div className="erp-table-responsive" style={{ marginTop: "12px" }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Órgão Emissor</th>
                  <th>Nº Licença / Alvará</th>
                  <th>Objeto / Descrição</th>
                  <th>Validade</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {governanca.licencas.map((lic) => (
                  <tr key={lic.numero}>
                    <td>
                      <strong>{lic.orgao}</strong>
                    </td>
                    <td>
                      <code>{lic.numero}</code>
                    </td>
                    <td>{lic.descricao}</td>
                    <td>{lic.vencimento}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {lic.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: APP DE CAMPO & CANHOTOS DIGITAIS ── */}
      {tabAtiva === "campo" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>App de Campo & Canhotos Digitais de Entrega</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Comprovação digital de entrega de concreto e materiais com assinatura do mestre na tela e foto da
                descarga
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Link do PWA enviado para os motoristas!")}>
              <Share2 size={18} /> Compartilhar App PWA
            </button>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nº Carga</th>
                  <th>Obra de Destino</th>
                  <th>Motorista / Placa</th>
                  <th>Recebedor (Mestre de Obras)</th>
                  <th>Data/Hora Descarga</th>
                  <th>Slump Aferido</th>
                  <th>Volume</th>
                  <th>Status & Geolocalização</th>
                </tr>
              </thead>
              <tbody>
                {canhotos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.carga}</strong>
                    </td>
                    <td>{c.obra}</td>
                    <td>
                      {c.motorista} ({c.placa})
                    </td>
                    <td>
                      <strong>{c.mestre}</strong>
                    </td>
                    <td>{c.horario}</td>
                    <td>{c.slump}</td>
                    <td style={{ fontWeight: 800 }}>{c.volume}</td>
                    <td>
                      <span className="erp-badge autorizada">✓ {c.status}</span>
                      <div style={{ fontSize: "11px", color: "#666", marginTop: "2px" }}>GPS: {c.coordenadas}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── ABA: VISION AI & CÂMERAS CFTV ── */}
      {tabAtiva === "vision_ai" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <div>
              <h2>Vision AI · Monitoramento Inteligente de Obras & Balança</h2>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                Leitura automática de placas LPR, detecção de EPIs e segurança do trabalho com inteligência artificial
              </p>
            </div>
            <button className="erp-btn-primary" onClick={() => alert("Câmeras sincronizadas em tempo real!")}>
              <RefreshCw size={18} /> Sincronizar Streams
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            {cameras.map((cam) => (
              <div key={cam.id} className="erp-action-box" style={{ background: "#f8faf8" }}>
                <h3 style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span>{cam.nome}</span>
                  <span className="erp-badge autorizada" style={{ fontSize: "11px" }}>
                    ● {cam.status}
                  </span>
                </h3>
                <p>
                  Tecnologia: <strong>{cam.tecnologia}</strong>
                  <br />
                  Última Detecção IA: <strong style={{ color: "#0e6b57" }}>{cam.deteccao}</strong>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* VISÃO GERAL */}
      {tabAtiva === "visao_geral" && (
        <section className="erp-tab-content">
          <div className="erp-panel-head">
            <h2>Visão Executiva Consolidada · Todas as Operações da Holding</h2>
          </div>
          <div className="erp-actions-grid">
            <div className="erp-action-box">
              <h3>🏡 Imobiliária Casa Nova</h3>
              <p>Comissões de intermediação e locação: {reais(43500)} faturadas em novembro.</p>
            </div>
            <div className="erp-action-box">
              <h3>🏗️ Construtora & Central de Obras</h3>
              <p>Medições CEF ativas: {reais(78900)} creditadas. Radier da Casa Nova 176,90m² concluído.</p>
            </div>
            <div className="erp-action-box">
              <h3>🌾 Agronegócio & Fazendas</h3>
              <p>2.770 hectares em Tangará da Serra com contratos de arrendamento de longo prazo.</p>
            </div>
            <div className="erp-action-box">
              <h3>🏛️ Holding & Governança</h3>
              <p>Capital social de {reais(18500000)} com 100% de conformidade fiscal e ambiental.</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function CreditCardIcon(props: any) {
  return <DollarSign {...props} />;
}

export default ErpIntegradoNegocios;
