/**
 * Assistente de condomínio (E11) para imóveis administrados: unidades com fração ideal, despesas gravadas, rateio
 * que fecha no centavo, edital de assembleia (IA conferida ou regra) e boletos pelo Asaas.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "../operacao/api";
import { centavos, EscolhaImovel, numeroBr, useAviso } from "./comum";

interface Unidade {
  id: string;
  identificacao: string;
  fracaoIdeal: number;
  responsavelNome: string;
}
interface Condominio {
  id: string;
  nome: string;
  imovelCodigo: string;
  unidades: Unidade[];
}
interface Despesa {
  id: string;
  competencia: string;
  descricao: string;
  categoria: string;
  valorCentavos: number;
  rateio: string;
}
interface Boleto {
  id: string;
  competencia: string;
  unidadeId: string;
  valorCentavos: number;
  vencimento: string;
  faturaUrl: string;
  status: string;
}
interface Pauta {
  id: string;
  dataAssembleia: string;
  texto: string;
  origem: "ia" | "regra";
  aviso: string | null;
}
interface Detalhe {
  condominio: Condominio;
  despesas: Despesa[];
  boletos: Boleto[];
  pautas: Pauta[];
}
interface Rateio {
  totalCentavos: number;
  unidades: { unidadeId: string; identificacao: string; fracaoIdeal: number; valorCentavos: number }[];
}
const mesAtual = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Cuiaba" }).slice(0, 7);

export default function CondominioAssistente() {
  const { setAviso, caixa } = useAviso();
  const [lista, setLista] = useState<Condominio[]>([]);
  const [cfg, setCfg] = useState({ cobranca: false, redacaoIa: false });
  const [novo, setNovo] = useState({ nome: "", imovelCodigo: "", unidades: "" });
  const [atual, setAtual] = useState<Detalhe | null>(null);
  const [comp, setComp] = useState(mesAtual());
  const [rateio, setRateio] = useState<Rateio | null>(null);
  const [desp, setDesp] = useState({ descricao: "", categoria: "ordinaria", valor: "", rateio: "fracao" });
  const [assembleia, setAssembleia] = useState({ data: "", extras: "" });
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [vencimento, setVencimento] = useState("");

  const carregarLista = useCallback(async () => {
    const r = await chamar<{ condominios: Condominio[]; cobranca: boolean; redacaoIa: boolean }>(
      "/api/imobiliaria/condominios",
    );
    if (r.ok) {
      setLista(r.dados.condominios);
      setCfg({ cobranca: r.dados.cobranca, redacaoIa: r.dados.redacaoIa });
    } else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregarLista();
  }, [carregarLista]);
  const abrir = useCallback(
    async (id: string) => {
      const r = await chamar<Detalhe>(`/api/imobiliaria/condominios/${id}`);
      if (r.ok) setAtual(r.dados);
      else setAviso({ tipo: "erro", texto: r.erro });
    },
    [setAviso],
  );
  useEffect(() => {
    if (!atual) return;
    chamar<{ rateio: Rateio }>(`/api/imobiliaria/condominios/${atual.condominio.id}/rateio?competencia=${comp}`).then(
      (r) => setRateio(r.ok ? r.dados.rateio : null),
    );
  }, [atual, comp]);

  /** Uma unidade por linha: "101; 1; Nome do responsável". */
  const unidadesDoTexto = () =>
    novo.unidades
      .split("\n")
      .map((l) => l.split(";").map((x) => x.trim()))
      .filter((p) => p.length >= 3 && p[0])
      .map(([identificacao, fracao, responsavelNome]) => ({
        identificacao,
        fracaoIdeal: numeroBr(fracao ?? "") ?? 0,
        responsavelNome,
      }));

  const nomeUnidade = (id: string) => atual?.condominio.unidades.find((u) => u.id === id)?.identificacao ?? id;

  return (
    <section className="op-cartao">
      <h2>Assistente de condomínio</h2>
      <div className="op-aviso info">
        Boletos pelo Asaas: {cfg.cobranca ? "ligado" : "não configurado (ASAAS_API_KEY)"} · Edital:{" "}
        {cfg.redacaoIa ? "redigido pelo Cérebro e conferido" : "por regra (IA não configurada)"}.
      </div>
      {caixa}
      <div className="op-form">
        <label>
          Nome do condomínio
          <input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
        </label>
        <EscolhaImovel valor={novo.imovelCodigo} aoMudar={(c) => setNovo({ ...novo, imovelCodigo: c })} />
        <label className="op-inteiro">
          Unidades (uma por linha: identificação; fração ideal; responsável)
          <textarea value={novo.unidades} onChange={(e) => setNovo({ ...novo, unidades: e.target.value })} />
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          disabled={novo.nome.trim().length < 3 || !novo.imovelCodigo}
          onClick={async () => {
            const r = await chamar("/api/imobiliaria/condominios", {
              corpo: { nome: novo.nome, imovelCodigo: novo.imovelCodigo, unidades: unidadesDoTexto() },
            });
            if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
            setAviso({ tipo: "ok", texto: "Condomínio cadastrado." });
            setNovo({ nome: "", imovelCodigo: "", unidades: "" });
            carregarLista();
          }}
        >
          Cadastrar condomínio
        </button>
      </div>
      {lista.length === 0 && <div className="op-vazio">Nenhum condomínio administrado cadastrado.</div>}
      <div className="op-acoes">
        {lista.map((c) => (
          <button key={c.id} type="button" className="op-botao sec" onClick={() => abrir(c.id)}>
            {c.nome} ({c.unidades.length} unidades)
          </button>
        ))}
      </div>

      {atual && (
        <div className="op-cartao">
          <h2>
            {atual.condominio.nome} · imóvel {atual.condominio.imovelCodigo}
          </h2>
          <div className="op-form">
            <label>
              Competência
              <input type="month" value={comp} onChange={(e) => setComp(e.target.value)} />
            </label>
          </div>
          <h3>Despesa da competência</h3>
          <div className="op-form">
            <label>
              Descrição
              <input value={desp.descricao} onChange={(e) => setDesp({ ...desp, descricao: e.target.value })} />
            </label>
            <label>
              Categoria
              <select value={desp.categoria} onChange={(e) => setDesp({ ...desp, categoria: e.target.value })}>
                <option value="ordinaria">Ordinária</option>
                <option value="extraordinaria">Extraordinária</option>
                <option value="fundo_reserva">Fundo de reserva</option>
              </select>
            </label>
            <label>
              Valor (R$)
              <input value={desp.valor} onChange={(e) => setDesp({ ...desp, valor: e.target.value })} />
            </label>
            <label>
              Rateio
              <select value={desp.rateio} onChange={(e) => setDesp({ ...desp, rateio: e.target.value })}>
                <option value="fracao">Por fração ideal</option>
                <option value="igual">Partes iguais</option>
              </select>
            </label>
          </div>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              onClick={async () => {
                const v = numeroBr(desp.valor);
                if (!v) return setAviso({ tipo: "erro", texto: "Informe o valor." });
                const r = await chamar(`/api/imobiliaria/condominios/${atual.condominio.id}/despesas`, {
                  corpo: {
                    competencia: comp,
                    descricao: desp.descricao,
                    categoria: desp.categoria,
                    valorCentavos: Math.round(v * 100),
                    rateio: desp.rateio,
                  },
                });
                if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
                setDesp({ ...desp, descricao: "", valor: "" });
                abrir(atual.condominio.id);
              }}
            >
              Gravar despesa
            </button>
          </div>
          <ul>
            {atual.despesas
              .filter((d) => d.competencia === comp)
              .map((d) => (
                <li key={d.id}>
                  {d.descricao} · {d.categoria.replace(/_/g, " ")} · {centavos(d.valorCentavos)} ·{" "}
                  {d.rateio === "igual" ? "partes iguais" : "fração ideal"}
                </li>
              ))}
          </ul>

          <h3>Rateio de {comp.split("-").reverse().join("/")}</h3>
          {rateio && rateio.totalCentavos > 0 ? (
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Unidade</th>
                  <th className="op-num">Fração</th>
                  <th className="op-num">Valor</th>
                  <th>CPF/CNPJ do responsável (vai só ao Asaas)</th>
                </tr>
              </thead>
              <tbody>
                {rateio.unidades.map((u) => (
                  <tr key={u.unidadeId}>
                    <td>{u.identificacao}</td>
                    <td className="op-num">{u.fracaoIdeal}</td>
                    <td className="op-num">{centavos(u.valorCentavos)}</td>
                    <td>
                      <input
                        autoComplete="off"
                        value={docs[u.unidadeId] ?? ""}
                        onChange={(e) => setDocs({ ...docs, [u.unidadeId]: e.target.value })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th />
                  <th className="op-num">{centavos(rateio.totalCentavos)}</th>
                  <th />
                </tr>
              </tfoot>
            </table>
          ) : (
            <div className="op-vazio">Sem despesas gravadas na competência.</div>
          )}
          <div className="op-acoes">
            <label>
              Vencimento <input type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
            </label>
            <button
              type="button"
              className="op-botao"
              disabled={!vencimento || !rateio?.totalCentavos}
              onClick={async () => {
                const pagadores = Object.entries(docs)
                  .filter(([, v]) => v.trim())
                  .map(([unidadeId, cpfCnpj]) => ({ unidadeId, cpfCnpj }));
                const r = await chamar<{ boletos: Boleto[]; falhas: { unidadeId: string; erro: string }[] }>(
                  `/api/imobiliaria/condominios/${atual.condominio.id}/boletos`,
                  { corpo: { competencia: comp, vencimento, pagadores } },
                );
                if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
                setDocs({});
                setAviso({
                  tipo: r.dados.falhas.length ? "info" : "ok",
                  texto: `${r.dados.boletos.length} boleto(s) no Asaas.${r.dados.falhas.length ? ` Falhas: ${r.dados.falhas.map((f) => `${nomeUnidade(f.unidadeId)} (${f.erro})`).join("; ")}` : ""}`,
                });
                abrir(atual.condominio.id);
              }}
            >
              Emitir boletos no Asaas
            </button>
          </div>
          <ul>
            {atual.boletos.map((b) => (
              <li key={b.id}>
                {nomeUnidade(b.unidadeId)} · {b.competencia} · {centavos(b.valorCentavos)} · vence{" "}
                {b.vencimento.split("-").reverse().join("/")} · {b.status}{" "}
                {b.faturaUrl && (
                  <a href={b.faturaUrl} target="_blank" rel="noreferrer">
                    boleto
                  </a>
                )}
              </li>
            ))}
          </ul>

          <h3>Assembleia</h3>
          <div className="op-form">
            <label>
              Data da assembleia
              <input
                type="date"
                value={assembleia.data}
                onChange={(e) => setAssembleia({ ...assembleia, data: e.target.value })}
              />
            </label>
            <label className="op-inteiro">
              Assuntos extras (um por linha)
              <textarea
                value={assembleia.extras}
                onChange={(e) => setAssembleia({ ...assembleia, extras: e.target.value })}
              />
            </label>
          </div>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={!assembleia.data}
              onClick={async () => {
                const r = await chamar(`/api/imobiliaria/condominios/${atual.condominio.id}/pauta`, {
                  corpo: {
                    competencia: comp,
                    dataAssembleia: assembleia.data,
                    assuntosExtras: assembleia.extras
                      .split("\n")
                      .map((x) => x.trim())
                      .filter((x) => x.length >= 3),
                  },
                });
                if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
                abrir(atual.condominio.id);
              }}
            >
              Gerar pauta e edital
            </button>
          </div>
          {atual.pautas.map((p) => (
            <div key={p.id} className="op-cartao">
              <p>
                <span className="op-selo">{p.origem === "ia" ? "Redigido pela IA (conferido)" : "Regra"}</span>{" "}
                {p.dataAssembleia.split("-").reverse().join("/")} {p.aviso && <small>· {p.aviso}</small>}
              </p>
              <pre style={{ whiteSpace: "pre-wrap" }}>{p.texto}</pre>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
