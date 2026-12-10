import { Bath, BedDouble, Car, Check, Heart, Ruler, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";
import type { ImovelPublico } from "../lib/api";
import { parcelaEstimada, precoMaximo, useBolso } from "../lib/bolso";
import { useFavoritos } from "../lib/favoritos";
import { area, haQuanto, num, precos, reais, TIPOS } from "../lib/formato";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import { noBairro } from "../lib/texto";
import { videosDoImovel } from "../lib/videos";
import { Foto } from "./Foto";

const FINANCIAVEIS = ["casa", "casa_condominio", "sobrado", "apartamento", "kitnet", "terreno"];

export function CartaoImovel({
  imovel,
  finalidade,
  prioridade = false,
}: {
  imovel: ImovelPublico;
  finalidade?: string;
  prioridade?: boolean;
}) {
  const site = useSite();
  const { eFavorito, alternar } = useFavoritos();
  const { bolso } = useBolso();
  const fav = eFavorito(imovel.codigo);
  const fotos = [...imovel.fotos].sort((a, b) => a.ordem - b.ordem);
  const novo = imovel.publicadoEm && Date.now() - new Date(imovel.publicadoEm).getTime() < 14 * 86_400_000;
  const m2 = area(imovel);
  const cfg = site.financiamento;
  const prazo = Math.min(cfg.prazoMaximoMeses, 360);
  const venda = imovel.precoVenda && finalidade !== "aluguel" ? imovel.precoVenda : null;
  const parcela =
    venda && FINANCIAVEIS.includes(imovel.tipo)
      ? parcelaEstimada(venda, cfg.taxaReferenciaAnual, prazo, bolso?.entrada)
      : null;
  const cabe = bolso && venda ? venda <= precoMaximo(bolso, cfg.taxaReferenciaAnual, prazo) : null;
  const abaixo = imovel.mercado && imovel.mercado.diferencaPct <= -10 ? imovel.mercado : null;

  return (
    <article className="cartao">
      <Link to={`/imovel/${imovel.slug}`} className="cartao-link">
        <div className="cartao-foto">
          <Foto src={fotos[0]?.url} alt={imovel.titulo} prioridade={prioridade} />
          {fotos.length > 1 && (
            <span className="cartao-nfotos">
              {fotos.length} fotos{videosDoImovel(imovel).length > 0 ? " · vídeo" : ""}
            </span>
          )}
          <div className="cartao-selos">
            {imovel.status === "reservado" && <span className="selo selo-reservado">Reservado</span>}
            {novo && imovel.status !== "reservado" && (
              <span className="selo selo-novo">Novo {haQuanto(imovel.publicadoEm)}</span>
            )}
            {abaixo && (
              <span
                className="selo selo-mercado"
                title={`R$ ${abaixo.precoM2.toLocaleString("pt-BR")}/m² contra R$ ${abaixo.medianaBairro.toLocaleString("pt-BR")}/m² na mediana anunciada de ${abaixo.amostra} comparáveis do acervo no bairro; preços pedidos, sem incluir este anúncio`}
              >
                <TrendingDown aria-hidden="true" /> {Math.abs(abaixo.diferencaPct)}% abaixo da mediana anunciada (n=
                {abaixo.amostra})
              </span>
            )}
          </div>
        </div>
        <div className="cartao-corpo">
          <p className="cartao-local">
            {TIPOS[imovel.tipo]} {noBairro(imovel.bairro)}
          </p>
          <h3 className="cartao-titulo">{imovel.titulo}</h3>
          <ul className="cartao-specs" aria-label="Características">
            {imovel.quartos > 0 && (
              <li>
                <BedDouble aria-hidden="true" />
                {imovel.quartos} {imovel.quartos === 1 ? "quarto" : "quartos"}
              </li>
            )}
            {imovel.banheiros > 0 && (
              <li>
                <Bath aria-hidden="true" />
                {imovel.banheiros}
              </li>
            )}
            {imovel.vagas > 0 && (
              <li>
                <Car aria-hidden="true" />
                {imovel.vagas}
              </li>
            )}
            {m2 && (
              <li>
                <Ruler aria-hidden="true" />
                {m2} {imovel.areaConstruida ? "construídos" : "de terreno"}
              </li>
            )}
          </ul>
          {imovel.areaConstruida && imovel.areaTerreno ? (
            <p className="cartao-codigo">Terreno: {num(imovel.areaTerreno)} m²</p>
          ) : null}
          <div className="cartao-precos">
            {precos(imovel, finalidade).map((p) => (
              <p key={p.rotulo} className="cartao-preco">
                <span className="preco-rotulo">{p.rotulo}</span>
                <strong>{p.valor}</strong>
              </p>
            ))}
            {ehGamaPatrimonial(site) && imovel.precoVenda ? (
              <p style={{ margin: "2px 0 0 0", fontSize: "11px", color: "#059669", fontWeight: 600 }}>
                ✨ Consórcio disponível sem juros
              </p>
            ) : null}
          </div>
          {parcela !== null && (
            <p className={`cartao-parcela ${cabe === true ? "cabe" : cabe === false ? "nao-cabe" : ""}`}>
              {cabe === true && <Check aria-hidden="true" />}
              Primeira parcela estimada {reais(parcela)}/mês
              {cabe === false && <span> · acima do seu bolso</span>}
            </p>
          )}
          {parcela !== null && (
            <p className="cartao-codigo">
              Cenário SAC · {prazo} meses · {cfg.taxaReferenciaAnual.toLocaleString("pt-BR")}% a.a. · entrada{" "}
              {reais(Math.min(venda!, Math.max(bolso?.entrada ?? 0, venda! * 0.2)))}. Sem seguros/tarifas; não é oferta
              ou aprovação.
            </p>
          )}
          <p className="cartao-codigo">
            Condomínio: {imovel.valorCondominio != null ? `${reais(imovel.valorCondominio)}/mês` : "não informado"} ·
            IPTU: {imovel.iptuAnual != null ? `${reais(imovel.iptuAnual)}/ano` : "não informado"}
          </p>
          <p className="cartao-codigo">
            Cód. {imovel.codigo} · Atualização cadastral: {new Date(imovel.atualizadoEm).toLocaleDateString("pt-BR")}
          </p>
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
