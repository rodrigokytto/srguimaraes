import { type FormEvent, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const moeda = (v: number | null) =>
  v === null
    ? "Não informado ou acesso restrito"
    : (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export default function HistoricoImobiliario() {
  const [texto, setTexto] = useState(""),
    [busca, setBusca] = useState("");
  const [comprador, setComprador] = useState<Awaited<ReturnType<typeof api.dados.compradorContrato.mutate>> | null>(
    null,
  );
  const [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const vez = useRef(0);
  const consulta = useCarregar(() => api.dados.historicoImobiliario.mutate({ site: SITE, termo: busca }), [busca]);
  const pesquisar = (e: FormEvent) => {
    e.preventDefault();
    vez.current++;
    setComprador(null);
    setOcupado(false);
    setErro("");
    setBusca(texto.trim());
    consulta.recarregar();
  };
  const conferir = async (contratoId: string) => {
    const atual = ++vez.current;
    setComprador(null);
    setErro("");
    setOcupado(true);
    try {
      const p = await api.dados.compradorContrato.mutate({ site: SITE, contratoId });
      if (atual === vez.current) setComprador(p);
    } catch (e) {
      if (atual === vez.current) setErro(mensagemErro(e));
    } finally {
      if (atual === vez.current) setOcupado(false);
    }
  };
  if (consulta.erro) return <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Consultando imóveis e contratos confirmados da própria operação…" />;
  const d = consulta.dados;
  const nos = d.nos.slice(0, 18);
  const posicoes = new Map(nos.map((n, i) => [n.id, { x: 65 + (i % 6) * 140, y: 50 + Math.floor(i / 6) * 100 }]));
  return (
    <section className="grupo-cartao" aria-label="Imóveis e compras confirmadas da operação">
      <h2>Imóveis e contratos em Tangará da Serra</h2>
      <p>
        {d.totalImoveis} imóveis de TGA na origem · {d.encontrados} correspondem à busca · {d.imoveis.length} exibidos.
      </p>
      <p className="grupo-aviso">
        {d.coberturaExterna} Contrato confirmado é evidência operacional; não comprova registro de propriedade nem
        proprietário atual.
      </p>
      <form onSubmit={pesquisar} className="grupo-acoes">
        <label>
          Buscar imóvel, código ou bairro
          <input type="search" value={texto} maxLength={80} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <button type="submit" className="plat-botao" disabled={consulta.carregando}>
          Buscar no grafo imobiliário
        </button>
      </form>
      {d.fonteContratos === "pendente" && (
        <p>Fonte de contratos ainda não conectada. Não inferimos comprador pelo status do anúncio.</p>
      )}
      {d.contratosSemVinculo !== null && d.contratosSemVinculo > 0 && (
        <p>
          {d.contratosSemVinculo} contratos confirmados não possuem vínculo explícito de compra e venda. Eles não foram
          classificados como compras de imóveis.
        </p>
      )}
      {d.contratosSemImovelNoRecorte !== null && d.contratosSemImovelNoRecorte > 0 && (
        <p>
          {d.contratosSemImovelNoRecorte} contratos referenciam imóveis fora deste recorte ou sem imóvel disponível na
          origem.
        </p>
      )}
      {d.truncado && (
        <p>Visão limitada a 50 imóveis. Refine por código, título ou bairro para conferir outro recorte.</p>
      )}
      <svg
        className="grupo-grafo"
        viewBox="0 0 840 300"
        role="img"
        aria-label="Relações entre município, bairros, imóveis e contratos; sem pessoas no grafo"
      >
        {d.arestas
          .filter((a) => posicoes.has(a.de) && posicoes.has(a.para))
          .map((a) => (
            <line
              key={`${a.de}:${a.para}`}
              x1={posicoes.get(a.de)!.x}
              y1={posicoes.get(a.de)!.y}
              x2={posicoes.get(a.para)!.x}
              y2={posicoes.get(a.para)!.y}
              stroke="#aac4b8"
            />
          ))}
        {nos.map((n) => {
          const p = posicoes.get(n.id)!;
          return (
            <g key={n.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={n.tipo === "municipio" ? 18 : 10}
                fill={n.tipo === "contrato" ? "#366693" : "#0e6b57"}
              />
              <text x={p.x} y={p.y + 32} textAnchor="middle" fontSize="10">
                {n.rotulo.slice(0, 22)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="grupo-ajuda">
        Desenho resumido de até 18 entidades. A lista abaixo contém os imóveis e contratos deste recorte.
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {comprador && (
        <aside className="grupo-cartao" aria-label="Comprador do contrato consultado">
          <h3>Comprador informado no contrato</h3>
          <p>{comprador.nome}</p>
          <p>Confirmação em {comprador.confirmadoEm}. Consulta privada registrada em auditoria.</p>
          {comprador.pessoaId && (
            <Link to={`/plataforma/cliente-360/${comprador.pessoaId}`}>Abrir cadastro do comprador</Link>
          )}
        </aside>
      )}
      {d.imoveis.length === 0 && (
        <p>Nenhum imóvel neste recorte. Isso não significa ausência de compras no município.</p>
      )}
      <div className="tabela-rolagem">
        <table className="tabela">
          <caption>Acervo próprio e vínculos contratuais explícitos</caption>
          <thead>
            <tr>
              <th>Imóvel</th>
              <th>Características</th>
              <th>Preço anunciado</th>
              <th>Contratos de compra e venda</th>
            </tr>
          </thead>
          <tbody>
            {d.imoveis.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>
                    {i.codigo} · {i.titulo}
                  </strong>
                  <p>
                    {i.bairro ?? "Bairro não informado"} · situação no acervo: {i.statusAcervo}
                  </p>
                  <Link to={`/plataforma/dados?raiz=${i.id}`}>Ver entidade canônica</Link>
                </td>
                <td>
                  {i.tipo ?? "Tipo não informado"}
                  <p>
                    {i.area ?? "Área não informada"} m² · base {i.baseArea}
                  </p>
                </td>
                <td>
                  {moeda(i.precoAnunciadoCentavos)}
                  <p>
                    {i.precoAnunciadoM2 == null
                      ? "m² sem base suficiente"
                      : `${i.precoAnunciadoM2.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/m² anunciado`}
                  </p>
                  <small>
                    {i.fonte} · {new Date(i.observadoEm).toLocaleString("pt-BR")}
                  </small>
                </td>
                <td>
                  {!i.contratos.length
                    ? "Sem contrato de compra e venda confirmado vinculado"
                    : i.contratos.map((c) => (
                        <div key={c.contratoId}>
                          <p>
                            Contrato confirmado em {c.confirmadoEm} · valor contratual: {moeda(c.valorNegocioCentavos)}
                          </p>
                          {d.podeVerComprador ? (
                            <button
                              type="button"
                              className="plat-botao"
                              disabled={ocupado}
                              onClick={() => void conferir(c.contratoId)}
                            >
                              Consultar comprador deste contrato
                            </button>
                          ) : (
                            <p>Identificação do comprador restrita à equipe autorizada.</p>
                          )}
                        </div>
                      ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
