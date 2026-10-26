import { useEffect, useRef, useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { ConhecimentoEditor } from "./ConhecimentoEditor";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./conhecimento.css";

type Resumo = Awaited<ReturnType<typeof api.ia.conhecimento.resumo.query>>;
type Revisao = Awaited<ReturnType<typeof api.ia.conhecimento.obter.query>>;
type Resultado = Awaited<ReturnType<typeof api.ia.conhecimento.buscar.mutate>>;
export default function Conhecimento() {
  const referenciaRevisao = useRef<HTMLHeadingElement>(null);
  const r = useCarregar(() => api.ia.conhecimento.resumo.query({ site: SITE }), []);
  const [editor, setEditor] = useState<Resumo["versoes"][number] | "novo" | null>(null);
  const [revisao, setRevisao] = useState<Revisao | null>(null),
    [resultado, setResultado] = useState<Resultado | null>(null);
  const [consulta, setConsulta] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  async function acao(fn: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await fn();
      setAviso(sucesso);
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  }
  useEffect(() => {
    if (revisao) {
      referenciaRevisao.current?.focus();
      referenciaRevisao.current?.scrollIntoView({ block: "start" });
    }
  }, [revisao]);
  const abrir = (id: string) =>
    acao(async () => setRevisao(await api.ia.conhecimento.obter.query({ site: SITE, id })), "");
  const atualizar = () => {
    setRevisao(null);
    setResultado(null);
    r.recarregar();
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando a base de conhecimento…" />;
  const dados = r.dados;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="plat-sobrancelha">Inteligência da empresa</span>
          <h1>Base de conhecimento</h1>
          <p>Documentos revisados e trechos com fonte para apoiar a equipe e os agentes.</p>
        </div>
        {dados.podeGerenciar && (
          <button
            className="plat-botao"
            type="button"
            disabled={ocupado}
            onClick={() => {
              setEditor("novo");
              setRevisao(null);
            }}
          >
            Novo documento
          </button>
        )}
      </header>
      {erro && (
        <p className="grupo-alerta erro" role="alert">
          {erro}
        </p>
      )}
      {aviso && (
        <p className="grupo-alerta" role="status">
          {aviso}
        </p>
      )}
      <section className="grupo-cartao">
        <h2>Consultar documentos</h2>
        <p>A busca apresenta trechos das versões aprovadas que você pode acessar nesta empresa.</p>
        <form
          className="grupo-acoes conhecimento-busca"
          onSubmit={(e) => {
            e.preventDefault();
            acao(async () => {
              setResultado(null);
              setResultado(await api.ia.conhecimento.buscar.mutate({ site: SITE, consulta }));
            }, "");
          }}
        >
          <label className="conhecimento-consulta">
            Pesquisar nos documentos
            <input
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Ex.: repasse aluguel"
              minLength={2}
              maxLength={300}
              required
              disabled={ocupado}
            />
          </label>
          <button className="plat-botao" type="submit" disabled={ocupado}>
            {ocupado ? "Aguarde…" : "Pesquisar"}
          </button>
        </form>
      </section>
      {resultado && (
        <section aria-label="Fontes encontradas" className="grupo-documentos">
          <h2>Fontes encontradas ({resultado.fontes.length})</h2>
          {!resultado.fontes.length && (
            <p className="grupo-cartao">
              Nenhum trecho autorizado encontrado. Tente outros termos ou confira os documentos aprovados.
            </p>
          )}
          {resultado.fontes.map((f) => (
            <article className="grupo-cartao" key={f.id}>
              <h3>{f.titulo}</h3>
              <p>
                {f.origem} · Versão {f.versao} · Página {f.pagina}
              </p>
              <blockquote className="conhecimento-trecho">{f.trecho}</blockquote>
              <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => abrir(f.versaoId)}>
                Abrir fonte
              </button>
            </article>
          ))}
        </section>
      )}
      {editor && dados.podeGerenciar && (
        <ConhecimentoEditor
          key={editor === "novo" ? "novo" : editor.id}
          documento={editor === "novo" ? undefined : editor}
          ocupado={ocupado}
          cancelar={() => setEditor(null)}
          salvar={async (entrada) =>
            acao(async () => {
              await api.ia.conhecimento.registrar.mutate({ site: SITE, dados: entrada });
              setEditor(null);
              atualizar();
            }, "Documento salvo para revisão. Confira o conteúdo antes de aprovar.")
          }
        />
      )}
      {revisao && (
        <section className="grupo-cartao" aria-label="Conferir versão">
          <div className="grupo-topo">
            <div>
              <h2 ref={referenciaRevisao} tabIndex={-1}>
                Conferir versão
              </h2>
              <h3>{revisao.titulo}</h3>
              <p>
                {revisao.origem} · Versão {revisao.numero}
              </p>
            </div>
            <button className="plat-botao sec" type="button" disabled={ocupado} onClick={() => setRevisao(null)}>
              Fechar fonte
            </button>
          </div>
          {revisao.trechos.map((t) => (
            <div key={t.id}>
              <h4>Página {t.pagina}</h4>
              <p className="conhecimento-trecho">{t.texto}</p>
            </div>
          ))}
          <details>
            <summary>Identificação e histórico da versão</summary>
            <p className="conhecimento-hash">Hash: {revisao.hashConteudo}</p>
            <ul>
              {revisao.historico.map((h) => (
                <li key={h.acao}>
                  {h.acao} · {h.autor} · {new Date(h.em).toLocaleString("pt-BR")}
                </li>
              ))}
            </ul>
          </details>
          {dados.podeGerenciar && (
            <div className="grupo-acoes">
              {revisao.estado === "rascunho" && (
                <button
                  className="plat-botao"
                  type="button"
                  disabled={ocupado}
                  onClick={() =>
                    acao(async () => {
                      await api.ia.conhecimento.aprovar.mutate({ site: SITE, id: revisao.id });
                      atualizar();
                    }, "Versão aprovada e disponível para consulta.")
                  }
                >
                  Aprovar versão
                </button>
              )}
              {revisao.estado !== "retirado" && (
                <button
                  className="plat-botao sec"
                  type="button"
                  disabled={ocupado}
                  onClick={() =>
                    acao(async () => {
                      await api.ia.conhecimento.retirar.mutate({ site: SITE, id: revisao.id });
                      atualizar();
                    }, "Versão retirada das novas consultas.")
                  }
                >
                  Retirar versão
                </button>
              )}
            </div>
          )}
        </section>
      )}
      <section aria-label="Documentos da base" className="grupo-documentos">
        <h2>Documentos da base ({dados.versoes.length})</h2>
        {!dados.versoes.length && (
          <p className="grupo-cartao">
            Nenhum documento disponível. Cadastre e aprove uma versão para começar a consultar.
          </p>
        )}
        {dados.versoes.map((v) => (
          <article className="grupo-cartao" key={v.id}>
            <span
              className={`grupo-status ${v.ativa ? "entregue" : v.estado === "retirado" ? "bloqueado" : "pendente"}`}
            >
              {v.ativa
                ? "Disponível na busca"
                : v.estado === "rascunho"
                  ? "Aguardando revisão"
                  : v.estado === "retirado"
                    ? "Retirado"
                    : "Versão anterior"}
            </span>
            <h3>{v.titulo}</h3>
            <p>
              {v.origem} · Versão {v.numero} ·{" "}
              {v.visibilidade === "restrito" ? "Acesso restrito" : "Leitura da equipe autorizada"}
            </p>
            <div className="grupo-acoes">
              <button className="plat-botao sec" type="button" disabled={ocupado} onClick={() => abrir(v.id)}>
                Conferir versão
              </button>
              {dados.podeGerenciar && (
                <button
                  className="plat-botao sec"
                  type="button"
                  disabled={ocupado}
                  onClick={() => {
                    setEditor(v);
                    setRevisao(null);
                  }}
                >
                  Nova versão
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
