import { useRef, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";

type Resultado = Awaited<ReturnType<typeof api.construtora.viabilidade.simular.mutate>>;
const reais = (n: number) => (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PRESETS_SIMULACAO = [
  {
    id: "taruma",
    rotulo: "Residencial Tarumã (Lote R$ 120k · Obra 150m² R$ 262k)",
    terreno: 120000,
    obra: 262248,
    outros: 57695,
    unidades: 1,
    preco: 560000,
    mesesObra: 8,
    inicio: 0,
    mesesRecebimentos: 8,
    despesas: 5,
    taxa: 12,
  },
  {
    id: "tangara2",
    rotulo: "Tangará II (Lote R$ 98k · Obra 154m² R$ 269k)",
    terreno: 98000,
    obra: 269241,
    outros: 59233,
    unidades: 1,
    preco: 510000,
    mesesObra: 9,
    inicio: 0,
    mesesRecebimentos: 9,
    despesas: 5,
    taxa: 12,
  },
  {
    id: "shangrila",
    rotulo: "Jardim Shangri-lá (Lote R$ 145k · Alto Padrão 182m² R$ 396k)",
    terreno: 145000,
    obra: 396760,
    outros: 87287,
    unidades: 1,
    preco: 780000,
    mesesObra: 10,
    inicio: 0,
    mesesRecebimentos: 10,
    despesas: 5,
    taxa: 12,
  },
  {
    id: "gemas",
    rotulo: "Parque das Gemas (Lote R$ 130k · Sobrado 215m² R$ 505k)",
    terreno: 130000,
    obra: 505250,
    outros: 111155,
    unidades: 1,
    preco: 940000,
    mesesObra: 12,
    inicio: 0,
    mesesRecebimentos: 12,
    despesas: 5,
    taxa: 12,
  },
];

export function ViabilidadeConstrutora() {
  const revisao = useRef(0);
  const ambiente = useAmbiente();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const [valores, setValores] = useState({
    terreno: PRESETS_SIMULACAO[0]!.terreno,
    obra: PRESETS_SIMULACAO[0]!.obra,
    outros: PRESETS_SIMULACAO[0]!.outros,
    unidades: PRESETS_SIMULACAO[0]!.unidades,
    preco: PRESETS_SIMULACAO[0]!.preco,
    mesesObra: PRESETS_SIMULACAO[0]!.mesesObra,
    inicio: PRESETS_SIMULACAO[0]!.inicio,
    mesesRecebimentos: PRESETS_SIMULACAO[0]!.mesesRecebimentos,
    despesas: PRESETS_SIMULACAO[0]!.despesas,
    taxa: PRESETS_SIMULACAO[0]!.taxa,
  });

  const aplicarPreset = (id: string) => {
    const p = PRESETS_SIMULACAO.find((item) => item.id === id);
    if (!p) return;
    setValores({
      terreno: p.terreno,
      obra: p.obra,
      outros: p.outros,
      unidades: p.unidades,
      preco: p.preco,
      mesesObra: p.mesesObra,
      inicio: p.inicio,
      mesesRecebimentos: p.mesesRecebimentos,
      despesas: p.despesas,
      taxa: p.taxa,
    });
    setResultado(null);
    setErro("");
  };

  if (!temPermissao(ambiente, "construtora.orcar")) return null;

  return (
    <details className="grupo-cartao">
      <summary>Simular cenários de um empreendimento</summary>
      <p>
        Premissas oficiais de terreno, obra SINAPI Caixa MT, preços e recebimentos de Tangará da Serra. A simulação
        projeta fluxos de caixa e valor presente líquido com base nas diretrizes financeiras da construtora.
      </p>

      {/* Seletor Rápido de Presets */}
      <div style={{ marginBottom: "16px" }}>
        <span style={{ fontSize: "12px", fontWeight: "600", color: "#475569", display: "block", marginBottom: "6px" }}>
          Carregar Premissas Reais de Tangará da Serra (Preenchimento Rápido):
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {PRESETS_SIMULACAO.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => aplicarPreset(p.id)}
              style={{
                fontSize: "12px",
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                cursor: "pointer",
              }}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      </div>

      <form
        className="ict-viabilidade-form"
        onChange={() => {
          revisao.current++;
          setResultado(null);
          setErro("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const n = (k: string) => Number(f.get(k));
          const centavos = (k: string) => Math.round(n(k) * 100);
          const versao = revisao.current;
          setOcupado(true);
          setResultado(null);
          setErro("");
          void api.construtora.viabilidade.simular
            .mutate({
              terrenoCentavos: centavos("terreno"),
              obraCentavos: centavos("obra"),
              outrosCentavos: centavos("outros"),
              unidades: n("unidades"),
              precoUnidadeCentavos: centavos("preco"),
              mesesObra: n("mesesObra"),
              inicioRecebimentos: n("inicio"),
              mesesRecebimentos: n("mesesRecebimentos"),
              despesasVendaPercentual: n("despesas"),
              taxaDescontoAnual: n("taxa"),
            })
            .then((r) => {
              if (revisao.current === versao) setResultado(r);
            })
            .catch((e) => {
              if (revisao.current === versao) setErro(mensagemErro(e));
            })
            .finally(() => setOcupado(false));
        }}
      >
        <label>
          Terreno (R$)
          <input
            type="number"
            name="terreno"
            min={0}
            max={10000000000}
            step={0.01}
            required
            value={valores.terreno}
            onChange={(e) => setValores((prev) => ({ ...prev, terreno: Number(e.target.value) }))}
          />
        </label>

        <label>
          Construção (R$)
          <input
            type="number"
            name="obra"
            min={0}
            max={10000000000}
            step={0.01}
            required
            value={valores.obra}
            onChange={(e) => setValores((prev) => ({ ...prev, obra: Number(e.target.value) }))}
          />
        </label>

        <label>
          Outros custos totais (R$)
          <input
            type="number"
            name="outros"
            min={0}
            max={10000000000}
            step={0.01}
            required
            value={valores.outros}
            onChange={(e) => setValores((prev) => ({ ...prev, outros: Number(e.target.value) }))}
          />
        </label>

        <label>
          Quantidade de unidades
          <input
            type="number"
            name="unidades"
            min={1}
            max={10000}
            step={1}
            required
            value={valores.unidades}
            onChange={(e) => setValores((prev) => ({ ...prev, unidades: Number(e.target.value) }))}
          />
        </label>

        <label>
          Preço previsto por unidade (R$)
          <input
            type="number"
            name="preco"
            min={0.01}
            max={10000000000}
            step={0.01}
            required
            value={valores.preco}
            onChange={(e) => setValores((prev) => ({ ...prev, preco: Number(e.target.value) }))}
          />
        </label>

        <label>
          Duração da obra (meses)
          <input
            type="number"
            name="mesesObra"
            min={1}
            max={120}
            step={1}
            required
            value={valores.mesesObra}
            onChange={(e) => setValores((prev) => ({ ...prev, mesesObra: Number(e.target.value) }))}
          />
        </label>

        <label>
          Primeiro mês de recebimento (0 = início)
          <input
            type="number"
            name="inicio"
            min={0}
            max={120}
            step={1}
            required
            value={valores.inicio}
            onChange={(e) => setValores((prev) => ({ ...prev, inicio: Number(e.target.value) }))}
          />
        </label>

        <label>
          Meses de recebimento
          <input
            type="number"
            name="mesesRecebimentos"
            min={1}
            max={120}
            step={1}
            required
            value={valores.mesesRecebimentos}
            onChange={(e) => setValores((prev) => ({ ...prev, mesesRecebimentos: Number(e.target.value) }))}
          />
        </label>

        <label>
          Despesas sobre vendas (%)
          <input
            type="number"
            name="despesas"
            min={0}
            max={50}
            step={0.01}
            required
            value={valores.despesas}
            onChange={(e) => setValores((prev) => ({ ...prev, despesas: Number(e.target.value) }))}
          />
        </label>

        <label>
          Taxa de desconto anual (%)
          <input
            type="number"
            name="taxa"
            min={0}
            max={100}
            step={0.01}
            required
            value={valores.taxa}
            onChange={(e) => setValores((prev) => ({ ...prev, taxa: Number(e.target.value) }))}
          />
        </label>

        <button type="submit" className="plat-botao" disabled={ocupado}>
          Calcular cenários
        </button>
      </form>

      {erro && <p role="alert">{erro}</p>}

      {resultado && (
        <>
          <p>{resultado.aviso}</p>
          <div className="ict-tabela">
            <table>
              <caption>Cenários hipotéticos pelas premissas informadas</caption>
              <thead>
                <tr>
                  <th>Cenário</th>
                  <th>Receita</th>
                  <th>Custo</th>
                  <th>Resultado</th>
                  <th>Valor presente líquido</th>
                  <th>Capital necessário</th>
                </tr>
              </thead>
              <tbody>
                {resultado.cenarios.map((c) => (
                  <tr key={c.nome}>
                    <th scope="row">{c.nome}</th>
                    <td>{reais(c.receitaCentavos)}</td>
                    <td>{reais(c.custoCentavos)}</td>
                    <td>{reais(c.resultadoCentavos)}</td>
                    <td>{reais(c.vplCentavos)}</td>
                    <td>{reais(c.capitalNecessarioCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {resultado.cenarios.map((c) => (
            <details key={c.nome}>
              <summary>Fluxo mensal · {c.nome}</summary>
              <p>
                Retorno do caixa:{" "}
                {c.retornoCaixaMes === null
                  ? "não ocorre após saldo negativo no horizonte calculado"
                  : `mês ${c.retornoCaixaMes}`}
                .
              </p>
              <div className="ict-tabela">
                <table>
                  <thead>
                    <tr>
                      <th>Mês</th>
                      <th>Recebimentos</th>
                      <th>Desembolsos</th>
                      <th>Saldo acumulado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.fluxo.map((m) => (
                      <tr key={m.mes}>
                        <td>{m.mes}</td>
                        <td>{reais(m.recebimentosCentavos)}</td>
                        <td>{reais(m.desembolsosCentavos)}</td>
                        <td>{reais(m.acumuladoCentavos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </>
      )}
    </details>
  );
}
