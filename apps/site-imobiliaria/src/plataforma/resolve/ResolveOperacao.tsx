/**
 * Operação da Resolve para a equipe, ligada ao servidor: roteiro do dia, planos preventivos, repasses a
 * parceiros, financeiro e metas, avaliações e garantias, almoxarifado (curva ABC) e viaturas.
 * Sem login ou sem dado cadastrado, a tela mostra isso; nenhuma lista de exemplo.
 */
import { useCallback, useEffect, useState } from "react";
import { resolveEquipe, type TecnicoResolve } from "../../lib/resolveApi";
import {
  type AvaliacaoResolve,
  operacaoResolveApi as api,
  type CurvaAbc,
  centavos,
  type FinanceiroResolve,
  type MaterialResolve,
  type ParametrosResolve,
  type PlanoPreventivo,
  type RepasseLinha,
  type RotaDia,
  type ViaturaResolve,
} from "../../lib/resolveOperacaoApi";
import "../operacao/operacao.css";

export type AbaOperacaoResolve =
  | "roteiro"
  | "planos"
  | "repasses"
  | "financeiro"
  | "avaliacoes"
  | "almoxarifado"
  | "viaturas";

const ABAS: { id: AbaOperacaoResolve; rotulo: string }[] = [
  { id: "roteiro", rotulo: "Roteiro do dia" },
  { id: "planos", rotulo: "Planos preventivos" },
  { id: "repasses", rotulo: "Repasses a parceiros" },
  { id: "financeiro", rotulo: "Financeiro e metas" },
  { id: "avaliacoes", rotulo: "Avaliações e garantias" },
  { id: "almoxarifado", rotulo: "Almoxarifado" },
  { id: "viaturas", rotulo: "Viaturas" },
];

const hoje = () => new Date(Date.now() - 4 * 3600_000).toISOString().slice(0, 10);
type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;
const reaisParaCentavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);

function useAviso() {
  const [aviso, setAviso] = useState<Aviso>(null);
  const resultado = (r: { ok: boolean; erro?: string }, sucesso: string) => {
    setAviso(r.ok ? { tipo: "ok", texto: sucesso } : { tipo: "erro", texto: (r as { erro: string }).erro });
    return r.ok;
  };
  const caixa = aviso ? <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div> : null;
  return { setAviso, resultado, caixa };
}

