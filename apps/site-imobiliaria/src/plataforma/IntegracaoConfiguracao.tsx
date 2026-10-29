import { Check, ExternalLink, History, Plug, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

type Detalhe = Awaited<ReturnType<typeof api.integracoes.configuracao.query>>;
type Modelo = Awaited<ReturnType<typeof api.integracoes.modelos.query>>[number];

const ESTADO: Record<string, string> = {
  pendente: "Aguardando configuração",
  configurada: "Configurada, falta verificar",
  validada: "Capacidade verificada",
  falha: "Falha na verificação",
};

const ROTULO_ACAO: Record<string, string> = {
  configurada: "Configuração salva",
  restaurada: "Cartão restaurado",
  testada: "Teste de conexão",
  adicionada: "Integração adicionada",
  arquivada: "Integração arquivada",
};

const linhas = (v: string) =>
  v
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

/** Só vira link o que é http(s): endereço salvo com outro esquema não é clicável. */
const linkSeguro = (u: string) => /^https?:\/\//i.test(u);

/** Gaveta lateral: fecha com Esc, clique fora ou no botão Fechar, e devolve o foco a quem abriu. */
function Gaveta({ rotulo, fechar, children }: { rotulo: string; fechar: () => void; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      antes?.focus?.();
    };
  }, [fechar]);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: clicar fora fecha; o teclado fecha com Esc e pelo botão Fechar.
    <div className="conexao-gaveta-fundo" onClick={(e) => e.target === e.currentTarget && fechar()} role="presentation">
      <div className="conexao-gaveta" role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1} ref={caixa}>
        <button type="button" className="plat-botao sec peq conexao-fechar" onClick={fechar}>
          <X size={14} aria-hidden="true" /> Fechar
        </button>
        {children}
      </div>
    </div>
  );
}

