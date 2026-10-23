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
        <h1>Quanto fica a parcela do seu imóvel</h1>
        <p>
          Mude a entrada e o prazo para ver o efeito na parcela. Quando achar um cenário que cabe no bolso, um
          especialista da {site.marca.nomeCurto} cuida da aprovação com o banco.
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
