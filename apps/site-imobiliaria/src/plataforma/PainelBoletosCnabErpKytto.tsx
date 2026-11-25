import {
  Barcode,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Download,
  Eye,
  FileCode,
  MessageCircle,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  Zap,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelBoletosCnabErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface BoletoHibrido {
  id: string;
  nossoNumero: string;
  numeroDocumento: string;
  bancoNome: "Sicredi (748)" | "Sicoob (756)" | "Banco do Brasil (001)" | "Bradesco (237)";
  sacadoNome: string;
  sacadoCpfCnpj: string;
  sacadoTelefone: string;
  dataEmissao: string;
  dataVencimento: string;
  valorOriginal: number;
  valorMultaPct: number;
  valorJurosDiaPct: number;
  valorPago?: number;
  dataPagamento?: string;
  meioLiquidacao?: "pix_hibrido" | "compensacao_bancaria";
  status: "aberto" | "liquidado" | "vencido" | "cancelado";
  linhaDigitavel: string;
  codigoBarras: string;
  pixCopiaECola: string;
  urlPdfBoleto: string;
  remessaEnviada: boolean;
  arquivoRemessa?: string;
}

const BOLETOS_PADRAO: BoletoHibrido[] = [
  {
    id: "bol-01",
    nossoNumero: "26/100452-1",
    numeroDocumento: "FAT-2026/089",
    bancoNome: "Sicredi (748)",
    sacadoNome: "Condomínio Edifício Royal Park",
    sacadoCpfCnpj: "08.058.100/0001-92",
    sacadoTelefone: "(65) 90000-0001",
    dataEmissao: "14/11/2026",
    dataVencimento: "24/11/2026",
    valorOriginal: 11750.0,
    valorMultaPct: 2.0,
    valorJurosDiaPct: 0.033,
    status: "aberto",
    linhaDigitavel: "74891.12613 00452.170028 11140.000000 1 99100001175000",
    codigoBarras: "74891991000011750001126100452170021114000000",
    pixCopiaECola:
      "00020101021226840014br.gov.bcb.pix2562sicredi.com.br/qr/v2/cobv/7f9a12b948124500040000520400005303986540811750.005802BR5925GRUPO CASA NOVA IMOVEIS6014TANGARA DA SERRA62070503***6304E8A2",
    urlPdfBoleto: "https://nossacasa.kytto.com.br/boletos/view/261004521.pdf",
    remessaEnviada: true,
    arquivoRemessa: "CB141101.REM",
  },
  {
    id: "bol-02",
    nossoNumero: "26/100451-3",
    numeroDocumento: "OS-2026/101",
    bancoNome: "Sicredi (748)",
    sacadoNome: "Dra. Beatriz Albuquerque",
    sacadoCpfCnpj: "412.***.***-89",
    sacadoTelefone: "(65) 90000-0001",
    dataEmissao: "10/11/2026",
    dataVencimento: "14/11/2026",
    valorOriginal: 680.0,
    valorMultaPct: 2.0,
    valorJurosDiaPct: 0.033,
    valorPago: 680.0,
    dataPagamento: "14/11/2026 10:30",
    meioLiquidacao: "pix_hibrido",
    status: "liquidado",
    linhaDigitavel: "74891.12613 00451.370026 11100.000000 8 99000000068000",
    codigoBarras: "74898990000000680001126100451370021110000000",
    pixCopiaECola:
      "00020101021226840014br.gov.bcb.pix2562sicredi.com.br/qr/v2/cobv/3a4b91c881245000400005204000053039865406680.005802BR5925GRUPO CASA NOVA IMOVEIS6014TANGARA DA SERRA62070503***6304A1B2",
    urlPdfBoleto: "https://nossacasa.kytto.com.br/boletos/view/261004513.pdf",
    remessaEnviada: true,
    arquivoRemessa: "CB101101.REM",
  },
  {
    id: "bol-03",
    nossoNumero: "26/100450-5",
    numeroDocumento: "LOC-2026/033",
    bancoNome: "Sicoob (756)",
    sacadoNome: "Boutique Floratta Moda",
    sacadoCpfCnpj: "19.456.789/0001-30",
    sacadoTelefone: "(65) 90000-0001",
    dataEmissao: "01/11/2026",
    dataVencimento: "10/11/2026",
    valorOriginal: 2850.0,
    valorMultaPct: 2.0,
    valorJurosDiaPct: 0.033,
    valorPago: 2850.0,
    dataPagamento: "10/11/2026 14:15",
    meioLiquidacao: "compensacao_bancaria",
    status: "liquidado",
    linhaDigitavel: "75691.22615 00450.570024 11010.000000 4 98960000285000",
    codigoBarras: "75694989600002850001226100450570021101000000",
    pixCopiaECola:
      "00020101021226840014br.gov.bcb.pix2562sicoob.com.br/qr/v2/cobv/9e2d55f1112450004000052040000530398654072850.005802BR5925GRUPO CASA NOVA IMOVEIS6014TANGARA DA SERRA62070503***6304C7D8",
    urlPdfBoleto: "https://nossacasa.kytto.com.br/boletos/view/261004505.pdf",
    remessaEnviada: true,
    arquivoRemessa: "CB011101.REM",
  },
  {
    id: "bol-04",
    nossoNumero: "26/100449-8",
    numeroDocumento: "PED-2026/9479",
    bancoNome: "Banco do Brasil (001)",
    sacadoNome: "Supermercado Boa Esperança",
    sacadoCpfCnpj: "04.881.234/0001-11",
    sacadoTelefone: "(65) 90000-0001",
    dataEmissao: "14/11/2026",
    dataVencimento: "28/11/2026",
    valorOriginal: 2480.0,
    valorMultaPct: 2.0,
    valorJurosDiaPct: 0.033,
    status: "aberto",
    linhaDigitavel: "00190.00009 01004.498000 00026.111400 3 99140000248000",
    codigoBarras: "00193991400002480000000001004498000000261114",
    pixCopiaECola:
      "00020101021226840014br.gov.bcb.pix2562bb.com.br/qr/v2/cobv/bb948210450004000052040000530398654072480.005802BR5925GRUPO CASA NOVA IMOVEIS6014TANGARA DA SERRA62070503***6304B9F1",
    urlPdfBoleto: "https://nossacasa.kytto.com.br/boletos/view/261004498.pdf",
    remessaEnviada: false,
  },
];

export default function PainelBoletosCnabErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelBoletosCnabErpKyttoProps) {
  const [boletos, setBoletos] = useState<BoletoHibrido[]>(BOLETOS_PADRAO);
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [bancoFiltro, setBancoFiltro] = useState("todos");

  // Modais
  const [modalNovoBoleto, setModalNovoBoleto] = useState(false);
  const [modalProcessarRetorno, setModalProcessarRetorno] = useState(false);
  const [_boletoVisualizar, setBoletoVisualizar] = useState<BoletoHibrido | null>(null);

  // Form Novo Boleto
  const [novoDoc, setNovoDoc] = useState("");
  const [novoSacado, setNovoSacado] = useState("");
  const [novoCpfCnpj, setNovoCpfCnpj] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoBanco, setNovoBanco] = useState<BoletoHibrido["bancoNome"]>("Sicredi (748)");
  const [novoValor, setNovoValor] = useState("");
  const [novoVencimento, setNovoVencimento] = useState("");

  const boletosFiltrados = useMemo(() => {
    return boletos.filter((b) => {
      if (statusFiltro !== "todos" && b.status !== statusFiltro) return false;
      if (bancoFiltro !== "todos" && !b.bancoNome.includes(bancoFiltro)) return false;
      if (busca) {
        const termo = busca.toLowerCase();
        return (
          b.nossoNumero.toLowerCase().includes(termo) ||
          b.numeroDocumento.toLowerCase().includes(termo) ||
          b.sacadoNome.toLowerCase().includes(termo) ||
          b.sacadoCpfCnpj.includes(termo)
        );
      }
      return true;
    });
  }, [boletos, statusFiltro, bancoFiltro, busca]);

  const totaisKpis = useMemo(() => {
    const totalEmitido = boletos.reduce((acc, b) => acc + b.valorOriginal, 0);
    const liquidados = boletos.filter((b) => b.status === "liquidado");
    const totalLiquidado = liquidados.reduce((acc, b) => acc + (b.valorPago || b.valorOriginal), 0);
    const liquidadoPix = liquidados
      .filter((b) => b.meioLiquidacao === "pix_hibrido")
      .reduce((acc, b) => acc + (b.valorPago || b.valorOriginal), 0);
    const abertos = boletos.filter((b) => b.status === "aberto");
    const totalAberto = abertos.reduce((acc, b) => acc + b.valorOriginal, 0);
    return { totalEmitido, totalLiquidado, liquidadoPix, totalAberto, qtdLiquidados: liquidados.length };
  }, [boletos]);

  const handleEmitirBoleto = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseFloat(novoValor.replace(",", "."));
    if (!novoSacado || Number.isNaN(val) || val <= 0 || !novoVencimento) {
      exibirToast?.("Preencha todos os campos obrigatórios do boleto.");
      return;
    }
    const novoNossoNumero = `26/100${453 + boletos.length}-2`;
    const novoBoleto: BoletoHibrido = {
      id: `bol-${Date.now()}`,
      nossoNumero: novoNossoNumero,
      numeroDocumento: novoDoc || `FAT-${Date.now().toString().slice(-4)}`,
      bancoNome: novoBanco,
      sacadoNome: novoSacado,
      sacadoCpfCnpj: novoCpfCnpj || "000.000.000-00",
      sacadoTelefone: novoTelefone || "(65) 90000-0001",
      dataEmissao: new Date().toLocaleDateString("pt-BR"),
      dataVencimento: novoVencimento.split("-").reverse().join("/"),
      valorOriginal: val,
      valorMultaPct: 2.0,
      valorJurosDiaPct: 0.033,
      status: "aberto",
      linhaDigitavel: `74891.12613 ${Math.floor(10000 + Math.random() * 90000)}.170028 11140.000000 1 9910000${Math.floor(val)}00`,
      codigoBarras: `748919910000${Math.floor(val)}0001126100452170021114000000`,
      pixCopiaECola: `00020101021226840014br.gov.bcb.pix2562sicredi.com.br/qr/v2/cobv/${Math.random().toString(36).substring(2, 9)}5408${val.toFixed(2)}5802BR5925GRUPO CASA NOVA IMOVEIS6014TANGARA DA SERRA6304E8A2`,
      urlPdfBoleto: `https://nossacasa.kytto.com.br/boletos/view/${novoNossoNumero.replace(/\D/g, "")}.pdf`,
      remessaEnviada: false,
    };
    setBoletos([novoBoleto, ...boletos]);
    setModalNovoBoleto(false);
    exibirToast?.(
      `Boleto híbrido ${novoBoleto.nossoNumero} emitido com sucesso para ${novoBoleto.sacadoNome}! QR Code Pix ativo.`,
    );
  };

  const handleGerarRemessaCnab = () => {
    const pendentes = boletos.filter((b) => !b.remessaEnviada && b.status === "aberto");
    if (pendentes.length === 0) {
      exibirToast?.("Não há boletos pendentes de geração de remessa CNAB.");
      return;
    }
    const nomeArquivo = `CB${new Date().getDate().toString().padStart(2, "0")}${new Date().getMonth() + 1}01.REM`;
    setBoletos((prev) =>
      prev.map((b) => (b.status === "aberto" ? { ...b, remessaEnviada: true, arquivoRemessa: nomeArquivo } : b)),
    );
    exibirToast?.(
      `Arquivo de Remessa CNAB 240 gerado com sucesso: ${nomeArquivo} com ${pendentes.length} título(s). Pronto para envio ao banco.`,
    );
  };

  const handleSimularRetornoCnab = () => {
    setBoletos((prev) =>
      prev.map((b) => {
        if (b.status === "aberto") {
          return {
            ...b,
            status: "liquidado" as const,
            valorPago: b.valorOriginal,
            dataPagamento: `${new Date().toLocaleDateString("pt-BR")} 08:30`,
            meioLiquidacao: "pix_hibrido" as const,
          };
        }
        return b;
      }),
    );
    setModalProcessarRetorno(false);
    exibirToast?.(
      "Arquivo de Retorno bancário processado com sucesso! Títulos liquidados e conciliados automaticamente no Razão Único.",
    );
  };

  const handleCopiarPix = (b: BoletoHibrido) => {
    navigator.clipboard?.writeText(b.pixCopiaECola);
    exibirToast?.("Chave Pix Copia-e-Cola do boleto copiada com sucesso!");
  };

  const handleEnviarWhatsapp = (b: BoletoHibrido) => {
    const texto = `Olá *${b.sacadoNome}*, segue o boleto bancário oficial da *Casa Nova / Resolve Casa Nova* no valor de *${reais(b.valorOriginal)}* com vencimento em *${b.dataVencimento}*.\n\nVocê pode pagar via Pix instantâneo ou código de barras:\n📄 PDF do Boleto: ${b.urlPdfBoleto}\n\n📱 Pix Copia e Cola:\n\`\`\`${b.pixCopiaECola}\`\`\`\n\nQualquer dúvida estamos à disposição!`;
    const foneLimpo = b.sacadoTelefone.replace(/\D/g, "");
    const url = `https://wa.me/55${foneLimpo}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
    exibirToast?.(`Boleto e QR Code Pix preparados para envio no WhatsApp de ${b.sacadoNome}!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE FATURAMENTO BANCÁRIO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL DE BOLETOS EMITIDOS</span>
            <DollarSign size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totaisKpis.totalEmitido)}</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>{boletos.length} títulos bancários</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>LIQUIDADO VIA PIX HÍBRIDO (D+0)</span>
            <Zap size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totaisKpis.liquidadoPix)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Baixa instantânea em conta</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>A RECEBER EM CARTEIRA</span>
            <Clock size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>{reais(totaisKpis.totalAberto)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Dentro do prazo de vencimento</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>CONCILIAÇÃO CNAB 240/400</span>
            <ShieldCheck size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>100% OK</div>
          <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 700 }}>Sicredi Parecis & Sicoob MT</span>
        </div>
      </div>

      {/* BARRA DE AÇÕES, BUSCA E REMESSA CNAB */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", flex: 1 }}>
          <div style={{ position: "relative", minWidth: 260, maxWidth: 360, flex: 1 }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por nosso número, pagador, documento..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 14px 8px 36px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          <select
            value={bancoFiltro}
            onChange={(e) => setBancoFiltro(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              background: "#ffffff",
              color: "#334155",
            }}
          >
            <option value="todos">Todos os Bancos</option>
            <option value="Sicredi">Sicredi (748)</option>
            <option value="Sicoob">Sicoob (756)</option>
            <option value="Banco do Brasil">Banco do Brasil (001)</option>
          </select>

          <select
            value={statusFiltro}
            onChange={(e) => setStatusFiltro(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              background: "#ffffff",
              color: "#334155",
            }}
          >
            <option value="todos">Todos os Status</option>
            <option value="aberto">Em Aberto</option>
            <option value="liquidado">Liquidado / Pago</option>
            <option value="vencido">Vencido</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleGerarRemessaCnab}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Download size={15} /> Gerar Remessa CNAB
          </button>

          <button
            type="button"
            onClick={() => setModalProcessarRetorno(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Upload size={15} /> Retorno Bancário
          </button>

          <button
            type="button"
            onClick={() => setModalNovoBoleto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "9px 18px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Emitir Boleto Pix
          </button>
        </div>
      </div>

      {/* LISTAGEM DE BOLETOS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {boletosFiltrados.map((b) => {
          const isPago = b.status === "liquidado";
          const corStatus = isPago ? "#16a34a" : b.status === "aberto" ? "#0284c7" : "#ef4444";
          const bgStatus = isPago ? "#dcfce7" : b.status === "aberto" ? "#e0f2fe" : "#fee2e2";

          return (
            <div
              key={b.id}
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                    <span style={{ fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
                      Nosso Número: {b.nossoNumero}
                    </span>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 800,
                        color: corStatus,
                        background: bgStatus,
                        textTransform: "uppercase",
                      }}
                    >
                      {b.status}
                    </span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#f1f5f9",
                        color: "#475569",
                      }}
                    >
                      {b.bancoNome}
                    </span>
                  </div>
                  <h4 style={{ margin: "2px 0 4px", fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
                    {b.sacadoNome}
                  </h4>
                  <span style={{ fontSize: 13, color: "#64748b" }}>
                    CPF/CNPJ: {b.sacadoCpfCnpj} · Doc: <strong>{b.numeroDocumento}</strong> | Emissão: {b.dataEmissao} ·
                    Vencimento: <strong style={{ color: "#0f172a" }}>{b.dataVencimento}</strong>
                  </span>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR DO TÍTULO</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(b.valorOriginal)}</div>
                  {isPago && (
                    <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>
                      Pago em {b.dataPagamento} via {b.meioLiquidacao === "pix_hibrido" ? "Pix Bacen" : "Compensação"}
                    </span>
                  )}
                  {!isPago && b.remessaEnviada && (
                    <span style={{ fontSize: 12, color: "#0284c7" }}>Remessa enviada ({b.arquivoRemessa})</span>
                  )}
                </div>
              </div>

              {/* LINHA DIGITÁVEL E BARRA DE PIX */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  fontSize: 12,
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "monospace", color: "#334155" }}
                >
                  <Barcode size={18} color="#64748b" />
                  <strong>{b.linhaDigitavel}</strong>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => handleCopiarPix(b)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#0284c7",
                      cursor: "pointer",
                    }}
                  >
                    <QrCode size={13} /> Copiar Pix Copia-e-Cola
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(b.linhaDigitavel);
                      exibirToast?.("Linha digitável do boleto copiada!");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={13} /> Copiar Código
                  </button>
                </div>
              </div>

              {/* AÇÕES OPERACIONAIS */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  paddingTop: 8,
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setBoletoVisualizar(b)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={14} /> Visualizar Boleto em PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEnviarWhatsapp(b)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: "#22c55e",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <MessageCircle size={14} /> Enviar Boleto no WhatsApp
                  </button>
                </div>

                {!isPago && (
                  <button
                    type="button"
                    onClick={() => {
                      setBoletos((prev) =>
                        prev.map((item) =>
                          item.id === b.id
                            ? {
                                ...item,
                                status: "liquidado",
                                valorPago: item.valorOriginal,
                                dataPagamento: `${new Date().toLocaleDateString("pt-BR")} 10:00`,
                                meioLiquidacao: "pix_hibrido",
                              }
                            : item,
                        ),
                      );
                      exibirToast?.(
                        `Boleto ${b.nossoNumero} baixado manualmente! Lançamento registrado no Razão Único.`,
                      );
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <CheckCircle2 size={14} /> Confirmar Liquidação Manual
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL NOVO BOLETO */}
      {modalNovoBoleto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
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
              maxWidth: 580,
              width: "100%",
              padding: "24px 28px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Emitir Boleto Híbrido com Pix Bacen
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Geração com QR Code dinâmico, código de barras e inclusão na remessa CNAB.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoBoleto(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEmitirBoleto} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Nome do Pagador / Sacado
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nome completo ou razão social"
                  value={novoSacado}
                  onChange={(e) => setNovoSacado(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    CPF ou CNPJ
                  </label>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    value={novoCpfCnpj}
                    onChange={(e) => setNovoCpfCnpj(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    WhatsApp do Pagador
                  </label>
                  <input
                    type="text"
                    placeholder="(65) 90000-0001"
                    value={novoTelefone}
                    onChange={(e) => setNovoTelefone(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Banco Emissor
                  </label>
                  <select
                    value={novoBanco}
                    onChange={(e) => setNovoBanco(e.target.value as BoletoHibrido["bancoNome"])}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  >
                    <option value="Sicredi (748)">Sicredi (748) · Carteira Parecis</option>
                    <option value="Sicoob (756)">Sicoob (756) · Carteira MT</option>
                    <option value="Banco do Brasil (001)">Banco do Brasil (001) · Convênio 17</option>
                    <option value="Bradesco (237)">Bradesco (237) · Carteira 09</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Documento de Origem
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: OS-2026/102 ou FAT-948"
                    value={novoDoc}
                    onChange={(e) => setNovoDoc(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Valor do Boleto (R$)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex.: 1500,00"
                    value={novoValor}
                    onChange={(e) => setNovoValor(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Data de Vencimento
                  </label>
                  <input
                    type="date"
                    required
                    value={novoVencimento}
                    onChange={(e) => setNovoVencimento(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoBoleto(false)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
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
                    padding: "10px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Emitir e Gerar QR Code Pix
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PROCESSAR RETORNO BANCÁRIO */}
      {modalProcessarRetorno && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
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
              maxWidth: 520,
              width: "100%",
              padding: "24px 28px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Processar Arquivo de Retorno CNAB
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Leitura de arquivo .RET (Sicredi, Sicoob, BB) com conciliação automática no Razão Único.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalProcessarRetorno(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                border: "2px dashed #cbd5e1",
                borderRadius: 12,
                padding: "32px 20px",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <FileCode size={36} color="#0284c7" />
              <div>
                <strong style={{ fontSize: 14, color: "#0f172a", display: "block" }}>
                  Arraste o arquivo .RET ou .CRT do seu banco aqui
                </strong>
                <span style={{ fontSize: 12, color: "#64748b" }}>Compatível com CNAB 240 e CNAB 400 Febraban.</span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalProcessarRetorno(false)}
                style={{
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSimularRetornoCnab}
                style={{
                  padding: "10px 22px",
                  borderRadius: 8,
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Confirmar Processamento e Baixa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
