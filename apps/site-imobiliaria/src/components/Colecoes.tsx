import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { urlDosFiltros } from "../lib/filtrosUrl";
import { useCarregar } from "../lib/marca";
import { Foto } from "./Foto";

/** Atalhos por estilo de vida, com capa real e quantos imóveis há em cada um. */
export function Colecoes() {
  const r = useCarregar(() => api.imobiliaria.publico.colecoes.query({ site: SITE }), []);
  if (!r.dados?.length) return null;
  return (
    <div className="colecoes" role="list">
      {r.dados.map((c) => (
        <Link key={c.chave} to={`/imoveis?${urlDosFiltros(c.filtros as never)}`} className="colecao" role="listitem">
          <Foto src={c.capa ?? undefined} alt="" />
          <span className="colecao-texto">
            <strong>{c.titulo}</strong>
            <span>{c.descricao}</span>
          </span>
          <span className="colecao-total">{c.total}</span>
        </Link>
      ))}
    </div>
  );
}
