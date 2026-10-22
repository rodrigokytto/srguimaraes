import { type KeyboardEvent, useState } from "react";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Aprovacoes } from "./cerebro/Aprovacoes";
import { Avaliacoes } from "./cerebro/Avaliacoes";
import { Instrucoes } from "./cerebro/Instrucoes";
import { Modelos } from "./cerebro/Modelos";
import { Moderacao } from "./cerebro/Moderacao";
import { Playground } from "./cerebro/Playground";
import { Rastros } from "./cerebro/Rastros";
import { Rotas } from "./cerebro/Rotas";
import { VisaoGeral } from "./cerebro/VisaoGeral";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./otica.css";
import "./cerebro/cerebro.css";

type Aba =
  | "visao"
  | "rotas"
  | "instrucoes"
  | "playground"
  | "avaliacoes"
  | "aprovacoes"
  | "rastros"
  | "modelos"
  | "moderacao";

const ABAS: [Aba, string][] = [
  ["visao", "Visão geral"],
  ["rotas", "Rotas e modelos"],
  ["instrucoes", "Instruções e versões"],
  ["playground", "Playground"],
  ["avaliacoes", "Avaliações"],
  ["aprovacoes", "Aprendizados e aprovações"],
  ["rastros", "Execuções e rastros"],
  ["modelos", "Modelos e saúde"],
  ["moderacao", "Moderação"],
];

function lerAba(): Aba {
  const h = window.location.hash.replace("#", "");
  return (ABAS.find(([v]) => v === h)?.[0] ?? "visao") as Aba;
}

export default function Cerebro() {
  const [aba, setAbaEstado] = useState<Aba>(lerAba);
  const tarefas = useCarregar(async () => (await api.ia.rotas.query()).map((r) => r.tarefa), []);
  const setAba = (a: Aba) => {
    setAbaEstado(a);
    window.history.replaceState(null, "", `#${a}`);
  };
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const i = ABAS.findIndex(([v]) => v === aba);
    const j =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? ABAS.length - 1
          : (i + (e.key === "ArrowRight" ? 1 : ABAS.length - 1)) % ABAS.length;
    const proxima = ABAS[j]![0];
    setAba(proxima);
    document.getElementById(`aba-cer-${proxima}`)?.focus();
  };
  if (tarefas.erro) return <Erro mensagem={tarefas.erro} tentar={tarefas.recarregar} />;
  if (!tarefas.dados) return <Carregando texto="Carregando o Cérebro…" />;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Governança da IA do grupo</span>
          <h1>Cérebro e IA</h1>
          <p>
            Gasto, qualidade e segurança dos modelos e agentes. Toda mudança tem motivo, autor e histórico; nada que
            exige aprovação passa sem uma pessoa.
          </p>
        </div>
      </header>
      <div className="cer-abas-rolagem">
        <div className="plat-abas cer-abas" role="tablist" aria-label="Seções do Cérebro" onKeyDown={teclado}>
          {ABAS.map(([v, nome]) => (
            <button
              key={v}
              id={`aba-cer-${v}`}
              type="button"
              role="tab"
              aria-selected={aba === v}
              aria-controls={`painel-cer-${v}`}
              tabIndex={aba === v ? 0 : -1}
              onClick={() => setAba(v)}
            >
              {nome}
            </button>
          ))}
        </div>
      </div>
      <section
        role="tabpanel"
        id={`painel-cer-${aba}`}
        aria-labelledby={`aba-cer-${aba}`}
        className="otica-painel cer-painel"
      >
        {aba === "visao" && <VisaoGeral />}
        {aba === "rotas" && <Rotas />}
        {aba === "instrucoes" && <Instrucoes tarefas={tarefas.dados} />}
        {aba === "playground" && <Playground />}
        {aba === "avaliacoes" && <Avaliacoes />}
        {aba === "aprovacoes" && <Aprovacoes />}
        {aba === "rastros" && <Rastros />}
        {aba === "modelos" && <Modelos />}
        {aba === "moderacao" && <Moderacao />}
      </section>
    </div>
  );
}
