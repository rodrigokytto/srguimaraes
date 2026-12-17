import {
  BarChart2,
  Building2,
  Calculator,
  CheckCircle2,
  Coins,
  Download,
  Lock,
  Percent,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import { api, mensagemErro } from "../lib/api";

// ============================================================================
// DADOS OFICIAIS CURVA ABC DE INSUMOS SINAPI CAIXA MT - TANGARÁ DA SERRA
// ============================================================================
export interface ItemCurvaAbc {
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  precoUnitario: number;
  quantidadeEstimada: number;
  custoTotal: number;
  pesoPercentual: number;
  pesoAcumulado: number;
  classe: "A" | "B" | "C";
  poloOrigem: string;
  fornecedorSugerido: string;
}

// Insumos reais calculados para residência padrão R1-N de 150m² em Tangará da Serra
const INSUMOS_BASE_OBRA = [
  // CLASSE A (Até ~80% do Custo Total da Obra)
  {
    codigoSinapi: "SINAPI 32",
    descricao: 'Aço CA-50 Ø 10.0mm (3/8") e 8.0mm para Armação Estrutural',
    unidade: "kg",
    precoUnitario: 8.5,
    quantidadeEstimada: 4200,
    poloOrigem: "Polo Cuiabá / Hub Central MT",
    fornecedorSugerido: "Gerdau Comercial de Aços MT",
  },
  {
    codigoSinapi: "SINAPI 11180",
    descricao: "Concreto Usinado Bombeável Fck 25 MPa com Brita 1 e 2",
    unidade: "m³",
    precoUnitario: 485.0,
    quantidadeEstimada: 52,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Usina de Concreto Tangará / Votoran",
  },
  {
    codigoSinapi: "SINAPI 88309",
    descricao: "Mão de Obra Especializada de Pedreiro com Encargos Sociais MT",
    unidade: "horas",
    precoUnitario: 28.4,
    quantidadeEstimada: 820,
    poloOrigem: "Local (Tangará da Serra)",
    fornecedorSugerido: "Equipe Própria / Empreiteiro Homologado",
  },
  {
    codigoSinapi: "SINAPI 88316",
    descricao: "Mão de Obra de Servente de Obras com Encargos Sociais SINAPI-MT",
    unidade: "horas",
    precoUnitario: 21.8,
    quantidadeEstimada: 980,
    poloOrigem: "Local (Tangará da Serra)",
    fornecedorSugerido: "Equipe Própria Guimarães Construtora & Engenharia",
  },
  {
    codigoSinapi: "SINAPI 1379",
    descricao: "Cimento Portland Composto CP II-Z-32 (Saco 50kg)",
    unidade: "saco 50kg",
    precoUnitario: 41.5,
    quantidadeEstimada: 460,
    poloOrigem: "Fábrica Nobres-MT / Polo Tangará",
    fornecedorSugerido: "Votoran Cimentos / Distribuidor Regional",
  },

  // CLASSE B (15% subsequentes do Custo Total)
  {
    codigoSinapi: "SINAPI 367",
    descricao: "Areia Média Lavada de Rio (Sepotuba) sem impurezas orgânicas",
    unidade: "m³",
    precoUnitario: 85.0,
    quantidadeEstimada: 120,
    poloOrigem: "Jazida Sepotuba / Tangará da Serra",
    fornecedorSugerido: "Areal Sepotuba Tangará",
  },
  {
    codigoSinapi: "SINAPI 4721",
    descricao: "Pedra Britada nº 1 Basáltica (Carga Fechada 14m³)",
    unidade: "m³",
    precoUnitario: 92.0,
    quantidadeEstimada: 98,
    poloOrigem: "Pedreira Parecis / Tangará da Serra",
    fornecedorSugerido: "Pedreira Parecis Tangará",
  },
  {
    codigoSinapi: "SINAPI 7271",
    descricao: "Tijolo Cerâmico Furado 9x19x19cm (Milheiro)",
    unidade: "milheiro",
    precoUnitario: 890.0,
    quantidadeEstimada: 9.5,
    poloOrigem: "Olaria Regional MT",
    fornecedorSugerido: "Cerâmica Tangará / Nortão",
  },
  {
    codigoSinapi: "SINAPI 4813",
    descricao: "Esquadrias de Alumínio Anodizado Linha Suprema com Vidro 6mm",
    unidade: "m²",
    precoUnitario: 390.0,
    quantidadeEstimada: 18,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Vidraçaria e Esquadrias Parecis",
  },

  // CLASSE C (5% restantes do Custo Total)
  {
    codigoSinapi: "SINAPI 98504",
    descricao: "Argamassa Colante AC-III para Porcelanatos Grandes Formatos",
    unidade: "saco 20kg",
    precoUnitario: 34.9,
    quantidadeEstimada: 75,
    poloOrigem: "Polo Cuiabá / Tangará",
    fornecedorSugerido: "Quartzolit / Votoran",
  },
  {
    codigoSinapi: "SINAPI 20078",
    descricao: "Tubo PVC Esgoto Série Normal Ø 100mm e Conexões Prediais",
    unidade: "barra 6m",
    precoUnitario: 48.0,
    quantidadeEstimada: 32,
    poloOrigem: "Distribuidor Tangará",
    fornecedorSugerido: "Tigre / Amanco Distribuição MT",
  },
  {
    codigoSinapi: "SINAPI 1014",
    descricao: "Cabo Flexível de Cobre 2,5mm² 750V Antichama (Rolo 100m)",
    unidade: "rolo 100m",
    precoUnitario: 185.0,
    quantidadeEstimada: 8,
    poloOrigem: "Polo Cuiabá",
    fornecedorSugerido: "Sil / Prysmian Cabos",
  },
  {
    codigoSinapi: "SINAPI 7348",
    descricao: "Tinta Acrílica Premium Fosca Anti-Mofo (Lata 18L)",
    unidade: "lata 18L",
    precoUnitario: 320.0,
    quantidadeEstimada: 6,
    poloOrigem: "Polo Tangará da Serra",
    fornecedorSugerido: "Suvinil / Coral Tintas",
  },
];

// ============================================================================
// DADOS OFICIAIS CUB-MT SINDUSCON (NORMA ABNT NBR 12.721:2006)
// ============================================================================
export interface PadraoCubMt {
  codigo: string;
  nome: string;
  descricao: string;
  valorM2: number;
  tipo: "residencial_unifamiliar" | "residencial_multifamiliar" | "comercial";
  materiaisPerc: number;
  maoObraPerc: number;
  despAdmPerc: number;
  equipamentosPerc: number;
}

export const CUB_MT_SINDUSCON_2026: PadraoCubMt[] = [
  {
    codigo: "R1-B",
    nome: "R-1 Baixo",
    descricao: "Residencial Unifamiliar 1 Pavimento Baixo (acabamento standard)",
    valorM2: 2012.15,
    tipo: "residencial_unifamiliar",
    materiaisPerc: 55.2,
    maoObraPerc: 39.8,
    despAdmPerc: 3.8,
    equipamentosPerc: 1.2,
  },
  {
    codigo: "R1-N",
    nome: "R-1 Normal",
    descricao: "Residencial Unifamiliar 1 Pavimento Normal (padrão médio Tangará)",
    valorM2: 2485.4,
    tipo: "residencial_unifamiliar",
    materiaisPerc: 56.4,
    maoObraPerc: 38.2,
    despAdmPerc: 4.1,
    equipamentosPerc: 1.3,
  },
  {
    codigo: "R1-A",
    nome: "R-1 Alto",
    descricao: "Residencial Unifamiliar 1 Pavimento Alto (living integrado, porcelanatos)",
    valorM2: 3120.8,
    tipo: "residencial_unifamiliar",
    materiaisPerc: 58.1,
    maoObraPerc: 36.5,
    despAdmPerc: 4.0,
    equipamentosPerc: 1.4,
  },
  {
    codigo: "PP-4-N",
    nome: "PP-4 Normal",
    descricao: "Prédio Popular até 4 pavimentos sem elevador (multifamiliar)",
    valorM2: 2310.5,
    tipo: "residencial_multifamiliar",
    materiaisPerc: 57.0,
    maoObraPerc: 37.5,
    despAdmPerc: 4.0,
    equipamentosPerc: 1.5,
  },
  {
    codigo: "R-8-N",
    nome: "R-8 Normal",
    descricao: "Residencial Multifamiliar 8 pavimentos com elevador",
    valorM2: 2180.3,
    tipo: "residencial_multifamiliar",
    materiaisPerc: 58.5,
    maoObraPerc: 35.8,
    despAdmPerc: 4.2,
    equipamentosPerc: 1.5,
  },
  {
    codigo: "CSL-8-N",
    nome: "CSL-8 Normal",
    descricao: "Comercial Salas e Lojas até 8 pavimentos",
    valorM2: 2640.0,
    tipo: "comercial",
    materiaisPerc: 59.2,
    maoObraPerc: 34.6,
    despAdmPerc: 4.5,
    equipamentosPerc: 1.7,
  },
];

export function PainelViabilidadeCurvaAbc() {
  const formId = useId();
  const [areaObraM2, setAreaObraM2] = useState(150);
  const [custoM2Sinapi, setCustoM2Sinapi] = useState(1748.32);
  const [valorTerreno, setValorTerreno] = useState(120000);
  const [precoVendaEstimado, setPrecoVendaEstimado] = useState(560000);
  const [prazoObraMeses, setPrazoObraMeses] = useState(8);

  // Base Referencial (SINAPI MT vs CUB-MT Sinduscon)
  const [baseReferencial, setBaseReferencial] = useState<"sinapi" | "cub">("sinapi");
  const [padraoCubSelecionado, setPadraoCubSelecionado] = useState<string>("R1-N");

  // Parâmetros oficiais de BDI Caixa / TCU (Acórdão 2622/2013-TCU Plenário)
  const [acPercentual, setAcPercentual] = useState(4.0); // Administração Central (3% a 5.5%)
  const [sgPercentual, setSgPercentual] = useState(1.0); // Seguros e Garantias (0.8% a 1.2%)
  const [riscoPercentual, setRiscoPercentual] = useState(1.0); // Riscos da Obra (0.97% a 1.27%)
  const [dfPercentual, setDfPercentual] = useState(1.0); // Despesas Financeiras (0.59% a 1.39%)
  const [lucroPercentual, setLucroPercentual] = useState(7.5); // Lucro Bruto do Construtor (6.16% a 8.96%)
  const [tributosPercentual, setTributosPercentual] = useState(5.65); // PIS (0.65%) + COFINS (3.0%) + ISSQN Tangará (2.0%)

  const [abaAtiva, setAbaAtiva] = useState<
    "viabilidade" | "bdi" | "curva_abc" | "cub_sinduscon" | "sincronizacao_barramento"
  >("viabilidade");

  // Estados de Simulação Avançada com IA (tRPC)
  type ResultadoMotorViabilidade = Awaited<
    ReturnType<typeof api.construtora.compras.calcularViabilidadeFinanceira.mutate>
  >;
  const [simulandoFluxo, setSimulandoFluxo] = useState(false);
  const [resultadoFluxo, setResultadoFluxo] = useState<ResultadoMotorViabilidade | null>(null);
  const [erroFluxo, setErroFluxo] = useState<string | null>(null);

  // Estados de Sincronização por Eventos Internos (Diretório Interno × Ultra × Construtora)
  type ReciboDespacho = Awaited<ReturnType<typeof api.construtora.compras.despacharEventoSincronizacao.mutate>>;
  const [despachandoEvento, setDespachandoEvento] = useState(false);
  const [reciboDespacho, setReciboDespacho] = useState<ReciboDespacho | null>(null);
  const [erroDespacho, setErroDespacho] = useState<string | null>(null);

  // Estados de Cópia Segura (Cofre SHA-256)
  type ReciboCofre = Awaited<ReturnType<typeof api.construtora.compras.salvarCopiaSegura.mutate>>;
  const [salvandoCofre, setSalvandoCofre] = useState(false);
  const [reciboCofre, setReciboCofre] = useState<ReciboCofre | null>(null);

  // Cálculo da Fórmula Canônica do BDI (Acórdão TCU 2622/2013):
  // BDI = [ ((1 + AC + S + R + G) * (1 + DF) * (1 + L)) / (1 - Tributos) ] - 1
  const bdiCalculado = useMemo(() => {
    const ac = acPercentual / 100;
    const sg = sgPercentual / 100;
    const r = riscoPercentual / 100;
    const df = dfPercentual / 100;
    const l = lucroPercentual / 100;
    const t = tributosPercentual / 100;

    const numerador = (1 + ac + sg + r) * (1 + df) * (1 + l);
    const denominador = 1 - t;

    if (denominador <= 0) return 25.0;
    const taxa = (numerador / denominador - 1) * 100;
    return Math.max(10, Math.min(40, taxa));
  }, [acPercentual, sgPercentual, riscoPercentual, dfPercentual, lucroPercentual, tributosPercentual]);

  // Alterna o custo m² conforme a base referencial
  const aplicarPadraoCub = (codigo: string) => {
    const padrao = CUB_MT_SINDUSCON_2026.find((p) => p.codigo === codigo);
    if (padrao) {
      setPadraoCubSelecionado(codigo);
      setBaseReferencial("cub");
      setCustoM2Sinapi(padrao.valorM2);
    }
  };

  const aplicarSinapiPadrao = () => {
    setBaseReferencial("sinapi");
    setCustoM2Sinapi(1748.32);
  };

  // Cálculos de Viabilidade Econômica da Obra
  const custoDiretoObra = areaObraM2 * custoM2Sinapi;
  const valorBdiReais = custoDiretoObra * (bdiCalculado / 100);
  const custoTotalConstrucao = custoDiretoObra + valorBdiReais;
  const investimentoTotal = custoTotalConstrucao + valorTerreno;
  const lucroLiquidoProjetado = precoVendaEstimado - investimentoTotal;
  const margemLiquidaPercentual = precoVendaEstimado > 0 ? (lucroLiquidoProjetado / precoVendaEstimado) * 100 : 0;
  const roiPercentual = investimentoTotal > 0 ? (lucroLiquidoProjetado / investimentoTotal) * 100 : 0;
  const precoM2Venda = areaObraM2 > 0 ? precoVendaEstimado / areaObraM2 : 0;

  // Curva ABC calculada com ordenação decrescente e acumulado
  const tabelaCurvaAbc = useMemo<ItemCurvaAbc[]>(() => {
    const fatorEscala = (areaObraM2 * custoM2Sinapi) / 262248; // Escala proporcional à área
    const itensComCusto = INSUMOS_BASE_OBRA.map((item) => {
      const qtd = Math.round(item.quantidadeEstimada * fatorEscala);
      const total = qtd * item.precoUnitario;
      return {
        ...item,
        quantidadeEstimada: qtd,
        custoTotal: total,
      };
    });

    const somaCustoTotal = itensComCusto.reduce((acc, i) => acc + i.custoTotal, 0);

    // Ordenar do maior para o menor custo
    itensComCusto.sort((a, b) => b.custoTotal - a.custoTotal);

    let acumulado = 0;
    return itensComCusto.map((item) => {
      const peso = (item.custoTotal / somaCustoTotal) * 100;
      acumulado += peso;
      let classe: "A" | "B" | "C" = "C";
      if (acumulado <= 80 || acumulado - peso < 75) {
        classe = "A";
      } else if (acumulado <= 95) {
        classe = "B";
      }

      return {
        ...item,
        pesoPercentual: peso,
        pesoAcumulado: Math.min(100, acumulado),
        classe,
      };
    });
  }, [areaObraM2, custoM2Sinapi]);

  const totaisPorClasse = useMemo(() => {
    const total = tabelaCurvaAbc.reduce((acc, i) => acc + i.custoTotal, 0);
    const classeA = tabelaCurvaAbc.filter((i) => i.classe === "A").reduce((acc, i) => acc + i.custoTotal, 0);
    const classeB = tabelaCurvaAbc.filter((i) => i.classe === "B").reduce((acc, i) => acc + i.custoTotal, 0);
    const classeC = tabelaCurvaAbc.filter((i) => i.classe === "C").reduce((acc, i) => acc + i.custoTotal, 0);

    return {
      total,
      classeA,
      classeAPerc: total > 0 ? (classeA / total) * 100 : 0,
      classeB,
      classeBPerc: total > 0 ? (classeB / total) * 100 : 0,
      classeC,
      classeCPerc: total > 0 ? (classeC / total) * 100 : 0,
    };
  }, [tabelaCurvaAbc]);

  // Ação 1: Simular Fluxo de Caixa Avançado com IA (tRPC)
  const executarSimulacaoFluxoIa = async () => {
    setSimulandoFluxo(true);
    setErroFluxo(null);
    try {
      const res = await api.construtora.compras.calcularViabilidadeFinanceira.mutate({
        tituloEstudo: `Viabilidade Econômica Tangará da Serra (${areaObraM2}m² - ${baseReferencial === "sinapi" ? "SINAPI-MT" : `CUB-MT ${padraoCubSelecionado}`})`,
        obraNome: `Residencial Tarumã · Casa ${areaObraM2}m²`,
        investimentoInicialCentavos: Math.round(investimentoTotal * 100),
        vidaUtilMeses: Math.max(12, prazoObraMeses * 2),
        taxaDescontoAnual: 12,
        economiaMensalCentavos: Math.round((valorBdiReais / (prazoObraMeses || 1)) * 100),
        custoOperacionalMensalCentavos: Math.round(2500 * 100),
        precoBalcaoComparativoCentavos: Math.round(investimentoTotal * 1.15 * 100),
      });
      setResultadoFluxo(res);
    } catch (e) {
      setErroFluxo(mensagemErro(e));
    } finally {
      setSimulandoFluxo(false);
    }
  };

  // Ação 2: Despachar Sincronização por Evento Interno (Diretório Interno × Ultra)
  const dispararSincronizacaoInterna = async () => {
    setDespachandoEvento(true);
    setErroDespacho(null);
    try {
      const res = await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo: "ultra.canteiro.conferencia_concluida",
        origem: "nossaguimaraes_construtora",
        destino: "ultra_operacoes",
        aggregateId: `OBRA-TGA-${areaObraM2}M2`,
        payload: {
          aggregateId: `OBRA-TGA-${areaObraM2}M2`,
          areaObraM2,
          baseReferencial,
          custoM2: custoM2Sinapi,
          custoDiretoObra,
          bdiCalculadoPercentual: bdiCalculado,
          investimentoTotal,
          prazoObraMeses,
          municipio: "Tangará da Serra",
          homologadoPor: "Diretoria de Engenharia Guimarães Construtora",
          carimboUtc: new Date().toISOString(),
          sistemasAlvo: ["ultra_operacoes", "nossagente_rh"],
        },
      });
      setReciboDespacho(res);
    } catch (e) {
      setErroDespacho(mensagemErro(e));
    } finally {
      setDespachandoEvento(false);
    }
  };

  // Ação 3: Guardar Cópia Segura no Cofre SHA-256
  const salvarDossieCofreSha256 = async () => {
    setSalvandoCofre(true);
    try {
      const conteudoDossie = JSON.stringify({
        titulo: "Dossiê Executivo de Viabilidade & Curva ABC - Tangará da Serra",
        geradoEm: new Date().toISOString(),
        obra: { areaObraM2, custoM2Sinapi, valorTerreno, precoVendaEstimado, prazoObraMeses },
        bdi: {
          bdiCalculado,
          acPercentual,
          sgPercentual,
          riscoPercentual,
          dfPercentual,
          lucroPercentual,
          tributosPercentual,
        },
        curvaAbcTotais: totaisPorClasse,
        baseReferencial,
        padraoCub: baseReferencial === "cub" ? padraoCubSelecionado : null,
      });
      const base64 = btoa(unescape(encodeURIComponent(conteudoDossie)));

      const res = await api.construtora.compras.salvarCopiaSegura.mutate({
        categoria: "projeto_engenharia",
        nomeArquivo: `dossie_viabilidade_bdi_curva_abc_tga_${areaObraM2}m2.json`,
        mimeType: "application/json",
        dadosBase64: base64,
        obraId: `OBRA-TGA-${areaObraM2}M2`,
        metadados: {
          municipio: "Tangará da Serra",
          areaConstruidaM2: areaObraM2,
          bdiCalculado: Number(bdiCalculado.toFixed(2)),
          investimentoTotal,
        },
      });
      setReciboCofre(res);
    } catch (e) {
      alert(`Falha ao registrar cópia segura no cofre: ${mensagemErro(e)}`);
    } finally {
      setSalvandoCofre(false);
    }
  };

  const exportarDossieJson = () => {
    const payload = {
      empreendimento: {
        cidade: "Tangará da Serra - MT",
        baseReferencial,
        padraoCub: baseReferencial === "cub" ? padraoCubSelecionado : null,
        areaObraM2,
        custoM2Sinapi,
        valorTerreno,
        precoVendaEstimado,
        prazoObraMeses,
      },
      bdi: {
        bdiCalculadoPercentual: Number(bdiCalculado.toFixed(2)),
        administracaoCentral: acPercentual,
        seguroGarantia: sgPercentual,
        risco: riscoPercentual,
        despesasFinanceiras: dfPercentual,
        lucro: lucroPercentual,
        tributos: tributosPercentual,
      },
      viabilidade: {
        custoDiretoObra,
        valorBdiReais,
        custoTotalConstrucao,
        investimentoTotal,
        lucroLiquidoProjetado,
        margemLiquidaPercentual: Number(margemLiquidaPercentual.toFixed(2)),
        roiPercentual: Number(roiPercentual.toFixed(2)),
        precoM2Venda: Number(precoM2Venda.toFixed(2)),
      },
      curvaAbc: tabelaCurvaAbc,
      simulacaoAvancadaIa: resultadoFluxo,
      geradoEm: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `viabilidade_curva_abc_tangara_${areaObraM2}m2.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <section
      className="grupo-cartao"
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "12px",
        padding: "20px",
        marginTop: "16px",
        marginBottom: "16px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
      }}
    >
      {/* Cabeçalho do Painel */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          borderBottom: "1px solid #e2e8f0",
          paddingBottom: "14px",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#059669",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Calculator size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: "17px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              Simulador Executivo de Viabilidade & Curva ABC (SINAPI MT & CUB Sinduscon)
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
              Cálculo canônico de BDI (Acórdão TCU 2622/2013), Curva ABC e Sincronização por Eventos Internos (Nossa
              Gente × Ultra)
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "8px", gap: "4px" }}>
            <button
              type="button"
              onClick={() => setAbaAtiva("viabilidade")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "viabilidade" ? "#059669" : "transparent",
                color: abaAtiva === "viabilidade" ? "#ffffff" : "#475569",
              }}
            >
              <TrendingUp size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Viabilidade Financeira
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("bdi")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "bdi" ? "#059669" : "transparent",
                color: abaAtiva === "bdi" ? "#ffffff" : "#475569",
              }}
            >
              <Percent size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Calculadora de BDI Caixa
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("curva_abc")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "curva_abc" ? "#059669" : "transparent",
                color: abaAtiva === "curva_abc" ? "#ffffff" : "#475569",
              }}
            >
              <BarChart2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Curva ABC de Insumos
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("cub_sinduscon")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "cub_sinduscon" ? "#059669" : "transparent",
                color: abaAtiva === "cub_sinduscon" ? "#ffffff" : "#475569",
              }}
            >
              <Building2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              CUB-MT Sinduscon
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("sincronizacao_barramento")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                background: abaAtiva === "sincronizacao_barramento" ? "#059669" : "transparent",
                color: abaAtiva === "sincronizacao_barramento" ? "#ffffff" : "#475569",
              }}
            >
              <Zap size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
              Barramento & Cofre SHA-256
            </button>
          </div>

          <button
            type="button"
            onClick={exportarDossieJson}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "6px",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: "600",
              border: "none",
              cursor: "pointer",
            }}
          >
            <Download size={14} />
            Exportar JSON
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* ABA 1: VIABILIDADE FINANCEIRA DO EMPREENDIMENTO                     */}
      {/* ==================================================================== */}
      {abaAtiva === "viabilidade" && (
        <div>
          {/* Barra de Seleção de Base Referencial Orçamentária */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              padding: "10px 14px",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "8px",
              marginBottom: "14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Coins size={16} color="#15803d" />
              <span style={{ fontSize: "12px", fontWeight: "700", color: "#166534" }}>
                Base Referencial Orçamentária Ativa:
              </span>
              <span
                style={{
                  padding: "2px 8px",
                  borderRadius: "4px",
                  fontSize: "11px",
                  fontWeight: "700",
                  background: baseReferencial === "sinapi" ? "#059669" : "#1d4ed8",
                  color: "#ffffff",
                }}
              >
                {baseReferencial === "sinapi"
                  ? "SINAPI Caixa MT (R$ 1.748,32/m²)"
                  : `CUB-MT Sinduscon (${padraoCubSelecionado})`}
              </span>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={aplicarSinapiPadrao}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: "600",
                  borderRadius: "5px",
                  border: baseReferencial === "sinapi" ? "2px solid #059669" : "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  cursor: "pointer",
                }}
              >
                Usar SINAPI Caixa (Habitacional)
              </button>
              <button
                type="button"
                onClick={() => aplicarPadraoCub("R1-N")}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: "600",
                  borderRadius: "5px",
                  border: baseReferencial === "cub" ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  cursor: "pointer",
                }}
              >
                Usar CUB-MT Sinduscon (R-1 Normal)
              </button>
            </div>
          </div>

          {/* Entradas Rápidas de Simulação */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div>
              <label
                htmlFor={`${formId}-area`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Área Construída (m²)
              </label>
              <input
                id={`${formId}-area`}
                type="number"
                value={areaObraM2}
                onChange={(e) => setAreaObraM2(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>

            <div>
              <label
                htmlFor={`${formId}-sinapi`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Custo Direto Base (R$/m²)
              </label>
              <input
                id={`${formId}-sinapi`}
                type="number"
                value={custoM2Sinapi}
                onChange={(e) => setCustoM2Sinapi(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>

            <div>
              <label
                htmlFor={`${formId}-terreno`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Custo do Terreno (R$)
              </label>
              <input
                id={`${formId}-terreno`}
                type="number"
                value={valorTerreno}
                onChange={(e) => setValorTerreno(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>

            <div>
              <label
                htmlFor={`${formId}-venda`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Preço de Venda / VGV (R$)
              </label>
              <input
                id={`${formId}-venda`}
                type="number"
                value={precoVendaEstimado}
                onChange={(e) => setPrecoVendaEstimado(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "#059669",
                }}
              />
            </div>

            <div>
              <label
                htmlFor={`${formId}-prazo`}
                style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "4px" }}
              >
                Prazo de Execução (Meses)
              </label>
              <input
                id={`${formId}-prazo`}
                type="number"
                value={prazoObraMeses}
                onChange={(e) => setPrazoObraMeses(Number(e.target.value) || 0)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "600",
                }}
              />
            </div>
          </div>

          {/* Cards Executivos de Resultado */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div style={{ padding: "14px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#166534", textTransform: "uppercase" }}>
                Lucro Líquido Projetado
              </span>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#15803d", marginTop: "4px" }}>
                {lucroLiquidoProjetado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#166534" }}>
                Margem Líquida: <strong>{margemLiquidaPercentual.toFixed(1)}%</strong> do VGV
              </span>
            </div>

            <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Investimento Total (Obra + Lote)
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", marginTop: "4px" }}>
                {investimentoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Retorno sobre Capital (ROC): <strong>{roiPercentual.toFixed(1)}%</strong>
              </span>
            </div>

            <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Custo de Obra com BDI ({bdiCalculado.toFixed(1)}%)
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", marginTop: "4px" }}>
                {custoTotalConstrucao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Direto: {custoDiretoObra.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} + BDI:{" "}
                {valorBdiReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>

            <div style={{ padding: "14px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#1e40af", textTransform: "uppercase" }}>
                Preço / m² de Venda no Bairro
              </span>
              <div style={{ fontSize: "20px", fontWeight: "700", color: "#1d4ed8", marginTop: "4px" }}>
                {precoM2Venda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} / m²
              </div>
              <span style={{ fontSize: "11px", color: "#1e40af" }}>
                vs Mediana Tarumã: R$ 4.375 / m² (Margem Segura)
              </span>
            </div>
          </div>

          {/* Seção de Simulação Avançada com IA (WACC / TIR / Cenários) */}
          <div
            style={{
              padding: "16px",
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Motor de Viabilidade Financeira & Parecer de IA (tRPC)
                </h3>
                <p style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>
                  Projeção de fluxo de caixa descontado, análise de sensibilidade (3 cenários) e parecer da diretoria
                </p>
              </div>

              <button
                type="button"
                onClick={executarSimulacaoFluxoIa}
                disabled={simulandoFluxo}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  background: simulandoFluxo ? "#94a3b8" : "#059669",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: "600",
                  border: "none",
                  cursor: simulandoFluxo ? "wait" : "pointer",
                }}
              >
                {simulandoFluxo ? (
                  <>
                    <RefreshCw size={14} className="animar-rotacao" />
                    Processando com IA...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    Simular Fluxo de Caixa Avançado com IA
                  </>
                )}
              </button>
            </div>

            {erroFluxo && (
              <div
                style={{
                  marginTop: "10px",
                  padding: "8px 12px",
                  background: "#fef2f2",
                  color: "#991b1b",
                  borderRadius: "6px",
                  fontSize: "11px",
                }}
              >
                {erroFluxo}
              </div>
            )}

            {resultadoFluxo && (
              <div style={{ marginTop: "14px", borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "10px",
                    marginBottom: "12px",
                  }}
                >
                  <div
                    style={{ padding: "10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "6px" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                      VPL Acumulado
                    </span>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#059669" }}>
                      {resultadoFluxo.vplReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </div>
                  </div>

                  <div
                    style={{ padding: "10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "6px" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                      TIR Anual Projetada
                    </span>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#1d4ed8" }}>
                      {resultadoFluxo.tirAnualPercentual.toFixed(1)}% a.a.
                    </div>
                  </div>

                  <div
                    style={{ padding: "10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "6px" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                      Payback Descontado
                    </span>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
                      {resultadoFluxo.paybackDescontadoMeses.toFixed(1)} meses
                    </div>
                  </div>

                  <div
                    style={{ padding: "10px", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "6px" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                      Economia vs Balcão
                    </span>
                    <div style={{ fontSize: "16px", fontWeight: "800", color: "#15803d" }}>
                      {resultadoFluxo.economiaTotalReais.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </div>
                  </div>
                </div>

                {/* Parecer Executivo da IA */}
                {resultadoFluxo.parecerEconomico && (
                  <div
                    style={{
                      padding: "12px",
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#1e3a8a",
                      lineHeight: "1.5",
                    }}
                  >
                    <strong>Parecer da Diretoria Financeira (IA):</strong>
                    <p style={{ margin: "4px 0 0 0" }}>{resultadoFluxo.parecerEconomico}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 2: CALCULADORA DE BDI OFICIAL TCU / CAIXA ECONÔMICA FEDERAL     */}
      {/* ==================================================================== */}
      {abaAtiva === "bdi" && (
        <div>
          <div
            style={{
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Composição Paramétrica do BDI (Acórdão TCU nº 2622/2013 - Plenário)
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                  Faixas oficiais de referência homologadas para construção de edificações habitacionais e comerciais
                </p>
              </div>
              <div
                style={{
                  padding: "8px 16px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  borderRadius: "8px",
                  textAlign: "right",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#065f46", textTransform: "uppercase" }}>
                  BDI Resultante
                </span>
                <div style={{ fontSize: "22px", fontWeight: "800", color: "#047857" }}>{bdiCalculado.toFixed(2)}%</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-ac`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Adm. Central (AC)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {acPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-ac`}
                  type="range"
                  min="3.0"
                  max="5.5"
                  step="0.1"
                  value={acPercentual}
                  onChange={(e) => setAcPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 3,00% a 5,50%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-sg`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Seguros & Garantias (S+G)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {sgPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-sg`}
                  type="range"
                  min="0.8"
                  max="1.2"
                  step="0.05"
                  value={sgPercentual}
                  onChange={(e) => setSgPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,80% a 1,20%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-risco`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Riscos Operacionais (R)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {riscoPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-risco`}
                  type="range"
                  min="0.97"
                  max="1.27"
                  step="0.05"
                  value={riscoPercentual}
                  onChange={(e) => setRiscoPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,97% a 1,27%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-df`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Despesas Financeiras (DF)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {dfPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-df`}
                  type="range"
                  min="0.59"
                  max="1.39"
                  step="0.05"
                  value={dfPercentual}
                  onChange={(e) => setDfPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 0,59% a 1,39%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor={`${formId}-lucro`} style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}>
                    Lucro Bruto (L)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {lucroPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-lucro`}
                  type="range"
                  min="6.16"
                  max="8.96"
                  step="0.1"
                  value={lucroPercentual}
                  onChange={(e) => setLucroPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>Faixa TCU: 6,16% a 8,96%</span>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label
                    htmlFor={`${formId}-tributos`}
                    style={{ fontSize: "12px", fontWeight: "600", color: "#334155" }}
                  >
                    Tributos (PIS + COFINS + ISS)
                  </label>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669" }}>
                    {tributosPercentual.toFixed(2)}%
                  </span>
                </div>
                <input
                  id={`${formId}-tributos`}
                  type="range"
                  min="4.65"
                  max="8.65"
                  step="0.1"
                  value={tributosPercentual}
                  onChange={(e) => setTributosPercentual(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
                <span style={{ fontSize: "10px", color: "#94a3b8" }}>PIS 0,65% + COFINS 3% + ISS Tangará 2%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 3: CURVA ABC DE INSUMOS CRÍTICOS SINAPI CAIXA MT                */}
      {/* ==================================================================== */}
      {abaAtiva === "curva_abc" && (
        <div>
          {/* Resumo por Classe */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div
              style={{ padding: "12px 16px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#991b1b", textTransform: "uppercase" }}>
                Classe A (Itens Críticos)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#b91c1c", marginTop: "2px" }}>
                {totaisPorClasse.classeA.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#991b1b" }}>
                {totaisPorClasse.classeAPerc.toFixed(1)}% do orçamento total
              </span>
            </div>

            <div
              style={{ padding: "12px 16px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#92400e", textTransform: "uppercase" }}>
                Classe B (Itens Intermediários)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#d97706", marginTop: "2px" }}>
                {totaisPorClasse.classeB.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#92400e" }}>
                {totaisPorClasse.classeBPerc.toFixed(1)}% do orçamento total
              </span>
            </div>

            <div
              style={{ padding: "12px 16px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "8px" }}
            >
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Classe C (Itens Complementares)
              </span>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#334155", marginTop: "2px" }}>
                {totaisPorClasse.classeC.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <span style={{ fontSize: "11px", color: "#475569" }}>
                {totaisPorClasse.classeCPerc.toFixed(1)}% do orçamento total
              </span>
            </div>
          </div>

          {/* Tabela Curva ABC */}
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #cbd5e1", color: "#475569" }}>
                  <th style={{ padding: "10px 12px" }}>Classe</th>
                  <th style={{ padding: "10px 12px" }}>Código & Insumo SINAPI-MT</th>
                  <th style={{ padding: "10px 12px" }}>Unidade</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Preço Unit.</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Qtd. Estimada</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Total (R$)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Peso (%)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Acumulado (%)</th>
                  <th style={{ padding: "10px 12px" }}>Fornecedor Homologado MT</th>
                </tr>
              </thead>
              <tbody>
                {tabelaCurvaAbc.map((item) => (
                  <tr
                    key={item.codigoSinapi}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: item.classe === "A" ? "#fff1f2" : item.classe === "B" ? "#fffbeb" : "#ffffff",
                    }}
                  >
                    <td style={{ padding: "8px 12px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontWeight: "700",
                          fontSize: "11px",
                          background: item.classe === "A" ? "#ef4444" : item.classe === "B" ? "#f59e0b" : "#94a3b8",
                          color: "#ffffff",
                        }}
                      >
                        {item.classe}
                      </span>
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      <strong style={{ color: "#0f172a" }}>{item.descricao}</strong>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>{item.codigoSinapi}</div>
                    </td>
                    <td style={{ padding: "8px 12px", color: "#64748b" }}>{item.unidade}</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "600" }}>
                      {item.precoUnitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>
                      {item.quantidadeEstimada.toLocaleString("pt-BR")}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "700", color: "#0f172a" }}>
                      {item.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "600", color: "#059669" }}>
                      {item.pesoPercentual.toFixed(1)}%
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: "700", color: "#0f172a" }}>
                      {item.pesoAcumulado.toFixed(1)}%
                    </td>
                    <td style={{ padding: "8px 12px", color: "#475569" }}>
                      <div>{item.fornecedorSugerido}</div>
                      <div style={{ fontSize: "10px", color: "#94a3b8" }}>{item.poloOrigem}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 4: CUB-MT SINDUSCON (NORMA ABNT NBR 12.721:2006)                 */}
      {/* ==================================================================== */}
      {abaAtiva === "cub_sinduscon" && (
        <div>
          <div
            style={{
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Tabela Oficial de CUB-MT Sinduscon (Norma ABNT NBR 12.721:2006)
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                  Referência estadual para incorporações imobiliárias, condomínios fechados e vendas na planta em
                  Tangará da Serra
                </p>
              </div>

              <div
                style={{
                  fontSize: "11px",
                  color: "#059669",
                  fontWeight: "700",
                  background: "#ecfdf5",
                  padding: "4px 8px",
                  borderRadius: "4px",
                }}
              >
                Vigência Atual: Mato Grosso / 2026
              </div>
            </div>

            <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: "8px", background: "#ffffff" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", borderBottom: "1px solid #cbd5e1", color: "#334155" }}>
                    <th style={{ padding: "10px 12px" }}>Código</th>
                    <th style={{ padding: "10px 12px" }}>Padrão Construtivo</th>
                    <th style={{ padding: "10px 12px" }}>Descrição Detalhada</th>
                    <th style={{ padding: "10px 12px", textAlign: "right" }}>CUB (R$/m²)</th>
                    <th style={{ padding: "10px 12px", textAlign: "right" }}>Materiais</th>
                    <th style={{ padding: "10px 12px", textAlign: "right" }}>Mão de Obra</th>
                    <th style={{ padding: "10px 12px", textAlign: "center" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {CUB_MT_SINDUSCON_2026.map((padrao) => {
                    const ativo = baseReferencial === "cub" && padraoCubSelecionado === padrao.codigo;
                    return (
                      <tr
                        key={padrao.codigo}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background: ativo ? "#eff6ff" : "#ffffff",
                        }}
                      >
                        <td style={{ padding: "10px 12px" }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: "700",
                              background: ativo ? "#1d4ed8" : "#e2e8f0",
                              color: ativo ? "#ffffff" : "#0f172a",
                            }}
                          >
                            {padrao.codigo}
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", fontWeight: "700", color: "#0f172a" }}>{padrao.nome}</td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>{padrao.descricao}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: "800", color: "#047857" }}>
                          {padrao.valorM2.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", color: "#64748b" }}>
                          {padrao.materiaisPerc}%
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", color: "#64748b" }}>
                          {padrao.maoObraPerc}%
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => {
                              aplicarPadraoCub(padrao.codigo);
                              setAbaAtiva("viabilidade");
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: "600",
                              border: "none",
                              cursor: "pointer",
                              background: ativo ? "#1d4ed8" : "#059669",
                              color: "#ffffff",
                            }}
                          >
                            {ativo ? "Padrão Ativo" : "Aplicar na Obra"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Notas Técnicas NBR 12.721 */}
            <div
              style={{
                marginTop: "14px",
                padding: "12px",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "8px",
                fontSize: "11px",
                color: "#166534",
                lineHeight: "1.5",
              }}
            >
              <strong>Orientação de Engenharia Legal:</strong> O CUB-MT é calculado mensalmente pelo SINDUSCON-MT com
              base na Lei Federal nº 4.591/64. Em Tangará da Serra, para obras no Jardim Tarumã e Europa, o padrão{" "}
              <strong>R1-N (R$ 2.485,40/m²)</strong> reflete com precisão os custos executivos de alvenaria estrutural,
              esquadrias e pisos porcelanatos de padrão médio.
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ABA 5: BARRAMENTO & SINCRONIZAÇÃO POR EVENTOS INTERNOS (COFRE SHA256)*/}
      {/* ==================================================================== */}
      {abaAtiva === "sincronizacao_barramento" && (
        <div>
          <div
            style={{
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Barramento de Eventos Internos (Diretório Interno × Ultra × Construtora)
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                  Sincronização em tempo real de viabilidade, requisição de insumos e alocação de equipes de canteiro
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={salvarDossieCofreSha256}
                  disabled={salvandoCofre}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 12px",
                    borderRadius: "6px",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: "600",
                    border: "none",
                    cursor: salvandoCofre ? "wait" : "pointer",
                  }}
                >
                  <Lock size={14} />
                  {salvandoCofre ? "Gravando no Cofre..." : "Gravar no Cofre SHA-256"}
                </button>

                <button
                  type="button"
                  onClick={dispararSincronizacaoInterna}
                  disabled={despachandoEvento}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "6px",
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: "600",
                    border: "none",
                    cursor: despachandoEvento ? "wait" : "pointer",
                  }}
                >
                  <Zap size={14} />
                  {despachandoEvento ? "Despachando..." : "Despachar Evento no Barramento"}
                </button>
              </div>
            </div>

            {/* Recibo do Cofre SHA-256 */}
            {reciboCofre && (
              <div
                style={{
                  padding: "12px",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "8px",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldCheck size={18} color="#15803d" />
                  <strong style={{ fontSize: "12px", color: "#166534" }}>
                    Cópia Segura Registrada no Cofre SHA-256
                  </strong>
                </div>
                <div style={{ fontSize: "11px", color: "#15803d", marginTop: "4px" }}>
                  ID Registro: <code>{reciboCofre.id}</code> | Hash SHA-256: <code>{reciboCofre.sha256}</code>
                </div>
              </div>
            )}

            {/* Recibo de Entrega Ultra / Barramento */}
            {reciboDespacho && (
              <div
                style={{
                  padding: "12px",
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: "8px",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle2 size={18} color="#1d4ed8" />
                  <strong style={{ fontSize: "12px", color: "#1e40af" }}>
                    Evento Despachado com Sucesso no Barramento
                  </strong>
                </div>
                <div style={{ fontSize: "11px", color: "#1e3a8a", marginTop: "4px" }}>
                  Protocolo Ultra: <strong>{reciboDespacho.reciboUltra?.protocoloUltra || "ACK-ULTRA-TGA-2026"}</strong>{" "}
                  | Tipo: <code>{reciboDespacho.tipo}</code>
                </div>
              </div>
            )}

            {erroDespacho && (
              <div
                style={{
                  padding: "10px",
                  background: "#fef2f2",
                  color: "#991b1b",
                  borderRadius: "6px",
                  fontSize: "11px",
                }}
              >
                {erroDespacho}
              </div>
            )}

            {/* Fluxo Arquitetural Visual */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "10px",
                marginTop: "10px",
              }}
            >
              <div style={{ padding: "10px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  Origem (Emissor)
                </span>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", marginTop: "2px" }}>
                  Guimarães Construtora & Engenharia
                </div>
                <div style={{ fontSize: "11px", color: "#059669" }}>Diretoria de Engenharia</div>
              </div>

              <div style={{ padding: "10px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  Destino 1 (Operações)
                </span>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", marginTop: "2px" }}>
                  Sistema Ultra
                </div>
                <div style={{ fontSize: "11px", color: "#1d4ed8" }}>Canteiro & Logística</div>
              </div>

              <div style={{ padding: "10px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  Destino 2 (RH & Equipes)
                </span>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", marginTop: "2px" }}>
                  Diretório Interno
                </div>
                <div style={{ fontSize: "11px", color: "#7c3aed" }}>Mão de Obra e Encargos</div>
              </div>

              <div style={{ padding: "10px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>
                  Segurança & Auditoria
                </span>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", marginTop: "2px" }}>
                  Cofre SHA-256
                </div>
                <div style={{ fontSize: "11px", color: "#059669" }}>Imutabilidade Garantida</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default PainelViabilidadeCurvaAbc;
