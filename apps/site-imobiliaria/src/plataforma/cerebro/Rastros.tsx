import { Bot, Brain, ChevronRight, Radio, ShieldCheck, Workflow, Wrench } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { dataHora, inteiro, ms, reais, Selo } from "./base";

type No = Awaited<ReturnType<typeof api.ia.rastros.arvore.query>>[number];

const ICONE: Record<No["tipo"], ReactNode> = {
  agente: <Workflow aria-hidden="true" />,
  tarefa: <Bot aria-hidden="true" />,
  modelo: <Brain aria-hidden="true" />,
  moderacao: <ShieldCheck aria-hidden="true" />,
  ferramenta: <Wrench aria-hidden="true" />,
};
const TIPO: Record<No["tipo"], string> = {
  agente: "agente",
  tarefa: "tarefa",
  modelo: "modelo",
  moderacao: "moderação",
  ferramenta: "ferramenta",
};

const num = (v: unknown) => (typeof v === "number" ? v : null);

/** Um nó da árvore (no espírito do agent-prism): tipo, nome, tempo, selos de tokens e custo; abre entrada e saída. */
function NoArvore({ no, nivel }: { no: No; nivel: number }) {
  const [aberto, setAberto] = useState(nivel < 1);
  const tokE = num(no.atributos["gen_ai.usage.input_tokens"]);
  const tokS = num(no.atributos["gen_ai.usage.output_tokens"]);
  const custo = num(no.atributos["plataforma.custo_centavos"]);
  const acaoMod = no.atributos["plataforma.moderacao.acao"];
  return (
    <li className={`cer-no ${no.status}`}>
      <button type="button" className="cer-no-cabeca" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <ChevronRight aria-hidden="true" className="seta" />
        {ICONE[no.tipo]}
        <span className="cer-no-nome">
          {no.nome} <span className="grupo-ajuda">({TIPO[no.tipo]})</span>
        </span>
        <span className="cer-selos">
          {no.status === "erro" && <Selo tipo="alerta">erro</Selo>}
          {no.status === "em_andamento" && <Selo tipo="aviso">em andamento</Selo>}
          {typeof acaoMod === "string" && <Selo tipo={acaoMod === "seguir" ? "ok" : "aviso"}>{acaoMod}</Selo>}
          {no.atributos["plataforma.reserva"] === true && <Selo tipo="aviso">reserva</Selo>}
          {tokE !== null && (
            <Selo>
              {inteiro(tokE)} + {inteiro(tokS ?? 0)} tokens
            </Selo>
          )}
          {custo !== null && custo > 0 && <Selo>{reais(custo)}</Selo>}
          <Selo>{ms(no.ms)}</Selo>
        </span>
      </button>
      {aberto && (
        <div className="cer-no-corpo">
          {no.erro && <p className="grupo-erro">{no.erro}</p>}
          {no.entrada && (
            <>
              <h4>Entrada</h4>
              <pre className="grupo-json">{no.entrada}</pre>
            </>
          )}
          {no.saida && (
            <>
              <h4>Saída</h4>
              <pre className="grupo-json">{no.saida}</pre>
            </>
          )}
          <details>
            <summary>Atributos (OpenTelemetry)</summary>
            <pre className="grupo-json">{JSON.stringify(no.atributos, null, 2)}</pre>
          </details>
        </div>
      )}
      {no.filhos.length > 0 && (
        <ul className="cer-arvore">
          {no.filhos.map((f) => (
            <NoArvore key={f.spanId} no={f} nivel={nivel + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Arvore({ traceId, aoVivo }: { traceId: string; aoVivo: boolean }) {
  const r = useCarregar(() => api.ia.rastros.arvore.query({ traceId }), [traceId]);
  useEffect(() => {
    if (!aoVivo) return;
    const t = setInterval(r.recarregar, 3000);
    return () => clearInterval(t);
  }, [aoVivo, r.recarregar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.length)
    return <p className="grupo-ajuda">Rastro não está mais na memória (o buffer guarda as execuções recentes).</p>;
  return (
    <ul className="cer-arvore raiz">
      {r.dados.map((n) => (
        <NoArvore key={n.spanId} no={n} nivel={0} />
      ))}
    </ul>
  );
}

export function Rastros() {
  const [aoVivo, setAoVivo] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const r = useCarregar(() => api.ia.rastros.listar.query({ limite: 100 }), []);
  useEffect(() => {
    if (!aoVivo) return;
    const t = setInterval(r.recarregar, 3000);
    return () => clearInterval(t);
  }, [aoVivo, r.recarregar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando execuções…" />;
  return (
    <div className="otica-grade">
      <div className="grupo-acoes">
        <button type="button" className="plat-botao sec" aria-pressed={aoVivo} onClick={() => setAoVivo(!aoVivo)}>
          <Radio aria-hidden="true" /> {aoVivo ? "Ao vivo (a cada 3 s)" : "Ligar ao vivo"}
        </button>
        <button type="button" className="plat-botao sec" onClick={r.recarregar}>
          Atualizar
        </button>
      </div>
      <div className="cer-rastros">
        <section className="grupo-cartao" aria-labelledby="cer-execucoes">
          <h2 id="cer-execucoes">Execuções recentes</h2>
          <p className="grupo-ajuda">
            Spans no padrão OpenTelemetry GenAI, guardados em memória (as mais recentes). Entrada e saída ficam
            mascaradas.
          </p>
          {r.dados.length === 0 ? (
            <p className="grupo-ajuda">Nenhuma execução desde que o servidor subiu.</p>
          ) : (
            <ul className="cer-execucoes">
              {r.dados.map((e) => (
                <li key={e.traceId}>
                  <button type="button" aria-pressed={sel === e.traceId} onClick={() => setSel(e.traceId)}>
                    <span>
                      <strong>{e.nome}</strong>
                      <span className="grupo-ajuda">
                        {" "}
                        · {dataHora(e.inicio)} · {e.spans} etapas
                      </span>
                    </span>
                    <span className="cer-selos">
                      {e.teste && <Selo>teste</Selo>}
                      {e.status === "erro" && <Selo tipo="alerta">erro</Selo>}
                      {e.status === "em_andamento" && <Selo tipo="aviso">em andamento</Selo>}
                      <Selo>{inteiro(e.tokensEntrada + e.tokensSaida)} tokens</Selo>
                      {e.custoCentavos > 0 && <Selo>{reais(e.custoCentavos)}</Selo>}
                      <Selo>{ms(e.ms)}</Selo>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="grupo-cartao" aria-labelledby="cer-arvore">
          <h2 id="cer-arvore">Árvore da execução</h2>
          {sel ? (
            <Arvore traceId={sel} aoVivo={aoVivo} />
          ) : (
            <p className="grupo-ajuda">Escolha uma execução na lista.</p>
          )}
        </section>
      </div>
    </div>
  );
}
