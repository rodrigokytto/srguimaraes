import type { CatalogosPublicosCredito, MonitorFonteCredito } from "@plataforma/api/catalogo";
import { useEffect, useRef, useState } from "react";
import { mensagemErroPortal, requisicao } from "../portal/api";

import { baixarEvidenciaCredito } from "./HomologacaoCredito";

type Fonte = CatalogosPublicosCredito["financiamentos"];
type Resultado = { dados?: CatalogosPublicosCredito; erro?: string; horario: string };
const horario = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Cuiaba",
});
const numero = new Intl.NumberFormat("pt-BR");
const rotuloMonitor: Record<MonitorFonteCredito["financiamentos"], string> = {
  completa: "Completa",
  parcial: "Parcial",
  divergente: "Divergente",
  recusada: "Acesso recusado",
  indisponivel: "Indisponível",
  incompativel: "Resposta incompatível",
};

function completa(fonte: Fonte) {
  return fonte.estado === "consultado" && fonte.total !== null && fonte.total === fonte.amostra;
}

function resultadoCompleto(resultado: Resultado) {
  return !!resultado.dados && completa(resultado.dados.financiamentos) && completa(resultado.dados.emprestimos);
}

function resumo(fonte: Fonte) {
  if (fonte.estado !== "consultado") {
    if (fonte.motivo === "acesso_recusado") return "Acesso recusado pela fonte";
    return fonte.estado === "resposta_invalida" ? "Resposta incompatível" : "Fonte indisponível";
  }
  if (fonte.total === null)
    return `Total divergente · ${numero.format(fonte.amostra)} recebidos${fonte.totalDeclarado === undefined ? "" : `, ${numero.format(fonte.totalDeclarado)} declarados`}`;
  return `${completa(fonte) ? "Completo" : "Lista parcial"} · ${numero.format(fonte.amostra)} de ${numero.format(fonte.total)}`;
}

