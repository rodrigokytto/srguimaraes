import { CalendarDays, ChevronLeft, ChevronRight, Download, RefreshCw } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { nomeNaAgenda, useEscopoAgenda, VisaoAgenda } from "../lib/agenda-equipe";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import { diaComercial, gerarCompromissosIcs } from "../lib/central-corretor";
import { useCarregar } from "../lib/marca";
import { PERIODOS, visitaAtiva } from "../painel/gestao/operacao";
import { Carregando, Erro } from "./comum";

const AgendaGoogleDemonstracao = lazy(() => import("./AgendaGoogleGrupo"));
const modos = { dia: "Dia", semana: "Semana", mes: "Mês", lista: "Lista" } as const;
type Modo = keyof typeof modos;
const etapas: Record<string, string> = {
  qualificar: "A qualificar",
  busca: "Em busca / captação",
  opcoes: "Opções apresentadas",
  visita: "Visita",
  proposta: "Proposta",
};
const tipos = { reserva: "Visitas reservadas", solicitacao: "Visitas solicitadas", crm: "Ações do CRM" } as const;
type Tipo = keyof typeof tipos;
type Compromisso = {
  id: string;
  dia: string;
  tipo: Tipo;
  titulo: string;
  contexto: string;
  rotulo: string;
  horario: string;
  inicio?: string;
  fim?: string;
  responsavelId: string | null;
  link: string;
  empresaId?: string;
  etapa?: string;
};

const dataCurta = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "numeric", month: "short" });
const dataLonga = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const mesLongo = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "short" });
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", hour: "2-digit", minute: "2-digit" });
const dataCivil = (dia: string) => new Date(`${dia}T12:00:00Z`);
const chaveCivil = (data: Date) => data.toISOString().slice(0, 10);
const SEM_RESPONSAVEL = "sem-responsavel";
const TAMANHO_LISTA = 40;

