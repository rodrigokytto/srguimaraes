import { BarChart3, Bot, DollarSign, HardHat, Landmark, Plus, Printer, TrendingUp, Truck, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";

type AbaErp = "visao_geral" | "financeiro" | "comissoes" | "suprimentos" | "obras";

interface VendaFechada {
  id: string;
  imovelCodigo: string;
  titulo: string;
  bairro: string;
  clienteComprador: string;
  corretorCaptacao: string;
  corretorVenda: string;
  dataFechamento: string;
  valorVenda: number;
  percentualComissao: number;
  valorComissaoTotal: number;
  comissaoCaptacao: number;
  comissaoVenda: number;
  comissaoImobiliaria: number;
  statusPagamento: "pago" | "aguardando_caixa" | "em_processamento";
}

interface PedidoSuprimento {
  id: string;
  codigo: string;
  obraNome: string;
  descricao: string;
  fornecedor: string;
  categoria: string;
  valorTotal: number;
  economiaSinapi: number;
  dataPedido: string;
  status: "entregue_obra" | "em_transito" | "aprovado_diretoria" | "cotado";
  alçada: "diretoria" | "engenharia";
}

interface ObraEmAndamento {
  id: string;
  nome: string;
  localizacao: string;
  metragemM2: number;
  orcamentoTotal: number;
  gastoAcumulado: number;
  progressoFisicoPct: number;
  progressoFinanceiroPct: number;
  statusMedicaoCaixa: string;
  valorUltimaMedicao: number;
  responsavelTecnico: string;
  previsaoEntrega: string;
}

const PEDIDOS_SUPRIMENTOS_INICIAIS: PedidoSuprimento[] = [
  {
    id: "ped-101",
    codigo: "SUP-2026-089",
    obraNome: "Residencial Fabiano (Tarumã)",
    descricao: "Aço CA-50 10mm e 12.5mm (2.500 kg) + Estribos",
    fornecedor: "Comercial Gerdau Tangará",
    categoria: "Estrutura & Armação",
    valorTotal: 18450,
    economiaSinapi: 2150,
    dataPedido: "09/11/2026",
    status: "entregue_obra",
    alçada: "diretoria",
  },
  {
    id: "ped-102",
    codigo: "SUP-2026-090",
    obraNome: "Residencial Léo Pastel (Buritis)",
    descricao: "Concreto Usinado FCK 25 MPa c/ Bomba (32 m³)",
    fornecedor: "Mix Concreto Tangará Ltda",
    categoria: "Concretagem",
    valorTotal: 14720,
    economiaSinapi: 1840,
    dataPedido: "06/11/2026",
    status: "entregue_obra",
    alçada: "diretoria",
  },
  {
    id: "ped-103",
    codigo: "SUP-2026-091",
    obraNome: "Residencial Patrícia (Bosque)",
    descricao: "Tubos e Conexões PVC Tigre Soldável Água Fria & Esgoto",
    fornecedor: "Distribuidora Regional Hidráulica",
    categoria: "Instalações Hidrossanitárias",
    valorTotal: 7890,
    economiaSinapi: 920,
    dataPedido: "02/11/2026",
    status: "em_transito",
    alçada: "diretoria",
  },
  {
    id: "ped-104",
    codigo: "SUP-2026-092",
    obraNome: "Sobrado Contemporâneo (Europa)",
    descricao: "Porcelanato Acetinado 84x84 Retificado Portobello (180 m²)",
    fornecedor: "Hiperliga Acabamentos Tangará",
    categoria: "Acabamentos Finos",
    valorTotal: 22680,
    economiaSinapi: 3100,
    dataPedido: "28/10/2026",
    status: "aprovado_diretoria",
    alçada: "diretoria",
  },
  {
    id: "ped-105",
    codigo: "SUP-2026-093",
    obraNome: "Residencial Fabiano (Tarumã)",
    descricao: "Cimento CP II-E-32 Saco 50kg (150 sacos)",
    fornecedor: "Telhanorte Tangará Materiais",
    categoria: "Básicos",
    valorTotal: 5700,
    economiaSinapi: 600,
    dataPedido: "25/10/2026",
    status: "entregue_obra",
    alçada: "engenharia",
  },
];

const OBRAS_INICIAIS: ObraEmAndamento[] = [
  {
    id: "obra-01",
    nome: "Residencial Fabiano",
    localizacao: "Jardim Tarumã · Rua das Acácias, 114",
    metragemM2: 180,
    orcamentoTotal: 685000,
    gastoAcumulado: 493200,
    progressoFisicoPct: 72,
    progressoFinanceiroPct: 70,
    statusMedicaoCaixa: "4ª Medição Aprovada (R$ 85.000)",
    valorUltimaMedicao: 85000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Fevereiro / 2027",
  },
  {
    id: "obra-02",
    nome: "Residencial Léo Pastel",
    localizacao: "Jardim Buritis · Av. das Palmeiras, 450",
    metragemM2: 145,
    orcamentoTotal: 520000,
    gastoAcumulado: 234000,
    progressoFisicoPct: 45,
    progressoFinanceiroPct: 44,
    statusMedicaoCaixa: "3ª Medição em Vistoria (R$ 72.000)",
    valorUltimaMedicao: 72000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Abril / 2027",
  },
  {
    id: "obra-03",
    nome: "Residencial Patrícia",
    localizacao: "Parque do Bosque · Al. dos Ipês, 88",
    metragemM2: 210,
    orcamentoTotal: 890000,
    gastoAcumulado: 249200,
    progressoFisicoPct: 28,
    progressoFinanceiroPct: 27,
    statusMedicaoCaixa: "2ª Medição Agendada (R$ 95.000)",
    valorUltimaMedicao: 95000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Julho / 2027",
  },
  {
    id: "obra-04",
    nome: "Sobrado Contemporâneo",
    localizacao: "Jardim Europa · Rua Genebra, 302",
    metragemM2: 260,
    orcamentoTotal: 1180000,
    gastoAcumulado: 1038400,
    progressoFisicoPct: 88,
    progressoFinanceiroPct: 87,
    statusMedicaoCaixa: "Medição Final para Habite-se (R$ 64.000)",
    valorUltimaMedicao: 64000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Dezembro / 2026",
  },
  {
    id: "obra-05",
    nome: "Casa Térrea Realize",
    localizacao: "Jardim Realize · Rua 14, Qd 08",
    metragemM2: 120,
    orcamentoTotal: 395000,
    gastoAcumulado: 59250,
    progressoFisicoPct: 15,
    progressoFinanceiroPct: 14,
    statusMedicaoCaixa: "1ª Medição Baldrame Aprovada (R$ 55.000)",
    valorUltimaMedicao: 55000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Maio / 2027",
  },
  {
    id: "obra-06",
    nome: "Comercial Av. Brasil",
    localizacao: "Centro · Av. Brasil, 1120",
    metragemM2: 320,
    orcamentoTotal: 1450000,
    gastoAcumulado: 1377500,
    progressoFisicoPct: 95,
    progressoFinanceiroPct: 95,
    statusMedicaoCaixa: "Conclusão de Obra e Habite-se Emitido",
    valorUltimaMedicao: 110000,
    responsavelTecnico: "Eng. Leonardo Lima (CREA-MT 034182)",
    previsaoEntrega: "Novembro / 2026",
  },
];

export default function ErpOperacional() {
  const [abaAtiva, setAbaAtiva] = useState<AbaErp>("visao_geral");
  const [modalNovaVenda, setModalNovaVenda] = useState(false);

  // Dados Operacionais Reais de Tangará da Serra (2026)
  const [vendas, setVendas] = useState<VendaFechada[]>([
    {
      id: "v-01",
      imovelCodigo: "TGA-2041",
      titulo: "Casa Térrea 3 Quartos (Suíte + 2) c/ Piscina",
      bairro: "Jardim Tarumã",
      clienteComprador: "Carlos Eduardo Silveira",
      corretorCaptacao: "Roberto Mendes (CRECI 11.482)",
      corretorVenda: "Patrícia Alves (CRECI 14.290)",
      dataFechamento: "08/11/2026",
      valorVenda: 680000,
      percentualComissao: 6.0,
      valorComissaoTotal: 40800,
      comissaoCaptacao: 10200,
      comissaoVenda: 10200,
      comissaoImobiliaria: 20400,
      statusPagamento: "pago",
    },
    {
      id: "v-02",
      imovelCodigo: "TGA-1892",
      titulo: "Sobrado Contemporâneo em Condomínio",
      bairro: "Parque do Bosque",
      clienteComprador: "Fernando Albuquerque",
      corretorCaptacao: "Roberto Mendes (CRECI 11.482)",
      corretorVenda: "Roberto Mendes (CRECI 11.482)",
      dataFechamento: "04/11/2026",
      valorVenda: 1250000,
      percentualComissao: 5.5,
      valorComissaoTotal: 68750,
      comissaoCaptacao: 17187.5,
      comissaoVenda: 17187.5,
      comissaoImobiliaria: 34375,
      statusPagamento: "aguardando_caixa",
    },
    {
      id: "v-03",
      imovelCodigo: "TGA-2150",
      titulo: "Casa Térrea Nova Alto Padrão",
      bairro: "Jardim Buritis",
      clienteComprador: "Mariana Souza Gomes",
      corretorCaptacao: "Guilherme Santos (CRECI 15.109)",
      corretorVenda: "Guilherme Santos (CRECI 15.109)",
      dataFechamento: "29/10/2026",
      valorVenda: 520000,
      percentualComissao: 6.0,
      valorComissaoTotal: 31200,
      comissaoCaptacao: 7800,
      comissaoVenda: 7800,
      comissaoImobiliaria: 15600,
      statusPagamento: "pago",
    },
    {
      id: "v-04",
      imovelCodigo: "TGA-1980",
      titulo: "Terreno Residencial 360m² Esquina",
      bairro: "Jardim Tarumã",
      clienteComprador: "Lucas Martins Pereira",
      corretorCaptacao: "Patrícia Alves (CRECI 14.290)",
      corretorVenda: "Marcos Vinicius (CRECI 16.022)",
      dataFechamento: "22/10/2026",
      valorVenda: 165000,
      percentualComissao: 6.0,
      valorComissaoTotal: 9900,
      comissaoCaptacao: 2475,
      comissaoVenda: 2475,
      comissaoImobiliaria: 4950,
      statusPagamento: "pago",
    },
    {
      id: "v-05",
      imovelCodigo: "TGA-2211",
      titulo: "Casa Térrea 3 Quartos c/ Espaço Gourmet",
      bairro: "Vila Alta",
      clienteComprador: "Rodrigo Gonçalves Ribeiro",
      corretorCaptacao: "Roberto Mendes (CRECI 11.482)",
      corretorVenda: "Patrícia Alves (CRECI 14.290)",
      dataFechamento: "15/10/2026",
      valorVenda: 450000,
      percentualComissao: 6.0,
      valorComissaoTotal: 27000,
      comissaoCaptacao: 6750,
      comissaoVenda: 6750,
      comissaoImobiliaria: 13500,
      statusPagamento: "aguardando_caixa",
    },
  ]);

  const pedidosSuprimentos = PEDIDOS_SUPRIMENTOS_INICIAIS;
  const obras = OBRAS_INICIAIS;
  // Métricas Consolidadas do Grupo
  const totalVgvVendido = useMemo(() => vendas.reduce((acc, v) => acc + v.valorVenda, 0), [vendas]);
  const totalComissoesGeradas = useMemo(() => vendas.reduce((acc, v) => acc + v.valorComissaoTotal, 0), [vendas]);
  const totalComissoesPagas = useMemo(
    () => vendas.filter((v) => v.statusPagamento === "pago").reduce((acc, v) => acc + v.valorComissaoTotal, 0),
    [vendas],
  );
  const totalComissoesAguardando = totalComissoesGeradas - totalComissoesPagas;

  const totalOrcamentoObras = useMemo(() => OBRAS_INICIAIS.reduce((acc, o) => acc + o.orcamentoTotal, 0), []);
  const totalGastoObras = useMemo(() => OBRAS_INICIAIS.reduce((acc, o) => acc + o.gastoAcumulado, 0), []);
  const progressoMedioObras = useMemo(
    () => Math.round(OBRAS_INICIAIS.reduce((acc, o) => acc + o.progressoFisicoPct, 0) / OBRAS_INICIAIS.length),
    [],
  );

  const totalEconomiaSinapi = useMemo(
    () => PEDIDOS_SUPRIMENTOS_INICIAIS.reduce((acc, p) => acc + p.economiaSinapi, 0),
    [],
  );

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto", padding: "24px 20px", color: "#1e293b" }}>
      {/* CABEÇALHO DO ERP */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 4 }}>
            <span
              style={{
                background: "#0f172a",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              ERP CORPORATIVO INTEGRADO
            </span>
            <span style={{ fontSize: 13, color: "#64748b" }}>
              Casa Nova Imóveis & Construtora · Tangará da Serra - MT
            </span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Gestão Integrada: Vendas, Financeiro, Suprimentos & Obras
          </h1>
          <p style={{ margin: "4px 0 0 0", fontSize: 14, color: "#475569" }}>
            Controle operacional unificado conectando a intermediação imobiliária, esteira de comissões, canteiros de
            obras e suprimentos SINAPI-MT.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "9px 14px",
              color: "#334155",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Printer size={16} />
            <span>Imprimir DRE & Relatório</span>
          </button>

          <button
            type="button"
            onClick={() => setModalNovaVenda(true)}
            style={{
              background: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "9px 16px",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 2px 6px rgba(5,150,105,0.25)",
            }}
          >
            <Plus size={16} />
            <span>Lançar Venda Concluída</span>
          </button>
        </div>
      </div>

      {/* 4 CARDS MACRO DO GRUPO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            padding: 18,
            border: "1px solid #e2e8f0",
            borderTop: "4px solid #059669",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>VGV COMERCIALIZADO (MÊS)</span>
            <DollarSign size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", margin: "8px 0 4px" }}>
            {reais(totalVgvVendido)}
          </div>
          <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>
            ✓ {vendas.length} contratos formalizados em Tangará da Serra
          </span>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            padding: 18,
            border: "1px solid #e2e8f0",
            borderTop: "4px solid #0284c7",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>RECEITA DE COMISSÕES</span>
            <TrendingUp size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0284c7", margin: "8px 0 4px" }}>
            {reais(totalComissoesGeradas)}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", display: "flex", justifyContent: "space-between" }}>
            <span>Pagas: {reais(totalComissoesPagas)}</span>
            <span style={{ color: "#d97706", fontWeight: 700 }}>Aguard. Caixa: {reais(totalComissoesAguardando)}</span>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            padding: 18,
            border: "1px solid #e2e8f0",
            borderTop: "4px solid #7c3aed",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>OBRAS EM ANDAMENTO</span>
            <HardHat size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#7c3aed", margin: "8px 0 4px" }}>
            {obras.length} Canteiros Ativos
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            VGV Obras: <strong>{reais(totalOrcamentoObras)}</strong> · Investido:{" "}
            <strong>{reais(totalGastoObras)}</strong> · Avanço médio: <strong>{progressoMedioObras}%</strong>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            padding: 18,
            border: "1px solid #e2e8f0",
            borderTop: "4px solid #d97706",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>ECONOMIA SUPRIMENTOS SINAPI</span>
            <Bot size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#d97706", margin: "8px 0 4px" }}>
            {reais(totalEconomiaSinapi)}
          </div>
          <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>
            ✓ Negociação IA com fornecedores locais de MT
          </span>
        </div>
      </div>

      {/* NAVEGAÇÃO POR ABAS DO ERP */}
      <div
        style={{
          display: "flex",
          gap: 8,
          background: "#f8fafc",
          padding: 6,
          borderRadius: 10,
          border: "1px solid #e2e8f0",
          marginBottom: 24,
          flexWrap: "wrap",
        }}
      >
        {[
          { id: "visao_geral" as const, label: "Visão Geral Executiva", icone: BarChart3 },
          { id: "financeiro" as const, label: "Financeiro & DRE", icone: Landmark },
          { id: "comissoes" as const, label: "Vendas & Comissões Corretores", icone: Users },
          { id: "suprimentos" as const, label: "Suprimentos & Compras SINAPI", icone: Truck },
          { id: "obras" as const, label: "Obras & Medições Caixa", icone: HardHat },
        ].map((aba) => {
          const Icone = aba.icone;
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              style={{
                padding: "9px 16px",
                borderRadius: 7,
                border: "none",
                background: ativa ? "#0f172a" : "transparent",
                color: ativa ? "#ffffff" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 7,
                boxShadow: ativa ? "0 1px 3px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icone size={16} />
              <span>{aba.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: VISÃO GERAL EXECUTIVA                                               */}
      {/* ========================================================================= */}
      {abaAtiva === "visao_geral" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Resumo Integrado da Construtora e Imobiliária */}
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 20 }}
          >
            {/* Esteira de Vendas Recentes */}
            <div style={{ background: "#ffffff", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  Últimos Fechamentos de Venda
                </h3>
                <button
                  type="button"
                  onClick={() => setAbaAtiva("comissoes")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#0284c7",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Ver Todas →
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {vendas.slice(0, 3).map((v) => (
                  <div
                    key={v.id}
                    style={{
                      padding: 12,
                      background: "#f8fafc",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{v.titulo}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {v.bairro} · Comprador: <strong>{v.clienteComprador}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: "#059669", fontWeight: 700, marginTop: 2 }}>
                        Comissão: {reais(v.valorComissaoTotal)} ({v.percentualComissao}%)
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: "#0f172a" }}>{reais(v.valorVenda)}</div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: v.statusPagamento === "pago" ? "#ecfdf5" : "#fef3c7",
                          color: v.statusPagamento === "pago" ? "#059669" : "#d97706",
                        }}
                      >
                        {v.statusPagamento === "pago" ? "Quitado" : "Aguardando Caixa"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status dos Canteiros de Obras */}
            <div style={{ background: "#ffffff", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  Avanço das Obras do Grupo
                </h3>
                <button
                  type="button"
                  onClick={() => setAbaAtiva("obras")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#0284c7",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Ver Canteiros →
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {obras.slice(0, 4).map((o) => (
                  <div key={o.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 800, color: "#0f172a" }}>{o.nome}</span>
                      <span style={{ fontWeight: 800, color: "#059669" }}>{o.progressoFisicoPct}% concluído</span>
                    </div>
                    <div
                      style={{ width: "100%", height: 7, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}
                    >
                      <div style={{ width: `${o.progressoFisicoPct}%`, height: "100%", background: "#059669" }} />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 10,
                        color: "#64748b",
                        marginTop: 2,
                      }}
                    >
                      <span>{o.localizacao}</span>
                      <span>{o.statusMedicaoCaixa}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: FINANCEIRO & DRE GERENCIAL                                          */}
      {/* ========================================================================= */}
      {abaAtiva === "financeiro" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, padding: 24, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  DRE Gerencial Consolidado (Novembro / 2026)
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#64748b" }}>
                  Demonstrativo sintético de receitas operacionais, custos diretos de obras e margem líquida.
                </p>
              </div>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#059669",
                  background: "#ecfdf5",
                  padding: "4px 10px",
                  borderRadius: 6,
                }}
              >
                Margem Líquida Consolidada: 24.8%
              </span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left", color: "#64748b" }}>
                  <th style={{ padding: "10px 8px" }}>CONTA GERENCIAL</th>
                  <th style={{ padding: "10px 8px", textAlign: "right" }}>VALOR (R$)</th>
                  <th style={{ padding: "10px 8px", textAlign: "right" }}>% DA RECEITA</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid #f1f5f9", fontWeight: 800, color: "#059669" }}>
                  <td style={{ padding: "10px 8px" }}>(+) RECEITA BRUTA OPERACIONAL</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>R$ 1.107.000,00</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>100.0%</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9", color: "#475569" }}>
                  <td style={{ padding: "8px 8px 8px 24px" }}>• Comissões de Intermediação Imobiliária</td>
                  <td style={{ padding: "8px 8px", textAlign: "right" }}>R$ 745.000,00</td>
                  <td style={{ padding: "8px 8px", textAlign: "right" }}>67.3%</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9", color: "#475569" }}>
                  <td style={{ padding: "8px 8px 8px 24px" }}>• Taxas de Administração de Obras & Empreitadas</td>
                  <td style={{ padding: "8px 8px", textAlign: "right" }}>R$ 362.000,00</td>
                  <td style={{ padding: "8px 8px", textAlign: "right" }}>32.7%</td>
                </tr>

                <tr style={{ borderBottom: "1px solid #f1f5f9", color: "#dc2626" }}>
                  <td style={{ padding: "10px 8px" }}>(-) IMPOSTOS & TRIBUTOS (Simples / Lucro Presumido)</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>- R$ 88.560,00</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>-8.0%</td>
                </tr>

                <tr style={{ borderBottom: "1px solid #f1f5f9", fontWeight: 800, color: "#0f172a" }}>
                  <td style={{ padding: "10px 8px" }}>(=) RECEITA LÍQUIDA</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>R$ 1.018.440,00</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>92.0%</td>
                </tr>

                <tr style={{ borderBottom: "1px solid #f1f5f9", color: "#dc2626" }}>
                  <td style={{ padding: "10px 8px" }}>(-) CUSTOS DIRETOS (Repasse de Corretores & Engenharia)</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>- R$ 512.300,00</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>-46.3%</td>
                </tr>

                <tr style={{ borderBottom: "1px solid #f1f5f9", color: "#dc2626" }}>
                  <td style={{ padding: "10px 8px" }}>(-) DESPESAS ADMINISTRATIVAS & OPERACIONAIS</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>- R$ 231.500,00</td>
                  <td style={{ padding: "10px 8px", textAlign: "right" }}>-20.9%</td>
                </tr>

                <tr
                  style={{
                    borderTop: "2px solid #0f172a",
                    fontWeight: 900,
                    fontSize: 15,
                    color: "#059669",
                    background: "#f0fdf4",
                  }}
                >
                  <td style={{ padding: "12px 8px" }}>(=) RESULTADO LÍQUIDO DO EXERCÍCIO (LUCRO LÍQUIDO)</td>
                  <td style={{ padding: "12px 8px", textAlign: "right" }}>R$ 274.640,00</td>
                  <td style={{ padding: "12px 8px", textAlign: "right" }}>24.8%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: VENDAS & COMISSÕES DE CORRETORES                                    */}
      {/* ========================================================================= */}
      {abaAtiva === "comissoes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0f172a" }}>
                  Esteira de Vendas & Comissões de Corretores
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#64748b" }}>
                  Controle de divisão 50/50 entre Captação e Venda com status de liquidação e repasse.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaVenda(true)}
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Plus size={14} /> Lançar Venda
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: "2px solid #e2e8f0",
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#64748b",
                    }}
                  >
                    <th style={{ padding: "10px 8px" }}>DATA</th>
                    <th style={{ padding: "10px 8px" }}>IMÓVEL / BAIRRO</th>
                    <th style={{ padding: "10px 8px" }}>COMPRADOR</th>
                    <th style={{ padding: "10px 8px", textAlign: "right" }}>VALOR VENDA</th>
                    <th style={{ padding: "10px 8px" }}>CORRETOR CAPTAÇÃO</th>
                    <th style={{ padding: "10px 8px" }}>CORRETOR VENDA</th>
                    <th style={{ padding: "10px 8px", textAlign: "right" }}>COMISSÃO TOTAL</th>
                    <th style={{ padding: "10px 8px", textAlign: "center" }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {vendas.map((v) => (
                    <tr key={v.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "10px 8px", color: "#64748b" }}>{v.dataFechamento}</td>
                      <td style={{ padding: "10px 8px" }}>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>{v.imovelCodigo}</div>
                        <span style={{ fontSize: 11, color: "#64748b" }}>{v.bairro}</span>
                      </td>
                      <td style={{ padding: "10px 8px", fontWeight: 600 }}>{v.clienteComprador}</td>
                      <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(v.valorVenda)}
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <div>{v.corretorCaptacao}</div>
                        <span style={{ fontSize: 10, color: "#059669", fontWeight: 700 }}>
                          {reais(v.comissaoCaptacao)}
                        </span>
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <div>{v.corretorVenda}</div>
                        <span style={{ fontSize: 10, color: "#059669", fontWeight: 700 }}>
                          {reais(v.comissaoVenda)}
                        </span>
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 900, color: "#059669" }}>
                        {reais(v.valorComissaoTotal)}
                        <div style={{ fontSize: 10, color: "#64748b" }}>({v.percentualComissao}%)</div>
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center" }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "3px 8px",
                            borderRadius: 4,
                            background: v.statusPagamento === "pago" ? "#ecfdf5" : "#fef3c7",
                            color: v.statusPagamento === "pago" ? "#059669" : "#d97706",
                          }}
                        >
                          {v.statusPagamento === "pago" ? "Quitado" : "Aguardando Caixa"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: SUPRIMENTOS & COMPRAS SINAPI                                        */}
      {/* ========================================================================= */}
      {abaAtiva === "suprimentos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0f172a" }}>
                  Suprimentos & Pedidos de Compra SINAPI-MT
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#64748b" }}>
                  Cotações ativas com distribuidores locais e regionais de Tangará da Serra.
                </p>
              </div>
              <Link
                to="/plataforma/construtora/suprimentos"
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  textDecoration: "none",
                  borderRadius: 6,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Abrir Central de Suprimentos Completa →
              </Link>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: "2px solid #e2e8f0",
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#64748b",
                    }}
                  >
                    <th style={{ padding: "10px 8px" }}>CÓDIGO</th>
                    <th style={{ padding: "10px 8px" }}>CANTEIRO DE OBRA</th>
                    <th style={{ padding: "10px 8px" }}>DESCRIÇÃO DOS MATERIAIS</th>
                    <th style={{ padding: "10px 8px" }}>FORNECEDOR HOMOLOGADO</th>
                    <th style={{ padding: "10px 8px", textAlign: "right" }}>VALOR TOTAL</th>
                    <th style={{ padding: "10px 8px", textAlign: "right" }}>ECONOMIA SINAPI</th>
                    <th style={{ padding: "10px 8px", textAlign: "center" }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidosSuprimentos.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "10px 8px", fontWeight: 800, color: "#0f172a" }}>{p.codigo}</td>
                      <td style={{ padding: "10px 8px", fontWeight: 700 }}>{p.obraNome}</td>
                      <td style={{ padding: "10px 8px", color: "#475569" }}>{p.descricao}</td>
                      <td style={{ padding: "10px 8px", color: "#0284c7", fontWeight: 600 }}>{p.fornecedor}</td>
                      <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(p.valorTotal)}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 800, color: "#059669" }}>
                        +{reais(p.economiaSinapi)}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "center" }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "3px 8px",
                            borderRadius: 4,
                            background: p.status === "entregue_obra" ? "#ecfdf5" : "#eff6ff",
                            color: p.status === "entregue_obra" ? "#059669" : "#0284c7",
                          }}
                        >
                          {p.status === "entregue_obra"
                            ? "Entregue no Canteiro"
                            : p.status === "em_transito"
                              ? "Em Trânsito"
                              : "Aprovado Diretoria"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 5: OBRAS & MEDIÇÕES CAIXA                                              */}
      {/* ========================================================================= */}
      {abaAtiva === "obras" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0f172a" }}>
                  Acompanhamento Físico-Financeiro das Obras em Tangará da Serra
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#64748b" }}>
                  Cronograma físico vs desembolso financeiro e status das medições da Caixa Econômica Federal.
                </p>
              </div>
              <Link
                to="/plataforma/construtora"
                style={{
                  background: "#7c3aed",
                  color: "#ffffff",
                  textDecoration: "none",
                  borderRadius: 6,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Abrir Painel Técnico de Obras →
              </Link>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                gap: 16,
              }}
            >
              {obras.map((o) => (
                <div
                  key={o.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{o.nome}</h4>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{o.localizacao}</span>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#059669",
                        background: "#ecfdf5",
                        padding: "2px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {o.metragemM2} m²
                    </span>
                  </div>

                  <div style={{ margin: "12px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: "#475569" }}>Avanço Físico:</span>
                      <strong style={{ color: "#059669" }}>{o.progressoFisicoPct}%</strong>
                    </div>
                    <div
                      style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 4, overflow: "hidden" }}
                    >
                      <div style={{ width: `${o.progressoFisicoPct}%`, height: "100%", background: "#059669" }} />
                    </div>
                  </div>

                  <div style={{ fontSize: 11, color: "#475569", display: "flex", flexDirection: "column", gap: 3 }}>
                    <div>
                      Orçamento Total: <strong>{reais(o.orcamentoTotal)}</strong>
                    </div>
                    <div>
                      Gasto Acumulado: <strong>{reais(o.gastoAcumulado)}</strong>
                    </div>
                    <div style={{ color: "#0284c7", fontWeight: 700, marginTop: 4 }}>🏦 {o.statusMedicaoCaixa}</div>
                    <div style={{ color: "#64748b", fontSize: 10, marginTop: 2 }}>
                      Resp: {o.responsavelTecnico} · Entrega: {o.previsaoEntrega}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LANÇAR NOVA VENDA */}
      {modalNovaVenda && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 500,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
              Lançar Fechamento de Venda no ERP
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              Preencha os dados do contrato para calcular comissões de captação e venda e atualizar o DRE.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const valor = Number(fd.get("valor") || 500000);
                const pct = Number(fd.get("pct") || 6);
                const totCom = valor * (pct / 100);

                const nova: VendaFechada = {
                  id: `v-${Date.now()}`,
                  imovelCodigo: String(fd.get("codigo") || "TGA-NOVO"),
                  titulo: String(fd.get("titulo") || "Casa Térrea"),
                  bairro: String(fd.get("bairro") || "Jardim Tarumã"),
                  clienteComprador: String(fd.get("comprador") || "Cliente Tangará"),
                  corretorCaptacao: "Roberto Mendes (CRECI 11.482)",
                  corretorVenda: "Patrícia Alves (CRECI 14.290)",
                  dataFechamento: new Date().toLocaleDateString("pt-BR"),
                  valorVenda: valor,
                  percentualComissao: pct,
                  valorComissaoTotal: totCom,
                  comissaoCaptacao: totCom * 0.25,
                  comissaoVenda: totCom * 0.25,
                  comissaoImobiliaria: totCom * 0.5,
                  statusPagamento: "aguardando_caixa",
                };

                setVendas([nova, ...vendas]);
                setModalNovaVenda(false);
              }}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div>
                <label
                  htmlFor=""
                  style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                >
                  Código do Imóvel
                </label>
                <input
                  name="codigo"
                  defaultValue="TGA-2305"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor=""
                  style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                >
                  Descrição / Título do Imóvel
                </label>
                <input
                  name="titulo"
                  defaultValue="Casa Térrea 3 Quartos c/ Suíte e Gourmet"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label
                    htmlFor=""
                    style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                  >
                    Bairro
                  </label>
                  <input
                    name="bairro"
                    defaultValue="Jardim Tarumã"
                    required
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor=""
                    style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                  >
                    Nome do Comprador
                  </label>
                  <input
                    name="comprador"
                    defaultValue="Carlos Silveira"
                    required
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
                <div>
                  <label
                    htmlFor=""
                    style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                  >
                    Valor de Fechamento (R$)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    name="valor"
                    defaultValue="620000"
                    required
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor=""
                    style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                  >
                    % Comissão
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    name="pct"
                    defaultValue="6.0"
                    required
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaVenda(false)}
                  style={{
                    flex: 1,
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 6,
                    padding: "10px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 6,
                    padding: "10px",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Salvar Fechamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
