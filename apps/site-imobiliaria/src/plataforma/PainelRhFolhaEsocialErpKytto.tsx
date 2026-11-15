import {
  Building2,
  CheckCircle2,
  Clock,
  Filter,
  MessageCircle,
  Printer,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelRhFolhaEsocialErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface FuncionarioFolha {
  id: string;
  matricula: string;
  nome: string;
  cpf: string;
  cargo: string;
  departamento: "canteiro_obras" | "tecnicos_resolve" | "loja_balcao" | "administrativo";
  dataAdmissao: string;
  salarioBase: number;
  adicionalInsalubridade: number; // 20% ou 40% salário mínimo obras
  adicionalPericulosidade: number; // 30% eletricistas NR-10
  horasExtras50: number; // Qtd horas
  valorHorasExtras: number;
  bonusProdutividade: number;
  totalProventos: number;
  descontoInss: number;
  descontoIrrf: number;
  descontoValeTransporte: number;
  descontoAdiantamentos: number;
  totalDescontos: number;
  salarioLiquido: number;
  fgts8Pct: number;
  inssPatronal20Pct: number;
  chavePix: string;
  telefoneWhatsapp: string;
  statusHolerite: "calculado" | "fechado" | "enviado_whatsapp" | "pago_pix";
  reciboEsocialS1200?: string;
}

const FUNCIONARIOS_FOLHA_INICIAIS: FuncionarioFolha[] = [
  {
    id: "func-001",
    matricula: "MAT-2024-012",
    nome: "Valdir Pereira",
    cpf: "458.123.987-44",
    cargo: "Eletricista Instalador Master (NR-10)",
    departamento: "tecnicos_resolve",
    dataAdmissao: "15/02/2024",
    salarioBase: 3200.0,
    adicionalInsalubridade: 0.0,
    adicionalPericulosidade: 960.0, // 30% periculosidade
    horasExtras50: 12,
    valorHorasExtras: 327.27,
    bonusProdutividade: 450.0,
    totalProventos: 4937.27,
    descontoInss: 489.12,
    descontoIrrf: 242.18,
    descontoValeTransporte: 192.0,
    descontoAdiantamentos: 800.0,
    totalDescontos: 1723.3,
    salarioLiquido: 3213.97,
    fgts8Pct: 394.98,
    inssPatronal20Pct: 987.45,
    chavePix: "458.123.987-44",
    telefoneWhatsapp: "(65) 99981-4422",
    statusHolerite: "enviado_whatsapp",
    reciboEsocialS1200: "1.2.202611.1409887711",
  },
  {
    id: "func-002",
    matricula: "MAT-2023-005",
    nome: "Carlos Santana",
    cpf: "389.214.550-11",
    cargo: "Mestre de Obras Geral & Estrutural",
    departamento: "canteiro_obras",
    dataAdmissao: "10/06/2023",
    salarioBase: 5800.0,
    adicionalInsalubridade: 282.4, // 20% salário mínimo
    adicionalPericulosidade: 0.0,
    horasExtras50: 8,
    valorHorasExtras: 316.36,
    bonusProdutividade: 800.0,
    totalProventos: 7198.76,
    descontoInss: 876.95,
    descontoIrrf: 785.4,
    descontoValeTransporte: 0.0,
    descontoAdiantamentos: 1500.0,
    totalDescontos: 3162.35,
    salarioLiquido: 4036.41,
    fgts8Pct: 575.9,
    inssPatronal20Pct: 1439.75,
    chavePix: "(65) 99877-1133",
    telefoneWhatsapp: "(65) 99877-1133",
    statusHolerite: "fechado",
    reciboEsocialS1200: "1.2.202611.1409887733",
  },
  {
    id: "func-003",
    matricula: "MAT-2025-044",
    nome: "Lucas Silveira",
    cpf: "512.678.901-66",
    cargo: "Técnico Marido de Aluguel Multitarefa",
    departamento: "tecnicos_resolve",
    dataAdmissao: "04/01/2025",
    salarioBase: 2600.0,
    adicionalInsalubridade: 282.4,
    adicionalPericulosidade: 0.0,
    horasExtras50: 16,
    valorHorasExtras: 283.64,
    bonusProdutividade: 350.0,
    totalProventos: 3516.04,
    descontoInss: 312.8,
    descontoIrrf: 82.15,
    descontoValeTransporte: 156.0,
    descontoAdiantamentos: 600.0,
    totalDescontos: 1150.95,
    salarioLiquido: 2365.09,
    fgts8Pct: 281.28,
    inssPatronal20Pct: 703.21,
    chavePix: "512.678.901-66",
    telefoneWhatsapp: "(65) 99988-3321",
    statusHolerite: "calculado",
  },
  {
    id: "func-004",
    matricula: "MAT-2024-030",
    nome: "Mariana Costa",
    cpf: "678.331.442-90",
    cargo: "Supervisora Financeira & Tesouraria",
    departamento: "administrativo",
    dataAdmissao: "12/08/2024",
    salarioBase: 4200.0,
    adicionalInsalubridade: 0.0,
    adicionalPericulosidade: 0.0,
    horasExtras50: 4,
    valorHorasExtras: 114.55,
    bonusProdutividade: 500.0,
    totalProventos: 4814.55,
    descontoInss: 472.15,
    descontoIrrf: 218.4,
    descontoValeTransporte: 0.0,
    descontoAdiantamentos: 1000.0,
    totalDescontos: 1690.55,
    salarioLiquido: 3124.0,
    fgts8Pct: 385.16,
    inssPatronal20Pct: 962.91,
    chavePix: "mariana.costa@kytto.com.br",
    telefoneWhatsapp: "(65) 99944-8877",
    statusHolerite: "enviado_whatsapp",
    reciboEsocialS1200: "1.2.202611.1409887788",
  },
];

export default function PainelRhFolhaEsocialErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelRhFolhaEsocialErpKyttoProps) {
  const [funcionarios, setFuncionarios] = useState<FuncionarioFolha[]>(FUNCIONARIOS_FOLHA_INICIAIS);
  const [competenciaMesAno, _setCompetenciaMesAno] = useState("11/2026");
  const [filtroDepto, setFiltroDepto] = useState("todos");
  const [busca, setBusca] = useState("");
  const [fechandoFolha, setFechandoFolha] = useState(false);
  const [enviandoHolerites, setEnviandoHolerites] = useState(false);

  const kpis = useMemo(() => {
    const totalProventosGeral = funcionarios.reduce((acc, f) => acc + f.totalProventos, 0);
    const totalLiquidoAPagar = funcionarios.reduce((acc, f) => acc + f.salarioLiquido, 0);
    const totalFgts = funcionarios.reduce((acc, f) => acc + f.fgts8Pct, 0);
    const totalInssPatronal = funcionarios.reduce((acc, f) => acc + f.inssPatronal20Pct, 0);
    const totalEncargos = totalFgts + totalInssPatronal;

    return {
      totalProventosGeral,
      totalLiquidoAPagar,
      totalFgts,
      totalInssPatronal,
      totalEncargos,
      totalColaboradores: funcionarios.length,
    };
  }, [funcionarios]);

  const fecharFolhaTransmitirEsocial = () => {
    setFechandoFolha(true);
    setTimeout(() => {
      setFechandoFolha(false);
      const recibo = `1.2.202611.${Date.now().toString().slice(-9)}`;
      setFuncionarios((atuais) =>
        atuais.map((f) => ({
          ...f,
          statusHolerite: "fechado" as const,
          reciboEsocialS1200: f.reciboEsocialS1200 || recibo,
        })),
      );
      if (exibirToast) {
        exibirToast(
          `Folha de Pagamento ${competenciaMesAno} homologada! Eventos S-1200/S-1210 transmitidos ao eSocial com sucesso. Recibo: ${recibo}`,
        );
      }
    }, 1500);
  };

  const dispararHoleritesWhatsapp = () => {
    setEnviandoHolerites(true);
    setTimeout(() => {
      setEnviandoHolerites(false);
      setFuncionarios((atuais) =>
        atuais.map((f) => ({
          ...f,
          statusHolerite: "enviado_whatsapp" as const,
        })),
      );
      if (exibirToast) {
        exibirToast(
          `Holerites Digitais com código de autenticidade enviados via WhatsApp para todos os ${funcionarios.length} colaboradores!`,
        );
      }
    }, 1200);
  };

  const pagarFolhaPixBacen = () => {
    setFuncionarios((atuais) =>
      atuais.map((f) => ({
        ...f,
        statusHolerite: "pago_pix" as const,
      })),
    );
    if (exibirToast) {
      exibirToast(
        `Lote de salários de ${reais(kpis.totalLiquidoAPagar)} liquidado instantaneamente via Pix Bacen (Sicredi MT)!`,
      );
    }
  };

  const funcionariosFiltrados = funcionarios.filter((f) => {
    if (filtroDepto !== "todos" && f.departamento !== filtroDepto) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        f.nome.toLowerCase().includes(b) ||
        f.cargo.toLowerCase().includes(b) ||
        f.cpf.includes(b) ||
        f.matricula.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER RH & ESOCIAL */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(30, 27, 75, 0.4)",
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
                <ShieldCheck size={12} /> eSocial vS-1.2 & FGTS Digital Pix
              </span>
              <span
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  color: "#ffffff",
                  padding: "3px 10px",
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Competência: {competenciaMesAno}
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Recursos Humanos, Folha de Pagamento & eSocial (S-1200 / S-1210)
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#e0e7ff", maxWidth: 840, lineHeight: 1.5 }}>
              Gestão trabalhista integrada do canteiro de obras, especialistas técnicos e equipe de apoio: cálculo de
              salário base, periculosidade NR-10, insalubridade, horas extras, descontos legais (INSS/IRRF), encargos
              patronais (FGTS 8% com guia Pix Bacen), holerites eletrônicos enviados por WhatsApp e liquidação bancária.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={fecharFolhaTransmitirEsocial}
              disabled={fechandoFolha}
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
              {fechandoFolha ? "Transmitindo eSocial..." : "Transmitir eSocial (S-1200)"}
            </button>
            <button
              type="button"
              onClick={dispararHoleritesWhatsapp}
              disabled={enviandoHolerites}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#25d366",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <MessageCircle size={15} />
              {enviandoHolerites ? "Enviando..." : "Holerites WhatsApp"}
            </button>
            <button
              type="button"
              onClick={pagarFolhaPixBacen}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#f59e0b",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Zap size={15} />
              Pagar Folha no Pix
            </button>
          </div>
        </div>
      </div>

      {/* KPIS DE FOLHA E ENCARGOS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Total Proventos Brutos",
            valor: reais(kpis.totalProventosGeral),
            sub: `${kpis.totalColaboradores} colaboradores ativos`,
            icon: Users,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Líquido a Pagar (Pix)",
            valor: reais(kpis.totalLiquidoAPagar),
            sub: "Total líquido para transferência",
            icon: Wallet,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "FGTS Digital Pix (8%)",
            valor: reais(kpis.totalFgts),
            sub: "Guia gerada c/ QR Code Bacen",
            icon: QrCode,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "INSS Patronal (20% + RAT)",
            valor: reais(kpis.totalInssPatronal),
            sub: "Encargos consolidados DCTFWeb",
            icon: Building2,
            cor: "#4f46e5",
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
            placeholder="Buscar por colaborador, cargo, matrícula ou CPF..."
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
            value={filtroDepto}
            onChange={(e) => setFiltroDepto(e.target.value)}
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
            <option value="todos">Todos os Departamentos</option>
            <option value="tecnicos_resolve">Técnicos Resolve Casa Nova</option>
            <option value="canteiro_obras">Canteiro de Obras & Estrutural</option>
            <option value="administrativo">Administrativo & Financeiro</option>
          </select>
        </div>
      </div>

      {/* TABELA DA FOLHA DE PAGAMENTO */}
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
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>COLABORADOR / CARGO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>SALÁRIO BASE & ADICIONAIS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>TOTAL PROVENTOS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>DESCONTOS LEGAIS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>LÍQUIDO A PAGAR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>STATUS HOLERITE</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {funcionariosFiltrados.map((f) => (
                <tr key={f.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  {/* Colaborador / Cargo */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{f.nome}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {f.cargo} · {f.matricula}
                    </div>
                    <div style={{ fontSize: 11, color: "#0284c7", marginTop: 2 }}>Pix: {f.chavePix}</div>
                  </td>

                  {/* Salário Base & Adicionais */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Base: {reais(f.salarioBase)}</div>
                    {f.adicionalPericulosidade > 0 && (
                      <div style={{ fontSize: 11, color: "#b45309", fontWeight: 600 }}>
                        + Periculosidade: {reais(f.adicionalPericulosidade)}
                      </div>
                    )}
                    {f.adicionalInsalubridade > 0 && (
                      <div style={{ fontSize: 11, color: "#b45309", fontWeight: 600 }}>
                        + Insalubridade: {reais(f.adicionalInsalubridade)}
                      </div>
                    )}
                    {f.valorHorasExtras > 0 && (
                      <div style={{ fontSize: 11, color: "#059669" }}>
                        + HE ({f.horasExtras50}h): {reais(f.valorHorasExtras)}
                      </div>
                    )}
                  </td>

                  {/* Total Proventos */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(f.totalProventos)}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>FGTS (8%): {reais(f.fgts8Pct)}</div>
                  </td>

                  {/* Descontos */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 11, color: "#dc2626", display: "flex", flexDirection: "column", gap: 1 }}>
                      <span>INSS: - {reais(f.descontoInss)}</span>
                      {f.descontoIrrf > 0 && <span>IRRF: - {reais(f.descontoIrrf)}</span>}
                      {f.descontoAdiantamentos > 0 && <span>Adiant.: - {reais(f.descontoAdiantamentos)}</span>}
                      <span style={{ fontWeight: 800, marginTop: 2, borderTop: "1px dashed #cbd5e1" }}>
                        Total: - {reais(f.totalDescontos)}
                      </span>
                    </div>
                  </td>

                  {/* Líquido */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 15, fontWeight: 900, color: "#15803d" }}>{reais(f.salarioLiquido)}</div>
                    <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>Transferência Pix Direto</div>
                  </td>

                  {/* Status */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    {f.statusHolerite === "enviado_whatsapp" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <MessageCircle size={12} /> WhatsApp OK
                      </span>
                    )}
                    {f.statusHolerite === "fechado" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 size={12} /> Fechado eSocial
                      </span>
                    )}
                    {f.statusHolerite === "pago_pix" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#fef3c7",
                          color: "#b45309",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <Zap size={12} /> Pago no Pix
                      </span>
                    )}
                    {f.statusHolerite === "calculado" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#f1f5f9",
                          color: "#475569",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <Clock size={12} /> Calculado
                      </span>
                    )}
                  </td>

                  {/* Ações */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (exibirToast) exibirToast(`Visualizando Holerite Eletrônico de ${f.nome}`);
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
                        <Printer size={12} /> Holerite
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
