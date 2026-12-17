import {
  Building2,
  Calculator,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Filter,
  Landmark,
  MapPin,
  Search,
  Send,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import dadosAuditoria from "./dados-auditoria-mercado.json";

// Bairros e Zonas Municipais de Tangará da Serra (Lei do Plano Diretor)
const ZONEAMENTO_TGA: Record<
  string,
  {
    zona: string;
    nomeZona: string;
    taxaOcupacao: number; // %
    coefAproveitamento: number;
    recuoFrontalM: number;
    recuoLateralM: number;
    alturaMaximaPavimentos: number;
    usosPermitidos: string[];
    infraestrutura: string[];
  }
> = {
  "Jardim Tarumã": {
    zona: "ZR-2",
    nomeZona: "Zona Residencial 2 (Média Densidade)",
    taxaOcupacao: 70,
    coefAproveitamento: 1.8,
    recuoFrontalM: 4.0,
    recuoLateralM: 1.5,
    alturaMaximaPavimentos: 4,
    usosPermitidos: ["Residencial Unifamiliar", "Residencial Multifamiliar Baixo", "Comércio Local / Varejo"],
    infraestrutura: ["Água Tratada (SAMAE)", "Rede Elétrica (Energisa MT)", "Asfalto Concluído", "Iluminação LED"],
  },
  "Parque da Mata": {
    zona: "ZR-1",
    nomeZona: "Zona Residencial 1 (Baixa Densidade / Padrão Superior)",
    taxaOcupacao: 60,
    coefAproveitamento: 1.2,
    recuoFrontalM: 5.0,
    recuoLateralM: 2.0,
    alturaMaximaPavimentos: 2,
    usosPermitidos: ["Residencial Unifamiliar Isolada", "Condomínio Fechado"],
    infraestrutura: ["Água Tratada (SAMAE)", "Energia Subterrânea/Aérea", "Asfalto", "Áreas Verdes Preservadas"],
  },
  Centro: {
    zona: "ZC-1",
    nomeZona: "Zona Comercial Central",
    taxaOcupacao: 80,
    coefAproveitamento: 3.5,
    recuoFrontalM: 3.0,
    recuoLateralM: 1.5,
    alturaMaximaPavimentos: 12,
    usosPermitidos: ["Comércio Geral", "Serviços", "Edifícios Comerciais e Residenciais Mistos"],
    infraestrutura: ["SAMAE Completo", "Energisa MT Alta Carga", "Fibra Óptica Dedicada", "Pavimentação Pesada"],
  },
  "Jardim Europa": {
    zona: "ZR-2",
    nomeZona: "Zona Residencial 2",
    taxaOcupacao: 70,
    coefAproveitamento: 1.6,
    recuoFrontalM: 4.0,
    recuoLateralM: 1.5,
    alturaMaximaPavimentos: 3,
    usosPermitidos: ["Residencial Unifamiliar", "Vila Residencial", "Comércio Vicinal"],
    infraestrutura: ["Água SAMAE", "Energia", "Asfalto", "Coleta Seletiva"],
  },
  Buritis: {
    zona: "ZR-2",
    nomeZona: "Zona Residencial 2",
    taxaOcupacao: 70,
    coefAproveitamento: 1.6,
    recuoFrontalM: 4.0,
    recuoLateralM: 1.5,
    alturaMaximaPavimentos: 3,
    usosPermitidos: ["Residencial", "Comércio de Apoio"],
    infraestrutura: ["Água SAMAE", "Energia Energisa", "Asfalto em Expansão"],
  },
};

export default function FerramentasCompetitivasIntegradas() {
  const [abaAtiva, setAbaAtiva] = useState<"caixa" | "zoneamento" | "eventos" | "benchmark">("benchmark");
  const [subAbaBenchmark, setSubAbaBenchmark] = useState<"matriz" | "concorrentes" | "prioridades">("matriz");
  const [buscaBenchmark, setBuscaBenchmark] = useState("");
  const [filtroPrioridade, setFiltroPrioridade] = useState<"TODAS" | "P0" | "P1" | "P2">("TODAS");

  const exportarJSON = (dadosObj: unknown, nomeArquivo: string) => {
    const blob = new Blob([JSON.stringify(dadosObj, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportarCSV = (headers: string[], rows: Record<string, string>[], nomeArquivo: string) => {
    const csvContent = [
      headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(";"),
      ...rows.map((row) => headers.map((h) => `"${(row[h] || "").replace(/"/g, '""')}"`).join(";")),
    ].join("\r\n");
    const blob = new Blob([`\uFEFF${csvContent}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Estados Simulador Caixa
  const [valorImovel, setValorImovel] = useState<number>(380000);
  const [rendaFamiliar, setRendaFamiliar] = useState<number>(7500);
  const [prazoMeses, setPrazoMeses] = useState<number>(420);
  const [sistemaAmortizacao, setSistemaAmortizacao] = useState<"SAC" | "PRICE">("SAC");
  const [modalidade, setModalidade] = useState<"MCMV" | "SBPE">("MCMV");
  const [copiado, setCopiado] = useState(false);

  // Estados Zoneamento
  const [bairroSelecionado, setBairroSelecionado] = useState<string>("Jardim Tarumã");
  const [copiadoZoneamento, setCopiadoZoneamento] = useState(false);

  // Estados Disparo Evento Interno
  const [tipoEvento, setTipoEvento] = useState("sistema.ultra.suprimento.entregue");
  const [aggregateId, setAggregateId] = useState("OBRA-TARUMA-LOTE-25");
  const [disparando, setDisparando] = useState(false);
  const [reciboEvento, setReciboEvento] = useState<string | null>(null);

  // Cálculos do Financiamento Caixa Econômica Federal
  const calculoCaixa = useMemo(() => {
    const maxFinanciamentoPct = 0.8;
    const valorFinanciado = valorImovel * maxFinanciamentoPct;
    const entradaMinima = valorImovel - valorFinanciado;

    // Subsídio MCMV estimado conforme renda (Tangará da Serra MT - Grupo 2)
    let subsidio = 0;
    if (modalidade === "MCMV" && valorImovel <= 350000) {
      if (rendaFamiliar <= 2850) subsidio = 55000;
      else if (rendaFamiliar <= 4700) subsidio = 30000;
      else if (rendaFamiliar <= 8000) subsidio = 12000;
    }

    // Taxa de juros anual aproximada Caixa
    const taxaJurosAnual =
      modalidade === "MCMV"
        ? rendaFamiliar <= 4700
          ? 0.0766
          : 0.0816 // 7,66% a 8,16% a.a. MCMV
        : 0.0999; // 9,99% a.a. SBPE

    const taxaMensal = (1 + taxaJurosAnual) ** (1 / 12) - 1;

    let primeiraParcela = 0;
    let ultimaParcela = 0;

    if (sistemaAmortizacao === "SAC") {
      const amortizacaoMensal = valorFinanciado / prazoMeses;
      const jurosPrimeiroMes = valorFinanciado * taxaMensal;
      primeiraParcela = amortizacaoMensal + jurosPrimeiroMes;
      const jurosUltimoMes = amortizacaoMensal * taxaMensal;
      ultimaParcela = amortizacaoMensal + jurosUltimoMes;
    } else {
      // PRICE
      primeiraParcela =
        (valorFinanciado * (taxaMensal * (1 + taxaMensal) ** prazoMeses)) / ((1 + taxaMensal) ** prazoMeses - 1);
      ultimaParcela = primeiraParcela;
    }

    const comprometimentoRendaPct = Math.round((primeiraParcela / rendaFamiliar) * 100);
    const aprovavel = comprometimentoRendaPct <= 30;

    return {
      valorFinanciado,
      entradaMinima,
      subsidio,
      taxaJurosAnualPct: (taxaJurosAnual * 100).toFixed(2),
      primeiraParcela,
      ultimaParcela,
      comprometimentoRendaPct,
      aprovavel,
    };
  }, [valorImovel, rendaFamiliar, prazoMeses, sistemaAmortizacao, modalidade]);

  const copiarSimulacao = () => {
    const texto = `🏠 *Simulação de Financiamento Caixa Econômica Federal*
📍 Guimarães Construtora · Tangará da Serra - MT

💰 *Valor do Imóvel:* ${valorImovel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
💵 *Entrada Mínima (20%):* ${calculoCaixa.entradaMinima.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
${calculoCaixa.subsidio > 0 ? `🎁 *Subsídio MCMV Federal:* ${calculoCaixa.subsidio.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}\n` : ""}
🏦 *Valor Financiado Caixa:* ${calculoCaixa.valorFinanciado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
📊 *Sistema:* Tabela ${sistemaAmortizacao} em ${prazoMeses} meses (${prazoMeses / 12} anos)
📈 *Taxa Estimada:* ${calculoCaixa.taxaJurosAnualPct}% a.a. + TR

💳 *1ª Parcela:* ${calculoCaixa.primeiraParcela.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
${sistemaAmortizacao === "SAC" ? `📉 *Última Parcela:* ${calculoCaixa.ultimaParcela.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}\n` : ""}
📋 *Status de Aprovação:* ${calculoCaixa.aprovavel ? "✅ Renda compatível (até 30%)" : `⚠️ Renda recomendada: superior a ${(calculoCaixa.primeiraParcela / 0.3).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`}

_Simulação preliminar sujeita à análise de crédito pela Caixa Econômica Federal._`;

    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  };

  const copiarZoneamento = () => {
    const info = ZONEAMENTO_TGA[bairroSelecionado];
    if (!info) return;
    const texto = `📐 *Viabilidade Urbanística e Plano Diretor de Tangará da Serra*
📍 *Bairro:* ${bairroSelecionado} (Tangará da Serra - MT)
🏷️ *Zoneamento Oficial:* ${info.zona} - ${info.nomeZona}

🏗️ *Parâmetros Construtivos Permitidos:*
• Taxa de Ocupação Máxima: ${info.taxaOcupacao}%
• Coeficiente de Aproveitamento: até ${info.coefAproveitamento}x a área do terreno
• Recuo Frontal Obrigatório: ${info.recuoFrontalM} metros
• Recuo Lateral Mínimo: ${info.recuoLateralM} metros
• Gabarito de Altura: até ${info.alturaMaximaPavimentos} pavimentos

🏢 *Usos e Atividades:* ${info.usosPermitidos.join(", ")}
💧 *Infraestrutura:* ${info.infraestrutura.join(", ")}

_Consulta orientativa baseada no Plano Diretor Municipal de Tangará da Serra - MT._`;

    navigator.clipboard.writeText(texto);
    setCopiadoZoneamento(true);
    setTimeout(() => setCopiadoZoneamento(false), 3000);
  };

  const dispararEventoInterno = async () => {
    setDisparando(true);
    setReciboEvento(null);
    try {
      const res = await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo: tipoEvento,
        origem: "nossaguimaraes_construtora",
        destino: "ultra_operacoes",
        aggregateId,
        payload: {
          motivo: "Sincronização por evento interno entre subsistemas Diretório Interno e Ultra",
          prioridade: "alta",
          canteiro: "Jardim Tarumã - Tangará da Serra",
          timestamp: new Date().toISOString(),
        },
      });
      const hash = res.sha256Payload ? res.sha256Payload.substring(0, 16) : res.id.substring(0, 8);
      setReciboEvento(`Evento entregue! ID: ${res.id} · SHA-256: ${hash}…`);
    } catch (e) {
      alert(`Falha ao despachar evento: ${mensagemErro(e)}`);
    } finally {
      setDisparando(false);
    }
  };

  const dadosZoneamento = ZONEAMENTO_TGA[bairroSelecionado];

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "16px",
        padding: "24px",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
        marginTop: "24px",
      }}
    >
      {/* Topo com Abas */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "3px 8px",
                borderRadius: "12px",
                background: "#f0fdf4",
                color: "#166534",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              <TrendingUp size={13} /> Inteligência Competitiva e Operacional
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Tangará da Serra e Mato Grosso</span>
          </div>
          <h2 style={{ margin: "4px 0", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
            Ferramentas Oficiais e Conectores Integrados
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
            Simulações bancárias Caixa Econômica, parâmetros do Plano Diretor de Tangará da Serra e barramento de
            eventos internos entre Diretório Interno e Ultra.
          </p>
        </div>

        {/* Seletor de Abas */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            background: "#f1f5f9",
            padding: "4px",
            borderRadius: "10px",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtiva("caixa")}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtiva === "caixa" ? "#ffffff" : "transparent",
              color: abaAtiva === "caixa" ? "#0f172a" : "#64748b",
              boxShadow: abaAtiva === "caixa" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Landmark size={15} color="#2563eb" /> Simulador Caixa SBPE/MCMV
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("zoneamento")}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtiva === "zoneamento" ? "#ffffff" : "transparent",
              color: abaAtiva === "zoneamento" ? "#0f172a" : "#64748b",
              boxShadow: abaAtiva === "zoneamento" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Building2 size={15} color="#059669" /> Zoneamento Tangará
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("eventos")}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtiva === "eventos" ? "#ffffff" : "transparent",
              color: abaAtiva === "eventos" ? "#0f172a" : "#64748b",
              boxShadow: abaAtiva === "eventos" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Zap size={15} color="#d97706" /> Eventos Diretório Interno/Ultra
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("benchmark")}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtiva === "benchmark" ? "#ffffff" : "transparent",
              color: abaAtiva === "benchmark" ? "#0f172a" : "#64748b",
              boxShadow: abaAtiva === "benchmark" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <TrendingUp size={15} color="#0284c7" /> Matriz 12 Critérios & Benchmark Concorrentes
          </button>
        </div>
      </div>

      {/* Conteúdo da Aba 1: Simulador Caixa */}
      {abaAtiva === "caixa" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "24px",
          }}
        >
          {/* Coluna 1: Formulário de Entrada */}
          <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: "16px",
                fontWeight: 700,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Calculator size={18} color="#2563eb" /> Parâmetros do Financiamento
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Valor de Avaliação do Imóvel (R$)
                </span>
                <input
                  type="number"
                  step="5000"
                  value={valorImovel}
                  onChange={(e) => setValorImovel(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Renda Bruta Familiar Mensal (R$)
                </span>
                <input
                  type="number"
                  step="500"
                  value={rendaFamiliar}
                  onChange={(e) => setRendaFamiliar(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Prazo
                  </span>
                  <select
                    value={prazoMeses}
                    onChange={(e) => setPrazoMeses(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  >
                    <option value={420}>420 meses (35 anos)</option>
                    <option value={360}>360 meses (30 anos)</option>
                    <option value={240}>240 meses (20 anos)</option>
                  </select>
                </div>

                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Amortização
                  </span>
                  <select
                    value={sistemaAmortizacao}
                    onChange={(e) => setSistemaAmortizacao(e.target.value as "SAC" | "PRICE")}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  >
                    <option value="SAC">SAC (Decrescente)</option>
                    <option value="PRICE">PRICE (Fixa)</option>
                  </select>
                </div>
              </div>

              <div>
                <span
                  style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
                >
                  Linha Habitacional Caixa
                </span>
                <div style={{ display: "flex", gap: "10px" }}>
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name="modalidade"
                      checked={modalidade === "MCMV"}
                      onChange={() => setModalidade("MCMV")}
                    />
                    Minha Casa Minha Vida
                  </label>
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="radio"
                      name="modalidade"
                      checked={modalidade === "SBPE"}
                      onChange={() => setModalidade("SBPE")}
                    />
                    SBPE Pró-Cotista / Poupança
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Coluna 2: Resultado e Resumo da Simulação */}
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: "12px",
              border: "1px solid #bfdbfe",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>
                  Mesa de Crédito Caixa · Tangará da Serra
                </span>
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: 700,
                    background: calculoCaixa.aprovavel ? "#dcfce7" : "#fef3c7",
                    color: calculoCaixa.aprovavel ? "#166534" : "#92400e",
                  }}
                >
                  {calculoCaixa.aprovavel ? "✓ Enquadramento Aprovável" : "⚠️ Comprometimento Elevado"}
                </span>
              </div>

              {/* Grid de Valores */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div
                  style={{ padding: "12px", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Entrada Mínima (20%)</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                    {calculoCaixa.entradaMinima.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>

                <div
                  style={{ padding: "12px", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Financiamento Caixa</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb" }}>
                    {calculoCaixa.valorFinanciado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>

                <div
                  style={{ padding: "12px", background: "#f0fdf4", borderRadius: "10px", border: "1px solid #bbf7d0" }}
                >
                  <span style={{ fontSize: "11px", color: "#166534" }}>1ª Parcela Estimada</span>
                  <div style={{ fontSize: "20px", fontWeight: 800, color: "#059669" }}>
                    {calculoCaixa.primeiraParcela.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>

                <div
                  style={{ padding: "12px", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Última Parcela (SAC)</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                    {calculoCaixa.ultimaParcela.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                </div>
              </div>

              {calculoCaixa.subsidio > 0 && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    background: "#f0fdf4",
                    border: "1px solid #86efac",
                    fontSize: "12px",
                    color: "#166534",
                    marginBottom: "14px",
                  }}
                >
                  🎉 <strong>Subsídio Federal MCMV:</strong> Até{" "}
                  {calculoCaixa.subsidio.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} abatidos da
                  entrada ou saldo!
                </div>
              )}

              <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                Comprometimento de Renda: <strong>{calculoCaixa.comprometimentoRendaPct}%</strong> (limite prudencial
                Caixa de 30%). Taxa nominal: {calculoCaixa.taxaJurosAnualPct}% a.a. + TR.
              </p>
            </div>

            <button
              type="button"
              onClick={copiarSimulacao}
              style={{
                marginTop: "16px",
                padding: "10px 16px",
                borderRadius: "10px",
                background: copiado ? "#059669" : "#2563eb",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              {copiado ? <CheckCircle2 size={16} /> : <Copy size={16} />}
              {copiado ? "Simulação Copiada!" : "Copiar Proposta para WhatsApp do Cliente"}
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba 2: Zoneamento Tangará */}
      {abaAtiva === "zoneamento" && dadosZoneamento && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "24px",
          }}
        >
          {/* Seletor de Bairro */}
          <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
            <h3
              style={{
                margin: "0 0 14px",
                fontSize: "16px",
                fontWeight: 700,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <MapPin size={18} color="#059669" /> Seleção do Bairro em Tangará da Serra
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
              {Object.entries(ZONEAMENTO_TGA).map(([b, z]) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBairroSelecionado(b)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    textAlign: "left",
                    fontSize: "13px",
                    fontWeight: 700,
                    border: bairroSelecionado === b ? "1px solid #059669" : "1px solid #cbd5e1",
                    background: bairroSelecionado === b ? "#ecfdf5" : "#ffffff",
                    color: bairroSelecionado === b ? "#065f46" : "#334155",
                    cursor: "pointer",
                  }}
                >
                  {b} · {z.zona}
                </button>
              ))}
            </div>

            <div style={{ fontSize: "12px", color: "#64748b", lineHeight: "1.5" }}>
              🛡️ Baseado na Lei Complementar Municipal do Plano Diretor Físico-Territorial de Tangará da Serra - MT.
            </div>
          </div>

          {/* Ficha Técnica Urbanística */}
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: "12px",
              border: "1px solid #a7f3d0",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
                  Plano Diretor · {dadosZoneamento.zona}
                </span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Prefeitura de Tangará da Serra</span>
              </div>
              <h4 style={{ margin: "0 0 14px", fontSize: "18px", color: "#0f172a", fontWeight: 800 }}>
                {bairroSelecionado} — {dadosZoneamento.nomeZona}
              </h4>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                <div
                  style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Taxa de Ocupação Máxima</span>
                  <div style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                    {dadosZoneamento.taxaOcupacao}%
                  </div>
                </div>

                <div
                  style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Coeficiente de Aproveitamento</span>
                  <div style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                    {dadosZoneamento.coefAproveitamento}x
                  </div>
                </div>

                <div
                  style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Recuo Frontal Mínimo</span>
                  <div style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                    {dadosZoneamento.recuoFrontalM} metros
                  </div>
                </div>

                <div
                  style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Gabarito de Altura</span>
                  <div style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                    Até {dadosZoneamento.alturaMaximaPavimentos} pavimentos
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: "12px", fontSize: "12px", color: "#334155" }}>
                <strong>Usos Permitidos:</strong> {dadosZoneamento.usosPermitidos.join(", ")}
              </div>
              <div style={{ fontSize: "12px", color: "#334155" }}>
                <strong>Infraestrutura:</strong> {dadosZoneamento.infraestrutura.join(", ")}
              </div>
            </div>

            <button
              type="button"
              onClick={copiarZoneamento}
              style={{
                marginTop: "16px",
                padding: "10px 16px",
                borderRadius: "10px",
                background: copiadoZoneamento ? "#059669" : "#0f172a",
                color: "#ffffff",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              {copiadoZoneamento ? <CheckCircle2 size={16} /> : <Copy size={16} />}
              {copiadoZoneamento ? "Ficha Copiada!" : "Copiar Ficha Urbanística para o Cliente"}
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba 3: Eventos Internos Diretório Interno e Ultra */}
      {abaAtiva === "eventos" && (
        <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #fed7aa" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "14px",
            }}
          >
            <div>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#c2410c", textTransform: "uppercase" }}>
                Prioridade Arquitetural · Eventos Internos
              </span>
              <h3 style={{ margin: "2px 0", fontSize: "17px", fontWeight: 800, color: "#0f172a" }}>
                Disparo de Evento de Sincronização entre Diretório Interno e Ultra
              </h3>
            </div>
            <span
              style={{
                fontSize: "11px",
                background: "#ffedd5",
                color: "#9a3412",
                padding: "4px 8px",
                borderRadius: "6px",
                fontWeight: 700,
              }}
            >
              Isolamento por Tenant · SHA-256
            </span>
          </div>

          <p style={{ fontSize: "13px", color: "#475569", marginBottom: "16px" }}>
            Conforme a diretriz oficial, a comunicação entre o sistema Diretório Interno (RH/equipe) e o sistema Ultra
            (almoxarifado/operações) ocorre 100% por eventos internos desacoplados com garantia de entrega e trilha de
            auditoria.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
              >
                Tipo de Evento Interno
              </span>
              <select
                value={tipoEvento}
                onChange={(e) => setTipoEvento(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              >
                <option value="sistema.ultra.suprimento.entregue">ultra.suprimento.entregue (Carga de insumos)</option>
                <option value="sistema.nossagente.colaborador.atualizado">
                  nossagente.colaborador.atualizado (Equipe)
                </option>
                <option value="sistema.ultra.operacao.sincronizada">
                  ultra.operacao.sincronizada (Avanço físico obra)
                </option>
                <option value="sistema.nossagente.escala.atualizada">
                  nossagente.escala.atualizada (Plantão de vendas)
                </option>
              </select>
            </div>

            <div>
              <span
                style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}
              >
                Identificador de Agregação (Aggregate ID)
              </span>
              <input
                type="text"
                value={aggregateId}
                onChange={(e) => setAggregateId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={disparando}
              onClick={dispararEventoInterno}
              style={{
                padding: "9px 18px",
                borderRadius: "8px",
                background: "#ea580c",
                color: "#ffffff",
                border: "none",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Send size={14} /> {disparando ? "Disparando Evento Interno…" : "Despachar Evento Interno"}
            </button>

            {reciboEvento && (
              <span
                style={{
                  fontSize: "12px",
                  color: "#166534",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <CheckCircle2 size={16} /> {reciboEvento}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Conteúdo da Aba 4: Matriz dos 12 Critérios & Benchmark dos 10 Concorrentes */}
      {abaAtiva === "benchmark" && (
        <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #bfdbfe" }}>
          {/* Cabeçalho do Módulo de Auditoria */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "12px",
              paddingBottom: "16px",
              borderBottom: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    background: "#dbeafe",
                    color: "#1e40af",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                  }}
                >
                  Auditoria Pericial de Mercado · Versão {dadosAuditoria.versaoAuditoria}
                </span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Fuso Canônico: {dadosAuditoria.fusoHorario}</span>
              </div>
              <h3 style={{ margin: "6px 0 2px", fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                Matriz Comparativa dos 12 Critérios & Benchmark dos 10 Concorrentes
              </h3>
              <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                Benchmark auditado contra Viva Real, ZAP, OLX, QuintoAndar, Imovelweb, Kenlo, Vista/Loft, Jetimob,
                Superlógica e DataZAP. Exportação aberta disponível em JSON e CSV.
              </p>
            </div>

            {/* Ações de Exportação Aberta */}
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() =>
                  exportarJSON(
                    dadosAuditoria,
                    `auditoria_mercado_nossaguimaraes_${dadosAuditoria.versaoAuditoria.replace(/\//g, "-")}.json`,
                  )
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Download size={13} /> Exportar JSON Completo
              </button>

              <button
                type="button"
                onClick={() =>
                  exportarCSV(
                    dadosAuditoria.matriz_12_criterios.headers,
                    dadosAuditoria.matriz_12_criterios.rows,
                    "matriz_12_criterios_mercado.csv",
                  )
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileText size={13} color="#059669" /> CSV Matriz 12
              </button>

              <button
                type="button"
                onClick={() =>
                  exportarCSV(
                    dadosAuditoria.benchmark_10_concorrentes.headers,
                    dadosAuditoria.benchmark_10_concorrentes.rows,
                    "benchmark_10_concorrentes.csv",
                  )
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileText size={13} color="#2563eb" /> CSV 10 Concorrentes
              </button>

              <button
                type="button"
                onClick={() =>
                  exportarCSV(
                    dadosAuditoria.prioridades_15.headers,
                    dadosAuditoria.prioridades_15.rows,
                    "prioridades_15_plano_acao.csv",
                  )
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <FileText size={13} color="#ea580c" /> CSV 15 Prioridades
              </button>
            </div>
          </div>

          {/* Barra de Filtros e Sub-abas */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", gap: "6px", background: "#e2e8f0", padding: "3px", borderRadius: "8px" }}>
              <button
                type="button"
                onClick={() => setSubAbaBenchmark("matriz")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  border: "none",
                  cursor: "pointer",
                  background: subAbaBenchmark === "matriz" ? "#ffffff" : "transparent",
                  color: subAbaBenchmark === "matriz" ? "#0f172a" : "#475569",
                  boxShadow: subAbaBenchmark === "matriz" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Matriz 12 Critérios ({dadosAuditoria.matriz_12_criterios.rows.length})
              </button>
              <button
                type="button"
                onClick={() => setSubAbaBenchmark("concorrentes")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  border: "none",
                  cursor: "pointer",
                  background: subAbaBenchmark === "concorrentes" ? "#ffffff" : "transparent",
                  color: subAbaBenchmark === "concorrentes" ? "#0f172a" : "#475569",
                  boxShadow: subAbaBenchmark === "concorrentes" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                }}
              >
                Benchmark 10 Concorrentes ({dadosAuditoria.benchmark_10_concorrentes.rows.length})
              </button>
              <button
                type="button"
                onClick={() => setSubAbaBenchmark("prioridades")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  border: "none",
                  cursor: "pointer",
                  background: subAbaBenchmark === "prioridades" ? "#ffffff" : "transparent",
                  color: subAbaBenchmark === "prioridades" ? "#0f172a" : "#475569",
                  boxShadow: subAbaBenchmark === "prioridades" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                }}
              >
                15 Prioridades P0/P1/P2 ({dadosAuditoria.prioridades_15.rows.length})
              </button>
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              {/* Filtro de Busca */}
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "#94a3b8" }} />
                <input
                  type="text"
                  placeholder="Filtrar por texto..."
                  value={buscaBenchmark}
                  onChange={(e) => setBuscaBenchmark(e.target.value)}
                  style={{
                    padding: "7px 10px 7px 30px",
                    fontSize: "12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    width: "180px",
                  }}
                />
              </div>

              {/* Filtro de Prioridade */}
              {(subAbaBenchmark === "matriz" || subAbaBenchmark === "prioridades") && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Filter size={13} color="#64748b" />
                  <select
                    value={filtroPrioridade}
                    onChange={(e) => setFiltroPrioridade(e.target.value as "TODAS" | "P0" | "P1" | "P2")}
                    style={{
                      padding: "7px 10px",
                      fontSize: "12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                    }}
                  >
                    <option value="TODAS">Todas as Prioridades</option>
                    <option value="P0">P0 (Crítica)</option>
                    <option value="P1">P1 (Alta)</option>
                    <option value="P2">P2 (Média)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* SUB-ABA 1: MATRIZ 12 CRITÉRIOS */}
          {subAbaBenchmark === "matriz" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {dadosAuditoria.matriz_12_criterios.rows
                .filter((r) => {
                  const matchesBusca =
                    !buscaBenchmark ||
                    r.Critério.toLowerCase().includes(buscaBenchmark.toLowerCase()) ||
                    r["Padrão documentado no mercado"].toLowerCase().includes(buscaBenchmark.toLowerCase()) ||
                    r["NossaGuimaraes / Guimaraes — evidência"].toLowerCase().includes(buscaBenchmark.toLowerCase());
                  const matchesPrio = filtroPrioridade === "TODAS" || r.Prioridade === filtroPrioridade;
                  return matchesBusca && matchesPrio;
                })
                .map((r) => (
                  <div
                    key={r["#"]}
                    style={{
                      background: "#ffffff",
                      borderRadius: "10px",
                      padding: "16px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            background: "#0f172a",
                            color: "#ffffff",
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          Critério #{r["#"]}
                        </span>
                        <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>{r.Critério}</h4>
                      </div>

                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: r.Prioridade === "P0" ? "#fee2e2" : r.Prioridade === "P1" ? "#ffedd5" : "#FFF7ED",
                          color: r.Prioridade === "P0" ? "#991b1b" : r.Prioridade === "P1" ? "#9a3412" : "#075985",
                        }}
                      >
                        Prioridade {r.Prioridade}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "12px",
                        fontSize: "12px",
                      }}
                    >
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        <div style={{ color: "#64748b", fontWeight: 700, marginBottom: "4px" }}>PADRÃO NO MERCADO</div>
                        <div style={{ color: "#334155", lineHeight: "1.4" }}>{r["Padrão documentado no mercado"]}</div>
                      </div>

                      <div
                        style={{
                          background: "#f0fdf4",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #dcfce7",
                        }}
                      >
                        <div style={{ color: "#166534", fontWeight: 700, marginBottom: "4px" }}>
                          NOSSA_GUIMARAES / GUIMARAES (EVIDÊNCIA & PARIDADE)
                        </div>
                        <div style={{ color: "#14532d", lineHeight: "1.4" }}>
                          {r["NossaGuimaraes / Guimaraes — evidência"]}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: "10px",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "12px",
                        fontSize: "11px",
                      }}
                    >
                      <div style={{ color: "#475569" }}>
                        <strong>Classificação da Evidência:</strong> {r["Classificação da evidência"]}
                      </div>
                      <div style={{ color: "#b45309" }}>
                        <strong>Critério de Paridade:</strong> {r["Gap e critério de paridade"]}
                      </div>
                      <div style={{ color: "#64748b" }}>
                        <strong>Fontes Auditadas:</strong> {r.Fontes}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* SUB-ABA 2: BENCHMARK 10 CONCORRENTES */}
          {subAbaBenchmark === "concorrentes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {dadosAuditoria.benchmark_10_concorrentes.rows
                .filter((c) => {
                  if (!buscaBenchmark) return true;
                  const q = buscaBenchmark.toLowerCase();
                  return (
                    c.Solução.toLowerCase().includes(q) ||
                    c["Grupo / fornecedor"].toLowerCase().includes(q) ||
                    c.Segmento.toLowerCase().includes(q) ||
                    c["Capacidades documentadas em fonte oficial"].toLowerCase().includes(q)
                  );
                })
                .map((c) => (
                  <div
                    key={c.ID}
                    style={{
                      background: "#ffffff",
                      borderRadius: "10px",
                      padding: "16px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            background: "#0284c7",
                            color: "#ffffff",
                            padding: "3px 8px",
                            borderRadius: "6px",
                          }}
                        >
                          {c.ID}
                        </span>
                        <h4 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>{c.Solução}</h4>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>({c["Grupo / fornecedor"]})</span>
                      </div>

                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: "#f1f5f9",
                          color: "#334155",
                        }}
                      >
                        {c.Segmento}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "12px",
                        fontSize: "12px",
                      }}
                    >
                      <div
                        style={{
                          background: "#f8fafc",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #f1f5f9",
                        }}
                      >
                        <div style={{ color: "#0369a1", fontWeight: 700, marginBottom: "4px" }}>
                          CAPACIDADES DOCUMENTADAS OFICIAIS
                        </div>
                        <div style={{ color: "#334155", lineHeight: "1.4" }}>
                          {c["Capacidades documentadas em fonte oficial"]}
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#fffbeb",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #fef3c7",
                        }}
                      >
                        <div style={{ color: "#b45309", fontWeight: 700, marginBottom: "4px" }}>
                          ALEGAÇÕES COMERCIAIS SEPARADAS (MARKETING)
                        </div>
                        <div style={{ color: "#78350f", lineHeight: "1.4" }}>{c["Alegações comerciais separadas"]}</div>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: "10px",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                        gap: "10px",
                        fontSize: "11px",
                        color: "#475569",
                      }}
                    >
                      <div>
                        <strong>Tangará da Serra:</strong> {c["Tangará da Serra — estado da evidência"]}
                      </div>
                      <div>
                        <strong>Preço / Condição:</strong> {c["Preço público / condição"]}
                      </div>
                      <div>
                        <strong>Fontes & Limitações:</strong> {c["IDs de fontes"]} · {c["Limitações desta pesquisa"]}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* SUB-ABA 3: 15 PRIORIDADES */}
          {subAbaBenchmark === "prioridades" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {dadosAuditoria.prioridades_15.rows
                .filter((p) => {
                  const matchesBusca =
                    !buscaBenchmark ||
                    p.Frente.toLowerCase().includes(buscaBenchmark.toLowerCase()) ||
                    p["Problema evidenciado"].toLowerCase().includes(buscaBenchmark.toLowerCase()) ||
                    p["Critério de aceite verificável"].toLowerCase().includes(buscaBenchmark.toLowerCase());
                  const matchesPrio = filtroPrioridade === "TODAS" || p.Prioridade === filtroPrioridade;
                  return matchesBusca && matchesPrio;
                })
                .map((p) => (
                  <div
                    key={`prio-${p.Prioridade}-${p.Frente}`}
                    style={{
                      background: "#ffffff",
                      borderRadius: "10px",
                      padding: "16px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            padding: "3px 8px",
                            borderRadius: "6px",
                            background:
                              p.Prioridade === "P0" ? "#fee2e2" : p.Prioridade === "P1" ? "#ffedd5" : "#FFF7ED",
                            color: p.Prioridade === "P0" ? "#991b1b" : p.Prioridade === "P1" ? "#9a3412" : "#075985",
                          }}
                        >
                          {p.Prioridade}
                        </span>
                        <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>{p.Frente}</h4>
                      </div>
                      <span style={{ fontSize: "11px", color: "#64748b" }}>Fontes: {p.Fontes}</span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#475569", marginBottom: "6px", lineHeight: "1.4" }}>
                      <strong style={{ color: "#b91c1c" }}>Problema Evidenciado:</strong> {p["Problema evidenciado"]}
                    </div>

                    <div style={{ fontSize: "12px", color: "#334155", marginBottom: "6px", lineHeight: "1.4" }}>
                      <strong style={{ color: "#1d4ed8" }}>Direção Recomendada:</strong> {p["Direção recomendada"]}
                    </div>

                    <div
                      style={{
                        background: "#f0fdf4",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #bbf7d0",
                        fontSize: "11px",
                        color: "#14532d",
                      }}
                    >
                      <strong>Critério de Aceite Verificável:</strong> {p["Critério de aceite verificável"]}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
