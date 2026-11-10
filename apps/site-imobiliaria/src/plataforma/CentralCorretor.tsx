import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { nomeNaAgenda, useEscopoAgenda, VisaoAgenda } from "../lib/agenda-equipe";
import { api } from "../lib/api";
import { diaComercial, gerarAgendaIcs, indicadoresCampo } from "../lib/central-corretor";
import { useCarregar } from "../lib/marca";
import AgendaCampo, { diaValido } from "./AgendaCampo";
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
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const pessoas = useCarregar(() => api.pessoas.clientes.pesquisar.mutate({ limite: 100 }), []);
  const [empresa, setEmpresa] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [params, setParams] = useSearchParams();
  const agenda = painel === "agenda";
  const visao = useEscopoAgenda(agenda);
  const dia = diaValido(params.get("dia"));
  const empresas = (r.dados ?? []).filter((e) => ["imobiliaria", "construtora"].includes(e.origem));
  const atual = empresas.find((e) => e.id === empresa)?.id ?? empresas[0]?.id;
  useEffect(() => {
    if (!agenda) return;
    setOnline(navigator.onLine);
    const conectou = () => {
      setOnline(true);
      r.recarregar();
      pessoas.recarregar();
    };
    const desconectou = () => setOnline(false);
    window.addEventListener("online", conectou);
    window.addEventListener("offline", desconectou);
    return () => {
      window.removeEventListener("online", conectou);
      window.removeEventListener("offline", desconectou);
    };
  }, [agenda, r.recarregar, pessoas.recarregar]);

  function escolherDia(valor: string) {
    const proximo = new URLSearchParams(params);
    if (diaValido(valor)) proximo.set("dia", valor);
    else proximo.delete("dia");
    setParams(proximo);
  }
  return (
    <section className={`grupo-cartao campo-central${agenda ? " campo-central--agenda" : ""}`}>
      <h2>{painel === "hoje" ? "Meu dia" : painel === "agenda" ? "Agenda de ações" : "Oportunidades para conferir"}</h2>
      {agenda && (
        <>
          {!online && (
            <p role="status">
              Sem conexão. Você pode consultar a agenda já carregada nesta aba. Reconecte para atualizar os dados.
            </p>
          )}
          <VisaoAgenda {...visao} />
          <AgendaCampo
            key={String(visao.somenteMinhas)}
            dia={dia}
            escolherDia={escolherDia}
            online={online}
            somenteMinhas={visao.somenteMinhas}
            responsaveis={visao.responsaveis}
          />
          <h3>Próximas ações do CRM</h3>
        </>
      )}
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={!agenda || online ? r.recarregar : undefined} />
      ) : !r.dados ? (
        <Carregando texto="Preparando a central do corretor…" />
      ) : atual ? (
        <>
          <label>
            Empresa da central
            <select value={atual} onChange={(e) => setEmpresa(e.target.value)}>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <DadosCentral
            key={`${atual}:${agenda}`}
            empresaId={atual}
            painel={painel}
            nomes={new Map((pessoas.dados ?? []).map((p) => [p.id, p.nome]))}
            filtroAgenda={{ dia, online, somenteMinhas: visao.somenteMinhas, responsaveis: visao.responsaveis }}
          />
        </>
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
  filtroAgenda,
}: {
  empresaId: string;
  painel: "hoje" | "agenda" | "oportunidades";
  nomes: Map<string, string>;
  filtroAgenda: { dia: string; online: boolean; somenteMinhas: boolean; responsaveis: Map<string, string> };
}) {
  const agenda = painel === "agenda";
  const somenteMinhas = agenda && filtroAgenda.somenteMinhas;
  const r = useCarregar(
      async () => ({
        somenteMinhas,
        fila: await api.crm.fichas.fila.query({
          empresaId,
          limite: agenda ? 500 : 100,
          incluirAnalise: !agenda,
          somenteMinhas,
        }),
      }),
      [empresaId, agenda, somenteMinhas],
    ),
    [minhas, setMinhas] = useState(false),
    [dia, setDia] = useState(""),
    [etapa, setEtapa] = useState(""),
    [alerta, setAlerta] = useState(""),
    [limiteVisivel, setLimiteVisivel] = useState(20);
  useEffect(() => {
    if (!agenda) return;
    window.addEventListener("online", r.recarregar);
    return () => window.removeEventListener("online", r.recarregar);
  }, [agenda, r.recarregar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={!agenda || filtroAgenda.online ? r.recarregar : undefined} />;
  if (!r.dados || r.dados.somenteMinhas !== somenteMinhas)
    return <Carregando texto="Conferindo ações, prazos e opções do acervo…" />;
  const d = r.dados.fila,
    agora = new Date(),
    base = d.itens.filter((i) => !minhas || i.responsavelId === d.usuarioId),
    m = indicadoresCampo(base, agora),
    diaFiltro = agenda ? filtroAgenda.dia : dia,
    itens = base.filter(
      (i) =>
        (!diaFiltro || diaComercial(i.prazo) === diaFiltro) &&
        (!etapa || i.etapa === etapa) &&
        (painel !== "oportunidades" || !i.analise?.captacao),
    ),
    exibidos = agenda ? itens.slice(0, limiteVisivel) : itens,
    ativos = itens.filter((i) => !["concluido", "suspenso"].includes(i.etapa));
  function exportar() {
    try {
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
        Indicadores limitados às {base.length} fichas carregadas
        {minhas || (agenda && filtroAgenda.somenteMinhas) ? " da sua agenda" : " desta empresa"}; não representam
        conversão histórica ou receita.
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
          ...(agenda
            ? []
            : [
                ["Com opções compatíveis", m.comOpcoes],
                ["Com pendências", m.comPendencias],
              ]),
        ].map(([n, v]) => (
          <div key={String(n)}>
            <span>{n}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </section>
      <div className="campo-filtros">
        {!agenda && (
          <label className="campo-filtro-minhas">
            <input type="checkbox" checked={minhas} onChange={(e) => setMinhas(e.target.checked)} />
            Somente minhas ações
          </label>
        )}
        {!agenda && (
          <label>
            Dia da ação (Cuiabá)
            <input name="dia" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
        )}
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
      <div className="pwa-acoes">
        <button type="button" disabled={r.carregando || (agenda && !filtroAgenda.online)} onClick={r.recarregar}>
          Atualizar central
        </button>
        {painel === "agenda" && (
          <button type="button" disabled={!ativos.length} onClick={exportar}>
            Exportar ações exibidas para calendário (.ics)
          </button>
        )}
      </div>
      <p>
        {!agenda && (
          <>
            <Link to="/plataforma/agenda">Abrir agenda de visitas</Link> ·{" "}
          </>
        )}
        <Link to="/plataforma/funil">Abrir funil comercial</Link>
      </p>
      {painel === "agenda" && (
        <p>
          A exportação inclui as ações ativas do CRM que correspondem aos filtros. Uma ação de visita não confirma
          presença. O arquivo pode conter texto privado. Use apenas o calendário autorizado.
        </p>
      )}
      {alerta && <p role="status">{alerta}</p>}
      {!itens.length ? (
        <p>Nenhuma ficha corresponde aos filtros. Cadastre uma demanda ou ajuste o período.</p>
      ) : (
        <ul className="campo-fila">
          {exibidos.map((i) => (
            <li key={i.id}>
              <article>
                <h3>
                  <Link to={`/plataforma/captacao?cliente=${i.pessoaId}`}>
                    {nomes.get(i.pessoaId) ?? "Abrir cliente da ficha"}
                  </Link>
                </h3>
                <p>
                  {objetivos[i.objetivo] ?? i.objetivo} · {etapas[i.etapa] ?? i.etapa}
                </p>
                {agenda && !filtroAgenda.somenteMinhas && (
                  <p>Responsável: {nomeNaAgenda(filtroAgenda.responsaveis, i.responsavelId)}</p>
                )}
                <p>
                  <strong>Próxima ação:</strong> {i.proximaAcao}
                </p>
                <p>
                  Prazo: {new Date(i.prazo).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá){" "}
                  {i.vencida && <strong>· Vencida</strong>}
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
      {exibidos.length < itens.length && (
        <button type="button" onClick={() => setLimiteVisivel((n) => n + 20)}>
          Mostrar mais ações ({exibidos.length} de {itens.length})
        </button>
      )}
    </>
  );
}
