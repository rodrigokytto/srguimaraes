import { Heart } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CartaoImovel } from "../components/CartaoImovel";
import { api, type ImovelPublico, SITE } from "../lib/api";
import { resumoComparacao } from "../lib/comparacao";
import { useFavoritos } from "../lib/favoritos";
import { area, precos, reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useSeo } from "../lib/seo";

const LINHAS: { rotulo: string; valor: (i: ImovelPublico) => string }[] = [
  { rotulo: "Tipo", valor: (i) => TIPOS[i.tipo] ?? i.tipo },
  { rotulo: "Bairro", valor: (i) => i.bairro },
  {
    rotulo: "Preço",
    valor: (i) =>
      precos(i)
        .map((p) => `${p.rotulo}: ${p.valor}`)
        .join(" / "),
  },
  { rotulo: "Área", valor: (i) => area(i) ?? "—" },
  {
    rotulo: "Venda por m²",
    valor: (i) => {
      const r = resumoComparacao(i);
      return r.precoM2 === null ? "Não calculável" : `${reais(r.precoM2, true)}/m² · área ${r.baseArea}`;
    },
  },
  {
    rotulo: "Aluguel + condomínio + IPTU/mês",
    valor: (i) => {
      const r = resumoComparacao(i);
      return r.custoLocacao === null ? "Não calculável com os dados disponíveis" : reais(r.custoLocacao, true);
    },
  },
  {
    rotulo: "Condomínio + IPTU/mês (sem financiamento)",
    valor: (i) => {
      const r = resumoComparacao(i);
      return r.manutencao === null ? "Valores incompletos" : reais(r.manutencao, true);
    },
  },
  {
    rotulo: "Dados a confirmar",
    valor: (i) => resumoComparacao(i).pendencias.join(", ") || "Custos e área informados no anúncio",
  },
  {
    rotulo: "Quartos",
    valor: (i) => (i.quartos ? `${i.quartos}${i.suites ? ` (${i.suites} suíte${i.suites > 1 ? "s" : ""})` : ""}` : "—"),
  },
  { rotulo: "Banheiros", valor: (i) => (i.banheiros ? String(i.banheiros) : "—") },
  { rotulo: "Vagas", valor: (i) => (i.vagas ? String(i.vagas) : "—") },
  {
    rotulo: "Condomínio",
    valor: (i) => (i.valorCondominio != null ? reais(i.valorCondominio, true) : "Não informado"),
  },
  { rotulo: "Financiamento", valor: (i) => (i.aceitaFinanciamento ? "Aceita" : "—") },
  { rotulo: "Destaques", valor: (i) => i.caracteristicas.slice(0, 4).join(", ") || "—" },
];

export function Favoritos() {
  useSeo({ titulo: "Meus favoritos" });
  const { lista } = useFavoritos();
  const [comparar, setComparar] = useState(false);
  const r = useCarregar(
    () =>
      lista.length ? api.imobiliaria.publico.porCodigos.query({ site: SITE, codigos: lista }) : Promise.resolve([]),
    [lista.join(",")],
  );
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
      {r.erro && (
        <div role="alert">
          <p>{r.erro}</p>
          <button type="button" className="botao" onClick={r.recarregar}>
            Tentar carregar favoritos novamente
          </button>
        </div>
      )}
      {imoveis.length > 1 && (
        <section className="grupo-cartao" aria-label="Guia de decisão">
          <h2>Compare o custo, não só o anúncio</h2>
          <p>
            Veja preço por m², despesas mensais e informações que precisam ser confirmadas. Compare imóveis de mesmo
            tipo, região e base de área.
          </p>
          <p className="nota">
            Valores anunciados. IPTU anual dividido por 12; não inclui seguros, consumo, tarifas ou financiamento.
            Custos ausentes ficam como não calculáveis. A comparação usa seus favoritos do nosso acervo.
          </p>
        </section>
      )}
      {!lista.length && (
        <div className="vazio">
          <Heart aria-hidden="true" />
          <h2>Nenhum imóvel guardado</h2>
          <p>Toque no coração dos anúncios para juntar aqui os que você quer comparar ou mostrar para a família.</p>
          <Link className="botao" to="/imoveis">
            Ver imóveis
          </Link>
        </div>
      )}
      {comparar && imoveis.length > 1 ? (
        <div className="tabela-rolagem">
          <table className="comparar">
            <thead>
              <tr>
                <th scope="col">
                  <span className="so-leitor">Item</span>
                </th>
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
                  {imoveis.map((i) => (
                    <td key={i.id}>{l.valor(i)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grade-cartoes">
          {imoveis.map((i) => (
            <CartaoImovel key={i.id} imovel={i} />
          ))}
        </div>
      )}
      {lista.length > imoveis.length && !r.carregando && !r.erro && (
        <p className="nota">
          {lista.length - imoveis.length} imóvel(is) guardado(s) não está(ão) disponível(is) nesta consulta. Confirme a
          disponibilidade com a equipe.
        </p>
      )}
    </div>
  );
}
