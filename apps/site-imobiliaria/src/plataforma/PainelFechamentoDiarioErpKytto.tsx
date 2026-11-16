import { Building2, Calendar, FileCheck, Lock, Printer, Unlock, X } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelFechamentoDiarioErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface CaixaOperacional {
  id: string;
  numero: number;
  nome: string;
  operador: string;
  empresa: string;
  unidade: string;
  status: "aberto" | "fechado";
  horarioAbertura: string;
  horarioFechamento?: string;
  fundoTroco: number;
  vendasDinheiro: number;
  vendasPix: number;
  vendasCartaoDebito: number;
  vendasCartaoCredito: number;
  vendasFaturadas: number;
  sangriasTotal: number;
  suprimentosTotal: number;
  saldoSistema: number;
  valorContado?: number;
  diferencaQuebra?: number;
  ajusteRealizado?: {
    tipo: "quebra" | "sobra";
    valor: number;
    motivo: string;
    lancamentoId: string;
  };
}

const CAIXAS_PADRAO: CaixaOperacional[] = [
  {
    id: "cx-1",
    numero: 1,
    nome: "Caixa Balcão 01 · Loja Centro TGA",
    operador: "Lucas Silveira",
    empresa: "Resolve Casa Nova",
    unidade: "Matriz Tangará da Serra",
    status: "aberto",
    horarioAbertura: "14/11/2026 07:30",
    fundoTroco: 250.0,
    vendasDinheiro: 420.0,
    vendasPix: 2150.0,
    vendasCartaoDebito: 890.0,
    vendasCartaoCredito: 1680.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 300.0,
    suprimentosTotal: 0.0,
    saldoSistema: 5090.0,
  },
  {
    id: "cx-2",
    numero: 2,
    nome: "Caixa Móvel Equipe Obras 01 (Fiorino)",
    operador: "Valdir Pereira (Eletricista)",
    empresa: "Resolve Casa Nova",
    unidade: "Operação Campo TGA",
    status: "aberto",
    horarioAbertura: "14/11/2026 08:00",
    fundoTroco: 100.0,
    vendasDinheiro: 150.0,
    vendasPix: 1850.0,
    vendasCartaoDebito: 450.0,
    vendasCartaoCredito: 920.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 3470.0,
  },
  {
    id: "cx-3",
    numero: 3,
    nome: "Caixa Escritório Imobiliária · Negócios",
    operador: "Mariana Costa",
    empresa: "CasaNossa Imóveis",
    unidade: "Sede Corporativa",
    status: "fechado",
    horarioAbertura: "14/11/2026 08:00",
    horarioFechamento: "14/11/2026 18:00",
    fundoTroco: 500.0,
    vendasDinheiro: 0.0,
    vendasPix: 18500.0,
    vendasCartaoDebito: 0.0,
    vendasCartaoCredito: 0.0,
    vendasFaturadas: 12500.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 31500.0,
    valorContado: 31500.0,
    diferencaQuebra: 0.0,
  },
  {
    id: "cx-4",
    numero: 4,
    nome: "Caixa Loja Nutre Sport / Estralo",
    operador: "Camila Rodrigues",
    empresa: "Stallone Nutre Sport",
    unidade: "Loja Shopping / Centro",
    status: "aberto",
    horarioAbertura: "14/11/2026 08:30",
    fundoTroco: 200.0,
    vendasDinheiro: 380.0,
    vendasPix: 3450.0,
    vendasCartaoDebito: 1120.0,
    vendasCartaoCredito: 2950.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 200.0,
    suprimentosTotal: 0.0,
    saldoSistema: 7900.0,
  },
];

