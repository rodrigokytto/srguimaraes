import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  Filter,
  MessageCircle,
  Search,
  Wallet,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelComissoesRepassesErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface LancamentoComissao {
  id: string;
  beneficiarioNome: string;
  beneficiarioTipo: "tecnico_obra" | "corretor_imob" | "captador_parceiro" | "mestre_obras";
  chavePix: string;
  tipoChavePix: "cpf" | "cnpj" | "telefone" | "aleatoria";
  bancoDestino: string;
  origemDescricao: string; // ex: OS-2026-101 ou Venda Ed. Solar Nobres
  tipoOperacao: "Mão de Obra Obra" | "Comissão Venda Imóvel" | "Taxa Intermediação Locação" | "Bônus Desempenho";
  valorBase: number;
  aliquotaPercentual: number;
  valorBruto: number;
  descontosVales: number; // adiantamento / EPI / ferramentas
  valorLiquidoPix: number;
  status: "pendente_aprovacao" | "liberado_pagamento" | "liquidado_pix" | "bloqueado";
  dataLancamento: string;
  dataPrevisao: string;
  dataLiquidacao?: string;
  comprovantePixEndToEnd?: string;
}

const LANCAMENTOS_INICIAIS: LancamentoComissao[] = [
  {
    id: "com-001",
    beneficiarioNome: "Valdir Pereira",
    beneficiarioTipo: "tecnico_obra",
    chavePix: "458.123.987-44",
    tipoChavePix: "cpf",
    bancoDestino: "Sicredi MT (748) · Ag 0810",
    origemDescricao: "OS-2026-101 · Substituição Quadro DIN & Chuveiros",
    tipoOperacao: "Mão de Obra Obra",
    valorBase: 680.0,
    aliquotaPercentual: 60.0, // 60% repasse mão de obra
    valorBruto: 408.0,
    descontosVales: 0.0,
    valorLiquidoPix: 408.0,
    status: "liberado_pagamento",
    dataLancamento: "14/11/2026",
    dataPrevisao: "14/11/2026",
  },
  {
    id: "com-002",
    beneficiarioNome: "Mestre Carlos Santana",
    beneficiarioTipo: "mestre_obras",
    chavePix: "(65) 99877-1133",
    tipoChavePix: "telefone",
    bancoDestino: "Banco do Brasil (001)",
    origemDescricao: "OS-2026-102 · Recuperação Estrutural Viga Garagem Royal Park",
    tipoOperacao: "Mão de Obra Obra",
    valorBase: 14500.0,
    aliquotaPercentual: 45.0, // 45% equipe mestre obras
    valorBruto: 6525.0,
    descontosVales: 800.0, // Vale ferramentas adiantado
    valorLiquidoPix: 5725.0,
    status: "liberado_pagamento",
    dataLancamento: "12/11/2026",
    dataPrevisao: "15/11/2026",
  },
  {
    id: "com-003",
    beneficiarioNome: "Marcos Rogério (Pintor)",
    beneficiarioTipo: "tecnico_obra",
    chavePix: "marcos.rogerio.pinturas@gmail.com",
    tipoChavePix: "aleatoria",
    bancoDestino: "Nubank (260)",
    origemDescricao: "OS-2026-103 · Pintura Acetinada Boutique Floratta",
    tipoOperacao: "Mão de Obra Obra",
    valorBase: 2850.0,
    aliquotaPercentual: 55.0,
    valorBruto: 1567.5,
    descontosVales: 150.0, // Vale lixas e fitas 3M
    valorLiquidoPix: 1417.5,
    status: "pendente_aprovacao",
    dataLancamento: "13/11/2026",
    dataPrevisao: "16/11/2026",
  },
  {
    id: "com-004",
    beneficiarioNome: "Corretor Fernando Lins (CRECI 12.890)",
    beneficiarioTipo: "corretor_imob",
    chavePix: "fernando.lins@kytto.com.br",
    tipoChavePix: "aleatoria",
    bancoDestino: "Sicoob Credisul (756)",
    origemDescricao: "Venda Sobrado Cond. Manacás - Lote 04",
    tipoOperacao: "Comissão Venda Imóvel",
    valorBase: 650000.0,
    aliquotaPercentual: 3.5, // 3.5% corretor fechador
    valorBruto: 22750.0,
    descontosVales: 0.0,
    valorLiquidoPix: 22750.0,
    status: "liquidado_pix",
    dataLancamento: "08/11/2026",
    dataPrevisao: "10/11/2026",
    dataLiquidacao: "10/11/2026 14:22",
    comprovantePixEndToEnd: "E748081020261110142299887711223",
  },
  {
    id: "com-005",
    beneficiarioNome: "Juliana Mendes (Captadora)",
    beneficiarioTipo: "captador_parceiro",
    chavePix: "689.441.229-88",
    tipoChavePix: "cpf",
    bancoDestino: "Inter (077)",
    origemDescricao: "Captação Exclusiva Ed. Ilhas do Pantanal",
    tipoOperacao: "Taxa Intermediação Locação",
    valorBase: 3800.0,
    aliquotaPercentual: 50.0, // 50% 1º aluguel
    valorBruto: 1900.0,
    descontosVales: 0.0,
    valorLiquidoPix: 1900.0,
    status: "liquidado_pix",
    dataLancamento: "05/11/2026",
    dataPrevisao: "07/11/2026",
    dataLiquidacao: "07/11/2026 11:05",
    comprovantePixEndToEnd: "E748081020261107110599884433221",
  },
];

