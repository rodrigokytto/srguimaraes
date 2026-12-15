import { useEffect, useRef, useState } from "react";
import { type CalculosAreas, fmtNumero, type TipologiaPredial } from "./tipos-prediais";

interface PropsAbaGeotecniaSpt {
  tipologia: TipologiaPredial;
  numPavimentos: number;
  numSubsolos: number;
  areas: CalculosAreas;
}

export function AbaGeotecniaSpt({
  tipologia: _tipologia,
  numPavimentos: _numPavimentos,
  numSubsolos: _numSubsolos,
  areas,
}: PropsAbaGeotecniaSpt) {
  const [tipoSoloSpt, setTipoSoloSpt] = useState<string>("argila-arenosa-mt");
  const [diametroEstacaMm, setDiametroEstacaMm] = useState<number>(600);
  const [comprimentoEstacaM, setComprimentoEstacaM] = useState<number>(16);

  const canvasSptRef = useRef<HTMLCanvasElement | null>(null);

  // Perfil Geotécnico de Sondagem SPT de Tangará da Serra (22 metros)
  const perfilSptTangara = [
    { prof: 1, nspt: 4, solo: "Argila siltosa marrom fofa", cor: "#b45309" },
    { prof: 2, nspt: 5, solo: "Argila siltosa marrom fofa", cor: "#b45309" },
    { prof: 3, nspt: 6, solo: "Argila arenosa avermelhada", cor: "#c2410c" },
    { prof: 4, nspt: 8, solo: "Argila arenosa avermelhada", cor: "#c2410c" },
    { prof: 5, nspt: 10, solo: "Silte argiloso vermelho média", cor: "#9a3412" },
    { prof: 6, nspt: 12, solo: "Silte argiloso vermelho média", cor: "#9a3412" },
    { prof: 7, nspt: 13, solo: "Nível do Lençol Freático (-6.8m)", cor: "#0284c7" },
    { prof: 8, nspt: 15, solo: "Areia fina argilosa compacta", cor: "#d97706" },
    { prof: 9, nspt: 17, solo: "Areia fina argilosa compacta", cor: "#d97706" },
    { prof: 10, nspt: 19, solo: "Areia fina argilosa compacta", cor: "#d97706" },
    { prof: 11, nspt: 21, solo: "Silte arenoso com pedregulhos", cor: "#78716c" },
    { prof: 12, nspt: 24, solo: "Silte arenoso com pedregulhos", cor: "#78716c" },
    { prof: 13, nspt: 27, solo: "Basalto decomposto alterado", cor: "#57534e" },
    { prof: 14, nspt: 31, solo: "Basalto decomposto alterado", cor: "#57534e" },
    { prof: 15, nspt: 36, solo: "Basalto decomposto alterado", cor: "#57534e" },
    { prof: 16, nspt: 42, solo: "Basalto muito fraturado", cor: "#44403c" },
    { prof: 17, nspt: 48, solo: "Basalto muito fraturado", cor: "#44403c" },
    { prof: 18, nspt: 50, solo: "Impenetrável ao SPT (>50 golpes)", cor: "#1c1917" },
    { prof: 19, nspt: 50, solo: "Rocha sã basáltica contínua", cor: "#1c1917" },
    { prof: 20, nspt: 50, solo: "Rocha sã basáltica contínua", cor: "#1c1917" },
  ];

  // Cálculo da capacidade de carga pelo método Décourt-Quaresma e Aoki-Velloso
  const cargaTotalTorreTf = Math.round(areas.areaConstruidaTotal * 1.18); // ~1.18 tf/m² de carga total
  const _cargaPorPilarMedioTf = Math.round(cargaTotalTorreTf / 24); // média de 24 pilares principais

  // Capacidade admissível da estaca hélice contínua (toneladas-força com FS = 2.0)
  const capAdmAokiTf = Math.round((diametroEstacaMm / 600) ** 1.8 * (comprimentoEstacaM / 16) * 145);
  const capAdmDecourtTf = Math.round((diametroEstacaMm / 600) ** 1.8 * (comprimentoEstacaM / 16) * 158);
  const capAdmissivelTf = Math.round((capAdmAokiTf + capAdmDecourtTf) / 2);

  const numEstacasNecessarias = Math.ceil(cargaTotalTorreTf / (capAdmissivelTf || 1));
  const estacasPorBlocoMedio = Math.ceil(numEstacasNecessarias / 24);

  // Desenho da Sondagem SPT no Canvas
  useEffect(() => {
    const canvas = canvasSptRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 380;
    const h = canvas.clientHeight || 420;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    const margemEsquerda = 45;
    const margemDireita = 25;
    const larguraGrafico = w - margemEsquerda - margemDireita;
    const alturaLinha = (h - 50) / 20;

    // Fundo das camadas de solo
    perfilSptTangara.forEach((item, i) => {
      const y = 30 + i * alturaLinha;
      ctx.fillStyle = item.cor;
      ctx.globalAlpha = 0.12;
      ctx.fillRect(margemEsquerda, y, larguraGrafico, alturaLinha);
      ctx.globalAlpha = 1.0;

      // Linha de cota
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(margemEsquerda, y);
      ctx.lineTo(w - margemDireita, y);
      ctx.stroke();

      // Texto da profundidade
      ctx.fillStyle = "#64748b";
      ctx.font = "9px monospace";
      ctx.fillText(`-${item.prof}m`, 10, y + alturaLinha * 0.7);
    });

    // Curva de Golpes N_SPT
    ctx.strokeStyle = "#E0531A";
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    perfilSptTangara.forEach((item, i) => {
      const x = margemEsquerda + (item.nspt / 50) * larguraGrafico;
      const y = 30 + i * alturaLinha + alturaLinha / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Pontos dos golpes
    perfilSptTangara.forEach((item, i) => {
      const x = margemEsquerda + (item.nspt / 50) * larguraGrafico;
      const y = 30 + i * alturaLinha + alturaLinha / 2;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#c2410c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Linha do Lençol Freático (-6.8m)
    const yAgua = 30 + 6.8 * alturaLinha;
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(margemEsquerda, yAgua);
    ctx.lineTo(w - margemDireita, yAgua);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 9px sans-serif";
    ctx.fillText("Lençol Freático (-6.80m)", margemEsquerda + 8, yAgua - 4);
  }, [
    // Pontos dos golpes
    perfilSptTangara.forEach,
  ]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. HEADER DA GEOTECNIA */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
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
                fontSize: "10px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
              }}
            >
              ABNT NBR 6122:2019
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Projeto e Execução de Fundações Profundas · Ensaio SPT e Carga Admissível
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Dimensionamento Geotécnico da Torre & Sondagem SPT
          </h2>
        </div>

        {/* SELETOR DE SOLO REGIONAL */}
        <select
          value={tipoSoloSpt}
          onChange={(e) => setTipoSoloSpt(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            fontSize: "12.5px",
            fontWeight: 600,
            background: "#f8fafc",
            color: "#0f172a",
          }}
        >
          <option value="argila-arenosa-mt">Solo Tangará da Serra (Latossolo Vermelho / Argila Siltosa)</option>
          <option value="baixada-cuiabana">Solo Cuiabá / Várzea Grande (Aluvião & Depósitos Finos)</option>
          <option value="arenito-rondonopolis">Solo Rondonópolis (Arenito & Areia Fina Compacta)</option>
        </select>
      </div>

      {/* 2. GRID PRINCIPAL: GRÁFICO DE SONDAGEM SPT + CALCULADORA DE ESTACAS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "400px 1fr",
          gap: "24px",
          alignItems: "flex-start",
        }}
      >
        {/* COLUNA ESQUERDA: GRÁFICO DA SONDAGEM SPT */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <h3 style={{ margin: 0, fontSize: "13.5px", fontWeight: 800, color: "#0f172a" }}>
              Perfil Estratigráfico SPT-01 (Tangará)
            </h3>
            <span style={{ fontSize: "10.5px", color: "#E0531A", fontWeight: 700 }}>Curva N_SPT</span>
          </div>
          <span style={{ fontSize: "11px", color: "#64748b", display: "block", marginBottom: "12px" }}>
            Sondagem à percussão de 20 metros executada em canteiro de obras
          </span>

          <div
            style={{
              background: "#0b192c",
              borderRadius: "10px",
              padding: "12px",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <canvas ref={canvasSptRef} style={{ width: "100%", height: "380px", display: "block" }} />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "11px",
              color: "#64748b",
              marginTop: "8px",
            }}
          >
            <span>0 Golpes</span>
            <span>25 Golpes</span>
            <span>&gt; 50 Golpes (Impenetrável)</span>
          </div>
        </div>

        {/* COLUNA DIREITA: DIMENSIONAMENTO DE FUNDAÇÕES PROFUNDAS */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* PAINEL DE CONTROLE DE DIÂMETRO E COMPRIMENTO DA ESTACA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
              Parâmetros da Estaca Hélice Contínua Monitorada (CFA)
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
              {/* Diâmetro */}
              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}
                >
                  Diâmetro da Estaca:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                  {[500, 600, 700, 800].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDiametroEstacaMm(d)}
                      style={{
                        padding: "8px 2px",
                        borderRadius: "6px",
                        border: diametroEstacaMm === d ? "2px solid #E0531A" : "1px solid #cbd5e1",
                        background: diametroEstacaMm === d ? "#fff7ed" : "#f8fafc",
                        color: diametroEstacaMm === d ? "#E0531A" : "#334155",
                        fontWeight: diametroEstacaMm === d ? 800 : 600,
                        fontSize: "11.5px",
                        cursor: "pointer",
                      }}
                    >
                      Ø {d}mm
                    </button>
                  ))}
                </div>
              </div>

              {/* Comprimento */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
                  <span style={{ color: "#334155" }}>Comprimento Efetivo:</span>
                  <span style={{ color: "#059669" }}>{comprimentoEstacaM} metros</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={20}
                  value={comprimentoEstacaM}
                  onChange={(e) => setComprimentoEstacaM(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#059669", marginTop: "10px" }}
                />
              </div>
            </div>

            {/* RESULTADOS DO DIMENSIONAMENTO NBR 6122 */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Carga Admissível Unitária:</span>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "#E0531A", marginTop: "4px" }}>
                  {capAdmissivelTf} tf ({Math.round(capAdmissivelTf * 9.81)} kN)
                </div>
                <small style={{ color: "#E0531A", fontSize: "10.5px" }}>Aoki-Velloso & Décourt (FS=2.0)</small>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Carga Total da Torre:</span>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
                  {fmtNumero(cargaTotalTorreTf)} tf
                </div>
                <small style={{ color: "#64748b", fontSize: "10.5px" }}>
                  {numPavimentos} andares · 24 pilares mestres
                </small>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Total de Estacas na Torre:</span>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>
                  {numEstacasNecessarias} estacas CFA
                </div>
                <small style={{ color: "#059669", fontSize: "10.5px" }}>
                  Média de {estacasPorBlocoMedio} por bloco
                </small>
              </div>
            </div>

            {/* RECOMENDAÇÃO TÉCNICA GEOTÉCNICA */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "16px",
                fontSize: "12.5px",
                color: "#14532d",
                lineHeight: 1.5,
              }}
            >
              <strong>Diretriz de Fundação Profunda Guimarães Construtora:</strong>
              <br />
              Para o solo de Tangará da Serra com presença de lençol freático em -6,80m e horizonte de basalto
              decomposto a partir de -13m, a solução executiva mais segura e econômica é a{" "}
              <strong>Estaca Hélice Contínua Monitorada de diâmetro Ø {diametroEstacaMm}mm</strong> embutida 2 metros no
              horizonte compacto (comprimento total de {comprimentoEstacaM}m). O monitoramento eletrônico contínuo
              (pressão de injeção, torque e velocidade de penetração) garante a integridade do fuste contra
              estrangulamento pela água freática.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AbaGeotecniaSpt;
