import { reais } from "../lib/formato";

/** Peso explicado do modelo hedônico (mesmo formato de `CoeficienteExplicado` do mod-imobiliaria). */
export interface PesoExplicado {
  variavel: string;
  efeitoPct: number;
  texto: string;
}

export interface ExplicacaoPrecoModeloProps {
  /** Método usado, como o servidor descreveu (hedônico ou mediana). */
  metodo: string;
  /** Modelo hedônico; null quando a estimativa caiu na mediana do m². */
  modelo: { r2: number; amostra: number; faixa80: { min: number; max: number }; coeficientes: PesoExplicado[] } | null;
  /** Por que não usou o modelo hedônico (ex.: amostra insuficiente). */
  observacaoModelo: string | null;
  /** "Baseado em preços anunciados, não em transações": sempre visível. */
  aviso: string;
}

const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/**
 * Como o preço foi estimado: modelo (hedônico ou mediana), faixa de 80%, R², número de anúncios e os pesos em
 * linguagem simples. O aviso de que a base são anúncios, e não negócios fechados, aparece sempre.
 */
export function ExplicacaoPrecoModelo({ metodo, modelo, observacaoModelo, aviso }: ExplicacaoPrecoModeloProps) {
  return (
    <section className="explicacao-modelo" aria-label="Como o preço foi estimado">
      <p>
        <strong>Modelo:</strong> {modelo ? "hedônico (regressão do preço do m²)" : "mediana do m² dos parecidos"}.{" "}
        <span className="nota">{metodo}</span>
      </p>
      {modelo ? (
        <>
          <p>
            <strong>Faixa de 80%:</strong> {reais(modelo.faixa80.min)} a {reais(modelo.faixa80.max)} ·{" "}
            <strong>R²</strong> {modelo.r2.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} · <strong>n</strong> ={" "}
            {modelo.amostra} anúncios
          </p>
          {modelo.coeficientes.length > 0 && (
            <details>
              <summary>O que pesa no preço</summary>
              <ul>
                {modelo.coeficientes.map((c) => (
                  <li key={c.variavel}>
                    <strong>{pct(c.efeitoPct)}</strong> {c.texto}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      ) : null}
      {observacaoModelo && <p className="nota">{observacaoModelo}</p>}
      <p className="aviso-preco" role="note">
        {aviso}
      </p>
    </section>
  );
}
