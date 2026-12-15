import { Sliders } from "lucide-react";
import {
  type CalculosAreas,
  type CalculosCustos,
  fmtMoeda,
  fmtMoedaInt,
  fmtNumero,
  TIPOLOGIAS_PREDIAIS,
  type TipologiaPredial,
} from "./tipos-prediais";

interface PropsAbaOrcamento {
  tipologia: TipologiaPredial;
  onMudarTipologia: (id: string) => void;
  numPavimentos: number;
  setNumPavimentos: (n: number) => void;
  numSubsolos: number;
  setNumSubsolos: (n: number) => void;
  areaPavimento: number;
  setAreaPavimento: (n: number) => void;
  unidadesPorAndar: number;
  setUnidadesPorAndar: (n: number) => void;
  numElevadores: number;
  setNumElevadores: (n: number) => void;
  padraoAcabamento: "normal" | "alto" | "luxo";
  setPadraoAcabamento: (p: "normal" | "alto" | "luxo") => void;
  // Opcionais
  incluirProtensao: boolean;
  setIncluirProtensao: (v: boolean) => void;
  incluirPeleVidro: boolean;
  setIncluirPeleVidro: (v: boolean) => void;
  incluirSubestacao: boolean;
  setIncluirSubestacao: (v: boolean) => void;
  incluirVrf: boolean;
  setIncluirVrf: (v: boolean) => void;
  incluirLazerRooftop: boolean;
  setIncluirLazerRooftop: (v: boolean) => void;
  incluirAutomacaoPredial: boolean;
  setIncluirAutomacaoPredial: (v: boolean) => void;
  // Resultados calculados
  areas: CalculosAreas;
  custos: CalculosCustos;
}