export default function PainelComissoesRepassesErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelComissoesRepassesErpKyttoProps) {
  const [lancamentos, setLancamentos] = useState<LancamentoComissao[]>(LANCAMENTOS_INICIAIS);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [busca, setBusca] = useState<string>("");
  const [processandoPixId, setProcessandoPixId] = useState<string | null>(null);
  const [modalNovoRepasse, setModalNovoRepasse] = useState(false);

  // Form novo repasse manual
  const [novoBeneficiario, setNovoBeneficiario] = useState("");
  const [novoTipo, setNovoTipo] = useState<LancamentoComissao["beneficiarioTipo"]>("tecnico_obra");
  const [novaChavePix, setNovaChavePix] = useState("");
  const [novoBanco, setNovoBanco] = useState("Sicredi MT (748)");
  const [novaOrigem, setNovaOrigem] = useState("");
  const [novoValorBase, setNovoValorBase] = useState(1000);
  const [novaAliquota, setNovaAliquota] = useState(50);
  const [novoDesconto, setNovoDesconto] = useState(0);

  const kpis = useMemo(() => {
    const totalMes = lancamentos.reduce((acc, l) => acc + l.valorLiquidoPix, 0);
    const pendenteAprovacao = lancamentos
      .filter((l) => l.status === "pendente_aprovacao")
      .reduce((acc, l) => acc + l.valorLiquidoPix, 0);
    const liberadoPagar = lancamentos
      .filter((l) => l.status === "liberado_pagamento")
      .reduce((acc, l) => acc + l.valorLiquidoPix, 0);
    const jaLiquidado = lancamentos
      .filter((l) => l.status === "liquidado_pix")
      .reduce((acc, l) => acc + l.valorLiquidoPix, 0);

    return {
      totalMes,
      pendenteAprovacao,
      liberadoPagar,
      jaLiquidado,
      qtdLancamentos: lancamentos.length,
    };
  }, [lancamentos]);

  const aprovarRepasse = (id: string) => {
    setLancamentos((atuais) => atuais.map((l) => (l.id === id ? { ...l, status: "liberado_pagamento" as const } : l)));
    if (exibirToast) exibirToast("Comissão aprovada e liberada para pagamento via Pix Bacen!");
  };

  const liquidarPixBacen = (id: string) => {
    setProcessandoPixId(id);
    setTimeout(() => {
      const e2e = `E7480810${Date.now()}BRMT9900`;
      setLancamentos((atuais) =>
        atuais.map((l) => {
          if (l.id === id) {
            return {
              ...l,
              status: "liquidado_pix" as const,
              dataLiquidacao: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
              comprovantePixEndToEnd: e2e,
            };
          }
          return l;
        }),
      );
      setProcessandoPixId(null);
      if (exibirToast) {
        exibirToast(`Pix Bacen Instantâneo liquidado com sucesso! Comprovante End-to-End: ${e2e}`);
      }
    }, 1200);
  };

  const liquidarTodosLiberadosEmLote = () => {
    const liberados = lancamentos.filter((l) => l.status === "liberado_pagamento");
    if (liberados.length === 0) {
      if (exibirToast) exibirToast("Não há repasses com status 'Liberado para Pagamento'.");
      return;
    }
    setProcessandoPixId("lote");
    setTimeout(() => {
      setLancamentos((atuais) =>
        atuais.map((l) => {
          if (l.status === "liberado_pagamento") {
            return {
              ...l,
              status: "liquidado_pix" as const,
              dataLiquidacao: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
              comprovantePixEndToEnd: `E7480810${Date.now()}LOTE99`,
            };
          }
          return l;
        }),
      );
      setProcessandoPixId(null);
      if (exibirToast) {
        exibirToast(
          `Lote Pix Bacen executado: ${liberados.length} repasses liquidados instantaneamente via Sicredi MT!`,
        );
      }
    }, 1500);
  };

  const salvarNovoRepasse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoBeneficiario || !novaChavePix) {
      if (exibirToast) exibirToast("Preencha o nome do beneficiário e a chave Pix.");
      return;
    }

    const bruto = (Number(novoValorBase) * Number(novaAliquota)) / 100;
    const liquido = Math.max(0, bruto - Number(novoDesconto));

    const novo: LancamentoComissao = {
      id: `com-${Date.now().toString().slice(-4)}`,
      beneficiarioNome: novoBeneficiario,
      beneficiarioTipo: novoTipo,
      chavePix: novaChavePix,
      tipoChavePix: "cpf",
      bancoDestino: novoBanco,
      origemDescricao: novaOrigem || "Lançamento Avulso Gestão Kytto",
      tipoOperacao:
        novoTipo === "tecnico_obra"
          ? "Mão de Obra Obra"
          : novoTipo === "corretor_imob"
            ? "Comissão Venda Imóvel"
            : "Bônus Desempenho",
      valorBase: Number(novoValorBase),
      aliquotaPercentual: Number(novaAliquota),
      valorBruto: bruto,
      descontosVales: Number(novoDesconto),
      valorLiquidoPix: liquido,
      status: "liberado_pagamento",
      dataLancamento: new Date().toLocaleDateString("pt-BR"),
      dataPrevisao: new Date().toLocaleDateString("pt-BR"),
    };

    setLancamentos([novo, ...lancamentos]);
    setModalNovoRepasse(false);
    setNovoBeneficiario("");
    setNovaChavePix("");
    setNovaOrigem("");
    if (exibirToast) exibirToast(`Repasse para ${novo.beneficiarioNome} lançado com sucesso!`);
  };

  const lancamentosFiltrados = lancamentos.filter((l) => {
    if (filtroTipo !== "todos" && l.beneficiarioTipo !== filtroTipo) return false;
    if (filtroStatus !== "todos" && l.status !== filtroStatus) return false;
    if (busca) {
      const b = busca.toLowerCase();
      return (
        l.beneficiarioNome.toLowerCase().includes(b) ||
        l.chavePix.toLowerCase().includes(b) ||
        l.origemDescricao.toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* HEADER BANNER COMISSÕES & SPLIT */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #047857 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(6, 78, 59, 0.4)",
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
                <Zap size={12} /> Split Automatizado & Pix Bacen Instantâneo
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
                Auditoria Centavo a Centavo
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px", letterSpacing: "-0.01em" }}>
              Comissões, Repasses & Split de Mão de Obra
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#d1fae5", maxWidth: 840, lineHeight: 1.5 }}>
              Controle financeiro de remuneração variável e rateio operacional: divisão entre materiais da loja, mão de
              obra de técnicos/mestres de obras e comissões CRECI de corretores e captadores. Liquidação em lote
              integrada via Pix Direto (Sicredi MT / Bacen) com comprovante e alerta WhatsApp Casito IA.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={liquidarTodosLiberadosEmLote}
              disabled={processandoPixId === "lote"}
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
                boxShadow: "0 4px 12px rgba(245, 158, 11, 0.35)",
              }}
            >
              <Zap size={15} />
              {processandoPixId === "lote" ? "Liquidando Lote..." : "Pagar Liberados no Pix"}
            </button>
            <button
              type="button"
              onClick={() => setModalNovoRepasse(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "#ffffff",
                color: "#064e3b",
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              }}
            >
              <Banknote size={15} />
              Novo Repasse Avulso
            </button>
          </div>
        </div>
      </div>

      {/* KPIS DE COMISSÕES */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        {[
          {
            label: "Total Repasses no Mês",
            valor: reais(kpis.totalMes),
            sub: `${kpis.qtdLancamentos} lançamentos auditados`,
            icon: Coins,
            cor: "#0284c7",
            bg: "#f0f9ff",
          },
          {
            label: "Aguardando Aprovação",
            valor: reais(kpis.pendenteAprovacao),
            sub: "Pendentes de conferência de obra",
            icon: Clock,
            cor: "#d97706",
            bg: "#fffbeb",
          },
          {
            label: "Liberados para Pix",
            valor: reais(kpis.liberadoPagar),
            sub: "Prontos para liquidação bancária",
            icon: Wallet,
            cor: "#15803d",
            bg: "#f0fdf4",
          },
          {
            label: "Liquidados no Pix Bacen",
            valor: reais(kpis.jaLiquidado),
            sub: "Pago na conta com comprovante E2E",
            icon: CheckCircle2,
            cor: "#059669",
            bg: "#ecfdf5",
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
            placeholder="Buscar por nome do profissional, chave Pix ou OS de origem..."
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

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Filter size={15} color="#64748b" />
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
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
              <option value="todos">Todos os Papéis</option>
              <option value="tecnico_obra">Técnico de Obra / Eletricista / Pintor</option>
              <option value="mestre_obras">Mestre de Obras / Equipe</option>
              <option value="corretor_imob">Corretor Imobiliário (CRECI)</option>
              <option value="captador_parceiro">Captador de Imóveis</option>
            </select>
          </div>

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
            <option value="todos">Todos os Status</option>
            <option value="liberado_pagamento">Liberado para Pagamento</option>
            <option value="pendente_aprovacao">Pendente Aprovação</option>
            <option value="liquidado_pix">Liquidado no Pix</option>
          </select>
        </div>
      </div>

      {/* TABELA DE REPASSES */}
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
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>BENEFICIÁRIO / PIX</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>ORIGEM / SERVIÇO</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>BASE & ALÍQUOTA</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>LÍQUIDO A PAGAR</th>
                <th style={{ padding: "12px 16px", fontWeight: 700 }}>STATUS</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>AÇÕES PIX</th>
              </tr>
            </thead>
            <tbody>
              {lancamentosFiltrados.map((l) => (
                <tr key={l.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  {/* Beneficiário */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{l.beneficiarioNome}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#e0f2fe",
                          color: "#0369a1",
                        }}
                      >
                        PIX {l.tipoChavePix.toUpperCase()}: {l.chavePix}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{l.bancoDestino}</div>
                  </td>

                  {/* Origem / Serviço */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 600, color: "#1e293b" }}>{l.origemDescricao}</div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      {l.tipoOperacao} · Lançado em {l.dataLancamento}
                    </div>
                  </td>

                  {/* Base & Alíquota */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontWeight: 600, color: "#334155" }}>{reais(l.valorBase)}</div>
                    <div style={{ fontSize: 11, color: "#059669", fontWeight: 700, marginTop: 2 }}>
                      Split: {l.aliquotaPercentual}% ({reais(l.valorBruto)})
                    </div>
                    {l.descontosVales > 0 && (
                      <div style={{ fontSize: 11, color: "#dc2626", marginTop: 2 }}>
                        - {reais(l.descontosVales)} (Vale/Adiantamento)
                      </div>
                    )}
                  </td>

                  {/* Líquido a Pagar */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{reais(l.valorLiquidoPix)}</div>
                    {l.comprovantePixEndToEnd && (
                      <div
                        style={{
                          fontSize: 10,
                          fontFamily: "monospace",
                          color: "#15803d",
                          marginTop: 4,
                          background: "#f0fdf4",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        E2E: {l.comprovantePixEndToEnd.slice(0, 16)}...
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top" }}>
                    {l.status === "liberado_pagamento" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#fef3c7",
                          color: "#b45309",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <Clock size={12} /> Liberado p/ Pix
                      </span>
                    )}
                    {l.status === "pendente_aprovacao" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#f1f5f9",
                          color: "#475569",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <AlertCircle size={12} /> Pendente Aprovação
                      </span>
                    )}
                    {l.status === "liquidado_pix" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#dcfce7",
                          color: "#15803d",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 size={12} /> Liquidado no Pix
                      </span>
                    )}
                  </td>

                  {/* Ações */}
                  <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "center" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      {l.status === "pendente_aprovacao" && (
                        <button
                          type="button"
                          onClick={() => aprovarRepasse(l.id)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            padding: "6px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Aprovar
                        </button>
                      )}

                      {l.status === "liberado_pagamento" && (
                        <button
                          type="button"
                          onClick={() => liquidarPixBacen(l.id)}
                          disabled={processandoPixId === l.id}
                          style={{
                            background: "#059669",
                            color: "#ffffff",
                            border: "none",
                            padding: "6px 12px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Zap size={12} />
                          {processandoPixId === l.id ? "Pagando..." : "Pagar Pix"}
                        </button>
                      )}

                      {l.status === "liquidado_pix" && (
                        <button
                          type="button"
                          onClick={() => {
                            if (exibirToast) {
                              exibirToast(`Comprovante de transferência Pix enviado via WhatsApp para o beneficiário!`);
                            }
                          }}
                          style={{
                            background: "#f0fdf4",
                            border: "1px solid #bbf7d0",
                            color: "#15803d",
                            padding: "6px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NOVO REPASSE MANUAL */}
      {modalNovoRepasse && (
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
              maxWidth: 540,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Novo Lançamento de Comissão / Repasse
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoRepasse(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarNovoRepasse} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome do Profissional / Beneficiário:
                </label>
                <input
                  type="text"
                  placeholder="Ex: Valdir Pereira (Eletricista) ou Fernando Lins (Corretor)"
                  value={novoBeneficiario}
                  onChange={(e) => setNovoBeneficiario(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Papel Operacional:
                  </label>
                  <select
                    value={novoTipo}
                    onChange={(e) => setNovoTipo(e.target.value as LancamentoComissao["beneficiarioTipo"])}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="tecnico_obra">Técnico / Mão de Obra</option>
                    <option value="mestre_obras">Mestre de Obras</option>
                    <option value="corretor_imob">Corretor de Imóveis (CRECI)</option>
                    <option value="captador_parceiro">Captador / Parceiro</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Banco / Instituição:
                  </label>
                  <select
                    value={novoBanco}
                    onChange={(e) => setNovoBanco(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="Sicredi MT (748)">Sicredi MT (748)</option>
                    <option value="Banco do Brasil (001)">Banco do Brasil (001)</option>
                    <option value="Nubank (260)">Nubank (260)</option>
                    <option value="Sicoob (756)">Sicoob (756)</option>
                    <option value="Inter (077)">Inter (077)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Chave Pix do Beneficiário:
                </label>
                <input
                  type="text"
                  placeholder="CPF, Telefone, E-mail ou Chave Aleatória"
                  value={novaChavePix}
                  onChange={(e) => setNovaChavePix(e.target.value)}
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
                  Origem / Descrição da Obra ou Venda:
                </label>
                <input
                  type="text"
                  placeholder="Ex: OS-2026-105 ou Venda Casa Jardim Europa"
                  value={novaOrigem}
                  onChange={(e) => setNovaOrigem(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Base (R$):
                  </label>
                  <input
                    type="number"
                    value={novoValorBase}
                    onChange={(e) => setNovoValorBase(Number(e.target.value))}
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
                    % Alíquota:
                  </label>
                  <input
                    type="number"
                    value={novaAliquota}
                    onChange={(e) => setNovaAliquota(Number(e.target.value))}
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
                    Desc. Vales (R$):
                  </label>
                  <input
                    type="number"
                    value={novoDesconto}
                    onChange={(e) => setNovoDesconto(Number(e.target.value))}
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

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoRepasse(false)}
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
                    background: "#064e3b",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
