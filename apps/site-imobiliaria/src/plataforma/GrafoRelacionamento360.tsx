/**
 * Grafo de relacionamento na Consulta CPF: Cliente 360 (empresas, contatos informados, interesses declarados,
 * imóveis, compras, canais oficiais do grupo e consentimentos) + pessoas dos dossiês + ficha de crédito.
 * Cada ligação mostra fonte, data e base legal. Nada vem de busca na internet ou em redes sociais pela pessoa.
 */
import { useMemo, useState } from "react";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import TelaGrafo, { type NoInterativo } from "./TelaGrafo";

type Grafo = Awaited<ReturnType<typeof api.credito.grafo.obter.query>>;

const CATEGORIAS: Record<string, { nome: string; cor: string }> = {
  titular: { nome: "Titular", cor: "#0E6B57" },
  empresa_grupo: { nome: "Empresas do grupo", cor: "#2F6FDB" },
  pessoa_relacionada: { nome: "Pessoas do mesmo contrato", cor: "#7C3AED" },
  imovel: { nome: "Imóveis", cor: "#B45309" },
  interesse: { nome: "Interesses declarados", cor: "#DB2777" },
  compras: { nome: "Compras no grupo", cor: "#15803D" },
  contato: { nome: "Contatos informados", cor: "#475569" },
  canal_social: { nome: "Canais oficiais do grupo", cor: "#0891B2" },
  consentimento: { nome: "Consentimentos", cor: "#64748B" },
  credito: { nome: "Ficha de crédito", cor: "#9A3412" },
};
const PESO: Record<string, number> = { titular: 10, empresa_grupo: 6, pessoa_relacionada: 6, imovel: 5 };

export default function GrafoRelacionamento360({ pessoaId }: { pessoaId: string }) {
  const g = useCarregar(async () => api.credito.grafo.obter.query({ pessoaId }), [pessoaId]);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [visiveis, setVisiveis] = useState(() => new Set(Object.keys(CATEGORIAS)));
  const dados = useMemo(() => (g.dados ? converter(g.dados) : null), [g.dados]);
  if (g.erro) return <Erro mensagem={g.erro} tentar={g.recarregar} />;
  if (!g.dados || !dados) return <Carregando texto="Montando o grafo de relacionamento…" />;
  const presentes = new Set(g.dados.nos.map((n) => n.tipo));
  const alternar = (t: string) =>
    setVisiveis((v) => {
      const n = new Set(v);
      if (t === "titular") return n;
      n.has(t) ? n.delete(t) : n.add(t);
      return n;
    });
  return (
    <section className="grupo-cartao" aria-label="Grafo de relacionamento">
      <h2>Grafo de relacionamento</h2>
      <p className="grupo-ajuda">
        {g.dados.nos.length} nós e {g.dados.ligacoes.length} ligações, todos com fonte e base legal. Só dados do grupo,
        do que a pessoa informou e dos dossiês; nada de busca em redes sociais ou internet pela pessoa.
      </p>
      {g.dados.avisos.map((a) => (
        <p key={a} className="grupo-aviso">
          {a}
        </p>
      ))}
      <fieldset className="grafo360-filtros">
        <legend>Mostrar</legend>
        {Object.entries(CATEGORIAS)
          .filter(([t]) => presentes.has(t))
          .map(([t, c]) => (
            <label key={t}>
              <input
                type="checkbox"
                checked={visiveis.has(t)}
                disabled={t === "titular"}
                onChange={() => alternar(t)}
              />
              <span className="grafo360-cor" style={{ background: c.cor }} aria-hidden /> {c.nome} (
              {g.dados!.nos.filter((n) => n.tipo === t).length})
            </label>
          ))}
      </fieldset>
      <label>
        Buscar no grafo
        <input className="plat-campo" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <TelaGrafo
        dados={dados}
        categorias={CATEGORIAS}
        visiveis={visiveis}
        busca={busca}
        selecionado={dados.nos.some((n) => n.id === selecionado) ? selecionado : null}
        aoSelecionar={setSelecionado}
        orientacao={
          <p>
            Clique em um nó para ver a origem de cada ligação. Pessoas relacionadas aparecem só quando estão no mesmo
            dossiê ou contrato. Contatos são os que a própria pessoa informou, com a empresa de origem.
          </p>
        }
      />
    </section>
  );
}

function converter(g: Grafo) {
  const ligacoesPorNo = new Map<string, Grafo["ligacoes"]>();
  for (const l of g.ligacoes) ligacoesPorNo.set(l.para, [...(ligacoesPorNo.get(l.para) ?? []), l]);
  const nos: NoInterativo[] = g.nos.map((n) => {
    const ls = ligacoesPorNo.get(n.id) ?? [];
    return {
      id: n.id,
      tipo: n.tipo,
      rotulo: n.rotulo,
      peso: PESO[n.tipo] ?? 4,
      alerta: n.tom === "ruim" || n.tom === "atencao",
      detalhe: [n.detalhe, ...ls.map((l) => `${l.rotulo} · fonte: ${l.fonte}`)].filter(Boolean).join("\n"),
      campos: ls.flatMap((l) => [
        { nome: "Ligação", valor: l.rotulo },
        { nome: "Fonte", valor: l.fonte },
        ...(l.em ? [{ nome: "Data", valor: new Date(l.em).toLocaleDateString("pt-BR") }] : []),
        { nome: "Base legal", valor: l.baseLegal },
      ]),
    };
  });
  const arestas = g.ligacoes.map((l) => ({
    de: l.de,
    para: l.para,
    tipo: l.rotulo,
    evidencia: {
      estado: "observada" as const,
      motivo: l.baseLegal,
      fonte: l.fonte,
      url: null,
      referencia: null,
      atualizadoEm: l.em,
      coletadoEm: g.geradoEm,
    },
  }));
  return { nos, arestas };
}
