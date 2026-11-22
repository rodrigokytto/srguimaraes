import { useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";

export default function ProspeccaoEmpresas() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const [busca, setBusca] = useState(""),
    [filtro, setFiltro] = useState(""),
    [pagina, setPagina] = useState(1),
    [mostrar, setMostrar] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState(""),
    [erro, setErro] = useState("");
  const [decisao, setDecisao] = useState<{ cnpj: string; suprimida: boolean } | null>(null),
    [motivo, setMotivo] = useState("");
  const r = useCarregar(
    () => api.integracoes.prospeccao.consultar.query({ site: SITE, busca: filtro, pagina, mostrarSuprimidas: mostrar }),
    [filtro, pagina, mostrar],
  );
  const executar = async (acao: () => Promise<unknown>, mensagem: string) => {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await acao();
      setAviso(mensagem);
      setDecisao(null);
      setMotivo("");
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
      r.recarregar();
    } finally {
      setOcupado(false);
    }
  };
  return (
    <section id="prospeccao" className="grupo-cartao" aria-labelledby="titulo-prospeccao">
      <h2 id="titulo-prospeccao">Empresas de TGA para qualificação</h2>
      <p>
        Descubra estabelecimentos por atividade e bairro. A IA e os agentes podem consultar os sinais salvos; nenhuma
        mensagem é enviada e nenhuma pessoa é cadastrada automaticamente.
      </p>
      <p className="grupo-ajuda">
        Fonte: dados abertos da Receita via API comunitária Minha Receita, sem garantia de disponibilidade. Não é
        consulta oficial em tempo real. Sócios, documentos e contatos pessoais são descartados.
      </p>
      <p>
        Habilite ou pause <strong>Empresas de TGA</strong> no controle de agentes acima. A coleta diária retoma até
        2.048 registros por rodada; “Continuar coleta” permite avançar agora.
      </p>
      <div className="grupo-acoes">
        <button
          type="button"
          className="plat-botao"
          disabled={!pode || ocupado}
          onClick={() =>
            executar(
              () => api.integracoes.prospeccao.coletar.mutate({ site: SITE, confirmado: true }),
              "Rodada concluída. Confira a cobertura e a data da base abaixo.",
            )
          }
        >
          {ocupado ? "Aguarde…" : "Continuar coleta"}
        </button>
        <button
          type="button"
          className="plat-botao"
          disabled={ocupado || !temPermissao(ambiente, "dados.importar")}
          onClick={() =>
            executar(
              () => api.integracoes.prospeccao.projetar.mutate({ site: SITE, confirmado: true }),
              "Cadastros projetados no grafo com fonte e situação; sem alerta de compra ou intenção presumida.",
            )
          }
        >
          Atualizar grafo
        </button>
        <Link to="/plataforma/negocios">Qualificar na Central de negócios</Link>
      </div>
      {erro ? <p role="alert">{erro}</p> : null}
      <p role="status">{aviso}</p>
      {r.erro ? <p role="alert">{r.erro}</p> : null}
      {r.dados ? (
        <>
          <p>
            <strong>{r.dados.totalColetado} estabelecimentos salvos</strong> ·{" "}
            {r.dados.cobertura.concluida
              ? "Paginação da fonte concluída"
              : "Cobertura parcial — não representa toda a cidade"}{" "}
            · {r.dados.cobertura.paginas} páginas
          </p>
          <p>
            Competência da base: {r.dados.cobertura.dataBase?.slice(0, 7) ?? "ainda não consultada"}. Última tentativa:{" "}
            {r.dados.cobertura.tentativaEm
              ? new Date(r.dados.cobertura.tentativaEm).toLocaleString("pt-BR")
              : "nenhuma"}
            . {r.dados.cobertura.detalhe}
          </p>
          {r.dados.cobertura.retomarEm ? (
            <p>Nova tentativa a partir de {new Date(r.dados.cobertura.retomarEm).toLocaleString("pt-BR")}.</p>
          ) : null}
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              setFiltro(busca);
              setPagina(1);
            }}
          >
            <label>
              Buscar empresa, CNPJ, atividade ou bairro
              <input value={busca} maxLength={100} onChange={(ev) => setBusca(ev.target.value)} />
            </label>
            <button className="plat-botao" type="submit">
              Filtrar empresas
            </button>
          </form>
          <label>
            <input
              type="checkbox"
              checked={mostrar}
              onChange={(ev) => {
                setMostrar(ev.target.checked);
                setPagina(1);
              }}
            />{" "}
            Mostrar excluídas da prospecção
          </label>
          <p>
            {r.dados.total} registros nesta seleção. {r.dados.aviso}
          </p>
          <div className="prospeccao-lista">
            {r.dados.empresas.map((x) => (
              <article className="grupo-cartao" key={x.cnpj}>
                <h3>{x.nome}</h3>
                <p>
                  CNPJ {x.cnpj} · {x.bairro}
                  {x.porte ? ` · ${x.porte}` : ""}
                  {typeof x.capitalSocial === "number" && x.capitalSocial > 0
                    ? ` · Capital: R$ ${x.capitalSocial.toLocaleString("pt-BR")}`
                    : ""}
                </p>
                <p>
                  {x.atividade} · CNAE {x.cnae}
                </p>
                <p>
                  {x.situacao === 2 ? "Cadastro ativo" : "Cadastro não ativo"}
                  {x.defasada ? " · Base defasada" : ""}
                  {x.suprimida ? " · Não prospectar" : ""}
                </p>
                <p>Interesse e canal comercial ainda não confirmados.</p>
                <a href={x.url} target="_blank" rel="noreferrer">
                  Conferir cadastro na fonte
                </a>{" "}
                <button
                  type="button"
                  className="plat-botao"
                  disabled={!pode || ocupado}
                  onClick={() => {
                    setDecisao({ cnpj: x.cnpj, suprimida: !x.suprimida });
                    setMotivo("");
                  }}
                >
                  {x.suprimida ? "Reconsiderar prospecção" : "Não prospectar"}
                </button>
              </article>
            ))}
          </div>
          {!r.dados.empresas.length ? (
            <p>Nenhuma empresa nesta seleção. Confira se o agente foi habilitado e se já houve uma coleta válida.</p>
          ) : null}
          <nav aria-label="Páginas de empresas">
            <button type="button" className="plat-botao" disabled={pagina <= 1} onClick={() => setPagina((n) => n - 1)}>
              Anterior
            </button>{" "}
            Página {pagina} de {Math.max(1, r.dados.paginas)}{" "}
            <button
              type="button"
              className="plat-botao"
              disabled={pagina >= r.dados.paginas}
              onClick={() => setPagina((n) => n + 1)}
            >
              Próxima
            </button>
          </nav>
        </>
      ) : (
        <p>Consultando empresas salvas…</p>
      )}
      {decisao ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            executar(
              () => api.integracoes.prospeccao.decidir.mutate({ site: SITE, ...decisao, motivo, confirmado: true }),
              "Decisão registrada. A coleta não desfaz a exclusão da prospecção.",
            );
          }}
        >
          <h3>{decisao.suprimida ? "Confirmar exclusão da prospecção" : "Confirmar reconsideração"}</h3>
          <label>
            Motivo
            <input
              required
              minLength={5}
              maxLength={300}
              value={motivo}
              onChange={(ev) => setMotivo(ev.target.value)}
            />
          </label>
          <button type="submit" className="plat-botao" disabled={ocupado || motivo.trim().length < 5}>
            Confirmar decisão
          </button>
          <button type="button" className="plat-botao" onClick={() => setDecisao(null)}>
            Desistir
          </button>
        </form>
      ) : null}
    </section>
  );
}
