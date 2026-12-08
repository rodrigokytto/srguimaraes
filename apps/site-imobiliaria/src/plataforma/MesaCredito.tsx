import type { DossieCredito, ResumoPortal } from "@plataforma/api/catalogo";
import { useCallback, useEffect, useRef, useState } from "react";
import { centavos, dia, moeda, requisicao } from "../portal/api";
import { type Campo, Formulario, Mensagem } from "../portal/comum";
import { formatarDecimal } from "../portal/moeda";
import FilaCreditoUnificada from "./FilaCreditoUnificada";
import {
  PainelCincoCsCredito,
  PainelDossieCorbanCaixa,
  PainelEsteiraMultiBancos,
  PainelMargemConsignavel,
  PainelSegundoVotoColegiado,
  PainelSimuladorMcmvCaixa,
} from "./MesaCreditoModulosAvancados";
import "../portal/portal.css";
import "./credito.css";
import { AnexosCreditoEquipe } from "./AnexosCreditoEquipe";
import { ComparacaoBancariaCredito } from "./ComparacaoBancariaCredito";
import { ConexoesCredito } from "./ConexoesCredito";
import { canaisOficiais, modalidadesCanal } from "./canais-oficiais-credito";
import DiagnosticoCredito from "./DiagnosticoCredito";
import EmprestimosCredito from "./EmprestimosCredito";
import InteligenciaCredito from "./InteligenciaCredito";
import MercadoCreditoPublico from "./MercadoCreditoPublico";
import { acompanhamento, compararPrazos, etapaOperacional, hojeMesa } from "./mesa-prioridades";
import { amortizacoes, indexadores, QuadroPropostasCredito } from "./QuadroPropostasCredito";

const rotulos: Record<string, string> = {
  documentacao: "Documentação",
  revisao: "Revisão independente",
  aprovada_internamente: "Aprovada internamente",
  recusada_internamente: "Recusada internamente",
  cancelada: "Cancelada",
  imobiliario: "Financiamento imobiliário",
  home_equity: "Crédito com garantia de imóvel",
  construcao: "Construção e repasse",
  credito_proprio: "Crédito próprio",
  emprestimo_pessoal: "Empréstimo pessoal",
  capital_giro: "Capital de giro",
  consignado: "Empréstimo consignado",
  identificacao: "Identificação",
  renda: "Comprovação de renda",
  imovel: "Documentação do bem",
  autorizacao: "Autorização para encaminhamento",
  pendente: "Pendente",
  conferido: "Conferido",
  dispensado: "Dispensado",
  enviada: "Envio externo registrado",
  aprovada: "Aprovação externa registrada",
  recusada: "Recusa externa registrada",
  contratada: "Contratação externa registrada",
  liberada: "Liberação externa registrada",
  criar: "Cadastro",
  parecer: "Parecer",
  revisar: "Revisão",
  documento: "Documento",
  instituicao: "Instituição",
  anotar: "Anotação",
  editar: "Atualização cadastral",
  cancelar: "Cancelamento",
};
const opcoes = (itens: string[]) => itens.map((valor) => ({ valor, rotulo: rotulos[valor] ?? valor }));
const justificativa: Campo = {
  nome: "evidencia",
  rotulo: "Justificativa e evidência",
  tipo: "textarea",
  min: 10,
  max: 2000,
  ajuda: "Descreva a conferência e a referência da evidência. Não inclua senhas ou dados de saúde.",
};
const numero = (nome: string, rotulo: string, valor?: string): Campo => ({
  nome,
  rotulo,
  tipo: rotulo.includes("(%)") ? "decimal" : "number",
  min: 0,
  passo: "0.01",
  valor,
});
const prioridade = {
  documentos: ["Conferir documentos", "documentos"],
  parecer: ["Preparar parecer", "parecer"],
  revisao: ["Abrir revisão independente", "revisao"],
  instituicoes: ["Acompanhar instituições", "instituicoes"],
  encerrado: ["Consultar histórico", "historico"],
} as const;
const contagem = new Intl.NumberFormat("pt-BR");
const situacoesAbertas = ["documentacao", "revisao", "aprovada_internamente"] as const;

function focarSecao(id: string) {
  const alvo = document.getElementById(id);
  if (alvo instanceof HTMLDetailsElement) {
    alvo.open = true;
    alvo.querySelector("summary")?.focus();
  } else {
    alvo?.focus();
  }
}

