import { Building2, Calculator, ClipboardList, Gauge, Layers, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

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

export default function PainelEngenhariaPredialGuimaraes() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);

  // Aba ativa
  const [abaAtiva, setAbaAtiva] = useState<"orcamento" | "linha-balanco" | "trafego-prumadas" | "dossie">("orcamento");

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
          <ClipboardList size={16} /> 4. Dossiê Executivo da Torre para Bancos / CEF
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

      {/* ABA 4: DOSSIÊ EXECUTIVO DA TORRE */}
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
