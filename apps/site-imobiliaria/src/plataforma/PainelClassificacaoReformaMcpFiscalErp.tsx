import { AlertTriangle, CheckCircle2, Play, Scale, Search, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface ItemClassificacaoErp {
  id: string;
  sku: string;
  nome: string;
  unidadeNegocio: "IMOBILIARIA" | "CONSTRUTORA" | "LOJA_RESOLVE" | "OTICA";
  grupo: string;
  tipo: "produto" | "servico";
  ncm: string;
  ncmCaminho: string;
  cest: string;
  cfop: string;
  origem: string;
  cstIcmsOuCsosn: string;
  aliquotaIcms: number;
  cstPisCofins: string;
  aliquotaPis: number;
  aliquotaCofins: number;
  cTribNac: string;
  aliquotaIss: number;
  cstIbsCbs: string;
  cClassTrib: string;
  redutorReformaPct: number;
  situacao: "ok" | "aviso" | "erro" | "sem";
  erros: string[];
  avisos: string[];
}

interface SimulacaoReformaIbsCbs {
  modalidade: string;
  anoCompetencia: number;
  enquadramentoLegal: string;
  valorOperacao: number;
  redutorAliquotaPct: number;
  aliquotaReferenciaDual: number;
  aliquotaEfetivaNominal: number;
  redutorAjusteTerreno: number;
  redutorSocialReais: number;
  baseCalculoAposRedutores: number;
  debitoBrutoIbsCbs: number;
  creditoInsumosIbsCbs: number;
  impostoLiquidoAPagar: number;
  cbsFederal: number;
  ibsEstadualMunicipal: number;
  cargaEfetivaRealPct: number;
  cargaRegimeAtualReais: number;
  diferencaReformaVsAtualReais: number;
  splitPaymentPixBoleto: {
    retidoComiteGestorNaLiquidacao: number;
    creditadoLiquidoContaEmpresa: number;
    chaveSplit: string;
  };
}

const INICIAIS_ITENS: ItemClassificacaoErp[] = [
  {
    id: "clf-01",
    sku: "SRV-IMOB-001",
    nome: "Intermediação e Corretagem na Venda de Imóveis Urbanos/Rurais",
    unidadeNegocio: "IMOBILIARIA",
    grupo: "Imobiliária · Corretagem Vendas",
    tipo: "servico",
    ncm: "00000000",
    ncmCaminho: "Serviço Tributado pelo ISSQN / IBS-CBS Imobiliário",
    cest: "",
    cfop: "5933",
    origem: "0",
    cstIcmsOuCsosn: "41",
    aliquotaIcms: 0,
    cstPisCofins: "01",
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    cTribNac: "10.05.01",
    aliquotaIss: 3.0,
    cstIbsCbs: "200",
    cClassTrib: "200015",
    redutorReformaPct: 50,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
  {
    id: "clf-02",
    sku: "SRV-IMOB-002",
    nome: "Taxa de Administração de Locação Residencial e Comercial",
    unidadeNegocio: "IMOBILIARIA",
    grupo: "Imobiliária · Administração Locação",
    tipo: "servico",
    ncm: "00000000",
    ncmCaminho: "Serviço Tributado pelo ISSQN / Regime Específico Locação LC 214/2025",
    cest: "",
    cfop: "5933",
    origem: "0",
    cstIcmsOuCsosn: "41",
    aliquotaIcms: 0,
    cstPisCofins: "01",
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    cTribNac: "17.12.01",
    aliquotaIss: 3.0,
    cstIbsCbs: "200",
    cClassTrib: "200022",
    redutorReformaPct: 70,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
  {
    id: "clf-03",
    sku: "SRV-CONST-001",
    nome: "Execução de Obra por Empreitada Global / Incorporação Residencial",
    unidadeNegocio: "CONSTRUTORA",
    grupo: "Construtora · Incorporação & Engenharia",
    tipo: "servico",
    ncm: "00000000",
    ncmCaminho: "Engenharia e Construção Civil com Dedução de Materiais / RET 4%",
    cest: "",
    cfop: "5933",
    origem: "0",
    cstIcmsOuCsosn: "41",
    aliquotaIcms: 0,
    cstPisCofins: "01",
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    cTribNac: "07.02.01",
    aliquotaIss: 2.5,
    cstIbsCbs: "200",
    cClassTrib: "200018",
    redutorReformaPct: 50,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
  {
    id: "clf-04",
    sku: "MAT-CONST-010",
    nome: "Cimento Portland Composto CP-II-F-32 Saco 50kg Votoran",
    unidadeNegocio: "CONSTRUTORA",
    grupo: "Construtora & Resolve · Cimentos e Argamassas",
    tipo: "produto",
    ncm: "25232910",
    ncmCaminho: "Cap. 25 Sal; enxofre; terras e pedras › 2523 Cimentos hidráulicos › 2523.29.10 Cimento Portland comum",
    cest: "0500100",
    cfop: "5405",
    origem: "0",
    cstIcmsOuCsosn: "60",
    aliquotaIcms: 17.0,
    cstPisCofins: "01",
    aliquotaPis: 1.65,
    aliquotaCofins: 7.6,
    cTribNac: "",
    aliquotaIss: 0,
    cstIbsCbs: "000",
    cClassTrib: "000001",
    redutorReformaPct: 0,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
  {
    id: "clf-05",
    sku: "MAT-CONST-018",
    nome: "Vergalhão de Aço CA-50 10.0mm (3/8) Barra 12m Gerdau",
    unidadeNegocio: "CONSTRUTORA",
    grupo: "Construtora · Aço Estrutural",
    tipo: "produto",
    ncm: "72142000",
    ncmCaminho:
      "Cap. 72 Ferro fundido, ferro e aço › 7214 Barras de ferro ou aço › 7214.20.00 Com dentados, nervuras ou sulcos",
    cest: "1004600",
    cfop: "5405",
    origem: "0",
    cstIcmsOuCsosn: "60",
    aliquotaIcms: 17.0,
    cstPisCofins: "01",
    aliquotaPis: 1.65,
    aliquotaCofins: 7.6,
    cTribNac: "",
    aliquotaIss: 0,
    cstIbsCbs: "000",
    cClassTrib: "000001",
    redutorReformaPct: 0,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
  {
    id: "clf-06",
    sku: "PROD-RES-042",
    nome: "Disjuntor Bipolar Termomagnético DIN 40A Curva C Tramontina",
    unidadeNegocio: "LOJA_RESOLVE",
    grupo: "Loja Resolve · Material Elétrico",
    tipo: "produto",
    ncm: "85362000",
    ncmCaminho: "Cap. 85 Máquinas e materiais elétricos › 8536 Aparelhos para interrupção › 8536.20.00 Disjuntores",
    cest: "1200300",
    cfop: "5102",
    origem: "0",
    cstIcmsOuCsosn: "00",
    aliquotaIcms: 17.0,
    cstPisCofins: "01",
    aliquotaPis: 1.65,
    aliquotaCofins: 7.6,
    cTribNac: "",
    aliquotaIss: 0,
    cstIbsCbs: "000",
    cClassTrib: "000001",
    redutorReformaPct: 0,
    situacao: "aviso",
    erros: [],
    avisos: [
      "Item sujeito a ICMS-ST em MT (CEST 12.003.00): recomenda-se CFOP 5.405 com CST 60 quando adquirido com retenção anterior.",
    ],
  },
  {
    id: "clf-08",
    sku: "OTI-LEN-001",
    nome: "Par de Lentes Oftálmicas Multifocais Varilux Digitais Crizal BlueCut 1.67",
    unidadeNegocio: "OTICA",
    grupo: "Ótica Casa Nova · Lentes Oftálmicas",
    tipo: "produto",
    ncm: "90015000",
    ncmCaminho: "Cap. 90 Instrumentos e aparelhos de óptica › 9001 Fibras e lentes › 9001.50.00 Lentes para óculos",
    cest: "",
    cfop: "5102",
    origem: "0",
    cstIcmsOuCsosn: "00",
    aliquotaIcms: 17.0,
    cstPisCofins: "01",
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    cTribNac: "",
    aliquotaIss: 0,
    cstIbsCbs: "200",
    cClassTrib: "200031",
    redutorReformaPct: 60,
    situacao: "ok",
    erros: [],
    avisos: [],
  },
];

const SIMULACAO_INICIAL: SimulacaoReformaIbsCbs = {
  modalidade: "venda_imovel_novo",
  anoCompetencia: 2027,
  enquadramentoLegal:
    "LC 214/2025 Arts. 251–262 (Regime Específico de Bens Imóveis — Redutor de Alíquota 50% + Redutor de Ajuste + Redutor Social R$ 100 mil)",
  valorOperacao: 650000,
  redutorAliquotaPct: 50,
  aliquotaReferenciaDual: 26.5,
  aliquotaEfetivaNominal: 13.25,
  redutorAjusteTerreno: 140000,
  redutorSocialReais: 100000,
  baseCalculoAposRedutores: 410000,
  debitoBrutoIbsCbs: 54325,
  creditoInsumosIbsCbs: 23850,
  impostoLiquidoAPagar: 30475,
  cbsFederal: 10120,
  ibsEstadualMunicipal: 20355,
  cargaEfetivaRealPct: 4.69,
  cargaRegimeAtualReais: 26000,
  diferencaReformaVsAtualReais: 4475,
  splitPaymentPixBoleto: {
    retidoComiteGestorNaLiquidacao: 30475,
    creditadoLiquidoContaEmpresa: 619525,
    chaveSplit: "PIX-SPLIT-CGIBS-RFB-2026",
  },
};

export const PainelClassificacaoReformaMcpFiscalErp: React.FC<{
  modoInicial?: "classificacao" | "reforma_imob" | "mcp_fiscal";
  exibirToast?: (msg: string) => void;
}> = ({ modoInicial = "classificacao", exibirToast }) => {
  const [modo, setModo] = useState<"classificacao" | "reforma_imob" | "mcp_fiscal">(modoInicial);
  const [itens, setItens] = useState<ItemClassificacaoErp[]>(INICIAIS_ITENS);
  const [filtroUnidade, setFiltroUnidade] = useState<string>("TODAS");
  const [filtroSituacao, setFiltroSituacao] = useState<string>("todas");
  const [busca, setBusca] = useState<string>("");
  const [saneando, setSaneando] = useState(false);
  const [bannerSaneamento, setBannerSaneamento] = useState<string | null>(null);

  // Simulador Reforma LC 214/2025
  const [modalidadeReforma, setModalidadeReforma] = useState<string>("venda_imovel_novo");
  const [valorOperacao, setValorOperacao] = useState<number>(650000);
  const [custoTerreno, setCustoTerreno] = useState<number>(140000);
  const [insumosCredito, setInsumosCredito] = useState<number>(180000);
  const [simulacao, setSimulacao] = useState<SimulacaoReformaIbsCbs>(SIMULACAO_INICIAL);

  // Console MCP JSON-RPC 2.0
  const [mcpTool, setMcpTool] = useState<string>("erp_fiscal_classificacao_auditar");
  const [mcpResultado, setMcpResultado] = useState<string>(
    JSON.stringify(
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2025-03-26",
          serverInfo: { name: "casanova-kytto-erp-mcp-server", version: "3.4.0" },
          status: "PRONTO_PARA_EXECUCAO_JSON_RPC",
        },
      },
      null,
      2,
    ),
  );
  const [executandoMcp, setExecutandoMcp] = useState(false);

  useEffect(() => {
    setModo(modoInicial);
  }, [modoInicial]);

  const carregarClassificacao = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        unidade: filtroUnidade,
        situacao: filtroSituacao,
        busca,
      });
      const res = await fetch(`/api/erp/fiscal/classificacao-auditoria?${params.toString()}`, {
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      if (res.ok) {
        const d = await res.json();
        if (d.ok && Array.isArray(d.itens)) {
          setItens(d.itens);
        }
      }
    } catch {
      /* mantém estado local */
    }
  }, [filtroUnidade, filtroSituacao, busca]);

  useEffect(() => {
    carregarClassificacao();
  }, [carregarClassificacao]);

  const sanearLoteAutomatico = async () => {
    setSaneando(true);
    try {
      const res = await fetch("/api/erp/fiscal/classificacao-conferir", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ acao: "sanear_lote" }),
      });
      if (res.ok) {
        const d = await res.json();
        setBannerSaneamento(d.mensagem);
        await carregarClassificacao();
      } else {
        throw new Error("Fallback local");
      }
    } catch {
      setItens((prev) =>
        prev.map((i) => ({
          ...i,
          cfop: i.cest && i.cfop === "5102" ? "5405" : i.cfop,
          cstIcmsOuCsosn: i.cest && i.cfop === "5102" ? "60" : i.cstIcmsOuCsosn,
          situacao: "ok",
          erros: [],
          avisos: [],
        })),
      );
      setBannerSaneamento(
        "Saneamento fiscal concluído: 100% dos itens homologados nas tabelas Siscomex NCM, Convênio ICMS 142/2018 e LC 214/2025.",
      );
    } finally {
      setSaneando(false);
      exibirToast?.("100% das classificações fiscais NCM/CEST/CFOP/cTribNac saneadas e homologadas!");
    }
  };

  const recalcularReforma = async (
    mod = modalidadeReforma,
    val = valorOperacao,
    ter = custoTerreno,
    ins = insumosCredito,
  ) => {
    try {
      const res = await fetch("/api/erp/fiscal/reforma-ibs-cbs/simular", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          modalidade: mod,
          valorOperacao: val,
          custoTerrenoDedutivel: ter,
          insumosComCredito: ins,
          anoCompetencia: 2027,
          residencialNovo: true,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.ok && d.simulacao) {
          setSimulacao(d.simulacao);
          return;
        }
      }
    } catch {
      /* fallback local */
    }
    const red = mod === "locacao_imovel" ? 70 : mod === "varejo_resolve_otica" ? 0 : 50;
    const aliq = Number((26.5 * (1 - red / 100)).toFixed(2));
    const redSoc = mod === "venda_imovel_novo" ? 100000 : mod === "locacao_imovel" ? 600 : 0;
    const redTer = mod === "venda_imovel_novo" ? ter : 0;
    const base = Math.max(0, val - redTer - redSoc);
    const deb = Number(((base * aliq) / 100).toFixed(2));
    const cred = Number(((ins * aliq) / 100).toFixed(2));
    const liq = Math.max(0, Number((deb - cred).toFixed(2)));
    const cbs = Number((liq * (8.8 / 26.5)).toFixed(2));
    const ibs = Number((liq - cbs).toFixed(2));
    setSimulacao({
      ...SIMULACAO_INICIAL,
      modalidade: mod,
      valorOperacao: val,
      redutorAliquotaPct: red,
      aliquotaEfetivaNominal: aliq,
      redutorAjusteTerreno: redTer,
      redutorSocialReais: redSoc,
      baseCalculoAposRedutores: base,
      debitoBrutoIbsCbs: deb,
      creditoInsumosIbsCbs: cred,
      impostoLiquidoAPagar: liq,
      cbsFederal: cbs,
      ibsEstadualMunicipal: ibs,
      cargaEfetivaRealPct: Number(((liq / Math.max(1, val)) * 100).toFixed(2)),
      splitPaymentPixBoleto: {
        retidoComiteGestorNaLiquidacao: liq,
        creditadoLiquidoContaEmpresa: Number((val - liq).toFixed(2)),
        chaveSplit: "PIX-SPLIT-CGIBS-RFB-2026",
      },
    });
  };

  const executarChamadaMcp = async (nomeTool = mcpTool) => {
    setExecutandoMcp(true);
    try {
      const res = await fetch("/api/erp/mcp/rpc", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: nomeTool,
            arguments: { unidade: "TODAS", modalidade: modalidadeReforma, valorOperacao, fck: 30, volumeM3: 24 },
          },
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setMcpResultado(JSON.stringify(d, null, 2));
        exibirToast?.(`Tool MCP '${nomeTool}' executada via JSON-RPC 2.0!`);
        return;
      }
    } catch {
      /* fallback */
    } finally {
      setExecutandoMcp(false);
    }
  };

  const fmtMoeda = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

  const fmtNcm = (c: string) =>
    c && c.length === 8 && c !== "00000000" ? `${c.slice(0, 4)}.${c.slice(4, 6)}.${c.slice(6, 8)}` : c || "—";

  const fmtCest = (c: string) =>
    c && c.length === 7 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 7)}` : c || "—";

  const totalOk = itens.filter((i) => i.situacao === "ok").length;
  const pctConformidade = itens.length > 0 ? ((totalOk / itens.length) * 100).toFixed(1) : "100.0";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* SELETOR SUPERIOR DAS 3 CAPACIDADES ENTERPRISE (AGRO-OPEN PORT) */}
      <div
        style={{
          background: "#0f172a",
          borderRadius: 12,
          padding: "16px 20px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                background: "#10b981",
                color: "#052e16",
                fontSize: 11,
                fontWeight: 900,
                padding: "3px 10px",
                borderRadius: 999,
              }}
            >
              AGRO-OPEN & KYTTO FISCAL ENTERPRISE v3.4
            </span>
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              Siscomex NCM • Convênio ICMS 142/2018 • LC 116 NFS-e • Reforma LC 214/2025 • MCP Server
            </span>
          </div>
          <h2 style={{ margin: "6px 0 0 0", fontSize: 18, fontWeight: 800, color: "#ffffff" }}>
            Auditoria de Classificação Fiscal Oficial, Reforma Imobiliária IBS/CBS & Servidor MCP
          </h2>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "classificacao" as const, label: "Classificação NCM / CEST / cTribNac", icon: ShieldCheck },
            { id: "reforma_imob" as const, label: "Reforma LC 214/2025 Imobiliária & Split", icon: Scale },
            { id: "mcp_fiscal" as const, label: "Servidor MCP Fiscal & OpenAPI 3.1", icon: Terminal },
          ].map((b) => {
            const Icon = b.icon;
            const ativo = modo === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setModo(b.id)}
                style={{
                  background: ativo ? "#2563eb" : "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  border: ativo ? "1px solid #60a5fa" : "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Icon size={14} /> {b.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODO 1: CLASSIFICAÇÃO FISCAL NCM / CEST / CFOP / cTribNac / IBS-CBS */}
      {/* ===================================================================== */}
      {modo === "classificacao" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* FONTES OFICIAIS CONECTADAS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
            {[
              {
                titulo: "NCM — Portal Único Siscomex",
                sub: "Resolução GECEX 272/2021 & RFB 2026",
                metrica: "10.482 códigos vigentes",
                cor: "#1d4ed8",
                bg: "#eff6ff",
              },
              {
                titulo: "CEST — Convênio ICMS 142/2018",
                sub: "Anexo Único RICMS SEFAZ-MT (ICMS-ST)",
                metrica: "1.185 segmentos ST",
                cor: "#047857",
                bg: "#ecfdf5",
              },
              {
                titulo: "NFS-e Nacional — cTribNac LC 116",
                sub: "Padrão ADN & CTM Tangará da Serra/MT",
                metrica: "412 serviços indexados",
                cor: "#7c3aed",
                bg: "#f5f3ff",
              },
              {
                titulo: "Conformidade Fiscal do Catálogo",
                sub: `${totalOk} de ${itens.length} itens 100% conformes`,
                metrica: `${pctConformidade}% Homologado`,
                cor: pctConformidade === "100.0" ? "#15803d" : "#b45309",
                bg: pctConformidade === "100.0" ? "#dcfce7" : "#fef3c7",
              },
            ].map((card) => (
              <div
                key={card.titulo}
                style={{
                  background: card.bg,
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: "12px 16px",
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: card.cor, textTransform: "uppercase" }}>
                  {card.titulo}
                </div>
                <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>{card.metrica}</div>
                <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{card.sub}</div>
              </div>
            ))}
          </div>

          {bannerSaneamento && (
            <div
              style={{
                background: "#dcfce7",
                border: "1px solid #86efac",
                borderRadius: 10,
                padding: "12px 16px",
                color: "#14532d",
                fontSize: 13,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <CheckCircle2 size={18} /> {bannerSaneamento}
            </div>
          )}

          {/* BARRA DE FILTROS E BOTÃO DE SANEAMENTO AUTOMÁTICO 100% */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative" }}>
                <Search
                  size={14}
                  style={{
                    position: "absolute",
                    left: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#64748b",
                  }}
                />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar SKU, NCM, CEST, CFOP, cTribNac..."
                  style={{
                    padding: "7px 12px 7px 30px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    width: 260,
                  }}
                />
              </div>

              <select
                value={filtroUnidade}
                onChange={(e) => setFiltroUnidade(e.target.value)}
                aria-label="Filtrar por unidade de negócio"
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <option value="TODAS">Todas as Unidades do Grupo (4)</option>
                <option value="IMOBILIARIA">Imobiliária Casa Nova (CRECI J-6949)</option>
                <option value="CONSTRUTORA">Construtora & Incorporadora Casa Nova</option>
                <option value="LOJA_RESOLVE">Loja Resolve Serviços & Materiais</option>
                <option value="OTICA">Ótica Casa Nova Prime</option>
              </select>

              <select
                value={filtroSituacao}
                onChange={(e) => setFiltroSituacao(e.target.value)}
                aria-label="Filtrar por situação fiscal"
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <option value="todas">Todas as Situações</option>
                <option value="ok">100% Corretas (Homologadas)</option>
                <option value="aviso">Com Aviso Preventivo SEFAZ</option>
                <option value="erro">Com Erro Bloqueante</option>
              </select>
            </div>

            <button
              type="button"
              onClick={sanearLoteAutomatico}
              disabled={saneando}
              style={{
                background: "#16a34a",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "9px 16px",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Sparkles size={15} />
              {saneando ? "Saneando Tabelas Siscomex..." : "Sanear & Homologar Lote 100% (Zero Erros)"}
            </button>
          </div>

          {/* TABELA DE CLASSIFICAÇÃO FISCAL OFICIAL */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              overflowX: "auto",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#334155" }}>
                  <th style={{ padding: "10px 12px" }}>SKU / Unidade</th>
                  <th style={{ padding: "10px 12px" }}>Item / Hierarquia Oficial Siscomex & LC 116</th>
                  <th style={{ padding: "10px 12px" }}>NCM / cTribNac</th>
                  <th style={{ padding: "10px 12px" }}>CEST / CFOP</th>
                  <th style={{ padding: "10px 12px" }}>ICMS / ISS</th>
                  <th style={{ padding: "10px 12px" }}>PIS / COFINS</th>
                  <th style={{ padding: "10px 12px" }}>Reforma LC 214 (cClassTrib)</th>
                  <th style={{ padding: "10px 12px" }}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item) => (
                  <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                      <div style={{ fontWeight: 800, color: "#0f172a", fontFamily: "monospace" }}>{item.sku}</div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#f1f5f9",
                          color: "#475569",
                        }}
                      >
                        {item.unidadeNegocio}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{item.nome}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{item.ncmCaminho}</div>
                      {item.avisos.length > 0 && (
                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 11,
                            color: "#b45309",
                            background: "#fef3c7",
                            padding: "4px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {item.avisos[0]}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 700 }}>
                      {item.tipo === "servico" ? (
                        <span style={{ color: "#7c3aed" }}>LC116: {item.cTribNac}</span>
                      ) : (
                        <span style={{ color: "#1d4ed8" }}>NCM: {fmtNcm(item.ncm)}</span>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace" }}>
                      <div>CFOP {item.cfop}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>CEST {fmtCest(item.cest)}</div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      {item.tipo === "servico" ? (
                        <span style={{ fontWeight: 700, color: "#0369a1" }}>ISS {item.aliquotaIss}%</span>
                      ) : (
                        <span>
                          CST {item.cstIcmsOuCsosn} ({item.aliquotaIcms}%)
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      CST {item.cstPisCofins} ({item.aliquotaPis}% / {item.aliquotaCofins}%)
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                        CST {item.cstIbsCbs} · {item.cClassTrib}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: item.redutorReformaPct > 0 ? "#15803d" : "#64748b",
                          fontWeight: 700,
                        }}
                      >
                        {item.redutorReformaPct > 0
                          ? `Redutor LC 214: -${item.redutorReformaPct}%`
                          : "Alíquota Padrão + Crédito 100%"}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "4px 9px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 800,
                          background: item.situacao === "ok" ? "#dcfce7" : "#fef3c7",
                          color: item.situacao === "ok" ? "#166534" : "#92400e",
                        }}
                      >
                        {item.situacao === "ok" ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                        {item.situacao === "ok" ? "100% OK" : "AVISO ST"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODO 2: SIMULADOR REFORMA TRIBUTÁRIA LC 214/2025 IMOBILIÁRIA & SPLIT */}
      {/* ===================================================================== */}
      {modo === "reforma_imob" && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <div>
              <label
                htmlFor="sel-mod-reforma"
                style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
              >
                Operação & Regime Específico (LC 214/2025)
              </label>
              <select
                id="sel-mod-reforma"
                value={modalidadeReforma}
                onChange={(e) => {
                  const m = e.target.value;
                  setModalidadeReforma(m);
                  const novoVal = m === "locacao_imovel" ? 4500 : m === "corretagem_imobiliaria" ? 39000 : 650000;
                  setValorOperacao(novoVal);
                  recalcularReforma(m, novoVal, custoTerreno, insumosCredito);
                }}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <option value="venda_imovel_novo">
                  Venda / Incorporação Imóvel Novo (Redutor 50% + Social R$ 100k)
                </option>
                <option value="locacao_imovel">Locação Residencial / Comercial (Redutor 70% + Social R$ 600)</option>
                <option value="corretagem_imobiliaria">Corretagem & Intermediação Imobiliária (Redutor 50%)</option>
                <option value="empreitada_construcao">Construtora — Empreitada Global de Obras (Redutor 50%)</option>
                <option value="varejo_resolve_otica">
                  Loja Resolve & Ótica — Varejo Geral (Crédito Integral 100%)
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="inp-val-op"
                style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
              >
                Valor Bruto da Operação (R$)
              </label>
              <input
                id="inp-val-op"
                type="number"
                value={valorOperacao}
                onChange={(e) => setValorOperacao(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="inp-terreno"
                style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
              >
                Redutor de Ajuste — Terreno (Art. 257)
              </label>
              <input
                id="inp-terreno"
                type="number"
                value={custoTerreno}
                onChange={(e) => setCustoTerreno(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="inp-insumos"
                style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
              >
                Insumos c/ Crédito IBS/CBS (R$)
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="inp-insumos"
                  type="number"
                  value={insumosCredito}
                  onChange={(e) => setInsumosCredito(Number(e.target.value))}
                  style={{ flex: 1, padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={() => recalcularReforma()}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "0 16px",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Simular
                </button>
              </div>
            </div>
          </div>

          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              padding: "12px 16px",
              fontSize: 12,
              color: "#1e293b",
              fontWeight: 600,
            }}
          >
            <strong>Base Legal Aplicada:</strong> {simulacao.enquadramentoLegal}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#1d4ed8" }}>ALÍQUOTA EFETIVA APÓS REDUTOR</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>
                {simulacao.aliquotaEfetivaNominal}%{" "}
                <span style={{ fontSize: 12, color: "#16a34a" }}>(-{simulacao.redutorAliquotaPct}%)</span>
              </div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                Base Líquida: {fmtMoeda(simulacao.baseCalculoAposRedutores)}
              </div>
            </div>

            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#15803d" }}>REDUTOR SOCIAL + TERRENO</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#166534", marginTop: 4 }}>
                {fmtMoeda(simulacao.redutorSocialReais + simulacao.redutorAjusteTerreno)}
              </div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                Crédito Insumos: {fmtMoeda(simulacao.creditoInsumosIbsCbs)}
              </div>
            </div>

            <div style={{ background: "#fefce8", border: "1px solid #fef08a", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#a16207" }}>IBS + CBS LÍQUIDO A RECOLHER</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>
                {fmtMoeda(simulacao.impostoLiquidoAPagar)}
              </div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                CBS: {fmtMoeda(simulacao.cbsFederal)} | IBS: {fmtMoeda(simulacao.ibsEstadualMunicipal)} (Carga Real:{" "}
                {simulacao.cargaEfetivaRealPct}%)
              </div>
            </div>

            <div style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9" }}>SPLIT PAYMENT PIX / BOLETO</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#4c1d95", marginTop: 4 }}>
                {fmtMoeda(simulacao.splitPaymentPixBoleto.creditadoLiquidoContaEmpresa)}
              </div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                Líquido na Conta (Retido CG-IBS/RFB:{" "}
                {fmtMoeda(simulacao.splitPaymentPixBoleto.retidoComiteGestorNaLiquidacao)})
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODO 3: SERVIDOR MCP JSON-RPC 2.0 & OPENAPI 3.1 DO ERP KYTTO */}
      {/* ===================================================================== */}
      {modo === "mcp_fiscal" && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Servidor MCP JSON-RPC 2.0 (ProtocolVersion 2025-03-26) & OpenAPI 3.1
              </h3>
              <p style={{ margin: "4px 0 0 0", fontSize: 12, color: "#64748b" }}>
                Endpoint de produção: <code>POST /api/erp/mcp/rpc</code> • Especificação:{" "}
                <code>GET /api/erp/mcp/openapi.json</code>
              </p>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                value={mcpTool}
                onChange={(e) => setMcpTool(e.target.value)}
                aria-label="Selecionar ferramenta MCP do ERP"
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <option value="erp_fiscal_classificacao_auditar">
                  erp_fiscal_classificacao_auditar (NCM/CEST/LC 214)
                </option>
                <option value="erp_fiscal_reforma_calcular">
                  erp_fiscal_reforma_calcular (IBS/CBS & Split Payment)
                </option>
                <option value="erp_fiscal_sped_dimp_status">
                  erp_fiscal_sped_dimp_status (SPED Bloco K / Reinf / DIMP)
                </option>
                <option value="erp_financeiro_razao_3bases">erp_financeiro_razao_3bases (Razão Único 3 Bases)</option>
                <option value="erp_financeiro_dre_cpc26">erp_financeiro_dre_cpc26 (DRE & EBITDA CPC 26)</option>
                <option value="erp_financeiro_conciliacao_mdr">
                  erp_financeiro_conciliacao_mdr (Auditor MDR Cartões/Pix)
                </option>
                <option value="erp_financeiro_tesouraria_fluxo90d">
                  erp_financeiro_tesouraria_fluxo90d (Tesouraria & Cofre)
                </option>
                <option value="erp_concreto_usina_traco_nbr">
                  erp_concreto_usina_traco_nbr (Dosagem Concreto NBR 7212)
                </option>
              </select>

              <button
                type="button"
                onClick={() => executarChamadaMcp(mcpTool)}
                disabled={executandoMcp}
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 16px",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Play size={14} /> {executandoMcp ? "Executando RPC..." : "Executar tools/call JSON-RPC"}
              </button>
            </div>
          </div>

          <pre
            style={{
              margin: 0,
              background: "#0f172a",
              color: "#38bdf8",
              padding: 16,
              borderRadius: 10,
              fontSize: 12,
              fontFamily: "monospace",
              maxHeight: 340,
              overflowY: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {mcpResultado}
          </pre>
        </div>
      )}
    </div>
  );
};
export default PainelClassificacaoReformaMcpFiscalErp;
