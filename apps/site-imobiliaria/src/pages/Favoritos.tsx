import { Heart } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CartaoImovel } from "../components/CartaoImovel";
import { PerfilComparacao } from "../components/PerfilComparacao";
import { api, type ImovelPublico, SITE } from "../lib/api";
import { resumoComparacao } from "../lib/comparacao";
import { useFavoritos } from "../lib/favoritos";
import { area, precos, reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import {
  avaliarPerfil,
  codigosCompartilhados,
  ordenarPorPerfil,
  type PerfilComparacao as Perfil,
} from "../lib/perfil-comparacao";
import { useSeo } from "../lib/seo";
import { videosDoImovel } from "../lib/videos";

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
  { rotulo: "Vídeos", valor: (i) => String(videosDoImovel(i).length) },
  {
    rotulo: "Conservação",
    valor: (i) =>
      (({ excelente: "Excelente", boa: "Boa", requer_reforma: "Requer reforma" }) as Record<string, string>)[
        i.fichaDetalhada?.conservacao ?? ""
      ] ?? "Não informada",
  },
  {
    rotulo: "Acessibilidade",
    valor: (i) =>
      (({ sim: "Sim", parcial: "Parcial", nao: "Não" }) as Record<string, string>)[
        i.fichaDetalhada?.acessibilidade ?? ""
      ] ?? "Não informada",
  },
  {
    rotulo: "Mobiliado",
    valor: (i) =>
      (({ sim: "Sim", parcial: "Parcialmente", nao: "Não" }) as Record<string, string>)[
        i.fichaDetalhada?.mobiliado ?? ""
      ] ?? "Não informado",
  },
  {
    rotulo: "Elevador",
    valor: (i) =>
      i.fichaDetalhada?.elevador === undefined ? "Não informado" : i.fichaDetalhada.elevador ? "Sim" : "Não",
  },
  {
    rotulo: "Andar",
    valor: (i) =>
      i.fichaDetalhada?.andar === undefined
        ? "Não informado"
        : i.fichaDetalhada.andar === 0
          ? "Térreo"
          : String(i.fichaDetalhada.andar),
  },
  {
    rotulo: "Ambientes descritos",
    valor: (i) => i.fichaDetalhada?.ambientes?.map((a) => a.nome).join(", ") || "Não informados",
  },
  { rotulo: "Destaques", valor: (i) => i.caracteristicas.slice(0, 4).join(", ") || "—" },
];

