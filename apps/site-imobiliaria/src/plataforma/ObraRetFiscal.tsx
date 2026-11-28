import { type FormEvent, useState } from "react";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataObra, reaisObra, rotaObra } from "./obraRotas";

type Regime = "ret_geral_4pct" | "ret_social_1pct";
type Afetacao = { cnpj: string; regime: Regime; codigoReceita: string; termoOpcaoEm: string | null };
type Apuracao = {
  id: string;
  competencia: string;
  regime: Regime;
  baseCentavos: number;
  quantidadeRecebimentos: number;
  totalCentavos: number;
  tributos: { irpjCentavos: number; csllCentavos: number; pisCentavos: number; cofinsCentavos: number };
  darf: {
    codigoReceita: string;
    cnpj: string;
    periodoApuracao: string;
    vencimento: string;
    valorPrincipalCentavos: number;
    abaixoDoMinimo: boolean;
  };
  lancamentoRazaoId: string | null;
  fundamento: string;
};

const REGIMES: Record<Regime, string> = {
  ret_geral_4pct: "RET geral · 4% (Lei 10.931/2004, art. 4º)",
  ret_social_1pct: "RET interesse social · 1% (art. 4º, § 6º)",
};
const cnpjFormatado = (c: string) =>
  c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c;
const mesAnterior = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** RET da obra: patrimônio de afetação, apuração por competência a partir das receitas recebidas e dados do DARF. */
export function ObraRetFiscal({ obraId }: { obraId: string }) {
  const ret = useCarregar(
    () => rotaObra<{ afetacao: Afetacao | null; apuracoes: Apuracao[] }>(`/api/construtora/obras/${obraId}/ret`),
    [obraId],
  );
  const [aviso, setAviso] = useState<string | null>(null);
  const [cfg, setCfg] = useState<{ cnpj: string; regime: Regime; codigoReceita: string } | null>(null);
  const [competencia, setCompetencia] = useState(mesAnterior());
  if (ret.erro) return <Erro mensagem={ret.erro} tentar={ret.recarregar} />;
  if (!ret.dados) return <Carregando texto="Lendo apurações do RET…" />;
  const af = ret.dados.afetacao;
  const form = cfg ?? {
    cnpj: af?.cnpj ?? "",
    regime: af?.regime ?? "ret_geral_4pct",
    codigoReceita: af?.codigoReceita ?? "4095",
  };
  const executar = async (fazer: () => Promise<unknown>, ok: string) => {
    try {
      await fazer();
      setAviso(ok);
      setCfg(null);
      ret.recarregar();
    } catch (e) {
      setAviso((e as Error).message);
    }
  };
  const salvarAfetacao = (e: FormEvent) => {
    e.preventDefault();
    void executar(
      () => rotaObra(`/api/construtora/obras/${obraId}/ret/afetacao`, { method: "PUT", corpo: form }),
      "Patrimônio de afetação gravado.",
    );
  };
  const apurar = (e: FormEvent) => {
    e.preventDefault();
    void executar(
      () => rotaObra(`/api/construtora/obras/${obraId}/ret/apurar`, { method: "POST", corpo: { competencia } }),
      `RET de ${competencia} apurado e provisão lançada no razão.`,
    );
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Patrimônio de afetação</h2>
        <p className="grupo-ajuda">
          A base do RET é a receita mensal recebida (Lei 10.931/2004, art. 4º), lida dos recebimentos baixados no centro
          de custo da obra. O código de receita do DARF é parametrizável; confira com o contador.
        </p>
        <form className="grupo-form" onSubmit={salvarAfetacao}>
          <label>
            CNPJ do patrimônio de afetação
            <input required value={form.cnpj} onChange={(e) => setCfg({ ...form, cnpj: e.target.value })} />
          </label>
          <label>
            Regime
            <select value={form.regime} onChange={(e) => setCfg({ ...form, regime: e.target.value as Regime })}>
              {Object.entries(REGIMES).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Código de receita do DARF
            <input
              required
              pattern="\d{4}"
              value={form.codigoReceita}
              onChange={(e) => setCfg({ ...form, codigoReceita: e.target.value })}
            />
          </label>
          <button type="submit">Gravar</button>
        </form>
      </div>
      <div className="grupo-cartao">
        <h2>Apurar competência</h2>
        {!af ? (
          <p className="otica-vazio">Grave o patrimônio de afetação para apurar o RET.</p>
        ) : (
          <form className="grupo-form" onSubmit={apurar}>
            <label>
              Competência
              <input type="month" required value={competencia} onChange={(e) => setCompetencia(e.target.value)} />
            </label>
            <button type="submit">Apurar e lançar provisão</button>
          </form>
        )}
        {aviso && <p role="status">{aviso}</p>}
      </div>
      <div className="grupo-cartao">
        <h2>Apurações e DARF</h2>
        {ret.dados.apuracoes.length === 0 ? (
          <p className="otica-vazio">Nenhuma apuração gravada.</p>
        ) : (
          ret.dados.apuracoes.map((a) => (
            <details key={a.id}>
              <summary>
                {a.competencia} · base {reaisObra(a.baseCentavos)} · RET {reaisObra(a.totalCentavos)}
                {a.darf.abaixoDoMinimo ? " · abaixo de R$ 10,00 (soma ao próximo mês)" : ""}
              </summary>
              <dl className="grupo-ajuda">
                <dt>Recebimentos na base</dt>
                <dd>{a.quantidadeRecebimentos}</dd>
                <dt>IRPJ · CSLL · PIS · COFINS</dt>
                <dd>
                  {reaisObra(a.tributos.irpjCentavos)} · {reaisObra(a.tributos.csllCentavos)} ·{" "}
                  {reaisObra(a.tributos.pisCentavos)} · {reaisObra(a.tributos.cofinsCentavos)}
                </dd>
                <dt>DARF</dt>
                <dd>
                  Período de apuração {dataObra(a.darf.periodoApuracao)} · CNPJ {cnpjFormatado(a.darf.cnpj)} · código{" "}
                  {a.darf.codigoReceita} · vencimento {dataObra(a.darf.vencimento)} · valor principal{" "}
                  {reaisObra(a.darf.valorPrincipalCentavos)}
                </dd>
                <dt>Razão do ERP</dt>
                <dd>{a.lancamentoRazaoId ? "Provisão lançada (a pagar)" : "Sem provisão (nada a recolher)"}</dd>
                <dt>Fundamento</dt>
                <dd>{a.fundamento}</dd>
              </dl>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
