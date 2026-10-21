import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, SITE } from "../lib/api";

const TIPOS_FRASE = [
  { valor: "", texto: "qualquer imóvel" },
  { valor: "casa,casa_condominio,sobrado", texto: "uma casa" },
  { valor: "apartamento,kitnet", texto: "um apartamento" },
  { valor: "terreno", texto: "um terreno" },
  { valor: "chacara,sitio,fazenda", texto: "uma área rural" },
  { valor: "sala_comercial,barracao,predio_comercial", texto: "um ponto comercial" },
];

const TETOS = {
  venda: [0, 300_000, 500_000, 800_000, 1_200_000, 2_000_000],
  aluguel: [0, 1_200, 1_800, 2_500, 4_000],
} as const;

function textoTeto(v: number, fin: "venda" | "aluguel") {
  if (!v) return "sem limite de preço";
  if (fin === "aluguel") return `até R$ ${v.toLocaleString("pt-BR")}`;
  return v >= 1_000_000 ? `até R$ ${(v / 1_000_000).toLocaleString("pt-BR")} milhão${v >= 2_000_000 ? "ões" : ""}` : `até R$ ${v / 1000} mil`;
}

/** Seletor que ocupa só a largura da opção escolhida, para a frase fluir como texto. */
function Escolha({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: string; opcoes: { valor: string; texto: string }[]; aoMudar: (v: string) => void }) {
  const atual = opcoes.find((o) => o.valor === valor)?.texto ?? opcoes[0]?.texto ?? "";
  return (
    <span className="escolha">
      <span className="escolha-espelho" aria-hidden="true">{atual}</span>
      <select aria-label={rotulo} value={valor} onChange={(e) => aoMudar(e.target.value)}>
        {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </span>
  );
}

/**
 * A busca da página inicial é uma frase: "Quero comprar uma casa no Parque do Bosque até R$ 800 mil".
 * Cada parte é um seletor; a contagem ao lado do botão atualiza enquanto a pessoa escolhe.
 */
export function BuscaFrase({ bairros }: { bairros: string[] }) {
  const navegar = useNavigate();
  const [fin, setFin] = useState<"venda" | "aluguel">("venda");
  const [tipos, setTipos] = useState("");
  const [bairro, setBairro] = useState("");
  const [teto, setTeto] = useState(0);
  const [total, setTotal] = useState<number | null>(null);

  const filtros = useMemo(
    () => ({
      finalidade: fin,
      ...(tipos ? { tipos: tipos.split(",") as never } : {}),
      ...(bairro ? { bairros: [bairro] } : {}),
      ...(teto ? { precoMax: teto } : {}),
    }),
    [fin, tipos, bairro, teto],
  );

  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      api.imobiliaria.publico.buscar
        .query({ site: SITE, filtros: { ...filtros, porPagina: 1 } })
        .then((r) => vivo && setTotal(r.total))
        .catch(() => vivo && setTotal(null));
    }, 180);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [filtros]);

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams({ finalidade: fin });
    if (tipos) p.set("tipos", tipos);
    if (bairro) p.set("bairros", bairro);
    if (teto) p.set("precoMax", String(teto));
    navegar(total === 0 ? `/encomendar?${p}` : `/imoveis?${p}`);
  };

  return (
    <form className="frase" onSubmit={buscar} aria-label="Buscar imóveis">
      <p className="frase-texto">
        Quero{" "}
        <Escolha rotulo="Comprar ou alugar" valor={fin} opcoes={[{ valor: "venda", texto: "comprar" }, { valor: "aluguel", texto: "alugar" }]} aoMudar={(v) => { setFin(v as "venda" | "aluguel"); setTeto(0); }} />{" "}
        <Escolha rotulo="Tipo de imóvel" valor={tipos} opcoes={TIPOS_FRASE} aoMudar={setTipos} />{" "}
        {bairro ? "no" : "em"}{" "}
        <Escolha rotulo="Bairro" valor={bairro} opcoes={[{ valor: "", texto: "qualquer bairro" }, ...bairros.map((b) => ({ valor: b, texto: b }))]} aoMudar={setBairro} />{" "}
        <Escolha rotulo="Preço máximo" valor={String(teto)} opcoes={TETOS[fin].map((v) => ({ valor: String(v), texto: textoTeto(v, fin) }))} aoMudar={(v) => setTeto(Number(v))} />
      </p>
      <div className="frase-acao">
        <button className="botao botao-grande" type="submit">
          <Search aria-hidden="true" />
          {total === null ? "Ver imóveis" : total === 0 ? "Encomendar este imóvel" : `Ver ${total} ${total === 1 ? "imóvel" : "imóveis"}`}
        </button>
        {total === 0 && <span className="frase-dica">Nada assim no momento — avisamos quando entrar.</span>}
      </div>
    </form>
  );
}
