import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import {
  diaComercial,
  diasAgenda,
  type FocoAgenda,
  filtrarAcoes,
  gerarAgendaIcs,
  indicadoresCampo,
  moverAgenda,
  periodoAgenda,
  type VisaoAgenda,
} from "../lib/central-corretor";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const etapas: Record<string, string> = {
  qualificar: "A qualificar",
  busca: "Em busca / captação",
  opcoes: "Opções apresentadas",
  visita: "Visita",
  proposta: "Proposta",
  concluido: "Concluído",
  suspenso: "Suspenso",
};
const objetivos: Record<string, string> = {
  comprar: "Comprar",
  alugar: "Alugar",
  vender: "Vender",
  locar: "Disponibilizar para locação",
};
export default function CentralCorretor({ painel }: { painel: "hoje" | "agenda" | "oportunidades" }) {
  const r = useCarregar(async () => {
      const [empresas, pessoas] = await Promise.all([
        api.crm.comercial.empresas.query(),
        api.pessoas.clientes.pesquisar.mutate({ limite: 100 }),
      ]);
      return { empresas: empresas.filter((e) => ["imobiliaria", "construtora"].includes(e.origem)), pessoas };
    }, []),
    [empresa, setEmpresa] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Preparando a central do corretor…" />;
  const atual = empresa || r.dados.empresas[0]?.id;
  return (
    <section className="grupo-cartao campo-central">
      <h2>{painel === "hoje" ? "Meu dia" : painel === "agenda" ? "Agenda de ações" : "Oportunidades para conferir"}</h2>
      <label>
        Empresa da central
        <select value={atual ?? ""} onChange={(e) => setEmpresa(e.target.value)}>
          {r.dados.empresas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </label>
      {atual ? (
        <DadosCentral
          key={atual}
          empresaId={atual}
          painel={painel}
          nomes={new Map(r.dados.pessoas.map((p) => [p.id, p.nome]))}
        />
      ) : (
        <p>Nenhuma empresa imobiliária ou construtora autorizada disponível.</p>
      )}
    </section>
  );
}
function DadosCentral({
  empresaId,
  painel,
  nomes,
}: {
  empresaId: string;
  painel: "hoje" | "agenda" | "oportunidades";
  nomes: Map<string, string>;
}) {
  const r = useCarregar(() => api.crm.fichas.fila.query({ empresaId, limite: 100, incluirAnalise: true }), [empresaId]),
    [minhas, setMinhas] = useState(false),
    [busca, setBusca] = useState(""),
    [foco, setFoco] = useState<FocoAgenda>("todas"),
    [dia, setDia] = useState(""),
    [visao, setVisao] = useState<VisaoAgenda | "todas">("todas"),
    [etapa, setEtapa] = useState(""),
    [alerta, setAlerta] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo ações, prazos e opções do acervo…" />;
  const d = r.dados,
    agora = new Date(),
    periodo = painel === "agenda" && visao !== "todas" ? periodoAgenda(dia || diaComercial(agora), visao) : null,
    base = d.itens.filter((i) => !minhas || i.responsavelId === d.usuarioId),
    m = indicadoresCampo(base, agora),
    filtradas = filtrarAcoes(base, nomes, busca, foco, agora).filter((i) => !etapa || i.etapa === etapa),
    itens = filtradas
      .filter(
        (i) =>
          (periodo
            ? diaComercial(i.prazo) >= periodo.inicio && diaComercial(i.prazo) <= periodo.fim
            : !dia || diaComercial(i.prazo) === dia) &&
          (!etapa || i.etapa === etapa) &&
          (painel !== "oportunidades" || !i.analise?.captacao),
      )
      .sort((a, b) => Date.parse(a.prazo) - Date.parse(b.prazo) || a.id.localeCompare(b.id));
  function exportar() {
    try {
      const ativos = itens.filter((i) => !["concluido", "suspenso"].includes(i.etapa));
      if (!ativos.length) throw Error("Não há ações ativas nos filtros para exportar.");
      const url = URL.createObjectURL(new Blob([gerarAgendaIcs(ativos)], { type: "text/calendar;charset=utf-8" })),
        a = document.createElement("a");
      a.href = url;
      a.download = "casanova-acoes.ics";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAlerta(`${ativos.length} ação(ões) exportada(s). A importação no seu calendário é manual.`);
    } catch (e) {
      setAlerta(e instanceof Error ? e.message : "Não foi possível exportar.");
    }
  }
  return (
    <>
      <p>
        Dados calculados em {new Date(d.calculadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá).
        Indicadores limitados às {base.length} fichas carregadas{minhas ? " deste responsável" : " desta empresa"}; não
        representam conversão histórica ou receita.
      </p>
      {d.parcial && (
        <p role="status">
          Lista parcial: até {d.limite} fichas, priorizadas por vencimento. Há outros registros fora desta leitura.
        </p>
      )}
      <section className="campo-indicadores" aria-label="Indicadores das fichas carregadas">
        {[
          ["Ativas", m.ativas],
          ["Ações vencidas", m.vencidas],
          ["Ações com prazo hoje", m.hoje],
          ["Em proposta", m.propostas],
          ["Com opções compatíveis", m.comOpcoes],
          ["Com pendências", m.comPendencias],
        ].map(([n, v]) => (
          <div key={String(n)}>
            <span>{n}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </section>
      <section className="campo-agenda-busca" aria-label="Encontrar ações">
        <label>
          Buscar cliente ou próxima ação
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome ou descrição da ação"
            autoComplete="off"
            maxLength={200}
          />
        </label>
        <fieldset className="campo-agenda-visoes">
          <legend>Prioridade das ações</legend>
          {(
            [
              ["todas", "Todas as ações"],
              ["ativas", "Em andamento"],
              ["vencidas", "Atrasadas"],
              ["hoje", "Vencem hoje"],
            ] as const
          ).map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={foco === valor}
              onClick={() => {
                setFoco(valor);
                if (valor === "vencidas" || valor === "hoje") {
                  setDia("");
                  setVisao("todas");
                }
              }}
            >
              {rotulo}
            </button>
          ))}
        </fieldset>
        <p>Busca nas fichas carregadas. Os atalhos Atrasadas e Vencem hoje removem o período selecionado.</p>
      </section>
      <div className="campo-filtros">
        <label className="campo-filtro-minhas">
          <input type="checkbox" checked={minhas} onChange={(e) => setMinhas(e.target.checked)} />
          Somente minhas ações
        </label>
        <label>
          Dia da ação (Cuiabá)
          <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>
        <label>
          Etapa da central
          <select value={etapa} onChange={(e) => setEtapa(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(etapas).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {painel === "agenda" && (
        <section className="campo-agenda-periodo" aria-label="Período da agenda">
          <fieldset className="campo-agenda-visoes" aria-label="Visualização da agenda">
            {(
              [
                ["todas", "Todas"],
                ["dia", "Dia"],
                ["semana", "Semana"],
                ["mes", "Mês"],
              ] as const
            ).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={visao === valor}
                onClick={() => {
                  setVisao(valor);
                  setDia(valor === "todas" ? "" : dia || diaComercial(new Date()));
                }}
              >
                {rotulo}
              </button>
            ))}
          </fieldset>
          {periodo && visao !== "todas" && (
            <>
              <fieldset className="campo-agenda-visoes" aria-label="Navegar no período">
                <button type="button" onClick={() => setDia(moverAgenda(dia || diaComercial(agora), visao, -1))}>
                  Período anterior
                </button>
                <button type="button" onClick={() => setDia(diaComercial(new Date()))}>
                  Hoje
                </button>
                <button type="button" onClick={() => setDia(moverAgenda(dia || diaComercial(agora), visao, 1))}>
                  Próximo período
                </button>
              </fieldset>
              <p role="status">
                {periodo.inicio.split("-").reverse().join("/")} a {periodo.fim.split("-").reverse().join("/")}
                {" · "}
                {itens.length} ação(ões) nas fichas carregadas · horário de Cuiabá.
              </p>
              {visao !== "dia" && (
                <section aria-label="Calendário de ações" className="campo-calendario">
                  <div className="campo-calendario-semana" aria-hidden="true">
                    {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((rotulo) => (
                      <span key={rotulo}>{rotulo}</span>
                    ))}
                  </div>
                  <div className="campo-calendario-dias">
                    {diasAgenda(dia || diaComercial(agora), visao, filtradas, agora).map((d, indice) => (
                      <button
                        key={d.dia}
                        type="button"
                        style={indice === 0 ? { gridColumnStart: d.coluna } : undefined}
                        aria-current={d.dia === diaComercial(agora) ? "date" : undefined}
                        aria-label={`${d.dia.split("-").reverse().join("/")}: ${d.total} ações, ${d.vencidas} vencidas`}
                        data-vencidas={d.vencidas > 0 || undefined}
                        onClick={() => {
                          setDia(d.dia);
                          setVisao("dia");
                        }}
                      >
                        <strong>{Number(d.dia.slice(-2))}</strong>
                        <span>{d.total}</span>
                      </button>
                    ))}
                  </div>
                  <p>
                    Toque em um dia para abrir suas ações. O número indica ações nas fichas carregadas; borda laranja
                    indica vencidas.
                  </p>
                </section>
              )}
            </>
          )}
          <Link className="plat-botao" to="/plataforma/captacao">
            Criar ficha e programar próxima ação
          </Link>
          <p>
            Escolha ou cadastre o cliente, crie a ficha e informe responsável, próxima ação e prazo. Visitas confirmadas
            ficam na agenda de visitas.
          </p>
        </section>
      )}
      <p role="status">
        {itens.length} ação(ões) exibida(s) de {base.length} fichas carregadas.
      </p>
      <div className="pwa-acoes">
        <button
          type="button"
          onClick={() => {
            setBusca("");
            setFoco("todas");
            setDia("");
            setVisao("todas");
            setEtapa("");
            setMinhas(false);
          }}
        >
          Limpar filtros da central
        </button>
        <button type="button" onClick={r.recarregar}>
          Atualizar central
        </button>
        {painel === "agenda" && (
          <button type="button" onClick={exportar}>
            Exportar ações exibidas para calendário (.ics)
          </button>
        )}
      </div>
      <p>
        <Link to="/plataforma/agenda">Abrir agenda de visitas</Link> ·{" "}
        <Link to="/plataforma/funil">Abrir funil comercial</Link>
      </p>
      {painel === "agenda" && (
        <p>
          Esta agenda reúne próximas ações das fichas; uma ação de visita não confirma presença ou agendamento com o
          cliente. O arquivo exportado pode conter texto privado: use somente seu calendário autorizado.
        </p>
      )}
      {alerta && <p role="status">{alerta}</p>}
      {!itens.length ? (
        <p>Nenhuma ficha corresponde aos filtros. Cadastre uma demanda ou ajuste o período.</p>
      ) : (
        <ul className="campo-fila">
          {itens.map((i, indice) => (
            <li key={i.id}>
              {(indice === 0 || diaComercial(itens[indice - 1]!.prazo) !== diaComercial(i.prazo)) && (
                <h3 className="campo-agenda-data">
                  {diaComercial(i.prazo) === diaComercial(agora) ? "Hoje · " : ""}
                  {new Date(i.prazo).toLocaleDateString("pt-BR", {
                    timeZone: "America/Cuiaba",
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </h3>
              )}
              <article>
                <h3>
                  <Link to={`/plataforma/captacao?cliente=${i.pessoaId}`}>
                    {nomes.get(i.pessoaId) ?? "Abrir cliente da ficha"}
                  </Link>
                </h3>
                <p>
                  {objetivos[i.objetivo] ?? i.objetivo} · {etapas[i.etapa] ?? i.etapa}
                </p>
                <p>
                  <strong>Próxima ação:</strong> {i.proximaAcao}
                </p>
                <p>
                  Prazo: {new Date(i.prazo).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá){" "}
                  {!["concluido", "suspenso"].includes(i.etapa) && Date.parse(i.prazo) < agora.getTime() && (
                    <strong className="campo-agenda-atrasada">· Atrasada</strong>
                  )}
                </p>
                {i.analise && (
                  <>
                    <p>
                      <strong>Orientação:</strong> {i.analise.proximaAcao}
                    </p>
                    {!!i.analise.perguntas.length && (
                      <details>
                        <summary>Pendências para conferir ({i.analise.perguntas.length})</summary>
                        <ul>
                          {i.analise.perguntas.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {painel === "oportunidades" && (
                      <>
                        <p>
                          {i.analise.totalCompativeis} opção(ões) compatível(is) pelos critérios registrados;{" "}
                          {i.analise.pendentes} com dados pendentes.
                        </p>
                        {i.analise.opcoes.slice(0, 3).map((o) => (
                          <div className="pwa-painel" key={o.id}>
                            <Link to={`/plataforma/imoveis/${o.id}`}>
                              {o.codigo} · {o.bairro}
                            </Link>
                            <p>{o.valorComparado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
                            <p>
                              Acervo próprio · atualizado em{" "}
                              {new Date(o.atualizadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}.
                              Confira disponibilidade.
                            </p>
                            <ul>
                              {o.motivos.map((m) => (
                                <li key={m}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </>
                    )}
                  </>
                )}
                <p>
                  Confira disponibilidade, autorização e limites de contato na ficha antes da abordagem. Nenhuma
                  mensagem foi enviada por esta central.
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
