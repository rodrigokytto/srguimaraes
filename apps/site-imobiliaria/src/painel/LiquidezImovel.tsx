import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro, type Saidas, SITE } from "../lib/api";
import { reais } from "../lib/formato";
import { useRaizGestao } from "./gestao/rotas";

type RespostaLiquidez = Saidas["admin"]["imoveis"]["liquidez"];
type RespostaMenosLiquidos = Saidas["admin"]["imoveis"]["menosLiquidos"];
type ItemLiquidez = RespostaLiquidez["item"];
type ResumoMetodo = RespostaLiquidez["metodo"];

const pct = (p: number) => `${Math.round(p * 100)}%`;
const EFEITO: Record<string, string> = { aumenta: "aumenta", reduz: "reduz", neutro: "neutro" };

/** Texto do método: modelo validado (com Brier) ou estimativa preliminar, sem esconder qual é. */
export function textoMetodoLiquidez(m: ResumoMetodo): string {
  if (m.metodo === "modelo") {
    const v = m.validacao;
    return `Regressão logística calibrada com ${m.eventos} negócios fechados${
      v
        ? ` (Brier ${v.brier.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} na validação, contra ${v.brierReferencia.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} da taxa média)`
        : ""
    }.`;
  }
  return `Estimativa preliminar: ${m.eventos} negócios fechados até agora, abaixo dos 200 necessários para calibrar o modelo.${
    m.observacao ? ` ${m.observacao}` : ""
  }`;
}

/** Bloco puro (sem carregar nada) com 30/60/90 dias, fatores, método e aviso. */
export function BlocoLiquidez({ item, metodo, aviso }: { item: ItemLiquidez; metodo: ResumoMetodo; aviso: string }) {
  return (
    <div className="liquidez-bloco">
      <p>
        Chance de {item.finalidade === "aluguel" ? "alugar" : "vender"}: <strong>{pct(item.probabilidade.d30)}</strong>{" "}
        em 30 dias · <strong>{pct(item.probabilidade.d60)}</strong> em 60 ·{" "}
        <strong>{pct(item.probabilidade.d90)}</strong> em 90 (score {item.score}/100). No mercado há{" "}
        {item.diasNoMercado} dias.
      </p>
      {item.fatores.length > 0 && (
        <ul>
          {item.fatores.map((f) => (
            <li key={f.fator}>
              <strong>
                {EFEITO[f.efeito] ?? f.efeito} {f.impactoPct > 0 ? "+" : ""}
                {Math.round(f.impactoPct)}%
              </strong>{" "}
              {f.texto}
            </li>
          ))}
        </ul>
      )}
      <p className="nota">
        <strong>Método:</strong> {textoMetodoLiquidez(metodo)}
      </p>
      {item.observacao && <p className="nota">{item.observacao}</p>}
      <p className="nota">{aviso}</p>
    </div>
  );
}

/** Liquidez de um imóvel (ficha do imóvel na plataforma). Só imóvel publicado tem score. */
export function CartaoLiquidezImovel({ id, publicado }: { id: string; publicado: boolean }) {
  const [r, setR] = useState<RespostaLiquidez | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (!publicado) return;
    let vivo = true;
    setErro(null);
    api.imobiliaria.admin.imoveis.liquidez
      .query({ site: SITE, id })
      .then((x) => vivo && setR(x))
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [id, publicado]);
  return (
    <section className="painel-bloco" aria-label="Liquidez do imóvel">
      <h2>Liquidez (30, 60 e 90 dias)</h2>
      {!publicado ? (
        <p className="nota">O score de liquidez só é calculado para imóvel publicado.</p>
      ) : erro ? (
        <p className="erro-texto">{erro}</p>
      ) : r ? (
        <BlocoLiquidez item={r.item} metodo={r.metodo} aviso={r.aviso} />
      ) : (
        <p role="status">Calculando liquidez…</p>
      )}
    </section>
  );
}

/** Lista pura dos imóveis menos líquidos. */
export function ListaMenosLiquidos({ dados, raiz }: { dados: RespostaMenosLiquidos; raiz: string }) {
  if (!dados.itens.length) return <p className="nota">Nenhum imóvel publicado para calcular a liquidez.</p>;
  const metodos = Object.values(dados.metodos) as ResumoMetodo[];
  return (
    <>
      <ol className="lista-menos-liquidos">
        {dados.itens.map((i) => (
          <li key={i.imovelId}>
            <Link to={`${raiz}/imoveis/${i.imovelId}`}>
              {i.codigo} · {i.titulo}
            </Link>{" "}
            <span>
              {i.bairro}
              {i.preco ? ` · ${reais(i.preco)}` : ""} · 90 dias: <strong>{pct(i.probabilidade.d90)}</strong> ·{" "}
              {i.diasNoMercado} dias no mercado
            </span>
            {i.fatores[0] && <small> Principal fator: {i.fatores[0].texto}</small>}
          </li>
        ))}
      </ol>
      {metodos.map((m) => (
        <p key={m.metodo + m.eventos} className="nota">
          {textoMetodoLiquidez(m)}
        </p>
      ))}
      <p className="nota">{dados.aviso}</p>
    </>
  );
}

/** Bloco "Imóveis menos líquidos" do painel da imobiliária. */
export function ImoveisMenosLiquidos({ limite = 5 }: { limite?: number }) {
  const raiz = useRaizGestao();
  const [r, setR] = useState<RespostaMenosLiquidos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    api.imobiliaria.admin.imoveis.menosLiquidos
      .query({ site: SITE, limite })
      .then((x) => vivo && setR(x))
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [limite]);
  return (
    <section className="painel-bloco" aria-label="Imóveis menos líquidos">
      <h2>Imóveis menos líquidos</h2>
      {erro ? (
        <p className="erro-texto">{erro}</p>
      ) : r ? (
        <ListaMenosLiquidos dados={r} raiz={raiz} />
      ) : (
        <p role="status">Calculando liquidez…</p>
      )}
    </section>
  );
}
