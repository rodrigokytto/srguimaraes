import { Printer } from "lucide-react";
import {
  type CalculosAreas,
  type CalculosCustos,
  type CalculosLinhaBalanco,
  fmtMoeda,
  fmtMoedaInt,
  fmtNumero,
  type TipologiaPredial,
} from "./tipos-prediais";

interface PropsAbaDossie {
  tipologia: TipologiaPredial;
  areas: CalculosAreas;
  custos: CalculosCustos;
  linhaBalanco: CalculosLinhaBalanco;
  diasPorLaje: number;
}

export function AbaDossieExecutivo({ tipologia, areas, custos, linhaBalanco, diasPorLaje }: PropsAbaDossie) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* BARRA SUPERIOR DE AÇÕES (NÃO APARECE NA IMPRESSÃO) */}
      <div
        className="no-print"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "16px 20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
            Dossiê Executivo da Torre · Padrão CEF / NBR 12721
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Relatório técnico oficial pronto para apresentação a investidores e comitê de crédito
          </span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          style={{
            background: "#0f172a",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            padding: "10px 20px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
          }}
        >
          <Printer size={16} /> Imprimir Laudo Oficial A4
        </button>
      </div>

      {/* DOCUMENTO TIMBRADO A4 OFICIAL (ESTILIZADO PARA IMPRESSÃO PERFEITA) */}
      <div
        id="dossie-imprimivel"
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "14px",
          padding: "36px 40px",
          boxShadow: "0 4px 18px rgba(0,0,0,0.05)",
          color: "#0f172a",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* CABEÇALHO CORPORATIVO TIMBRADO */}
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
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <img
              src="/marcas/guimaraes/simbolo.svg"
              alt="Guimarães Construtora"
              style={{ width: "46px", height: "46px" }}
            />
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: "20px",
                  fontWeight: 900,
                  color: "#0f172a",
                  letterSpacing: "0.03em",
                }}
              >
                GUIMARÃES CONSTRUTORA & INCORPORADORA
              </h1>
              <span style={{ fontSize: "11.5px", color: "#E0531A", fontWeight: 700, letterSpacing: "0.05em" }}>
                SOLIDEZ QUE CONSTRÓI · CONFIANÇA QUE REALIZA · CREA-MT
              </span>
            </div>
          </div>

          <div style={{ textAlign: "right", fontSize: "11px", color: "#475569", lineHeight: 1.4 }}>
            <strong>LAUDO TÉCNICO DE ENGENHARIA CIVIL</strong>
            <div>Enquadramento ABNT NBR 12721 & CUB-MT</div>
            <div>Dezembro / 2026 · Tangará da Serra - MT</div>
          </div>
        </div>

        {/* TÍTULO E EMENTA */}
        <div style={{ marginBottom: "20px" }}>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
            Ficha Cadastral e Estudo de Viabilidade: {tipologia.nome}
          </h2>
          <p style={{ margin: 0, fontSize: "12.5px", color: "#475569", lineHeight: 1.5 }}>
            Documento analítico elaborado em conformidade com as diretrizes da ABNT NBR 12721, índices oficiais do
            CUB/Sinduscon-MT e composições de custos SINAPI-MT. Destinado a investidores, conselho diretivo e análise de
            crédito imobiliário bancário (Caixa Econômica Federal / Plano Empresário).
          </p>
        </div>

        {/* QUADRO RESUMO EXECUTIVO (4 CARDS) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "12px",
            marginBottom: "24px",
          }}
        >
          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#64748b" }}>Área Construída Total:</span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
              {fmtNumero(areas.areaConstruidaTotal)} m²
            </div>
            <small style={{ color: "#64748b", fontSize: "10.5px" }}>
              Privativa: {fmtNumero(areas.areaPrivativaEstimada)} m²
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#c2410c" }}>Custo Direto da Obra:</span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#9a3412", marginTop: "2px" }}>
              {fmtMoedaInt(custos.custoTotalObra)}
            </div>
            <small style={{ color: "#7c2d12", fontSize: "10.5px" }}>
              {fmtMoeda(custos.custoM2Construido)} / m² const.
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#047857" }}>VGV Estimado da Torre:</span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#065f46", marginTop: "2px" }}>
              {fmtMoedaInt(custos.vgvProjetado)}
            </div>
            <small style={{ color: "#047857", fontSize: "10.5px" }}>
              Margem: {fmtMoedaInt(custos.margemBrutaEstimada)} ({custos.margemBrutaPercentual.toFixed(1)}%)
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#1d4ed8" }}>Prazo de Execução:</span>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#1e3a8a", marginTop: "2px" }}>
              {linhaBalanco.mesesEstimados} meses
            </div>
            <small style={{ color: "#1e3a8a", fontSize: "10.5px" }}>Ritmo Lean: {diasPorLaje}d/laje</small>
          </div>
        </div>

        {/* QUADRO I DA NBR 12721: DISCRIMINAÇÃO DE ÁREAS */}
        <div style={{ marginBottom: "24px" }}>
          <h3
            style={{
              margin: "0 0 8px 0",
              fontSize: "13px",
              fontWeight: 800,
              color: "#0f172a",
              textTransform: "uppercase",
            }}
          >
            Quadro I (ABNT NBR 12721) · Discriminação de Áreas da Edificação
          </h3>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11.5px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#334155" }}>
                <th style={{ padding: "6px 10px" }}>Compartimento / Pavimento</th>
                <th style={{ padding: "6px 10px", textAlign: "right" }}>Área Real (m²)</th>
                <th style={{ padding: "6px 10px", textAlign: "center" }}>Coef. Equivalência</th>
                <th style={{ padding: "6px 10px", textAlign: "right" }}>Área Equivalente (m²)</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "6px 10px" }}>Área Privativa das Unidades Residenciais</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace" }}>
                  {fmtNumero(areas.areaPrivativaEstimada)} m²
                </td>
                <td style={{ padding: "6px 10px", textAlign: "center" }}>1,00</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                  {fmtNumero(areas.areaPrivativaEstimada)} m²
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "6px 10px" }}>Subsolos de Garagem e Estacionamento Coberto</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace" }}>
                  {fmtNumero(areas.areaGaragens)} m²
                </td>
                <td style={{ padding: "6px 10px", textAlign: "center" }}>0,55</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                  {fmtNumero(areas.areaGaragens * 0.55)} m²
                </td>
              </tr>
              <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "6px 10px" }}>Térreo, Hall Social, Lazer Coberto e Circulação</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace" }}>
                  {fmtNumero(areas.areaComum - areas.areaGaragens)} m²
                </td>
                <td style={{ padding: "6px 10px", textAlign: "center" }}>0,75</td>
                <td style={{ padding: "6px 10px", textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                  {fmtNumero((areas.areaComum - areas.areaGaragens) * 0.75)} m²
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr style={{ background: "#f8fafc", fontWeight: 800, borderTop: "2px solid #cbd5e1" }}>
                <td style={{ padding: "8px 10px" }}>ÁREA TOTAL CONSTRUÍDA (NBR 12721)</td>
                <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace", color: "#E0531A" }}>
                  {fmtNumero(areas.areaConstruidaTotal)} m²
                </td>
                <td style={{ padding: "8px 10px", textAlign: "center" }}>{areas.coeficienteEquivalencia}</td>
                <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "monospace", color: "#059669" }}>
                  {fmtNumero(areas.areaEquivalenteNbr12721)} m²
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* ASSINATURA TÉCNICA E RESPONSABILIDADE */}
        <div
          style={{
            borderTop: "2px solid #0f172a",
            paddingTop: "18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginTop: "28px",
          }}
        >
          <div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>Local e Data:</div>
            <strong style={{ fontSize: "12px", color: "#0f172a" }}>
              Tangará da Serra - MT, {new Date().toLocaleDateString("pt-BR")}
            </strong>
            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
              Guimarães Construtora & Incorporadora Ltda. · CNPJ 38.812.449/0001-90
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div style={{ width: "220px", borderBottom: "1px solid #0f172a", marginBottom: "6px" }} />
            <strong style={{ fontSize: "12.5px", color: "#0f172a", display: "block" }}>
              Rodrigo Ribeiro Gonçalves
            </strong>
            <span style={{ fontSize: "11px", color: "#64748b" }}>Engenharia Civil · CREA-MT 120489/D</span>
          </div>
        </div>
      </div>
    </div>
  );
}
export default AbaDossieExecutivo;
