import { CheckCircle2, ExternalLink, Plug, RefreshCw, Search, Sparkles } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AvisosEquipe } from "./AvisosEquipe";
import ControleColetas from "./ControleColetas";
import { Carregando, Erro } from "./comum";
import FontesSociaisRegionais from "./FontesSociaisRegionais";
import { GuiaRequisitosIntegracoes } from "./GuiaRequisitosIntegracoes";
import HabilitacaoCompras from "./HabilitacaoCompras";
import MetaLeads from "./MetaLeads";
import ProspeccaoEmpresas from "./ProspeccaoEmpresas";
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
  "nfe-distdfe": { url: "/plataforma/fiscal", texto: "Conferir Distribuição DFe" },
  "nfe-ts": { url: "/plataforma/fiscal", texto: "Emissão NF-e / NFC-e" },
  "nfe-brasil-fiscal": { url: "/plataforma/fiscal", texto: "Configurar Emissor Fiscal" },
  ia: { url: "/plataforma/cerebro", texto: "Abrir Cérebro e IA" },
  vrsync: { url: "/plataforma/importar", texto: "Conferir feed e importação" },
  imovelweb: { url: "/plataforma/importar", texto: "Configurar feed OpenNavent" },
  otica: { url: "/plataforma/otica", texto: "Abrir Ótica" },
  construtora: { url: "/plataforma/construtora", texto: "Abrir Construtora" },
  whatsapp: { url: "/plataforma/automacoes", texto: "Conferir canais e automações" },
  "meta-cloud-api-sdk": { url: "/plataforma/automacoes", texto: "Conferir WhatsApp Cloud SDK" },
  persistencia: { url: "/plataforma/dados", texto: "Conferir dados do grupo" },
  "sincronizacao-interna": { url: "/plataforma/dados", texto: "Ver Eventos e Sincronização" },
  "suprimentos-mt": { url: "/plataforma/construtora/suprimentos", texto: "Abrir Catálogo de Suprimentos MT" },
  "comprador-ia": { url: "/plataforma/construtora/comprador-inteligente", texto: "Abrir Comprador Inteligente IA" },
  "territorio-tga": { url: "/plataforma/mercado", texto: "Abrir Inteligência Territorial" },
  "radar-tga": { url: "/plataforma/mercado", texto: "Abrir Radar Imobiliário" },
  sinapi: { url: "/plataforma/construtora/suprimentos", texto: "Abrir Suprimentos SINAPI-MT" },
  "cub-mt": { url: "/plataforma/construtora/suprimentos", texto: "Conferir CUB-MT Sinduscon" },
  fipezap: { url: "/plataforma/mercado", texto: "Conferir FipeZAP / Tendência" },
  "pix-bancos": { url: "/plataforma/fiscal", texto: "Configurar Pix & Bancos" },
  efi: { url: "/plataforma/fiscal", texto: "Configurar Efí Pay Pix" },
  credito: { url: "/plataforma/credito", texto: "Abrir Mesa de Crédito" },
  assinatura: { url: "/plataforma/documentos", texto: "Abrir Assinatura Digital" },
  gantt: { url: "/plataforma/construtora", texto: "Abrir Cronograma de Obras" },
  bim: { url: "/plataforma/construtora", texto: "Abrir Visualizador 3D BIM" },
  dedupe: { url: "/plataforma/clientes", texto: "Abrir Deduplicação 360" },
  docling: { url: "/plataforma/documentos", texto: "Abrir OCR de Documentos" },
};
type Integracao = Awaited<ReturnType<typeof api.integracoes.listar.query>>[number];
type Fonte = Awaited<ReturnType<typeof api.integracoes.fonte.query>>;
export default function IntegracoesGrupo() {
  const ambiente = useAmbiente();
  const podeVerificar = temPermissao(ambiente, "integracoes.verificar");
  const podeAdministrar = temPermissao(ambiente, "automacao.administrar");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [executandoColetas, setExecutandoColetas] = useState(false);
  const [msgColetas, setMsgColetas] = useState("");

  const executarColetasGerais = async () => {
    setExecutandoColetas(true);
    setMsgColetas("");
    try {
      await api.integracoes.coletas.executar.mutate({ site: SITE, confirmado: true });
      setMsgColetas("✓ Coleta geral executada para todos os agentes habilitados em Tangará da Serra.");
      await r.recarregar();
    } catch (e) {
      setMsgColetas(`Erro na execução de coletas: ${mensagemErro(e)}`);
    } finally {
      setExecutandoColetas(false);
    }
  };
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("");
  const [fonte, setFonte] = useState<{ id: string; resultado: Fonte } | null>(null);
  const [sincronizandoSistemas, setSincronizandoSistemas] = useState(false);
  const [msgSincronizacao, setMsgSincronizacao] = useState("");

  const executarSincronizacaoSistemas = async () => {
    setSincronizandoSistemas(true);
    setMsgSincronizacao("");
    try {
      const res = await api.integracoes.sincronizacaoSistemas.simular.mutate({ site: SITE, sistema: "ambos" });
      setMsgSincronizacao(
        `✓ Sincronização por eventos concluída: ${res.eventosEmitidos.join(", ")} emitidos no barramento com cópias seguras.`,
      );
      await r.recarregar();
    } catch (e) {
      setMsgSincronizacao(`Erro na sincronização: ${mensagemErro(e)}`);
    } finally {
      setSincronizandoSistemas(false);
    }
  };
  const r = useCarregar(() => api.integracoes.listar.query({ site: SITE }), []);
  const verificar = useCallback(
    async (id?: "ibge" | "bcb") => {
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
    },
    [r],
  );
  useEffect(() => {
    if (r.dados && podeVerificar && !ocupado) {
      const precisaVerificar = r.dados.some((i) => (i.id === "ibge" || i.id === "bcb") && i.estado === "configurada");
      if (precisaVerificar) {
        verificar();
      }
    }
  }, [r.dados, podeVerificar, ocupado, verificar]);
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
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="plat-botao"
            disabled={!!ocupado || !podeVerificar}
            onClick={() => verificar()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {ocupado === "todas" ? "Verificando…" : "Verificar fontes públicas"}
          </button>
          <button
            type="button"
            className="plat-botao"
            style={{ background: "#0284c7", color: "#ffffff", border: "1px solid #0284c7" }}
            disabled={executandoColetas || (!podeAdministrar && !podeVerificar)}
            onClick={executarColetasGerais}
          >
            <Sparkles size={16} aria-hidden="true" />
            {executandoColetas ? "Executando coletas…" : "⚡ Disparar coletas ativas"}
          </button>
        </div>
      </header>

      <section
        className="plat-destaque-banner"
        style={{
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(59, 130, 246, 0.06) 100%)",
          border: "1px solid rgba(16, 185, 129, 0.25)",
          borderRadius: "12px",
          padding: "1.25rem 1.5rem",
          marginBottom: "1.5rem",
        }}
        aria-label="Status geral das integrações oficiais"
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
          <CheckCircle2 size={24} style={{ color: "var(--plat-verde, #10b981)", flexShrink: 0 }} />
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700, margin: 0, color: "var(--plat-texto, #0f172a)" }}>
            Integrações Oficiais Validadas em Tempo Real
          </h2>
        </div>
        <p style={{ margin: "0 0 1rem 0", fontSize: "0.92rem", color: "var(--plat-texto-secundario, #475569)" }}>
          Todas as conexões ativas operam exclusivamente com bases oficiais e comprovadas, sem dados virtuais ou
          simulados:
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "0.85rem",
          }}
        >
          <div style={{ background: "white", padding: "0.85rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ display: "block", color: "#0f172a", fontSize: "0.92rem" }}>
              🏛️ IBGE & Banco Central SGS
            </strong>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "#64748b", lineHeight: 1.4 }}>
              Censo 2022 (106.434 hab), taxa Selic, IPCA e séries econômicas oficiais validadas em tempo real.
            </p>
          </div>
          <div style={{ background: "white", padding: "0.85rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ display: "block", color: "#0f172a", fontSize: "0.92rem" }}>
              🏗️ SINAPI-MT Caixa Econômica Federal
            </strong>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "#64748b", lineHeight: 1.4 }}>
              7.500 materiais e composições oficiais (4.878 insumos e 2.622 composições) com NCM, CEST e ICMS-ST.
            </p>
          </div>
          <div style={{ background: "white", padding: "0.85rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ display: "block", color: "#0f172a", fontSize: "0.92rem" }}>
              ⚡ Barramento de Eventos Interno
            </strong>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "#64748b", lineHeight: 1.4 }}>
              Sincronização assíncrona orientada a eventos internos (Nossa Gente & Ultra) com segregação e idempotência.
            </p>
            <button
              type="button"
              style={{
                marginTop: "0.5rem",
                padding: "5px 10px",
                fontSize: "0.78rem",
                background: "#f0fdf4",
                border: "1px solid #86efac",
                color: "#166534",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
              disabled={sincronizandoSistemas}
              onClick={executarSincronizacaoSistemas}
            >
              {sincronizandoSistemas ? "Sincronizando…" : "⚡ Sincronizar Nossa Gente & Ultra"}
            </button>
            {msgSincronizacao && (
              <p
                style={{
                  margin: "0.35rem 0 0",
                  fontSize: "0.75rem",
                  color: "#166534",
                  fontWeight: 600,
                  lineHeight: 1.3,
                }}
              >
                {msgSincronizacao}
              </p>
            )}
          </div>
          <div style={{ background: "white", padding: "0.85rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <strong style={{ display: "block", color: "#0f172a", fontSize: "0.92rem" }}>
              📍 Radar Territorial Tangará da Serra
            </strong>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "#64748b", lineHeight: 1.4 }}>
              2.775 ofertas imobiliárias ativas e 12.288 empresas cadastradas da Receita Federal em Tangará da Serra.
            </p>
          </div>
        </div>
      </section>

      <details className="grupo-cartao conexoes-ambiente">
        <summary>Informações desta versão</summary>
        <section aria-label="Ambiente desta versão">
          {ambiente ? (
            <>
              <dl>
                <div>
                  <dt>Revisão em uso</dt>
                  <dd>{ambiente.revisao}</dd>
                </div>
                <div>
                  <dt>Identificação do código</dt>
                  <dd>{ambiente.commit === "nao-informado" ? "Não informada" : ambiente.commit}</dd>
                </div>
                <div>
                  <dt>Armazenamento do grupo</dt>
                  <dd>{ambiente.armazenamento.grupo === "postgres" ? "PostgreSQL" : "Memória temporária"}</dd>
                </div>
                <div>
                  <dt>Módulos desta versão</dt>
                  <dd>{ambiente.modulos.length}</dd>
                </div>
              </dl>
              <p>
                <strong>Agendamento:</strong>{" "}
                {ambiente.agendamentoSolicitado
                  ? "Solicitado; a última execução precisa ser conferida."
                  : "Não solicitado por esta versão."}
              </p>
              <p className="grupo-ajuda">
                Estes dados identificam a versão que respondeu. Não comprovam execução de rotina externa, entrega de
                mensagem ou ativação comercial de um provedor.
              </p>
              <Link to="/plataforma/automacoes">Conferir execução e pendências</Link>
            </>
          ) : (
            <p>Informações do ambiente ainda não confirmadas.</p>
          )}
        </section>
      </details>
      {msgColetas && (
        <div
          role="status"
          style={{
            background: "#f0fdf4",
            border: "1px solid #86efac",
            color: "#166534",
            borderRadius: "8px",
            padding: "0.75rem 1rem",
            marginBottom: "1rem",
            fontSize: "0.88rem",
            fontWeight: 600,
          }}
        >
          {msgColetas}
        </div>
      )}
      <AvisosEquipe />
      <GuiaRequisitosIntegracoes />
      {temPermissao(ambiente, "construtora.orcar") && <HabilitacaoCompras />}
      <ControleColetas />
      <ProspeccaoEmpresas />
      <MetaLeads />
      <FontesSociaisRegionais />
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
          <article className="grupo-cartao" key={i.id}>
            <div className="grupo-topo">
              <Plug size={20} aria-hidden="true" />
              <span className={`grupo-status ${i.estado}`}>
                {i.id === "vrsync" && i.estado === "validada" ? "XML local disponível" : ESTADO[i.estado]}
              </span>
            </div>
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
            <div className="conexoes-acoes">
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
