import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Landmark,
  Plus,
  QrCode,
  Scale,
  Search,
  Send,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelRetencoesReinfErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface LancamentoRetencao {
  id: string;
  numeroNota: string;
  tipoDocumento: "NFS-e" | "NF-e" | "Medição de Empreitada";
  prestadorNome: string;
  prestadorCnpj: string;
  prestadorCidadeUf: string;
  tomadorNome: string;
  servicoDescricao: string;
  codigoServicoLc116: string;
  cnoObra?: string; // Cadastro Nacional de Obras
  dataEmissao: string;
  dataCompetencia: string;
  valorBruto: number;
  deducaoMateriais: number; // Dedução legal de materiais/equipamentos (IN RFB 2110/2022)
  baseCalculoInss: number;
  aliquotaInss: number; // 11% ou 3.5% (CPRB)
  valorRetencaoInss: number;
  aliquotaIss: number; // 2.0% a 4.0% Tangará da Serra
  valorRetencaoIss: number;
  aliquotaIrrf: number; // 1.5%
  valorRetencaoIrrf: number;
  aliquotaCsrf: number; // 4.65% (PIS 0.65% + COF 3% + CSLL 1%)
  valorRetencaoCsrf: number;
  valorTotalRetencoes: number;
  valorLiquidoAPagar: number;
  statusReinf: "aguardando_apuracao" | "transmitido_reinf" | "darf_gerado";
  eventoReinf: "R-2010" | "R-2020" | "R-4020";
  protocoloReciboRfb?: string;
}

const RETENCOES_INICIAIS: LancamentoRetencao[] = [
  {
    id: "ret-001",
    numeroNota: "NFS-e 2026/0890",
    tipoDocumento: "NFS-e",
    prestadorNome: "Marcos Rogério Pinturas & Drywall ME",
    prestadorCnpj: "32.441.902/0001-77",
    prestadorCidadeUf: "Tangará da Serra / MT",
    tomadorNome: "Casa Nova Materiais & Construtora LTDA",
    servicoDescricao: "Execução de pintura comercial interna e acabamento acrílico acetinado",
    codigoServicoLc116: "07.02 - Execução por administração, empreitada ou subempreitada de obras",
    cnoObra: "90.001.22910/72",
    dataEmissao: "12/11/2026",
    dataCompetencia: "11/2026",
    valorBruto: 2850.0,
    deducaoMateriais: 1140.0, // 40% dedução legal
    baseCalculoInss: 1710.0,
    aliquotaInss: 11.0,
    valorRetencaoInss: 188.1,
    aliquotaIss: 2.0,
    valorRetencaoIss: 57.0,
    aliquotaIrrf: 1.5,
    valorRetencaoIrrf: 42.75,
    aliquotaCsrf: 0.0, // Isento Simples Nacional
    valorRetencaoCsrf: 0.0,
    valorTotalRetencoes: 287.85,
    valorLiquidoAPagar: 2562.15,
    statusReinf: "transmitido_reinf",
    eventoReinf: "R-2010",
    protocoloReciboRfb: "1.202611.14098877112",
  },
  {
    id: "ret-002",
    numeroNota: "Medição 03 - Royal Park",
    tipoDocumento: "Medição de Empreitada",
    prestadorNome: "Santana & Filhos Obras Estruturais LTDA",
    prestadorCnpj: "19.820.311/0001-40",
    prestadorCidadeUf: "Cuiabá / MT",
    tomadorNome: "Condomínio Edifício Royal Park (Sob Gestão Casa Nova)",
    servicoDescricao: "Recuperação estrutural de pilares e vigas de sustentação e impermeabilização",
    codigoServicoLc116: "07.02 - Execução de obras de construção civil",
    cnoObra: "90.001.18902/33",
    dataEmissao: "10/11/2026",
    dataCompetencia: "11/2026",
    valorBruto: 14500.0,
    deducaoMateriais: 7250.0, // 50% equipamentos e insumos
    baseCalculoInss: 7250.0,
    aliquotaInss: 11.0,
    valorRetencaoInss: 797.5,
    aliquotaIss: 3.0,
    valorRetencaoIss: 435.0,
    aliquotaIrrf: 1.5,
    valorRetencaoIrrf: 217.5,
    aliquotaCsrf: 4.65,
    valorRetencaoCsrf: 674.25,
    valorTotalRetencoes: 2124.25,
    valorLiquidoAPagar: 12375.75,
    statusReinf: "transmitido_reinf",
    eventoReinf: "R-2010",
    protocoloReciboRfb: "1.202611.14098877344",
  },
  {
    id: "ret-003",
    numeroNota: "NFS-e 2026/0411",
    tipoDocumento: "NFS-e",
    prestadorNome: "Engenharia de Solos & Fundações Parecis",
    prestadorCnpj: "41.520.199/0001-92",
    prestadorCidadeUf: "Campo Novo do Parecis / MT",
    tomadorNome: "Casa Nova Materiais & Construtora LTDA",
    servicoDescricao: "Sondagem a percussão SPT e laudo geológico de suporte de carga do terreno",
    codigoServicoLc116: "07.03 - Elaboração de planos diretores, estudos de viabilidade e sondagem",
    cnoObra: "90.001.99014/11",
    dataEmissao: "14/11/2026",
    dataCompetencia: "11/2026",
    valorBruto: 6800.0,
    deducaoMateriais: 0.0, // Serviço puramente intelectual/técnico
    baseCalculoInss: 6800.0,
    aliquotaInss: 11.0,
    valorRetencaoInss: 748.0,
    aliquotaIss: 3.5,
    valorRetencaoIss: 238.0,
    aliquotaIrrf: 1.5,
    valorRetencaoIrrf: 102.0,
    aliquotaCsrf: 4.65,
    valorRetencaoCsrf: 316.2,
    valorTotalRetencoes: 1404.2,
    valorLiquidoAPagar: 5395.8,
    statusReinf: "aguardando_apuracao",
    eventoReinf: "R-2010",
  },
];

