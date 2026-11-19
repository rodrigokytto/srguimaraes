import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { arquivoParaBase64, chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Locação: garantias (seguro contra incêndio, seguro-fiança, caução, fiador, título) com apólice anexada e
 * alertas de vencimento, e reajuste anual pelo IGP-M/IPCA das séries do Banco Central, com carta ao locatário.
 */

interface Garantia {
  id: string;
  tipo: string;
  seguradoraOuGarante: string;
  numeroApolice: string | null;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  premioCentavos: number | null;
  apolice: { nome: string; tamanho: number } | null;
  situacao: string;
}
interface ContratoGarantias {
  contratoId: string;
  referencia: string;
  imovelCodigo: string | null;
  locatarioNome: string;
  pendencias: string[];
  garantias: Garantia[];
}
interface ItemReajuste {
  contratoId: string;
  referencia: string;
  locatarioNome: string;
  indice: "IGPM" | "IPCA";
  aluguelAtualCentavos: number;
  acumuladoPct: number | null;
  novoAluguelCentavos: number | null;
  mesesFaltando: string[] | null;
  registrado: { registradoEm: string } | null;
}

const NOMES: Record<string, string> = {
  seguro_incendio: "Seguro contra incêndio",
  seguro_fianca: "Seguro-fiança",
  caucao: "Caução",
  fiador: "Fiador",
  titulo_capitalizacao: "Título de capitalização",
};
const SITUACAO: Record<string, [string, string]> = {
  vigente: ["Vigente", "bom"],
  vence_em_30_dias: ["Vence em até 30 dias", "alerta"],
  vencida: ["Vencida", "ruim"],
  sem_vigencia: ["Sem data de vigência", ""],
  encerrada: ["Encerrada", ""],
};

export default function GarantiasReajustesLocacao() {
  const [aba, setAba] = useState<"garantias" | "reajustes">("garantias");
  const [contratos, setContratos] = useState<ContratoGarantias[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [nova, setNova] = useState<Record<string, string> | null>(null);
  const hoje = new Date();
  const [mes, setMes] = useState({ ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 });
  const [reajustes, setReajustes] = useState<{ itens: ItemReajuste[]; erroIndice: string | null } | null>(null);

  const carregarGarantias = useCallback(async () => {
    const r = await chamar<{ contratos: ContratoGarantias[] }>("/api/locacao/garantias");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setContratos(r.dados.contratos);
  }, []);
  const carregarReajustes = useCallback(async () => {
    const r = await chamar<{ itens: ItemReajuste[]; erroIndice: string | null }>(
      `/api/locacao/reajustes?ano=${mes.ano}&mes=${mes.mes}`,
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setReajustes(r.dados);
  }, [mes]);
  useEffect(() => {
    if (aba === "garantias") void carregarGarantias();
    else void carregarReajustes();
  }, [aba, carregarGarantias, carregarReajustes]);

  const resultado = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string, depois: () => Promise<void>) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha.");
      setAviso(null);
      return false;
    }
    setErro(null);
    setAviso(msg);
    await depois();
    return true;
  };

  const abrirDocumento = async (url: string, tipo: "pdf" | "html") => {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${lerTokenPainel() ?? ""}` } });
    if (!r.ok) return setErro("Não foi possível abrir o documento.");
    if (tipo === "pdf") {
      const blob = await r.blob();
      window.open(URL.createObjectURL(blob), "_blank");
    } else {
      const janela = window.open("", "_blank");
      janela?.document.write(await r.text());
      janela?.document.close();
    }
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Garantias e reajustes da locação</h1>
          <p>Contratos lidos do Portal. Índices das séries do Banco Central (IGP-M 189, IPCA 433).</p>
        </div>
        <div className="op-acoes">
          <button
            type="button"
            className={`op-botao ${aba === "garantias" ? "" : "sec"}`}
            onClick={() => setAba("garantias")}
          >
            Garantias e seguros
          </button>
          <button
            type="button"
            className={`op-botao ${aba === "reajustes" ? "" : "sec"}`}
            onClick={() => setAba("reajustes")}
          >
            Reajuste anual
          </button>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      {aba === "garantias" &&
        (contratos.length === 0 ? (
          <div className="op-vazio">Nenhum contrato de locação publicado no Portal.</div>
        ) : (
          contratos.map((k) => (
            <section key={k.contratoId} className="op-cartao">
              <h2>
                {k.referencia} · {k.locatarioNome}
                {k.imovelCodigo ? ` · ${k.imovelCodigo}` : ""}
              </h2>
              {k.pendencias.length > 0 && (
                <div className="op-aviso info">
                  <ul>
                    {k.pendencias.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              {k.garantias.length > 0 && (
                <div className="op-tabela-rolagem">
                  <table className="op-tabela">
                    <thead>
                      <tr>
                        <th>Garantia</th>
                        <th>Seguradora/garante</th>
                        <th>Apólice</th>
                        <th>Vigência</th>
                        <th className="op-num">Prêmio</th>
                        <th>Situação</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {k.garantias.map((g) => {
                        const [rotulo, classe] = SITUACAO[g.situacao] ?? [g.situacao, ""];
                        return (
                          <tr key={g.id}>
                            <td>{NOMES[g.tipo] ?? g.tipo}</td>
                            <td>{g.seguradoraOuGarante}</td>
                            <td>{g.numeroApolice ?? "—"}</td>
                            <td>
                              {dataBr(g.inicioVigencia)} a {dataBr(g.fimVigencia)}
                            </td>
                            <td className="op-num">{g.premioCentavos ? moeda(g.premioCentavos / 100) : "—"}</td>
                            <td>
                              <span className={`op-selo ${classe}`}>{rotulo}</span>
                            </td>
                            <td className="op-acoes">
                              {g.apolice ? (
                                <button
                                  type="button"
                                  className="op-botao sec"
                                  onClick={() => void abrirDocumento(`/api/locacao/garantias/${g.id}/apolice`, "pdf")}
                                >
                                  Ver apólice
                                </button>
                              ) : (
                                g.situacao !== "encerrada" && (
                                  <label className="op-botao sec" style={{ display: "inline-block" }}>
                                    Anexar PDF
                                    <input
                                      type="file"
                                      accept="application/pdf"
                                      hidden
                                      onChange={async (e) => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        await resultado(
                                          chamar(`/api/locacao/garantias/${g.id}/apolice`, {
                                            corpo: {
                                              arquivoBase64: await arquivoParaBase64(f),
                                              nome: f.name.slice(0, 120),
                                            },
                                          }),
                                          "Apólice anexada.",
                                          carregarGarantias,
                                        );
                                      }}
                                    />
                                  </label>
                                )
                              )}
                              {g.situacao !== "encerrada" && (
                                <button
                                  type="button"
                                  className="op-botao sec"
                                  onClick={() => {
                                    const motivo = window.prompt("Motivo do encerramento:");
                                    if (motivo && motivo.length >= 5)
                                      void resultado(
                                        chamar(`/api/locacao/garantias/${g.id}/encerrar`, { corpo: { motivo } }),
                                        "Garantia encerrada.",
                                        carregarGarantias,
                                      );
                                  }}
                                >
                                  Encerrar
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {nova?.contratoId === k.contratoId ? (
                <form
                  className="op-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = (v: string) => (v ? Math.round(Number(v.replace(",", ".")) * 100) : undefined);
                    void resultado(
                      chamar("/api/locacao/garantias", {
                        corpo: {
                          contratoId: k.contratoId,
                          tipo: nova.tipo,
                          seguradoraOuGarante: nova.seguradoraOuGarante,
                          ...(nova.numeroApolice ? { numeroApolice: nova.numeroApolice } : {}),
                          ...(nova.inicioVigencia ? { inicioVigencia: nova.inicioVigencia } : {}),
                          ...(nova.fimVigencia ? { fimVigencia: nova.fimVigencia } : {}),
                          ...(nova.premio ? { premioCentavos: n(nova.premio) } : {}),
                          ...(nova.cobertura ? { valorCoberturaCentavos: n(nova.cobertura) } : {}),
                        },
                      }),
                      "Garantia registrada.",
                      carregarGarantias,
                    ).then((ok) => ok && setNova(null));
                  }}
                >
                  <label>
                    Tipo
                    <select value={nova.tipo} onChange={(e) => setNova({ ...nova, tipo: e.target.value })}>
                      {Object.entries(NOMES).map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  {(
                    [
                      ["seguradoraOuGarante", "Seguradora ou garante", "text"],
                      ["numeroApolice", "Nº da apólice", "text"],
                      ["inicioVigencia", "Início da vigência", "date"],
                      ["fimVigencia", "Fim da vigência", "date"],
                      ["cobertura", "Cobertura (R$)", "text"],
                      ["premio", "Prêmio (R$)", "text"],
                    ] as const
                  ).map(([campo, rotulo, tipo]) => (
                    <label key={campo}>
                      {rotulo}
                      <input
                        type={tipo}
                        required={campo === "seguradoraOuGarante"}
                        value={nova[campo] ?? ""}
                        onChange={(e) => setNova({ ...nova, [campo]: e.target.value })}
                      />
                    </label>
                  ))}
                  <div className="op-acoes">
                    <button type="submit" className="op-botao">
                      Salvar
                    </button>
                    <button type="button" className="op-botao sec" onClick={() => setNova(null)}>
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <div className="op-acoes">
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={() => setNova({ contratoId: k.contratoId, tipo: "seguro_incendio" })}
                  >
                    Registrar garantia ou seguro
                  </button>
                </div>
              )}
            </section>
          ))
        ))}

      {aba === "reajustes" && (
        <section className="op-cartao">
          <div className="op-form">
            <label>
              Ano
              <input type="number" value={mes.ano} onChange={(e) => setMes({ ...mes, ano: Number(e.target.value) })} />
            </label>
            <label>
              Mês do aniversário
              <input
                type="number"
                min={1}
                max={12}
                value={mes.mes}
                onChange={(e) => setMes({ ...mes, mes: Number(e.target.value) })}
              />
            </label>
          </div>
          {reajustes?.erroIndice && <div className="op-aviso erro">{reajustes.erroIndice}</div>}
          {reajustes && reajustes.itens.length === 0 && (
            <div className="op-vazio">Nenhum contrato com aniversário de reajuste neste mês.</div>
          )}
          {reajustes && reajustes.itens.length > 0 && (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Contrato</th>
                    <th>Índice</th>
                    <th className="op-num">Acumulado 12 meses</th>
                    <th className="op-num">Aluguel atual</th>
                    <th className="op-num">Novo aluguel</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {reajustes.itens.map((i) => (
                    <tr key={i.contratoId}>
                      <td>
                        {i.referencia}
                        <div className="op-vazio">{i.locatarioNome}</div>
                      </td>
                      <td>{i.indice === "IGPM" ? "IGP-M" : "IPCA"}</td>
                      <td className="op-num">
                        {i.acumuladoPct === null
                          ? `aguardando ${i.mesesFaltando?.join(", ") ?? "índice"}`
                          : `${i.acumuladoPct.toLocaleString("pt-BR")}%`}
                      </td>
                      <td className="op-num">{moeda(i.aluguelAtualCentavos / 100)}</td>
                      <td className="op-num">
                        {i.novoAluguelCentavos === null ? "—" : moeda(i.novoAluguelCentavos / 100)}
                      </td>
                      <td className="op-acoes">
                        {i.registrado ? (
                          <button
                            type="button"
                            className="op-botao sec"
                            onClick={() =>
                              void abrirDocumento(
                                `/api/locacao/reajustes/${i.contratoId}/carta?ano=${mes.ano}&mes=${mes.mes}`,
                                "html",
                              )
                            }
                          >
                            Carta ao locatário
                          </button>
                        ) : (
                          i.novoAluguelCentavos !== null && (
                            <button
                              type="button"
                              className="op-botao"
                              onClick={() =>
                                void resultado(
                                  chamar(`/api/locacao/reajustes/${i.contratoId}/registrar`, { corpo: mes }),
                                  "Reajuste registrado. Atualize o valor no contrato do Portal antes das próximas cobranças.",
                                  carregarReajustes,
                                )
                              }
                            >
                              Registrar reajuste
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
