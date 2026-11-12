import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, type Saidas, SITE } from "../lib/api";
import { num, precos, TIPOS } from "../lib/formato";

type Ficha = Saidas["admin"]["imoveis"]["obter"]["imovel"];

export function EstudioFichaImovel({ id }: { id: string }) {
  const [ficha, setFicha] = useState<Ficha>();
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let ativo = true;
    api.imobiliaria.admin.imoveis.obter.query({ site: SITE, id }).then(
      (r) => {
        if (ativo) setFicha(r.imovel);
      },
      () => {
        if (ativo) setFalhou(true);
      },
    );
    return () => {
      ativo = false;
    };
  }, [id]);

  if (!ficha)
    return <p role="status">{falhou ? "A ficha do imóvel está indisponível." : "Carregando a ficha do imóvel…"}</p>;

  const detalhes = [
    ficha.quartos ? `${ficha.quartos} quartos` : "",
    ficha.suites ? `${ficha.suites} suítes` : "",
    ficha.banheiros ? `${ficha.banheiros} banheiros` : "",
    ficha.vagas ? `${ficha.vagas} vagas` : "",
    ficha.areaConstruida ? `${num(ficha.areaConstruida)} m² construídos` : "",
    ficha.areaTerreno ? `${num(ficha.areaTerreno)} m² de terreno` : "",
  ].filter(Boolean);
  const fotos = [
    ...new Map([...ficha.fotos].sort((a, b) => a.ordem - b.ordem).map((foto) => [foto.url, foto])).values(),
  ];
  return (
    <section className="ev-ficha-imovel" aria-label="Ficha vinculada ao vídeo">
      <header>
        <p>
          {ficha.codigo} · {TIPOS[ficha.tipo]}
        </p>
        <h2>{ficha.titulo}</h2>
        <p>
          {ficha.bairro} · {ficha.cidade}/{ficha.uf}
        </p>
        {precos(ficha).map((item) => (
          <p key={item.rotulo}>
            {item.rotulo} · {item.valor}
          </p>
        ))}
      </header>
      {detalhes.length > 0 && <p>{detalhes.join(" · ")}</p>}
      {ficha.descricao && (
        <details>
          <summary>Descrição do imóvel</summary>
          <p>{ficha.descricao}</p>
        </details>
      )}
      {ficha.caracteristicas.length > 0 && <p>{ficha.caracteristicas.join(" · ")}</p>}
      <details open>
        <summary>Fotos cadastradas ({fotos.length})</summary>
        <div className="ev-ficha-fotos">
          {fotos.map((foto, i) => (
            <Foto key={foto.url} src={foto.url} alt={foto.legenda || `Foto ${i + 1} do imóvel`} />
          ))}
        </div>
      </details>
      <Link to={`/plataforma/imoveis?q=${encodeURIComponent(ficha.codigo)}`}>Voltar ao imóvel</Link>
    </section>
  );
}
