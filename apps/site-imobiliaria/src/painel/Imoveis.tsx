import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, CheckCircle2, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, type ImovelAdmin, SITE } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "./gestao/rotas";
import { TabelaGestao } from "./gestao/TabelaGestao";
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
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();
  const statusParametro = params.get("status") ?? "";
  const status = Object.hasOwn(STATUS, statusParametro) ? (statusParametro as ImovelAdmin["status"]) : "";
  const busca = params.get("q") ?? "";
  const [texto, setTexto] = useState(busca);
  const r = useCarregar(
    () =>
      api.imobiliaria.admin.imoveis.listar.query({
        site: SITE,
        status: status ? [status] : undefined,
        texto: busca || undefined,
      }),
    [status, busca],
  );
  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  return (
    <div className="painel-pagina">
      <div className="secao-topo">
        <h1>Imóveis</h1>
        <Link className="botao" to={`${raiz}/imoveis/novo`}>
          <Plus aria-hidden="true" /> Cadastrar imóvel
        </Link>
      </div>
      <div className="painel-filtros">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const proximo = new URLSearchParams(params);
            texto.trim() ? proximo.set("q", texto.trim()) : proximo.delete("q");
            setParams(proximo);
          }}
        >
          <label htmlFor="busca-painel" className="so-leitor">
            Buscar
          </label>
          <input
            id="busca-painel"
            placeholder="Código, título ou bairro"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit" className="botao botao-contorno">
            Buscar
          </button>
        </form>
        <div className="pilulas">
          {["", "publicado", "rascunho", "reservado", "vendido", "alugado", "inativo"].map((s) => (
            <button
              key={s || "todos"}
              type="button"
              aria-pressed={status === s}
              className={status === s ? "ativo" : ""}
              onClick={() => {
                const proximo = new URLSearchParams(params);
                s ? proximo.set("status", s) : proximo.delete("status");
                setParams(proximo);
              }}
            >
              {s ? STATUS[s] : "Todos"}
            </button>
          ))}
        </div>
      </div>
      {!r.dados ? (
        <span className="girando" aria-busy="true" />
      ) : r.dados.length === 0 ? (
        <div className="vazio">
          <p>Nenhum imóvel com esse filtro.</p>
        </div>
      ) : (
        <>
          <div className="imoveis-desktop">
            <TabelaGestao dados={r.dados} colunas={COLUNAS_IMOVEIS} nome="Acervo de imóveis" />
          </div>
          <ListaMovel dados={r.dados} />
        </>
      )}
    </div>
  );
}

const COLUNAS_IMOVEIS: ColumnDef<ImovelAdmin>[] = [
  {
    id: "foto",
    header: () => <span className="so-leitor">Foto</span>,
    enableSorting: false,
    cell: ({ row: { original: i } }) => (
      <div className="tabela-foto">
        <Foto src={i.fotos[0]?.url} alt="" />
      </div>
    ),
  },
  { accessorKey: "titulo", header: "Imóvel", cell: ({ row: { original: i } }) => <CelulaImovel imovel={i} /> },
  {
    id: "preco",
    accessorFn: (i) => i.precoVenda ?? i.precoAluguel ?? 0,
    header: "Preço",
    cell: ({ row: { original: i } }) => (
      <>
        {precos(i).map((p) => (
          <span key={p.rotulo} className="bloco">
            {p.valor}
          </span>
        ))}
      </>
    ),
  },
  {
    accessorKey: "status",
    header: "Situação",
    cell: ({ row: { original: i } }) => <span className={`status status-${i.status}`}>{STATUS[i.status]}</span>,
  },
  { accessorKey: "visualizacoes", header: "Visitas no site" },
  {
    id: "validacao",
    header: "Anúncio",
    enableSorting: false,
    cell: ({ row: { original: i } }) =>
      i.validacao.ok ? (
        <span className="ok-texto" title={i.validacao.avisos.join(" ")}>
          <CheckCircle2 aria-hidden="true" />
          {i.validacao.avisos.length ? `${i.validacao.avisos.length} sugestão(ões)` : "Completo"}
        </span>
      ) : (
        <span className="erro-texto" title={i.validacao.erros.join(" ")}>
          <AlertTriangle aria-hidden="true" /> Falta {i.validacao.erros.length}
        </span>
      ),
  },
];

function CelulaImovel({ imovel: i }: { imovel: ImovelAdmin }) {
  const raiz = useRaizGestao();
  return (
    <>
      <Link to={`${raiz}/imoveis/${i.id}`} className="tabela-titulo">
        {i.titulo}
      </Link>
      <small>
        {i.codigo} · {TIPOS[i.tipo]} · {i.bairro}
      </small>
    </>
  );
}

function ListaMovel({ dados }: { dados: ImovelAdmin[] }) {
  const raiz = useRaizGestao();
  const [limite, setLimite] = useState(12);
  return (
    <section className="imoveis-movel" aria-label="Imóveis em cartões">
      <p>
        {Math.min(limite, dados.length)} de {dados.length} imóveis
      </p>
      {dados.slice(0, limite).map((i) => (
        <article className="imovel-movel" key={i.id}>
          <Foto src={i.fotos[0]?.url} alt="" />
          <div>
            <small>
              {i.codigo} · {STATUS[i.status]}
            </small>
            <h2>
              <Link to={`${raiz}/imoveis/${i.id}`}>{i.titulo}</Link>
            </h2>
            <p>
              {precos(i)
                .map((p) => p.valor)
                .join(" · ")}
            </p>
            <p>
              {i.bairro} · {i.validacao.ok ? "Cadastro válido" : "Cadastro com pendências"}
            </p>
          </div>
        </article>
      ))}
      {dados.length > limite && (
        <button type="button" className="plat-botao sec" onClick={() => setLimite(limite + 12)}>
          Mostrar mais imóveis
        </button>
      )}
    </section>
  );
}