export default function PainelRetencoesReinfErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelRetencoesReinfErpKyttoProps) {
  const [retencoes, setRetencoes] = useState<LancamentoRetencao[]>(RETENCOES_INICIAIS);
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [busca, setBusca] = useState("");
  const [transmitindoReinf, setTransmitindoReinf] = useState(false);
  const [modalNovaRetencao, setModalNovaRetencao] = useState(false);

  // Form de lançamento manual de retenção
  const [formPrestador, setFormPrestador] = useState("");
  const [formCnpj, setFormCnpj] = useState("");
  const [formNota, setFormNota] = useState("");
  const [formServico, setFormServico] = useState("");
  const [formValorBruto, setFormValorBruto] = useState(5000);
  const [formDeducao, setFormDeducao] = useState(2000);
  const [formAliqInss, setFormAliqInss] = useState(11);
  const [formAliqIss, setFormAliqIss] = useState(2.0);
  const [formRetemCsrf, setFormRetemCsrf] = useState(true);

  const kpis = useMemo(() => {
    const totalBruto = retencoes.reduce((acc, r) => acc + r.valorBruto, 0);
    const totalInssRetido = retencoes.reduce((acc, r) => acc + r.valorRetencaoInss, 0);
    const totalIssRetido = retencoes.reduce((acc, r) => acc + r.valorRetencaoIss, 0);
    const totalIrrfCsrf = retencoes.reduce((acc, r) => acc + r.valorRetencaoIrrf + r.valorRetencaoCsrf, 0);
    const totalRetencoesGeral = retencoes.reduce((acc, r) => acc + r.valorTotalRetencoes, 0);

    return {
      totalBruto,
      totalInssRetido,
      totalIssRetido,
      totalIrrfCsrf,
      totalRetencoesGeral,
      qtdDocumentos: retencoes.length,
    };
  }, [retencoes]);

  const transmitirLoteReinf = () => {
    setTransmitindoReinf(true);
    setTimeout(() => {
      setTransmitindoReinf(false);
      const protocolo = `1.202611.${Date.now().toString().slice(-9)}`;
      setRetencoes((atuais) =>
        atuais.map((r) => ({
          ...r,
          statusReinf: "transmitido_reinf" as const,
          protocoloReciboRfb: r.protocoloReciboRfb || protocolo,
        })),
      );
      if (exibirToast) {
        exibirToast(
          `Lote EFD-Reinf 11/2026 (Eventos R-2010 e R-4020) transmitido com sucesso à Receita Federal! Recibo: ${protocolo}`,
        );
      }
    }, 1500);
  };

  const salvarNovaRetencao = (e: React.FormEvent) => {
    e.preventDefault();
    const baseInss = Math.max(0, Number(formValorBruto) - Number(formDeducao));
    const vInss = (baseInss * Number(formAliqInss)) / 100;
    const vIss = (Number(formValorBruto) * Number(formAliqIss)) / 100;
    const vIrrf = (Number(formValorBruto) * 1.5) / 100;
    const vCsrf = formRetemCsrf ? (Number(formValorBruto) * 4.65) / 100 : 0;
    const totalRet = vInss + vIss + vIrrf + vCsrf;
    const liquido = Math.max(0, Number(formValorBruto) - totalRet);

    const novo: LancamentoRetencao = {
      id: `ret-${Date.now().toString().slice(-4)}`,
      numeroNota: formNota || `NFS-e ${Date.now().toString().slice(-4)}`,
      tipoDocumento: "NFS-e",
      prestadorNome: formPrestador || "Prestador de Obras Cadastrado",
      prestadorCnpj: formCnpj || "00.000.000/0001-00",
      prestadorCidadeUf: "Tangará da Serra / MT",
      tomadorNome: "Casa Nova Materiais & Construtora LTDA",
      servicoDescricao: formServico || "Prestação de serviços de empreitada e manutenção predial",
      codigoServicoLc116: "07.02 - Obras de Construção Civil",
      dataEmissao: new Date().toLocaleDateString("pt-BR"),
      dataCompetencia: "11/2026",
      valorBruto: Number(formValorBruto),
      deducaoMateriais: Number(formDeducao),
      baseCalculoInss: baseInss,
      aliquotaInss: Number(formAliqInss),
      valorRetencaoInss: vInss,
      aliquotaIss: Number(formAliqIss),
      valorRetencaoIss: vIss,
      aliquotaIrrf: 1.5,
      valorRetencaoIrrf: vIrrf,
      aliquotaCsrf: formRetemCsrf ? 4.65 : 0,
      valorRetencaoCsrf: vCsrf,
      valorTotalRetencoes: totalRet,
      valorLiquidoAPagar: liquido,
      statusReinf: "aguardando_apuracao",
      eventoReinf: "R-2010",
    };

    setRetencoes([novo, ...retencoes]);
    setModalNovaRetencao(false);
    if (exibirToast) {
      exibirToast(
        `Retenções fiscais da nota ${novo.numeroNota} lançadas! Líquido a pagar: ${reais(novo.valorLiquidoAPagar)}`,
      );
    }
  };

  const retencoesFiltradas = retencoes.filter((r) => {
    if (filtroStatus !== "todos" && r.statusReinf !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        r.prestadorNome.toLowerCase().includes(b) ||
        r.numeroNota.toLowerCase().includes(b) ||
        r.prestadorCnpj.includes(b) ||
        r.servicoDescricao.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER RETENÇÕES & REINF */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #0e3b66 50%, #1e40af 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.4)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background: "rgba(16, 185, 129, 0.25)",
                  color: "#a7f3d0",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Landmark size={12} /> EFD-Reinf v2.1.2 & DCTFWeb RFB
              </span>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#38bdf8",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                INSS 11% · ISSQN Tangará · IRRF & CSRF 4,65%
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Retenções Tributárias na Fonte & EFD-Reinf (Eventos R-2010 / R-4020)
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1", maxWidth: 840, lineHeight: 1.5 }}>
              Módulo de apuração e controle compulsório de retenções em serviços tomados na construção civil e obras:
              INSS com dedução de materiais (IN RFB 2.110/2022), ISSQN retido do tomador (Tangará da Serra), IRRF e CSRF
              4,65%. Transmissão direta ao SPED EFD-Reinf com geração de DARF Previdenciário via DCTFWeb com Pix.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={transmitirLoteReinf}
              disabled={transmitindoReinf}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#10b981",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(16, 185, 129, 0.35)",
              }}
            >
              <Send size={15} />
              {transmitindoReinf ? "Transmitindo à RFB..." : "Transmitir EFD-Reinf (R-2010)"}
            </button>
            <button
              type="button"
              onClick={() => setModalNovaRetencao(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.3)",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Plus size={15} />
              Lançar Retenção Manual
            </button>
          </div>
        </div>
      </div>

      {/* KPIS DE RETENÇÕES TRIBUTÁRIAS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Total Serviços Tomados",
            valor: reais(kpis.totalBruto),
            sub: `${kpis.qtdDocumentos} notas / medições auditadas`,
            icon: FileText,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "INSS Retido na Fonte (11%)",
            valor: reais(kpis.totalInssRetido),
            sub: "Base com dedução de materiais",
            icon: Landmark,
            cor: "#166534",
            bg: "#f0fdf4",
          },
          {
            label: "ISSQN Retido (Pref. Tangará)",
            valor: reais(kpis.totalIssRetido),
            sub: "Dedução municipal de 40% CNO",
            icon: Building2,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "IRRF & CSRF 4,65% (RFB)",
            valor: reais(kpis.totalIrrfCsrf),
            sub: "PIS, COFINS e CSLL retidos PJ",
            icon: Scale,
            cor: "#6366f1",
            bg: "#eef2ff",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: "#ffffff",
                padding: "16px 18px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  {card.label}
                </span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: card.bg,
                    color: card.cor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>{card.valor}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "14px 18px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder="Buscar por nome do prestador, CNPJ, número de nota fiscal ou descrição da obra..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#1e293b",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Filter size={15} color="#64748b" />
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              background: "#f8fafc",
              cursor: "pointer",
            }}
          >
            <option value="todos">Todos os Status EFD-Reinf</option>
            <option value="transmitido_reinf">Transmitido com Recibo RFB</option>
            <option value="aguardando_apuracao">Aguardando Fechamento Mensal</option>
          </select>
        </div>
      </div>

      {/* TABELA DE RETENÇÕES TRIBUTÁRIAS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>PRESTADOR / DOCUMENTO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>SERVIÇO & CNO OBRA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>VALOR BRUTO & DEDUÇÃO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>RETENÇÕES TRIBUTÁRIAS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>LÍQUIDO A PAGAR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>EFD-REINF</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {retencoesFiltradas.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  {/* Prestador / Documento */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{r.prestadorNome}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>CNPJ: {r.prestadorCnpj}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#e0f2fe",
                          color: "#0369a1",
                        }}
                      >
                        {r.numeroNota}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{r.dataEmissao}</span>
                    </div>
                  </td>

                  {/* Serviço & CNO */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top", maxWidth: 240 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", lineHeight: 1.4 }}>
                      {r.servicoDescricao}
                    </div>
                    {r.cnoObra && (
                      <div style={{ fontSize: 11, color: "#059669", fontWeight: 700, marginTop: 4 }}>
                        CNO Obra: {r.cnoObra}
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{r.codigoServicoLc116}</div>
                  </td>

                  {/* Valor Bruto & Dedução */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(r.valorBruto)}</div>
                    {r.deducaoMateriais > 0 && (
                      <div style={{ fontSize: 11, color: "#dc2626", marginTop: 2 }}>
                        - {reais(r.deducaoMateriais)} (Dedução Materiais)
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      Base INSS: {reais(r.baseCalculoInss)}
                    </div>
                  </td>

                  {/* Retenções */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11 }}>
                      <span style={{ color: "#15803d", fontWeight: 700 }}>
                        INSS ({r.aliquotaInss}%): {reais(r.valorRetencaoInss)}
                      </span>
                      <span style={{ color: "#d97706", fontWeight: 700 }}>
                        ISSQN ({r.aliquotaIss}%): {reais(r.valorRetencaoIss)}
                      </span>
                      <span style={{ color: "#6366f1", fontWeight: 600 }}>
                        IRRF (1.5%): {reais(r.valorRetencaoIrrf)}
                      </span>
                      {r.valorRetencaoCsrf > 0 && (
                        <span style={{ color: "#6366f1", fontWeight: 600 }}>
                          CSRF (4.65%): {reais(r.valorRetencaoCsrf)}
                        </span>
                      )}
                      <span
                        style={{ fontWeight: 800, color: "#b91c1c", marginTop: 2, borderTop: "1px dashed #cbd5e1" }}
                      >
                        Total: {reais(r.valorTotalRetencoes)}
                      </span>
                    </div>
                  </td>

                  {/* Líquido a Pagar */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 15, fontWeight: 900, color: "#15803d" }}>{reais(r.valorLiquidoAPagar)}</div>
                    <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>Lançado no Contas a Pagar</div>
                  </td>

                  {/* EFD-Reinf */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          background: "#091e3a",
                          color: "#ffffff",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        {r.eventoReinf}
                      </span>
                    </div>
                    {r.statusReinf === "transmitido_reinf" && (
                      <div style={{ marginTop: 4 }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "3px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        >
                          <CheckCircle2 size={10} /> Transmitido
                        </span>
                        {r.protocoloReciboRfb && (
                          <div style={{ fontSize: 10, fontFamily: "monospace", color: "#64748b", marginTop: 2 }}>
                            {r.protocoloReciboRfb}
                          </div>
                        )}
                      </div>
                    )}
                    {r.statusReinf === "aguardando_apuracao" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#fef3c7",
                          color: "#b45309",
                          padding: "3px 6px",
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          marginTop: 4,
                        }}
                      >
                        <Clock size={10} /> Aberto
                      </span>
                    )}
                  </td>

                  {/* Ações */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (exibirToast) {
                          exibirToast(
                            `DARF Previdenciário consolidado gerado via DCTFWeb! Chave Pix Bacen disponível para quitação.`,
                          );
                        }
                      }}
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #cbd5e1",
                        padding: "6px 10px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        color: "#334155",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <QrCode size={12} /> DARF Pix
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NOVA RETENÇÃO */}
      {modalNovaRetencao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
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
              padding: 24,
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Lançamento de Retenções na Fonte (INSS, ISSQN, IRRF e CSRF)
              </h3>
              <button
                type="button"
                onClick={() => setModalNovaRetencao(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarNovaRetencao} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Razão Social do Prestador de Serviços:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Santana Obras & Reformas ME"
                    value={formPrestador}
                    onChange={(e) => setFormPrestador(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    CNPJ do Prestador:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="00.000.000/0001-00"
                    value={formCnpj}
                    onChange={(e) => setFormCnpj(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Número Documento / Nota:
                  </label>
                  <input
                    type="text"
                    placeholder="NFS-e 2026/0991"
                    value={formNota}
                    onChange={(e) => setFormNota(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Descrição do Serviço de Obra:
                  </label>
                  <input
                    type="text"
                    placeholder="Execução de fundação de canteiro e armação"
                    value={formServico}
                    onChange={(e) => setFormServico(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Bruto da Medição (R$):
                  </label>
                  <input
                    type="number"
                    value={formValorBruto}
                    onChange={(e) => setFormValorBruto(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Dedução Legal Materiais/Equip. (R$):
                  </label>
                  <input
                    type="number"
                    value={formDeducao}
                    onChange={(e) => setFormDeducao(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Alíquota INSS:
                  </label>
                  <select
                    value={formAliqInss}
                    onChange={(e) => setFormAliqInss(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value={11}>11% (Regra Geral)</option>
                    <option value={3.5}>3.5% (Desoneração CPRB)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Alíquota ISSQN Tangará:
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formAliqIss}
                    onChange={(e) => setFormAliqIss(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    CSRF 4,65% na Fonte:
                  </label>
                  <select
                    value={formRetemCsrf ? "sim" : "nao"}
                    onChange={(e) => setFormRetemCsrf(e.target.value === "sim")}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="sim">Sim (PJ Não Simples)</option>
                    <option value="nao">Não (Simples Nacional)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaRetencao(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 8,
                    border: "none",
                    background: "#091e3a",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Gravar Retenção e Gerar Contas a Pagar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
