import { Activity, BarChart3, Brain, Building2, Calculator, Compass, FileText, Truck, Zap } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

// Subcomponentes Especializados da Suíte Predial
import AbaBimRaioX from "./componentes-prediais/AbaBimRaioX";
import AbaCopilotoIaPredial from "./componentes-prediais/AbaCopilotoIaPredial";
import AbaCotacoesFornecedores from "./componentes-prediais/AbaCotacoesFornecedores";
import AbaCurvaAbcSinapi from "./componentes-prediais/AbaCurvaAbcSinapi";
import AbaDossieExecutivo from "./componentes-prediais/AbaDossieExecutivo";
import AbaGeotecniaSpt from "./componentes-prediais/AbaGeotecniaSpt";
import AbaLinhaBalanco from "./componentes-prediais/AbaLinhaBalanco";
import AbaOrcamentoParametrico from "./componentes-prediais/AbaOrcamentoParametrico";
import AbaTrafegoPrumadas from "./componentes-prediais/AbaTrafegoPrumadas";

// Tipos e Dados de Engenharia
import {
  type CalculosAreas,
  type CalculosCustos,
  type CalculosLinhaBalanco,
  type CalculosTrafego,
  fmtMoeda,
  fmtMoedaInt,
  fmtNumero,
  type ItemLajeVertical,
  TIPOLOGIAS_PREDIAIS,
  type TipologiaPredial,
} from "./componentes-prediais/tipos-prediais";

function KpiCompacto({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe: string }) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        padding: "6px 12px",
        minWidth: "120px",
        background: "#fafafa",
      }}
    >
      <span
        style={{ display: "block", fontSize: "10.5px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}
      >
        {rotulo}
      </span>
      <strong style={{ display: "block", fontSize: "14px", color: "#0B192C", fontWeight: 800 }}>{valor}</strong>
      <span style={{ fontSize: "11px", color: "#94a3b8" }}>{detalhe}</span>
    </div>
  );
}

