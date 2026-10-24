import { useId } from "react";
import type { api } from "../lib/api";

type Grafo = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>["grafo"];
const tipos = ["construtora", "empreendimento", "cidade", "obra"] as const;
const cores = { construtora: "#6b4e8e", empreendimento: "#24748e", cidade: "#365d40", obra: "#95621f" };
const nomes = {
  construtora: "Empresas na fonte",
  empreendimento: "Empreendimentos",
  cidade: "Cidades",
  obra: "Nossas obras",
};
export default function GrafoConstrutora({ dados }: { dados: Grafo }) {
  const id = useId();
  if (!dados.nos.length)
    return <p>Sem relações disponíveis neste recorte. Conecte obras ou confira as fontes na Central.</p>;
  const grupos = tipos.map((tipo) => dados.nos.filter((n) => n.tipo === tipo));
  const altura = Math.max(300, ...grupos.map((g) => g.length * 55 + 70));
  const pontos = new Map(
    grupos.flatMap((g, col) =>
      g.map(
        (n, i) => [n.id, { x: 125 + col * 245, y: 70 + ((i + 0.5) * (altura - 90)) / Math.max(1, g.length) }] as const,
      ),
    ),
  );
  return (
    <div className="ict-grafo">
      <svg viewBox={`0 0 1000 ${altura}`} role="img" aria-labelledby={`${id}-titulo ${id}-desc`}>
        <title id={`${id}-titulo`}>Relações territoriais da construtora</title>
        <desc id={`${id}-desc`}>
          Empresas e empreendimentos observados ligados às cidades e às nossas obras. Os detalhes e links estão nas
          tabelas da página. Nenhuma linha representa venda ou entrega.
        </desc>
        {tipos.map((t, i) => (
          <text key={t} x={125 + i * 245} y="25" textAnchor="middle" fontSize="16" fontWeight="600">
            {nomes[t]}
          </text>
        ))}
        {dados.arestas.map((a) => {
          const de = pontos.get(a.origem),
            ate = pontos.get(a.destino);
          return de && ate ? (
            <line
              key={`${a.origem}:${a.destino}`}
              x1={de.x}
              y1={de.y}
              x2={ate.x}
              y2={ate.y}
              stroke="#b7c4bd"
              strokeWidth="1.5"
            >
              <title>{a.relacao}</title>
            </line>
          ) : null;
        })}
        {dados.nos.map((n) => {
          const pt = pontos.get(n.id)!;
          return (
            <g key={n.id}>
              <rect x={pt.x - 104} y={pt.y - 17} width="208" height="34" rx="8" fill={cores[n.tipo]} />
              <text x={pt.x} y={pt.y + 5} textAnchor="middle" fill="white" fontSize="13">
                {n.rotulo.length > 26 ? `${n.rotulo.slice(0, 25)}…` : n.rotulo}
              </text>
              <title>{n.rotulo}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
