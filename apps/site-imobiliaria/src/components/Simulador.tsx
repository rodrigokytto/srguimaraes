import { useEffect, useState } from "react";
import { api, mensagemErro, type Saidas } from "../lib/api";
import { reais } from "../lib/formato";
import { useSite } from "../lib/marca";

type Resultado = Saidas["publico"]["simularFinanciamento"];

/** Simulação SAC/Price com a taxa de referência da imobiliária; tudo editável. */
export function Simulador({ valorInicial, compacto = false, aoSimular }: { valorInicial?: number; compacto?: boolean; aoSimular?: (r: Resultado, valor: number) => void }) {
  const site = useSite();
  const cfg = site.financiamento;
  const [valor, setValor] = useState(valorInicial ?? 400_000);
  const [entradaPct, setEntradaPct] = useState(Math.max(cfg.entradaMinimaPct, 20));
  const [anos, setAnos] = useState(Math.min(30, Math.floor(cfg.prazoMaximoMeses / 12)));
  const [taxa, setTaxa] = useState(cfg.taxaReferenciaAnual);
  const [sistema, setSistema] = useState<"sac" | "price">("sac");
  const [renda, setRenda] = useState<number | "">("");
  const [r, setR] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      api.imobiliaria.publico.simularFinanciamento
        .query({ valorImovel: valor, entrada: (valor * entradaPct) / 100, prazoMeses: anos * 12, taxaAnual: taxa, sistema, rendaMensal: renda || undefined })
        .then((res) => {
          if (!vivo) return;
          setR(res);
          setErro(null);
          aoSimular?.(res, valor);
        })
        .catch((e) => vivo && setErro(mensagemErro(e)));
    }, 200);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor, entradaPct, anos, taxa, sistema, renda]);

  const maiorSaldo = r?.saldoPorAno.length ? r.valorFinanciado : 1;

  return (
    <div className={`simulador ${compacto ? "compacto" : ""}`}>
      <div className="simulador-campos">
        {!compacto && (
          <div className="campo">
            <label htmlFor="sim-valor">Valor do imóvel</label>
            <input id="sim-valor" type="number" min={20000} step={5000} value={valor} onChange={(e) => setValor(Number(e.target.value) || 0)} />
          </div>
        )}
        <div className="campo">
          <label htmlFor="sim-entrada">
            Entrada: <strong>{entradaPct}%</strong> ({reais((valor * entradaPct) / 100)})
          </label>
          <input id="sim-entrada" type="range" min={5} max={90} step={5} value={entradaPct} onChange={(e) => setEntradaPct(Number(e.target.value))} />
        </div>
        <div className="campo">
          <label htmlFor="sim-prazo">
            Prazo: <strong>{anos} anos</strong>
          </label>
          <input id="sim-prazo" type="range" min={5} max={Math.floor(cfg.prazoMaximoMeses / 12)} step={1} value={anos} onChange={(e) => setAnos(Number(e.target.value))} />
        </div>
        <div className="campos-dupla">
          <div className="campo">
            <label htmlFor="sim-taxa">Juros ao ano (%)</label>
            <input id="sim-taxa" type="number" min={0} max={30} step={0.1} value={taxa} onChange={(e) => setTaxa(Number(e.target.value) || 0)} />
          </div>
          <div className="campo">
            <label htmlFor="sim-renda">Renda familiar (opcional)</label>
            <input id="sim-renda" type="number" min={0} step={500} placeholder="R$ por mês" value={renda} onChange={(e) => setRenda(e.target.value ? Number(e.target.value) : "")} />
          </div>
        </div>
        <div className="alternar" role="radiogroup" aria-label="Sistema de amortização">
          <button type="button" role="radio" aria-checked={sistema === "sac"} className={sistema === "sac" ? "ativo" : ""} onClick={() => setSistema("sac")}>
            SAC: parcela cai com o tempo
          </button>
          <button type="button" role="radio" aria-checked={sistema === "price"} className={sistema === "price" ? "ativo" : ""} onClick={() => setSistema("price")}>
            Price: parcela fixa
          </button>
        </div>
      </div>

      {erro && <p className="erro">{erro}</p>}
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
              <svg viewBox={`0 0 ${r.saldoPorAno.length * 10} 60`} preserveAspectRatio="none" role="img" aria-label="Saldo devedor por ano">
                {r.saldoPorAno.map((s, n) => {
                  const h = Math.max(0.5, (s.saldo / maiorSaldo) * 58);
                  return <rect key={s.ano} x={n * 10 + 1.5} y={60 - h} width={7} height={h} rx={1.2}><title>{`Ano ${s.ano}: ${reais(s.saldo)}`}</title></rect>;
                })}
              </svg>
              <div className="sim-eixo"><span>1º ano</span><span>{r.saldoPorAno.length}º ano</span></div>
            </figure>
          )}
          {r.avisos.map((a) => <p key={a} className="aviso">{a}</p>)}
          <p className="nota">
            Estimativa sem seguros obrigatórios e taxa do banco. A taxa de {cfg.taxaReferenciaAnual.toLocaleString("pt-BR")}% ao ano é só uma referência: o valor final é o aprovado pelo banco.
          </p>
        </div>
      )}
    </div>
  );
}
