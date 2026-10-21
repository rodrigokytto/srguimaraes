import { Bath, BedDouble, Car, Heart, Ruler } from "lucide-react";
import { Link } from "react-router-dom";
import type { ImovelPublico } from "../lib/api";
import { useFavoritos } from "../lib/favoritos";
import { area, haQuanto, precos, TIPOS } from "../lib/formato";
import { Foto } from "./Foto";

export function CartaoImovel({ imovel, finalidade, prioridade = false }: { imovel: ImovelPublico; finalidade?: string; prioridade?: boolean }) {
  const { eFavorito, alternar } = useFavoritos();
  const fav = eFavorito(imovel.codigo);
  const capa = [...imovel.fotos].sort((a, b) => a.ordem - b.ordem)[0];
  const novo = imovel.publicadoEm && Date.now() - new Date(imovel.publicadoEm).getTime() < 7 * 86_400_000;
  const m2 = area(imovel);
  return (
    <article className="cartao">
      <Link to={`/imovel/${imovel.slug}`} className="cartao-link">
        <div className="cartao-foto">
          <Foto src={capa?.url} alt={imovel.titulo} prioridade={prioridade} />
          <div className="cartao-selos">
            {imovel.status === "reservado" && <span className="selo selo-reservado">Reservado</span>}
            {novo && imovel.status !== "reservado" && <span className="selo selo-novo">Novo {haQuanto(imovel.publicadoEm)}</span>}
            {imovel.mcmv && <span className="selo">Minha Casa, Minha Vida</span>}
          </div>
        </div>
        <div className="cartao-corpo">
          <p className="cartao-local">
            {TIPOS[imovel.tipo]} · {imovel.bairro}
          </p>
          <h3 className="cartao-titulo">{imovel.titulo}</h3>
          <ul className="cartao-specs" aria-label="Características">
            {imovel.quartos > 0 && <li><BedDouble aria-hidden="true" />{imovel.quartos} {imovel.quartos === 1 ? "quarto" : "quartos"}</li>}
            {imovel.banheiros > 0 && <li><Bath aria-hidden="true" />{imovel.banheiros}</li>}
            {imovel.vagas > 0 && <li><Car aria-hidden="true" />{imovel.vagas}</li>}
            {m2 && <li><Ruler aria-hidden="true" />{m2}</li>}
          </ul>
          <div className="cartao-precos">
            {precos(imovel, finalidade).map((p) => (
              <p key={p.rotulo} className="cartao-preco">
                <span className="preco-rotulo">{p.rotulo}</span>
                <strong>{p.valor}</strong>
              </p>
            ))}
          </div>
          <p className="cartao-codigo">Cód. {imovel.codigo}</p>
        </div>
      </Link>
      <button
        type="button"
        className={`favoritar ${fav ? "ativo" : ""}`}
        aria-pressed={fav}
        aria-label={fav ? "Tirar dos favoritos" : "Guardar nos favoritos"}
        onClick={() => alternar(imovel.codigo)}
      >
        <Heart aria-hidden="true" />
      </button>
    </article>
  );
}

export function CartaoEsqueleto() {
  return (
    <div className="cartao esqueleto" aria-hidden="true">
      <div className="cartao-foto" />
      <div className="cartao-corpo">
        <span className="linha curta" />
        <span className="linha" />
        <span className="linha media" />
      </div>
    </div>
  );
}
