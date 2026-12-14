import { gerarParecerEngenhariaIa } from "@plataforma/mod-construtora/copiloto-engenharia-ia";
import { TABELA_CUB_BRASIL_27_UFS } from "@plataforma/mod-construtora/cub-nacional";
import {
  calcularOrcamentoEdificioVertical,
  TIPOLOGIAS_EDIFICIOS,
  type TipoEdificioVertical,
} from "@plataforma/mod-construtora/edificios-verticais";
import {
  AlertTriangle,
  Bot,
  Brain,
  Building,
  Calendar,
  CheckCircle2,
  Copy,
  FileText,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";

const formatarMoeda = (centavos: number) => {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
};

const formatarNumero = (valor: number, decimais = 0) => {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  });
};

export default function AbaCopilotoIaPredial() {
  // Parâmetros de Entrada da Torre
  const [nomeEdificio, setNomeEdificio] = useState("Edifício Guimarães Horizonte Vertical");
  const [tipologiaSelecionada, setTipologiaSelecionada] = useState<TipoEdificioVertical>("TORRE_RESIDENCIAL_PADRAO");
  const [ufSelecionada, setUfSelecionada] = useState("MT");
  const [pavimentosTipo, setPavimentosTipo] = useState(16);
  const [subsolos, setSubsolos] = useState(2);
  const [unidadesPorAndar, setUnidadesPorAndar] = useState(4);
  const [areaPrivativaM2, setAreaPrivativaM2] = useState(88);
  const [bdiPercentual, setBdiPercentual] = useState(23.5);
  const [acabamentoFachada, setAcabamentoFachada] = useState<
    "VENTILADA_PORCELANATO" | "PELE_DE_VIDRO" | "ARGAMASSA_PINTURA" | "MISTA_ACM_VIDRO"
  >("VENTILADA_PORCELANATO");
  const [pressurizacaoEscada, _setPressurizacaoEscada] = useState(true);
  const [geradorTotal, _setGeradorTotal] = useState(true);

  // Sub-Aba Interna
  const [subAba, setSubAba] = useState<"parecer" | "eap" | "curvaAbc" | "engenharia" | "cronograma" | "memorial">(
    "parecer",
  );
  const [copiadoMemorial, setCopiadoMemorial] = useState(false);

  // Cálculo Dinâmico pelo Motor de Edifícios Verticais
  const orcamento = useMemo(() => {
    return calcularOrcamentoEdificioVertical({
      nomeEdificio,
      tipologia: tipologiaSelecionada,
      uf: ufSelecionada,
      numeroPavimentosTipo: pavimentosTipo,
      numeroSubsolos: subsolos,
      unidadesPorAndar,
      areaPrivativaPorUnidadeM2: areaPrivativaM2,
      bdiPercentual,
      acabamentoFachada,
      incluirPressurizacaoEscada: pressurizacaoEscada,
      incluirGeradorTotal: geradorTotal,
    });
  }, [
    nomeEdificio,
    tipologiaSelecionada,
    ufSelecionada,
    pavimentosTipo,
    subsolos,
    unidadesPorAndar,
    areaPrivativaM2,
    bdiPercentual,
    acabamentoFachada,
    pressurizacaoEscada,
    geradorTotal,
  ]);

  // Parecer Gerado pelo Copiloto de IA
  const parecerIa = useMemo(() => {
    return gerarParecerEngenhariaIa(orcamento);
  }, [orcamento]);

  const dadosCubUf = TABELA_CUB_BRASIL_27_UFS[ufSelecionada] ?? TABELA_CUB_BRASIL_27_UFS.MT!;

  const copiarMemorial = () => {
    navigator.clipboard.writeText(parecerIa.memorialDescritivoSintetico);
    setCopiadoMemorial(true);
    setTimeout(() => setCopiadoMemorial(false), 2500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", width: "100%" }}>
      {/* Banner Superior do Copiloto */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
          borderRadius: "16px",
          padding: "24px 28px",
          border: "1px solid #334155",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
          color: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
        }}
      >
        <div style={{ maxWidth: "780px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
            <span
              style={{
                backgroundColor: "#E0531A",
                color: "#fff",
                fontSize: "11px",
                fontWeight: 800,
                padding: "3px 10px",
                borderRadius: "20px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Sparkles size={13} /> IA DE ENGENHARIA CIVIL VERTICAL
            </span>
            <span style={{ color: "#94a3b8", fontSize: "13px" }}>
              ABNT NBR 12.721 · NBR 6118 · NBR 9077 · NBR 15575
            </span>
          </div>
          <h2 style={{ fontSize: "24px", fontWeight: 800, margin: "0 0 6px 0", color: "#F8FAFC" }}>
            Copiloto de Orçamentação Paramétrica & Engenharia de Prédios
          </h2>
          <p style={{ margin: 0, color: "#94A3B8", fontSize: "14px", lineHeight: "1.5" }}>
            Modelagem automática de edifícios residenciais e corporativos de 4 a 40 pavimentos com CUB oficial das 27
            UFs do Brasil, dimensionamento estrutural e de prumadas, Curva ABC direta de usinas siderúrgicas e memorial
            para registro de incorporação.
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <div
            style={{
              backgroundColor: "rgba(224, 83, 26, 0.15)",
              border: "1px solid rgba(224, 83, 26, 0.4)",
              borderRadius: "12px",
              padding: "12px 18px",
              textAlign: "right",
            }}
          >
            <div style={{ fontSize: "11px", color: "#fdba74", fontWeight: 600 }}>CUB {ufSelecionada} SINDUSCON</div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#fff" }}>
              R$ {formatarNumero(dadosCubUf.cubMedioM2, 2)}{" "}
              <span style={{ fontSize: "12px", fontWeight: 400 }}>/m²</span>
            </div>
            <div style={{ fontSize: "11px", color: "#94a3b8" }}>{dadosCubUf.sindusconResponsavel}</div>
          </div>
        </div>
      </div>

      {/* Grid de Controles Paramétricos */}
      <div
        style={{
          backgroundColor: "#1E293B",
          border: "1px solid #334155",
          borderRadius: "16px",
          padding: "22px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "18px",
        }}
      >
        {/* Nome do Edifício */}
        <div style={{ gridColumn: "span 2" }}>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Nome do Empreendimento
          </label>
          <input
            type="text"
            value={nomeEdificio}
            onChange={(e) => setNomeEdificio(e.target.value)}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#fff",
              fontSize: "14px",
              fontWeight: 600,
            }}
          />
        </div>

        {/* Tipologia */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Tipologia do Edifício
          </label>
          <select
            value={tipologiaSelecionada}
            onChange={(e) => setTipologiaSelecionada(e.target.value as TipoEdificioVertical)}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#fff",
              fontSize: "13px",
            }}
          >
            {Object.values(TIPOLOGIAS_EDIFICIOS).map((t) => (
              <option key={t.codigo} value={t.codigo}>
                {t.nome}
              </option>
            ))}
          </select>
        </div>

        {/* Estado / UF */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            UF da Obra (27 UFs CUB)
          </label>
          <select
            value={ufSelecionada}
            onChange={(e) => setUfSelecionada(e.target.value)}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#fff",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {Object.entries(TABELA_CUB_BRASIL_27_UFS).map(([uf, info]) => (
              <option key={uf} value={uf}>
                {uf} - {info.estado} ({info.regiao})
              </option>
            ))}
          </select>
        </div>

        {/* Pavimentos Tipo */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Pavimentos Tipo: <strong style={{ color: "#E0531A" }}>{pavimentosTipo} andares</strong>
          </label>
          <input
            type="range"
            min={4}
            max={36}
            value={pavimentosTipo}
            onChange={(e) => setPavimentosTipo(Number(e.target.value))}
            style={{ width: "100%", accentColor: "#E0531A" }}
          />
        </div>

        {/* Subsolos */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Subsolos de Garagem: <strong style={{ color: "#E0531A" }}>{subsolos} níveis</strong>
          </label>
          <input
            type="range"
            min={0}
            max={4}
            value={subsolos}
            onChange={(e) => setSubsolos(Number(e.target.value))}
            style={{ width: "100%", accentColor: "#E0531A" }}
          />
        </div>

        {/* Unidades por Andar */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Aptos por Andar: <strong style={{ color: "#fff" }}>{unidadesPorAndar} un.</strong>
          </label>
          <input
            type="number"
            min={1}
            max={12}
            value={unidadesPorAndar}
            onChange={(e) => setUnidadesPorAndar(Number(e.target.value))}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "9px 12px",
              color: "#fff",
              fontSize: "13px",
            }}
          />
        </div>

        {/* Área Privativa Média */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Área Privativa Média: <strong style={{ color: "#fff" }}>{areaPrivativaM2} m²</strong>
          </label>
          <input
            type="number"
            min={25}
            max={450}
            step={5}
            value={areaPrivativaM2}
            onChange={(e) => setAreaPrivativaM2(Number(e.target.value))}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "9px 12px",
              color: "#fff",
              fontSize: "13px",
            }}
          />
        </div>

        {/* Fachada */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            Sistema de Fachada
          </label>
          <select
            value={acabamentoFachada}
            onChange={(e) => setAcabamentoFachada(e.target.value as any)}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#fff",
              fontSize: "13px",
            }}
          >
            <option value="VENTILADA_PORCELANATO">Fachada Ventilada em Porcelanato Técnico</option>
            <option value="PELE_DE_VIDRO">Pele de Vidro Structural Glazing</option>
            <option value="MISTA_ACM_VIDRO">Mista (Painéis de ACM + Vidro)</option>
            <option value="ARGAMASSA_PINTURA">Argamassa Armada & Pintura Acrílica</option>
          </select>
        </div>

        {/* BDI Construtora */}
        <div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" }}>
            BDI Construtora: <strong style={{ color: "#10b981" }}>{bdiPercentual}%</strong>
          </label>
          <input
            type="number"
            min={15}
            max={35}
            step={0.5}
            value={bdiPercentual}
            onChange={(e) => setBdiPercentual(Number(e.target.value))}
            style={{
              width: "100%",
              backgroundColor: "#0F172A",
              border: "1px solid #475569",
              borderRadius: "8px",
              padding: "9px 12px",
              color: "#fff",
              fontSize: "13px",
            }}
          />
        </div>
      </div>

      {/* Cards de Métricas Principais da Torre */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "16px",
        }}
      >
        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "18px 20px",
            borderLeft: "4px solid #E0531A",
          }}
        >
          <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: 600, textTransform: "uppercase" }}>
            Custo Direto Total
          </div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#fff", margin: "4px 0" }}>
            {formatarMoeda(orcamento.financeiro.custoDiretoTotalCentavos)}
          </div>
          <div style={{ fontSize: "12px", color: "#cbd5e1" }}>
            BDI incluso: {formatarMoeda(orcamento.financeiro.precoVendaGlobalCentavos)}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "18px 20px",
            borderLeft: "4px solid #3b82f6",
          }}
        >
          <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: 600, textTransform: "uppercase" }}>
            Área Construída / Equiv.
          </div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#fff", margin: "4px 0" }}>
            {formatarNumero(orcamento.areas.areaConstruidaRealTotalM2)}{" "}
            <span style={{ fontSize: "14px", fontWeight: 400 }}>m²</span>
          </div>
          <div style={{ fontSize: "12px", color: "#38bdf8" }}>
            Equiv. NBR 12.721: {formatarNumero(orcamento.areas.areaEquivalenteConstrucaoM2)} m²
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "18px 20px",
            borderLeft: "4px solid #10b981",
          }}
        >
          <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: 600, textTransform: "uppercase" }}>
            VGV Potencial Estimado
          </div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#10b981", margin: "4px 0" }}>
            {formatarMoeda(orcamento.financeiro.vgvEstimadoCentavos)}
          </div>
          <div style={{ fontSize: "12px", color: "#a7f3d0" }}>
            Margem Bruta Projetada: <strong>{orcamento.financeiro.margemLucroBrutoPercentual}%</strong>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "18px 20px",
            borderLeft: "4px solid #a855f7",
          }}
        >
          <div style={{ color: "#94a3b8", fontSize: "12px", fontWeight: 600, textTransform: "uppercase" }}>
            Pavimentos & Altura
          </div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#fff", margin: "4px 0" }}>
            {orcamento.edificio.totalPavimentos} pav.{" "}
            <span style={{ fontSize: "14px", fontWeight: 400 }}>
              ({orcamento.engenharia.estrutural.alturaTotalEdificioMetros}m)
            </span>
          </div>
          <div style={{ fontSize: "12px", color: "#e9d5ff" }}>
            {orcamento.edificio.unidadesTotais} unidades autônomas
          </div>
        </div>
      </div>

      {/* Navegação entre Sub-Abas Técnicas */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid #334155",
          gap: "8px",
          overflowX: "auto",
          paddingBottom: "4px",
        }}
      >
        <button
          type="button"
          onClick={() => setSubAba("parecer")}
          style={{
            padding: "10px 18px",
            background: subAba === "parecer" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Bot size={15} /> Parecer Executivo IA
        </button>

        <button
          type="button"
          onClick={() => setSubAba("eap")}
          style={{
            padding: "10px 18px",
            background: subAba === "eap" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Layers size={15} /> EAP Estrutura de Custos (12 Etapas)
        </button>

        <button
          type="button"
          onClick={() => setSubAba("curvaAbc")}
          style={{
            padding: "10px 18px",
            background: subAba === "curvaAbc" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <TrendingUp size={15} /> Curva ABC & Compras Diretas Usina
        </button>

        <button
          type="button"
          onClick={() => setSubAba("engenharia")}
          style={{
            padding: "10px 18px",
            background: subAba === "engenharia" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Wrench size={15} /> Dimensionamento Estrutural & Instalações
        </button>

        <button
          type="button"
          onClick={() => setSubAba("cronograma")}
          style={{
            padding: "10px 18px",
            background: subAba === "cronograma" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <Calendar size={15} /> Ciclo de Lajes & Cronograma
        </button>

        <button
          type="button"
          onClick={() => setSubAba("memorial")}
          style={{
            padding: "10px 18px",
            background: subAba === "memorial" ? "#E0531A" : "#1E293B",
            color: "#fff",
            border: "none",
            borderRadius: "8px 8px 0 0",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
          }}
        >
          <FileText size={15} /> Memorial Descritivo (Lei 4.591/64)
        </button>
      </div>

      {/* Conteúdo da Sub-Aba: 1. Parecer Executivo IA */}
      {subAba === "parecer" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Card Resumo */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "24px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <Brain size={20} color="#E0531A" />
              <h3 style={{ margin: 0, fontSize: "17px", color: "#fff", fontWeight: 700 }}>
                Diagnóstico Estratégico do Copiloto de Inteligência Artificial
              </h3>
            </div>
            <p style={{ margin: 0, color: "#cbd5e1", fontSize: "14px", lineHeight: "1.7" }}>
              {parecerIa.resumoExecutivo}
            </p>
          </div>

          {/* Pontos de Atenção Críticos */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 14px 0",
                color: "#fdba74",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertTriangle size={18} /> Pontos Críticos de Atenção da Engenharia
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {parecerIa.pontosAtencaoCriticos.map((ponto, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: "#0F172A",
                    borderLeft: "3px solid #E0531A",
                    padding: "12px 16px",
                    borderRadius: "0 8px 8px 0",
                    fontSize: "13px",
                    color: "#e2e8f0",
                    lineHeight: "1.5",
                  }}
                >
                  {ponto}
                </div>
              ))}
            </div>
          </div>

          {/* Otimizações Recomendadas */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px 0",
                color: "#38bdf8",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Sparkles size={18} /> Otimizações Sugeridas pela IA para Redução de Custo e Prazo
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
              {parecerIa.otimizacoesSugeridasPelaIa.map((otim, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: "#0F172A",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    padding: "18px",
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
                    <span
                      style={{
                        backgroundColor: "rgba(56, 189, 248, 0.15)",
                        color: "#38bdf8",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "12px",
                      }}
                    >
                      {otim.categoria}
                    </span>
                    <span style={{ color: "#10b981", fontSize: "11px", fontWeight: 600 }}>{otim.impactoEstimado}</span>
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: "#fff", marginBottom: "6px" }}>
                    {otim.titulo}
                  </div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", lineHeight: "1.5" }}>{otim.recomendacao}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Matriz de Riscos Verticais */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px 0",
                color: "#f87171",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <ShieldCheck size={18} /> Matriz de Riscos de Obra Vertical
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {parecerIa.matrizRiscosVerticais.map((risco, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: "#0F172A",
                    border: "1px solid #334155",
                    borderRadius: "10px",
                    padding: "14px 18px",
                    display: "grid",
                    gridTemplateColumns: "180px 1fr 1fr",
                    gap: "16px",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span
                      style={{
                        backgroundColor: risco.severidade === "CRITICA" ? "#dc2626" : "#f59e0b",
                        color: "#fff",
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        marginRight: "6px",
                      }}
                    >
                      {risco.severidade}
                    </span>
                    <strong style={{ color: "#fff", fontSize: "13px" }}>{risco.fase}</strong>
                  </div>
                  <div style={{ color: "#cbd5e1", fontSize: "12px" }}>{risco.risco}</div>
                  <div
                    style={{ color: "#94a3b8", fontSize: "12px", borderLeft: "1px solid #334155", paddingLeft: "12px" }}
                  >
                    <strong style={{ color: "#38bdf8" }}>Mitigação:</strong> {risco.mitigacaoEngenharia}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Sub-Aba: 2. EAP (Estrutura Analítica de Projeto) */}
      {subAba === "eap" && (
        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "22px",
            overflowX: "auto",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, fontSize: "16px", color: "#fff", fontWeight: 700 }}>
              EAP Analítica da Torre ({orcamento.eap.length} Macro-Etapas NBR 12.721)
            </h3>
            <span style={{ color: "#94a3b8", fontSize: "12px" }}>
              Total Orçado:{" "}
              <strong style={{ color: "#E0531A" }}>
                {formatarMoeda(orcamento.financeiro.custoDiretoTotalCentavos)}
              </strong>
            </span>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", color: "#fff" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #475569", color: "#94a3b8", textAlign: "left" }}>
                <th style={{ padding: "10px" }}>Item</th>
                <th style={{ padding: "10px" }}>Macro-Etapa Construtiva</th>
                <th style={{ padding: "10px", textAlign: "right" }}>% Obra</th>
                <th style={{ padding: "10px", textAlign: "right" }}>Valor Custo Direto</th>
                <th style={{ padding: "10px", textAlign: "center" }}>Período</th>
                <th style={{ padding: "10px" }}>Insumos Críticos</th>
              </tr>
            </thead>
            <tbody>
              {orcamento.eap.map((item) => (
                <tr key={item.codigoEap} style={{ borderBottom: "1px solid #334155" }}>
                  <td style={{ padding: "12px 10px", fontWeight: 700, color: "#E0531A" }}>{item.codigoEap}</td>
                  <td style={{ padding: "12px 10px" }}>
                    <div style={{ fontWeight: 600 }}>{item.macroEtapa}</div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>{item.descricao}</div>
                  </td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontWeight: 700, color: "#38bdf8" }}>
                    {item.percentualObra}%
                  </td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontWeight: 700 }}>
                    {formatarMoeda(item.custoDiretoCentavos)}
                  </td>
                  <td style={{ padding: "12px 10px", textAlign: "center", color: "#cbd5e1", fontSize: "12px" }}>
                    Mês {item.prazoInicioMes} a {item.prazoFimMes}
                  </td>
                  <td style={{ padding: "12px 10px" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                      {item.insumosCriticos.map((ins, i) => (
                        <span
                          key={i}
                          style={{
                            backgroundColor: "#0F172A",
                            color: "#fdba74",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            border: "1px solid #475569",
                          }}
                        >
                          {ins}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Conteúdo da Sub-Aba: 3. Curva ABC & Compras Diretas */}
      {subAba === "curvaAbc" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Card Estratégia de Compras Diretas */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px 0",
                color: "#10b981",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Truck size={18} /> Estratégia de Compras Diretas de Usina Homologada
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
              {parecerIa.estrategiaComprasDiretas.map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: "#0F172A",
                    border: "1px solid #334155",
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#fff", marginBottom: "4px" }}>
                    {c.insumo}
                  </div>
                  <div style={{ fontSize: "12px", color: "#38bdf8", marginBottom: "8px" }}>
                    Usina: <strong>{c.fabricanteHomologado}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                    <span>
                      Economia vs Varejo:{" "}
                      <strong style={{ color: "#10b981" }}>+{c.economiaEsperadaVsVarejoPct}%</strong>
                    </span>
                    <span>
                      Lead-Time: <strong style={{ color: "#fdba74" }}>{c.prazoLeadTimeSemanas} sem.</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabela Curva ABC */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
              overflowX: "auto",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", color: "#fff", fontWeight: 700 }}>
              Curva ABC Paramétrica de Insumos da Torre (Classes A, B e C)
            </h3>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", color: "#fff" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #475569", color: "#94a3b8", textAlign: "left" }}>
                  <th style={{ padding: "10px" }}>Rank</th>
                  <th style={{ padding: "10px" }}>Classe</th>
                  <th style={{ padding: "10px" }}>Insumo / Especificação</th>
                  <th style={{ padding: "10px", textAlign: "right" }}>Quantidade</th>
                  <th style={{ padding: "10px", textAlign: "right" }}>Valor Total</th>
                  <th style={{ padding: "10px", textAlign: "right" }}>% Total</th>
                  <th style={{ padding: "10px", textAlign: "right" }}>% Acumulado</th>
                  <th style={{ padding: "10px" }}>Fabricante Homologado</th>
                </tr>
              </thead>
              <tbody>
                {orcamento.curvaAbcInsumos.map((it) => (
                  <tr key={it.ranking} style={{ borderBottom: "1px solid #334155" }}>
                    <td style={{ padding: "10px", fontWeight: 700 }}>#{it.ranking}</td>
                    <td style={{ padding: "10px" }}>
                      <span
                        style={{
                          backgroundColor: it.classe === "A" ? "#dc2626" : it.classe === "B" ? "#f59e0b" : "#3b82f6",
                          color: "#fff",
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: "4px",
                        }}
                      >
                        {it.classe}
                      </span>
                    </td>
                    <td style={{ padding: "10px" }}>
                      <div style={{ fontWeight: 600 }}>{it.descricao}</div>
                      <div style={{ fontSize: "11px", color: "#94a3b8" }}>{it.codigoSinapiOuMercado}</div>
                    </td>
                    <td style={{ padding: "10px", textAlign: "right", color: "#cbd5e1" }}>
                      {formatarNumero(it.quantidade)} {it.unidade}
                    </td>
                    <td style={{ padding: "10px", textAlign: "right", fontWeight: 700, color: "#E0531A" }}>
                      {formatarMoeda(it.valorTotalCentavos)}
                    </td>
                    <td style={{ padding: "10px", textAlign: "right", fontWeight: 600 }}>{it.percentualDoTotal}%</td>
                    <td style={{ padding: "10px", textAlign: "right", color: "#94a3b8" }}>{it.percentualAcumulado}%</td>
                    <td style={{ padding: "10px", color: "#38bdf8", fontSize: "12px" }}>
                      {it.fabricanteHomologadoRecomendado}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Conteúdo da Sub-Aba: 4. Dimensionamento Estrutural & Instalações */}
      {subAba === "engenharia" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "20px" }}>
          {/* Estrutura */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px 0",
                color: "#E0531A",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Building size={18} /> Dimensionamento Estrutural (NBR 6118 / NBR 6122)
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Tipo de Fundação:</span>
                <strong style={{ color: "#fff", textAlign: "right", maxWidth: "60%" }}>
                  {orcamento.engenharia.estrutural.tipoFundacaoIndicada}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Contenção de Subsolo:</span>
                <strong style={{ color: "#fff", textAlign: "right", maxWidth: "60%" }}>
                  {orcamento.engenharia.estrutural.tipoContencaoSubsoloIndicada}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Resistência Concreto (fck):</span>
                <strong style={{ color: "#38bdf8" }}>{orcamento.engenharia.estrutural.fckConcretoRecomendado}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Volume de Concreto Superestrutura:</span>
                <strong style={{ color: "#fff" }}>
                  {formatarNumero(orcamento.engenharia.estrutural.volumeConcretoSuperestruturaM3)} m³
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Volume de Concreto Fundações:</span>
                <strong style={{ color: "#fff" }}>
                  {formatarNumero(orcamento.engenharia.estrutural.volumeConcretoFundacoesM3)} m³
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Consumo de Aço CA-50:</span>
                <strong style={{ color: "#10b981" }}>
                  {formatarNumero(orcamento.engenharia.estrutural.pesoAcoCa50Toneladas, 1)} toneladas
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Cordoalhas Protendidas CP-190:</span>
                <strong style={{ color: "#10b981" }}>
                  {formatarNumero(orcamento.engenharia.estrutural.pesoCordoalhasProtensaoToneladas, 1)} toneladas
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#94a3b8" }}>Área de Fôrmas:</span>
                <strong style={{ color: "#fff" }}>
                  {formatarNumero(orcamento.engenharia.estrutural.areaFormasM2)} m²
                </strong>
              </div>
            </div>
          </div>

          {/* Instalações e Circulação Vertical */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "22px",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px 0",
                color: "#38bdf8",
                fontSize: "15px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Gauge size={18} /> Instalações Prediais & Circulação Vertical
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Elevadores de Passageiros:</span>
                <strong style={{ color: "#fff" }}>
                  {orcamento.engenharia.instalacoes.numeroElevadores} cabines (
                  {orcamento.engenharia.instalacoes.velocidadeElevadoresMs} m/s)
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Tecnologia de Tração:</span>
                <strong style={{ color: "#38bdf8", fontSize: "12px" }}>Gearless Síncrona c/ Regeneração VVVF</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Pressurização de Escadas (NBR 14880):</span>
                <strong
                  style={{ color: orcamento.engenharia.instalacoes.pressurizacaoEscadaExigida ? "#10b981" : "#94a3b8" }}
                >
                  {orcamento.engenharia.instalacoes.pressurizacaoEscadaExigida
                    ? `Sim (${formatarNumero(orcamento.engenharia.instalacoes.vazaoVeraoPressurizacaoM3h || 0)} m³/h)`
                    : "Não exigida"}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Grupo Gerador de Emergência:</span>
                <strong style={{ color: "#fdba74" }}>
                  {orcamento.engenharia.instalacoes.potenciaGeradorEmergenciakVa} kVA cabinado c/ QTA
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Prumada Elétrica Principal:</span>
                <strong style={{ color: "#fff" }}>{orcamento.engenharia.instalacoes.tipoBarramentoEletrico}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #334155",
                  paddingBottom: "8px",
                }}
              >
                <span style={{ color: "#94a3b8" }}>Reserva Técnica de Incêndio (RTI):</span>
                <strong style={{ color: "#f87171" }}>
                  {formatarNumero(orcamento.engenharia.instalacoes.reservaTecnicaIncendioRtiLitros)} litros
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#94a3b8" }}>Rede de Sprinklers:</span>
                <strong style={{ color: "#fff" }}>
                  {formatarNumero(orcamento.engenharia.instalacoes.numeroBicosSprinklers)} bicos ampolas 68°C
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Sub-Aba: 5. Ciclo de Lajes & Cronograma */}
      {subAba === "cronograma" && (
        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "22px",
            overflowX: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", color: "#fff", fontWeight: 700 }}>
                Ciclo de Lajes & Desembolso Físico-Financeiro
              </h3>
              <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "12px" }}>
                Ritmo Estrutural: <strong>{orcamento.cicloLajes.diasPorLajeCiclo} dias úteis por pavimento tipo</strong>{" "}
                | Escoramento: {orcamento.cicloLajes.metodoEscoramento}
              </p>
            </div>
            <div style={{ color: "#fdba74", fontSize: "13px", fontWeight: 700 }}>
              Duração Total Estimada: {orcamento.cronograma.length} meses
            </div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", color: "#fff" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #475569", color: "#94a3b8", textAlign: "left" }}>
                <th style={{ padding: "10px" }}>Mês</th>
                <th style={{ padding: "10px" }}>Atividades Principais da Fase</th>
                <th style={{ padding: "10px", textAlign: "right" }}>% Físico Mês</th>
                <th style={{ padding: "10px", textAlign: "right" }}>% Físico Acumulado</th>
                <th style={{ padding: "10px", textAlign: "right" }}>Desembolso Mês</th>
                <th style={{ padding: "10px", textAlign: "right" }}>Desembolso Acumulado</th>
              </tr>
            </thead>
            <tbody>
              {orcamento.cronograma.map((m) => (
                <tr key={m.mes} style={{ borderBottom: "1px solid #334155" }}>
                  <td style={{ padding: "10px", fontWeight: 700, color: "#E0531A" }}>Mês {m.mes}</td>
                  <td style={{ padding: "10px" }}>
                    <div style={{ fontSize: "12px", color: "#e2e8f0" }}>{m.atividadesPrincipais.join(" · ")}</div>
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", color: "#38bdf8" }}>
                    {m.percentualFisicoPrevistoMes}%
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", fontWeight: 700 }}>
                    {m.percentualFisicoAcumulado}%
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", color: "#cbd5e1" }}>
                    {formatarMoeda(m.desembolsoFinanceiroCentavosMes)}
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", fontWeight: 700, color: "#10b981" }}>
                    {formatarMoeda(m.desembolsoFinanceiroAcumuladoCentavos)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Conteúdo da Sub-Aba: 6. Memorial Descritivo */}
      {subAba === "memorial" && (
        <div
          style={{
            backgroundColor: "#1E293B",
            border: "1px solid #334155",
            borderRadius: "14px",
            padding: "24px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, fontSize: "16px", color: "#fff", fontWeight: 700 }}>
              Memorial Descritivo Executivo para Registro de Incorporação (Lei 4.591/64)
            </h3>
            <button
              type="button"
              onClick={copiarMemorial}
              style={{
                backgroundColor: copiadoMemorial ? "#10b981" : "#E0531A",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              {copiadoMemorial ? <CheckCircle2 size={15} /> : <Copy size={15} />}
              {copiadoMemorial ? "Memorial Copiado!" : "Copiar Memorial"}
            </button>
          </div>

          <pre
            style={{
              backgroundColor: "#0F172A",
              border: "1px solid #334155",
              borderRadius: "10px",
              padding: "20px",
              color: "#e2e8f0",
              fontSize: "12px",
              lineHeight: "1.6",
              whiteSpace: "pre-wrap",
              fontFamily: "monospace",
              maxHeight: "550px",
              overflowY: "auto",
            }}
          >
            {parecerIa.memorialDescritivoSintetico}
          </pre>
        </div>
      )}
    </div>
  );
}
