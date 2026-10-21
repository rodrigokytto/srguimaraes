import { AlertTriangle, CheckCircle2, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, SITE } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { ErroPainel } from "./Resumo";

export const STATUS: Record<string, string> = {
  rascunho: "Rascunho",
  publicado: "No site",
  reservado: "Reservado",
  vendido: "Vendido",
  alugado: "Alugado",
  inativo: "Fora do ar",
};

export function Imoveis() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const [texto, setTexto] = useState("");
  const [busca, setBusca] = useState("");
  const r = useCarregar(
    () => api.imobiliaria.admin.imoveis.listar.query({ site: SITE, status: status ? [status as never] : undefined, texto: busca || undefined }),
    [status, busca],
  );
  if (r.erro) return <ErroPainel mensagem={r.erro} />;
  return (
    <div className="painel-pagina">
      <div className="secao-topo">
        <h1>Imóveis</h1>
        <Link className="botao" to="/painel/imoveis/novo"><Plus aria-hidden="true" /> Cadastrar imóvel</Link>
      </div>
      <div className="painel-filtros">
        <form onSubmit={(e) => { e.preventDefault(); setBusca(texto.trim()); }}>
          <label htmlFor="busca-painel" className="so-leitor">Buscar</label>
          <input id="busca-painel" placeholder="Código, título ou bairro" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </form>
        <div className="pilulas">
          {["", "publicado", "rascunho", "reservado", "vendido", "alugado", "inativo"].map((s) => (
            <button key={s || "todos"} type="button" className={status === s ? "ativo" : ""} onClick={() => setParams(s ? { status: s } : {})}>
              {s ? STATUS[s] : "Todos"}
            </button>
          ))}
        </div>
      </div>
      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : r.dados.length === 0 ? (
        <div className="vazio"><p>Nenhum imóvel com esse filtro.</p></div>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col"><span className="so-leitor">Foto</span></th>
                <th scope="col">Imóvel</th>
                <th scope="col">Preço</th>
                <th scope="col">Situação</th>
                <th scope="col">Visitas no site</th>
                <th scope="col">Anúncio</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.map((i) => (
                <tr key={i.id}>
                  <td className="tabela-foto"><Foto src={i.fotos[0]?.url} alt="" /></td>
                  <td>
                    <Link to={`/painel/imoveis/${i.id}`} className="tabela-titulo">{i.titulo}</Link>
                    <small>{i.codigo} · {TIPOS[i.tipo]} · {i.bairro}</small>
                  </td>
                  <td>{precos(i).map((p) => <span key={p.rotulo} className="bloco">{p.valor}</span>)}</td>
                  <td><span className={`status status-${i.status}`}>{STATUS[i.status]}</span></td>
                  <td>{i.visualizacoes}</td>
                  <td>
                    {i.validacao.ok ? (
                      <span className="ok-texto" title={i.validacao.avisos.join(" ")}><CheckCircle2 aria-hidden="true" /> {i.validacao.avisos.length ? `${i.validacao.avisos.length} sugestão(ões)` : "Completo"}</span>
                    ) : (
                      <span className="erro-texto" title={i.validacao.erros.join(" ")}><AlertTriangle aria-hidden="true" /> Falta {i.validacao.erros.length}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
