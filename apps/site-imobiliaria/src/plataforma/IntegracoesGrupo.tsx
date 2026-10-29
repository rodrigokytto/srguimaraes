import { ExternalLink, Plug, Plus, RefreshCw, Search, Settings } from "lucide-react";
import { type FormEvent, type MouseEvent, useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AvisosEquipe } from "./AvisosEquipe";
import ControleColetas from "./ControleColetas";
import { Carregando, Erro } from "./comum";
import { AdicionarIntegracao, ConfiguracaoIntegracao } from "./IntegracaoConfiguracao";
import RadarMercado from "./RadarMercado";
import "./grupo.css";

const ESTADO = {
  pendente: "Aguardando configuração",
  configurada: "Falta verificar",
  validada: "Capacidade verificada",
  falha: "Falha na verificação",
};
const DESTINO: Record<string, { url: string; texto: string }> = {
  nfse: { url: "/plataforma/fiscal", texto: "Abrir NFS-e e recibos" },
  nfe: { url: "/plataforma/fiscal", texto: "Conferir documentos fiscais" },
  ia: { url: "/plataforma/cerebro", texto: "Abrir Cérebro e IA" },
  vrsync: { url: "/plataforma/importar", texto: "Conferir feed e importação" },
  otica: { url: "/plataforma/otica", texto: "Abrir Ótica" },
  construtora: { url: "/plataforma/construtora", texto: "Abrir Construtora" },
  whatsapp: { url: "/plataforma/automacoes", texto: "Conferir canais e automações" },
  persistencia: { url: "/plataforma/dados", texto: "Conferir dados do grupo" },
};
type Integracao = Awaited<ReturnType<typeof api.integracoes.listar.query>>[number];
type Fonte = Awaited<ReturnType<typeof api.integracoes.fonte.query>>;
export default function IntegracoesGrupo() {
  const ambiente = useAmbiente();
  const podeVerificar = temPermissao(ambiente, "integracoes.verificar");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("");
  const [fonte, setFonte] = useState<{ id: string; resultado: Fonte } | null>(null);
  const r = useCarregar(() => api.integracoes.listar.query({ site: SITE }), []);
  // ?configurar=<id> abre a configuração (link direto); ?adicionar=1 abre o catálogo.
  const [parametros, setParametros] = useSearchParams();
  const configurando = parametros.get("configurar");
  const adicionando = parametros.get("adicionar") === "1";
  const abrir = useCallback(
    (chave: "configurar" | "adicionar", valor: string | null) =>
      setParametros(
        (atual) => {
          const novo = new URLSearchParams(atual);
          novo.delete("configurar");
          novo.delete("adicionar");
          if (valor) novo.set(chave, valor);
          return novo;
        },
        { replace: false },
      ),
    [setParametros],
  );
  const fecharGaveta = useCallback(() => abrir("configurar", null), [abrir]);
  /** Clique no cartão abre a configuração, menos quando o clique foi num link, botão ou campo. */
  const clicarCartao = (e: MouseEvent<HTMLElement>, id: string) => {
    if ((e.target as HTMLElement).closest("a, button, input, select, textarea, label, summary, form, details")) return;
    abrir("configurar", id);
  };
  const verificar = async (id?: "ibge" | "bcb") => {
    setOcupado(id ?? "todas");
    setErro("");
    setAviso("");
    try {
      const lista = await api.integracoes.verificar.mutate({ site: SITE, id });
      const verificadas = lista.filter((i) => (id ? i.id === id : ["ibge", "bcb"].includes(i.id)));
      const falhas = verificadas.filter((i) => i.estado === "falha").length;
      setAviso(
        falhas
          ? `${falhas} fonte(s) com falha. Confira o resultado e tente novamente.`
          : "Verificação concluída com as fontes oficiais.",
      );
      if (id) setFonte({ id, resultado: await api.integracoes.fonte.query({ site: SITE, id }) });
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  const consultar = async (id: "ibge" | "bcb") => {
    setOcupado(id);
    setErro("");
    try {
      setFonte({ id, resultado: await api.integracoes.fonte.query({ site: SITE, id }) });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando conexões e responsáveis…" />;
  const normalizar = (v: string) =>
    v
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const visiveis = r.dados.filter(
    (i) =>
      (!estado || (estado === "sem-responsavel" ? !i.responsavel : i.estado === estado)) &&
      normalizar(`${i.nome} ${i.categoria} ${i.responsavel ?? ""}`).includes(normalizar(busca)),
  );
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Conexões da empresa</span>
          <h1>Central de integrações</h1>
          <p>Encontre o que precisa de atenção, defina quem acompanha e confira a evidência de cada conexão.</p>
        </div>
        <div className="conexoes-topo-acoes">
          {podeVerificar && (
            <button type="button" className="plat-botao" onClick={() => abrir("adicionar", "1")}>
              <Plus size={16} aria-hidden="true" /> Adicionar integração
            </button>
          )}
          <button
            type="button"
            className="plat-botao sec"
            disabled={!!ocupado || !podeVerificar}
            onClick={() => verificar()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {ocupado === "todas" ? "Verificando…" : "Verificar fontes públicas"}
          </button>
        </div>
      </header>
      {configurando && (
        <ConfiguracaoIntegracao
          id={configurando}
          podeEditar={podeVerificar}
          fechar={fecharGaveta}
          mudou={r.recarregar}
        />
      )}
      {adicionando && (
        <AdicionarIntegracao
          fechar={fecharGaveta}
          adicionada={(id) => {
            r.recarregar();
            abrir("configurar", id);
          }}
        />
      )}
      <AvisosEquipe />
      <ControleColetas />
      <RadarMercado />
      <section className="conexoes-resumo" aria-label="Situação das conexões">
        <div>
          <strong>{r.dados.filter((i) => i.estado === "falha").length}</strong>
          <span>Com falha</span>
        </div>
        <div>
          <strong>{r.dados.filter((i) => i.estado === "pendente").length}</strong>
          <span>Aguardando configuração</span>
        </div>
        <div>
          <strong>{r.dados.filter((i) => !i.responsavel).length}</strong>
          <span>Sem responsável</span>
        </div>
      </section>
      <div className="conexoes-filtros">
        <label>
          <Search size={16} aria-hidden="true" /> Buscar conexão
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, categoria ou responsável"
          />
        </label>
        <label>
          Situação
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(ESTADO).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
            <option value="sem-responsavel">Sem responsável</option>
          </select>
        </label>
      </div>
      <p className="grupo-ajuda">
        As verificações consultam IBGE e Banco Central sem enviar dados de clientes. Abrir um resultado mostra a última
        consulta salva; não executa uma nova verificação.
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <p role="status" className="grupo-ajuda">
        {aviso || `${visiveis.length} de ${r.dados.length} conexões nesta seleção.`}
      </p>
      {fonte && (
        <section className="grupo-cartao conexoes-resultado" aria-label="Resultado da fonte pública">
          <div className="grupo-topo">
            <h2>Último resultado · {fonte.id === "ibge" ? "IBGE" : "Banco Central"}</h2>
            <button type="button" className="plat-botao" onClick={() => setFonte(null)}>
              Fechar resultado
            </button>
          </div>
          {!fonte.resultado ? (
            <p>Nenhuma consulta salva. Use Verificar para buscar os dados oficiais.</p>
          ) : (
            <>
              <p>{fonte.resultado.detalhe}</p>
              <p className="grupo-ajuda">
                Consultado em {new Date(fonte.resultado.verificadaEm).toLocaleString("pt-BR")}. Resultado histórico;
                pode estar desatualizado.
              </p>
              <ResultadoFonte id={fonte.id} dados={fonte.resultado.dados} />
            </>
          )}
        </section>
      )}
      {visiveis.length === 0 && (
        <div className="grupo-cartao">
          <p>Nenhuma conexão com esses filtros.</p>
          <button
            type="button"
            className="plat-botao"
            onClick={() => {
              setBusca("");
              setEstado("");
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
      <section className="grupo-integracoes" aria-label="Conexões" aria-busy={r.carregando}>
        {visiveis.map((i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: o teclado usa o botão "Configurar" do próprio cartão.
          <article className="grupo-cartao conexao-cartao" key={i.id} onClick={(e) => clicarCartao(e, i.id)}>
            <div className="grupo-topo">
              <Plug size={20} aria-hidden="true" />
              <span className={`grupo-status ${i.estado}`}>
                {i.id === "vrsync" && i.estado === "validada" ? "XML local disponível" : ESTADO[i.estado]}
              </span>
            </div>
            {(i.propria || i.personalizada || i.ligada) && (
              <p className="conexao-selos">
                {i.ligada && <span className="conexao-selo">Ligada</span>}
                {i.propria && <span className="conexao-selo">Adicionada pela equipe</span>}
                {i.personalizada && <span className="conexao-selo">Personalizada</span>}
              </p>
            )}
            <p className="grupo-eyebrow">{i.categoria}</p>
            <h2>{i.nome}</h2>
            <p>{i.capacidade}</p>
            <p className="grupo-ajuda">{i.detalhe}</p>
            {i.verificadaEm && (
              <p className="grupo-ajuda">Última verificação: {new Date(i.verificadaEm).toLocaleString("pt-BR")}</p>
            )}
            {i.pendencias.length > 0 && (
              <details>
                <summary>Próximos passos ({i.pendencias.length})</summary>
                <ul>
                  {i.pendencias.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </details>
            )}
            <details>
              <summary>Contrato, automação e referências técnicas</summary>
              <p>
                Conexão: {i.via} · Frequência: {i.frequencia}
              </p>
              <p>Base legal: {i.baseLegal}</p>
              <p>Domínios: {i.dominios.join(", ")}</p>
              <ul>
                {i.documentacao.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      Documentação oficial
                    </a>
                  </li>
                ))}
              </ul>
              <ul>
                {i.referenciasGit.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
            <Responsavel
              key={`${i.id}:${i.responsavel ?? ""}`}
              integracao={i}
              podeSalvar={podeVerificar}
              salvo={() => {
                setAviso("Responsável pelo acompanhamento atualizado.");
                r.recarregar();
              }}
            />
            {i.ultimoTeste && <p className="grupo-ajuda">Último teste: {i.ultimoTeste}</p>}
            <div className="conexoes-acoes">
              <button
                type="button"
                className="plat-botao"
                onClick={() => abrir("configurar", i.id)}
                aria-label={`Configurar ${i.nome}`}
              >
                <Settings size={14} aria-hidden="true" /> {podeVerificar ? "Configurar" : "Ver configuração"}
              </button>
              {(i.id === "ibge" || i.id === "bcb") && (
                <>
                  <button
                    type="button"
                    className="plat-botao"
                    disabled={!!ocupado || !podeVerificar}
                    onClick={() => verificar(i.id as "ibge" | "bcb")}
                  >
                    {ocupado === i.id ? "Consultando…" : "Verificar agora"}
                  </button>
                  <button
                    type="button"
                    className="plat-botao"
                    disabled={!!ocupado}
                    onClick={() => consultar(i.id as "ibge" | "bcb")}
                  >
                    Ver resultado salvo
                  </button>
                </>
              )}
              {DESTINO[i.id] && (
                <Link className="plat-botao" to={DESTINO[i.id]!.url}>
                  <ExternalLink size={14} aria-hidden="true" />
                  {DESTINO[i.id]!.texto}
                </Link>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
function Responsavel({
  integracao: i,
  podeSalvar,
  salvo,
}: {
  integracao: Integracao;
  podeSalvar: boolean;
  salvo: () => void;
}) {
  const [nome, setNome] = useState(i.responsavel ?? ""),
    [ocupado, setOcupado] = useState(false),
    [mensagem, setMensagem] = useState("");
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setMensagem("");
    try {
      await api.integracoes.responsavel.mutate({ site: SITE, id: i.id, nome });
      setMensagem("Responsável salvo.");
      salvo();
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <form onSubmit={salvar} className="conexoes-responsavel">
      <label htmlFor={`responsavel-${i.id}`}>Responsável pelo acompanhamento</label>
      <div>
        <input
          id={`responsavel-${i.id}`}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={80}
          placeholder="Nome da pessoa ou equipe"
          disabled={!podeSalvar || ocupado}
        />
        {podeSalvar && (
          <button
            type="submit"
            className="plat-botao"
            disabled={ocupado || nome.trim() === (i.responsavel ?? "")}
            aria-label={`Salvar responsável de ${i.nome}`}
          >
            {ocupado ? "Salvando…" : "Salvar"}
          </button>
        )}
      </div>
      <span role="status" className="grupo-ajuda">
        {mensagem}
      </span>
    </form>
  );
}
function ResultadoFonte({ id, dados }: { id: string; dados: unknown }) {
  if (!Array.isArray(dados) || !dados.length) return null;
  if (id === "bcb")
    return (
      <ul>
        {dados
          .filter((d) => d && typeof d === "object" && typeof d.data === "string" && typeof d.valor === "string")
          .map((d) => (
            <li key={d.data}>
              Meta Selic em {d.data}: {d.valor}% ao ano. Fonte: Banco Central.
            </li>
          ))}
      </ul>
    );
  return (
    <>
      <p>{dados.length} municípios recebidos. Amostra dos primeiros cinco:</p>
      <ul>
        {dados
          .slice(0, 5)
          .filter((d) => d && typeof d === "object" && typeof d.nome === "string")
          .map((d) => (
            <li key={d.id}>{d.nome}</li>
          ))}
      </ul>
    </>
  );
}
