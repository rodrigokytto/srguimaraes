import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { FormularioPedido } from "../components/FormularioPedido";
import { Simulador } from "../components/Simulador";
import { SimuladorConsorcio } from "../components/SimuladorConsorcio";
import type { Entradas, Saidas } from "../lib/api";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

const DOCUMENTOS = [
  "RG e CPF (ou CNH) de quem vai comprar e do cônjuge",
  "Certidão de nascimento ou casamento",
  "Comprovante de residência recente",
  "Três últimos holerites, ou declaração de imposto de renda e extratos para autônomos",
  "Extrato do FGTS, se for usar o saldo",
];

export function Financiamento() {
  const site = useSite();
  const ofereceConsorcio = ehGamaPatrimonial(site);
  useSeo({
    titulo: `Simular financiamento · ${site.marca.nomeCurto}`,
    descricao: "Simule a parcela do financiamento imobiliário pelo SAC ou Price e veja a renda necessária.",
  });
  const [qualificacao, setQualificacao] = useState<Entradas["publico"]["simularFinanciamento"] | null>(null);
  const [modoCredito, setModoCredito] = useState<"financiamento" | "consorcio">("financiamento");
  const receberSimulacao = useCallback(
    (
      r: Saidas["publico"]["simularFinanciamento"] | null,
      _valor: number,
      entrada?: Entradas["publico"]["simularFinanciamento"],
    ) => setQualificacao(r && entrada ? entrada : null),
    [],
  );
  return (
    <div className="conteudo pagina financiamento">
      <div className="pagina-cabeca">
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "#ECFDF5",
            color: "#065F46",
            padding: "4px 10px",
            borderRadius: "20px",
            fontSize: "0.8125rem",
            fontWeight: 700,
            marginBottom: "8px",
          }}
        >
          <span>🏦 Mensageiro Oficial dos Principais Bancos & {site.marca.nomeCurto}</span>
        </div>
        <h1>Simulador Multi-Bancos & Financiamento Imobiliário</h1>
        <p>
          {ofereceConsorcio
            ? "Compare financiamento bancário e consórcio patrimonial."
            : "Compare cenários de financiamento bancário e estime a entrada, a prestação e a renda necessária."}
        </p>

        {ofereceConsorcio && (
          <div style={{ display: "flex", gap: "12px", marginTop: "20px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModoCredito("financiamento")}
              style={{
                padding: "12px 20px",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "14px",
                border: modoCredito === "financiamento" ? "2px solid #0284c7" : "1px solid #cbd5e1",
                background: modoCredito === "financiamento" ? "#FFF7ED" : "#ffffff",
                color: modoCredito === "financiamento" ? "#0369a1" : "#475569",
                cursor: "pointer",
              }}
            >
              🏦 Financiamento Bancário Tradicional (SAC/PRICE)
            </button>
            <button
              type="button"
              onClick={() => setModoCredito("consorcio")}
              style={{
                padding: "12px 20px",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "14px",
                border: modoCredito === "consorcio" ? "2px solid #059669" : "1px solid #cbd5e1",
                background: modoCredito === "consorcio" ? "#d1fae5" : "#ffffff",
                color: modoCredito === "consorcio" ? "#065f46" : "#475569",
                cursor: "pointer",
              }}
            >
              ✨ Consórcio Patrimonial (Zero Juros · Até 30% Lance Embutido)
            </button>
          </div>
        )}
      </div>
      {ofereceConsorcio && modoCredito === "consorcio" ? (
        <div style={{ marginTop: "12px" }}>
          <SimuladorConsorcio />
          <div style={{ marginTop: "24px", textAlign: "center" }}>
            <Link
              to="/consorcios"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 24px",
                borderRadius: "8px",
                background: "#065f46",
                color: "#ffffff",
                fontWeight: 700,
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Ver Portal Completo de Consórcios & Cartas Contempladas →
            </Link>
          </div>
        </div>
      ) : (
        <div className="financiamento-grade">
          <Simulador aoSimular={receberSimulacao} />
          <aside className="financiamento-lado">
            <h2>Quer ajuda com o banco?</h2>
            <FormularioPedido
              tipo="simulacao"
              pedirMensagem={false}
              extra={() =>
                qualificacao
                  ? {
                      qualificacao,
                      mensagem: "Solicito atendimento sobre o cenário simulado e a faixa de compra informada.",
                    }
                  : "Aguarde um cenário válido antes de enviar."
              }
            />
            <h3>Documentos que o banco pede</h3>
            <ul className="lista-check">
              {DOCUMENTOS.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