export function Favoritos() {
  useSeo({ titulo: "Meus favoritos" });
  const { lista } = useFavoritos();
  const [params] = useSearchParams();
  const compartilhada = params.has("imoveis");
  const codigos = compartilhada ? codigosCompartilhados(params.get("imoveis")) : lista;
  const [comparar, setComparar] = useState(compartilhada);
  const [perfil, setPerfil] = useState<Perfil>({ finalidade: "venda" });
  const [linkSelecao, setLinkSelecao] = useState("");
  const [aviso, setAviso] = useState("");
  const r = useCarregar(
    () => (codigos.length ? api.imobiliaria.publico.porCodigos.query({ site: SITE, codigos }) : Promise.resolve([])),
    [codigos.join(",")],
  );
  const recebidos = (r.dados ?? [])
    .filter((i) => codigos.includes(i.codigo))
    .sort((a, b) => codigos.indexOf(a.codigo) - codigos.indexOf(b.codigo));
  const imoveis = comparar ? ordenarPorPerfil(recebidos, perfil) : recebidos;
  async function compartilhar() {
    const endereco = new URL("/favoritos", window.location.origin);
    endereco.searchParams.set("imoveis", imoveis.map((i) => i.codigo).join(","));
    setLinkSelecao(endereco.href);
    try {
      await navigator.clipboard.writeText(endereco.href);
      setAviso("Link da seleção copiado.");
    } catch {
      setAviso("Copie o link abaixo para compartilhar a seleção.");
    }
  }

  return (
    <div className="conteudo pagina">
      <div className="secao-topo">
        <div>
          <h1>{compartilhada ? "Seleção compartilhada" : "Meus favoritos"}</h1>
          <p className="nota">
            {compartilhada
              ? "Consulta ao acervo atual. Seus favoritos neste aparelho são preservados."
              : "Ficam guardados só neste aparelho."}
          </p>
        </div>
        {imoveis.length > 1 && (
          <button type="button" className="botao botao-contorno" onClick={() => setComparar(!comparar)}>
            {comparar ? "Ver em cartões" : `Comparar ${imoveis.length} imóveis`}
          </button>
        )}
      </div>
      {imoveis.length > 0 && (
        <div className="compartilhar-selecao">
          <button type="button" className="botao botao-contorno" onClick={compartilhar}>
            Compartilhar seleção
          </button>
          {linkSelecao && (
            <div className="campo">
              <label htmlFor="link-selecao">Link da seleção</label>
              <input id="link-selecao" readOnly value={linkSelecao} onFocus={(e) => e.target.select()} />
            </div>
          )}
          {aviso && <p role="status">{aviso}</p>}
          <p className="nota">O link contém somente códigos de imóveis. Contatos e preferências não são incluídos.</p>
        </div>
      )}
      {comparar && imoveis.length > 1 && <PerfilComparacao valor={perfil} onChange={setPerfil} />}
      {r.carregando && <p role="status">Consultando os anúncios disponíveis…</p>}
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
      {!codigos.length && (
        <div className="vazio">
          <Heart aria-hidden="true" />
          <h2>{compartilhada ? "Seleção inválida ou vazia" : "Nenhum imóvel guardado"}</h2>
          <p>Toque no coração dos anúncios para juntar aqui os que você quer comparar ou mostrar para a família.</p>
          <Link className="botao" to="/imoveis">
            Ver imóveis
          </Link>
        </div>
      )}
      {comparar && imoveis.length > 1 && (
        <section aria-label="Resumo da seleção" className="resumo-perfil">
          <h2>Suas opções em um olhar</h2>
          <div className="resumo-perfil-grade">
            {imoveis.slice(0, 3).map((i) => {
              const a = avaliarPerfil(i, perfil);
              return (
                <article key={i.id}>
                  <span className="codigo">{i.codigo}</span>
                  <h3>
                    <Link to={`/imovel/${i.slug}`}>{i.titulo}</Link>
                  </h3>
                  <strong>{a.atendidos} critério(s) atendido(s)</strong>
                  <p>
                    {a.naoAtendidos} não atendido(s) · {a.aConfirmar} a confirmar
                  </p>
                  <p className="nota">
                    {a.naoAtendidos
                      ? "Confira os critérios não atendidos antes de avançar."
                      : a.aConfirmar
                        ? "Peça à equipe as informações que faltam."
                        : "Confirme a disponibilidade e conheça o imóvel."}
                  </p>
                </article>
              );
            })}
          </div>
          <p className="nota">
            Resumo de até três opções na ordem do seu perfil. A tabela abaixo mostra todos os imóveis. No celular,
            deslize a tabela para os lados.
          </p>
        </section>
      )}
      {comparar && imoveis.length > 1 ? (
        <div className="tabela-rolagem">
          <table className="comparar">
            <caption>Comparação dos anúncios pelas suas prioridades</caption>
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
              <tr>
                <th scope="row">Seu perfil: critérios e pendências</th>
                {imoveis.map((i) => {
                  const a = avaliarPerfil(i, perfil);
                  return (
                    <td key={i.id}>
                      <strong>
                        {a.atendidos} atendido(s) · {a.naoAtendidos} não atendido(s) · {a.aConfirmar} a confirmar
                      </strong>
                      <details>
                        <summary>Ver motivos de {i.codigo}</summary>
                        <ul>
                          {a.criterios.map((c) => (
                            <li key={c.nome}>
                              <strong>
                                {c.nome}:{" "}
                                {c.estado === "atende"
                                  ? "Atende"
                                  : c.estado === "nao_atende"
                                    ? "Não atende"
                                    : "A confirmar"}
                              </strong>
                              <p>{c.motivo}</p>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </td>
                  );
                })}
              </tr>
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
      {codigos.length > imoveis.length && !r.carregando && !r.erro && (
        <p className="nota">
          {codigos.length - imoveis.length} imóvel(is) da seleção não está(ão) disponível(is) nesta consulta. Confirme a
          disponibilidade com a equipe.
        </p>
      )}
    </div>
  );
}
