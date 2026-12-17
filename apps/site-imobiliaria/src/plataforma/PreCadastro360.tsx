import { lazy, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./precadastro360.css";

const NovoCliente360 = lazy(() => import("./NovoCliente360"));
const moeda = (v: number | undefined) =>
  v == null ? "Não informado" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fontes: Record<string, string> = {
  imobiliaria: "Formulário do site",
  crm_guimaraes: "Cadastro da equipe",
  "meta-leads": "Formulário Meta",
};
const objetivos: Record<string, string> = {
  comprar: "Compra",
  alugar: "Locação",
  vender: "Venda do próprio imóvel",
  locar: "Disponibilizar para locação",
};
type Item = Awaited<ReturnType<typeof api.crm.preCadastros.listar.query>>["itens"][number];
function pendencias(p: Item) {
  const tarefas: string[] = [];
  if (!p.atendimentoAutorizado) tarefas.push("Conferir autorização de atendimento");
  if (!p.contatos.emails.length && !p.contatos.telefones.length)
    tarefas.push("Adicionar contato fornecido pelo interessado");
  if (!p.interesses.length)
    tarefas.push("Registrar objetivo e região na ficha", "Informar faixa de valor e prazo declarados");
  else {
    if (p.interesses.some((i) => !i.cidade)) tarefas.push("Completar a região de interesse");
    if (p.interesses.some((i) => i.orcamentoMax == null)) tarefas.push("Completar a faixa de valor declarada");
    if (p.interesses.some((i) => !i.prazoPretendido)) tarefas.push("Confirmar o prazo pretendido");
  }
  return tarefas;
}

export default function PreCadastro360() {
  const empresas = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const [params, setParams] = useSearchParams();
  if (empresas.erro) return <Erro mensagem={empresas.erro} tentar={empresas.recarregar} />;
  if (!empresas.dados) return <Carregando />;
  const atual = empresas.dados.find((e) => e.id === params.get("empresa"))?.id || empresas.dados[0]?.id;
  return (
    <section className="grupo-pagina precadastro360" aria-label="Pré-cadastro 360">
      <header className="precadastro360-cabecalho">
        <div>
          <p className="grupo-eyebrow">Relacionamento · Cliente 360</p>
          <h1>Pré-cadastro 360</h1>
          <p>Transforme o primeiro interesse em um atendimento bem preparado.</p>
        </div>
        <Link className="precadastro360-secundario" to="/plataforma/cliente-360">
          Ver clientes e esteira de atendimento →
        </Link>
      </header>
      <div className="precadastro360-contexto">
        <label>
          Empresa do atendimento
          <select name="empresa" value={atual ?? ""} onChange={(e) => setParams({ empresa: e.target.value })}>
            {empresas.dados.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <p>Reúna os dados recebidos, complete o interesse e avance pela ficha comercial.</p>
      </div>
      {atual ? (
        <>
          <Suspense fallback={<Carregando texto="Abrindo cadastro…" />}>
            <NovoCliente360 key={atual} empresaInicial={atual} modo="essencial" />
          </Suspense>
          <Fila key={atual} empresaId={atual} />
        </>
      ) : (
        <p>Nenhuma empresa disponível para seu acesso. Solicite a conferência de suas permissões ao administrador.</p>
      )}
      <details className="precadastro360-origens">
        <summary>De onde vêm os dados e como são atualizados?</summary>
        <p>
          Esta fila reúne formulários próprios do site, cadastros da equipe no CRM e a integração existente de
          formulários Meta. A disponibilidade de cada canal depende de sua configuração.
        </p>
        <p>
          Os eventos próprios chegam durante a operação. A recuperação dos eventos do site Guimarães Construtora está
          programada para 04h30 de Tangará da Serra. Ela recupera eventos pendentes; não busca pessoas em novas bases
          externas.
        </p>
        <p>
          Dados públicos de imóveis e indicadores regionais ficam no contexto de mercado. A fila não estima renda ou
          patrimônio, não decide crédito e não dispara mensagens.
        </p>
      </details>
    </section>
  );
}

function Fila({ empresaId }: { empresaId: string }) {
  const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const cursor = cursores.at(-1);
  const r = useCarregar(
    () => api.crm.preCadastros.listar.query({ empresaId, cursor, limite: 50 }),
    [empresaId, cursor],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const itens = r.dados.itens;
  const termo = busca.toLocaleLowerCase("pt-BR").trim();
  const visiveis = itens.filter(
    (p) =>
      (!termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo)) &&
      (filtro === "todos" || (filtro === "perfil" ? p.interesses.length === 0 : !p.atendimentoAutorizado)),
  );
  return (
    <section className="precadastro360-fila" aria-label="Fila de pré-cadastros" aria-busy={r.carregando}>
      <section className="precadastro360-resumos" aria-label="Resumo desta página">
        <div>
          <strong>{itens.length.toLocaleString("pt-BR")}</strong>
          <span>Interessados nesta página</span>
        </div>
        <div>
          <strong>{itens.filter((p) => !p.interesses.length).length.toLocaleString("pt-BR")}</strong>
          <span>Aguardando ficha de interesse</span>
        </div>
        <div>
          <strong>{itens.filter((p) => !p.atendimentoAutorizado).length.toLocaleString("pt-BR")}</strong>
          <span>Autorização a conferir</span>
        </div>
      </section>
      <div className="precadastro360-barra">
        <div>
          <h2>Sua fila de interessados</h2>
          <p>Confira as pendências e abra a ficha para organizar o próximo passo.</p>
        </div>
        <button type="button" className="precadastro360-secundario" disabled={r.carregando} onClick={r.recarregar}>
          {r.carregando ? "Atualizando…" : "Atualizar dados"}
        </button>
      </div>
      {!itens.length ? (
        <div className="precadastro360-vazio">
          <span className="precadastro360-selo">Comece por um interessado real</span>
          <h3>Sua fila começa com o primeiro cadastro</h3>
          <p>
            Ainda não há cadastros das fontes próprias nesta página e empresa. Pessoas de outras bases não são
            adicionadas automaticamente aqui.
          </p>
          <ol>
            <li>
              <strong>Cadastre o interessado</strong>
              <span>
                Use “Cadastrar cliente / interessado” acima ou receba um formulário pelos canais próprios configurados.
              </span>
            </li>
            <li>
              <strong>Entenda o que ele procura</strong>
              <span>Registre objetivo, região, faixa de valor e prazo informados pelo cliente.</span>
            </li>
            <li>
              <strong>Prepare o próximo atendimento</strong>
              <span>Confira a autorização e continue pela ficha no Cliente 360.</span>
            </li>
          </ol>
          <Link to="/plataforma/cliente-360">Consultar os clientes que já estão no Cliente 360 →</Link>
        </div>
      ) : (
        <>
          <div className="precadastro360-filtros">
            <label>
              Buscar nome nesta página
              <input
                name="busca"
                type="search"
                autoComplete="off"
                placeholder="Ex.: Maria…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </label>
            <label>
              Mostrar nesta página
              <select name="pendencia" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                <option value="todos">Todos os interessados</option>
                <option value="perfil">Sem ficha de interesse</option>
                <option value="autorizacao">Autorização a conferir</option>
              </select>
            </label>
          </div>
          <p className="precadastro360-contagem" role="status">
            {visiveis.length.toLocaleString("pt-BR")} de {itens.length.toLocaleString("pt-BR")} interessados nesta
            página
          </p>
          {!visiveis.length && (
            <div className="precadastro360-vazio">
              <h3>Nenhum interessado com estes filtros</h3>
              <p>Altere o nome ou a pendência. Os filtros se aplicam à página atual.</p>
              <button
                type="button"
                className="precadastro360-secundario"
                onClick={() => {
                  setBusca("");
                  setFiltro("todos");
                }}
              >
                Limpar filtros
              </button>
            </div>
          )}
          {visiveis.map((p) => (
            <article className="grupo-cartao precadastro360-cliente" key={p.pessoaId}>
              <div className="precadastro360-barra">
                <div>
                  <div className="precadastro360-fontes">
                    {p.fontes.map((f) => (
                      <span className="precadastro360-selo" key={f}>
                        {fontes[f] ?? "Canal próprio"}
                      </span>
                    ))}
                  </div>
                  <h3>{p.nome}</h3>
                </div>
                <span className={`precadastro360-estado ${p.atendimentoAutorizado ? "conferido" : "pendente"}`}>
                  {p.atendimentoAutorizado ? "Atendimento autorizado" : "Conferir autorização"}
                </span>
              </div>
              <p className="precadastro360-contato">
                {[...p.contatos.emails, ...p.contatos.telefones].join(" · ") || "Contato ainda não informado"}
              </p>
              <p className="precadastro360-data">
                Atualizado em {new Date(p.atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} ·
                Tangará da Serra
              </p>
              {p.interesses.map((i) => (
                <div className="precadastro360-interesse" key={i.id}>
                  <h4>{objetivos[i.objetivo] ?? i.objetivo}</h4>
                  <dl>
                    <div>
                      <dt>Região</dt>
                      <dd>
                        {i.cidade || "A definir"}
                        {i.bairros.length ? ` · ${i.bairros.join(", ")}` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt>Faixa de valor declarada</dt>
                      <dd>
                        {i.orcamentoMin == null && i.orcamentoMax == null
                          ? "A definir"
                          : i.orcamentoMin == null
                            ? `Até ${moeda(i.orcamentoMax)}`
                            : i.orcamentoMax == null
                              ? `A partir de ${moeda(i.orcamentoMin)}`
                              : `${moeda(i.orcamentoMin)} a ${moeda(i.orcamentoMax)}`}
                      </dd>
                    </div>
                    <div>
                      <dt>Prazo pretendido</dt>
                      <dd>{i.prazoPretendido || "A definir"}</dd>
                    </div>
                  </dl>
                </div>
              ))}
              {pendencias(p).length > 0 && (
                <div className="precadastro360-proximo">
                  <h4>O que falta conferir</h4>
                  <ul>
                    {pendencias(p).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!p.atendimentoAutorizado && (
                <p className="precadastro360-aviso">
                  Autorização de atendimento ausente ou revogada. Confira a finalidade e o registro atual antes de
                  entrar em contato.
                </p>
              )}
              <Link className="plat-botao precadastro360-abrir" to={`/plataforma/cliente-360/${p.pessoaId}`}>
                Abrir perfil e ficha comercial →
              </Link>
            </article>
          ))}
        </>
      )}
      {(cursores.length > 1 || r.dados.proximoCursor) && (
        <nav className="precadastro360-paginacao" aria-label="Páginas de pré-cadastros">
          <button type="button" disabled={cursores.length === 1} onClick={() => setCursores((v) => v.slice(0, -1))}>
            Anterior
          </button>
          <span>Página {cursores.length}</span>
          <button
            type="button"
            disabled={!r.dados.proximoCursor}
            onClick={() => setCursores((v) => [...v, r.dados!.proximoCursor!])}
          >
            Próxima
          </button>
        </nav>
      )}
    </section>
  );
}
