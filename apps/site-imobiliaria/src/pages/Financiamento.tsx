import { useCallback, useState } from "react";
import { FormularioPedido } from "../components/FormularioPedido";
import { Simulador } from "../components/Simulador";
import type { Entradas, Saidas } from "../lib/api";
import { useSite } from "../lib/marca";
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
  useSeo({
    titulo: `Simular financiamento · ${site.marca.nomeCurto}`,
    descricao: "Simule a parcela do financiamento imobiliário pelo SAC ou Price e veja a renda necessária.",
  });
  const [qualificacao, setQualificacao] = useState<Entradas["publico"]["simularFinanciamento"] | null>(null);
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
          <span>🏦 Mensageiro Oficial dos Principais Bancos & Hub FinTech Finaya</span>
        </div>
        <h1>Simulador Multi-Bancos & Financiamento Imobiliário</h1>
        <p>
          A {site.marca.nomeCurto} é correspondente bancária digital integrada aos 6 principais bancos do Brasil (Caixa,
          Itaú, Bradesco, Santander, Banco do Brasil e Inter). Compare taxas balcão, CET anual e parcelas no SAC ou
          PRICE e solicite aprovação imediata via esteira digital.
        </p>
      </div>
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
    </div>
  );
}