function Roteiro({ tecnicos }: { tecnicos: TecnicoResolve[] }) {
  const [dia, setDia] = useState(hoje());
  const [tecnicoId, setTecnicoId] = useState("");
  const [rota, setRota] = useState<RotaDia | null>(null);
  const [base, setBase] = useState({ latitude: "", longitude: "", endereco: "" });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    if (!tecnicoId) return setRota(null);
    const r = await api.rota(dia, tecnicoId);
    if (r.ok) setRota(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [dia, tecnicoId, setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  useEffect(() => {
    api.config().then((r) => {
      if (r.ok && r.dados.base)
        setBase({
          latitude: String(r.dados.base.latitude),
          longitude: String(r.dados.base.longitude),
          endereco: r.dados.base.endereco,
        });
    });
  }, []);
  const marcar = async (protocolo: string) => {
    const texto = window.prompt("Latitude, longitude do local (copie do Google Maps):");
    if (!texto) return;
    const [la, lo] = texto.split(",").map((x) => Number(x.trim()));
    if (!Number.isFinite(la) || !Number.isFinite(lo))
      return setAviso({ tipo: "erro", texto: "Coordenadas inválidas." });
    if (resultado(await api.marcarLocal(protocolo, la as number, lo as number), "Local marcado.")) carregar();
  };
  return (
    <section className="op-cartao">
      <h2>Roteiro do dia</h2>
      {caixa}
      <div className="op-form">
        <label>
          Dia
          <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>
        <label>
          Técnico
          <select value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)}>
            <option value="">Escolha…</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      {rota && (
        <>
          <p>
            {rota.paradas.length} parada(s) · {rota.kmEstimado} km estimados (linha reta, só entre locais marcados)
            {rota.linkMapa && (
              <>
                {" "}
                ·{" "}
                <a href={rota.linkMapa} target="_blank" rel="noreferrer">
                  Abrir rota no Google Maps
                </a>
              </>
            )}
          </p>
          {rota.observacao && <div className="op-aviso info">{rota.observacao}</div>}
          <div className="op-tabela-rolagem">
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Ordem</th>
                  <th>Faixa</th>
                  <th>Cliente e endereço</th>
                  <th>Serviços</th>
                  <th className="op-num">km</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rota.paradas.map((p) => (
                  <tr key={p.protocolo}>
                    <td>{p.ordem}</td>
                    <td>{p.protocolo}</td>
                    <td>{p.faixa ?? "—"}</td>
                    <td>
                      {p.cliente}
                      <br />
                      <small>{p.endereco}</small>
                    </td>
                    <td>{p.servicos.join(", ")}</td>
                    <td className="op-num">{p.kmDesdeAnterior ?? "—"}</td>
                    <td>
                      <button type="button" className="op-botao sec" onClick={() => marcar(p.protocolo)}>
                        {p.localizacao === "marcada" ? "Corrigir local" : "Marcar local"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <details>
        <summary>Base de saída da equipe</summary>
        <div className="op-form">
          <label>
            Endereço
            <input value={base.endereco} onChange={(e) => setBase({ ...base, endereco: e.target.value })} />
          </label>
          <label>
            Latitude
            <input value={base.latitude} onChange={(e) => setBase({ ...base, latitude: e.target.value })} />
          </label>
          <label>
            Longitude
            <input value={base.longitude} onChange={(e) => setBase({ ...base, longitude: e.target.value })} />
          </label>
        </div>
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            onClick={async () =>
              resultado(
                await api.salvarConfig({
                  latitude: Number(base.latitude),
                  longitude: Number(base.longitude),
                  endereco: base.endereco,
                }),
                "Base salva.",
              ) && carregar()
            }
          >
            Salvar base
          </button>
        </div>
      </details>
    </section>
  );
}

function Planos() {
  const [dados, setDados] = useState<{
    planos: PlanoPreventivo[];
    receitaRecorrenteMensalCentavos: number;
    ativos: number;
  } | null>(null);
  const [f, setF] = useState({
    nome: "",
    telefone: "",
    endereco: "",
    bairro: "",
    servico: "",
    periodicidade: "3",
    valor: "",
    proxima: hoje(),
    consentimento: false,
  });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await api.planos();
    if (r.ok) setDados(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Planos preventivos</h2>
      {caixa}
      {dados && (
        <div className="op-grade">
          <div className="op-indicador">
            <strong>{centavos(dados.receitaRecorrenteMensalCentavos)}</strong>
            <span>receita recorrente por mês</span>
          </div>
          <div className="op-indicador">
            <strong>{dados.ativos}</strong>
            <span>planos ativos</span>
          </div>
        </div>
      )}
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          onClick={async () => {
            const r = await api.gerarOrdensPlanos();
            if (
              resultado(
                r,
                r.ok
                  ? `${r.dados.ordens.length} ordem(ns) aberta(s) para visitas até ${r.dados.ate.split("-").reverse().join("/")}.`
                  : "",
              )
            )
              carregar();
          }}
        >
          Abrir ordens das visitas dos próximos 7 dias
        </button>
      </div>
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Serviços</th>
              <th>A cada</th>
              <th className="op-num">Mensal</th>
              <th>Próxima visita</th>
              <th>Ordens</th>
            </tr>
          </thead>
          <tbody>
            {dados?.planos.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.cliente.nome} {!p.ativo && <span className="op-selo ruim">inativo</span>}
                </td>
                <td>{p.itens.map((i) => i.descricao).join(", ")}</td>
                <td>{p.periodicidadeMeses} mês(es)</td>
                <td className="op-num">{centavos(p.valorMensalCentavos)}</td>
                <td>{p.proximaVisita.split("-").reverse().join("/")}</td>
                <td>{p.ordensGeradas.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {dados && dados.planos.length === 0 && <div className="op-vazio">Nenhum plano cadastrado.</div>}
      </div>
      <details>
        <summary>Novo plano</summary>
        <div className="op-form">
          {(
            [
              ["nome", "Cliente"],
              ["telefone", "Telefone com DDD"],
              ["endereco", "Endereço"],
              ["bairro", "Bairro"],
              ["servico", "Serviço da visita"],
              ["valor", "Valor mensal (R$)"],
            ] as const
          ).map(([k, rotulo]) => (
            <label key={k}>
              {rotulo}
              <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
            </label>
          ))}
          <label>
            Periodicidade (meses)
            <input
              type="number"
              min={1}
              max={24}
              value={f.periodicidade}
              onChange={(e) => setF({ ...f, periodicidade: e.target.value })}
            />
          </label>
          <label>
            Primeira visita
            <input type="date" value={f.proxima} onChange={(e) => setF({ ...f, proxima: e.target.value })} />
          </label>
          <label className="op-inteiro">
            <span>
              <input
                type="checkbox"
                checked={f.consentimento}
                onChange={(e) => setF({ ...f, consentimento: e.target.checked })}
              />{" "}
              O cliente autorizou o plano e o contato para agendar as visitas
            </span>
          </label>
        </div>
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            disabled={!f.consentimento}
            onClick={async () => {
              const r = await api.salvarPlano({
                cliente: {
                  nome: f.nome,
                  telefone: f.telefone,
                  endereco: f.endereco,
                  bairro: f.bairro,
                  cidade: "Tangará da Serra",
                },
                itens: [{ codigo: null, descricao: f.servico, quantidade: 1 }],
                periodicidadeMeses: Number(f.periodicidade),
                valorMensalCentavos: reaisParaCentavos(f.valor || "0"),
                proximaVisita: f.proxima,
                ativo: true,
                consentimento: true,
              });
              if (resultado(r, "Plano salvo.")) carregar();
            }}
          >
            Salvar plano
          </button>
        </div>
      </details>
    </section>
  );
}

function Repasses({ tecnicos }: { tecnicos: TecnicoResolve[] }) {
  const [dados, setDados] = useState<{ repasses: RepasseLinha[]; pendenteCentavos: number } | null>(null);
  const [cfg, setCfg] = useState({ tecnicoId: "", percentual: "40", chavePix: "" });
  const [param, setParam] = useState({ taxa: "", iss: "" });
  const [parametrosGravados, setParametrosGravados] = useState<ParametrosResolve | null>(null);
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const [r, p] = await Promise.all([api.repasses(), api.parametros()]);
    if (r.ok) setDados(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
    if (p.ok) {
      setParametrosGravados(p.dados.parametros);
      setParam({
        taxa: p.dados.parametros?.taxaPlataformaPct?.toString() ?? "",
        iss: p.dados.parametros?.issRetidoPct?.toString() ?? "",
      });
    }
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Repasses a parceiros</h2>
      <div className="op-aviso info">
        Percentual do parceiro (ou 100 − taxa da plataforma) e ISS retido vêm dos parâmetros gravados. Com o Asaas
        configurado, o Pix sai pela transferência dele e só fica pago com o aviso do Asaas; sem ele, registre a
        referência do pagamento feito no banco.
      </div>
      <div className="op-form">
        <label>
          Taxa da plataforma (%)
          <input
            type="number"
            min={0}
            max={100}
            value={param.taxa}
            onChange={(e) => setParam({ ...param, taxa: e.target.value })}
          />
        </label>
        <label>
          ISS retido do parceiro (%)
          <input
            type="number"
            min={0}
            max={5}
            step="0.01"
            value={param.iss}
            onChange={(e) => setParam({ ...param, iss: e.target.value })}
          />
        </label>
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            onClick={async () =>
              resultado(
                await api.salvarParametros({
                  taxaPlataformaPct: param.taxa === "" ? null : Number(param.taxa),
                  issRetidoPct: param.iss === "" ? null : Number(param.iss),
                  nfse: parametrosGravados?.nfse ?? null,
                }),
                "Parâmetros gravados.",
              ) && carregar()
            }
          >
            Gravar parâmetros
          </button>
        </div>
      </div>
      {caixa}
      {dados && (
        <div className="op-indicador">
          <strong>{centavos(dados.pendenteCentavos)}</strong>
          <span>a repassar</span>
        </div>
      )}
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Ordem</th>
              <th>Parceiro</th>
              <th className="op-num">Base</th>
              <th className="op-num">%</th>
              <th className="op-num">ISS retido</th>
              <th className="op-num">Repasse</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {dados?.repasses.map((r) => (
              <tr key={r.protocolo}>
                <td>{r.protocolo}</td>
                <td>{r.tecnico}</td>
                <td className="op-num">{centavos(r.baseCentavos)}</td>
                <td className="op-num">{r.percentual ?? "—"}</td>
                <td className="op-num">{r.issRetidoCentavos ? centavos(r.issRetidoCentavos) : "—"}</td>
                <td className="op-num">{centavos(r.valorCentavos)}</td>
                <td>
                  {r.status === "pago" ? (
                    <span className="op-selo bom">pago · {r.referencia}</span>
                  ) : r.transferencia ? (
                    <span className="op-selo">Pix solicitado no Asaas · aguardando confirmação</span>
                  ) : r.pendencia ? (
                    <span className="op-selo alerta">{r.pendencia}</span>
                  ) : (
                    <>
                      {r.chavePix && (
                        <button
                          type="button"
                          className="op-botao"
                          onClick={async () => {
                            if (
                              resultado(
                                await api.transferirRepasse(r.protocolo),
                                "Transferência solicitada no Asaas: fica paga quando o Asaas confirmar.",
                              )
                            )
                              carregar();
                          }}
                        >
                          Pix pelo Asaas
                        </button>
                      )}
                      <button
                        type="button"
                        className="op-botao"
                        onClick={async () => {
                          const ref = window.prompt("Referência do pagamento (E2E do Pix ou nº do comprovante):");
                          if (!ref) return;
                          if (
                            resultado(
                              await api.pagarRepasse(r.protocolo, "pix", ref),
                              "Repasse registrado e lançado no financeiro.",
                            )
                          )
                            carregar();
                        }}
                      >
                        Registrar pagamento
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {dados && dados.repasses.length === 0 && (
          <div className="op-vazio">Nenhuma ordem de parceiro concluída e paga.</div>
        )}
      </div>
      <details>
        <summary>Percentual de repasse por parceiro</summary>
        <div className="op-form">
          <label>
            Técnico
            <select value={cfg.tecnicoId} onChange={(e) => setCfg({ ...cfg, tecnicoId: e.target.value })}>
              <option value="">Escolha…</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.tipo})
                </option>
              ))}
            </select>
          </label>
          <label>
            Percentual
            <input
              type="number"
              min={0}
              max={100}
              value={cfg.percentual}
              onChange={(e) => setCfg({ ...cfg, percentual: e.target.value })}
            />
          </label>
          <label>
            Chave Pix (opcional)
            <input
              value={cfg.chavePix}
              onChange={(e) => setCfg({ ...cfg, chavePix: e.target.value })}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            disabled={!cfg.tecnicoId}
            onClick={async () =>
              resultado(
                await api.configRepasse(cfg.tecnicoId, Number(cfg.percentual), cfg.chavePix || null),
                "Percentual salvo.",
              ) && carregar()
            }
          >
            Salvar
          </button>
        </div>
      </details>
    </section>
  );
}

function Financeiro() {
  const [mes, setMes] = useState(hoje().slice(0, 7));
  const [f, setF] = useState<FinanceiroResolve | null>(null);
  const [meta, setMeta] = useState({ receita: "", ordens: "" });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await api.financeiro(mes);
    if (r.ok) setF(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [mes, setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Financeiro e metas</h2>
      {caixa}
      <div className="op-form">
        <label>
          Mês
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </label>
      </div>
      {f && (
        <>
          <div className="op-grade">
            {(
              [
                [centavos(f.receitaCentavos), "receita recebida"],
                [centavos(f.repassesCentavos), "repasses pagos"],
                [centavos(f.materiaisCentavos), "materiais consumidos"],
                [`${centavos(f.margemCentavos)}${f.margemPct !== null ? ` (${f.margemPct}%)` : ""}`, "margem"],
                [centavos(f.ticketMedioCentavos), "ticket médio"],
                [String(f.ordensConcluidas), "ordens concluídas"],
                [centavos(f.aReceberCentavos), "concluídas a receber"],
              ] as const
            ).map(([v, r]) => (
              <div key={r} className="op-indicador">
                <strong>{v}</strong>
                <span>{r}</span>
              </div>
            ))}
          </div>
          {f.meta ? (
            <p>
              Meta: {centavos(f.meta.receitaCentavos)} ({f.meta.receitaAtingidaPct ?? 0}% atingido) e{" "}
              {f.meta.ordensConcluidas} ordens ({f.meta.ordensAtingidaPct ?? 0}% atingido).
            </p>
          ) : (
            <div className="op-vazio">Sem meta para este mês.</div>
          )}
          {f.porCategoria.length > 0 && (
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th className="op-num">Receita</th>
                </tr>
              </thead>
              <tbody>
                {f.porCategoria.map((c) => (
                  <tr key={c.categoria}>
                    <td>{c.categoria}</td>
                    <td className="op-num">{centavos(c.receitaCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
      <div className="op-form">
        <label>
          Meta de receita (R$)
          <input value={meta.receita} onChange={(e) => setMeta({ ...meta, receita: e.target.value })} />
        </label>
        <label>
          Meta de ordens concluídas
          <input
            type="number"
            min={0}
            value={meta.ordens}
            onChange={(e) => setMeta({ ...meta, ordens: e.target.value })}
          />
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          onClick={async () =>
            resultado(
              await api.salvarMeta(mes, reaisParaCentavos(meta.receita || "0"), Number(meta.ordens || 0)),
              "Meta salva.",
            ) && carregar()
          }
        >
          Salvar meta do mês
        </button>
      </div>
    </section>
  );
}

function Avaliacoes() {
  const [lista, setLista] = useState<AvaliacaoResolve[] | null>(null);
  const [garantia, setGarantia] = useState({ protocolo: "", defeito: "" });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await api.avaliacoes();
    if (r.ok) setLista(r.dados.avaliacoes);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  const media = lista?.length ? (lista.reduce((s, a) => s + a.nota, 0) / lista.length).toFixed(1) : "—";
  return (
    <section className="op-cartao">
      <h2>Avaliações e garantias</h2>
      {caixa}
      <div className="op-indicador">
        <strong>{media}</strong>
        <span>nota média ({lista?.length ?? 0} avaliações; só aparecem no site as autorizadas pelo cliente)</span>
      </div>
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Ordem</th>
              <th>Nota</th>
              <th>Comentário</th>
              <th>No site</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista?.map((a) => (
              <tr key={a.protocolo}>
                <td>{a.protocolo}</td>
                <td>{"★".repeat(a.nota)}</td>
                <td>
                  {a.comentario || "—"}
                  {a.resposta && (
                    <>
                      <br />
                      <small>Resposta: {a.resposta}</small>
                    </>
                  )}
                </td>
                <td>{a.autorizaPublicar && !a.oculta ? "sim" : "não"}</td>
                <td>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={async () =>
                      resultado(await api.moderar(a.protocolo, { oculta: !a.oculta }), "Atualizado.") && carregar()
                    }
                  >
                    {a.oculta ? "Mostrar" : "Ocultar"}
                  </button>{" "}
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={async () => {
                      const resposta = window.prompt("Resposta pública da Resolve:", a.resposta ?? "");
                      if (resposta === null) return;
                      if (resultado(await api.moderar(a.protocolo, { resposta }), "Resposta salva.")) carregar();
                    }}
                  >
                    Responder
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista && lista.length === 0 && <div className="op-vazio">Nenhuma avaliação recebida.</div>}
      </div>
      <h2>Acionar garantia</h2>
      <div className="op-form">
        <label>
          Protocolo da ordem concluída
          <input
            value={garantia.protocolo}
            onChange={(e) => setGarantia({ ...garantia, protocolo: e.target.value.toUpperCase() })}
            placeholder="RES-2026-000123"
          />
        </label>
        <label className="op-inteiro">
          Defeito relatado
          <textarea value={garantia.defeito} onChange={(e) => setGarantia({ ...garantia, defeito: e.target.value })} />
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          onClick={async () => {
            const r = await api.acionarGarantia(garantia.protocolo, garantia.defeito);
            resultado(r, r.ok ? `Garantia aberta: ${r.dados.ordem.protocolo} (sem cobrança). Agende em Ordens.` : "");
          }}
        >
          Abrir ordem de garantia
        </button>
      </div>
    </section>
  );
}

function Almoxarifado() {
  const [mats, setMats] = useState<MaterialResolve[] | null>(null);
  const [abc, setAbc] = useState<CurvaAbc | null>(null);
  const [novo, setNovo] = useState({ codigo: "", nome: "", unidade: "un", custo: "", minimo: "0" });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const [a, b] = await Promise.all([api.materiais(), api.curvaAbc(90)]);
    if (a.ok) setMats(a.dados.materiais);
    else setAviso({ tipo: "erro", texto: a.erro });
    if (b.ok) setAbc(b.dados);
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Almoxarifado</h2>
      {caixa}
      {abc && abc.abaixoDoMinimo.length > 0 && (
        <div className="op-aviso erro">
          Abaixo do mínimo:{" "}
          {abc.abaixoDoMinimo.map((m) => `${m.nome} (${m.saldo}/${m.minimo} ${m.unidade})`).join(", ")}
        </div>
      )}
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Material</th>
              <th className="op-num">Saldo</th>
              <th className="op-num">Custo médio</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {mats?.map((m) => (
              <tr key={m.id}>
                <td>{m.codigo}</td>
                <td>{m.nome}</td>
                <td className="op-num">
                  {m.saldo} {m.unidade}
                </td>
                <td className="op-num">{centavos(m.custoCentavos)}</td>
                <td>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={async () => {
                      const q = window.prompt(`Quantidade que entrou de ${m.nome}:`);
                      if (!q) return;
                      const doc = window.prompt("Nota fiscal ou documento da entrada:");
                      if (!doc) return;
                      const custo = window.prompt("Custo unitário desta compra em R$ (vazio mantém o atual):");
                      if (
                        resultado(
                          await api.entrada(
                            m.id,
                            Number(q.replace(",", ".")),
                            doc,
                            custo ? reaisParaCentavos(custo) : undefined,
                          ),
                          "Entrada registrada.",
                        )
                      )
                        carregar();
                    }}
                  >
                    Entrada
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {mats && mats.length === 0 && <div className="op-vazio">Nenhum material cadastrado.</div>}
      </div>
      <details>
        <summary>Novo material</summary>
        <div className="op-form">
          {(
            [
              ["codigo", "Código"],
              ["nome", "Nome"],
              ["unidade", "Unidade"],
              ["custo", "Custo unitário (R$)"],
              ["minimo", "Estoque mínimo"],
            ] as const
          ).map(([k, r]) => (
            <label key={k}>
              {r}
              <input value={novo[k]} onChange={(e) => setNovo({ ...novo, [k]: e.target.value })} />
            </label>
          ))}
        </div>
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            onClick={async () =>
              resultado(
                await api.salvarMaterial({
                  codigo: novo.codigo,
                  nome: novo.nome,
                  unidade: novo.unidade,
                  custoCentavos: reaisParaCentavos(novo.custo || "0"),
                  estoqueMinimo: Number(novo.minimo || 0),
                }),
                "Material salvo.",
              ) && carregar()
            }
          >
            Salvar material
          </button>
        </div>
      </details>
      <h2>Curva ABC do consumo (90 dias)</h2>
      {abc && abc.itens.length === 0 ? (
        <div className="op-vazio">Sem consumo registrado nas ordens.</div>
      ) : (
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Classe</th>
              <th>Material</th>
              <th className="op-num">Qtd.</th>
              <th className="op-num">Valor</th>
              <th className="op-num">% acumulado</th>
            </tr>
          </thead>
          <tbody>
            {abc?.itens.map((i) => (
              <tr key={i.materialId}>
                <td>
                  <span className={`op-selo ${i.classe === "A" ? "bom" : i.classe === "B" ? "alerta" : ""}`}>
                    {i.classe}
                  </span>
                </td>
                <td>{i.nome}</td>
                <td className="op-num">
                  {i.quantidade} {i.unidade}
                </td>
                <td className="op-num">{centavos(i.valor)}</td>
                <td className="op-num">{i.acumuladoPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Viaturas({ tecnicos }: { tecnicos: TecnicoResolve[] }) {
  const [lista, setLista] = useState<ViaturaResolve[] | null>(null);
  const [v, setV] = useState({ placa: "", modelo: "", tecnicoId: "", km: "", revisao: "" });
  const { setAviso, resultado, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await api.viaturas();
    if (r.ok) setLista(r.dados.viaturas);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  const nome = new Map(tecnicos.map((t) => [t.id, t.nome]));
  return (
    <section className="op-cartao">
      <h2>Viaturas</h2>
      {caixa}
      <table className="op-tabela">
        <thead>
          <tr>
            <th>Placa</th>
            <th>Modelo</th>
            <th>Técnico</th>
            <th className="op-num">Km</th>
            <th>Revisão</th>
          </tr>
        </thead>
        <tbody>
          {lista?.map((x) => (
            <tr key={x.id}>
              <td>{x.placa}</td>
              <td>{x.modelo}</td>
              <td>{x.tecnicoId ? (nome.get(x.tecnicoId) ?? "—") : "—"}</td>
              <td className="op-num">{x.kmAtual.toLocaleString("pt-BR")}</td>
              <td>
                {x.proximaRevisaoKm === null ? (
                  "—"
                ) : x.kmAtual >= x.proximaRevisaoKm ? (
                  <span className="op-selo ruim">vencida</span>
                ) : (
                  `aos ${x.proximaRevisaoKm.toLocaleString("pt-BR")} km`
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {lista && lista.length === 0 && <div className="op-vazio">Nenhuma viatura cadastrada.</div>}
      <div className="op-form">
        <label>
          Placa
          <input value={v.placa} onChange={(e) => setV({ ...v, placa: e.target.value.toUpperCase() })} />
        </label>
        <label>
          Modelo
          <input value={v.modelo} onChange={(e) => setV({ ...v, modelo: e.target.value })} />
        </label>
        <label>
          Técnico
          <select value={v.tecnicoId} onChange={(e) => setV({ ...v, tecnicoId: e.target.value })}>
            <option value="">—</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Km atual
          <input type="number" min={0} value={v.km} onChange={(e) => setV({ ...v, km: e.target.value })} />
        </label>
        <label>
          Próxima revisão (km)
          <input type="number" min={0} value={v.revisao} onChange={(e) => setV({ ...v, revisao: e.target.value })} />
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          onClick={async () =>
            resultado(
              await api.salvarViatura({
                placa: v.placa,
                modelo: v.modelo,
                tecnicoId: v.tecnicoId || null,
                kmAtual: Number(v.km || 0),
                proximaRevisaoKm: v.revisao ? Number(v.revisao) : null,
              }),
              "Viatura salva.",
            ) && carregar()
          }
        >
          Salvar viatura
        </button>
      </div>
    </section>
  );
}

export default function ResolveOperacao({ abaInicial = "roteiro" }: { abaInicial?: AbaOperacaoResolve }) {
  const [aba, setAba] = useState<AbaOperacaoResolve>(abaInicial);
  const [tecnicos, setTecnicos] = useState<TecnicoResolve[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => setAba(abaInicial), [abaInicial]);
  useEffect(() => {
    resolveEquipe
      .tecnicos()
      .then((r) => setTecnicos(r.tecnicos))
      .catch((e: Error) => setErro(e.message));
  }, []);
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Operação da Resolve</h1>
          <p>Dados gravados no servidor. O app do técnico fica em /resolve/tecnico.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      <div className="op-acoes">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`op-botao ${aba === a.id ? "" : "sec"}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {aba === "roteiro" && <Roteiro tecnicos={tecnicos} />}
      {aba === "planos" && <Planos />}
      {aba === "repasses" && <Repasses tecnicos={tecnicos} />}
      {aba === "financeiro" && <Financeiro />}
      {aba === "avaliacoes" && <Avaliacoes />}
      {aba === "almoxarifado" && <Almoxarifado />}
      {aba === "viaturas" && <Viaturas tecnicos={tecnicos} />}
    </div>
  );
}
