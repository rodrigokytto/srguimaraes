import { type FormEvent, useState } from "react";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataObra, reaisObra, rotaObra } from "./obraRotas";

type Titulo = {
  id: string;
  tipo: "pagar" | "receber";
  descricao: string;
  categoria: string;
  valorCentavos: number;
  vencimento: string;
  status: "pendente" | "pago" | "cancelado";
  dataPagamento: string | null;
  contraparteNome: string | null;
  origem: string;
};
type Ponto = { data: string; previstoCentavos: number; realizadoCentavos: number | null };
type FinanceiroObra = {
  centroCustoId: string;
  resumo: {
    orcadoCentavos: number;
    pagoCentavos: number;
    aPagarCentavos: number;
    recebidoCentavos: number;
    aReceberCentavos: number;
    saldoOrcamentoCentavos: number;
    avancoFisicoPct: number;
    avancoPrevistoPct: number;
    avancoFinanceiroPct: number | null;
  };
  curvaS: Ponto[];
  titulos: Titulo[];
  avisos: string[];
};

const pct = (v: number | null) => (v === null ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`);

/** Curva S financeira: previsto do cronograma gravado × despesas pagas no centro de custo da obra (razão do ERP). */
function CurvaFinanceira({ pontos }: { pontos: Ponto[] }) {
  if (pontos.length < 2)
    return <p className="otica-vazio">Curva S indisponível: defina o cronograma e aprove o orçamento da obra.</p>;
  const L = 640;
  const A = 220;
  const m = { e: 64, d: 16, t: 14, b: 30 };
  const max = Math.max(1, ...pontos.map((p) => Math.max(p.previstoCentavos, p.realizadoCentavos ?? 0)));
  const t0 = Date.parse(pontos[0]!.data);
  const t1 = Date.parse(pontos.at(-1)!.data);
  const x = (d: string) => m.e + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (L - m.e - m.d);
  const y = (v: number) => A - m.b - (v / max) * (A - m.b - m.t);
  const caminho = (campo: "previstoCentavos" | "realizadoCentavos") =>
    pontos
      .filter((p) => p[campo] !== null)
      .map((p, i) => `${i ? "L" : "M"}${x(p.data).toFixed(1)},${y(p[campo] ?? 0).toFixed(1)}`)
      .join(" ");
  return (
    <figure className="obra-curva">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label="Curva S financeira: previsto do cronograma e pago no razão">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={m.e} x2={L - m.d} y1={y(max * f)} y2={y(max * f)} className="grade" />
            <text x={m.e - 6} y={y(max * f) + 4} textAnchor="end" className="eixo">
              {Math.round((max * f) / 100_000).toLocaleString("pt-BR")} mil
            </text>
          </g>
        ))}
        <text x={m.e} y={A - 8} className="eixo">
          {dataObra(pontos[0]!.data)}
        </text>
        <text x={L - m.d} y={A - 8} textAnchor="end" className="eixo">
          {dataObra(pontos.at(-1)!.data)}
        </text>
        <path d={caminho("previstoCentavos")} className="previsto" />
        <path d={caminho("realizadoCentavos")} className="custo" />
      </svg>
      <figcaption className="grupo-ajuda obra-legenda">
        <span className="linha previsto" aria-hidden="true" /> previsto (cronograma × orçamento) ·{" "}
        <span className="linha custo" aria-hidden="true" /> pago no razão do ERP (centro de custo da obra)
      </figcaption>
    </figure>
  );
}

export function ObraFinanceiroRazao({ obraId }: { obraId: string }) {
  const f = useCarregar(() => rotaObra<FinanceiroObra>(`/api/construtora/obras/${obraId}/financeiro`), [obraId]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [form, setForm] = useState({
    tipo: "pagar" as "pagar" | "receber",
    descricao: "",
    valor: "",
    vencimento: "",
    contraparteNome: "",
  });
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const valorCentavos = Math.round(Number(form.valor.replace(/\./g, "").replace(",", ".")) * 100);
    try {
      await rotaObra(`/api/construtora/obras/${obraId}/titulos`, {
        method: "POST",
        corpo: {
          tipo: form.tipo,
          descricao: form.descricao,
          valorCentavos,
          vencimento: form.vencimento,
          contraparteNome: form.contraparteNome || undefined,
        },
      });
      setAviso("Título lançado no razão do ERP com o centro de custo da obra.");
      setForm({ ...form, descricao: "", valor: "", contraparteNome: "" });
      f.recarregar();
    } catch (erro) {
      setAviso((erro as Error).message);
    }
  };
  const baixar = async (id: string) => {
    try {
      await rotaObra(`/api/construtora/obras/${obraId}/titulos/${id}/baixar`, { method: "POST", corpo: {} });
      setAviso("Baixa registrada no razão.");
      f.recarregar();
    } catch (erro) {
      setAviso((erro as Error).message);
    }
  };
  if (f.erro) return <Erro mensagem={f.erro} tentar={f.recarregar} />;
  if (!f.dados) return <Carregando texto="Lendo o razão da obra…" />;
  const r = f.dados.resumo;
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Pagar e receber da obra</h2>
        <p className="grupo-ajuda">
          Lançamentos do razão do ERP no centro de custo <code>{f.dados.centroCustoId}</code>.
        </p>
        {f.dados.avisos.map((a) => (
          <p key={a} className="grupo-aviso" role="note">
            {a}
          </p>
        ))}
        <div className="plat-numeros obra-numeros">
          <div className="plat-numero">
            <span>Orçado</span>
            <strong>{reaisObra(r.orcadoCentavos)}</strong>
          </div>
          <div className="plat-numero">
            <span>Pago</span>
            <strong>{reaisObra(r.pagoCentavos)}</strong>
          </div>
          <div className="plat-numero">
            <span>A pagar</span>
            <strong>{reaisObra(r.aPagarCentavos)}</strong>
          </div>
          <div className="plat-numero">
            <span>Recebido</span>
            <strong>{reaisObra(r.recebidoCentavos)}</strong>
          </div>
          <div className="plat-numero">
            <span>A receber</span>
            <strong>{reaisObra(r.aReceberCentavos)}</strong>
          </div>
          <div className="plat-numero" title="Pago no razão sobre o orçamento aprovado">
            <span>Avanço financeiro</span>
            <strong>{pct(r.avancoFinanceiroPct)}</strong>
          </div>
          <div className="plat-numero" title="Medições aprovadas sobre o orçamento">
            <span>Avanço físico</span>
            <strong>{pct(r.avancoFisicoPct)}</strong>
          </div>
        </div>
        <CurvaFinanceira pontos={f.dados.curvaS} />
      </div>
      <div className="grupo-cartao">
        <h2>Novo título</h2>
        <form onSubmit={(e) => void salvar(e)} className="grupo-form">
          <label>
            Tipo
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as "pagar" })}>
              <option value="pagar">A pagar</option>
              <option value="receber">A receber</option>
            </select>
          </label>
          <label>
            Descrição
            <input
              required
              minLength={2}
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            />
          </label>
          <label>
            Valor (R$)
            <input
              required
              inputMode="decimal"
              value={form.valor}
              onChange={(e) => setForm({ ...form, valor: e.target.value })}
            />
          </label>
          <label>
            Vencimento
            <input
              required
              type="date"
              value={form.vencimento}
              onChange={(e) => setForm({ ...form, vencimento: e.target.value })}
            />
          </label>
          <label>
            Fornecedor ou cliente
            <input
              value={form.contraparteNome}
              onChange={(e) => setForm({ ...form, contraparteNome: e.target.value })}
            />
          </label>
          <button type="submit">Lançar no razão</button>
        </form>
        {aviso && <p role="status">{aviso}</p>}
      </div>
      <div className="grupo-cartao">
        <h2>Títulos da obra</h2>
        {f.dados.titulos.length === 0 ? (
          <p className="otica-vazio">Nenhum título no centro de custo desta obra.</p>
        ) : (
          <div className="otica-tabela-rolagem">
            <table className="otica-tabela">
              <caption className="so-leitor">Títulos da obra</caption>
              <thead>
                <tr>
                  <th scope="col">Vencimento</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Descrição</th>
                  <th scope="col">Valor</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Ação</th>
                </tr>
              </thead>
              <tbody>
                {f.dados.titulos.map((t) => (
                  <tr key={t.id}>
                    <td>{dataObra(t.vencimento)}</td>
                    <td>{t.tipo === "pagar" ? "Pagar" : "Receber"}</td>
                    <td>{t.descricao}</td>
                    <td className="num">{reaisObra(t.valorCentavos)}</td>
                    <td>{t.status === "pago" ? `Baixado em ${dataObra(t.dataPagamento)}` : t.status}</td>
                    <td>
                      {t.status === "pendente" && (
                        <button type="button" onClick={() => void baixar(t.id)}>
                          Baixar hoje
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
