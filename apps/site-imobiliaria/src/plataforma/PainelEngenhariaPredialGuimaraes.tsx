import {
  Brain,
  Building2,
  Calculator,
  ClipboardList,
  Eye,
  Gauge,
  Layers,
  Printer,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { reais } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import AbaCopilotoIaPredial from "./componentes-prediais/AbaCopilotoIaPredial";

// Tipologias Oficiais de Edifícios Verticais (NBR 12721 e CUB-MT Sinduscon)
export interface TipologiaPredial {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  pavimentosPadrao: number;
  subsolosPadrao: number;
  areaPavimentoPadrao: number;
  cubBaseM2: number;
  taxaAcoKgM3: number;
  taxaConcretoM3M2: number;
  diasPorLajePadrao: number;
  populacaoPorUnidade: number;
}

export const TIPOLOGIAS_PREDIAIS: TipologiaPredial[] = [
  {
    id: "r16-alto",
    codigo: "R-16A",
    nome: "Edifício Residencial Torre Única (R-16 Alto Padrão)",
    descricao:
      "Torre residencial de 16 pavimentos, 2 subsolos de garagem, hall com pé-direito duplo, 2 a 3 suítes por unidade e rooftop com piscina e lounge gourmet.",
    pavimentosPadrao: 16,
    subsolosPadrao: 2,
    areaPavimentoPadrao: 420,
    cubBaseM2: 3890,
    taxaAcoKgM3: 98,
    taxaConcretoM3M2: 0.38,
    diasPorLajePadrao: 8,
    populacaoPorUnidade: 3.5,
  },
  {
    id: "r8-normal",
    codigo: "R-8N",
    nome: "Edifício Residencial Médio Porte (R-8 Padrão Normal)",
    descricao:
      "Edifício residencial com 8 pavimentos, 1 subsolo, apartamentos de 2 dormitórios, estrutura em concreto armado e lajes nervuradas com cubetas.",
    pavimentosPadrao: 8,
    subsolosPadrao: 1,
    areaPavimentoPadrao: 380,
    cubBaseM2: 3180,
    taxaAcoKgM3: 88,
    taxaConcretoM3M2: 0.34,
    diasPorLajePadrao: 10,
    populacaoPorUnidade: 3.0,
  },
  {
    id: "c16-corp",
    codigo: "C-16",
    nome: "Edifício Comercial Corporativo (C-16 Andares Corridos)",
    descricao:
      "Torre corporativa de 16 andares com lajes abertas sem pilares internos, fachada cortina em pele de vidro structural glazing, subestação abrigada e piso elevado.",
    pavimentosPadrao: 16,
    subsolosPadrao: 3,
    areaPavimentoPadrao: 550,
    cubBaseM2: 4450,
    taxaAcoKgM3: 110,
    taxaConcretoM3M2: 0.42,
    diasPorLajePadrao: 7,
    populacaoPorUnidade: 12.0,
  },
  {
    id: "c8-salas",
    codigo: "C-8",
    nome: "Edifício Comercial de Salas e Consultórios (C-8)",
    descricao:
      "Edifício de 8 pavimentos com salas modulares para clínicas e escritórios, prumadas individualizadas, acessibilidade NBR 9050 e estacionamento rotativo.",
    pavimentosPadrao: 8,
    subsolosPadrao: 2,
    areaPavimentoPadrao: 400,
    cubBaseM2: 3620,
    taxaAcoKgM3: 92,
    taxaConcretoM3M2: 0.36,
    diasPorLajePadrao: 9,
    populacaoPorUnidade: 6.0,
  },
  {
    id: "misto-mall-studios",
    codigo: "MIS-14",
    nome: "Edifício Misto (Mall Térreo + Studios Verticais)",
    descricao:
      "Empreendimento híbrido com lojas e conveniência no térreo e mezanino, e 12 andares de studios compactos inteligentes de 32m² a 48m² com lavanderia compartilhada.",
    pavimentosPadrao: 14,
    subsolosPadrao: 2,
    areaPavimentoPadrao: 460,
    cubBaseM2: 3950,
    taxaAcoKgM3: 102,
    taxaConcretoM3M2: 0.39,
    diasPorLajePadrao: 8,
    populacaoPorUnidade: 1.8,
  },
];

// Componente Canvas Isométrico Interativo da Torre
function TorreCanvasIsometria({
  numPavimentos,
  numSubsolos,
  pavimentoSelecionado,
}: {
  numPavimentos: number;
  numSubsolos: number;
  pavimentoSelecionado: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [anguloRotacao, setAnguloRotacao] = useState<number>(35);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const largura = canvas.width;
    const altura = canvas.height;
    ctx.clearRect(0, 0, largura, altura);

    const radRot = (anguloRotacao * Math.PI) / 180;
    const radInc = (26 * Math.PI) / 180;
    const cosRot = Math.cos(radRot);
    const sinRot = Math.sin(radRot);
    const sinInc = Math.sin(radInc);

    const centroX = largura / 2;
    const centroY = altura * 0.76;

    const proj = (x: number, y: number, z: number): [number, number] => {
      const rx = x * cosRot - y * sinRot;
      const ry = x * sinRot + y * cosRot;
      const px = centroX + rx;
      const py = centroY - ry * sinInc - z * 0.85;
      return [px, py];
    };

    // Terreno base
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    for (let g = -100; g <= 100; g += 25) {
      const [x1, y1] = proj(g, -100, 0);
      const [x2, y2] = proj(g, 100, 0);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const [x3, y3] = proj(-100, g, 0);
      const [x4, y4] = proj(100, g, 0);
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.stroke();
    }

    const w = 55;
    const d = 40;
    const hAndar = Math.max(7, Math.min(13, 200 / (numPavimentos + numSubsolos)));

    // Subsolos (z negativo)
    for (let s = numSubsolos; s >= 1; s--) {
      const _zBase = -s * hAndar;
      const zTopo = -(s - 1) * hAndar;
      const isSel = pavimentoSelecionado === -s;

      ctx.fillStyle = isSel ? "#E0531A" : "rgba(30, 41, 59, 0.9)";
      ctx.strokeStyle = isSel ? "#fed7aa" : "#475569";
      ctx.lineWidth = isSel ? 2 : 1;

      const [p1x, p1y] = proj(-w, -d, zTopo);
      const [p2x, p2y] = proj(w, -d, zTopo);
      const [p3x, p3y] = proj(w, d, zTopo);
      const [p4x, p4y] = proj(-w, d, zTopo);

      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.lineTo(p4x, p4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Pavimentos acima do solo (0 a numPavimentos)
    for (let p = 0; p <= numPavimentos; p++) {
      const zBase = p * hAndar;
      const zTopo = (p + 1) * hAndar - 1.5;
      const isSel = pavimentoSelecionado === p;

      let corFace = "rgba(15, 23, 42, 0.75)";
      let corBorda = "#64748b";
      if (isSel) {
        corFace = "#E0531A";
        corBorda = "#fed7aa";
      } else if (p === 0) {
        corFace = "rgba(16, 185, 129, 0.5)";
        corBorda = "#10b981";
      } else if (p === numPavimentos) {
        corFace = "rgba(2, 132, 199, 0.55)";
        corBorda = "#38bdf8";
      } else if (p <= 6) {
        corFace = "rgba(16, 185, 129, 0.4)";
      } else if (p <= 10) {
        corFace = "rgba(245, 158, 11, 0.4)";
      }

      ctx.fillStyle = corFace;
      ctx.strokeStyle = corBorda;
      ctx.lineWidth = isSel ? 2.5 : 1;

      // Fachada frontal
      const [f1x, f1y] = proj(w, -d, zBase);
      const [f2x, f2y] = proj(w, d, zBase);
      const [f3x, f3y] = proj(w, d, zTopo);
      const [f4x, f4y] = proj(w, -d, zTopo);

      ctx.beginPath();
      ctx.moveTo(f1x, f1y);
      ctx.lineTo(f2x, f2y);
      ctx.lineTo(f3x, f3y);
      ctx.lineTo(f4x, f4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Laje de teto
      const [l1x, l1y] = proj(-w, -d, zTopo);
      const [l2x, l2y] = proj(w, -d, zTopo);
      const [l3x, l3y] = proj(w, d, zTopo);
      const [l4x, l4y] = proj(-w, d, zTopo);

      ctx.fillStyle = isSel ? "#E0531A" : "#334155";
      ctx.beginPath();
      ctx.moveTo(l1x, l1y);
      ctx.lineTo(l2x, l2y);
      ctx.lineTo(l3x, l3y);
      ctx.lineTo(l4x, l4y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Grua ascensional no topo
    const zRooftop = (numPavimentos + 1) * hAndar;
    const [gr1x, gr1y] = proj(-w - 8, 0, 0);
    const [gr2x, gr2y] = proj(-w - 8, 0, zRooftop + 35);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gr1x, gr1y);
    ctx.lineTo(gr2x, gr2y);
    ctx.stroke();

    const [br1x, br1y] = proj(-w - 24, 0, zRooftop + 35);
    const [br2x, br2y] = proj(w + 18, 0, zRooftop + 35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(br1x, br1y);
    ctx.lineTo(br2x, br2y);
    ctx.stroke();
  }, [numPavimentos, numSubsolos, pavimentoSelecionado, anguloRotacao]);

  return (
    <div
      style={{
        background: "#0b192c",
        borderRadius: "10px",
        padding: "12px",
        marginBottom: "14px",
        border: "1px solid rgba(224, 83, 26, 0.3)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <span style={{ fontSize: "11px", fontWeight: 800, color: "#cbd5e1", textTransform: "uppercase" }}>
          Torre 3D Isométrica BIM
        </span>
        <span
          style={{
            fontSize: "10px",
            background: "#E0531A",
            color: "#ffffff",
            padding: "1px 6px",
            borderRadius: "4px",
            fontWeight: 700,
          }}
        >
          {anguloRotacao}° Órbita
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={320}
        height={220}
        style={{
          display: "block",
          margin: "0 auto",
          background: "radial-gradient(circle, #1e293b 0%, #080f1d 100%)",
          borderRadius: "8px",
        }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px" }}>
        <span style={{ fontSize: "10px", color: "#94a3b8" }}>Rotacionar:</span>
        <input
          type="range"
          min={0}
          max={90}
          value={anguloRotacao}
          onChange={(e) => setAnguloRotacao(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#E0531A" }}
        />
      </div>
    </div>
  );
}

export default function PainelEngenhariaPredialGuimaraes() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);
  const [searchParams, setSearchParams] = useSearchParams();
  const abaQuery = searchParams.get("aba") as
    | "orcamento"
    | "linha-balanco"
    | "trafego-prumadas"
    | "bim-torre"
    | "geotecnia-fundacoes"
    | "cotacoes-fornecedores"
    | "dossie"
    | "copiloto-ia"
    | null;

  const abasValidas = [
    "orcamento",
    "linha-balanco",
    "trafego-prumadas",
    "bim-torre",
    "geotecnia-fundacoes",
    "cotacoes-fornecedores",
    "dossie",
    "copiloto-ia",
  ];

  const [abaAtiva, setAbaAtivaInterno] = useState<
    | "orcamento"
    | "linha-balanco"
    | "trafego-prumadas"
    | "bim-torre"
    | "geotecnia-fundacoes"
    | "cotacoes-fornecedores"
    | "dossie"
    | "copiloto-ia"
  >(abaQuery && abasValidas.includes(abaQuery) ? abaQuery : "orcamento");

  const setAbaAtiva = (novaAba: typeof abaAtiva) => {
    setAbaAtivaInterno(novaAba);
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set("aba", novaAba);
        return p;
      },
      { replace: true },
    );
  };

  // Estado da visualização BIM 4D e Geotecnia
  const [pavimentoSelecionado, setPavimentoSelecionado] = useState<number>(8);
  const [tipoSoloSpt, setTipoSoloSpt] = useState<string>("argila-arenosa-mt");
  const [diametroEstacaMm, setDiametroEstacaMm] = useState<number>(600);
  const [fornecedorAcoSelecionado, setFornecedorAcoSelecionado] = useState<string>("gerdau");
  const [fornecedorConcretoSelecionado, setFornecedorConcretoSelecionado] = useState<string>("polimix");

  // Configurações do Edifício
  const [tipologiaId, setTipologiaId] = useState<string>("r16-alto");
  const tipologia: TipologiaPredial = useMemo(
    () => (TIPOLOGIAS_PREDIAIS.find((t) => t.id === tipologiaId) ?? TIPOLOGIAS_PREDIAIS[0])!,
    [tipologiaId],
  );

  const [numPavimentos, setNumPavimentos] = useState<number>(tipologia.pavimentosPadrao);
  const [numSubsolos, setNumSubsolos] = useState<number>(tipologia.subsolosPadrao);
  const [areaPavimento, setAreaPavimento] = useState<number>(tipologia.areaPavimentoPadrao);
  const [unidadesPorAndar, setUnidadesPorAndar] = useState<number>(4);
  const [numElevadores, setNumElevadores] = useState<number>(2);
  const [diasPorLaje, setDiasPorLaje] = useState<number>(tipologia.diasPorLajePadrao);
  const [padraoAcabamento, setPadraoAcabamento] = useState<"normal" | "alto" | "luxo">("alto");

  // Opcionais Tecnológicos de Prédios
  const [incluirPeleVidro, setIncluirPeleVidro] = useState<boolean>(true);
  const [incluirProtensao, setIncluirProtensao] = useState<boolean>(true);
  const [incluirGerador, setIncluirGerador] = useState<boolean>(true);
  const [incluirSubestacao, setIncluirSubestacao] = useState<boolean>(true);
  const [incluirVrf, setIncluirVrf] = useState<boolean>(true);
  const [incluirLazerRooftop, setIncluirLazerRooftop] = useState<boolean>(true);
  const [incluirAutomacaoPredial, setIncluirAutomacaoPredial] = useState<boolean>(true);

  // Sincroniza parâmetros quando a tipologia é alterada
  const mudarTipologia = (novaTipologiaId: string) => {
    setTipologiaId(novaTipologiaId);
    const sel = TIPOLOGIAS_PREDIAIS.find((t) => t.id === novaTipologiaId);
    if (sel) {
      setNumPavimentos(sel.pavimentosPadrao);
      setNumSubsolos(sel.subsolosPadrao);
      setAreaPavimento(sel.areaPavimentoPadrao);
      setDiasPorLaje(sel.diasPorLajePadrao);
    }
  };

  // Cálculos de Áreas e Quantitativos Estruturais
  const areas = useMemo(() => {
    const totalPavimentos = numPavimentos + numSubsolos;
    const areaConstruidaTotal = (numPavimentos + numSubsolos) * areaPavimento;
    const areaGaragens = numSubsolos * areaPavimento;
    const areaTipo = (numPavimentos - 2) * areaPavimento; // desconta térreo e ático
    const areaPrivativaEstimada = areaTipo * 0.82; // 82% aproveitamento
    const areaComum = areaConstruidaTotal - areaPrivativaEstimada;
    const totalUnidades = (numPavimentos - 2) * unidadesPorAndar;

    // Volume de concreto e peso de aço
    const volumeConcretoM3 = areaConstruidaTotal * tipologia.taxaConcretoM3M2;
    const pesoAcoKg = volumeConcretoM3 * tipologia.taxaAcoKgM3;
    const pesoAcoTon = pesoAcoKg / 1000;

    return {
      totalPavimentos,
      areaConstruidaTotal,
      areaGaragens,
      areaPrivativaEstimada,
      areaComum,
      totalUnidades,
      volumeConcretoM3,
      pesoAcoKg,
      pesoAcoTon,
    };
  }, [numPavimentos, numSubsolos, areaPavimento, unidadesPorAndar, tipologia]);

  // Custos Paramétricos por Subsistema do Edifício
  const custos = useMemo(() => {
    // Multiplicador do padrão
    const multPadrao = padraoAcabamento === "normal" ? 0.92 : padraoAcabamento === "alto" ? 1.05 : 1.25;
    const cubEfetivo = tipologia.cubBaseM2 * multPadrao;

    const baseCusto = areas.areaConstruidaTotal * cubEfetivo;

    // Distribuição analítica dos subsistemas de prédios (conforme NBR 12721)
    const fundacoes = baseCusto * 0.085;
    const estrutura = baseCusto * 0.225 * (incluirProtensao ? 1.08 : 1.0);
    const vedacoesDrywall = baseCusto * 0.095;
    const fachada = baseCusto * 0.115 * (incluirPeleVidro ? 1.2 : 1.0);
    const hidrossanitarias = baseCusto * 0.085;
    const eletricaSubestacao = baseCusto * 0.09 * (incluirSubestacao ? 1.15 : 1.0);
    const incendioSpcip = baseCusto * 0.055;
    const climatizacao = baseCusto * 0.065 * (incluirVrf ? 1.25 : 0.7);
    const transporteVertical = 235000 * numElevadores + (numPavimentos > 12 ? 85000 : 0);
    const automacaoSeguranca = incluirAutomacaoPredial ? 145000 + areas.totalUnidades * 1200 : 45000;
    const acabamentosLazer = baseCusto * 0.12 * (incluirLazerRooftop ? 1.25 : 1.0);
    const administracaoObra = baseCusto * 0.065;

    const custoTotalObra =
      fundacoes +
      estrutura +
      vedacoesDrywall +
      fachada +
      hidrossanitarias +
      eletricaSubestacao +
      incendioSpcip +
      climatizacao +
      transporteVertical +
      automacaoSeguranca +
      acabamentosLazer +
      administracaoObra;

    const custoM2Construido = custoTotalObra / areas.areaConstruidaTotal;
    const custoM2Privativo = custoTotalObra / (areas.areaPrivativaEstimada || 1);
    const custoPorPavimento = custoTotalObra / areas.totalPavimentos;
    const custoPorApartamento = areas.totalUnidades > 0 ? custoTotalObra / areas.totalUnidades : 0;

    // Projeção de VGV e Lucro da Construtora
    const precoVendaM2Privativo = custoM2Privativo * 1.55; // margem bruta com terreno e corretagem
    const vgvProjetado = areas.areaPrivativaEstimada * precoVendaM2Privativo;
    const margemBrutaEstimada = vgvProjetado - custoTotalObra;

    return {
      fundacoes,
      estrutura,
      vedacoesDrywall,
      fachada,
      hidrossanitarias,
      eletricaSubestacao,
      incendioSpcip,
      climatizacao,
      transporteVertical,
      automacaoSeguranca,
      acabamentosLazer,
      administracaoObra,
      custoTotalObra,
      custoM2Construido,
      custoM2Privativo,
      custoPorPavimento,
      custoPorApartamento,
      precoVendaM2Privativo,
      vgvProjetado,
      margemBrutaEstimada,
    };
  }, [
    areas,
    tipologia,
    padraoAcabamento,
    incluirPeleVidro,
    incluirProtensao,
    incluirSubestacao,
    incluirVrf,
    incluirLazerRooftop,
    incluirAutomacaoPredial,
    numElevadores,
    numPavimentos,
  ]);

  // Linha de Balanço e Ciclo de Lajes
  const linhaBalanco = useMemo(() => {
    const totalLajes = numSubsolos + numPavimentos;
    const diasUteisTotais = 60 + totalLajes * diasPorLaje + 90; // fundação (60d) + lajes + acabamentos (90d)
    const mesesEstimados = Math.ceil(diasUteisTotais / 22);

    const lajes = [];
    // Subsolos
    for (let s = numSubsolos; s >= 1; s--) {
      lajes.push({
        nivel: -s,
        rotulo: `Subsolo ${s} (Garagens)`,
        tipo: "subsolo",
        fck: 40,
        volume: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 1.15),
        status: "concluido",
      });
    }
    // Térreo
    lajes.push({
      nivel: 0,
      rotulo: "Térreo / Hall Social Pé-Direito Duplo",
      tipo: "terreo",
      fck: 45,
      volume: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 1.2),
      status: "concluido",
    });
    // Pavimentos Tipo
    for (let p = 1; p <= numPavimentos - 2; p++) {
      const status =
        p <= Math.floor(numPavimentos * 0.45)
          ? "concluido"
          : p === Math.floor(numPavimentos * 0.45) + 1
            ? "em_execucao"
            : "programado";
      lajes.push({
        nivel: p,
        rotulo: `Pavimento Tipo ${p}`,
        tipo: "tipo",
        fck: 40,
        volume: Math.round(areaPavimento * tipologia.taxaConcretoM3M2),
        status,
      });
    }
    // Ático / Cobertura
    lajes.push({
      nivel: numPavimentos - 1,
      rotulo: `Cobertura / Rooftop Gourmet & Piscinas`,
      tipo: "cobertura",
      fck: 40,
      volume: Math.round(areaPavimento * tipologia.taxaConcretoM3M2),
      status: "programado",
    });
    // Barrilete e Caixa d'Água
    lajes.push({
      nivel: numPavimentos,
      rotulo: `Barrilete & Reservatório Superior`,
      tipo: "barrilete",
      fck: 35,
      volume: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 0.6),
      status: "programado",
    });

    return {
      totalLajes,
      diasUteisTotais,
      mesesEstimados,
      lajes,
    };
  }, [numSubsolos, numPavimentos, areaPavimento, diasPorLaje, tipologia]);

  // Cálculo de Tráfego de Elevadores (NBR 5665 / NBR 16858)
  const trafegoElevadores = useMemo(() => {
    const populacaoTotal = Math.round(areas.totalUnidades * tipologia.populacaoPorUnidade);
    // NBR exige capacidade de transporte em 5 min (HC5) de no mínimo 10% da população para prédios residenciais
    const hc5Exigido = Math.ceil(populacaoTotal * 0.1);
    const velocidadeElevador = numPavimentos <= 8 ? 1.0 : numPavimentos <= 14 ? 1.75 : 2.5;
    const percursoMetros = (numPavimentos - 1) * 3.1;
    const tempoViagemRedondoSegundos = Math.round(
      (2 * percursoMetros) / velocidadeElevador + 15 * (numPavimentos / 3) + 20,
    );
    const viagensEm5Min = Math.floor(300 / (tempoViagemRedondoSegundos || 1));
    const capacidadeTransportada5Min = viagensEm5Min * (8 * numElevadores);
    const intervaloEsperaSegundos = Math.round(tempoViagemRedondoSegundos / numElevadores);
    const atendeNorma = capacidadeTransportada5Min >= hc5Exigido;

    return {
      populacaoTotal,
      hc5Exigido,
      velocidadeElevador,
      percursoMetros,
      tempoViagemRedondoSegundos,
      viagensEm5Min,
      capacidadeTransportada5Min,
      intervaloEsperaSegundos,
      atendeNorma,
    };
  }, [areas, tipologia, numPavimentos, numElevadores]);

  return (
    <div
      style={{
        maxWidth: "1400px",
        margin: "0 auto",
        padding: "20px 16px 60px 16px",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "#0f172a",
      }}
    >
      <BarraNavegacaoRapidaModulos360 tituloModulo="Engenharia de Edifícios Verticais, Torres & NBR 12721" />

      {/* Header Executivo da Construtora */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "24px 28px",
          marginBottom: "24px",
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.25)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "18px",
          border: "1px solid rgba(224, 83, 26, 0.3)",
        }}
      >
        <div style={{ maxWidth: "780px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
            <span
              style={{
                background: "#E0531A",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Engenharia Civil de Alto Porte · Mato Grosso
            </span>
            <span style={{ color: "#94a3b8", fontSize: "12px" }}>ABNT NBR 12721 · CUB-MT · NBR 6118 · NBR 15575</span>
          </div>
          <h1 style={{ margin: "0 0 6px 0", fontSize: "26px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Gestão & Orçamentação de Edifícios Verticais (Prédios)
          </h1>
          <p style={{ margin: 0, fontSize: "14px", color: "#cbd5e1", lineHeight: 1.5 }}>
            Suíte de engenharia predial para cálculo paramétrico de torres, ciclo de concretagem de lajes (Linha de
            Balanço), dimensionamento de tráfego de elevadores, prumadas técnicas e matriz de custos ABNT NBR 12721.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "#ffffff",
              color: "#0f172a",
              border: "none",
              padding: "10px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Printer size={15} /> Imprimir Estudo Predial
          </button>
          <Link
            to="/plataforma/construtora/cadastro-materiais"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "#E0531A",
              color: "#ffffff",
              textDecoration: "none",
              padding: "10px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            <Layers size={15} /> Catálogo de Materiais (7.675 Itens)
          </Link>
        </div>
      </div>

      {/* Navegação entre Abas */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("orcamento")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "orcamento" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "orcamento" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Calculator size={16} /> 1. Orçamentador Paramétrico de Torres (NBR 12721)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("linha-balanco")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "linha-balanco" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "linha-balanco" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Building2 size={16} /> 2. Ciclo de Concretagem & Linha de Balanço Vertical
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("trafego-prumadas")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "trafego-prumadas" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "trafego-prumadas" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Gauge size={16} /> 3. Tráfego de Elevadores & Prumadas Técnicas
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("bim-torre")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "bim-torre" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "bim-torre" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Eye size={16} /> 4. Raio-X BIM 4D & Lajes por Pavimento
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("geotecnia-fundacoes")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "geotecnia-fundacoes" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "geotecnia-fundacoes" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <ShieldCheck size={16} /> 5. Geotecnia, Fundações & SPT (NBR 6122)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("cotacoes-fornecedores")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "cotacoes-fornecedores" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "cotacoes-fornecedores" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Truck size={16} /> 6. Cotações Multi-Fornecedores MT
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("dossie")}
          style={{
            padding: "12px 20px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "dossie" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "dossie" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <ClipboardList size={16} /> 7. Dossiê Executivo da Torre para Bancos / CEF
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("copiloto-ia")}
          style={{
            padding: "12px 20px",
            background: abaAtiva === "copiloto-ia" ? "rgba(224, 83, 26, 0.1)" : "none",
            border: "none",
            borderBottom: abaAtiva === "copiloto-ia" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "copiloto-ia" ? "#E0531A" : "#64748b",
            fontSize: "14px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Brain size={16} color="#E0531A" /> 8. Copiloto IA & 27 UFs CUB Brasil
        </button>
      </div>

      {/* ABA 1: ORÇAMENTADOR PARAMÉTRICO DE TORRES */}
      {abaAtiva === "orcamento" && (
        <div>
          {/* Seletor de Tipologia Predial */}
          <div style={{ marginBottom: "20px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Selecione o Projeto-Padrão Predial (ABNT NBR 12721):
            </span>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "12px",
                marginTop: "8px",
              }}
            >
              {TIPOLOGIAS_PREDIAIS.map((t) => {
                const ativo = t.id === tipologiaId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => mudarTipologia(t.id)}
                    style={{
                      background: ativo ? "#fff7ed" : "#ffffff",
                      border: ativo ? "2px solid #E0531A" : "1px solid #cbd5e1",
                      borderRadius: "10px",
                      padding: "14px",
                      textAlign: "left",
                      cursor: "pointer",
                      boxShadow: ativo ? "0 4px 12px rgba(224, 83, 26, 0.15)" : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span
                        style={{
                          background: ativo ? "#E0531A" : "#f1f5f9",
                          color: ativo ? "#ffffff" : "#475569",
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: "4px",
                        }}
                      >
                        {t.codigo}
                      </span>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#059669" }}>
                        CUB {reais(t.cubBaseM2 * 100)}/m²
                      </span>
                    </div>
                    <h3 style={{ margin: "8px 0 4px 0", fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                      {t.nome}
                    </h3>
                    <p style={{ margin: 0, fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>{t.descricao}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Painel de Parâmetros e Resultados */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "24px", alignItems: "flex-start" }}>
            {/* Coluna 1: Sliders e Parâmetros */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h2 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                Parâmetros Construtivos da Torre
              </h2>

              {/* Número de Pavimentos */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>Pavimentos Totais (Acima do Solo):</span>
                  <span style={{ color: "#E0531A", fontWeight: 800 }}>{numPavimentos} pavimentos</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={28}
                  value={numPavimentos}
                  onChange={(e) => setNumPavimentos(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#E0531A", marginTop: "6px" }}
                />
              </div>

              {/* Número de Subsolos */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>Subsolos de Garagem / Estacionamento:</span>
                  <span style={{ color: "#0284c7", fontWeight: 800 }}>{numSubsolos} subsolos</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={numSubsolos}
                  onChange={(e) => setNumSubsolos(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0284c7", marginTop: "6px" }}
                />
              </div>

              {/* Área do Pavimento */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>Área por Pavimento (Laje Tipo):</span>
                  <span style={{ color: "#0f172a", fontWeight: 800 }}>{areaPavimento} m²</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={1200}
                  step={20}
                  value={areaPavimento}
                  onChange={(e) => setAreaPavimento(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#E0531A", marginTop: "6px" }}
                />
              </div>

              {/* Unidades por Andar */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>Unidades por Andar Tipo:</span>
                  <span style={{ color: "#0f172a", fontWeight: 800 }}>{unidadesPorAndar} apartamentos / salas</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={unidadesPorAndar}
                  onChange={(e) => setUnidadesPorAndar(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#E0531A", marginTop: "6px" }}
                />
              </div>

              {/* Elevadores */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>Elevadores (Passageiros / Emergência):</span>
                  <span style={{ color: "#E0531A", fontWeight: 800 }}>{numElevadores} elevadores</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={numElevadores}
                  onChange={(e) => setNumElevadores(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#E0531A", marginTop: "6px" }}
                />
              </div>

              {/* Padrão de Acabamento */}
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                  Padrão de Acabamento NBR 12721:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
                  {(["normal", "alto", "luxo"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPadraoAcabamento(p)}
                      style={{
                        padding: "8px 4px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        border: padraoAcabamento === p ? "2px solid #E0531A" : "1px solid #cbd5e1",
                        background: padraoAcabamento === p ? "#fff7ed" : "#f8fafc",
                        color: padraoAcabamento === p ? "#E0531A" : "#475569",
                        cursor: "pointer",
                        textTransform: "capitalize",
                      }}
                    >
                      {p === "alto" ? "Alto Padrão" : p === "luxo" ? "Luxo Prime" : "Normal"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opcionais Técnicos da Torre */}
              <h3 style={{ margin: "16px 0 10px 0", fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                Subsistemas Tecnológicos da Torre:
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirPeleVidro}
                    onChange={(e) => setIncluirPeleVidro(e.target.checked)}
                  />
                  <span>Fachada Pele de Vidro (Structural Glazing)</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirProtensao}
                    onChange={(e) => setIncluirProtensao(e.target.checked)}
                  />
                  <span>Lajes Lisas Protendidas (Vãos Livres sem Vigas)</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirSubestacao}
                    onChange={(e) => setIncluirSubestacao(e.target.checked)}
                  />
                  <span>Subestação Abrigada com Trafo a Seco 500kVA</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirGerador}
                    onChange={(e) => setIncluirGerador(e.target.checked)}
                  />
                  <span>Grupo Gerador Silenciado com QTA Automático</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input type="checkbox" checked={incluirVrf} onChange={(e) => setIncluirVrf(e.target.checked)} />
                  <span>Climatização Central VRF / VRV com Inverter</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirLazerRooftop}
                    onChange={(e) => setIncluirLazerRooftop(e.target.checked)}
                  />
                  <span>Área de Lazer Completa em Rooftop c/ Piscina</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={incluirAutomacaoPredial}
                    onChange={(e) => setIncluirAutomacaoPredial(e.target.checked)}
                  />
                  <span>Automação Predial, CFTV 4K e Acesso Facial</span>
                </label>
              </div>
            </div>

            {/* Coluna 2: Resultados, KPIs e Breakdown */}
            <div>
              {/* Cards de Métricas Principais */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <div
                  style={{
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#E0531A", textTransform: "uppercase" }}>
                    Custo Total da Obra
                  </span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#9a3412", marginTop: "4px" }}>
                    {reais(custos.custoTotalObra * 100)}
                  </div>
                  <small style={{ color: "#7c2d12", fontSize: "12px" }}>
                    {reais(custos.custoM2Construido * 100)} / m² construído
                  </small>
                </div>

                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#059669", textTransform: "uppercase" }}>
                    VGV Projetado da Torre
                  </span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#065f46", marginTop: "4px" }}>
                    {reais(custos.vgvProjetado * 100)}
                  </div>
                  <small style={{ color: "#047857", fontSize: "12px" }}>
                    Margem bruta de {reais(custos.margemBrutaEstimada * 100)}
                  </small>
                </div>

                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563eb", textTransform: "uppercase" }}>
                    Área Total & Unidades
                  </span>
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#1e40af", marginTop: "4px" }}>
                    {areas.areaConstruidaTotal.toLocaleString("pt-BR")} m²
                  </div>
                  <small style={{ color: "#1e3a8a", fontSize: "12px" }}>
                    {areas.totalUnidades} unidades · {areas.totalPavimentos} pavimentos totais
                  </small>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #cbd5e1",
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
                    Concreto & Aço Estrutural
                  </span>
                  <div style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                    {Math.round(areas.volumeConcretoM3)} m³ · {Math.round(areas.pesoAcoTon)} ton
                  </div>
                  <small style={{ color: "#64748b", fontSize: "12px" }}>
                    Taxa média: {tipologia.taxaAcoKgM3} kg de aço/m³
                  </small>
                </div>
              </div>

              {/* Tabela de Composição por Subsistema */}
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  overflow: "hidden",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div
                  style={{
                    padding: "14px 18px",
                    background: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <strong style={{ fontSize: "14px", color: "#0f172a" }}>
                    Planilha de Custos por Subsistema da Construção Vertical (NBR 12721)
                  </strong>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Preços de referência SEFAZ-MT e SINAPI</span>
                </div>

                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "10px 16px" }}>Subsistema Construtivo</th>
                      <th style={{ padding: "10px 16px" }}>Participação (%)</th>
                      <th style={{ padding: "10px 16px" }}>Custo Total (R$)</th>
                      <th style={{ padding: "10px 16px" }}>Custo / m² Const.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { nome: "1. Fundações Profundas & Contenções", valor: custos.fundacoes },
                      { nome: "2. Estrutura de Concreto Armado / Protendido", valor: custos.estrutura },
                      { nome: "3. Vedações, Divisórias Drywall & Shafts", valor: custos.vedacoesDrywall },
                      { nome: "4. Fachadas, Pele de Vidro & Envelopamento", valor: custos.fachada },
                      { nome: "5. Instalações Hidrossanitárias & Barrilete", valor: custos.hidrossanitarias },
                      { nome: "6. Elétrica, Subestação a Seco & Gerador", valor: custos.eletricaSubestacao },
                      { nome: "7. Combate a Incêndio (SPCIP CBMMT)", valor: custos.incendioSpcip },
                      { nome: "8. Climatização Central VRF & Exaustão", valor: custos.climatizacao },
                      { nome: "9. Transporte Vertical (Elevadores Gearless)", valor: custos.transporteVertical },
                      { nome: "10. Automação Predial, CFTV 4K & Portaria", valor: custos.automacaoSeguranca },
                      { nome: "11. Acabamentos Nobres, Lazer & Rooftop", valor: custos.acabamentosLazer },
                      { nome: "12. Canteiro, Gestão & Administração Local", valor: custos.administracaoObra },
                    ].map((item, idx) => {
                      const perc = (item.valor / custos.custoTotalObra) * 100;
                      const porM2 = item.valor / areas.areaConstruidaTotal;
                      return (
                        <tr
                          key={item.nome}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            background: idx % 2 === 0 ? "#ffffff" : "#fcfcfd",
                          }}
                        >
                          <td style={{ padding: "10px 16px", fontWeight: 600 }}>{item.nome}</td>
                          <td style={{ padding: "10px 16px", color: "#64748b" }}>{perc.toFixed(1)}%</td>
                          <td style={{ padding: "10px 16px", fontWeight: 700, color: "#0f172a" }}>
                            {reais(item.valor * 100)}
                          </td>
                          <td style={{ padding: "10px 16px", color: "#475569" }}>{reais(porM2 * 100)}/m²</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: "#f8fafc", fontWeight: 800, borderTop: "2px solid #cbd5e1" }}>
                      <td style={{ padding: "12px 16px" }}>TOTAL GERAL DA CONSTRUÇÃO VERTICAL</td>
                      <td style={{ padding: "12px 16px" }}>100.0%</td>
                      <td style={{ padding: "12px 16px", color: "#E0531A", fontSize: "15px" }}>
                        {reais(custos.custoTotalObra * 100)}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#E0531A" }}>
                        {reais(custos.custoM2Construido * 100)}/m²
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: LINHA DE BALANÇO & CICLO DE LAJES */}
      {abaAtiva === "linha-balanco" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px" }}>
          <div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "20px",
                marginBottom: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h2 style={{ margin: "0 0 10px 0", fontSize: "16px", fontWeight: 800 }}>
                Planejamento de Ritmo & Linha de Balanço Vertical
              </h2>
              <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
                Metodologia Lean Construction para execução industrializada de pavimentos. Cada laje segue um ciclo
                padronizado de <strong>{diasPorLaje} dias úteis</strong>, garantindo ritmo contínuo para equipes de
                armação, formas, instalações embutidas, concretagem e protensão.
              </p>

              <div style={{ display: "flex", gap: "16px", marginBottom: "16px", flexWrap: "wrap" }}>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Ciclo por Laje:</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#E0531A" }}>{diasPorLaje} dias úteis</div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Total de Lajes:</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                    {linhaBalanco.totalLajes} lajes
                  </div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Prazo Total de Estrutura:</span>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb" }}>
                    {linhaBalanco.mesesEstimados} meses ({linhaBalanco.diasUteisTotais} dias úteis)
                  </div>
                </div>
              </div>

              {/* Tabela de Pavimentos e Lajes */}
              <div style={{ maxHeight: "480px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
                  <thead style={{ position: "sticky", top: 0, background: "#f1f5f9" }}>
                    <tr style={{ textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "8px 12px" }}>Nível</th>
                      <th style={{ padding: "8px 12px" }}>Pavimento</th>
                      <th style={{ padding: "8px 12px" }}>Resistência</th>
                      <th style={{ padding: "8px 12px" }}>Volume Concreto</th>
                      <th style={{ padding: "8px 12px" }}>Status Operacional</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linhaBalanco.lajes.map((laje) => (
                      <tr key={laje.nivel} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px 12px", fontFamily: "monospace", fontWeight: 700 }}>
                          {laje.nivel >= 0 ? `+${laje.nivel}` : laje.nivel}
                        </td>
                        <td style={{ padding: "8px 12px", fontWeight: 600 }}>{laje.rotulo}</td>
                        <td style={{ padding: "8px 12px", color: "#64748b" }}>fck {laje.fck} MPa</td>
                        <td style={{ padding: "8px 12px" }}>{laje.volume} m³</td>
                        <td style={{ padding: "8px 12px" }}>
                          {laje.status === "concluido" && (
                            <span
                              style={{
                                color: "#166534",
                                background: "#dcfce7",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontSize: "11px",
                                fontWeight: 700,
                              }}
                            >
                              ✓ Concretado
                            </span>
                          )}
                          {laje.status === "em_execucao" && (
                            <span
                              style={{
                                color: "#b45309",
                                background: "#fef3c7",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontSize: "11px",
                                fontWeight: 700,
                              }}
                            >
                              ● Em Armação / Fôrma
                            </span>
                          )}
                          {laje.status === "programado" && (
                            <span
                              style={{
                                color: "#475569",
                                background: "#f1f5f9",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontSize: "11px",
                              }}
                            >
                              Programado
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Gráfico Esquemático do Edifício em Corte */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <h2 style={{ margin: "0 0 12px 0", fontSize: "16px", fontWeight: 800 }}>
              Representação Visual da Torre em Corte (Elevação)
            </h2>
            <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: "#64748b" }}>
              Acompanhamento vertical de avanço físico de lajes e fachada da torre:
            </p>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "3px",
                background: "#0f172a",
                padding: "16px",
                borderRadius: "10px",
                maxHeight: "560px",
                overflowY: "auto",
              }}
            >
              {[...linhaBalanco.lajes].reverse().map((laje) => {
                const corBarra =
                  laje.status === "concluido" ? "#22c55e" : laje.status === "em_execucao" ? "#eab308" : "#334155";
                return (
                  <div
                    key={laje.nivel}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      background: "rgba(255,255,255,0.05)",
                      padding: "6px 12px",
                      borderRadius: "4px",
                      borderLeft: `4px solid ${corBarra}`,
                    }}
                  >
                    <span style={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "11px", width: "32px" }}>
                      {laje.nivel >= 0 ? `+${laje.nivel}` : laje.nivel}
                    </span>
                    <span style={{ color: "#f8fafc", fontSize: "12px", fontWeight: 600, flex: 1 }}>{laje.rotulo}</span>
                    <span style={{ color: corBarra, fontSize: "11px", fontWeight: 700 }}>
                      {laje.status === "concluido" ? "100%" : laje.status === "em_execucao" ? "45%" : "0%"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: TRÁFEGO DE ELEVADORES & PRUMADAS TÉCNICAS */}
      {abaAtiva === "trafego-prumadas" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {/* Cálculo de Tráfego de Elevadores */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 800 }}>
                Dimensionamento de Tráfego de Elevadores (NBR 5665 / NBR 16858)
              </h2>
              <span
                style={{
                  background: trafegoElevadores.atendeNorma ? "#dcfce7" : "#fee2e2",
                  color: trafegoElevadores.atendeNorma ? "#166534" : "#991b1b",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                {trafegoElevadores.atendeNorma ? "✓ Atende Norma NBR" : "⚠ Subdimensionado"}
              </span>
            </div>

            <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
              Cálculo de capacidade de escoamento no horário de pico matutino para o edifício de {numPavimentos}{" "}
              andares.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b" }}>População Total Estimada:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                  {trafegoElevadores.populacaoTotal} pessoas
                </div>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Capacidade Exigida em 5 Min:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#E0531A" }}>
                  {trafegoElevadores.hc5Exigido} pessoas (10%)
                </div>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Velocidade Nominal dos Elevadores:</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb" }}>
                  {trafegoElevadores.velocidadeElevador} m/s
                </div>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b" }}>Tempo Médio de Espera (Hall):</span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#059669" }}>
                  {trafegoElevadores.intervaloEsperaSegundos} s
                </div>
              </div>
            </div>

            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "14px", borderRadius: "8px" }}>
              <strong style={{ fontSize: "13px", color: "#1e40af", display: "block", marginBottom: "4px" }}>
                Recomendação Técnica de Engenharia Guimarães:
              </strong>
              <p style={{ margin: 0, fontSize: "12px", color: "#1e3a8a", lineHeight: 1.4 }}>
                Instalação de <strong>{numElevadores} elevadores gearless</strong> sem casa de máquinas (MRL), sendo 1
                de passageiros com acabamento em aço inox escovado e espelho, e 1 de serviço/emergência com cabine
                estendida para macas e chave dos bombeiros conforme NBR NM 207.
              </p>
            </div>
          </div>

          {/* Mapa Esquemático de Prumadas Prediais */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <h2 style={{ margin: "0 0 12px 0", fontSize: "16px", fontWeight: 800 }}>
              Matriz de Prumadas Verticais de Engenharia
            </h2>
            <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
              Especificação de diâmetros, materiais e pressões de serviço para os shafts prediais:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                {
                  nome: "Prumada Elétrica Busway 800A",
                  desc: "Barramento blindado compacto em alumínio estanhado para alimentação vertical dos centros de medição por andar.",
                  cor: "#eab308",
                },
                {
                  nome: "Prumada de Água Fria & Quente (PPR DN 110mm)",
                  desc: "Tubulação termofundida PN 20 ligada ao barrilete superior com válvulas redutoras de pressão a cada 4 pavimentos.",
                  cor: "#0284c7",
                },
                {
                  nome: "Prumada de Esgoto com Atenuação Acústica (DN 100/150mm)",
                  desc: "Tubulação mineralizada de parede espessa (linha Silentium/Redux) para atenuação de ruído de descarga entre andares.",
                  cor: "#16a34a",
                },
                {
                  nome: "Rede de Hidrantes e Sprinklers (Aço Grooved 3 pol e 4 pol)",
                  desc: "Tubulação de aço carbono schedule 40 com junta ranhurada para combate a incêndio sob pressão do CBMMT.",
                  cor: "#dc2626",
                },
                {
                  nome: "Prumada de Gás GLP Canalizado (PEX DN 25mm)",
                  desc: "Tubo multicamadas PEX/AL/PEX com medição individualizada por andar e válvulas de bloqueio com corte rápido.",
                  cor: "#f97316",
                },
                {
                  nome: "Backbone Óptico de Telecomunicações (24 Fibras FTTH)",
                  desc: "Cabo de fibra óptica monomodo com caixas de distribuição CDOI por andar para internet gigabit dos moradores.",
                  cor: "#8b5cf6",
                },
              ].map((pru) => (
                <div
                  key={pru.nome}
                  style={{
                    background: "#f8fafc",
                    borderLeft: `4px solid ${pru.cor}`,
                    padding: "10px 14px",
                    borderRadius: "6px",
                  }}
                >
                  <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>{pru.nome}</strong>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>{pru.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: RAIO-X BIM 4D DA TORRE & LAJES POR PAVIMENTO */}
      {abaAtiva === "bim-torre" && (
        <div>
          {/* Header do BIM */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              marginBottom: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <span
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  BIM 4D & CONTROLE DE EXECUÇÃO
                </span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Avanço Físico-Financeiro por Pavimento · Torre {tipologia.codigo}
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                Fatiamento Vertical & Diagnóstico de Lajes
              </h2>
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <div style={{ textAlign: "right", fontSize: "12px" }}>
                <span style={{ color: "#64748b" }}>Avanço Global da Torre:</span>
                <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669" }}>64,8% Concluído</div>
              </div>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  background: "conic-gradient(#059669 0% 64.8%, #e2e8f0 64.8% 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    width: "46px",
                    height: "46px",
                    borderRadius: "50%",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#0f172a",
                  }}
                >
                  65%
                </div>
              </div>
            </div>
          </div>

          {/* Grid de 2 colunas: Torre Esquemática + Ficha Técnica do Andar */}
          <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: "24px", alignItems: "flex-start" }}>
            {/* Coluna 1: Desenho Esquemático Vertical da Torre */}
            <div
              style={{
                background: "#0b192c",
                borderRadius: "14px",
                padding: "20px",
                color: "#ffffff",
                boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
              >
                <TorreCanvasIsometria
                  numPavimentos={numPavimentos}
                  numSubsolos={numSubsolos}
                  pavimentoSelecionado={pavimentoSelecionado}
                />
                <span style={{ fontSize: "13px", fontWeight: 800, color: "#cbd5e1" }}>SELECIONE O PAVIMENTO:</span>
                <span style={{ fontSize: "11px", color: "#E0531A", fontWeight: 700 }}>
                  {numPavimentos + numSubsolos + 1} Níveis
                </span>
              </div>

              {/* Lista dos Pavimentos Empilhados (Ático até Subsolo) */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  maxHeight: "650px",
                  overflowY: "auto",
                  paddingRight: "4px",
                }}
              >
                {/* Ático / Barrilete */}
                <button
                  type="button"
                  onClick={() => setPavimentoSelecionado(numPavimentos + 1)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border:
                      pavimentoSelecionado === numPavimentos + 1
                        ? "2px solid #E0531A"
                        : "1px solid rgba(255,255,255,0.1)",
                    background:
                      pavimentoSelecionado === numPavimentos + 1 ? "rgba(224, 83, 26, 0.25)" : "rgba(255,255,255,0.05)",
                    color: "#ffffff",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: "12px", fontWeight: 700 }}>Ático · Barrilete & Reservatório</span>
                  <span style={{ fontSize: "10px", background: "#475569", padding: "2px 6px", borderRadius: "4px" }}>
                    Cota +{((numPavimentos + 1) * 3.1).toFixed(1)}m
                  </span>
                </button>

                {/* Cobertura */}
                <button
                  type="button"
                  onClick={() => setPavimentoSelecionado(numPavimentos)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border:
                      pavimentoSelecionado === numPavimentos ? "2px solid #E0531A" : "1px solid rgba(255,255,255,0.1)",
                    background:
                      pavimentoSelecionado === numPavimentos ? "rgba(224, 83, 26, 0.25)" : "rgba(255,255,255,0.05)",
                    color: "#ffffff",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: "12px", fontWeight: 700 }}>{numPavimentos}º Pav. · Cobertura & Rooftop</span>
                  <span
                    style={{
                      fontSize: "10px",
                      background: "#f59e0b",
                      color: "#000",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    Alvenaria
                  </span>
                </button>

                {/* Pavimentos Tipo (Decrescente) */}
                {Array.from({ length: Math.max(1, numPavimentos - 2) }, (_, i) => {
                  const andar = numPavimentos - 1 - i;
                  const cotaZ = (andar * 3.1).toFixed(1);
                  const isConcluido = andar <= 6;
                  const isEmCura = andar === 7 || andar === 8;
                  const isAlvenaria = andar >= 9 && andar <= 12;
                  const _isEstrutura = andar > 12;

                  return (
                    <button
                      key={andar}
                      type="button"
                      onClick={() => setPavimentoSelecionado(andar)}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "7px 10px",
                        borderRadius: "6px",
                        border:
                          pavimentoSelecionado === andar ? "2px solid #E0531A" : "1px solid rgba(255,255,255,0.08)",
                        background:
                          pavimentoSelecionado === andar
                            ? "rgba(224, 83, 26, 0.3)"
                            : isConcluido
                              ? "rgba(16, 185, 129, 0.15)"
                              : isEmCura
                                ? "rgba(245, 158, 11, 0.15)"
                                : isAlvenaria
                                  ? "rgba(2, 132, 199, 0.15)"
                                  : "rgba(255,255,255,0.04)",
                        color: "#ffffff",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: isConcluido
                              ? "#10b981"
                              : isEmCura
                                ? "#f59e0b"
                                : isAlvenaria
                                  ? "#0284c7"
                                  : "#cbd5e1",
                          }}
                        />
                        <span style={{ fontSize: "12px", fontWeight: 600 }}>{andar}º Pavimento Tipo</span>
                      </div>
                      <span style={{ fontSize: "10px", color: "#94a3b8" }}>+{cotaZ}m</span>
                    </button>
                  );
                })}

                {/* Térreo / Acesso */}
                <button
                  type="button"
                  onClick={() => setPavimentoSelecionado(0)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: pavimentoSelecionado === 0 ? "2px solid #E0531A" : "1px solid rgba(255,255,255,0.1)",
                    background: pavimentoSelecionado === 0 ? "rgba(224, 83, 26, 0.25)" : "rgba(16, 185, 129, 0.2)",
                    color: "#ffffff",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: "12px", fontWeight: 700 }}>Térreo · Hall Nobre & Portaria</span>
                  <span
                    style={{
                      fontSize: "10px",
                      background: "#10b981",
                      color: "#fff",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    Concluído
                  </span>
                </button>

                {/* Subsolos de Garagem */}
                {Array.from({ length: numSubsolos }, (_, idx) => {
                  const s = -(idx + 1);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPavimentoSelecionado(s)}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: pavimentoSelecionado === s ? "2px solid #0284c7" : "1px solid rgba(255,255,255,0.1)",
                        background: pavimentoSelecionado === s ? "rgba(2, 132, 199, 0.25)" : "rgba(16, 185, 129, 0.15)",
                        color: "#ffffff",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span style={{ fontSize: "12px", fontWeight: 700 }}>Subsolo {Math.abs(s)} · Estacionamento</span>
                      <span style={{ fontSize: "10px", color: "#94a3b8" }}>-{(Math.abs(s) * 2.8).toFixed(1)}m</span>
                    </button>
                  );
                })}
              </div>

              {/* Legenda de Cores */}
              <div
                style={{
                  marginTop: "16px",
                  paddingTop: "12px",
                  borderTop: "1px solid rgba(255,255,255,0.15)",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                  fontSize: "11px",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10b981" }} />{" "}
                  Acabamentos
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#0284c7" }} /> Alvenaria
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f59e0b" }} /> Cura
                  Térmica
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#cbd5e1" }} /> Armação /
                  Fôrma
                </span>
              </div>
            </div>

            {/* Coluna 2: Ficha Técnica do Andar Selecionado */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "24px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "18px",
                }}
              >
                <div>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#E0531A", textTransform: "uppercase" }}>
                    Inspeção do Nível
                  </span>
                  <h3 style={{ margin: "2px 0 0 0", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
                    {pavimentoSelecionado > numPavimentos
                      ? "Ático & Barrilete Técnico"
                      : pavimentoSelecionado === numPavimentos
                        ? `${numPavimentos}º Pavimento · Cobertura Rooftop`
                        : pavimentoSelecionado === 0
                          ? "Térreo Nobre"
                          : pavimentoSelecionado < 0
                            ? `Subsolo ${Math.abs(pavimentoSelecionado)} de Garagens`
                            : `${pavimentoSelecionado}º Pavimento Tipo`}
                  </h3>
                </div>

                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    border: "1px solid #a7f3d0",
                    padding: "4px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: 800,
                  }}
                >
                  Cota Z:{" "}
                  {pavimentoSelecionado >= 0
                    ? `+${(pavimentoSelecionado * 3.1).toFixed(2)}m`
                    : `-${(Math.abs(pavimentoSelecionado) * 2.8).toFixed(2)}m`}
                </span>
              </div>

              {/* Indicadores do Andar */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Área Construída:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>{areaPavimento} m²</div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Concreto da Laje:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#0284c7" }}>
                    {(areaPavimento * tipologia.taxaConcretoM3M2).toFixed(1)} m³ (C-35)
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Aço Estrutural:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#E0531A" }}>
                    {Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * tipologia.taxaAcoKgM3).toLocaleString(
                      "pt-BR",
                    )}{" "}
                    kg
                  </div>
                </div>
                <div
                  style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                >
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Pé-Direito Livre:</span>
                  <div style={{ fontSize: "16px", fontWeight: 800, color: "#059669" }}>2,85 metros</div>
                </div>
              </div>

              {/* Curva de Cura do Concreto e Resistência NBR 6118 / NBR 14931 */}
              <div
                style={{
                  background: "#fff7ed",
                  border: "1px solid #fed7aa",
                  borderRadius: "10px",
                  padding: "16px",
                  marginBottom: "20px",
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
                  <span style={{ fontSize: "13px", fontWeight: 800, color: "#9a3412" }}>
                    Controle Tecnológico de Cura Térmica (NBR 6118 / NBR 14931)
                  </span>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#ea580c" }}>fck Projeto = 35,0 MPa</span>
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "8px", textAlign: "center" }}
                >
                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "6px", border: "1px solid #fed7aa" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b" }}>3 DIAS (53%)</span>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>18,6 MPa</div>
                    <span style={{ fontSize: "10px", color: "#059669", fontWeight: 700 }}>Desforma Lateral OK</span>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "6px", border: "1px solid #fed7aa" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b" }}>7 DIAS (75%)</span>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>26,3 MPa</div>
                    <span style={{ fontSize: "10px", color: "#059669", fontWeight: 700 }}>Pontaletes 50%</span>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "6px", border: "1px solid #fed7aa" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b" }}>14 DIAS (91%)</span>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>31,9 MPa</div>
                    <span style={{ fontSize: "10px", color: "#0284c7", fontWeight: 700 }}>Desforma Laje</span>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "6px", border: "1px solid #fed7aa" }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b" }}>28 DIAS (100%)</span>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#059669" }}>36,4 MPa</div>
                    <span style={{ fontSize: "10px", color: "#059669", fontWeight: 800 }}>Carga Plena</span>
                  </div>
                </div>
              </div>

              {/* Status de Avanço dos Subsistemas do Andar */}
              <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                Progresso Executivo do Pavimento Selecionado:
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    <span>Estrutura de Concreto Armado (Fôrma, Armação & Laje):</span>
                    <span style={{ color: "#059669" }}>100% Concluído</span>
                  </div>
                  <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "100%", background: "#059669" }} />
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    <span>Alvenaria de Vedação & Vergas/Contravergas:</span>
                    <span style={{ color: "#0284c7" }}>85% Executado</span>
                  </div>
                  <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "85%", background: "#0284c7" }} />
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    <span>Instalações Elétricas, Cabeamento & Prumadas PPR:</span>
                    <span style={{ color: "#f59e0b" }}>60% Em Andamento</span>
                  </div>
                  <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "60%", background: "#f59e0b" }} />
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    <span>Revestimentos Cerâmicos & Porcelanatos:</span>
                    <span style={{ color: "#64748b" }}>25% Inicial</span>
                  </div>
                  <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "25%", background: "#64748b" }} />
                  </div>
                </div>
              </div>

              {/* Unidades Autônomas do Andar Tipo */}
              {pavimentoSelecionado > 0 && pavimentoSelecionado <= numPavimentos && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                      Unidades Autônomas do Andar ({unidadesPorAndar} Apartamentos):
                    </h4>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>Plantas Modulares Guimarães</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    {Array.from({ length: unidadesPorAndar }, (_, uIdx) => {
                      const numUnidade = `${pavimentoSelecionado}0${uIdx + 1}`;
                      const kits = [
                        "Kit Diamante (Porcelanato 120x120)",
                        "Kit Ouro (Porcelanato 90x90)",
                        "Kit Platina (Automação Completa)",
                        "Padrão Construtora",
                      ];
                      const statusComercial =
                        uIdx === 0
                          ? "Vendido · Contrato CEF"
                          : uIdx === 1
                            ? "Vendido · Financiamento Próprio"
                            : uIdx === 2
                              ? "Reservado"
                              : "Disponível para Venda";

                      return (
                        <div
                          key={numUnidade}
                          style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            padding: "10px",
                            background: uIdx < 2 ? "#f8fafc" : "#ffffff",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <strong style={{ fontSize: "13px", color: "#0f172a" }}>Apto {numUnidade}</strong>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                color: uIdx < 2 ? "#059669" : uIdx === 2 ? "#d97706" : "#2563eb",
                              }}
                            >
                              {statusComercial}
                            </span>
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                            Área: {Math.round((areaPavimento * 0.82) / unidadesPorAndar)} m² privativos
                          </div>
                          <div style={{ fontSize: "10px", color: "#E0531A", fontWeight: 600, marginTop: "2px" }}>
                            {kits[uIdx % kits.length]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 5: GEOTECNIA, FUNDAÇÕES PROFUNDAS & SPT NBR 6122 */}
      {abaAtiva === "geotecnia-fundacoes" && (
        <div>
          {/* Header da Geotecnia */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              marginBottom: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <span
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  ABNT NBR 6122:2019
                </span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Projeto e Execução de Fundações Profundas · Ensaio SPT e Prova de Carga
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                Dimensionamento Geotécnico da Torre
              </h2>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <select
                value={tipoSoloSpt}
                onChange={(e) => setTipoSoloSpt(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                <option value="argila-arenosa-mt">Solo Tangará da Serra (Latossolo Vermelho / Argila Siltosa)</option>
                <option value="baixada-cuiabana">Solo Cuiabá / Várzea Grande (Aluvião & Silte Argiloso)</option>
                <option value="arenito-rondonopolis">Solo Rondonópolis (Arenito & Areia Fina Compacta)</option>
              </select>
            </div>
          </div>

          {/* Grid de 3 colunas para Geotecnia */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px" }}>
            {/* Coluna 1: Perfil Estratigráfico do Solo e Sondagem SPT */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "24px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h3 style={{ margin: "0 0 12px 0", fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                Perfil Estratigráfico de Sondagem à Percussão (SPT - 24 Metros)
              </h3>
              <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: "#64748b", lineHeight: 1.5 }}>
                Ensaio SPT conforme NBR 6484 realizado na área de projeção da torre. As cotas de apoio das estacas são
                determinadas pelo índice N-SPT e pela resistência de ponta e atrito lateral.
              </p>

              {/* Tabela / Diagrama Estratigráfico */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {[
                  {
                    prof: "0,0 a 2,5m",
                    solo: "Argila siltosa avermelhada plástica mole",
                    nspt: 4,
                    cor: "#fca5a5",
                    adm: "0,8 kgf/cm²",
                  },
                  {
                    prof: "2,5 a 6,0m",
                    solo: "Silte argiloso amarelo de média consistência",
                    nspt: 9,
                    cor: "#fde047",
                    adm: "1,5 kgf/cm²",
                  },
                  {
                    prof: "6,0 a 11,5m",
                    solo: "Areia fina a média siltosa medianamente compacta",
                    nspt: 18,
                    cor: "#93c5fd",
                    adm: "2,8 kgf/cm²",
                  },
                  {
                    prof: "11,5 a 17,0m",
                    solo: "Silte arenoso compacto (Cota de Assentamento das Estacas)",
                    nspt: 32,
                    cor: "#86efac",
                    adm: "4,6 kgf/cm²",
                  },
                  {
                    prof: "17,0 a 24,0m",
                    solo: "Camada de rocha alterada / impenetrável ao SPT",
                    nspt: 50,
                    cor: "#cbd5e1",
                    adm: "> 8,0 kgf/cm²",
                  },
                ].map((camada, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "10px 14px",
                      background: "#f8fafc",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          background: camada.cor,
                          display: "inline-block",
                        }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>{camada.prof}</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{camada.solo}</div>
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          background: camada.nspt >= 30 ? "#dcfce7" : camada.nspt >= 15 ? "#dbeafe" : "#fee2e2",
                          color: camada.nspt >= 30 ? "#166534" : camada.nspt >= 15 ? "#1e40af" : "#991b1b",
                          fontWeight: 800,
                          fontSize: "12px",
                          padding: "2px 8px",
                          borderRadius: "4px",
                        }}
                      >
                        N-SPT = {camada.nspt}
                      </span>
                      <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>σ adm: {camada.adm}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Coluna 2: Dimensionamento de Estacas e Blocos de Coroamento */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "24px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                Dimensionamento de Estacas Hélice Contínua
              </h3>

              {/* Seletor de Diâmetro da Estaca */}
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "6px" }}
                >
                  Diâmetro Nominal da Estaca (NBR 6122):
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setDiametroEstacaMm(500)}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      border: diametroEstacaMm === 500 ? "2px solid #059669" : "1px solid #cbd5e1",
                      background: diametroEstacaMm === 500 ? "#ecfdf5" : "#f8fafc",
                      color: diametroEstacaMm === 500 ? "#059669" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Φ 500 mm (Carga: 95 tf)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiametroEstacaMm(600)}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 700,
                      border: diametroEstacaMm === 600 ? "2px solid #059669" : "1px solid #cbd5e1",
                      background: diametroEstacaMm === 600 ? "#ecfdf5" : "#f8fafc",
                      color: diametroEstacaMm === 600 ? "#059669" : "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Φ 600 mm (Carga: 135 tf)
                  </button>
                </div>
              </div>

              {/* Cálculos Geotécnicos Derivados */}
              {(() => {
                const cargaTotalTorreTf = areas.areaConstruidaTotal * 1.25; // ~1.25 tf/m² (G+Q)
                const capacidadePorEstacaTf = diametroEstacaMm === 500 ? 95 : 135;
                const totalEstacasNecessarias = Math.ceil(cargaTotalTorreTf / capacidadePorEstacaTf);
                const profMediaEstacas = 16.0; // metros
                const volumePorEstacaM3 = Math.PI * (diametroEstacaMm / 2000) ** 2 * profMediaEstacas;
                const volumeTotalConcretoEstacas = totalEstacasNecessarias * volumePorEstacaM3;
                const volumeBlocosCoroamento = volumeTotalConcretoEstacas * 0.75;

                return (
                  <div>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: "10px",
                        padding: "16px",
                        marginBottom: "16px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ fontSize: "12px", color: "#166534" }}>Carga Total da Torre (G + Q):</span>
                        <strong style={{ fontSize: "14px", color: "#166534" }}>
                          {Math.round(cargaTotalTorreTf).toLocaleString("pt-BR")} toneladas-força (tf)
                        </strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ fontSize: "12px", color: "#166534" }}>
                          Estacas Hélice Contínua (Φ {diametroEstacaMm}mm):
                        </span>
                        <strong style={{ fontSize: "15px", color: "#059669" }}>
                          {totalEstacasNecessarias} estacas (Prof. {profMediaEstacas}m)
                        </strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ fontSize: "12px", color: "#166534" }}>Concreto C-35 para Estacas:</span>
                        <strong style={{ fontSize: "13px", color: "#166534" }}>
                          {volumeTotalConcretoEstacas.toFixed(1)} m³ usinado
                        </strong>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "12px", color: "#166534" }}>Volume Blocos de Coroamento:</span>
                        <strong style={{ fontSize: "13px", color: "#166534" }}>
                          {volumeBlocosCoroamento.toFixed(1)} m³ (Armadura:{" "}
                          {Math.round(volumeBlocosCoroamento * 110).toLocaleString("pt-BR")} kg)
                        </strong>
                      </div>
                    </div>

                    {/* Contenção de Subsolo */}
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "14px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 800,
                          color: "#0f172a",
                          display: "block",
                          marginBottom: "4px",
                        }}
                      >
                        Contenção Perimétrica dos Subsolos ({numSubsolos} Subsolo{numSubsolos > 1 ? "s" : ""}):
                      </span>
                      <p style={{ margin: 0, fontSize: "11px", color: "#64748b", lineHeight: 1.4 }}>
                        {numSubsolos === 0
                          ? "Edifício sem subsolos. Não requer contenções profundas perimétricas."
                          : "Parede diafragma contínua com tirantes protendidos monobarra ancorados no maciço. Monitoramento por inclinômetros e piezômetros conforme NBR 11682."}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: COTAÇÕES MULTI-FORNECEDORES MT */}
      {abaAtiva === "cotacoes-fornecedores" && (
        <div>
          {/* Header de Cotações */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              marginBottom: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <span
                  style={{
                    background: "#ea580c",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  SUPRIMENTOS & COMPRAS CENTRAIS MT
                </span>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Comparativo de Distribuidores Regionais de Mato Grosso
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                Matriz Comparativa de Fornecedores da Torre
              </h2>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <span
                style={{
                  background: "#ecfdf5",
                  color: "#059669",
                  border: "1px solid #a7f3d0",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 800,
                }}
              >
                Economia Negociada (BOM): R$ 845.000,00 (-9,4%)
              </span>
            </div>
          </div>

          {/* Tabelas de Fornecedores por Insumo Crítico */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* 1. Aço CA-50 Cortado e Dobrado */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                  1. Aço Estrutural CA-50 / CA-60 Cortado e Dobrado ({Math.round(areas.pesoAcoTon)} toneladas)
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Cotações em Cuiabá / MT</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                {[
                  {
                    id: "gerdau",
                    nome: "Gerdau Comercial Aços MT",
                    precoKg: "R$ 7,85 / kg",
                    frete: "CIF Obra Tangará",
                    prazo: "5 dias úteis",
                    sel: true,
                  },
                  {
                    id: "arcelor",
                    nome: "ArcelorMittal Distribuição MT",
                    precoKg: "R$ 7,98 / kg",
                    frete: "CIF Obra Tangará",
                    prazo: "7 dias úteis",
                    sel: false,
                  },
                  {
                    id: "sinobras",
                    nome: "Sinobras Aços do Norte",
                    precoKg: "R$ 8,15 / kg",
                    frete: "FOB Várzea Grande",
                    prazo: "10 dias úteis",
                    sel: false,
                  },
                ].map((f) => (
                  <div
                    key={f.id}
                    onClick={() => setFornecedorAcoSelecionado(f.id)}
                    style={{
                      border: fornecedorAcoSelecionado === f.id ? "2px solid #E0531A" : "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "14px",
                      background: fornecedorAcoSelecionado === f.id ? "#fff7ed" : "#f8fafc",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{f.nome}</strong>
                      {fornecedorAcoSelecionado === f.id && (
                        <span
                          style={{
                            fontSize: "10px",
                            background: "#E0531A",
                            color: "#fff",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            fontWeight: 700,
                          }}
                        >
                          SELECIONADO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#E0531A", margin: "6px 0" }}>
                      {f.precoKg}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      Frete: {f.frete} · Prazo: {f.prazo}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Concreto Usinado C-35 Bombeado */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                  2. Concreto Usinado C-35 Brita 1 c/ Aditivo Plastificante ({Math.round(areas.volumeConcretoM3)} m³)
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Usinas com central em Tangará e Cuiabá</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                {[
                  {
                    id: "polimix",
                    nome: "Polimix Concreto Usinado",
                    precoM3: "R$ 442,00 / m³",
                    bomba: "Inclusa (Lança 36m)",
                    ensaio: "CPs em usina",
                    sel: true,
                  },
                  {
                    id: "supermix",
                    nome: "Supermix Concreto MT",
                    precoM3: "R$ 458,00 / m³",
                    bomba: "Inclusa (Lança 32m)",
                    ensaio: "CPs em usina",
                    sel: false,
                  },
                  {
                    id: "concremax",
                    nome: "Concremax Concreto do Cerrado",
                    precoM3: "R$ 449,00 / m³",
                    bomba: "R$ 25/m³ adicional",
                    ensaio: "CPs em usina",
                    sel: false,
                  },
                ].map((f) => (
                  <div
                    key={f.id}
                    onClick={() => setFornecedorConcretoSelecionado(f.id)}
                    style={{
                      border: fornecedorConcretoSelecionado === f.id ? "2px solid #059669" : "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "14px",
                      background: fornecedorConcretoSelecionado === f.id ? "#ecfdf5" : "#f8fafc",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "13px", color: "#0f172a" }}>{f.nome}</strong>
                      {fornecedorConcretoSelecionado === f.id && (
                        <span
                          style={{
                            fontSize: "10px",
                            background: "#059669",
                            color: "#fff",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            fontWeight: 700,
                          }}
                        >
                          SELECIONADO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#059669", margin: "6px 0" }}>
                      {f.precoM3}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      Bomba: {f.bomba} · {f.ensaio}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Elevadores de Passageiros Alta Performance */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
              >
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                  3. Elevadores de Alta Performance ({numElevadores} Cabines · {numPavimentos} Paradas · 1,75 m/s)
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>Norma ABNT NBR NM 207</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <div
                  style={{ border: "2px solid #2563eb", borderRadius: "8px", padding: "14px", background: "#eff6ff" }}
                >
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>Otis Gen2 Comfort</strong>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb", margin: "6px 0" }}>
                    R$ 238.000 / unid.
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    Cintas de aço planas · Drive regenerativo · Garantia 3 anos
                  </div>
                </div>

                <div
                  style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}
                >
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>Atlas Schindler 3300</strong>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "6px 0" }}>
                    R$ 246.000 / unid.
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    Sem casa de máquinas · Portas telescópicas inox escovado
                  </div>
                </div>

                <div
                  style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}
                >
                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>TK Elevator (Thyssenkrupp) Synergy</strong>
                  <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "6px 0" }}>
                    R$ 252.000 / unid.
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    Quadro eletrônico inteligente · Cabine panorâmica opcional
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 8: COPILOTO IA & 27 UFS CUB BRASIL */}
      {abaAtiva === "copiloto-ia" && <AbaCopilotoIaPredial />}

      {/* ABA 7: DOSSIÊ EXECUTIVO DA TORRE */}
      {abaAtiva === "dossie" && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "14px",
            padding: "32px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
          }}
        >
          {/* Cabeçalho Timbrado Oficial */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              borderBottom: "2px solid #0f172a",
              paddingBottom: "18px",
              marginBottom: "24px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <img
                  src="/marcas/guimaraes/simbolo.svg"
                  alt="Guimarães Construtora"
                  style={{ width: "42px", height: "42px" }}
                />
                <div>
                  <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
                    GUIMARÃES CONSTRUTORA
                  </h2>
                  <span style={{ fontSize: "12px", color: "#E0531A", fontWeight: 700 }}>
                    Solidez que constrói. Confiança que realiza.
                  </span>
                </div>
              </div>
            </div>
            <div style={{ textAlign: "right", fontSize: "12px", color: "#64748b" }}>
              <strong>Dossiê Técnico de Engenharia Civil</strong>
              <div>Estudo de Viabilidade & NBR 12721</div>
              <div>Data: Dezembro / 2026 · Tangará da Serra - MT</div>
            </div>
          </div>

          <h1 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 8px 0" }}>
            Ficha Técnica Executiva: {tipologia.nome}
          </h1>
          <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.5, marginBottom: "20px" }}>
            Documento analítico elaborado com parâmetros da ABNT NBR 12721, custos do CUB-MT Sinduscon e composições de
            preços unitários do SINAPI-MT. Destinado a investidores, conselho de administração e aprovação em bancos
            financiadores (Plano Empresário Caixa Econômica Federal).
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Área Construída Total:</span>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
                {areas.areaConstruidaTotal.toLocaleString("pt-BR")} m²
              </div>
              <small style={{ color: "#64748b" }}>
                Privativa: {Math.round(areas.areaPrivativaEstimada).toLocaleString("pt-BR")} m² ({areas.totalUnidades}{" "}
                unidades)
              </small>
            </div>

            <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Custo Global da Obra:</span>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#E0531A" }}>
                {reais(custos.custoTotalObra * 100)}
              </div>
              <small style={{ color: "#64748b" }}>{reais(custos.custoM2Construido * 100)} / m² construído</small>
            </div>

            <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>VGV Estimado da Incorporação:</span>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#059669" }}>
                {reais(custos.vgvProjetado * 100)}
              </div>
              <small style={{ color: "#059669" }}>
                Lucro bruto projetado: {reais(custos.margemBrutaEstimada * 100)}
              </small>
            </div>

            <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Prazo Executivo de Entrega:</span>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#2563eb" }}>
                {linhaBalanco.mesesEstimados} meses
              </div>
              <small style={{ color: "#64748b" }}>Ciclo de concretagem: {diasPorLaje} dias/laje</small>
            </div>
          </div>

          <div
            style={{
              borderTop: "1px solid #e2e8f0",
              paddingTop: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              Responsabilidade Técnica: <strong>Engenharia Guimarães Construtora MT</strong> · CREA-MT
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                background: "#0f172a",
                color: "#ffffff",
                border: "none",
                padding: "10px 20px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Printer size={16} /> Imprimir Dossiê Timbrado A4
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