export function PainelFontesCredito({ bancos }: { bancos: { codigo: string; nome: string }[] }) {
  const [resultados, setResultados] = useState<Record<string, Resultado>>({});
  const [consultando, setConsultando] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const execucao = useRef<AbortController | null>(null);
  const [monitor, setMonitor] = useState<MonitorFonteCredito[]>([]);
  const [erroMonitor, setErroMonitor] = useState(false);
  const [carregandoMonitor, setCarregandoMonitor] = useState(true);
  useEffect(() => {
    if (ocupado) return;
    const controle = new AbortController();
    setCarregandoMonitor(true);
    requisicao<MonitorFonteCredito[]>(
      "/credito/monitor-fontes",
      undefined,
      true,
      AbortSignal.any([controle.signal, AbortSignal.timeout(8000)]),
    ).then(
      (dados) => {
        if (controle.signal.aborted) return;
        setMonitor(dados);
        setErroMonitor(false);
        setCarregandoMonitor(false);
      },
      () => {
        if (controle.signal.aborted) return;
        setErroMonitor(true);
        setCarregandoMonitor(false);
      },
    );
    return () => controle.abort();
  }, [ocupado]);

  useEffect(
    () => () => {
      execucao.current?.abort();
      execucao.current = null;
    },
    [],
  );

  const verificadas = bancos.filter((b) => resultados[b.codigo]);
  const pendentes = verificadas.filter((b) => !resultadoCompleto(resultados[b.codigo]!));
  const completas = verificadas.length - pendentes.length;

  async function consultar(lista: typeof bancos) {
    if (execucao.current || lista.length === 0) return;
    const controle = new AbortController();
    execucao.current = controle;
    setOcupado(true);
    setAviso("");
    try {
      for (let inicio = 0; inicio < lista.length && !controle.signal.aborted; inicio += 2) {
        const lote = lista.slice(inicio, inicio + 2);
        setConsultando(lote.map((b) => b.codigo));
        await Promise.all(
          lote.map(async (b) => {
            try {
              const dados = await requisicao<CatalogosPublicosCredito>(
                `/credito/catalogos-publicos/${encodeURIComponent(b.codigo)}`,
                undefined,
                true,
                AbortSignal.any([controle.signal, AbortSignal.timeout(25_000)]),
              );
              if (!controle.signal.aborted)
                setResultados((anteriores) => ({
                  ...anteriores,
                  [b.codigo]: { dados, horario: dados.consultadoEm },
                }));
            } catch (e) {
              if (controle.signal.aborted) return;
              const erro = mensagemErroPortal(e);
              setResultados((anteriores) => ({
                ...anteriores,
                [b.codigo]: { erro, horario: new Date().toISOString() },
              }));
              if (e instanceof Error && "status" in e && (e.status === 401 || e.status === 403)) {
                setAviso(erro);
                controle.abort();
              }
            }
          }),
        );
      }
    } finally {
      if (execucao.current === controle) {
        execucao.current = null;
        setConsultando([]);
        setOcupado(false);
      }
    }
  }

  function parar() {
    execucao.current?.abort();
    setAviso("Consulta interrompida. Os resultados concluídos estão disponíveis abaixo.");
  }

  return (
    <section aria-labelledby="credito-visao-fontes">
      <h4 id="credito-visao-fontes">Visão de todas as fontes</h4>
      <p>Compare a cobertura dos catálogos e confira as pendências antes de consultar uma proposta.</p>
      <details>
        <summary>Monitor das fontes públicas</summary>
        <p>
          O monitor registra consultas da equipe e do agendador. Uma leitura completa com mais de 24 horas fica
          desatualizada.
        </p>
        {carregandoMonitor ? (
          <p>Carregando monitor…</p>
        ) : erroMonitor ? (
          <p>Monitor indisponível. Consulte as fontes para atualizar.</p>
        ) : (
          <div className="credito-tabela credito-tabela-fontes">
            <table aria-label="Monitor das fontes públicas">
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Última tentativa</th>
                  <th scope="col">Última leitura completa</th>
                  <th scope="col">Pendências consecutivas</th>
                </tr>
              </thead>
              <tbody>
                {bancos.map((b) => {
                  const leitura = monitor.find((m) => m.banco === b.codigo);
                  const completaEm = leitura?.ultimaCompletaEm;
                  const desatualizada = completaEm && Date.now() - Date.parse(completaEm) > 86_400_000;
                  return (
                    <tr key={b.codigo}>
                      <th scope="row">{b.nome}</th>
                      <td>
                        {leitura ? (
                          <>
                            <time dateTime={leitura.ultimaTentativaEm}>
                              {horario.format(new Date(leitura.ultimaTentativaEm))}
                            </time>
                            <p>Financiamentos: {rotuloMonitor[leitura.financiamentos]}</p>
                            <p>Empréstimos: {rotuloMonitor[leitura.emprestimos]}</p>
                          </>
                        ) : (
                          "Sem consulta registrada"
                        )}
                      </td>
                      <td>
                        {completaEm ? (
                          <time dateTime={completaEm}>{horario.format(new Date(completaEm))}</time>
                        ) : (
                          "Sem leitura completa"
                        )}
                        {desatualizada && <p>Desatualizada</p>}
                      </td>
                      <td>
                        {leitura ? numero.format(leitura.pendenciasConsecutivas) : "—"}
                        {leitura && leitura.pendenciasConsecutivas >= 2 && (
                          <p>
                            <strong>Falha recorrente</strong>
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </details>
      <div className="credito-filtros">
        <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={() => consultar(bancos)}>
          Consultar todas as fontes
        </button>
        <button
          type="button"
          className="portal-botao secundario"
          disabled={ocupado || pendentes.length === 0}
          onClick={() => consultar(pendentes)}
        >
          Repetir fontes com pendências
        </button>
        {ocupado && (
          <button type="button" className="portal-botao secundario" onClick={parar}>
            Parar consulta
          </button>
        )}
      </div>
      <p role="status">
        {verificadas.length === 0
          ? "Nenhuma fonte consultada nesta tela."
          : `${verificadas.length} de ${bancos.length} fontes verificadas · ${completas} completas · ${pendentes.length} com pendências.`}
        {ocupado && " Atualizando fontes…"}
      </p>
      {aviso && <p role="status">{aviso}</p>}
      {verificadas.length > 0 && (
        <>
          <button
            type="button"
            className="portal-botao secundario"
            onClick={() =>
              baixarEvidenciaCredito("evidencias-fontes-credito.json", {
                geradoEm: new Date().toISOString(),
                finalidade: "Diagnóstico de produtos públicos; não contém dados de clientes nem comprova concessão.",
                resultados: bancos
                  .filter((b) => resultados[b.codigo])
                  .map((b) => ({ banco: b.codigo, nome: b.nome, ...resultados[b.codigo] })),
              })
            }
          >
            Baixar evidências públicas
          </button>
          {pendentes.length > 0 && (
            <p>
              Contagens divergentes vêm dos metadados publicados pela instituição. Os produtos recebidos são
              preservados; a cobertura permanece pendente até a fonte retornar dados consistentes.
            </p>
          )}
          <div className="credito-tabela credito-tabela-fontes">
            <table aria-label="Cobertura das fontes públicas">
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Financiamentos</th>
                  <th scope="col">Empréstimos</th>
                  <th scope="col">Horário em Tangará da Serra</th>
                </tr>
              </thead>
              <tbody>
                {bancos.map((b) => {
                  const resultado = resultados[b.codigo];
                  return (
                    <tr key={b.codigo}>
                      <th scope="row">
                        {b.nome}
                        {consultando.includes(b.codigo) && " · consultando"}
                      </th>
                      {(["financiamentos", "emprestimos"] as const).map((familia) => {
                        const fonte = resultado?.dados?.[familia];
                        return (
                          <td key={familia}>
                            {fonte ? (
                              <>
                                <p>{resumo(fonte)}</p>
                                {fonte.estado === "consultado" && fonte.revalidado && (
                                  <p>
                                    {fonte.total === null
                                      ? "Revalidado · divergência confirmada na fonte"
                                      : "Recuperado após revalidação"}
                                  </p>
                                )}
                                <a
                                  href={fonte.fonte}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Fonte de ${familia === "financiamentos" ? "financiamentos" : "empréstimos"} de ${b.nome}`}
                                >
                                  Ver fonte
                                </a>
                              </>
                            ) : (
                              (resultado?.erro ?? "Aguardando consulta")
                            )}
                          </td>
                        );
                      })}
                      <td>
                        {resultado && (
                          <time dateTime={resultado.horario}>{horario.format(new Date(resultado.horario))}</time>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {verificadas.length > 0 && <p>No celular, deslize a tabela para conferir as outras colunas.</p>}
      <p>As consultas mostram os produtos públicos. O envio integrado depende da homologação de cada banco.</p>
    </section>
  );
}