export function AbaOrcamentoParametrico({
  tipologia,
  onMudarTipologia,
  numPavimentos,
  setNumPavimentos,
  numSubsolos,
  setNumSubsolos,
  areaPavimento,
  setAreaPavimento,
  unidadesPorAndar,
  setUnidadesPorAndar,
  numElevadores,
  setNumElevadores,
  padraoAcabamento,
  setPadraoAcabamento,
  incluirProtensao,
  setIncluirProtensao,
  incluirPeleVidro,
  setIncluirPeleVidro,
  incluirSubestacao,
  setIncluirSubestacao,
  incluirVrf,
  setIncluirVrf,
  incluirLazerRooftop,
  setIncluirLazerRooftop,
  incluirAutomacaoPredial,
  setIncluirAutomacaoPredial,
  areas,
  custos,
}: PropsAbaOrcamento) {
  // Itens da composição NBR 12721
  const subsistemas = [
    { nome: "1. Fundações Profundas & Contenções de Subsolo", valor: custos.fundacoes, norma: "NBR 6122" },
    {
      nome: "2. Supraestrutura de Concreto Armado & Lajes Protendidas",
      valor: custos.estrutura,
      norma: "NBR 6118",
    },
    {
      nome: "3. Alvenarias, Vedações Verticais & Divisórias Drywall",
      valor: custos.vedacoesDrywall,
      norma: "NBR 15575",
    },
    { nome: "4. Fachadas, Esquadrias Nobres & Pele de Vidro", valor: custos.fachada, norma: "NBR 10821" },
    {
      nome: "5. Instalações Hidrossanitárias, Gás & Atenuação Acústica",
      valor: custos.hidrossanitarias,
      norma: "NBR 5626",
    },
    {
      nome: "6. Instalações Elétricas, Subestação Abrigada & Gerador",
      valor: custos.eletricaSubestacao,
      norma: "NBR 5410",
    },
    { nome: "7. Prevenção e Combate a Incêndio (SPCIP & Sprinklers)", valor: custos.incendioSpcip, norma: "IT-CBMMT" },
    { nome: "8. Climatização Central VRF & Exaustão de Garagens", valor: custos.climatizacao, norma: "NBR 16401" },
    { nome: "9. Transporte Vertical (Elevadores Gearless MRL)", valor: custos.transporteVertical, norma: "NBR 16858" },
    {
      nome: "10. Automação Predial (BMS), Controle de Acesso & CFTV",
      valor: custos.automacaoSeguranca,
      norma: "NBR 16280",
    },
    {
      nome: "11. Revestimentos Nobres, Áreas Comuns & Rooftop Lounge",
      valor: custos.acabamentosLazer,
      norma: "NBR 12721",
    },
    {
      nome: "12. Administração Local de Obra, Canteiro & Engenharia",
      valor: custos.administracaoObra,
      norma: "IBRAOP",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. SELETOR DE TIPOLOGIAS PREDIAIS NBR 12721 */}
      <details className="engpred-projetos" open={false}>
        <summary style={{ cursor: "pointer", fontSize: "13px", fontWeight: 700, color: "#334155", padding: "6px 0" }}>
          Projetos-padrão & obras reais · {tipologia.codigo} · CUB-MT R${" "}
          {tipologia.cubBaseM2.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m²{" "}
          <span style={{ fontWeight: 500, color: "#64748b" }}>(mostrar/ocultar)</span>
        </summary>
        <div style={{ paddingTop: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div />
            <span
              style={{
                fontSize: "11px",
                background: "#f1f5f9",
                color: "#334155",
                padding: "4px 10px",
                borderRadius: "6px",
                fontWeight: 700,
              }}
            >
              CUB Sinduscon-MT: R$ {tipologia.cubBaseM2.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m²
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "12px",
            }}
          >
            {TIPOLOGIAS_PREDIAIS.map((t) => {
              const ativo = t.id === tipologia.id;
              const ehReal = t.obraVinculadaId !== undefined;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onMudarTipologia(t.id)}
                  style={{
                    background: ativo ? "#fff7ed" : "#ffffff",
                    border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    textAlign: "left",
                    cursor: "pointer",
                    boxShadow: ativo ? "0 4px 14px rgba(224, 83, 26, 0.12)" : "0 1px 3px rgba(0,0,0,0.02)",
                    transition: "all 0.15s ease",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <span
                          style={{
                            background: ativo ? "#E0531A" : "#0f172a",
                            color: "#ffffff",
                            fontSize: "10px",
                            fontWeight: 800,
                            padding: "2px 7px",
                            borderRadius: "4px",
                          }}
                        >
                          {t.codigo}
                        </span>
                        {ehReal && (
                          <span
                            style={{
                              background: "#dcfce7",
                              color: "#15803d",
                              fontSize: "10px",
                              fontWeight: 700,
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            Obra Real MT
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#059669" }}>
                        R$ {t.cubBaseM2.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}/m²
                      </span>
                    </div>

                    <h4 style={{ margin: "10px 0 2px 0", fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                      {t.nome}
                    </h4>
                    <span style={{ fontSize: "11px", color: "#E0531A", fontWeight: 600 }}>{t.subtitulo}</span>
                    <p
                      style={{
                        margin: "8px 0 0 0",
                        fontSize: "11.5px",
                        color: "#64748b",
                        lineHeight: 1.4,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {t.descricao}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      marginTop: "10px",
                      paddingTop: "8px",
                      borderTop: "1px solid #f1f5f9",
                      fontSize: "11px",
                      color: "#475569",
                    }}
                  >
                    <span>
                      <strong>{t.pavimentosPadrao}</strong> pav.
                    </span>
                    <span>·</span>
                    <span>
                      <strong>{t.subsolosPadrao}</strong> sub.
                    </span>
                    <span>·</span>
                    <span>
                      <strong>{t.areaPavimentoPadrao}</strong> m²/andar
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </details>

      {/* 2. GRID DE CONTROLE E RESULTADOS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "360px 1fr",
          gap: "24px",
          alignItems: "flex-start",
        }}
      >
        {/* COLUNA ESQUERDA: PARÂMETROS CONSTRUTIVOS INTERATIVOS */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              paddingBottom: "12px",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: "14px",
                fontWeight: 800,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Sliders size={16} color="#E0531A" /> Parâmetros de Projeto
            </h3>
            <span style={{ fontSize: "11px", color: "#64748b" }}>Cálculo NBR 12721</span>
          </div>

          {/* Pavimentos */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
              <span style={{ color: "#334155" }}>Pavimentos Totais (Acima do Solo):</span>
              <span style={{ color: "#E0531A" }}>{numPavimentos} pav.</span>
            </div>
            <input
              type="range"
              min={4}
              max={36}
              value={numPavimentos}
              onChange={(e) => setNumPavimentos(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#E0531A", marginTop: "4px" }}
            />
          </div>

          {/* Subsolos */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
              <span style={{ color: "#334155" }}>Subsolos de Garagem:</span>
              <span style={{ color: "#0284c7" }}>{numSubsolos} subsolos</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              value={numSubsolos}
              onChange={(e) => setNumSubsolos(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#0284c7", marginTop: "4px" }}
            />
          </div>

          {/* Área da Laje Tipo */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
              <span style={{ color: "#334155" }}>Área da Laje Tipo (m²):</span>
              <span style={{ color: "#0f172a" }}>{areaPavimento} m²</span>
            </div>
            <input
              type="range"
              min={200}
              max={1200}
              step={20}
              value={areaPavimento}
              onChange={(e) => setAreaPavimento(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#E0531A", marginTop: "4px" }}
            />
          </div>

          {/* Unidades por Andar */}
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
              <span style={{ color: "#334155" }}>Apartamentos / Salas por Andar:</span>
              <span style={{ color: "#0f172a" }}>{unidadesPorAndar} unidades</span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              value={unidadesPorAndar}
              onChange={(e) => setUnidadesPorAndar(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#E0531A", marginTop: "4px" }}
            />
          </div>

          {/* Elevadores */}
          <div style={{ marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
              <span style={{ color: "#334155" }}>Elevadores Gearless MRL:</span>
              <span style={{ color: "#E0531A" }}>{numElevadores} cabines</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              value={numElevadores}
              onChange={(e) => setNumElevadores(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#E0531A", marginTop: "4px" }}
            />
          </div>

          {/* Padrão de Acabamento NBR 12721 */}
          <div style={{ marginBottom: "18px" }}>
            <label
              style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}
            >
              Padrão de Acabamento (Multiplicador CUB):
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
              {(["normal", "alto", "luxo"] as const).map((p) => {
                const ativo = padraoAcabamento === p;
                const nomes = { normal: "Normal (0.92)", alto: "Alto (1.05)", luxo: "Luxo (1.25)" };
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPadraoAcabamento(p)}
                    style={{
                      padding: "7px 4px",
                      borderRadius: "6px",
                      border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: ativo ? "#fff7ed" : "#f8fafc",
                      color: ativo ? "#E0531A" : "#475569",
                      fontSize: "11px",
                      fontWeight: ativo ? 800 : 600,
                      cursor: "pointer",
                    }}
                  >
                    {nomes[p]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles Tecnológicos */}
          <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "14px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                display: "block",
                marginBottom: "8px",
              }}
            >
              Tecnologias & Industrialização:
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
              {[
                { label: "Lajes Maciças Protendidas", state: incluirProtensao, set: setIncluirProtensao },
                { label: "Pele de Vidro / Structural Glazing", state: incluirPeleVidro, set: setIncluirPeleVidro },
                { label: "Subestação Abrigada 500kVA", state: incluirSubestacao, set: setIncluirSubestacao },
                { label: "Climatização Central VRF", state: incluirVrf, set: setIncluirVrf },
                { label: "Rooftop Gourmet com Piscina", state: incluirLazerRooftop, set: setIncluirLazerRooftop },
                {
                  label: "Automação Predial BMS & CFTV",
                  state: incluirAutomacaoPredial,
                  set: setIncluirAutomacaoPredial,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    cursor: "pointer",
                    color: opt.state ? "#0f172a" : "#64748b",
                    fontWeight: opt.state ? 600 : 400,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={opt.state}
                    onChange={(e) => opt.set(e.target.checked)}
                    style={{ accentColor: "#E0531A" }}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: KPIs CONSOLIDADOS E TABELA ANALÍTICA */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* CARDS DE KPIS REAIS (SEM MULTIPLICAÇÃO POR 100!) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "12px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #fed7aa",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 2px 6px rgba(224, 83, 26, 0.05)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#c2410c", textTransform: "uppercase" }}>
                Custo Total da Obra
              </span>
              <div style={{ fontSize: "22px", fontWeight: 900, color: "#9a3412", marginTop: "4px" }}>
                {fmtMoedaInt(custos.custoTotalObra)}
              </div>
              <small style={{ color: "#7c2d12", fontSize: "11.5px", fontWeight: 600 }}>
                {fmtMoeda(custos.custoM2Construido)} / m² construído
              </small>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #a7f3d0",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 2px 6px rgba(16, 185, 129, 0.05)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#047857", textTransform: "uppercase" }}>
                VGV Estimado da Torre
              </span>
              <div style={{ fontSize: "22px", fontWeight: 900, color: "#065f46", marginTop: "4px" }}>
                {fmtMoedaInt(custos.vgvProjetado)}
              </div>
              <small style={{ color: "#047857", fontSize: "11.5px", fontWeight: 600 }}>
                Margem Bruta: {fmtMoedaInt(custos.margemBrutaEstimada)} ({custos.margemBrutaPercentual.toFixed(1)}%)
              </small>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #bfdbfe",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 2px 6px rgba(37, 99, 235, 0.05)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#1d4ed8", textTransform: "uppercase" }}>
                Área Total Construída
              </span>
              <div style={{ fontSize: "22px", fontWeight: 900, color: "#1e3a8a", marginTop: "4px" }}>
                {fmtNumero(areas.areaConstruidaTotal)} m²
              </div>
              <small style={{ color: "#1e40af", fontSize: "11.5px", fontWeight: 600 }}>
                {fmtNumero(areas.areaEquivalenteNbr12721)} m² equiv. (Coef. {areas.coeficienteEquivalencia})
              </small>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 2px 6px rgba(0, 0, 0, 0.02)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
                Insumos Estruturais
              </span>
              <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
                {fmtNumero(areas.volumeConcretoM3)} m³ · {fmtNumero(areas.pesoAcoTon, 1)} ton
              </div>
              <small style={{ color: "#64748b", fontSize: "11.5px" }}>
                Taxa: {tipologia.taxaAcoKgM3} kg aço/m³ concreto
              </small>
            </div>
          </div>

          {/* TABELA ANALÍTICA DOS 12 SUBSISTEMAS DA NBR 12721 */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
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
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>
                  Matriz de Custos por Subsistema da Torre (ABNT NBR 12721)
                </strong>
                <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                  Composições de referência SINAPI-MT e CUB/Sinduscon-MT
                </span>
              </div>
              <span
                style={{
                  fontSize: "11px",
                  background: "#0f172a",
                  color: "#ffffff",
                  padding: "3px 8px",
                  borderRadius: "4px",
                  fontWeight: 700,
                }}
              >
                12 Subsistemas
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "9px 16px" }}>Subsistema Construtivo</th>
                    <th style={{ padding: "9px 16px" }}>Norma</th>
                    <th style={{ padding: "9px 16px", textAlign: "center" }}>%</th>
                    <th style={{ padding: "9px 16px", textAlign: "right" }}>Custo Total (R$)</th>
                    <th style={{ padding: "9px 16px", textAlign: "right" }}>R$ / m² Const.</th>
                  </tr>
                </thead>
                <tbody>
                  {subsistemas.map((item, idx) => {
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
                        <td style={{ padding: "9px 16px", fontWeight: 600, color: "#1e293b" }}>{item.nome}</td>
                        <td style={{ padding: "9px 16px", color: "#64748b", fontSize: "11.5px" }}>{item.norma}</td>
                        <td style={{ padding: "9px 16px", textAlign: "center", color: "#334155", fontWeight: 700 }}>
                          {perc.toFixed(1)}%
                        </td>
                        <td
                          style={{
                            padding: "9px 16px",
                            textAlign: "right",
                            fontFamily: "monospace",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          {fmtMoeda(item.valor)}
                        </td>
                        <td
                          style={{
                            padding: "9px 16px",
                            textAlign: "right",
                            color: "#64748b",
                            fontFamily: "monospace",
                          }}
                        >
                          {fmtMoeda(porM2)}/m²
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ background: "#f8fafc", borderTop: "2px solid #cbd5e1", fontWeight: 800 }}>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#0f172a" }}>
                      TOTAL DO CUSTO DIRETO DA TORRE
                    </td>
                    <td style={{ padding: "12px 16px", color: "#64748b", fontSize: "11.5px" }}>NBR 12721</td>
                    <td style={{ padding: "12px 16px", textAlign: "center", color: "#059669" }}>100%</td>
                    <td
                      style={{
                        padding: "12px 16px",
                        textAlign: "right",
                        fontSize: "14px",
                        color: "#E0531A",
                        fontFamily: "monospace",
                      }}
                    >
                      {fmtMoeda(custos.custoTotalObra)}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        textAlign: "right",
                        fontSize: "13px",
                        color: "#0f172a",
                        fontFamily: "monospace",
                      }}
                    >
                      {fmtMoeda(custos.custoM2Construido)}/m²
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AbaOrcamentoParametrico;
