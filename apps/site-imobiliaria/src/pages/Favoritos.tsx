import { Heart } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CartaoImovel } from "../components/CartaoImovel";
import { api, SITE, type ImovelPublico } from "../lib/api";
import { useFavoritos } from "../lib/favoritos";
import { area, precos, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useSeo } from "../lib/seo";

const LINHAS: { rotulo: string; valor: (i: ImovelPublico) => string }[] = [
  { rotulo: "Tipo", valor: (i) => TIPOS[i.tipo] ?? i.tipo },
  { rotulo: "Bairro", valor: (i) => i.bairro },
  { rotulo: "Preço", valor: (i) => precos(i).map((p) => `${p.rotulo}: ${p.valor}`).join(" / ") },
  { rotulo: "Área", valor: (i) => area(i) ?? "—" },
  { rotulo: "Quartos", valor: (i) => (i.quartos ? `${i.quartos}${i.suites ? ` (${i.suites} suíte${i.suites > 1 ? "s" : ""})` : ""}` : "—") },
  { rotulo: "Banheiros", valor: (i) => (i.banheiros ? String(i.banheiros) : "—") },
  { rotulo: "Vagas", valor: (i) => (i.vagas ? String(i.vagas) : "—") },
  { rotulo: "Condomínio", valor: (i) => (i.valorCondominio ? `R$ ${i.valorCondominio.toLocaleString("pt-BR")}` : "—") },
  { rotulo: "Financiamento", valor: (i) => (i.aceitaFinanciamento ? "Aceita" : "—") },
  { rotulo: "Destaques", valor: (i) => i.caracteristicas.slice(0, 4).join(", ") || "—" },
];

export function Favoritos() {
  useSeo({ titulo: "Meus favoritos" });
  const { lista } = useFavoritos();
  const [comparar, setComparar] = useState(false);
  const r = useCarregar(() => (lista.length ? api.imobiliaria.publico.porCodigos.query({ site: SITE, codigos: lista }) : Promise.resolve([])), [lista.join(",")]);
  const imoveis = (r.dados ?? []).sort((a, b) => lista.indexOf(a.codigo) - lista.indexOf(b.codigo));

  return (
    <div className="conteudo pagina">
      <div className="secao-topo">
        <div>
          <h1>Meus favoritos</h1>
          <p className="nota">Ficam guardados só neste aparelho.</p>
        </div>
        {imoveis.length > 1 && (
          <button type="button" className="botao botao-contorno" onClick={() => setComparar(!comparar)}>
            {comparar ? "Ver em cartões" : `Comparar ${imoveis.length} imóveis`}
          </button>
        )}
      </div>
      {!lista.length && (
        <div className="vazio">
          <Heart aria-hidden="true" />
          <h2>Nenhum imóvel guardado</h2>
          <p>Toque no coração dos anúncios para juntar aqui os que você quer comparar ou mostrar para a família.</p>
          <Link className="botao" to="/imoveis">Ver imóveis</Link>
        </div>
      )}
      {comparar && imoveis.length > 1 ? (
        <div className="tabela-rolagem">
          <table className="comparar">
            <thead>
              <tr>
                <th scope="col"><span className="so-leitor">Item</span></th>
                {imoveis.map((i) => (
                  <th key={i.id} scope="col">
                    <Link to={`/imovel/${i.slug}`}>{i.titulo}</Link>
                    <small>Cód. {i.codigo}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LINHAS.map((l) => (
                <tr key={l.rotulo}>
                  <th scope="row">{l.rotulo}</th>
                  {imoveis.map((i) => <td key={i.id}>{l.valor(i)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grade-cartoes">
          {imoveis.map((i) => <CartaoImovel key={i.id} imovel={i} />)}
        </div>
      )}
      {lista.length > imoveis.length && !r.carregando && (
        <p className="nota">{lista.length - imoveis.length} imóvel(is) guardado(s) já foi(ram) negociado(s) e saiu(ram) do site.</p>
      )}
    </div>
  );
}