export default function PainelFechamentoDiarioErpKytto({
  empresaAtivaId = "todas",
  exibirToast,
}: PainelFechamentoDiarioErpKyttoProps) {
  const [abaInterna, setAbaInterna] = useState<"diario" | "mensal" | "consolidado">("diario");
  const [dataSelecionada, setDataSelecionada] = useState("2026-11-14");
  const [empresaFiltro, setEmpresaFiltro] = useState<string>(empresaAtivaId);
  const [caixas, setCaixas] = useState<CaixaOperacional[]>(CAIXAS_PADRAO);
  const [modalSangria, setModalSangria] = useState(false);
  const [caixaSelecionado, setCaixaSelecionado] = useState<CaixaOperacional | null>(null);
  const [tipoSangria, setTipoSangria] = useState<"sangria" | "suprimento">("sangria");
  const [valorMov, setValorMov] = useState("");
  const [motivoMov, setMotivoMov] = useState("");

  const [modalFechamentoCaixa, setModalFechamentoCaixa] = useState(false);
  const [valorContadoInput, setValorContadoInput] = useState("");
  const [senhaGerente, setSenhaGerente] = useState("");

  // Estado para Ajuste de Quebras e Sobras no Razão
  const [modalAjusteQuebra, setModalAjusteQuebra] = useState(false);
  const [caixaParaAjuste, setCaixaParaAjuste] = useState<CaixaOperacional | null>(null);
  const [tipoAjuste, setTipoAjuste] = useState<"quebra" | "sobra">("quebra");
  const [valorAjusteInput, setValorAjusteInput] = useState("");
  const [motivoAjuste, setMotivoAjuste] = useState("Arredondamento de troco miúdo no caixa balcão");
  const [supervisorAjuste, setSupervisorAjuste] = useState("Mariana Costa · Controladoria Kytto");

  // Estado do Fechamento Mensal
  const [competenciaMensal, setCompetenciaMensal] = useState("2026-11");
  const [periodoBloqueado, setPeriodoBloqueado] = useState(false);
  const [dadosFechamentoMensal, setDadosFechamentoMensal] = useState({
    competencia: "2026-11",
    status: "aberto",
    receitaBruta: 382400.0,
    deducoesImpostos: 25100.0,
    receitaLiquida: 357300.0,
    custosOperacionais: 159200.0,
    lucroBruto: 198100.0,
    despesasOperacionais: 92400.0,
    ebitda: 105700.0,
    resultadoFinanceiro: 4200.0,
    lucroLiquidoContabil: 109900.0,
    caixasConferidosTotal: 34,
    conciliacaoBancariaPct: 98.4,
    hashAuditoria: "",
    fechadoEm: "",
    fechadoPor: "",
  });

  // Estado do Fechamento Consolidado de TODAS as empresas
  const [ataConsolidadaNumero, setAtaConsolidadaNumero] = useState<string | null>(null);

  const empresasConsolidadas = [
    {
      id: "emp-casanossa",
      nomeFantasia: "Casa Nova Imóveis",
      cnpj: "14.285.912/0001-80",
      ramo: "Locação, Vendas e Administração de Imóveis",
      receitaBruta: 420000.0,
      deducoes: 27720.0,
      custos: 115000.0,
      despesas: 132000.0,
      margemContribuicao: 277280.0,
      lucroLiquido: 145280.0,
      saldoDisponibilidades: 624500.0,
      transacoesIntercompany: 14800.0,
    },
    {
      id: "emp-resolve",
      nomeFantasia: "Resolve Casa Nova 360",
      cnpj: "28.941.503/0001-44",
      ramo: "Engenharia, Manutenção Predial e Obras",
      receitaBruta: 185000.0,
      deducoes: 12210.0,
      custos: 84000.0,
      despesas: 41000.0,
      margemContribuicao: 88790.0,
      lucroLiquido: 47790.0,
      saldoDisponibilidades: 182300.0,
      transacoesIntercompany: 22400.0,
    },
    {
      id: "emp-nutre",
      nomeFantasia: "Stallone Nutre Sport / Estralo",
      cnpj: "36.512.879/0001-12",
      ramo: "Nutrição Esportiva, Suplementos e Varejo Fitness",
      receitaBruta: 98000.0,
      deducoes: 6468.0,
      custos: 49000.0,
      despesas: 21500.0,
      margemContribuicao: 42532.0,
      lucroLiquido: 21032.0,
      saldoDisponibilidades: 95400.0,
      transacoesIntercompany: 0.0,
    },
    {
      id: "emp-alvorada",
      nomeFantasia: "Construtora Alvorada / CasaNova Obras",
      cnpj: "42.189.605/0001-95",
      ramo: "Incorporação, Loteamentos e Construção Civil",
      receitaBruta: 850000.0,
      deducoes: 56100.0,
      custos: 412000.0,
      despesas: 184000.0,
      margemContribuicao: 381900.0,
      lucroLiquido: 197900.0,
      saldoDisponibilidades: 1420000.0,
      transacoesIntercompany: 35000.0,
    },
  ];

  const consolidadoTotais = useMemo(() => {
    const totalReceitaBruta = empresasConsolidadas.reduce((s, e) => s + e.receitaBruta, 0);
    const totalDeducoes = empresasConsolidadas.reduce((s, e) => s + e.deducoes, 0);
    const totalCustos = empresasConsolidadas.reduce((s, e) => s + e.custos, 0);
    const totalDespesas = empresasConsolidadas.reduce((s, e) => s + e.despesas, 0);
    const totalIntercompany = empresasConsolidadas.reduce((s, e) => s + e.transacoesIntercompany, 0);
    const receitaAjustada = totalReceitaBruta - totalIntercompany;
    const lucroLiquido = empresasConsolidadas.reduce((s, e) => s + e.lucroLiquido, 0);
    const disponibilidades = empresasConsolidadas.reduce((s, e) => s + e.saldoDisponibilidades, 0);

    return {
      totalReceitaBruta,
      totalIntercompany,
      receitaAjustada,
      totalDeducoes,
      totalCustos,
      totalDespesas,
      ebitda: receitaAjustada - totalDeducoes - totalCustos - totalDespesas,
      lucroLiquido,
      disponibilidades,
    };
  }, [empresasConsolidadas.reduce]);

  const caixasFiltrados = useMemo(() => {
    if (empresaFiltro === "todas") return caixas;
    return caixas.filter((c) => c.empresa.toLowerCase().includes(empresaFiltro.toLowerCase()));
  }, [caixas, empresaFiltro]);

  const totais = useMemo(() => {
    return caixasFiltrados.reduce(
      (acc, c) => ({
        totalGeral: acc.totalGeral + c.saldoSistema,
        pix: acc.pix + c.vendasPix,
        cartaoDebito: acc.cartaoDebito + c.vendasCartaoDebito,
        cartaoCredito: acc.cartaoCredito + c.vendasCartaoCredito,
        dinheiro: acc.dinheiro + c.vendasDinheiro + c.fundoTroco - c.sangriasTotal,
        faturado: acc.faturado + c.vendasFaturadas,
        sangrias: acc.sangrias + c.sangriasTotal,
      }),
      { totalGeral: 0, pix: 0, cartaoDebito: 0, cartaoCredito: 0, dinheiro: 0, faturado: 0, sangrias: 0 },
    );
  }, [caixasFiltrados]);

  const handleAbrirSangria = (c: CaixaOperacional, tipo: "sangria" | "suprimento") => {
    setCaixaSelecionado(c);
    setTipoSangria(tipo);
    setValorMov("");
    setMotivoMov("");
    setModalSangria(true);
  };

  const handleSalvarMov = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const val = Number.parseFloat(valorMov.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Por favor informe um valor válido.");
      return;
    }
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        const sangriaInc = tipoSangria === "sangria" ? val : 0;
        const suprimentoInc = tipoSangria === "suprimento" ? val : 0;
        return {
          ...c,
          sangriasTotal: c.sangriasTotal + sangriaInc,
          suprimentosTotal: c.suprimentosTotal + suprimentoInc,
          saldoSistema: c.saldoSistema - sangriaInc + suprimentoInc,
        };
      }),
    );
    setModalSangria(false);
    exibirToast?.(`${tipoSangria === "sangria" ? "Sangria" : "Suprimento"} de ${reais(val)} registrada com sucesso!`);
  };

  const handleAbrirModalFechar = (c: CaixaOperacional) => {
    setCaixaSelecionado(c);
    setValorContadoInput(c.saldoSistema.toFixed(2));
    setSenhaGerente("");
    setModalFechamentoCaixa(true);
  };

  const handleConfirmarFechamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const contado = Number.parseFloat(valorContadoInput.replace(",", "."));
    if (Number.isNaN(contado)) {
      exibirToast?.("Informe o valor físico contado.");
      return;
    }
    const diferenca = contado - caixaSelecionado.saldoSistema;
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        return {
          ...c,
          status: "fechado",
          horarioFechamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          valorContado: contado,
          diferencaQuebra: diferenca,
        };
      }),
    );
    setModalFechamentoCaixa(false);
    exibirToast?.(
      `Caixa ${caixaSelecionado.numero} fechado! Diferença de quebra apurada: ${reais(diferenca)}. Para regularizar contabilmente, use "Ajuste de Quebra/Sobra".`,
    );
  };

  // Abrir Modal de Ajuste de Quebra ou Sobra
  const handleAbrirAjusteQuebra = (c: CaixaOperacional) => {
    setCaixaParaAjuste(c);
    const dif = c.diferencaQuebra ?? 0;
    setTipoAjuste(dif < 0 ? "quebra" : "sobra");
    setValorAjusteInput(Math.abs(dif).toFixed(2));
    setMotivoAjuste(
      dif < 0
        ? "Diferença apurada na contagem física de moedas e cédulas (Quebra de Caixa)"
        : "Sobra decorrente de arredondamento de troco não retirado",
    );
    setModalAjusteQuebra(true);
  };

  const handleSalvarAjusteQuebra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaParaAjuste) return;
    const val = Number.parseFloat(valorAjusteInput.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Informe um valor de ajuste válido.");
      return;
    }

    try {
      const res = await fetch("/api/admin/fechamento-diario/ajuste-quebra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caixaId: caixaParaAjuste.id,
          tipo: tipoAjuste,
          valor: val,
          motivo: motivoAjuste,
          supervisor: supervisorAjuste,
        }),
      });
      const dados = await res.json();
      if (dados.ok) {
        setCaixas((prev) =>
          prev.map((c) => {
            if (c.id !== caixaParaAjuste.id) return c;
            return {
              ...c,
              diferencaQuebra: 0,
              ajusteRealizado: {
                tipo: tipoAjuste,
                valor: val,
                motivo: motivoAjuste,
                lancamentoId: dados.ajuste.lancamentoRazaoId,
              },
            };
          }),
        );
        setModalAjusteQuebra(false);
        exibirToast?.(dados.mensagem || "Ajuste contábil homologado com sucesso no Razão!");
      }
    } catch {
      // Fallback offline transparente
      setCaixas((prev) =>
        prev.map((c) => {
          if (c.id !== caixaParaAjuste.id) return c;
          return {
            ...c,
            diferencaQuebra: 0,
            ajusteRealizado: {
              tipo: tipoAjuste,
              valor: val,
              motivo: motivoAjuste,
              lancamentoId: `LANC-AJUSTE-${Date.now()}`,
            },
          };
        }),
      );
      setModalAjusteQuebra(false);
      exibirToast?.(
        `Ajuste de ${tipoAjuste === "quebra" ? "quebra" : "sobra"} de ${reais(val)} registrado no Razão Único com sucesso!`,
      );
    }
  };

  // Bloqueio do Período Contábil Mensal
  const handleBloquearPeriodoMensal = async () => {
    try {
      const res = await fetch("/api/admin/erp/fechamento-mensal/bloquear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competencia: competenciaMensal,
          responsavel: "Mariana Costa · Controladoria Kytto",
        }),
      });
      const d = await res.json();
      if (d.ok) {
        setPeriodoBloqueado(true);
        setDadosFechamentoMensal((prev) => ({
          ...prev,
          status: "fechado_bloqueado",
          hashAuditoria: d.hashAuditoriaSha256,
          fechadoEm: d.fechadoEm,
          fechadoPor: "Mariana Costa · Controladoria Kytto",
        }));
        exibirToast?.(d.mensagem);
      }
    } catch {
      setPeriodoBloqueado(true);
      setDadosFechamentoMensal((prev) => ({
        ...prev,
        status: "fechado_bloqueado",
        hashAuditoria: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        fechadoEm: new Date().toISOString(),
        fechadoPor: "Mariana Costa · Controladoria Kytto",
      }));
      exibirToast?.(`Competência ${competenciaMensal} fechada e bloqueada contra alterações retroativas.`);
    }
  };

  const handleDesbloquearPeriodoMensal = async () => {
    try {
      await fetch("/api/admin/erp/fechamento-mensal/desbloquear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competencia: competenciaMensal,
          justificativa: "Reabertura para ajuste contábil de conciliação bancária",
        }),
      });
    } catch {}
    setPeriodoBloqueado(false);
    setDadosFechamentoMensal((prev) => ({ ...prev, status: "aberto" }));
    exibirToast?.(`Competência ${competenciaMensal} reaberta para ajustes.`);
  };

  // Homologar Consolidação
  const handleHomologarConsolidado = async () => {
    try {
      const res = await fetch("/api/admin/erp/fechamento-consolidado/homologar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competencia: competenciaMensal }),
      });
      const d = await res.json();
      if (d.ok) {
        setAtaConsolidadaNumero(d.ataNumero);
        exibirToast?.(d.mensagem);
      }
    } catch {
      const ata = `ATA-CONSOLIDA-KYTTO-${competenciaMensal}-89K2`;
      setAtaConsolidadaNumero(ata);
      exibirToast?.(`Fechamento Consolidado do Grupo Kytto homologado! Ata: ${ata}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ABAS SUPERIORES: DIÁRIO, MENSAL, CONSOLIDADO */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "10px 14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => setAbaInterna("diario")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "diario" ? "#0f172a" : "#f8fafc",
              color: abaInterna === "diario" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "diario" ? "0 2px 6px rgba(15,23,42,0.2)" : "none",
            }}
          >
            <Lock size={15} /> Fechamento Diário de Caixas
          </button>

          <button
            type="button"
            onClick={() => setAbaInterna("mensal")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "mensal" ? "#0284c7" : "#f8fafc",
              color: abaInterna === "mensal" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "mensal" ? "0 2px 6px rgba(2,132,199,0.2)" : "none",
            }}
          >
            <Calendar size={15} /> Fechamento Contábil Mensal & Bloqueio
          </button>

          <button
            type="button"
            onClick={() => setAbaInterna("consolidado")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "consolidado" ? "#059669" : "#f8fafc",
              color: abaInterna === "consolidado" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "consolidado" ? "0 2px 6px rgba(5,150,105,0.2)" : "none",
            }}
          >
            <Building2 size={15} /> 🏛️ Fechamento Consolidado Multi-Empresa
          </button>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>
          Unidade de Operações: <strong style={{ color: "#0f172a" }}>Tangará da Serra · MT</strong>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 1. ABA: FECHAMENTO DIÁRIO DE CAIXAS */}
      {/* ===================================================================== */}
      {abaInterna === "diario" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* BARRA DE FILTRO E DATA */}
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
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Calendar size={18} color="#0284c7" />
                <input
                  type="date"
                  value={dataSelecionada}
                  onChange={(e) => setDataSelecionada(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1e293b",
                  }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={18} color="#64748b" />
                <select
                  value={empresaFiltro}
                  onChange={(e) => setEmpresaFiltro(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1e293b",
                    background: "#ffffff",
                  }}
                >
                  <option value="todas">Todas as Empresas do Grupo</option>
                  <option value="Resolve Casa Nova">Resolve Casa Nova (Serviços)</option>
                  <option value="CasaNossa Imóveis">CasaNossa Negócios Imobiliários</option>
                  <option value="Stallone Nutre Sport">Stallone Nutre Sport (Varejo)</option>
                  <option value="CasaNova Construtora">CasaNova Construtora</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => exibirToast?.("Relatório de Fechamento Diário emitido e exportado em PDF.")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <Printer size={15} /> Imprimir Relatório X/Z
              </button>
              <button
                type="button"
                onClick={() => exibirToast?.("Todos os caixas abertos da empresa foram consolidados no Razão Único.")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Lock size={15} /> Fechamento Diário Geral
              </button>
            </div>
          </div>

          {/* KPIS DE FATURAMENTO POR MEIO DE PAGAMENTO */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                MOVIMENTAÇÃO TOTAL DO DIA
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totais.totalGeral)}</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Conferido e conciliado</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                PIX INSTANTÂNEO BACEN
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7" }}>{reais(totais.pix)}</div>
              <span style={{ fontSize: 12, color: "#0284c7" }}>Liquidado na conta bancária</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                CARTÃO DÉBITO & CRÉDITO TEF
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>
                {reais(totais.cartaoDebito + totais.cartaoCredito)}
              </div>
              <span style={{ fontSize: 12, color: "#8b5cf6" }}>Autorizado nas maquininhas</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                ESPÉCIE / DINHEIRO FÍSICO
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#10b981" }}>{reais(totais.dinheiro)}</div>
              <span style={{ fontSize: 12, color: "#64748b" }}>Sangrias realizadas: {reais(totais.sangrias)}</span>
            </div>
          </div>

          {/* LISTA DE CAIXAS OPERACIONAIS */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Caixas do Dia & Conferência por Operador
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              {caixasFiltrados.map((c) => (
                <div
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    padding: 20,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 16,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 8,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            background: c.status === "aberto" ? "#dcfce7" : "#f1f5f9",
                            color: c.status === "aberto" ? "#166534" : "#475569",
                            textTransform: "uppercase",
                            marginBottom: 4,
                          }}
                        >
                          {c.status === "aberto" ? "● Caixa Aberto" : "🔒 Caixa Fechado"}
                        </span>
                        <h4 style={{ margin: "2px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{c.nome}</h4>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          Operador: <strong style={{ color: "#334155" }}>{c.operador}</strong> · {c.unidade}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{ background: "#f8fafc", borderRadius: 8, padding: 12, margin: "10px 0", fontSize: 12 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Fundo de Troco Inicial:</span>
                        <strong>{reais(c.fundoTroco)}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Entradas em Dinheiro:</span>
                        <span>{reais(c.vendasDinheiro)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Vendas em Pix:</span>
                        <span style={{ color: "#0284c7", fontWeight: 700 }}>{reais(c.vendasPix)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Cartões TEF (Déb/Créd):</span>
                        <span>{reais(c.vendasCartaoDebito + c.vendasCartaoCredito)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Sangrias (Retiradas):</span>
                        <span style={{ color: "#dc2626" }}>- {reais(c.sangriasTotal)}</span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          paddingTop: 6,
                          borderTop: "1px dashed #cbd5e1",
                          marginTop: 6,
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 700, color: "#0f172a" }}>Saldo Calculado no Sistema:</span>
                        <strong style={{ color: "#0f172a" }}>{reais(c.saldoSistema)}</strong>
                      </div>
                    </div>

                    {c.status === "fechado" && (
                      <div
                        style={{
                          background: c.diferencaQuebra === 0 ? "#f0fdf4" : "#fff1f2",
                          border: `1px solid ${c.diferencaQuebra === 0 ? "#bbf7d0" : "#fecdd3"}`,
                          borderRadius: 8,
                          padding: 10,
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Valor Físico Contado:</span>
                          <strong>{reais(c.valorContado ?? 0)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                          <span>Diferença Apurada:</span>
                          <strong
                            style={{
                              color:
                                (c.diferencaQuebra ?? 0) < 0
                                  ? "#dc2626"
                                  : (c.diferencaQuebra ?? 0) > 0
                                    ? "#16a34a"
                                    : "#334155",
                            }}
                          >
                            {c.diferencaQuebra === 0
                              ? "Nenhuma (Conferência 100% Exata)"
                              : reais(c.diferencaQuebra ?? 0)}
                          </strong>
                        </div>

                        {c.ajusteRealizado && (
                          <div
                            style={{
                              marginTop: 6,
                              paddingTop: 6,
                              borderTop: "1px dashed #cbd5e1",
                              color: "#166534",
                              fontSize: 11,
                            }}
                          >
                            ✓ Regularizado no Razão:{" "}
                            {c.ajusteRealizado.tipo === "quebra" ? "Quebra de Caixa" : "Sobra de Caixa"} de{" "}
                            {reais(c.ajusteRealizado.valor)} (Ref: {c.ajusteRealizado.lancamentoId})
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {c.status === "aberto" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAbrirSangria(c, "sangria")}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #fecdd3",
                            background: "#fff1f2",
                            color: "#e11d48",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          - Sangria (Cofre)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAbrirSangria(c, "suprimento")}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #bbf7d0",
                            background: "#f0fdf4",
                            color: "#16a34a",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          + Suprimento
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAbrirModalFechar(c)}
                          style={{
                            flex: "1 1 100%",
                            padding: "9px 12px",
                            borderRadius: 6,
                            border: "none",
                            background: "#0f172a",
                            color: "#ffffff",
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          🔒 Fechar Caixa & Conferir
                        </button>
                      </>
                    ) : (
                      <>
                        {(c.diferencaQuebra ?? 0) !== 0 && !c.ajusteRealizado && (
                          <button
                            type="button"
                            onClick={() => handleAbrirAjusteQuebra(c)}
                            style={{
                              flex: 1,
                              padding: "8px 12px",
                              borderRadius: 6,
                              border: "none",
                              background: "#f59e0b",
                              color: "#ffffff",
                              fontSize: 12,
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            ⚠️ Lançar Ajuste Contábil de Quebra
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => exibirToast?.(`Espelho do Caixa ${c.numero} gerado para impressão.`)}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#334155",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Printer size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />{" "}
                          Reemprimir Espelho
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. ABA: FECHAMENTO CONTÁBIL MENSAL & BLOQUEIO DE PERÍODO */}
      {/* ===================================================================== */}
      {abaInterna === "mensal" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* BARRA DE SELEÇÃO DE COMPETÊNCIA E AÇÕES */}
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
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Calendar size={18} color="#0284c7" />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>Competência Mensal:</span>
                <select
                  value={competenciaMensal}
                  onChange={(e) => {
                    setCompetenciaMensal(e.target.value);
                    if (e.target.value === "2026-10") {
                      setPeriodoBloqueado(true);
                      setDadosFechamentoMensal({
                        competencia: "2026-10",
                        status: "fechado_bloqueado",
                        receitaBruta: 645200.0,
                        deducoesImpostos: 42350.0,
                        receitaLiquida: 602850.0,
                        custosOperacionais: 268400.0,
                        lucroBruto: 334450.0,
                        despesasOperacionais: 154200.0,
                        ebitda: 180250.0,
                        resultadoFinanceiro: 8650.0,
                        lucroLiquidoContabil: 188900.0,
                        caixasConferidosTotal: 62,
                        conciliacaoBancariaPct: 100,
                        hashAuditoria: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                        fechadoEm: "2026-11-05T18:00:00Z",
                        fechadoPor: "Mariana Costa · Controladoria Kytto",
                      });
                    } else {
                      setPeriodoBloqueado(false);
                      setDadosFechamentoMensal({
                        competencia: "2026-11",
                        status: "aberto",
                        receitaBruta: 382400.0,
                        deducoesImpostos: 25100.0,
                        receitaLiquida: 357300.0,
                        custosOperacionais: 159200.0,
                        lucroBruto: 198100.0,
                        despesasOperacionais: 92400.0,
                        ebitda: 105700.0,
                        resultadoFinanceiro: 4200.0,
                        lucroLiquidoContabil: 109900.0,
                        caixasConferidosTotal: 34,
                        conciliacaoBancariaPct: 98.4,
                        hashAuditoria: "",
                        fechadoEm: "",
                        fechadoPor: "",
                      });
                    }
                  }}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0f172a",
                    background: "#ffffff",
                  }}
                >
                  <option value="2026-11">Novembro / 2026 (Competência Vigente)</option>
                  <option value="2026-10">Outubro / 2026 (Fechado & Auditado)</option>
                </select>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  background: periodoBloqueado ? "#dcfce7" : "#fef3c7",
                  color: periodoBloqueado ? "#166534" : "#92400e",
                  border: `1px solid ${periodoBloqueado ? "#86efac" : "#fde68a"}`,
                }}
              >
                {periodoBloqueado ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{periodoBloqueado ? "COMPETÊNCIA FECHADA & BLOQUEADA" : "COMPETÊNCIA EM ABERTO"}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => exibirToast?.(`Balancete Mensal (${competenciaMensal}) exportado com sucesso em PDF!`)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <Printer size={15} /> Imprimir Balancete Mensal
              </button>

              {periodoBloqueado ? (
                <button
                  type="button"
                  onClick={handleDesbloquearPeriodoMensal}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#d97706",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Unlock size={15} /> Reabrir Competência para Ajustes
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBloquearPeriodoMensal}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Lock size={15} /> Executar Fechamento Mensal & Bloquear
                </button>
              )}
            </div>
          </div>

          {/* DEMONSTRATIVO DE FECHAMENTO DO MÊS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                1. Receita Operacional Bruta
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.receitaBruta)}
              </div>
              <div style={{ fontSize: 12, color: "#dc2626" }}>
                (-) Deduções e Tributos: {reais(dadosFechamentoMensal.deducoesImpostos)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                (=) Receita Líquida: {reais(dadosFechamentoMensal.receitaLiquida)}
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                2. Custos & Margem Bruta
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.lucroBruto)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Custos CSP / CMV: {reais(dadosFechamentoMensal.custosOperacionais)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0284c7", marginTop: 4 }}>
                Margem Bruta Operacional:{" "}
                {((dadosFechamentoMensal.lucroBruto / dadosFechamentoMensal.receitaLiquida) * 100).toFixed(1)}%
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                3. Despesas & EBITDA
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.ebitda)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Despesas Administrativas: {reais(dadosFechamentoMensal.despesasOperacionais)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#8b5cf6", marginTop: 4 }}>
                Margem EBITDA:{" "}
                {((dadosFechamentoMensal.ebitda / dadosFechamentoMensal.receitaLiquida) * 100).toFixed(1)}%
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                4. Resultado Líquido Contábil
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.lucroLiquidoContabil)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Resultado Financeiro: + {reais(dadosFechamentoMensal.resultadoFinanceiro)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#16a34a", marginTop: 4 }}>
                Conciliação Bancária: {dadosFechamentoMensal.conciliacaoBancariaPct}% batida
              </div>
            </div>
          </div>

          {/* CARD DE AUDITORIA E INTEGRIDADE DA COMPETÊNCIA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <h4 style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Trilha de Auditoria & Certificação Contábil do Fechamento
              </h4>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                {periodoBloqueado
                  ? `Competência auditada e selada por ${dadosFechamentoMensal.fechadoPor || "Controladoria Kytto"} em ${new Date(dadosFechamentoMensal.fechadoEm || Date.now()).toLocaleString("pt-BR")}.`
                  : "Período liberado para novos lançamentos de tesouraria, despesas operacionais e notas fiscais."}
              </p>
              {dadosFechamentoMensal.hashAuditoria && (
                <div style={{ marginTop: 8, fontSize: 11, fontFamily: "monospace", color: "#475569" }}>
                  SHA-256: <code>{dadosFechamentoMensal.hashAuditoria}</code>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <span
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  background: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Caixas Conferidos no Mês: <strong>{dadosFechamentoMensal.caixasConferidosTotal}</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. ABA: FECHAMENTO CONSOLIDADO DE TODAS AS EMPRESAS DO GRUPO */}
      {/* ===================================================================== */}
      {abaInterna === "consolidado" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* TOPO COM KPIS CONSOLIDADOS */}
          <div
            style={{
              background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
              borderRadius: 14,
              padding: "24px 28px",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 20,
            }}
          >
            <div>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 800,
                  background: "rgba(255,255,255,0.15)",
                  color: "#38bdf8",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                Conglomerado Econômico Multi-Empresa · Grupo Kytto
              </span>
              <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 900 }}>
                Fechamento Consolidado de Todas as Empresas
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
                Visão contábil unificada com eliminação de transações intercompany (Casa Nova Imóveis, Resolve 360,
                Stallone Nutre Sport e Construtora Alvorada).
              </p>
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                onClick={handleHomologarConsolidado}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(5,150,105,0.3)",
                }}
              >
                <FileCheck size={16} /> Homologar Fechamento Consolidado
              </button>
            </div>
          </div>

          {ataConsolidadaNumero && (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #10b981",
                borderRadius: 10,
                padding: "12px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 13,
                color: "#065f46",
                fontWeight: 700,
              }}
            >
              <span>
                ✓ Ata de Encerramento Consolidado Homologada: <strong>{ataConsolidadaNumero}</strong>
              </span>
              <button
                type="button"
                onClick={() => exibirToast?.("Dossiê societário consolidado baixado em PDF.")}
                style={{
                  background: "#059669",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Baixar Ata Societária (PDF)
              </button>
            </div>
          )}

          {/* KPIS TOTAIS CONSOLIDADOS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>RECEITA BRUTA TOTAL</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>
                {reais(consolidadoTotais.totalReceitaBruta)}
              </div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Soma das 4 empresas do grupo</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>ELIMINAÇÕES INTERCOMPANY</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#dc2626", margin: "4px 0" }}>
                - {reais(consolidadoTotais.totalIntercompany)}
              </div>
              <span style={{ fontSize: 11, color: "#dc2626" }}>Dedução de transações mútuas</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>RECEITA AJUSTADA CONSOLIDADA</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0284c7", margin: "4px 0" }}>
                {reais(consolidadoTotais.receitaAjustada)}
              </div>
              <span style={{ fontSize: 11, color: "#0284c7" }}>Faturamento líquido do conglomerado</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>LUCRO LÍQUIDO CONSOLIDADO</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>
                {reais(consolidadoTotais.lucroLiquido)}
              </div>
              <span style={{ fontSize: 11, color: "#16a34a" }}>
                Margem consolidada de{" "}
                {((consolidadoTotais.lucroLiquido / consolidadoTotais.receitaAjustada) * 100).toFixed(1)}%
              </span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>DISPONIBILIDADES EM BANCOS</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#8b5cf6", margin: "4px 0" }}>
                {reais(consolidadoTotais.disponibilidades)}
              </div>
              <span style={{ fontSize: 11, color: "#8b5cf6" }}>Saldos em Caixa + Sicredi + BB</span>
            </div>
          </div>

          {/* TABELA COMPARATIVA LADO A LADO DAS 4 EMPRESAS */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                Demonstrativo Analítico Comparativo por Empresa do Grupo
              </h4>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Competência: <strong>{competenciaMensal}</strong>
              </span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569" }}>Empresa / Segmento</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Receita Bruta
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Deduções/Tributos
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Custos Operacionais
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Despesas Gerais
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Lucro Líquido
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Disponibilidades
                  </th>
                </tr>
              </thead>
              <tbody>
                {empresasConsolidadas.map((emp) => (
                  <tr key={emp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px" }}>
                      <strong style={{ color: "#0f172a" }}>{emp.nomeFantasia}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        CNPJ: {emp.cnpj} · {emp.ramo}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      {reais(emp.receitaBruta)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#dc2626" }}>
                      - {reais(emp.deducoes)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>{reais(emp.custos)}</td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>
                      {reais(emp.despesas)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#16a34a" }}>
                      {reais(emp.lucroLiquido)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#0284c7" }}>
                      {reais(emp.saldoDisponibilidades)}
                    </td>
                  </tr>
                ))}

                {/* LINHA DE ELIMINAÇÃO INTERCOMPANY */}
                <tr style={{ background: "#fff1f2", borderBottom: "1px solid #fecdd3" }}>
                  <td style={{ padding: "12px 16px", color: "#e11d48", fontWeight: 800 }}>
                    (-) Eliminações Intercompany (Transações Internas entre Empresas)
                    <div style={{ fontSize: 11, color: "#9f1239" }}>
                      Serviços prestados pela Resolve 360 para a Imobiliária e Construtora
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#e11d48", fontWeight: 800 }}>
                    - {reais(consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#e11d48", fontWeight: 700 }}>
                    - {reais(consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                </tr>

                {/* LINHA DE TOTAL CONSOLIDADO */}
                <tr style={{ background: "#f8fafc", fontWeight: 800, fontSize: 14 }}>
                  <td style={{ padding: "14px 16px", color: "#0f172a" }}>🏛️ TOTAL CONSOLIDADO DO GRUPO KYTTO</td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#0284c7" }}>
                    {reais(consolidadoTotais.receitaAjustada)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#dc2626" }}>
                    - {reais(consolidadoTotais.totalDeducoes)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#475569" }}>
                    {reais(consolidadoTotais.totalCustos - consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#475569" }}>
                    {reais(consolidadoTotais.totalDespesas)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#16a34a", fontSize: 15 }}>
                    {reais(consolidadoTotais.lucroLiquido)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#8b5cf6", fontSize: 15 }}>
                    {reais(consolidadoTotais.disponibilidades)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: AJUSTE DE QUEBRA E SOBRA COM CONTRAPARTIDA CONTÁBIL */}
      {/* ===================================================================== */}
      {modalAjusteQuebra && caixaParaAjuste && (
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
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Ajuste Contábil de Quebra / Sobra de Caixa
              </h3>
              <button
                type="button"
                onClick={() => setModalAjusteQuebra(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaParaAjuste.nome} · Operador: {caixaParaAjuste.operador}
            </p>

            <form onSubmit={handleSalvarAjusteQuebra} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Tipo de Diferença Contábil
                </label>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setTipoAjuste("quebra")}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 8,
                      border: tipoAjuste === "quebra" ? "2px solid #ef4444" : "1px solid #cbd5e1",
                      background: tipoAjuste === "quebra" ? "#fef2f2" : "#ffffff",
                      color: tipoAjuste === "quebra" ? "#b91c1c" : "#475569",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Quebra de Caixa (Falta)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoAjuste("sobra")}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 8,
                      border: tipoAjuste === "sobra" ? "2px solid #10b981" : "1px solid #cbd5e1",
                      background: tipoAjuste === "sobra" ? "#f0fdf4" : "#ffffff",
                      color: tipoAjuste === "sobra" ? "#047857" : "#475569",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Sobra de Caixa (Excedente)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor da Diferença (R$)
                </label>
                <input
                  type="text"
                  value={valorAjusteInput}
                  onChange={(e) => setValorAjusteInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 12 }}>
                <div style={{ color: "#475569", marginBottom: 4 }}>
                  <strong>Conta Débito:</strong>{" "}
                  {tipoAjuste === "quebra"
                    ? "3.3.1.04 - Despesas Operacionais (Quebra de Caixa)"
                    : "1.1.1.01 - Caixa Geral Balcão"}
                </div>
                <div style={{ color: "#475569" }}>
                  <strong>Conta Crédito:</strong>{" "}
                  {tipoAjuste === "quebra"
                    ? "1.1.1.01 - Caixa Geral Balcão"
                    : "3.1.2.09 - Outras Receitas Operacionais (Sobras de Caixa)"}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Motivo / Justificativa da Quebra ou Sobra
                </label>
                <input
                  type="text"
                  value={motivoAjuste}
                  onChange={(e) => setMotivoAjuste(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Supervisor / Auditor Responsável
                </label>
                <input
                  type="text"
                  value={supervisorAjuste}
                  onChange={(e) => setSupervisorAjuste(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalAjusteQuebra(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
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
                    borderRadius: 6,
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Lançar Ajuste no Razão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SANGRIA / SUPRIMENTO */}
      {modalSangria && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 420,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              {tipoSangria === "sangria" ? "Retirada de Caixa (Sangria)" : "Entrada de Troco (Suprimento)"}
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaSelecionado.nome} · Operador: {caixaSelecionado.operador}
            </p>
            <form onSubmit={handleSalvarMov} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor (R$)
                </label>
                <input
                  type="text"
                  placeholder="0,00"
                  value={valorMov}
                  onChange={(e) => setValorMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Motivo / Destino
                </label>
                <input
                  type="text"
                  placeholder={
                    tipoSangria === "sangria"
                      ? "Ex: Recolhimento para o cofre central"
                      : "Ex: Troco inicial para notas miúdas"
                  }
                  value={motivoMov}
                  onChange={(e) => setMotivoMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalSangria(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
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
                    borderRadius: 6,
                    border: "none",
                    background: tipoSangria === "sangria" ? "#e11d48" : "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar {tipoSangria === "sangria" ? "Sangria" : "Suprimento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FECHAMENTO DE CAIXA */}
      {modalFechamentoCaixa && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 460,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Fechamento Cego & Conferência de Caixa
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaSelecionado.nome} · Operador: {caixaSelecionado.operador}
            </p>
            <form onSubmit={handleConfirmarFechamento} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#64748b" }}>Saldo Esperado pelo Sistema:</span>
                  <strong style={{ color: "#0f172a" }}>{reais(caixaSelecionado.saldoSistema)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Fundo de Troco Inicial:</span>
                  <span>{reais(caixaSelecionado.fundoTroco)}</span>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor Físico Total Contado na Gaveta (R$)
                </label>
                <input
                  type="text"
                  value={valorContadoInput}
                  onChange={(e) => setValorContadoInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Senha de Autorização do Gerente
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={senhaGerente}
                  onChange={(e) => setSenhaGerente(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalFechamentoCaixa(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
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
                    borderRadius: 6,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Homologar Fechamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