function diaValido(dia: string | null) {
  if (!dia || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return "";
  const data = dataCivil(dia);
  return data.getUTCFullYear() >= 1900 && data.getUTCFullYear() <= 9998 && chaveCivil(data) === dia ? dia : "";
}

function somarDias(dia: string, quantidade: number) {
  const data = dataCivil(dia);
  data.setUTCDate(data.getUTCDate() + quantidade);
  return chaveCivil(data);
}

function segundaFeira(dia: string) {
  return somarDias(dia, -((dataCivil(dia).getUTCDay() + 6) % 7));
}

function mesVizinho(dia: string, deslocamento: number) {
  const data = dataCivil(`${dia.slice(0, 7)}-01`);
  data.setUTCMonth(data.getUTCMonth() + deslocamento);
  return chaveCivil(data);
}

export default function AgendaCampo() {
  const { pathname, search } = useLocation();
  const podeCriar = temPermissao(useAmbiente(), "imobiliaria.lead.gravar");
  const [params, setParams] = useSearchParams();
  const [online, setOnline] = useState(navigator.onLine);
  const [tipo, setTipo] = useState("");
  const [etapa, setEtapa] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [limiteLista, setLimiteLista] = useState(TAMANHO_LISTA);
  const [aviso, setAviso] = useState("");
  const visao = useEscopoAgenda();
  const { somenteMinhas, responsaveis } = visao;

  const visitas = useCarregar(
    async () => ({
      somenteMinhas,
      pedidos: await api.imobiliaria.admin.pedidos.listar.query({
        site: SITE,
        agenda: true,
        somenteMinhas,
        status: ["novo", "em_atendimento", "visita_agendada", "proposta"],
      }),
    }),
    [somenteMinhas],
  );
  const crm = useCarregar(async () => {
    const empresas = (await api.crm.comercial.empresas.query()).filter((e) =>
      ["imobiliaria", "construtora"].includes(e.origem),
    );
    const filas = await Promise.allSettled(
      empresas.map(async (e) => ({
        empresa: e,
        dados: await api.crm.fichas.fila.query({
          empresaId: e.id,
          limite: 500,
          somenteMinhas,
        }),
      })),
    );
    return { somenteMinhas, empresas, filas };
  }, [somenteMinhas]);
  const pessoas = useCarregar(() => api.pessoas.clientes.pesquisar.mutate({ limite: 100 }), []);
  useEffect(() => {
    const conectar = () => {
      setOnline(true);
      visitas.recarregar();
      crm.recarregar();
      pessoas.recarregar();
    };
    const desconectar = () => setOnline(false);
    window.addEventListener("online", conectar);
    window.addEventListener("offline", desconectar);
    return () => {
      window.removeEventListener("online", conectar);
      window.removeEventListener("offline", desconectar);
    };
  }, [visitas.recarregar, crm.recarregar, pessoas.recarregar]);

  const hoje = diaComercial(new Date());
  const dia = diaValido(params.get("dia")) || hoje;
  const modoParam = params.get("calendario");
  const modo: Modo = modoParam === "dia" || modoParam === "mes" || modoParam === "lista" ? modoParam : "semana";
  const semana = Array.from({ length: 7 }, (_, i) => somarDias(segundaFeira(dia), i));
  const primeiroDoMes = `${dia.slice(0, 7)}-01`;
  const ultimoDoMes = somarDias(mesVizinho(dia, 1), -1);
  const diasDoMes = Array.from({ length: dataCivil(ultimoDoMes).getUTCDate() }, (_, i) => somarDias(primeiroDoMes, i));
  const nomes = new Map((pessoas.dados ?? []).map((p) => [p.id, p.nome]));
  const dadosCrm = crm.dados?.somenteMinhas === somenteMinhas ? crm.dados : null;
  const dadosVisitas = visitas.dados?.somenteMinhas === somenteMinhas ? visitas.dados : null;
  const compromissos: Compromisso[] = [];

  for (const pedido of dadosVisitas?.pedidos ?? []) {
    const visita = pedido.visita;
    if (!visita || !visitaAtiva(pedido)) continue;
    const reserva = visita.agendamento;
    const data = diaValido(reserva ? diaComercial(reserva.inicio) : visita.data);
    if (!data) continue;
    compromissos.push({
      id: `visita-${pedido.id}`,
      dia: data,
      tipo: reserva ? "reserva" : "solicitacao",
      titulo: pedido.nome,
      contexto: `${pedido.imovelCodigo || "Imóvel a definir"} · ${pedido.protocolo}`,
      rotulo: reserva ? "Horário reservado pela equipe" : "Solicitada · sem horário reservado",
      horario: reserva
        ? `${hora.format(new Date(reserva.inicio))}–${hora.format(new Date(reserva.fim))}`
        : PERIODOS[visita.periodo],
      inicio: reserva?.inicio,
      fim: reserva?.fim,
      responsavelId: reserva?.responsavelId ?? pedido.responsavelId,
      link: `/plataforma/pedidos?id=${pedido.id}`,
    });
  }
  for (const fila of dadosCrm?.filas ?? []) {
    if (fila.status !== "fulfilled") continue;
    for (const acao of fila.value.dados.itens) {
      const data = diaValido(diaComercial(acao.prazo));
      if (!data || !etapas[acao.etapa]) continue;
      compromissos.push({
        id: acao.id,
        dia: data,
        tipo: "crm",
        titulo: nomes.get(acao.pessoaId) ?? "Abrir cliente da ficha",
        contexto: acao.proximaAcao,
        rotulo: `${etapas[acao.etapa]}${acao.vencida ? " · Vencida" : ""} · ${fila.value.empresa.nome}`,
        horario: hora.format(new Date(acao.prazo)),
        inicio: acao.prazo,
        responsavelId: acao.responsavelId,
        link: `/plataforma/captacao?cliente=${acao.pessoaId}`,
        empresaId: fila.value.empresa.id,
        etapa: acao.etapa,
      });
    }
  }

  const membros = new Map(responsaveis);
  for (const compromisso of compromissos) {
    const id = compromisso.responsavelId;
    if (id && !membros.has(id)) membros.set(id, nomeNaAgenda(responsaveis, id));
  }
  const itens = compromissos
    .filter(
      (c) =>
        (!tipo || c.tipo === tipo) &&
        (somenteMinhas || !responsavel || (c.responsavelId ?? SEM_RESPONSAVEL) === responsavel) &&
        (c.tipo !== "crm" || ((!empresa || c.empresaId === empresa) && (!etapa || c.etapa === etapa))),
    )
    .sort(
      (a, b) =>
        a.dia.localeCompare(b.dia) ||
        Date.parse(a.inicio ?? `${a.dia}T23:59:59-04:00`) - Date.parse(b.inicio ?? `${b.dia}T23:59:59-04:00`),
    );
  const noPeriodo = itens.filter((c) => {
    if (modo === "dia") return c.dia === dia;
    if (modo === "semana") return semana.includes(c.dia);
    if (modo === "mes") return c.dia.startsWith(dia.slice(0, 7));
    return c.dia >= dia;
  });
  const itensPorDia = new Map<string, Compromisso[]>();
  for (const item of noPeriodo) {
    const lista = itensPorDia.get(item.dia) ?? [];
    lista.push(item);
    itensPorDia.set(item.dia, lista);
  }
  const diasExibidos =
    modo === "semana" ? semana : modo === "dia" ? [dia] : [...itensPorDia.keys()].slice(0, limiteLista);
  const exportaveis = noPeriodo.flatMap((c) =>
    c.inicio
      ? [
          {
            id: c.id,
            inicio: c.inicio,
            fim: c.fim,
            titulo: c.tipo === "reserva" ? "Visita imobiliária reservada" : c.contexto,
            descricao:
              c.tipo === "reserva"
                ? "Confira os detalhes da reserva na plataforma Guimarães Construtora."
                : "Ação de acompanhamento do CRM. Confira a ficha na plataforma Guimarães Construtora.",
          },
        ]
      : [],
  );
  const carregando = (!dadosVisitas && visitas.carregando) || (!dadosCrm && crm.carregando);

  function irPara(data: string, novoModo: Modo = modo) {
    if (!diaValido(data)) return;
    const proximo = new URLSearchParams(params);
    proximo.set("dia", data);
    proximo.set("calendario", novoModo);
    setParams(proximo);
    setLimiteLista(TAMANHO_LISTA);
    setAviso("");
  }

  function navegar(sentido: number) {
    irPara(modo === "mes" ? mesVizinho(dia, sentido) : somarDias(dia, modo === "semana" ? sentido * 7 : sentido));
  }

  function exportar() {
    try {
      const url = URL.createObjectURL(
        new Blob([gerarCompromissosIcs(exportaveis)], { type: "text/calendar;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "guimaraes-agenda.ics";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAviso(`${exportaveis.length} compromisso(s) exportado(s). Importe o arquivo no calendário autorizado.`);
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : "Não foi possível exportar.");
    }
  }

  const demoHabilitada = import.meta.env.VITE_HABILITAR_DEMO === "1";

  if (demoHabilitada && !somenteMinhas && params.get("demoAgenda") === "1") {
    return (
      <section className="grupo-cartao">
        <Link to="?painel=agenda">Voltar à agenda da equipe</Link>
        <p role="note">Calendário de demonstração com dados de exemplo.</p>
        <Suspense fallback={<Carregando texto="Abrindo calendário de demonstração…" />}>
          <AgendaGoogleDemonstracao diaInicial={dia} />
        </Suspense>
      </section>
    );
  }

  const rotuloVisao = somenteMinhas
    ? "Minha agenda"
    : responsavel === SEM_RESPONSAVEL
      ? "Sem responsável"
      : responsavel
        ? nomeNaAgenda(responsaveis, responsavel)
        : "Agenda da equipe";
  const erroCrm = crm.erro || dadosCrm?.filas.some((f) => f.status === "rejected");
  const anterior = modo === "mes" ? "Mês anterior" : modo === "semana" ? "Semana anterior" : "Dia anterior";
  const seguinte = modo === "mes" ? "Mês seguinte" : modo === "semana" ? "Semana seguinte" : "Dia seguinte";
  return (
    <section className="grupo-cartao campo-central campo-central--agenda">
      <header className="campo-agenda-cabecalho">
        <div>
          <p className="campo-agenda-sobretitulo">
            <CalendarDays size={17} aria-hidden="true" /> Captação e atendimento
          </p>
          <h2>Agenda de ações</h2>
          <p>Visitas e prazos do CRM em um só calendário. Horário de Tangará da Serra.</p>
        </div>
        <div className="campo-agenda-acoes">
          {online && podeCriar && (
            <Link
              className="campo-agenda-principal"
              to={`/plataforma/pedidos?novo=1&tipo=visita&dia=${dia}`}
              state={{ voltar: pathname + search }}
            >
              Registrar visita
            </Link>
          )}
        </div>
      </header>
      {!online && (
        <p role="status">Sem conexão. Você pode consultar a agenda já carregada nesta aba. Reconecte para atualizar.</p>
      )}
      <div className="campo-agenda-calendario">
        <div className="campo-agenda-barra">
          <fieldset className="campo-agenda-acoes" aria-label="Navegação por data">
            <button type="button" aria-label={anterior} onClick={() => navegar(-1)}>
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => irPara(hoje)}>
              Hoje
            </button>
            <button type="button" aria-label={seguinte} onClick={() => navegar(1)}>
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </fieldset>
          <h3 aria-live="polite">
            {modo === "mes"
              ? mesLongo.format(dataCivil(dia))
              : modo === "semana"
                ? `${dataCurta.format(dataCivil(semana[0]!))} a ${dataCurta.format(dataCivil(semana[6]!))} de ${dia.slice(0, 4)}`
                : dataLonga.format(dataCivil(dia))}
          </h3>
          <fieldset className="campo-agenda-acoes" aria-label="Formato do calendário">
            {(Object.keys(modos) as Modo[]).map((opcao) => (
              <button key={opcao} type="button" aria-pressed={modo === opcao} onClick={() => irPara(dia, opcao)}>
                {modos[opcao]}
              </button>
            ))}
          </fieldset>
        </div>
        <details className="campo-agenda-painel-filtros">
          <summary>
            Filtros da agenda <span>{rotuloVisao}</span>
          </summary>
          <div className="campo-agenda-filtros">
            <VisaoAgenda
              {...visao}
              setMinhas={(valor) => {
                visao.setMinhas(valor);
                setResponsavel("");
                setAviso("");
              }}
            />
            {!somenteMinhas && (
              <label>
                Responsável da agenda
                <select
                  value={responsavel}
                  onChange={(e) => {
                    setResponsavel(e.target.value);
                    setAviso("");
                  }}
                >
                  <option value="">Toda a equipe</option>
                  <option value={SEM_RESPONSAVEL}>Sem responsável</option>
                  {[...membros]
                    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
                    .map(([id, nome]) => (
                      <option key={id} value={id}>
                        {nome}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label>
              Tipo de compromisso
              <select
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value);
                  setAviso("");
                }}
              >
                <option value="">Todos os tipos</option>
                {Object.entries(tipos).map(([id, nome]) => (
                  <option key={id} value={id}>
                    {nome}
                  </option>
                ))}
              </select>
            </label>
            {(!tipo || tipo === "crm") && (
              <>
                <label>
                  Empresa das ações do CRM
                  <select
                    value={empresa}
                    onChange={(e) => {
                      setEmpresa(e.target.value);
                      setAviso("");
                    }}
                  >
                    <option value="">Todas as autorizadas</option>
                    {(dadosCrm?.empresas ?? []).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Etapa da central
                  <select
                    value={etapa}
                    onChange={(e) => {
                      setEtapa(e.target.value);
                      setAviso("");
                    }}
                  >
                    <option value="">Todas as etapas</option>
                    {Object.entries(etapas).map(([id, nome]) => (
                      <option key={id} value={id}>
                        {nome}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
        </details>
        {modo === "semana" && (
          <div className="campo-agenda-faixa">
            {semana.map((data) => (
              <button
                key={data}
                type="button"
                aria-current={data === hoje ? "date" : undefined}
                aria-label={dataLonga.format(dataCivil(data))}
                onClick={() => irPara(data, "dia")}
              >
                <span>{diaDaSemana.format(dataCivil(data))}</span>
                <strong>{dataCivil(data).getUTCDate()}</strong>
                {(itensPorDia.get(data)?.length ?? 0) > 0 && (
                  <span className="campo-agenda-contagem">{itensPorDia.get(data)?.length}</span>
                )}
              </button>
            ))}
          </div>
        )}
        <section className="campo-agenda-resumo" aria-label="Totais do período">
          {Object.entries(tipos).map(([id, nome]) => (
            <span key={id} data-tipo={id}>
              <strong>{noPeriodo.filter((c) => c.tipo === id).length}</strong> {nome}
            </span>
          ))}
        </section>
        {aviso && <p role="status">{aviso}</p>}
        {carregando && <Carregando texto="Consultando compromissos…" />}
        {visitas.erro && (
          <Erro mensagem="Não foi possível consultar as visitas." tentar={online ? visitas.recarregar : undefined} />
        )}
        {erroCrm && (
          <Erro mensagem="Algumas ações do CRM estão indisponíveis." tentar={online ? crm.recarregar : undefined} />
        )}
        {dadosCrm?.filas.some((f) => f.status === "fulfilled" && f.value.dados.parcial) && (
          <p role="status">
            Há empresas com mais de 500 ações. O calendário mostra as 500 fichas priorizadas por prazo de cada empresa.
          </p>
        )}
        <section aria-label="Compromissos da agenda">
          {!carregando && !visitas.erro && !erroCrm && noPeriodo.length === 0 && (
            <p className="campo-agenda-vazio">Nenhum compromisso para este período e filtros.</p>
          )}
          {modo === "mes" ? (
            <section className="campo-agenda-mes" aria-label="Calendário do mês">
              {semana.map((data) => (
                <span key={data} className="campo-agenda-dia-semana">
                  {diaDaSemana.format(dataCivil(data))}
                </span>
              ))}
              {diasDoMes.map((data, i) => {
                const quantidade = itensPorDia.get(data)?.length ?? 0;
                return (
                  <button
                    key={data}
                    type="button"
                    style={i === 0 ? { gridColumnStart: ((dataCivil(data).getUTCDay() + 6) % 7) + 1 } : undefined}
                    aria-current={data === hoje ? "date" : undefined}
                    aria-label={`${dataLonga.format(dataCivil(data))}, ${quantidade} compromisso(s)`}
                    onClick={() => irPara(data, "dia")}
                  >
                    <strong>{dataCivil(data).getUTCDate()}</strong>
                    {quantidade > 0 && <span className="campo-agenda-contagem">{quantidade}</span>}
                  </button>
                );
              })}
            </section>
          ) : (
            <div className={modo === "semana" ? "campo-agenda-semana" : "campo-agenda-lista"}>
              {diasExibidos.map((data) => (
                <section
                  className="campo-agenda-dia"
                  key={data}
                  data-hoje={data === hoje || undefined}
                  data-vazio={!itensPorDia.has(data) || undefined}
                  aria-label={dataLonga.format(dataCivil(data))}
                >
                  <h4>
                    {modo === "semana" ? (
                      <button
                        type="button"
                        onClick={() => irPara(data, "dia")}
                        aria-label={dataLonga.format(dataCivil(data))}
                      >
                        {diaDaSemana.format(dataCivil(data))} <strong>{dataCivil(data).getUTCDate()}</strong>
                      </button>
                    ) : (
                      dataLonga.format(dataCivil(data))
                    )}
                  </h4>
                  <ul>
                    {(itensPorDia.get(data) ?? []).map((c) => (
                      <li key={c.id} data-tipo={c.tipo}>
                        <p className="campo-agenda-horario">
                          <strong>{c.horario}</strong>
                          <span>{c.rotulo}</span>
                        </p>
                        <Link to={c.link} state={{ voltar: pathname + search }}>
                          {c.titulo}
                        </Link>
                        <p>{c.contexto}</p>
                        {!somenteMinhas && (
                          <p className="campo-agenda-responsavel">{nomeNaAgenda(responsaveis, c.responsavelId)}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                  {!itensPorDia.has(data) && modo === "semana" && (
                    <p className="campo-agenda-dia-vazio">Sem compromissos</p>
                  )}
                </section>
              ))}
            </div>
          )}
          {modo === "lista" && diasExibidos.length < itensPorDia.size && (
            <button type="button" onClick={() => setLimiteLista((n) => n + TAMANHO_LISTA)}>
              Mostrar mais datas
            </button>
          )}
        </section>
        <div className="campo-agenda-barra campo-agenda-barra--secundaria">
          <label>
            Dia da ação (Cuiabá)
            <input name="dia" type="date" value={dia} onChange={(e) => irPara(e.target.value)} />
          </label>
          <div className="campo-agenda-acoes">
            <Link to={somenteMinhas ? "/plataforma/agenda?visao=minha" : "/plataforma/agenda"}>Gerenciar visitas</Link>
            <Link to="/plataforma/funil">Abrir funil</Link>
            <button type="button" onClick={() => irPara(hoje, "lista")}>
              Próximas datas
            </button>
            <button
              type="button"
              disabled={!online || visitas.carregando || crm.carregando}
              onClick={() => {
                visitas.recarregar();
                crm.recarregar();
                pessoas.recarregar();
              }}
            >
              <RefreshCw size={16} aria-hidden="true" /> Atualizar agenda
            </button>
            <button
              type="button"
              disabled={!exportaveis.length}
              onClick={exportar}
              title="Exporta reservas e ações nos filtros. Use apenas calendários autorizados."
            >
              <Download size={16} aria-hidden="true" /> Exportar calendário (.ics)
            </button>
          </div>
        </div>
      </div>
      <p className="campo-agenda-rodape">
        Solicitações sem horário reservado ficam no calendário da plataforma. O arquivo .ics inclui as reservas e ações
        do período e dos filtros selecionados.
      </p>
      {demoHabilitada && !somenteMinhas && (
        <Link to="?painel=agenda&demoAgenda=1">Abrir calendário de demonstração</Link>
      )}
    </section>
  );
}
