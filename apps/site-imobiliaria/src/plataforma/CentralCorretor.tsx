import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { diaComercial, gerarAgendaIcs, indicadoresCampo } from "../lib/central-corretor";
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
    [dia, setDia] = useState(""),
    [etapa, setEtapa] = useState(""),
    [alerta, setAlerta] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo ações, prazos e opções do acervo…" />;
  const d = r.dados,
    agora = new Date(),
    base = d.itens.filter((i) => !minhas || i.responsavelId === d.usuarioId),
    m = indicadoresCampo(base, agora),
    itens = base.filter(
      (i) =>
        (!dia || diaComercial(i.prazo) === dia) &&
        (!etapa || i.etapa === etapa) &&
        (painel !== "oportunidades" || !i.analise?.captacao),
    );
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
      <div className="pwa-acoes">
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
          {itens.map((i) => (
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
    </>
  );
}