export default function PainelEngenhariaPredialGuimaraes() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);
  const [searchParams, setSearchParams] = useSearchParams();

  const abasValidas = [
    "orcamento",
    "linha-balanco",
    "trafego-prumadas",
    "bim-torre",
    "geotecnia-fundacoes",
    "cotacoes-fornecedores",
    "curva-abc",
    "dossie",
    "copiloto-ia",
  ] as const;

  type TipoAba = (typeof abasValidas)[number];

  const abaQuery = searchParams.get("aba") as TipoAba | null;
  const [abaAtiva, setAbaAtivaInterno] = useState<TipoAba>(
    abaQuery && abasValidas.includes(abaQuery) ? abaQuery : "orcamento",
  );

  const setAbaAtiva = (novaAba: TipoAba) => {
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

  // Configurações do Edifício & Tipologia Ativa
  const [tipologiaId, setTipologiaId] = useState<string>("ob-prime");
  const tipologia: TipologiaPredial = useMemo(
    () => TIPOLOGIAS_PREDIAIS.find((t) => t.id === tipologiaId) ?? (TIPOLOGIAS_PREDIAIS[0] as TipologiaPredial),
    [tipologiaId],
  );

  const [numPavimentos, setNumPavimentos] = useState<number>(tipologia.pavimentosPadrao);
  const [numSubsolos, setNumSubsolos] = useState<number>(tipologia.subsolosPadrao);
  const [areaPavimento, setAreaPavimento] = useState<number>(tipologia.areaPavimentoPadrao);
  const [unidadesPorAndar, setUnidadesPorAndar] = useState<number>(tipologia.unidadesPorAndarPadrao);
  const [numElevadores, setNumElevadores] = useState<number>(tipologia.elevadoresPadrao);
  const [diasPorLaje, setDiasPorLaje] = useState<number>(tipologia.diasPorLajePadrao);
  const [padraoAcabamento, setPadraoAcabamento] = useState<"normal" | "alto" | "luxo">("alto");

  // Opcionais Tecnológicos
  const [incluirPeleVidro, setIncluirPeleVidro] = useState<boolean>(true);
  const [incluirProtensao, setIncluirProtensao] = useState<boolean>(true);
  const [incluirSubestacao, setIncluirSubestacao] = useState<boolean>(true);
  const [incluirVrf, setIncluirVrf] = useState<boolean>(true);
  const [incluirLazerRooftop, setIncluirLazerRooftop] = useState<boolean>(true);
  const [incluirAutomacaoPredial, setIncluirAutomacaoPredial] = useState<boolean>(true);

  // Pavimento selecionado para Raio-X BIM 4D
  const [pavimentoSelecionado, setPavimentoSelecionado] = useState<number>(8);

  // Sincroniza parâmetros quando a tipologia é alternada
  const mudarTipologia = (novaTipologiaId: string) => {
    setTipologiaId(novaTipologiaId);
    const sel = TIPOLOGIAS_PREDIAIS.find((t) => t.id === novaTipologiaId);
    if (sel) {
      setNumPavimentos(sel.pavimentosPadrao);
      setNumSubsolos(sel.subsolosPadrao);
      setAreaPavimento(sel.areaPavimentoPadrao);
      setUnidadesPorAndar(sel.unidadesPorAndarPadrao);
      setNumElevadores(sel.elevadoresPadrao);
      setDiasPorLaje(sel.diasPorLajePadrao);
    }
  };

  // 1. CÁLCULO DAS ÁREAS NBR 12721
  const areas: CalculosAreas = useMemo(() => {
    const totalPavimentos = numPavimentos + numSubsolos;
    const areaConstruidaTotal = totalPavimentos * areaPavimento;
    const areaGaragens = numSubsolos * areaPavimento;
    const areaTipoTotal = Math.max(0, numPavimentos - 2) * areaPavimento;
    const areaPrivativaEstimada = areaTipoTotal * 0.82; // 82% aproveitamento privativo
    const areaComum = areaConstruidaTotal - areaPrivativaEstimada;
    const totalUnidades = Math.max(0, numPavimentos - 2) * unidadesPorAndar;

    // Área equivalente conforme NBR 12721 (ponderada)
    const areaEquivalenteNbr12721 = Math.round(
      areaPrivativaEstimada * 1.0 + areaGaragens * 0.55 + (areaComum - areaGaragens) * 0.75,
    );
    const coeficienteEquivalencia = Number((areaEquivalenteNbr12721 / (areaConstruidaTotal || 1)).toFixed(2));

    // Insumos estruturais
    const volumeConcretoM3 = Math.round(areaConstruidaTotal * tipologia.taxaConcretoM3M2);
    const pesoAcoKg = Math.round(volumeConcretoM3 * tipologia.taxaAcoKgM3);
    const pesoAcoTon = Number((pesoAcoKg / 1000).toFixed(1));
    const cordoalhasProtensaoTon = Number(((areaTipoTotal * 4.8) / 1000).toFixed(1));
    const areaFormasM2 = Math.round(volumeConcretoM3 * 12.2);

    return {
      totalPavimentos,
      areaConstruidaTotal,
      areaGaragens,
      areaTipoTotal,
      areaPrivativaEstimada,
      areaComum,
      areaEquivalenteNbr12721,
      coeficienteEquivalencia,
      totalUnidades,
      volumeConcretoM3,
      pesoAcoKg,
      pesoAcoTon,
      cordoalhasProtensaoTon,
      areaFormasM2,
    };
  }, [numPavimentos, numSubsolos, areaPavimento, unidadesPorAndar, tipologia]);

  // 2. CÁLCULO DOS CUSTOS NBR 12721 (SEM MULTIPLICAÇÃO POR 100!)
  const custos: CalculosCustos = useMemo(() => {
    const multPadrao = padraoAcabamento === "normal" ? 0.92 : padraoAcabamento === "alto" ? 1.05 : 1.25;
    const cubEfetivoM2 = tipologia.cubBaseM2 * multPadrao;
    const baseCusto = areas.areaConstruidaTotal * cubEfetivoM2;

    // Distribuição dos 12 subsistemas
    const fundacoes = baseCusto * 0.085;
    const estrutura = baseCusto * 0.225 * (incluirProtensao ? 1.06 : 1.0);
    const vedacoesDrywall = baseCusto * 0.095;
    const fachada = baseCusto * 0.115 * (incluirPeleVidro ? 1.18 : 1.0);
    const hidrossanitarias = baseCusto * 0.085;
    const eletricaSubestacao = baseCusto * 0.09 * (incluirSubestacao ? 1.14 : 1.0);
    const incendioSpcip = baseCusto * 0.055;
    const climatizacao = baseCusto * 0.065 * (incluirVrf ? 1.22 : 0.7);
    const transporteVertical = 265000 * numElevadores + (numPavimentos > 14 ? 90000 : 0);
    const automacaoSeguranca = incluirAutomacaoPredial ? 145000 + areas.totalUnidades * 1200 : 45000;
    const acabamentosLazer = baseCusto * 0.12 * (incluirLazerRooftop ? 1.22 : 1.0);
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

    const custoM2Construido = custoTotalObra / (areas.areaConstruidaTotal || 1);
    const custoM2Privativo = custoTotalObra / (areas.areaPrivativaEstimada || 1);
    const custoM2Equivalente = custoTotalObra / (areas.areaEquivalenteNbr12721 || 1);
    const custoPorPavimento = custoTotalObra / (areas.totalPavimentos || 1);
    const custoPorApartamento = areas.totalUnidades > 0 ? custoTotalObra / areas.totalUnidades : 0;

    // VGV e Margem Bruta
    const precoVendaM2Privativo = custoM2Privativo * 1.55; // margem com terreno e corretagem
    const vgvProjetado = areas.areaPrivativaEstimada * precoVendaM2Privativo;
    const margemBrutaEstimada = vgvProjetado - custoTotalObra;
    const margemBrutaPercentual = vgvProjetado > 0 ? (margemBrutaEstimada / vgvProjetado) * 100 : 0;

    return {
      cubEfetivoM2,
      baseCusto,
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
      custoM2Equivalente,
      custoPorPavimento,
      custoPorApartamento,
      precoVendaM2Privativo,
      vgvProjetado,
      margemBrutaEstimada,
      margemBrutaPercentual,
    };
  }, [
    areas,
    tipologia,
    padraoAcabamento,
    incluirProtensao,
    incluirPeleVidro,
    incluirSubestacao,
    incluirVrf,
    incluirLazerRooftop,
    incluirAutomacaoPredial,
    numElevadores,
    numPavimentos,
  ]);

  // 3. LINHA DE BALANÇO E LAJES
  const linhaBalanco: CalculosLinhaBalanco = useMemo(() => {
    const totalLajes = numSubsolos + numPavimentos;
    const diasUteisTotais = 60 + totalLajes * diasPorLaje + 90;
    const mesesEstimados = Math.ceil(diasUteisTotais / 22);

    const lajes: ItemLajeVertical[] = [];

    // Subsolos
    for (let s = numSubsolos; s >= 1; s--) {
      lajes.push({
        nivel: -s,
        cotaMetros: -s * 3.1,
        rotulo: `Subsolo ${s} (Garagens & Estacionamento)`,
        tipo: "subsolo",
        fck: 40,
        volumeM3: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 1.15),
        pesoAcoTon: Number((areaPavimento * tipologia.taxaConcretoM3M2 * 1.15 * 0.098).toFixed(1)),
        status: "concluido",
        dataConcretagem: "15/Set/2026",
      });
    }

    // Térreo
    lajes.push({
      nivel: 0,
      cotaMetros: 0.0,
      rotulo: "Térreo / Hall Social Pé-Direito Duplo",
      tipo: "terreo",
      fck: 45,
      volumeM3: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 1.2),
      pesoAcoTon: Number((areaPavimento * tipologia.taxaConcretoM3M2 * 1.2 * 0.105).toFixed(1)),
      status: "concluido",
      dataConcretagem: "08/Out/2026",
    });

    // Pavimentos Tipo
    for (let p = 1; p <= numPavimentos - 2; p++) {
      const status: "concluido" | "em_execucao" | "programado" =
        p <= Math.floor(numPavimentos * 0.45)
          ? "concluido"
          : p === Math.floor(numPavimentos * 0.45) + 1
            ? "em_execucao"
            : "programado";

      lajes.push({
        nivel: p,
        cotaMetros: p * 3.1,
        rotulo: `Pavimento Tipo ${p}`,
        tipo: "tipo",
        fck: 40,
        volumeM3: Math.round(areaPavimento * tipologia.taxaConcretoM3M2),
        pesoAcoTon: Number((areaPavimento * tipologia.taxaConcretoM3M2 * 0.098).toFixed(1)),
        status,
        dataConcretagem:
          status === "concluido" ? "Concluído" : status === "em_execucao" ? "Em andamento" : "Programado",
      });
    }

    // Cobertura
    lajes.push({
      nivel: numPavimentos - 1,
      cotaMetros: (numPavimentos - 1) * 3.1,
      rotulo: `Cobertura / Rooftop Gourmet & Piscinas`,
      tipo: "cobertura",
      fck: 40,
      volumeM3: Math.round(areaPavimento * tipologia.taxaConcretoM3M2),
      pesoAcoTon: Number((areaPavimento * tipologia.taxaConcretoM3M2 * 0.098).toFixed(1)),
      status: "programado",
      dataConcretagem: "Programado",
    });

    // Barrilete / Ático
    lajes.push({
      nivel: numPavimentos,
      cotaMetros: numPavimentos * 3.1,
      rotulo: `Barrilete & Reservatório Superior`,
      tipo: "barrilete",
      fck: 35,
      volumeM3: Math.round(areaPavimento * tipologia.taxaConcretoM3M2 * 0.6),
      pesoAcoTon: Number((areaPavimento * tipologia.taxaConcretoM3M2 * 0.6 * 0.09).toFixed(1)),
      status: "programado",
      dataConcretagem: "Programado",
    });

    return {
      totalLajes,
      diasUteisTotais,
      mesesEstimados,
      lajes,
    };
  }, [numSubsolos, numPavimentos, areaPavimento, diasPorLaje, tipologia]);

  // 4. TRÁFEGO DE ELEVADORES
  const trafegoElevadores: CalculosTrafego = useMemo(() => {
    const populacaoTotal = Math.round(areas.totalUnidades * tipologia.populacaoPorUnidade);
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
      potenciaMotorKw: numPavimentos > 14 ? 18.5 : 11.0,
      dimensaoCaxaMetros: "1.80 x 2.10 m",
    };
  }, [areas, tipologia, numPavimentos, numElevadores]);

  const abasInfo: { id: TipoAba; label: string; icone: React.ReactNode }[] = [
    { id: "orcamento", label: "1. NBR 12721 & Orçamento", icone: <Calculator size={15} /> },
    { id: "linha-balanco", label: "2. Linha de Balanço", icone: <Activity size={15} /> },
    { id: "trafego-prumadas", label: "3. Elevadores & Prumadas", icone: <Zap size={15} /> },
    { id: "bim-torre", label: "4. Raio-X BIM 4D", icone: <Building2 size={15} /> },
    { id: "geotecnia-fundacoes", label: "5. Geotecnia & SPT MT", icone: <Compass size={15} /> },
    { id: "cotacoes-fornecedores", label: "6. Cotações MT", icone: <Truck size={15} /> },
    { id: "curva-abc", label: "7. Curva ABC SINAPI", icone: <BarChart3 size={15} /> },
    { id: "dossie", label: "8. Dossiê Executivo CEF", icone: <FileText size={15} /> },
    { id: "copiloto-ia", label: "9. Copiloto IA & 27 UFs", icone: <Brain size={15} /> },
  ];

  return (
    <div
      style={{
        maxWidth: "1440px",
        margin: "0 auto",
        padding: "8px 16px 80px 16px",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* 1. BARRA SUPERIOR DE NAVEGAÇÃO 360 */}
      <BarraNavegacaoRapidaModulos360 tituloModulo="Engenharia de Edifícios Verticais, Torres & NBR 12721" />

      {/* 2. CABEÇALHO COMPACTO (minimalista) */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "4px 0 14px",
          marginBottom: "8px",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div style={{ minWidth: "260px" }}>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0B192C", letterSpacing: "-0.01em" }}>
            Engenharia de Torres
          </h1>
          <span style={{ fontSize: "12.5px", color: "#64748b" }}>
            NBR 12721 · NBR 6118 · CUB-MT Sinduscon · Tangará da Serra
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <KpiCompacto
            rotulo="Custo"
            valor={fmtMoedaInt(custos.custoTotalObra)}
            detalhe={`${fmtMoeda(custos.custoM2Construido)}/m²`}
          />
          <KpiCompacto
            rotulo="VGV"
            valor={fmtMoedaInt(custos.vgvProjetado)}
            detalhe={`margem ${custos.margemBrutaPercentual.toFixed(1)}%`}
          />
          <KpiCompacto
            rotulo="Área"
            valor={`${fmtNumero(areas.areaConstruidaTotal)} m²`}
            detalhe={`${linhaBalanco.totalLajes} lajes · ${diasPorLaje}d/laje`}
          />
          <label
            style={{ display: "flex", flexDirection: "column", fontSize: "11px", color: "#64748b", fontWeight: 600 }}
          >
            Empreendimento
            <select
              value={tipologiaId}
              onChange={(e) => mudarTipologia(e.target.value)}
              style={{
                marginTop: "2px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "6px 8px",
                fontSize: "12.5px",
                background: "#fff",
                color: "#0B192C",
                fontWeight: 600,
                maxWidth: "260px",
              }}
            >
              {TIPOLOGIAS_PREDIAIS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.codigo} · {t.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* 4. BARRA DE ABAS MINIMALISTA & RESPONSIVA */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          overflowX: "auto",
          paddingBottom: "10px",
          marginBottom: "20px",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        {abasInfo.map((aba) => {
          const ativo = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "999px",
                border: ativo ? "1px solid #0B192C" : "1px solid #e2e8f0",
                background: ativo ? "#0B192C" : "#ffffff",
                color: ativo ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: ativo ? 700 : 500,
                whiteSpace: "nowrap",
                cursor: "pointer",
                transition: "background 0.12s ease, color 0.12s ease",
              }}
            >
              <span style={{ color: ativo ? "#E0531A" : "#64748b" }}>{aba.icone}</span>
              {aba.label}
            </button>
          );
        })}
      </div>

      {/* 5. CONTEÚDO DAS ABAS */}
      {abaAtiva === "orcamento" && (
        <AbaOrcamentoParametrico
          tipologia={tipologia}
          onMudarTipologia={mudarTipologia}
          numPavimentos={numPavimentos}
          setNumPavimentos={setNumPavimentos}
          numSubsolos={numSubsolos}
          setNumSubsolos={setNumSubsolos}
          areaPavimento={areaPavimento}
          setAreaPavimento={setAreaPavimento}
          unidadesPorAndar={unidadesPorAndar}
          setUnidadesPorAndar={setUnidadesPorAndar}
          numElevadores={numElevadores}
          setNumElevadores={setNumElevadores}
          padraoAcabamento={padraoAcabamento}
          setPadraoAcabamento={setPadraoAcabamento}
          incluirProtensao={incluirProtensao}
          setIncluirProtensao={setIncluirProtensao}
          incluirPeleVidro={incluirPeleVidro}
          setIncluirPeleVidro={setIncluirPeleVidro}
          incluirSubestacao={incluirSubestacao}
          setIncluirSubestacao={setIncluirSubestacao}
          incluirVrf={incluirVrf}
          setIncluirVrf={setIncluirVrf}
          incluirLazerRooftop={incluirLazerRooftop}
          setIncluirLazerRooftop={setIncluirLazerRooftop}
          incluirAutomacaoPredial={incluirAutomacaoPredial}
          setIncluirAutomacaoPredial={setIncluirAutomacaoPredial}
          areas={areas}
          custos={custos}
        />
      )}

      {abaAtiva === "linha-balanco" && (
        <AbaLinhaBalanco
          tipologia={tipologia}
          diasPorLaje={diasPorLaje}
          setDiasPorLaje={setDiasPorLaje}
          linhaBalanco={linhaBalanco}
          areas={areas}
        />
      )}

      {abaAtiva === "trafego-prumadas" && (
        <AbaTrafegoPrumadas
          tipologia={tipologia}
          numPavimentos={numPavimentos}
          numElevadores={numElevadores}
          trafegoElevadores={trafegoElevadores}
          areas={areas}
        />
      )}

      {abaAtiva === "bim-torre" && (
        <AbaBimRaioX
          tipologia={tipologia}
          numPavimentos={numPavimentos}
          numSubsolos={numSubsolos}
          pavimentoSelecionado={pavimentoSelecionado}
          setPavimentoSelecionado={setPavimentoSelecionado}
          linhaBalanco={linhaBalanco}
          areas={areas}
        />
      )}

      {abaAtiva === "geotecnia-fundacoes" && (
        <AbaGeotecniaSpt tipologia={tipologia} numPavimentos={numPavimentos} numSubsolos={numSubsolos} areas={areas} />
      )}

      {abaAtiva === "cotacoes-fornecedores" && <AbaCotacoesFornecedores tipologia={tipologia} areas={areas} />}

      {abaAtiva === "curva-abc" && <AbaCurvaAbcSinapi tipologia={tipologia} areas={areas} custos={custos} />}

      {abaAtiva === "dossie" && (
        <AbaDossieExecutivo
          tipologia={tipologia}
          areas={areas}
          custos={custos}
          linhaBalanco={linhaBalanco}
          diasPorLaje={diasPorLaje}
        />
      )}

      {abaAtiva === "copiloto-ia" && <AbaCopilotoIaPredial />}
    </div>
  );
}