export default function MesaCredito() {
  const novoDossie = useRef<HTMLDetailsElement>(null);
  const tituloDossie = useRef<HTMLHeadingElement>(null);
  const [dossies, setDossies] = useState<DossieCredito[]>([]),
    [resumo, setResumo] = useState<ResumoPortal | null>(null),
    [selecionado, setSelecionado] = useState(""),
    [origemCadastro, setOrigemCadastro] = useState(""),
    [busca, setBusca] = useState(""),
    [filtro, setFiltro] = useState(""),
    [filtroPrazo, setFiltroPrazo] = useState(""),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [carregando, setCarregando] = useState(true);
  const carregar = useCallback(async (signal?: AbortSignal) => {
    const [d, r] = await Promise.all([
      requisicao<DossieCredito[]>("/credito", undefined, true, signal),
      requisicao<ResumoPortal>("/resumo", undefined, true, signal),
    ]);
    if (!signal?.aborted) {
      setDossies(d);
      setResumo(r);
      setCarregando(false);
      setErro("");
    }
  }, []);
  useEffect(() => {
    const c = new AbortController();
    carregar(c.signal).catch((e) => {
      if (!c.signal.aborted) {
        setErro(e.message);
        setCarregando(false);
      }
    });
    return () => c.abort();
  }, [carregar]);
  const d = dossies.find((x) => x.id === selecionado);
  const hoje = hojeMesa();
  const [acao, secao] = d ? prioridade[etapaOperacional(d)] : prioridade.encerrado;
  const clientes = new Map(resumo?.clientes.map((c) => [c.id, c.nome]) ?? []);
  const abertos = dossies.filter((x) => etapaOperacional(x) !== "encerrado");
  const vencidos = abertos.filter((x) => acompanhamento(x, hoje) === "vencido");
  const vencemHoje = abertos.filter((x) => acompanhamento(x, hoje) === "vence_hoje");
  const convertidas = new Set(dossies.map((x) => x.propostaOrigemId));
  const clientesAtivos = new Set(resumo?.clientes.filter((c) => c.ativo).map((c) => c.id));
  const propostas = resumo?.propostas.filter((p) => !convertidas.has(p.id)) ?? [];
  const propostasPortal = new Map(
    propostas.map((p) => [
      p.id,
      {
        instituicao: p.instituicao,
        preparavel: ["solicitada", "documentacao"].includes(p.situacao) && clientesAtivos.has(p.clienteId),
      },
    ]),
  );
  const propostaCadastro = propostasPortal.get(origemCadastro)?.preparavel
    ? propostas.find((p) => p.id === origemCadastro)
    : undefined;
  function prepararCadastro(id: string) {
    if (id !== origemCadastro) {
      if (
        novoDossie.current?.querySelector('form[data-alterado="true"]') &&
        !window.confirm("Descartar os dados ainda não salvos e carregar esta solicitação?")
      )
        return;
      setOrigemCadastro(id);
    }
    if (novoDossie.current) {
      novoDossie.current.open = true;
      novoDossie.current.querySelector("summary")?.focus();
    }
  }
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const visiveis = dossies
    .filter(
      (x) =>
        (!filtro || x.situacao === filtro) &&
        (!filtroPrazo || acompanhamento(x, hoje) === filtroPrazo) &&
        `${x.referencia} ${clientes.get(x.clienteId) ?? ""} ${x.responsavel}`
          .toLocaleLowerCase("pt-BR")
          .includes(termo),
    )
    .sort(
      (a, b) =>
        Number(etapaOperacional(a) === "encerrado") - Number(etapaOperacional(b) === "encerrado") ||
        compararPrazos(a.prazo, b.prazo),
    );
  const dossieAberto = d?.id;
  useEffect(() => {
    if (dossieAberto) tituloDossie.current?.focus();
  }, [dossieAberto]);
  function abrirDossie(id: string) {
    if (id === selecionado) tituloDossie.current?.focus();
    else setSelecionado(id);
  }
  async function comandar(dados: Record<string, unknown>) {
    if (!d) return;
    try {
      const atualizado = await requisicao<DossieCredito>(`/credito/${d.id}`, { ...dados, versao: d.versao }, true);
      setDossies((lista) =>
        lista.map((item) => (item.id === atualizado.id && item.versao < atualizado.versao ? atualizado : item)),
      );
      setErro("");
      setAviso("Dossiê atualizado com histórico.");
    } catch (e) {
      if ((e as { status?: number }).status === 409) await carregar();
      throw e;
    }
  }
  return (
    <div className="portal-gestao mesa-credito">
      <header className="portal-boas-vindas">
        <div>
          <span className="portal-sobrancelha">Operação financeira · propostas e dossiês</span>
          <h1>Mesa de crédito</h1>
          <p>Organize prazos, revise dossiês e compare as propostas recebidas de cada instituição.</p>
        </div>
        <div className="credito-topo-acoes">
          <button
            type="button"
            className="portal-botao"
            disabled={!resumo || carregando}
            onClick={() => {
              const alvo = novoDossie.current;
              if (!alvo) return;
              alvo.open = true;
              alvo.querySelector("summary")?.focus({ preventScroll: true });
              alvo.scrollIntoView({
                block: "start",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
              });
            }}
          >
            Cadastrar operação
          </button>
          <a className="portal-botao secundario" href="/plataforma/portal-clientes">
            Clientes e documentos
          </a>
        </div>
      </header>
      {import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname) && (
        <p className="portal-aviso" role="note">
          Ambiente Operacional Autorizado · Mesa de Crédito Caixa & Correspondente Bancário · Casanova Imóveis & Nossa
          Casa
        </p>
      )}
      <nav className="credito-atalhos" aria-label="Seções da mesa">
        <a href="#mesa-operacoes">Operações</a>
        <a href="#mesa-entradas">Entradas e CRM</a>
        <a href="#mesa-ferramentas">Simulações e taxas</a>
        <button type="button" onClick={() => focarSecao("mesa-conexoes")}>
          Conexões bancárias
        </button>
        <a href="/plataforma/corban" style={{ fontWeight: "bold", color: "#047857" }}>
          🏦 Esteira Corban (9 Etapas)
        </a>
        <a href="/plataforma/boletos" style={{ fontWeight: "bold", color: "#4F46E5" }}>
          📄 Boletos Febraban & Pix
        </a>
      </nav>
      <Mensagem texto={aviso} />
      {erro && (
        <p role="alert" className="portal-erro">
          {erro}
        </p>
      )}
      {carregando ? (
        <p role="status">Carregando mesa de crédito…</p>
      ) : !resumo ? (
        <button type="button" onClick={() => carregar().catch((e) => setErro(e.message))}>
          Tentar novamente
        </button>
      ) : (
        <>
          <section className="credito-resumo" aria-labelledby="mesa-prioridades">
            <div>
              <span className="portal-sobrancelha">Visão de acompanhamento</span>
              <h2 id="mesa-prioridades">Prioridades da Mesa</h2>
              <p>Prazos no horário de Tangará da Serra. Os atalhos aplicam filtros à fila de operações.</p>
            </div>
            <div className="portal-indicadores">
              <article>
                <span>Operações em aberto</span>
                <strong>{contagem.format(abertos.length)}</strong>
                <small>
                  {moeda(abertos.reduce((valor, x) => valor + x.valorBemCentavos - x.entradaCentavos, 0))} solicitados
                </small>
              </article>
              {(
                [
                  ["Prazo vencido", "vencido", vencidos.length],
                  ["Vence hoje", "vence_hoje", vencemHoje.length],
                  ["Aguardando revisão", "revisao", abertos.filter((x) => x.situacao === "revisao").length],
                ] as const
              ).map(([rotulo, alvo, quantidade]) => (
                <button
                  type="button"
                  className="credito-indicador-acao"
                  key={alvo}
                  onClick={() => {
                    setBusca("");
                    setFiltro(alvo === "revisao" ? alvo : "");
                    setFiltroPrazo(alvo === "revisao" ? "" : alvo);
                    focarSecao("mesa-operacoes");
                  }}
                >
                  <span>{rotulo}</span>
                  <strong>{contagem.format(quantidade)}</strong>
                  <small>Ver na fila</small>
                </button>
              ))}
            </div>
          </section>
          <details ref={novoDossie} className="portal-cartao credito-novo-dossie">
            <summary>Novo dossiê</summary>
            <p className="portal-ajuda">
              Busque pelo nome entre os clientes ativos do Portal. Se a pessoa estiver apenas no Cliente 360, vincule o
              cadastro em “Clientes e documentos” antes de criar o dossiê. Selecionar um cadastro não autoriza análise
              de crédito nem preenche renda automaticamente.
            </p>
            {propostaCadastro && (
              <p className="portal-aviso" role="status">
                Solicitação do portal carregada. Confira os valores e preencha renda comprovada, compromissos, prazo e
                responsável.
              </p>
            )}
            <Formulario
              key={origemCadastro}
              botao="Criar dossiê"
              campos={[
                {
                  nome: "clienteId",
                  rotulo: "Cliente",
                  tipo: "select",
                  valor: propostaCadastro?.clienteId,
                  opcoes: resumo.clientes.filter((c) => c.ativo).map((c) => ({ valor: c.id, rotulo: c.nome })),
                },
                {
                  nome: "propostaOrigemId",
                  rotulo: "Solicitação do portal (opcional)",
                  tipo: "select",
                  opcional: true,
                  valor: propostaCadastro?.id,
                  opcoes: propostas.map((p) => ({
                    valor: p.id,
                    rotulo: `${clientes.get(p.clienteId) ?? "Cliente"} · ${p.instituicao}`,
                  })),
                },
                {
                  nome: "produto",
                  rotulo: "Produto",
                  tipo: "select",
                  valor: propostaCadastro && "imobiliario",
                  opcoes: opcoes([
                    "imobiliario",
                    "home_equity",
                    "construcao",
                    "credito_proprio",
                    "emprestimo_pessoal",
                    "capital_giro",
                    "consignado",
                  ]),
                },
                { nome: "referencia", rotulo: "Referência do imóvel ou operação", max: 200 },
                { nome: "responsavel", rotulo: "Responsável pela operação", max: 200 },
                { nome: "prazo", rotulo: "Prazo de acompanhamento", tipo: "date" },
                numero(
                  "valorBem",
                  "Valor do bem ou crédito solicitado (R$)",
                  propostaCadastro && String(propostaCadastro.valorImovelCentavos / 100),
                ),
                numero("entrada", "Entrada (R$)", propostaCadastro && String(propostaCadastro.entradaCentavos / 100)),
                numero("renda", "Renda mensal comprovada (R$)"),
                numero("compromissos", "Compromissos mensais existentes (R$)"),
                {
                  nome: "limiteComprometimento",
                  rotulo: "Limite interno de comprometimento (%)",
                  tipo: "decimal",
                  min: 1,
                  max: 100,
                  valor: "30",
                  ajuda: "Premissa interna para análise. Não substitui a política de cada instituição.",
                },
              ]}
              enviar={async (f) => {
                const novo = await requisicao<DossieCredito>(
                  "/credito",
                  {
                    clienteId: f.get("clienteId"),
                    propostaOrigemId: f.get("propostaOrigemId") || undefined,
                    produto: f.get("produto"),
                    referencia: f.get("referencia"),
                    responsavel: f.get("responsavel"),
                    prazo: f.get("prazo"),
                    valorBemCentavos: centavos(f.get("valorBem")),
                    entradaCentavos: centavos(f.get("entrada")),
                    rendaCentavos: centavos(f.get("renda")),
                    compromissosCentavos: centavos(f.get("compromissos")),
                    limiteComprometimento: Number(f.get("limiteComprometimento")),
                  },
                  true,
                );
                await carregar();
                setSelecionado(novo.id);
                setOrigemCadastro("");
                if (novoDossie.current) novoDossie.current.open = false;
                setAviso("Dossiê criado. Confira a documentação antes de emitir parecer.");
              }}
            />
          </details>
          <section className="credito-painel-fila" aria-label="Fila de crédito">
            <h2 id="mesa-operacoes" tabIndex={-1}>
              Fila de operações
            </h2>
            <div className="credito-filtros">
              <label>
                Buscar cliente, referência ou responsável
                <input
                  name="buscaOperacao"
                  type="search"
                  autoComplete="off"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </label>
              <label>
                Etapa
                <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                  <option value="">Todas</option>
                  {opcoes([...situacoesAbertas, "recusada_internamente", "cancelada"]).map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.rotulo}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Acompanhamento
                <select value={filtroPrazo} onChange={(e) => setFiltroPrazo(e.target.value)}>
                  <option value="">Todos os prazos</option>
                  <option value="vencido">Prazo vencido</option>
                  <option value="vence_hoje">Vence hoje</option>
                  <option value="em_dia">Em dia</option>
                  <option value="sem_prazo">Sem prazo cadastrado</option>
                  <option value="encerrado">Encerrado</option>
                </select>
              </label>
            </div>
            <p className="portal-ajuda" role="status">
              {contagem.format(visiveis.length)} de {contagem.format(dossies.length)} operações
            </p>
            <div className="credito-fila">
              {visiveis.length === 0 ? (
                <div className="credito-fila-vazia">
                  <strong>Nenhum dossiê nesta seleção.</strong>
                  <p>
                    {dossies.length
                      ? "Ajuste a busca ou limpe os filtros para localizar a operação."
                      : "Cadastre uma operação ou confira as entradas recebidas pelo portal."}
                  </p>
                  {dossies.length > 0 && (
                    <button
                      className="portal-botao secundario"
                      type="button"
                      onClick={() => {
                        setBusca("");
                        setFiltro("");
                        setFiltroPrazo("");
                      }}
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              ) : (
                visiveis.map((x) => (
                  <button
                    type="button"
                    className={`credito-operacao ${d?.id === x.id ? "selecionada" : ""}`}
                    key={x.id}
                    onClick={() => abrirDossie(x.id)}
                    aria-pressed={d?.id === x.id}
                  >
                    <strong>{clientes.get(x.clienteId) ?? "Cliente"}</strong>
                    <span>{x.referencia}</span>
                    <span className="credito-etapa">{rotulos[x.situacao]}</span>
                    {(acompanhamento(x, hoje) === "vencido" || acompanhamento(x, hoje) === "vence_hoje") && (
                      <span className="credito-prazo">{x.prazo === hoje ? "Vence hoje" : "Prazo vencido"}</span>
                    )}
                    <span>
                      {moeda(x.valorBemCentavos - x.entradaCentavos)} · Prazo {dia(x.prazo)}
                    </span>
                    <small>{x.responsavel}</small>
                  </button>
                ))
              )}
            </div>
          </section>
          {d && (
            <section className="credito-dossie" aria-label="Dossiê selecionado" key={d.id}>
              <h2 ref={tituloDossie} tabIndex={-1}>
                {d.referencia}
              </h2>
              <p>
                {clientes.get(d.clienteId)} · {rotulos[d.produto]} · {rotulos[d.situacao]} · Versão {d.versao}
              </p>
              <div className="portal-indicadores">
                <article>
                  <span>Valor solicitado</span>
                  <strong>{moeda(d.valorBemCentavos - d.entradaCentavos)}</strong>
                </article>
                <article>
                  <span>Renda mensal</span>
                  <strong>{moeda(d.rendaCentavos)}</strong>
                </article>
                <article>
                  <span>Compromissos existentes</span>
                  <strong>{moeda(d.compromissosCentavos)}</strong>
                </article>
              </div>
              <div className="credito-proxima-acao">
                <div>
                  <span className="portal-sobrancelha">Próxima ação</span>
                  <strong>{acao}</strong>
                </div>
                <button
                  className="portal-botao secundario"
                  type="button"
                  onClick={() => focarSecao(`mesa-dossie-${secao}`)}
                >
                  Ir para a etapa
                </button>
              </div>
              {d.situacao === "documentacao" && <EditarDossie d={d} enviar={comandar} />}
              <DiagnosticoCredito key={`diagnostico-${d.id}-${d.versao}`} dossie={d} />
              {["emprestimo_pessoal", "capital_giro", "consignado"].includes(d.produto) ? (
                <EmprestimosCredito key={`emprestimo-${d.id}-${d.versao}`} dossie={d} />
              ) : (
                <InteligenciaCredito key={`analise-${d.id}-${d.versao}`} dossie={d} />
              )}
              {!["emprestimo_pessoal", "capital_giro", "consignado"].includes(d.produto) && <SimulacaoCredito d={d} />}
              <ComparacaoBancariaCredito key={`instituicoes-${d.id}-${d.versao}`} dossie={d} />
              <AnexosCreditoEquipe key={d.id} dossie={d.id} />
              <h3 id="mesa-dossie-documentos" tabIndex={-1}>
                Documentação e conferência
              </h3>
              <p>
                Os documentos privados são publicados em Clientes e documentos. A dispensa exige justificativa; a
                conferência pode registrar evidência de documento mantido no sistema autorizado da instituição.
              </p>
              {d.documentos.map((item) => (
                <details className="portal-cartao" key={item.tipo}>
                  <summary>
                    {rotulos[item.tipo]} · {rotulos[item.situacao]}
                  </summary>
                  {item.evidencia && <p>{item.evidencia}</p>}
                  {d.situacao === "documentacao" && (
                    <Formulario
                      key={`${d.versao}-${item.tipo}`}
                      botao={`Atualizar ${rotulos[item.tipo]}`}
                      campos={[
                        {
                          nome: "situacao",
                          rotulo: "Conferência",
                          tipo: "select",
                          opcoes: opcoes(["pendente", "conferido", "dispensado"]),
                          valor: item.situacao,
                        },
                        {
                          nome: "documentoId",
                          rotulo: "Documento privado do cliente",
                          tipo: "select",
                          opcional: true,
                          opcoes: resumo.documentos
                            .filter((doc) => doc.clienteId === d.clienteId)
                            .map((doc) => ({ valor: doc.id, rotulo: doc.nome })),
                        },
                        justificativa,
                      ]}
                      enviar={(f) =>
                        comandar({
                          acao: "documento",
                          item: item.tipo,
                          situacao: f.get("situacao"),
                          documentoId: f.get("documentoId") || undefined,
                          evidencia: f.get("evidencia"),
                        })
                      }
                    />
                  )}
                </details>
              ))}
              {d.parecer && (
                <article className="portal-cartao">
                  <h3>Parecer do analista</h3>
                  <p>{d.parecer.evidencia}</p>
                  <small>Responsável: {d.parecer.ator}</small>
                </article>
              )}
              {d.situacao === "documentacao" && (
                <section aria-label="Preparar parecer">
                  <h3 id="mesa-dossie-parecer" tabIndex={-1}>
                    Preparar parecer
                  </h3>
                  <Formulario
                    botao="Encaminhar parecer para revisão"
                    campos={[justificativa]}
                    enviar={(f) => comandar({ acao: "parecer", evidencia: f.get("evidencia") })}
                  />
                </section>
              )}
              {["revisao", "aprovada_internamente"].includes(d.situacao) && (
                <details className="portal-cartao" id="mesa-dossie-revisao">
                  <summary>Revisão independente</summary>
                  <p>
                    Uma pessoa diferente do criador e do analista deve registrar a decisão. Aprovação interna autoriza o
                    encaminhamento; a instituição decide a concessão.
                  </p>
                  <Formulario
                    botao="Registrar revisão"
                    campos={[
                      {
                        nome: "resultado",
                        rotulo: "Decisão interna",
                        tipo: "select",
                        opcoes: opcoes(
                          d.situacao === "revisao" ? ["aprovar", "devolver", "recusar"] : ["devolver"],
                        ).map((o) => ({
                          ...o,
                          rotulo: (
                            {
                              aprovar: "Aprovar encaminhamento",
                              devolver: "Devolver para documentação",
                              recusar: "Recusar internamente",
                            } as Record<string, string>
                          )[o.valor]!,
                        })),
                      },
                      justificativa,
                    ]}
                    enviar={(f) =>
                      comandar({ acao: "revisar", resultado: f.get("resultado"), evidencia: f.get("evidencia") })
                    }
                  />
                </details>
              )}
              <h3 id="mesa-dossie-instituicoes" tabIndex={-1}>
                Instituições e condições
              </h3>
              <p>Registre aqui protocolos e retornos recebidos pelos canais externos de cada instituição.</p>
              <QuadroPropostasCredito dossie={d} rotulos={rotulos} />
              {d.instituicoes.length === 0 && <p>Nenhuma instituição com envio registrado.</p>}
              {d.situacao === "aprovada_internamente" && <RetornoInstituicao produto={d.produto} enviar={comandar} />}
              {!["cancelada", "recusada_internamente"].includes(d.situacao) && (
                <details className="portal-cartao">
                  <summary>Anotações e encerramento</summary>
                  <Formulario
                    botao="Salvar acompanhamento"
                    campos={[
                      {
                        nome: "acao",
                        rotulo: "Ação",
                        tipo: "select",
                        opcoes: [
                          { valor: "anotar", rotulo: "Registrar anotação" },
                          { valor: "cancelar", rotulo: "Cancelar dossiê" },
                        ],
                      },
                      justificativa,
                    ]}
                    enviar={(f) => comandar({ acao: f.get("acao"), evidencia: f.get("evidencia") })}
                  />
                </details>
              )}
              <h3 id="mesa-dossie-historico" tabIndex={-1}>
                Histórico auditável
              </h3>
              <ol className="credito-historico">
                {[...d.historico].reverse().map((h) => (
                  <li key={h.versao}>
                    <strong>
                      {rotulos[h.acao]} · v{h.versao}
                    </strong>
                    <p>{h.evidencia}</p>
                    <small>
                      {new Date(h.em).toLocaleString("pt-BR")} · {h.ator}
                    </small>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
      <FilaCreditoUnificada
        selecionar={abrirDossie}
        prepararCadastro={prepararCadastro}
        propostasPortal={propostasPortal}
        versao={dossies.map((x) => `${x.id}:${x.versao}`).join("|")}
      />
      <section className="credito-ferramentas" aria-label="Ferramentas de análise de crédito">
        <h2 id="mesa-ferramentas" tabIndex={-1}>
          Ferramentas de análise
        </h2>
        <p>Abra a ferramenta necessária. Seus valores permanecem nesta página ao recolher.</p>
        <details className="credito-ferramenta">
          <summary>Viabilidade imobiliária</summary>
          <InteligenciaCredito />
        </details>
        <details className="credito-ferramenta">
          <summary>Empréstimos e capital de giro</summary>
          <EmprestimosCredito />
        </details>
        <details id="mesa-taxas" className="credito-ferramenta">
          <summary>Taxas por instituição</summary>
          <MercadoCreditoPublico />
        </details>
      </section>
      <details id="mesa-conexoes" className="credito-ferramenta">
        <summary>Conexões de crédito</summary>
        <ConexoesCredito abrirTaxas={() => focarSecao("mesa-taxas")} />
      </details>
      <details id="mesa-cinco-cs" className="credito-ferramenta" open>
        <summary>Motor dos 5 Cs do Crédito Imobiliário (Score 0-1000)</summary>
        <PainelCincoCsCredito />
      </details>
      <details id="mesa-segundo-voto" className="credito-ferramenta" open>
        <summary>2º Voto Colegiado & Governança Corban (Res. CMN 4.935/2021)</summary>
        <PainelSegundoVotoColegiado />
      </details>
      <details id="mesa-mcmv-caixa" className="credito-ferramenta">
        <summary>Simulador Minha Casa Minha Vida (MCMV) & Quotas Caixa</summary>
        <PainelSimuladorMcmvCaixa />
      </details>
      <details id="mesa-dossie-corban" className="credito-ferramenta">
        <summary>Dossiê Probatório Digital Corban & Protocolo SIOPI</summary>
        <PainelDossieCorbanCaixa />
      </details>
      <details id="mesa-margem-consignavel" className="credito-ferramenta" open>
        <summary>Calculadora Pericial de Margem Consignável (Lei 14.431/22 & 14.509/23)</summary>
        <PainelMargemConsignavel />
      </details>
      <details id="mesa-esteira-multibancos" className="credito-ferramenta" open>
        <summary>Esteira Operacional Multi-Bancos (Caixa, BB, Sicredi, Sicoob, Bradesco, Itaú)</summary>
        <PainelEsteiraMultiBancos />
      </details>
    </div>
  );
}
function RetornoInstituicao({
  produto,
  enviar,
}: {
  produto: DossieCredito["produto"];
  enviar: (dados: Record<string, unknown>) => Promise<void>;
}) {
  const secao = useRef<HTMLDetailsElement>(null);
  const [instituicao, setInstituicao] = useState({ nome: "", escolha: 0 });
  const modalidade = modalidadesCanal[produto];
  const canais = modalidade ? canaisOficiais[modalidade] : [];
  function prepararRegistro(nome: string) {
    const formulario = secao.current?.querySelector("form");
    if (formulario?.getAttribute("aria-busy") === "true") return;
    if (formulario?.dataset.alterado === "true" && !window.confirm("Descartar os dados ainda não registrados?")) return;
    setInstituicao((anterior) => ({ nome, escolha: anterior.escolha + 1 }));
  }
  return (
    <details className="portal-cartao" ref={secao}>
      <summary>Registrar envio ou retorno externo</summary>
      {canais.length > 0 && (
        <section aria-label="Canais oficiais do dossiê">
          <p>
            Abra o canal da instituição para consultar condições. Para registrar o retorno, use o nome da instituição no
            formulário. Abrir o canal não transfere dados do dossiê.
          </p>
          <ul>
            {canais.map(([nome, url]) => (
              <li key={nome}>
                <a href={url} target="_blank" rel="noreferrer">
                  {nome} · canal oficial
                </a>{" "}
                <button type="button" className="portal-botao secundario" onClick={() => prepararRegistro(nome)}>
                  Usar {nome} no registro
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Formulario
        key={instituicao.escolha}
        botao="Registrar operação externa"
        campos={[
          {
            nome: "instituicao",
            rotulo: "Instituição ou parceiro",
            valor: instituicao.nome,
            max: 200,
            ajuda: "Use o mesmo nome em cada atualização da proposta.",
          },
          {
            nome: "situacao",
            rotulo: "Situação externa",
            tipo: "select",
            opcoes: opcoes(["enviada", "pendente", "aprovada", "recusada", "contratada", "liberada", "cancelada"]),
          },
          { nome: "protocolo", rotulo: "Protocolo ou contrato da instituição", min: 3, max: 150 },
          { nome: "validade", rotulo: "Validade da aprovação", tipo: "date", opcional: true },
          ...[
            numero("valorAprovado", "Valor aprovado (R$)"),
            numero("parcela", "Parcela informada (R$)"),
            numero("entradaExigida", "Entrada exigida pelo banco (R$)"),
            numero("totalAPagar", "Total a pagar informado pelo banco (R$)"),
            numero("seguroMensal", "Seguro mensal informado (R$)"),
            numero("tarifas", "Tarifas informadas (R$)"),
            numero("taxaAnual", "Taxa efetiva anual (%)"),
            numero("cetAnual", "CET anual informado (%)"),
            { nome: "prazoMeses", rotulo: "Prazo aprovado (meses)", tipo: "number", min: 1, max: 600 } as Campo,
          ].map((c) => ({ ...c, opcional: true })),
          {
            nome: "indexador",
            rotulo: "Indexador da proposta",
            tipo: "select",
            opcional: true,
            opcoes: Object.entries(indexadores).map(([valor, rotulo]) => ({ valor, rotulo })),
            ajuda: "Informe no retorno de aprovação, conforme a proposta da instituição.",
          },
          {
            nome: "amortizacao",
            rotulo: "Sistema de amortização da proposta",
            tipo: "select",
            opcional: true,
            opcoes: Object.entries(amortizacoes).map(([valor, rotulo]) => ({ valor, rotulo })),
          },
          { nome: "exigenciasDocumentais", rotulo: "Exigências documentais do banco", opcional: true, max: 500 },
          justificativa,
        ]}
        enviar={(f) =>
          enviar({
            acao: "instituicao",
            instituicao: f.get("instituicao"),
            situacao: f.get("situacao"),
            protocolo: f.get("protocolo"),
            validade: f.get("validade") || undefined,
            valorAprovadoCentavos: f.get("valorAprovado") ? centavos(f.get("valorAprovado")) : undefined,
            parcelaCentavos: f.get("parcela") ? centavos(f.get("parcela")) : undefined,
            entradaExigidaCentavos: f.get("entradaExigida") ? centavos(f.get("entradaExigida")) : undefined,
            totalAPagarCentavos: f.get("totalAPagar") ? centavos(f.get("totalAPagar")) : undefined,
            seguroMensalCentavos: f.get("seguroMensal") ? centavos(f.get("seguroMensal")) : undefined,
            tarifasCentavos: f.get("tarifas") ? centavos(f.get("tarifas")) : undefined,
            exigenciasDocumentais: String(f.get("exigenciasDocumentais") ?? "").trim() || undefined,
            taxaAnual: f.get("taxaAnual") !== "" ? Number(f.get("taxaAnual")) : undefined,
            cetAnual: f.get("cetAnual") !== "" ? Number(f.get("cetAnual")) : undefined,
            prazoMeses: f.get("prazoMeses") ? Number(f.get("prazoMeses")) : undefined,
            indexador: f.get("indexador") || undefined,
            amortizacao: f.get("amortizacao") || undefined,
            evidencia: f.get("evidencia"),
          })
        }
      />
    </details>
  );
}
type Resultado = {
  simulacao: { primeiraParcela: number; ultimaParcela: number; totalJuros: number; avisos: string[] };
  comprometimentoTotal: number;
  limiteInterno: number;
  acimaLimiteInterno: boolean;
};
function SimulacaoCredito({ d }: { d: DossieCredito }) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  return (
    <details className="portal-cartao">
      <summary>Simulação e capacidade de pagamento</summary>
      <p>
        Estimativa SAC/Price sem seguros, tarifas, correção ou CET. Taxas são informadas pela equipe. A análise não
        decide a concessão.
      </p>
      <Formulario
        botao="Calcular capacidade"
        limparAoEnviar={false}
        campos={[
          { ...numero("taxaAnual", "Taxa efetiva anual (%)"), max: 40 },
          { nome: "prazoMeses", rotulo: "Prazo da simulação (meses)", tipo: "number", min: 12, max: 420, valor: "360" },
          {
            nome: "sistema",
            rotulo: "Sistema de amortização",
            tipo: "select",
            opcoes: [
              { valor: "sac", rotulo: "SAC" },
              { valor: "price", rotulo: "Price" },
            ],
            valor: "sac",
          },
        ]}
        enviar={async (f) => {
          setResultado(
            await requisicao<Resultado>(
              `/credito/${d.id}/simular`,
              {
                taxaAnual: Number(f.get("taxaAnual")),
                prazoMeses: Number(f.get("prazoMeses")),
                sistema: f.get("sistema"),
              },
              true,
            ),
          );
        }}
      />
      {resultado && (
        <div role="status">
          <p>
            Primeira parcela {moeda(Math.round(resultado.simulacao.primeiraParcela * 100))} · Última{" "}
            {moeda(Math.round(resultado.simulacao.ultimaParcela * 100))} · Juros totais{" "}
            {moeda(Math.round(resultado.simulacao.totalJuros * 100))}
          </p>
          <p>
            Comprometimento total {formatarDecimal(resultado.comprometimentoTotal)}% · Limite interno{" "}
            {formatarDecimal(resultado.limiteInterno)}% ·{" "}
            {resultado.acimaLimiteInterno
              ? "Acima da premissa interna: avaliar alternativas."
              : "Dentro da premissa interna informada."}
          </p>
          {resultado.simulacao.avisos.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </div>
      )}
    </details>
  );
}

function EditarDossie({ d, enviar }: { d: DossieCredito; enviar: (dados: Record<string, unknown>) => Promise<void> }) {
  return (
    <details className="portal-cartao">
      <summary>Atualizar dados e acompanhamento</summary>
      <Formulario
        key={d.versao}
        botao="Salvar dados do dossiê"
        campos={[
          { nome: "referencia", rotulo: "Referência da operação", valor: d.referencia },
          { nome: "responsavel", rotulo: "Responsável", valor: d.responsavel },
          { nome: "prazo", rotulo: "Prazo de acompanhamento", tipo: "date", valor: d.prazo },
          numero("valorBem", "Valor do bem atualizado (R$)", String(d.valorBemCentavos / 100)),
          numero("entrada", "Entrada atualizada (R$)", String(d.entradaCentavos / 100)),
          numero("renda", "Renda mensal atualizada (R$)", String(d.rendaCentavos / 100)),
          numero("compromissos", "Compromissos atualizados (R$)", String(d.compromissosCentavos / 100)),
          {
            nome: "limiteComprometimento",
            rotulo: "Limite interno atualizado (%)",
            tipo: "decimal",
            min: 1,
            max: 100,
            valor: String(d.limiteComprometimento),
          },
          justificativa,
        ]}
        enviar={(f) =>
          enviar({
            acao: "editar",
            evidencia: f.get("evidencia"),
            dados: {
              clienteId: d.clienteId,
              propostaOrigemId: d.propostaOrigemId,
              produto: d.produto,
              referencia: f.get("referencia"),
              responsavel: f.get("responsavel"),
              prazo: f.get("prazo"),
              valorBemCentavos: centavos(f.get("valorBem")),
              entradaCentavos: centavos(f.get("entrada")),
              rendaCentavos: centavos(f.get("renda")),
              compromissosCentavos: centavos(f.get("compromissos")),
              limiteComprometimento: Number(f.get("limiteComprometimento")),
            },
          })
        }
      />
    </details>
  );
}
