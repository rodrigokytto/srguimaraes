import { Wallet, X } from "lucide-react";
import { useState } from "react";
import { precoMaximo, useBolso } from "../lib/bolso";
import { reais, reaisCurto } from "../lib/formato";
import { useSite } from "../lib/marca";

/** Formulário curto "quanto cabe no meu bolso" — usado na página inicial e na busca. */
export function Bolso({ aoAplicar, compacto = false }: { aoAplicar?: (precoMax: number) => void; compacto?: boolean }) {
  const site = useSite();
  const { bolso, definir } = useBolso();
  const [renda, setRenda] = useState(bolso ? String(bolso.renda) : "");
  const [entrada, setEntrada] = useState(bolso ? String(bolso.entrada) : "");
  const cfg = site.financiamento;
  const prazo = Math.min(cfg.prazoMaximoMeses, 360);
  const max = bolso ? precoMaximo(bolso, cfg.taxaReferenciaAnual, prazo) : null;
  const [aberto, setAberto] = useState(!compacto);

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const r = Number(renda);
    if (!r) return;
    const b = { renda: r, entrada: Number(entrada) || 0 };
    definir(b);
    aoAplicar?.(precoMaximo(b, cfg.taxaReferenciaAnual, prazo));
  };

  if (bolso && compacto) {
    return (
      <div className="bolso-ativo">
        <Wallet aria-hidden="true" />
        <span>
          Mostrando quanto cabe no seu bolso: renda de {reais(bolso.renda)}, entrada de {reais(bolso.entrada)}. Até{" "}
          <strong>{reaisCurto(max!)}</strong>.
        </span>
        {aoAplicar && (
          <button type="button" className="botao botao-pequeno" onClick={() => aoAplicar(max!)}>
            Ver só os que cabem
          </button>
        )}
        <button type="button" className="icone-botao" aria-label="Esquecer minha renda" onClick={() => definir(null)}>
          <X aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (!aberto) {
    return (
      <button type="button" className="bolso-abrir" onClick={() => setAberto(true)}>
        <Wallet aria-hidden="true" /> Quanto cabe no meu bolso?
      </button>
    );
  }

  return (
    <form className={`bolso ${compacto ? "compacto" : ""}`} onSubmit={salvar}>
      <div className="campo">
        <label htmlFor="bolso-renda">Renda da família por mês</label>
        <input
          id="bolso-renda"
          type="number"
          inputMode="numeric"
          min={0}
          step={100}
          placeholder="R$"
          value={renda}
          onChange={(e) => setRenda(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="bolso-entrada">Quanto tem para a entrada (FGTS conta)</label>
        <input
          id="bolso-entrada"
          type="number"
          inputMode="numeric"
          min={0}
          step={1000}
          placeholder="R$"
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
        />
      </div>
      <button className="botao" type="submit" disabled={!Number(renda)}>
        <Wallet aria-hidden="true" /> Ver o que cabe
      </button>
      {max !== null && !compacto && (
        <p className="bolso-resultado">
          Com esses valores, imóveis de até <strong>{reaisCurto(max)}</strong>.
        </p>
      )}
      <p className="nota">
        Fica só neste aparelho. Conta de referência (30% da renda, juros de{" "}
        {cfg.taxaReferenciaAnual.toLocaleString("pt-BR")}% ao ano, 30 anos); quem aprova é o banco.
      </p>
    </form>
  );
}