/** Configuração de uma integração: o cartão, a conexão, o roteiro, as referências e o histórico. */
export function ConfiguracaoIntegracao({
  id,
  podeEditar,
  fechar,
  mudou,
}: {
  id: string;
  podeEditar: boolean;
  fechar: () => void;
  mudou: () => void;
}) {
  const r = useCarregar(() => api.integracoes.configuracao.query({ site: SITE, id }), [id]);
  // A aba e o aviso ficam aqui: depois de salvar, o formulário recarrega com a versão nova sem perder o lugar.
  const [aba, setAba] = useState<Aba>("cartao");
  const [aviso, setAviso] = useState<Aviso>(null);
  return (
    <Gaveta rotulo="Configurar integração" fechar={fechar}>
      {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
      {!r.dados && !r.erro && <Carregando texto="Abrindo a configuração…" />}
      {r.dados && (
        <Formulario
          key={`${id}:${r.dados.versao}`}
          d={r.dados}
          aba={aba}
          setAba={setAba}
          aviso={aviso}
          setAviso={setAviso}
          podeEditar={podeEditar}
          recarregar={() => {
            r.recarregar();
            mudou();
          }}
          arquivada={() => {
            mudou();
            fechar();
          }}
        />
      )}
    </Gaveta>
  );
}

type Aba = "cartao" | "conexao" | "roteiro" | "referencias" | "historico";
type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

function Formulario({
  d,
  aba,
  setAba,
  aviso: msg,
  setAviso: setMsg,
  podeEditar,
  recarregar,
  arquivada,
}: {
  d: Detalhe;
  aba: Aba;
  setAba: (a: Aba) => void;
  aviso: Aviso;
  setAviso: (a: Aviso) => void;
  podeEditar: boolean;
  recarregar: () => void;
  arquivada: () => void;
}) {
  const i = d.integracao;
  const [cartao, setCartao] = useState({
    nome: i.nome,
    categoria: i.categoria,
    capacidade: i.capacidade,
    detalhe: i.detalhe,
    via: i.via,
    frequencia: i.frequencia,
    baseLegal: i.baseLegal,
    dominios: i.dominios.join(", "),
  });
  const [valores, setValores] = useState<Record<string, string>>(d.valores);
  const [ligada, setLigada] = useState(d.ligada);
  const [pendencias, setPendencias] = useState(i.pendencias.join("\n"));
  const [concluidos, setConcluidos] = useState<string[]>(d.passosConcluidos);
  const [notas, setNotas] = useState(d.notas);
  const [documentacao, setDocumentacao] = useState(i.documentacao.join("\n"));
  const [git, setGit] = useState(i.referenciasGit.join("\n"));
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [teste, setTeste] = useState(d.ultimoTeste);
  const bloqueado = !podeEditar || !!ocupado;

  const agir = async (nome: string, f: () => Promise<unknown>, ok: string) => {
    setOcupado(nome);
    setMsg(null);
    try {
      await f();
      setMsg({ tipo: "ok", texto: ok });
      return true;
    } catch (e) {
      setMsg({ tipo: "erro", texto: mensagemErro(e) });
      return false;
    } finally {
      setOcupado(null);
    }
  };

  const salvar = async (e?: FormEvent) => {
    e?.preventDefault();
    const feito = await agir(
      "salvar",
      () =>
        api.integracoes.salvarConfiguracao.mutate({
          site: SITE,
          id: i.id,
          versao: d.versao,
          ligada,
          valores,
          notas,
          passosConcluidos: concluidos.filter((p) => linhas(pendencias).includes(p)),
          personalizacao: {
            nome: cartao.nome,
            categoria: cartao.categoria,
            capacidade: cartao.capacidade,
            detalhe: cartao.detalhe,
            via: cartao.via,
            frequencia: cartao.frequencia,
            baseLegal: cartao.baseLegal,
            dominios: cartao.dominios
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean),
            pendencias: linhas(pendencias),
            documentacao: linhas(documentacao),
            referenciasGit: linhas(git),
          },
        }),
      "Configuração salva.",
    );
    if (feito) recarregar();
  };

  const testar = () =>
    agir(
      "testar",
      async () => setTeste(await api.integracoes.testarConexao.mutate({ site: SITE, id: i.id })),
      "Teste concluído. Veja o resultado abaixo.",
    );

  const restaurar = async () => {
    if (!window.confirm("Voltar o cartão ao texto do catálogo? A configuração de conexão é mantida.")) return;
    if (
      await agir(
        "restaurar",
        () => api.integracoes.restaurarPadrao.mutate({ site: SITE, id: i.id, confirmado: true }),
        "Cartão restaurado.",
      )
    )
      recarregar();
  };

  const arquivar = async () => {
    if (!window.confirm(`Arquivar "${i.nome}"? Ela sai da lista; o histórico fica guardado.`)) return;
    if (
      await agir(
        "arquivar",
        () => api.integracoes.arquivar.mutate({ site: SITE, id: i.id, confirmado: true }),
        "Arquivada.",
      )
    )
      arquivada();
  };

  const campo = (rotulo: string, chave: keyof typeof cartao, longo = false, ajuda?: string) => (
    <div className="conexao-campo">
      <label htmlFor={`cartao-${chave}`}>{rotulo}</label>
      {longo ? (
        <textarea
          id={`cartao-${chave}`}
          value={cartao[chave]}
          rows={3}
          disabled={bloqueado}
          onChange={(e) => setCartao({ ...cartao, [chave]: e.target.value })}
        />
      ) : (
        <input
          id={`cartao-${chave}`}
          value={cartao[chave]}
          disabled={bloqueado}
          onChange={(e) => setCartao({ ...cartao, [chave]: e.target.value })}
        />
      )}
      {ajuda && <small>{ajuda}</small>}
    </div>
  );

  const abas: [Aba, string][] = [
    ["cartao", "Cartão"],
    ["conexao", "Conexão"],
    [
      "roteiro",
      `Roteiro (${concluidos.filter((p) => linhas(pendencias).includes(p)).length}/${linhas(pendencias).length})`,
    ],
    ["referencias", "Referências"],
    ["historico", "Histórico"],
  ];

  return (
    <form onSubmit={salvar} className="conexao-form">
      <header className="conexao-topo">
        <Plug size={22} aria-hidden="true" />
        <div>
          <p className="grupo-eyebrow">{i.categoria}</p>
          <h2>{i.nome}</h2>
          <p className="conexao-selos">
            <span className={`grupo-status ${i.estado}`}>{ESTADO[i.estado] ?? i.estado}</span>
            {i.propria && <span className="conexao-selo">Adicionada pela equipe</span>}
            {i.personalizada && <span className="conexao-selo">Cartão personalizado</span>}
            {i.licenca && <span className="conexao-selo">Licença {i.licenca}</span>}
            <span className="conexao-selo">{ligada ? "Ligada" : "Desligada"}</span>
          </p>
        </div>
      </header>
      {!podeEditar && (
        <p className="grupo-aviso">Você pode ver a configuração. Para mudar, peça a permissão de integrações.</p>
      )}

      <nav className="plat-filtros conexao-abas" aria-label="Partes da configuração">
        {abas.map(([v, t]) => (
          <button key={v} type="button" aria-pressed={aba === v} onClick={() => setAba(v)}>
            {t}
          </button>
        ))}
      </nav>

      {aba === "cartao" && (
        <section className="conexao-secao" aria-label="Cartão">
          <p className="grupo-ajuda">O que aparece no box da Central. Só o que for diferente do catálogo é guardado.</p>
          {campo("Nome", "nome")}
          {campo("Categoria", "categoria")}
          {campo("O que faz", "capacidade", true)}
          {campo("Detalhe", "detalhe", true)}
          <div className="conexao-duas">
            {campo("Como conecta", "via")}
            {campo("Frequência", "frequencia")}
          </div>
          {campo("Base legal (LGPD)", "baseLegal")}
          {campo("Empresas que usam", "dominios", false, "Separe por vírgula: grupo, imobiliaria, otica, construtora.")}
        </section>
      )}

      {aba === "conexao" && (
        <section className="conexao-secao" aria-label="Conexão">
          <label className="conexao-ligar">
            <input
              type="checkbox"
              checked={ligada}
              disabled={bloqueado}
              onChange={(e) => setLigada(e.target.checked)}
            />
            Integração ligada para esta empresa
          </label>
          {d.campos.map((c) => (
            <div key={c.chave} className="conexao-campo">
              <label htmlFor={`valor-${c.chave}`}>
                {c.rotulo}
                {c.obrigatorio && <em> (obrigatório)</em>}
              </label>
              {c.tipo === "selecao" ? (
                <select
                  id={`valor-${c.chave}`}
                  value={valores[c.chave] ?? ""}
                  disabled={bloqueado}
                  onChange={(e) => setValores({ ...valores, [c.chave]: e.target.value })}
                >
                  <option value="">—</option>
                  {c.opcoes?.map((o) => (
                    <option key={o} value={o}>
                      {o === "producao" ? "produção" : o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`valor-${c.chave}`}
                  type={c.tipo === "url" ? "url" : c.tipo === "email" ? "email" : "text"}
                  inputMode={c.tipo === "numero" ? "numeric" : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  value={valores[c.chave] ?? ""}
                  disabled={bloqueado}
                  placeholder={c.tipo === "segredo" ? "nome-do-segredo-no-cofre" : undefined}
                  onChange={(e) => setValores({ ...valores, [c.chave]: e.target.value })}
                />
              )}
              {c.ajuda && <small>{c.ajuda}</small>}
            </div>
          ))}
          <p className="grupo-aviso">
            Chave, senha e certificado nunca entram nesta tela: guarde no cofre (Secret Manager) e informe só o nome. O
            sistema recusa o que parecer uma chave de verdade.
          </p>
          <div className="conexao-teste">
            <button type="button" className="plat-botao sec" disabled={bloqueado} onClick={testar}>
              <Check size={14} aria-hidden="true" /> {ocupado === "testar" ? "Testando…" : "Testar conexão"}
            </button>
            <small>
              {d.testeReal
                ? `Teste real de leitura: ${d.descricaoTeste ?? ""}`
                : "Sem conector ainda: o teste confere a configuração salva e não marca a integração como validada."}
            </small>
          </div>
          {teste && (
            <div className={`conexao-resultado ${teste.estado}`} role="status">
              <strong>{teste.detalhe}</strong>
              <ul>
                {teste.itens.map((t) => (
                  <li key={t.texto}>
                    {t.ok ? "✓" : "✗"} {t.texto}
                  </li>
                ))}
              </ul>
              <small>{new Date(teste.quando).toLocaleString("pt-BR")}</small>
            </div>
          )}
        </section>
      )}

      {aba === "roteiro" && (
        <section className="conexao-secao" aria-label="Roteiro">
          <p className="grupo-ajuda">
            Marque o que já foi feito. Edite a lista para incluir, mudar ou tirar passos (um por linha).
          </p>
          <ul className="conexao-passos">
            {linhas(pendencias).map((p) => (
              <li key={p}>
                <label>
                  <input
                    type="checkbox"
                    disabled={bloqueado}
                    checked={concluidos.includes(p)}
                    onChange={(e) =>
                      setConcluidos(e.target.checked ? [...concluidos, p] : concluidos.filter((x) => x !== p))
                    }
                  />
                  <span className={concluidos.includes(p) ? "feito" : ""}>{p}</span>
                </label>
              </li>
            ))}
          </ul>
          <label className="conexao-campo">
            <span>Passos (um por linha)</span>
            <textarea
              rows={6}
              value={pendencias}
              disabled={bloqueado}
              onChange={(e) => setPendencias(e.target.value)}
            />
          </label>
          <label className="conexao-campo">
            <span>Notas da equipe</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={notas}
              disabled={bloqueado}
              placeholder="Contato do fornecedor, prazos, decisões…"
              onChange={(e) => setNotas(e.target.value)}
            />
          </label>
        </section>
      )}

      {aba === "referencias" && (
        <section className="conexao-secao" aria-label="Referências">
          <label className="conexao-campo">
            <span>Documentação oficial (um endereço por linha)</span>
            <textarea
              rows={4}
              value={documentacao}
              disabled={bloqueado}
              onChange={(e) => setDocumentacao(e.target.value)}
            />
          </label>
          <label className="conexao-campo">
            <span>Repositórios no GitHub (um por linha)</span>
            <textarea rows={4} value={git} disabled={bloqueado} onChange={(e) => setGit(e.target.value)} />
            <small>Só entram no produto repositórios com licença MIT, Apache-2.0, BSD ou ISC.</small>
          </label>
          <ul className="conexao-links">
            {[...linhas(documentacao), ...linhas(git)].filter(linkSeguro).map((u) => (
              <li key={u}>
                <a href={u} target="_blank" rel="noreferrer">
                  <ExternalLink size={12} aria-hidden="true" /> {u}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aba === "historico" && (
        <section className="conexao-secao" aria-label="Histórico">
          {d.historico.length === 0 ? (
            <p>Nenhuma mudança registrada ainda.</p>
          ) : (
            <ol className="conexao-historico">
              {d.historico.map((h) => (
                <li key={`${h.quando}:${h.acao}`}>
                  <History size={14} aria-hidden="true" />
                  <div>
                    <strong>{ROTULO_ACAO[h.acao] ?? h.acao}</strong> · {new Date(h.quando).toLocaleString("pt-BR")} ·{" "}
                    {h.autor}
                    <p>{h.resumo}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {msg && (
        <p
          role={msg.tipo === "erro" ? "alert" : "status"}
          className={msg.tipo === "erro" ? "grupo-erro" : "grupo-ajuda"}
        >
          {msg.texto}
        </p>
      )}
      {podeEditar && (
        <div className="conexao-rodape">
          <button type="submit" className="plat-botao" disabled={!!ocupado}>
            {ocupado === "salvar" ? "Salvando…" : "Salvar configuração"}
          </button>
          {i.personalizada && (
            <button type="button" className="plat-botao sec" disabled={!!ocupado} onClick={restaurar}>
              <RotateCcw size={14} aria-hidden="true" /> Restaurar cartão do catálogo
            </button>
          )}
          {i.propria && (
            <button type="button" className="plat-botao sec" disabled={!!ocupado} onClick={arquivar}>
              <Trash2 size={14} aria-hidden="true" /> Arquivar
            </button>
          )}
        </div>
      )}
    </form>
  );
}

/** Catálogo de integrações para adicionar, com licença conferida, ou uma integração própria. */
export function AdicionarIntegracao({ fechar, adicionada }: { fechar: () => void; adicionada: (id: string) => void }) {
  const r = useCarregar(() => api.integracoes.modelos.query({ site: SITE }), []);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [manual, setManual] = useState({
    nome: "",
    categoria: "",
    capacidade: "",
    detalhe: "",
    via: "",
    documentacao: "",
    git: "",
  });

  const adicionar = async (entrada: Parameters<typeof api.integracoes.adicionar.mutate>[0], chave: string) => {
    setOcupado(chave);
    setErro("");
    try {
      const { id } = await api.integracoes.adicionar.mutate(entrada);
      adicionada(id);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  const normalizar = (v: string) =>
    v
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const modelos = (r.dados ?? []).filter(
    (m: Modelo) =>
      (!categoria || m.categoria === categoria) &&
      normalizar(`${m.nome} ${m.capacidade} ${m.categoria} ${m.referenciasGit.join(" ")}`).includes(normalizar(busca)),
  );
  const categorias = [...new Set((r.dados ?? []).map((m) => m.categoria))].sort();

  return (
    <Gaveta rotulo="Adicionar integração" fechar={fechar}>
      <header className="conexao-topo">
        <Plus size={22} aria-hidden="true" />
        <div>
          <h2>Adicionar integração</h2>
          <p className="grupo-ajuda">
            Repositórios públicos com licença conferida no GitHub (MIT, Apache-2.0, BSD ou ISC). Adicionar cria o cartão
            com o roteiro; o conector entra depois, por PR com teste.
          </p>
        </div>
      </header>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <div className="conexoes-filtros">
        <label>
          <Search size={16} aria-hidden="true" /> Buscar
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Agenda, PIX, CRM, assinatura…"
          />
        </label>
        <label>
          Categoria
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas</option>
            {categorias.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
      {!r.dados && !r.erro && <Carregando texto="Carregando o catálogo…" />}
      <ul className="conexao-modelos">
        {modelos.map((m) => (
          <li key={m.modelo} className="grupo-cartao">
            <p className="grupo-eyebrow">
              {m.categoria} · {m.licenca}
              {m.testeReal ? " · tem teste de conexão" : ""}
            </p>
            <h3>{m.nome}</h3>
            <p>{m.capacidade}</p>
            <p className="grupo-ajuda">{m.detalhe}</p>
            <p className="grupo-ajuda">
              {m.referenciasGit.filter(linkSeguro).map((u) => (
                <a key={u} href={u} target="_blank" rel="noreferrer">
                  <ExternalLink size={12} aria-hidden="true" /> {u.replace("https://github.com/", "")}
                </a>
              ))}
            </p>
            <button
              type="button"
              className="plat-botao peq"
              disabled={m.adicionada || !!ocupado}
              onClick={() => adicionar({ site: SITE, modelo: m.modelo }, m.modelo)}
            >
              {m.adicionada ? "Já adicionada" : ocupado === m.modelo ? "Adicionando…" : "Adicionar"}
            </button>
          </li>
        ))}
        {r.dados && modelos.length === 0 && <li>Nada no catálogo com essa busca. Use a integração própria abaixo.</li>}
      </ul>
      <form
        className="grupo-cartao conexao-secao"
        onSubmit={(e) => {
          e.preventDefault();
          void adicionar(
            {
              site: SITE,
              manual: {
                nome: manual.nome,
                categoria: manual.categoria,
                capacidade: manual.capacidade,
                detalhe: manual.detalhe,
                via: manual.via || "A definir",
                documentacao: linhas(manual.documentacao),
                referenciasGit: linhas(manual.git),
              },
            },
            "manual",
          );
        }}
      >
        <h3>Integração própria</h3>
        {(
          [
            ["nome", "Nome", true],
            ["categoria", "Categoria", true],
            ["capacidade", "O que faz", true],
            ["detalhe", "Detalhe", false],
            ["via", "Como conecta (API, arquivo, webhook…)", false],
          ] as const
        ).map(([k, rotulo, obrigatorio]) => (
          <label key={k} className="conexao-campo">
            <span>{rotulo}</span>
            <input
              required={obrigatorio}
              value={manual[k]}
              onChange={(e) => setManual({ ...manual, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="conexao-campo">
          <span>Documentação (um endereço por linha)</span>
          <textarea
            rows={2}
            value={manual.documentacao}
            onChange={(e) => setManual({ ...manual, documentacao: e.target.value })}
          />
        </label>
        <label className="conexao-campo">
          <span>Repositórios no GitHub (https://github.com/dono/projeto, um por linha)</span>
          <textarea rows={2} value={manual.git} onChange={(e) => setManual({ ...manual, git: e.target.value })} />
        </label>
        <button type="submit" className="plat-botao" disabled={!!ocupado}>
          {ocupado === "manual" ? "Criando…" : "Criar integração própria"}
        </button>
      </form>
    </Gaveta>
  );
}
