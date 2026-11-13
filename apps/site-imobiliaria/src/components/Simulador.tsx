import { useEffect, useId, useState } from "react";
import { api, type Entradas, MODO_ESTATICO, mensagemErro, type Saidas } from "../lib/api";
import { reais } from "../lib/formato";
import { useSite } from "../lib/marca";
import { SimuladorMultiBancos } from "./SimuladorMultiBancos";

type Resultado = Saidas["publico"]["simularFinanciamento"];

/** Simulação SAC/Price com a taxa de referência da imobiliária; tudo editável. */
export function Simulador({
  valorInicial,
  compacto = false,
  aoSimular,
}: {
  valorInicial?: number;
  compacto?: boolean;
  aoSimular?: (r: Resultado | null, valor: number, entrada?: Entradas["publico"]["simularFinanciamento"]) => void;
}) {
  const prefixo = useId();
  const site = useSite();
  const cfg = site.financiamento;
  const [valor, setValor] = useState(valorInicial ?? 400_000);
  const [entradaPct, setEntradaPct] = useState(Math.max(cfg.entradaMinimaPct, 20));
  const [anos, setAnos] = useState(Math.min(30, Math.floor(cfg.prazoMaximoMeses / 12)));
  const [taxa, setTaxa] = useState(cfg.taxaReferenciaAnual);
  const [sistema, setSistema] = useState<"sac" | "price">("sac");
  const [renda, setRenda] = useState<number | "">("");
  const [calculo, setCalculo] = useState<{ chave: string; resultado: Resultado; em: string } | null>(null);
  const chave = JSON.stringify([valor, entradaPct, anos, taxa, sistema, renda]);
  const r = calculo?.chave === chave ? calculo.resultado : null;
  const [referencias, setReferencias] = useState<Saidas["publico"]["referenciasFinanciamento"] | null>(null);
  const [erroReferencia, setErroReferencia] = useState<string | null>(null);
  const [instituicao, setInstituicao] = useState("");
  const [modoVisualizacao, setModoVisualizacao] = useState<"multibancos" | "padrao">("multibancos");
  useEffect(() => {
    if (MODO_ESTATICO) {
      setErroReferencia(
        "Referência pública disponível na plataforma conectada; a taxa abaixo é informada para simulação.",
      );
      return;
    }
    let vivo = true;
    api.imobiliaria.publico.referenciasFinanciamento
      .query()
      .then((d) => {
        if (vivo) setReferencias(d);
      })
      .catch((e) => {
        if (vivo) setErroReferencia(mensagemErro(e));
      });
    return () => {
      vivo = false;
    };
  }, []);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    setErro(null);
    aoSimular?.(null, valor);
    const entrada = {
      valorImovel: valor,
      entrada: (valor * entradaPct) / 100,
      prazoMeses: anos * 12,
      taxaAnual: taxa,
      sistema,
      rendaMensal: renda || undefined,
    };
    const t = setTimeout(() => {
      api.imobiliaria.publico.simularFinanciamento
        .mutate(entrada)
        .then((res) => {
          if (!vivo) return;
          setCalculo({ chave, resultado: res, em: new Date().toISOString() });
          setErro(null);
          aoSimular?.(res, valor, entrada);
        })
        .catch((e) => vivo && setErro(mensagemErro(e)));
    }, 200);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor, entradaPct, anos, taxa, sistema, renda, chave, aoSimular]);

  const maiorSaldo = r?.saldoPorAno.length ? r.valorFinanciado : 1;

  if (modoVisualizacao === "multibancos") {
    return (
      <div className="simulador-container" style={{ margin: "16px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#334155" }}>
            🏦 Modo Comparador Multi-Bancos (Fintech)
          </span>
          <button
            type="button"
            onClick={() => setModoVisualizacao("padrao")}
            style={{
              fontSize: "0.8125rem",
              color: "#4F46E5",
              background: "#EEF2FF",
              border: "1px solid #C7D2FE",
              borderRadius: "6px",
              padding: "4px 10px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Ver simulação detalhada em gráfico
          </button>
        </div>
        <SimuladorMultiBancos valorInicial={valorInicial} compacto={compacto} />
      </div>
    );
  }

  return (
    <div className={`simulador ${compacto ? "compacto" : ""}`}>
      <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", marginBottom: "10px" }}>
        <button
          type="button"
          onClick={() => setModoVisualizacao("multibancos")}
          style={{
            fontSize: "0.8125rem",
            color: "#059669",
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            borderRadius: "6px",
            padding: "4px 10px",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          ✨ Comparar Caixa, Itaú, Bradesco, Santander, BB e Inter
        </button>
      </div>
      <div className="simulador-campos">
        {referencias ? (
          <div className="campo">
            <label htmlFor={`${prefixo}-referencia`}>Referência pública de juros</label>
            <select
              id={`${prefixo}-referencia`}
              value={instituicao}
              onChange={(e) => {
                setInstituicao(e.target.value);
                const banco = referencias.instituicoes.find((b) => b.cnpjBase === e.target.value);
                if (banco) setTaxa(banco.taxaAnual);
              }}
            >
              <option value="">Taxa informada para este cenário</option>
              {referencias.instituicoes
                .filter((b) => b.taxaAnual <= 40)
                .map((b) => (
                  <option key={b.cnpjBase} value={b.cnpjBase}>
                    {b.instituicao} · {b.taxaAnual.toLocaleString("pt-BR")}% a.a.
                  </option>
                ))}
            </select>
            <small>
              {referencias.descricao} · período {referencias.inicio} a {referencias.fim} · consultado em{" "}
              {new Date(referencias.consultadaEm).toLocaleString("pt-BR")}.{" "}
              <a href={referencias.fonte} target="_blank" rel="noreferrer">
                Fonte: Banco Central
              </a>
              . {referencias.aviso}
            </small>
          </div>
        ) : (
          <p role="status">{erroReferencia ?? "Consultando referência pública de juros…"}</p>
        )}
        {!instituicao && (
          <small>
            A taxa inicial é um exemplo da configuração da imobiliária. Ajuste para seu cenário; ela não representa uma
            oferta vigente.
          </small>
        )}

        {!compacto && (
          <div className="campo">
            <label htmlFor={`${prefixo}-sim-valor`}>Valor do imóvel</label>
            <input
              id={`${prefixo}-sim-valor`}
              type="number"
              min={20000}
              step={5000}
              value={valor}
              onChange={(e) => setValor(Number(e.target.value) || 0)}
            />
          </div>
        )}
        <div className="campo">
          <label htmlFor={`${prefixo}-sim-entrada`}>
            Entrada: <strong>{entradaPct}%</strong> ({reais((valor * entradaPct) / 100)})
          </label>
          <input
            id={`${prefixo}-sim-entrada`}
            type="range"
            min={5}
            max={90}
            step={5}
            value={entradaPct}
            onChange={(e) => setEntradaPct(Number(e.target.value))}
          />
        </div>
        <div className="campo">
          <label htmlFor={`${prefixo}-sim-prazo`}>
            Prazo: <strong>{anos} anos</strong>
          </label>
          <input
            id={`${prefixo}-sim-prazo`}
            type="range"
            min={5}
            max={Math.floor(cfg.prazoMaximoMeses / 12)}
            step={1}
            value={anos}
            onChange={(e) => setAnos(Number(e.target.value))}
          />
        </div>
        <div className="campos-dupla">
          <div className="campo">
            <label htmlFor={`${prefixo}-sim-taxa`}>Juros ao ano (%)</label>
            <input
              id={`${prefixo}-sim-taxa`}
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={taxa}
              onChange={(e) => {
                setTaxa(Number(e.target.value) || 0);
                setInstituicao("");
              }}
            />
          </div>
          <div className="campo">
            <label htmlFor={`${prefixo}-sim-renda`}>Renda familiar (opcional)</label>
            <input
              id={`${prefixo}-sim-renda`}
              type="number"
              min={0}
              step={500}
              placeholder="R$ por mês"
              value={renda}
              onChange={(e) => setRenda(e.target.value ? Number(e.target.value) : "")}
            />
          </div>
        </div>
        <fieldset className="alternar simulador-sistemas">
          <legend>Sistema de amortização</legend>
          <label className={sistema === "sac" ? "ativo" : ""}>
            <input
              type="radio"
              name={`${prefixo}-sistema`}
              checked={sistema === "sac"}
              onChange={() => setSistema("sac")}
            />{" "}
            SAC: parcela cai com o tempo
          </label>
          <label className={sistema === "price" ? "ativo" : ""}>
            <input
              type="radio"
              name={`${prefixo}-sistema`}
              checked={sistema === "price"}
              onChange={() => setSistema("price")}
            />{" "}
            Price: parcela fixa
          </label>
        </fieldset>
      </div>

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      {!r && !erro && <p role="status">Recalculando o cenário…</p>}
      {r && !erro && (
        <div className="simulador-resultado" aria-live="polite">
          <p className="sim-parcela">
            <span>{sistema === "sac" ? "Primeira parcela" : "Parcela"}</span>
            <strong>{reais(r.primeiraParcela, true)}</strong>
          </p>
          <dl className="sim-numeros">
            {sistema === "sac" && (
              <div>
                <dt>Última parcela</dt>
                <dd>{reais(r.ultimaParcela, true)}</dd>
              </div>
            )}
            <div>
              <dt>Valor financiado</dt>
              <dd>{reais(r.valorFinanciado)}</dd>
            </div>
            <div>
              <dt>Renda mínima sugerida</dt>
              <dd>{reais(r.rendaMinima)}</dd>
            </div>
            <div>
              <dt>Total de juros</dt>
              <dd>{reais(r.totalJuros)}</dd>
            </div>
          </dl>
          {!compacto && (
            <figure className="sim-grafico">
              <figcaption>Quanto você ainda deve ao fim de cada ano</figcaption>
              <svg
                viewBox={`0 0 ${r.saldoPorAno.length * 10} 60`}
                preserveAspectRatio="none"
                role="img"
                aria-label="Saldo devedor por ano"
              >
                {r.saldoPorAno.map((s, n) => {
                  const h = Math.max(0.5, (s.saldo / maiorSaldo) * 58);
                  return (
                    <rect key={s.ano} x={n * 10 + 1.5} y={60 - h} width={7} height={h} rx={1.2}>
                      <title>{`Ano ${s.ano}: ${reais(s.saldo)}`}</title>
                    </rect>
                  );
                })}
              </svg>
              <div className="sim-eixo">
                <span>1º ano</span>
                <span>{r.saldoPorAno.length}º ano</span>
              </div>
            </figure>
          )}
          {r.avisos.map((a) => (
            <p key={a} className="aviso">
              {a}
            </p>
          ))}
          {!compacto && (
            <details>
              <summary>Ver tabela do saldo devedor por ano</summary>
              <table>
                <caption>Saldo devedor estimado no fim de cada ano</caption>
                <thead>
                  <tr>
                    <th scope="col">Ano</th>
                    <th scope="col">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {r.saldoPorAno.map((s) => (
                    <tr key={s.ano}>
                      <th scope="row">{s.ano}</th>
                      <td>{reais(s.saldo, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          <p className="sim-premissas">
            Calculado em {new Date(calculo!.em).toLocaleString("pt-BR")}. Entrada {reais((valor * entradaPct) / 100)},
            prazo {anos * 12} meses, sistema {sistema.toUpperCase()}. Sem validade de proposta comercial; confirme as
            condições vigentes com o banco.
          </p>
          <p className="nota">
            Juros de {taxa.toLocaleString("pt-BR")}% ao ano neste cenário. Estimativa sem seguros obrigatórios, tarifas
            ou correção monetária. A contratação depende da proposta e da análise do banco.
          </p>
        </div>
      )}
    </div>
  );
}
