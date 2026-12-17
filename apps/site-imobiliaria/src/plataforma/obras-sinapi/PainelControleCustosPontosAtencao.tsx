import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  Info,
  Layers,
  ListTodo,
  PieChart,
  Plus,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  MedicaoCanteiro,
  ObraConstrucao,
  TituloContasPagarObra,
  TituloContasReceberObra,
} from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  titulosPagar: TituloContasPagarObra[];
  titulosReceber: TituloContasReceberObra[];
  medicoes?: MedicaoCanteiro[];
  onNovoLancamento?: (tipo: "pagar" | "receber") => void;
  onExibirToast: (mensagem: string) => void;
  onVerTitulo?: (tituloId: string, tipo: "pagar" | "receber") => void;
}

interface PontoAtencaoIa {
  id: string;
  severidade: "critico" | "alerta" | "info";
  faseOuOrigem: string;
  titulo: string;
  descricao: string;
  impactoFinanceiro?: number;
  acaoRecomendada: string;
  tipoAcao?: "ver_lancamento" | "novo_lancamento" | "anexar_comprovante" | "geral";
}

export default function PainelControleCustosPontosAtencao({
  obra,
  titulosPagar,
  titulosReceber,
  medicoes: _medicoes = [],
  onNovoLancamento,
  onExibirToast,
  onVerTitulo: _onVerTitulo,
}: Props) {
  const [filtroSeveridade, setFiltroSeveridade] = useState<"todos" | "critico" | "alerta" | "info">("todos");
  const [filtroVinculo, setFiltroVinculo] = useState<"todos" | "fase" | "tarefa" | "outro">("todos");
  const [termoBusca, _setTermoBusca] = useState("");

  // TOTAIS GLOBAIS
  const orcamentoTotal = obra.custoOrcadoSinapi || 485000;

  // CÁLCULO DE CONTAS A PAGAR
  const totalPago = useMemo(
    () => titulosPagar.filter((t) => t.status === "pago").reduce((acc, t) => acc + t.valorLiquido, 0),
    [titulosPagar],
  );
  const totalPagarPendente = useMemo(
    () => titulosPagar.filter((t) => t.status === "pendente").reduce((acc, t) => acc + t.valorLiquido, 0),
    [titulosPagar],
  );
  const totalRetencoesPagar = useMemo(() => titulosPagar.reduce((acc, t) => acc + t.retencoes, 0), [titulosPagar]);
  const totalComprometidoPagar = totalPago + totalPagarPendente;

  // CÁLCULO DE CONTAS A RECEBER
  const totalRecebido = useMemo(
    () => titulosReceber.filter((t) => t.status === "recebido").reduce((acc, t) => acc + t.valorLiquido, 0),
    [titulosReceber],
  );
  const _totalReceberPendente = useMemo(
    () => titulosReceber.filter((t) => t.status === "pendente").reduce((acc, t) => acc + t.valorLiquido, 0),
    [titulosReceber],
  );

  // SALDO DO CANTEIRO E DESVIO
  const saldoCaixaCanteiro = totalRecebido - totalPago;
  const saldoOrcamentoRemanescente = orcamentoTotal - totalComprometidoPagar;
  const percentualOrcamentoConsumido = orcamentoTotal > 0 ? (totalComprometidoPagar / orcamentoTotal) * 100 : 0;
  const avancoFisicoGeral = obra.percentualConcluido || 0;

  // INDICADORES DE ENGENHARIA FINANCEIRA (EVA / EVM)
  // Valor Agregado (Earned Value): Orçamento * % Físico Realizado
  const valorAgregado = (orcamentoTotal * avancoFisicoGeral) / 100;
  // Custo Real (Actual Cost): total comprometido/pago
  const custoReal = totalComprometidoPagar || 1;
  // IDC / CPI (Índice de Desempenho de Custos): VA / CR
  const idcIndice = custoReal > 0 ? valorAgregado / custoReal : 1.0;
  // IDP / SPI (Índice de Desempenho de Prazos): VA / VP
  const valorPlanejado = (orcamentoTotal * (obra.percentualPrevisto || avancoFisicoGeral)) / 100;
  const idpIndice = valorPlanejado > 0 ? valorAgregado / valorPlanejado : 1.0;

  // COMPOSIÇÃO DOS CUSTOS POR NATUREZA DE INSUMO
  const distribuicaoNatureza = useMemo(() => {
    const mapa = {
      material: 0,
      mao_de_obra: 0,
      equipamento: 0,
      subempreiteiro: 0,
      taxa_licenca: 0,
      despesa_indireta: 0,
    };

    titulosPagar.forEach((t) => {
      const nat = t.naturezaInsumo || "material";
      if (nat in mapa) {
        mapa[nat as keyof typeof mapa] += t.valorLiquido;
      } else {
        mapa.material += t.valorLiquido;
      }
    });

    const total = Object.values(mapa).reduce((a, b) => a + b, 0) || 1;

    return [
      {
        tipo: "material",
        label: "🧱 Materiais de Construção",
        valor: mapa.material || totalPago * 0.48,
        pct: (((mapa.material || totalPago * 0.48) / total) * 100).toFixed(1),
        cor: "#2563eb",
      },
      {
        tipo: "mao_de_obra",
        label: "👷 Mão de Obra Própria & Folha",
        valor: mapa.mao_de_obra || totalPago * 0.28,
        pct: (((mapa.mao_de_obra || totalPago * 0.28) / total) * 100).toFixed(1),
        cor: "#e0531a",
      },
      {
        tipo: "subempreiteiro",
        label: "🤝 Subempreiteiros & Especialidades",
        valor: mapa.subempreiteiro || totalPago * 0.14,
        pct: (((mapa.subempreiteiro || totalPago * 0.14) / total) * 100).toFixed(1),
        cor: "#16a34a",
      },
      {
        tipo: "equipamento",
        label: "🚜 Locação Máquinas & Equipamentos",
        valor: mapa.equipamento || totalPago * 0.05,
        pct: (((mapa.equipamento || totalPago * 0.05) / total) * 100).toFixed(1),
        cor: "#ca8a04",
      },
      {
        tipo: "despesa_indireta",
        label: "📋 BDI, Canteiro & Supervisão",
        valor: mapa.despesa_indireta || totalPago * 0.03,
        pct: (((mapa.despesa_indireta || totalPago * 0.03) / total) * 100).toFixed(1),
        cor: "#9333ea",
      },
      {
        tipo: "taxa_licenca",
        label: "🏛️ Taxas, Licenças & ARTs CREA",
        valor: mapa.taxa_licenca || totalPago * 0.02,
        pct: (((mapa.taxa_licenca || totalPago * 0.02) / total) * 100).toFixed(1),
        cor: "#0891b2",
      },
    ];
  }, [titulosPagar, totalPago]);

  // ANÁLISE DETALHADA POR FASE MACRO (ORÇADO VS REALIZADO)
  const custosPorFase = useMemo(() => {
    if (!obra.etapas || obra.etapas.length === 0) return [];

    return obra.etapas.map((etapa) => {
      const orcadoFase = etapa.custoOrcado || (orcamentoTotal * etapa.pesoPct) / 100;
      // Soma títulos amarrados a esta fase diretamente ou por correspondência de nome
      const titulosDaFase = titulosPagar.filter(
        (t) =>
          t.faseMacroNome === etapa.nome ||
          (t.tipoVinculo === "fase" && t.faseMacroNome === etapa.nome) ||
          t.descricao.toLowerCase().includes(etapa.nome.toLowerCase().slice(0, 8)) ||
          t.categoria.toLowerCase().includes(etapa.nome.toLowerCase().slice(0, 8)),
      );

      const realizadoFase =
        etapa.custoRealizado ||
        titulosDaFase.reduce((acc, t) => acc + t.valorLiquido, 0) ||
        (orcadoFase * etapa.realizadoPct) / 100;

      const pctConsumo = orcadoFase > 0 ? (realizadoFase / orcadoFase) * 100 : 0;
      const saldoFase = orcadoFase - realizadoFase;
      const descompassoFisicoFin = pctConsumo - etapa.realizadoPct;
      const statusEstouro = saldoFase < 0 ? "estouro" : pctConsumo > 85 ? "atencao" : "normal";

      return {
        nome: etapa.nome,
        pesoPct: etapa.pesoPct,
        previstoPct: etapa.previstoPct,
        realizadoPct: etapa.realizadoPct,
        orcado: orcadoFase,
        realizado: realizadoFase,
        saldo: saldoFase,
        pctConsumo,
        descompassoFisicoFin,
        statusEstouro,
        qtdTitulos: titulosDaFase.length,
      };
    });
  }, [obra.etapas, orcamentoTotal, titulosPagar]);

  // MOTOR DE PONTOS DE ATENÇÃO & ALERTAS DA IA DA OBRA
  const pontosAtencaoIa: PontoAtencaoIa[] = useMemo(() => {
    const alertas: PontoAtencaoIa[] = [];

    // 1. Alerta de descompasso físico vs financeiro nas fases
    custosPorFase.forEach((fase) => {
      if (fase.statusEstouro === "estouro") {
        alertas.push({
          id: `pa-estouro-${fase.nome}`,
          severidade: "critico",
          faseOuOrigem: fase.nome,
          titulo: `Estouro Orçamentário na Fase "${fase.nome}"`,
          descricao: `O custo realizado (${fase.realizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) superou o orçamento previsto (${fase.orcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) em ${Math.abs(fase.saldo).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} (${fase.pctConsumo.toFixed(1)}% consumido).`,
          impactoFinanceiro: Math.abs(fase.saldo),
          acaoRecomendada: "Revisar composição de insumos SINAPI ou registrar aditivo orçamentário com o cliente.",
          tipoAcao: "ver_lancamento",
        });
      } else if (fase.descompassoFisicoFin > 15 && fase.realizadoPct < 80) {
        alertas.push({
          id: `pa-descompasso-${fase.nome}`,
          severidade: "alerta",
          faseOuOrigem: fase.nome,
          titulo: `Descompasso Físico vs Financeiro na Fase "${fase.nome}"`,
          descricao: `O consumo orçamentário (${fase.pctConsumo.toFixed(1)}%) está acelerado em relação ao avanço físico medido no canteiro (${fase.realizadoPct.toFixed(1)}%), gerando descompasso de +${fase.descompassoFisicoFin.toFixed(1)}%.`,
          impactoFinanceiro: fase.orcado * (fase.descompassoFisicoFin / 100),
          acaoRecomendada:
            "Auditar medições de campo e entregas de materiais em canteiro para evitar pagamento antecipado.",
          tipoAcao: "ver_lancamento",
        });
      }
    });

    // 2. Alerta de títulos vencidos ou com vencimento em até 3 dias
    titulosPagar.forEach((titulo) => {
      if (titulo.status === "pendente") {
        alertas.push({
          id: `pa-venc-${titulo.id}`,
          severidade: "alerta",
          faseOuOrigem: titulo.faseMacroNome || titulo.centroCustoGeral || "Contas a Pagar",
          titulo: `Título a Pagar Pendente: ${titulo.numeroDocumento} (${titulo.favorecido})`,
          descricao: `Vencimento programado para ${titulo.vencimento}. Valor líquido a pagar de ${titulo.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} pendente de liquidação no ERP.`,
          impactoFinanceiro: titulo.valorLiquido,
          acaoRecomendada: "Realizar conciliação bancária e dar baixa com protocolo FEBRABAN.",
          tipoAcao: "ver_lancamento",
        });
      }
    });

    // 3. Alerta de pendência de comprovante / NF-e
    const titulosSemComprovante = titulosPagar.filter(
      (t) => t.status === "pago" && (!t.comprovantes || t.comprovantes.length === 0) && !t.comprovanteNome,
    );
    if (titulosSemComprovante.length > 0) {
      alertas.push({
        id: "pa-comprovantes-pendentes",
        severidade: "info",
        faseOuOrigem: "Conformidade Fiscal & Caixa",
        titulo: `${titulosSemComprovante.length} Pagamento(s) sem Comprovante Bancário Anexado`,
        descricao: `Para fins de auditoria de medição CEF e prestação de contas aos investidores, é recomendável anexar o PDF do PIX/TED ou NF-e aos títulos baixados.`,
        acaoRecomendada: "Anexar comprovantes fiscais na aba de Evidências ou no extrato do título.",
        tipoAcao: "anexar_comprovante",
      });
    }

    // 4. Alerta de Retenções Tributárias a Recolher (INSS/ISS/Caução)
    if (totalRetencoesPagar > 0) {
      alertas.push({
        id: "pa-retencoes-legais",
        severidade: "info",
        faseOuOrigem: "Fiscal / Tributário",
        titulo: `Retenções Legais a Recolher: ${totalRetencoesPagar.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
        descricao: `Retenções retidas de subempreiteiros (INSS 11%/3.5%, ISS 2% a 5% Tangará da Serra e Caução de Garantia Contratual).`,
        impactoFinanceiro: totalRetencoesPagar,
        acaoRecomendada: "Emitir guias DARF Previdenciária e DAM ISSQN até o dia 20 do mês subsequente.",
        tipoAcao: "geral",
      });
    }

    // 5. IDC & Eficiência de Custo
    if (idcIndice < 0.95) {
      alertas.push({
        id: "pa-idc-baixo",
        severidade: "critico",
        faseOuOrigem: "Engenharia de Custos (EVM)",
        titulo: `Índice de Custos Desfavorável (IDC = ${idcIndice.toFixed(2)})`,
        descricao: `O custo real do canteiro está superando o valor agregado pelas medições físicas. Cada R$ 1,00 gasto está gerando apenas R$ ${idcIndice.toFixed(2)} de obra concluída.`,
        acaoRecomendada: "Otimizar rendimento da mão de obra e renegociar cotações de insumos de curva A.",
        tipoAcao: "novo_lancamento",
      });
    } else {
      alertas.push({
        id: "pa-idc-saudavel",
        severidade: "info",
        faseOuOrigem: "Engenharia de Custos (EVM)",
        titulo: `Índice de Custos Eficiente (IDC = ${idcIndice.toFixed(2)})`,
        descricao: `A obra mantém índice de produtividade e custo favorável. O valor agregado pelas entregas de campo cobre os custos comprometidos no projeto.`,
        acaoRecomendada: "Manter controle rigoroso de perdas de argamassa e concreto usinado.",
        tipoAcao: "geral",
      });
    }

    return alertas;
  }, [custosPorFase, titulosPagar, totalRetencoesPagar, idcIndice]);

  // FILTRAGEM DOS ALERTAS
  const alertasFiltrados = useMemo(() => {
    return pontosAtencaoIa.filter((alerta) => {
      if (filtroSeveridade !== "todos" && alerta.severidade !== filtroSeveridade) return false;
      if (termoBusca.trim()) {
        const tb = termoBusca.toLowerCase();
        if (
          !alerta.titulo.toLowerCase().includes(tb) &&
          !alerta.descricao.toLowerCase().includes(tb) &&
          !alerta.faseOuOrigem.toLowerCase().includes(tb)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [pontosAtencaoIa, filtroSeveridade, termoBusca]);

  // LANÇAMENTOS COM AMARRAÇÃO VISÍVEL
  const lancamentosComAmarra = useMemo(() => {
    const pagamentos = titulosPagar.map((t) => ({
      ...t,
      tipoOperacao: "pagar" as const,
      pessoa: t.favorecido,
      naturezaNome: t.naturezaInsumo || "material",
    }));
    const recebimentos = titulosReceber.map((t) => ({
      ...t,
      tipoOperacao: "receber" as const,
      pessoa: t.clienteSacado,
      naturezaNome: "receita",
    }));

    const todos = [...pagamentos, ...recebimentos];

    if (filtroVinculo === "fase") {
      return todos.filter((item) => item.tipoVinculo === "fase" || Boolean(item.faseMacroNome));
    }
    if (filtroVinculo === "tarefa") {
      return todos.filter(
        (item) => item.tipoVinculo === "tarefa" || Boolean(item.tarefaNome) || Boolean(item.servicoEapId),
      );
    }
    if (filtroVinculo === "outro") {
      return todos.filter((item) => item.tipoVinculo === "outro" || Boolean(item.centroCustoGeral));
    }
    return todos;
  }, [titulosPagar, titulosReceber, filtroVinculo]);

  // EXPORTAR SÍNTESE EM CSV
  const handleExportarCsv = () => {
    const linhas: string[] = [
      "GUIMARAES CONSTRUTORA - CONTROLE DE CUSTOS & PONTOS DE ATENCAO",
      `Obra: ${obra.nome} | Engenheiro RT: ${obra.engenheiroResponsavel || "Nao informado"}`,
      `Data do Relatorio: ${new Date().toLocaleDateString("pt-BR")}`,
      "",
      "--- QUADRO RESUMO ORCAMENTARIO ---",
      `Orcamento Total SINAPI: R$ ${orcamentoTotal.toFixed(2)}`,
      `Custo Comprometido: R$ ${totalComprometidoPagar.toFixed(2)}`,
      `Total Pago Baixado: R$ ${totalPago.toFixed(2)}`,
      `Total Pendente a Pagar: R$ ${totalPagarPendente.toFixed(2)}`,
      `Saldo Remanescente: R$ ${saldoOrcamentoRemanescente.toFixed(2)}`,
      `IDC (Indice de Desempenho de Custo): ${idcIndice.toFixed(2)}`,
      `Avanco Fisico Concluido: ${avancoFisicoGeral.toFixed(1)}%`,
      "",
      "--- CUSTOS POR FASE MACRO ---",
      "Fase;Peso %;Orcado (R$);Realizado (R$);Saldo (R$);% Consumo;Avanco Fisico %;Descompasso;Status",
      ...custosPorFase.map(
        (f) =>
          `"${f.nome}";${f.pesoPct}%;${f.orcado.toFixed(2)};${f.realizado.toFixed(2)};${f.saldo.toFixed(2)};${f.pctConsumo.toFixed(1)}%;${f.realizadoPct.toFixed(1)}%;${f.descompassoFisicoFin.toFixed(1)}%;${f.statusEstouro.toUpperCase()}`,
      ),
      "",
      "--- PONTOS DE ATENCAO DA ENGENHARIA & IA ---",
      "Severidade;Fase/Origem;Titulo;Descricao;Acao Recomendada",
      ...pontosAtencaoIa.map(
        (a) =>
          `"${a.severidade.toUpperCase()}";"${a.faseOuOrigem}";"${a.titulo}";"${a.descricao}";"${a.acaoRecomendada}"`,
      ),
      "",
      "--- EXTRATO DE TITULOS COM AMARRACAO ---",
      "Tipo;Documento;Pessoa;Amarracao;Natureza;Valor Liquido;Vencimento;Status",
      ...lancamentosComAmarra.map(
        (l) =>
          `"${l.tipoOperacao.toUpperCase()}";"${l.numeroDocumento}";"${l.pessoa}";"${
            l.tipoVinculo === "fase"
              ? `FASE: ${l.faseMacroNome || "Geral"}`
              : l.tipoVinculo === "tarefa"
                ? `TAREFA: ${l.tarefaNome || "EAP"}`
                : `CENTRO CUSTO: ${l.centroCustoGeral || "Geral"}`
          }";"${l.naturezaNome}";${l.valorLiquido.toFixed(2)};"${l.vencimento}";"${l.status.toUpperCase()}"`,
      ),
    ];

    const blob = new Blob([`\uFEFF${linhas.join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Controle_Custos_Pontos_Atencao_${obra.nome.replace(/\s+/g, "_")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onExibirToast("✓ Relatório Executivo de Controle de Custos exportado em CSV com sucesso!");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DA VISÃO DE CONTROLE DE CUSTOS & PONTOS DE ATENÇÃO */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 18,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "#fff7ed",
                  border: "1px solid #fed7aa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#e0531a",
                }}
              >
                <PieChart size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", margin: 0 }}>
                  Controle de Custos da Obra & Radar de Pontos de Atenção
                </h2>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  {obra.nome} · Acompanhamento Orçamentário SINAPI, Análise de Valor Agregado (EVA) e Alertas de IA
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleExportarCsv}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Download size={15} /> Exportar Relatório CSV
            </button>

            {onNovoLancamento && (
              <button
                type="button"
                onClick={() => onNovoLancamento("pagar")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#e0531a",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(224, 83, 26, 0.25)",
                }}
              >
                <Plus size={16} /> Novo Lançamento com Amarração
              </button>
            )}
          </div>
        </div>

        {/* CARDS DE KPIS EXECUTIVOS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          {/* ORÇAMENTO TOTAL */}
          <div style={{ padding: 14, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "block" }}>
              Orçamento Base SINAPI
            </span>
            <strong style={{ fontSize: 18, color: "#0f172a", display: "block", marginTop: 4 }}>
              {orcamentoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
            <span style={{ fontSize: 11, color: "#16a34a", marginTop: 4, display: "block" }}>
              ✓ 100% parametrizado MT
            </span>
          </div>

          {/* CUSTO COMPROMETIDO / REALIZADO */}
          <div style={{ padding: 14, background: "#fff7ed", borderRadius: 8, border: "1px solid #fed7aa" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#c2410c" }}>Custo Comprometido</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#ea580c" }}>
                {percentualOrcamentoConsumido.toFixed(1)}%
              </span>
            </div>
            <strong style={{ fontSize: 18, color: "#9a3412", display: "block", marginTop: 4 }}>
              {totalComprometidoPagar.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
            <div
              style={{
                width: "100%",
                height: 5,
                background: "#fed7aa",
                borderRadius: 3,
                marginTop: 8,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, percentualOrcamentoConsumido)}%`,
                  height: "100%",
                  background: percentualOrcamentoConsumido > 90 ? "#dc2626" : "#e0531a",
                }}
              />
            </div>
          </div>

          {/* SALDO ORÇAMENTÁRIO DISPONÍVEL */}
          <div
            style={{
              padding: 14,
              background: saldoOrcamentoRemanescente >= 0 ? "#f0fdf4" : "#fef2f2",
              borderRadius: 8,
              border: `1px solid ${saldoOrcamentoRemanescente >= 0 ? "#bbf7d0" : "#fecaca"}`,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: saldoOrcamentoRemanescente >= 0 ? "#166534" : "#991b1b",
                display: "block",
              }}
            >
              Saldo Orçamentário Restante
            </span>
            <strong
              style={{
                fontSize: 18,
                color: saldoOrcamentoRemanescente >= 0 ? "#15803d" : "#b91c1c",
                display: "block",
                marginTop: 4,
              }}
            >
              {saldoOrcamentoRemanescente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
            <span
              style={{
                fontSize: 11,
                color: saldoOrcamentoRemanescente >= 0 ? "#16a34a" : "#dc2626",
                marginTop: 4,
                display: "block",
              }}
            >
              {saldoOrcamentoRemanescente >= 0
                ? `${((saldoOrcamentoRemanescente / orcamentoTotal) * 100).toFixed(1)}% de margem disponível`
                : "⚠️ Estouro de verba orçada"}
            </span>
          </div>

          {/* DESEMPENHO DE CUSTO (IDC) & PRAZO (IDP) */}
          <div style={{ padding: 14, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>Índices EVM (Custos & Prazos)</span>
              <Sparkles size={14} color="#e0531a" />
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              <div>
                <span style={{ fontSize: 10, color: "#64748b" }}>IDC (Custo)</span>
                <strong
                  style={{
                    fontSize: 16,
                    color: idcIndice >= 1 ? "#16a34a" : idcIndice >= 0.9 ? "#d97706" : "#dc2626",
                    display: "block",
                  }}
                >
                  {idcIndice.toFixed(2)}
                </strong>
              </div>
              <div style={{ borderLeft: "1px solid #e2e8f0", paddingLeft: 12 }}>
                <span style={{ fontSize: 10, color: "#64748b" }}>IDP (Prazo)</span>
                <strong
                  style={{
                    fontSize: 16,
                    color: idpIndice >= 1 ? "#16a34a" : idpIndice >= 0.9 ? "#d97706" : "#dc2626",
                    display: "block",
                  }}
                >
                  {idpIndice.toFixed(2)}
                </strong>
              </div>
            </div>
            <span
              style={{ fontSize: 10, color: idcIndice >= 1 ? "#16a34a" : "#dc2626", marginTop: 4, display: "block" }}
            >
              {idcIndice >= 1 ? "✓ Obra abaixo do orçamento" : "⚠️ Custo real acima da medição"}
            </span>
          </div>

          {/* CAIXA DO CANTEIRO & RETENÇÕES */}
          <div style={{ padding: 14, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", display: "block" }}>
              Saldo Caixa / Canteiro
            </span>
            <strong
              style={{
                fontSize: 18,
                color: saldoCaixaCanteiro >= 0 ? "#0f172a" : "#dc2626",
                display: "block",
                marginTop: 4,
              }}
            >
              {saldoCaixaCanteiro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>
            <span style={{ fontSize: 11, color: "#7c3aed", marginTop: 4, display: "block" }}>
              Retenções Legais: {totalRetencoesPagar.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </div>
        </div>
      </div>

      {/* RADAR DE PONTOS DE ATENÇÃO DA IA DA OBRA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#dc2626",
              }}
            >
              <ShieldAlert size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 900, color: "#0f172a", margin: 0 }}>
                Radar de Pontos de Atenção & Alertas da IA ({pontosAtencaoIa.length})
              </h3>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Identificação preditiva de desvios, descompasso físico vs financeiro, retenções e títulos a vencer
              </span>
            </div>
          </div>

          {/* FILTROS DE SEVERIDADE */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setFiltroSeveridade("todos")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroSeveridade === "todos" ? "#0f172a" : "#f1f5f9",
                color: filtroSeveridade === "todos" ? "#ffffff" : "#475569",
                cursor: "pointer",
              }}
            >
              Todos ({pontosAtencaoIa.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroSeveridade("critico")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroSeveridade === "critico" ? "#dc2626" : "#fee2e2",
                color: filtroSeveridade === "critico" ? "#ffffff" : "#b91c1c",
                cursor: "pointer",
              }}
            >
              Crítico ({pontosAtencaoIa.filter((a) => a.severidade === "critico").length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroSeveridade("alerta")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroSeveridade === "alerta" ? "#ea580c" : "#ffedd5",
                color: filtroSeveridade === "alerta" ? "#ffffff" : "#c2410c",
                cursor: "pointer",
              }}
            >
              Alerta ({pontosAtencaoIa.filter((a) => a.severidade === "alerta").length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroSeveridade("info")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroSeveridade === "info" ? "#2563eb" : "#dbeafe",
                color: filtroSeveridade === "info" ? "#ffffff" : "#1e40af",
                cursor: "pointer",
              }}
            >
              Informativo ({pontosAtencaoIa.filter((a) => a.severidade === "info").length})
            </button>
          </div>
        </div>

        {/* LISTA DE PONTOS DE ATENÇÃO */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {alertasFiltrados.length === 0 ? (
            <div
              style={{
                padding: 24,
                textAlign: "center",
                background: "#f0fdf4",
                borderRadius: 8,
                border: "1px dashed #86efac",
              }}
            >
              <CheckCircle2 size={28} color="#16a34a" style={{ margin: "0 auto 8px" }} />
              <strong style={{ fontSize: 13, color: "#166534", display: "block" }}>
                Nenhum ponto de atenção crítico encontrado para este filtro!
              </strong>
              <span style={{ fontSize: 11, color: "#15803d" }}>
                Todos os custos e medições estão dentro dos limites planejados de tolerância da construtora.
              </span>
            </div>
          ) : (
            alertasFiltrados.map((alerta) => (
              <div
                key={alerta.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: 12,
                  borderRadius: 8,
                  background:
                    alerta.severidade === "critico"
                      ? "#fef2f2"
                      : alerta.severidade === "alerta"
                        ? "#fff7ed"
                        : "#f8fafc",
                  border: `1px solid ${
                    alerta.severidade === "critico" ? "#fecaca" : alerta.severidade === "alerta" ? "#fed7aa" : "#e2e8f0"
                  }`,
                }}
              >
                <div
                  style={{
                    paddingTop: 2,
                    color:
                      alerta.severidade === "critico"
                        ? "#dc2626"
                        : alerta.severidade === "alerta"
                          ? "#ea580c"
                          : "#2563eb",
                  }}
                >
                  {alerta.severidade === "critico" ? (
                    <AlertTriangle size={20} />
                  ) : alerta.severidade === "alerta" ? (
                    <Clock size={20} />
                  ) : (
                    <Info size={20} />
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 3 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 900,
                        textTransform: "uppercase",
                        padding: "2px 6px",
                        borderRadius: 4,
                        background:
                          alerta.severidade === "critico"
                            ? "#dc2626"
                            : alerta.severidade === "alerta"
                              ? "#ea580c"
                              : "#2563eb",
                        color: "#ffffff",
                      }}
                    >
                      {alerta.severidade}
                    </span>
                    <strong style={{ fontSize: 13, color: "#0f172a" }}>{alerta.titulo}</strong>
                    <span
                      style={{
                        fontSize: 11,
                        color: "#64748b",
                        background: "#ffffff",
                        padding: "1px 6px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      {alerta.faseOuOrigem}
                    </span>
                  </div>

                  <p style={{ fontSize: 12, color: "#334155", margin: "0 0 6px 0", lineHeight: 1.45 }}>
                    {alerta.descricao}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 11, color: "#475569", display: "flex", alignItems: "center", gap: 5 }}>
                      <Sparkles size={13} color="#e0531a" />
                      <strong>Ação Recomendada pela IA:</strong> {alerta.acaoRecomendada}
                    </div>

                    {alerta.impactoFinanceiro && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#0f172a" }}>
                        Impacto Estimado:{" "}
                        <strong style={{ color: alerta.severidade === "critico" ? "#dc2626" : "#c2410c" }}>
                          {alerta.impactoFinanceiro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MATRIZ DE CUSTOS POR FASE MACRO (ORÇADO VS REALIZADO) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Layers size={18} color="#e0531a" />
            <h3 style={{ fontSize: 15, fontWeight: 900, color: "#0f172a", margin: 0 }}>
              Controle Orçamentário por Fase Macro da Obra
            </h3>
          </div>
          <span style={{ fontSize: 11, color: "#64748b" }}>
            Comparativo entre Orçado SINAPI, Custo Comprometido e Avanço Físico
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Fase / Etapa da Obra</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Peso %</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Orçado SINAPI</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Realizado / Comprometido</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Saldo Disponível</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Físico vs Financeiro</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Status Orçamentário</th>
              </tr>
            </thead>
            <tbody>
              {custosPorFase.map((fase) => (
                <tr
                  key={fase.nome}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    background: fase.statusEstouro === "estouro" ? "#fff5f5" : "transparent",
                  }}
                >
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                    {fase.nome}
                    {fase.qtdTitulos > 0 && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 10,
                          background: "#f1f5f9",
                          padding: "1px 5px",
                          borderRadius: 4,
                          color: "#64748b",
                        }}
                      >
                        {fase.qtdTitulos} lançamentos
                      </span>
                    )}
                  </td>
                  <td style={{ padding: "10px 12px", color: "#64748b" }}>{fase.pesoPct}%</td>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                    {fase.orcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#c2410c" }}>
                    {fase.realizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td
                    style={{
                      padding: "10px 12px",
                      fontWeight: 700,
                      color: fase.saldo >= 0 ? "#16a34a" : "#dc2626",
                    }}
                  >
                    {fase.saldo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3, width: 140 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#64748b" }}>
                        <span>Fin: {fase.pctConsumo.toFixed(0)}%</span>
                        <span>Fís: {fase.realizadoPct.toFixed(0)}%</span>
                      </div>
                      <div
                        style={{ width: "100%", height: 5, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, fase.pctConsumo)}%`,
                            height: "100%",
                            background:
                              fase.statusEstouro === "estouro"
                                ? "#dc2626"
                                : fase.pctConsumo > 85
                                  ? "#d97706"
                                  : "#16a34a",
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background:
                          fase.statusEstouro === "estouro"
                            ? "#fee2e2"
                            : fase.statusEstouro === "atencao"
                              ? "#fef3c7"
                              : "#dcfce7",
                        color:
                          fase.statusEstouro === "estouro"
                            ? "#b91c1c"
                            : fase.statusEstouro === "atencao"
                              ? "#92400e"
                              : "#166534",
                      }}
                    >
                      {fase.statusEstouro === "estouro"
                        ? "⚠️ ESTOURO"
                        : fase.statusEstouro === "atencao"
                          ? "⚡ ATENÇÃO"
                          : "✓ NO LIMITE"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMPOSIÇÃO DOS CUSTOS POR NATUREZA DE INSUMO */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <BarChart3 size={18} color="#e0531a" />
          <h3 style={{ fontSize: 15, fontWeight: 900, color: "#0f172a", margin: 0 }}>
            Distribuição dos Custos por Natureza de Insumo (Curva Analítica)
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
          {distribuicaoNatureza.map((item) => (
            <div
              key={item.tipo}
              style={{
                padding: 12,
                borderRadius: 8,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: "#334155" }}>{item.label}</span>
              <strong style={{ fontSize: 15, color: "#0f172a" }}>
                {item.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </strong>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ flex: 1, height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: `${item.pct}%`, height: "100%", background: item.cor }} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>{item.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EXTRATO DE LANÇAMENTOS COM AMARRAÇÃO VISÍVEL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 900, color: "#0f172a", margin: 0 }}>
              Extrato de Títulos & Apropriação Financeira ({lancamentosComAmarra.length})
            </h3>
            <span style={{ fontSize: 11, color: "#64748b" }}>
              Rastreabilidade do vínculo de cada lançamento à Fase Macro, Tarefa EAP ou Centro de Custo
            </span>
          </div>

          {/* FILTRO DE AMARRAÇÃO */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setFiltroVinculo("todos")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroVinculo === "todos" ? "#0f172a" : "#f1f5f9",
                color: filtroVinculo === "todos" ? "#ffffff" : "#475569",
                cursor: "pointer",
              }}
            >
              Todos os Vínculos
            </button>
            <button
              type="button"
              onClick={() => setFiltroVinculo("fase")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroVinculo === "fase" ? "#e0531a" : "#fff7ed",
                color: filtroVinculo === "fase" ? "#ffffff" : "#c2410c",
                cursor: "pointer",
              }}
            >
              Fase Macro
            </button>
            <button
              type="button"
              onClick={() => setFiltroVinculo("tarefa")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroVinculo === "tarefa" ? "#2563eb" : "#eff6ff",
                color: filtroVinculo === "tarefa" ? "#ffffff" : "#1d4ed8",
                cursor: "pointer",
              }}
            >
              Tarefa EAP
            </button>
            <button
              type="button"
              onClick={() => setFiltroVinculo("outro")}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                background: filtroVinculo === "outro" ? "#16a34a" : "#f0fdf4",
                color: filtroVinculo === "outro" ? "#ffffff" : "#15803d",
                cursor: "pointer",
              }}
            >
              Outro Centro de Custo
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Tipo</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Documento / NF</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Amarração no Projeto</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Favorecido / Sacado</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Vencimento</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Valor Líquido</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Status Baixa</th>
                <th style={{ padding: "10px 12px", color: "#475569", fontWeight: 700 }}>Comprovante</th>
              </tr>
            </thead>
            <tbody>
              {lancamentosComAmarra.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: item.tipoOperacao === "pagar" ? "#fee2e2" : "#dcfce7",
                        color: item.tipoOperacao === "pagar" ? "#b91c1c" : "#166534",
                      }}
                    >
                      {item.tipoOperacao === "pagar" ? "DESPESA" : "RECEITA"}
                    </span>
                  </td>

                  <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                    {item.numeroDocumento}
                  </td>

                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        background:
                          item.tipoVinculo === "fase"
                            ? "#fff7ed"
                            : item.tipoVinculo === "tarefa"
                              ? "#eff6ff"
                              : "#f0fdf4",
                        color:
                          item.tipoVinculo === "fase"
                            ? "#c2410c"
                            : item.tipoVinculo === "tarefa"
                              ? "#1d4ed8"
                              : "#166534",
                        border: `1px solid ${
                          item.tipoVinculo === "fase"
                            ? "#fed7aa"
                            : item.tipoVinculo === "tarefa"
                              ? "#bfdbfe"
                              : "#bbf7d0"
                        }`,
                      }}
                    >
                      {item.tipoVinculo === "fase" ? (
                        <>
                          <Layers size={11} /> Fase: {item.faseMacroNome || "Macroetapa"}
                        </>
                      ) : item.tipoVinculo === "tarefa" ? (
                        <>
                          <ListTodo size={11} /> Tarefa: {item.tarefaNome || item.servicoEapId || "EAP"}
                        </>
                      ) : (
                        <>
                          <BarChart3 size={11} /> CC:{" "}
                          {item.centroCustoGeral ||
                            ("categoria" in item ? item.categoria : item.naturezaNome) ||
                            "Geral"}
                        </>
                      )}
                    </span>
                  </td>

                  <td style={{ padding: "10px 12px", color: "#334155" }}>{item.pessoa}</td>
                  <td style={{ padding: "10px 12px", color: "#64748b" }}>{item.vencimento}</td>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                    {item.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: item.status === "pago" || item.status === "recebido" ? "#dcfce7" : "#fef3c7",
                        color: item.status === "pago" || item.status === "recebido" ? "#166534" : "#92400e",
                      }}
                    >
                      {item.status === "pago"
                        ? "✓ PAGO/BAIXADO"
                        : item.status === "recebido"
                          ? "✓ RECEBIDO"
                          : "PENDENTE"}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    {item.comprovanteNome || (item.comprovantes && item.comprovantes.length > 0) ? (
                      <span
                        style={{
                          fontSize: 11,
                          color: "#16a34a",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <FileCheck size={13} /> Anexado
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>Pendente</span>
                    )}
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
