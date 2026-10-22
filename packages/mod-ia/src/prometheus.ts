/**
 * Leitura do formato de texto do Prometheus (exposition format 0.0.4), o suficiente para
 * as métricas do vLLM e do dcgm-exporter. Sem dependência: linhas "nome{rótulos} valor [timestamp]".
 */

export interface AmostraMetrica {
  nome: string;
  rotulos: Record<string, string>;
  valor: number;
}

function lerRotulos(texto: string): Record<string, string> {
  const rotulos: Record<string, string> = {};
  const re = /([a-zA-Z_][a-zA-Z0-9_]*)="((?:[^"\\]|\\.)*)"/g;
  for (const m of texto.matchAll(re)) {
    rotulos[m[1]!] = m[2]!.replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  return rotulos;
}

export function lerPrometheus(texto: string): AmostraMetrica[] {
  const amostras: AmostraMetrica[] = [];
  for (const bruta of texto.split("\n")) {
    const linha = bruta.trim();
    if (!linha || linha.startsWith("#")) continue;
    const m = /^([a-zA-Z_:][a-zA-Z0-9_:]*)(\{.*\})?\s+(\S+)/.exec(linha);
    if (!m) continue;
    const valorTexto = m[3]!;
    const valor =
      valorTexto === "+Inf"
        ? Number.POSITIVE_INFINITY
        : valorTexto === "-Inf"
          ? Number.NEGATIVE_INFINITY
          : Number(valorTexto);
    if (Number.isNaN(valor)) continue;
    amostras.push({ nome: m[1]!, rotulos: m[2] ? lerRotulos(m[2]) : {}, valor });
  }
  return amostras;
}

/** Soma de todas as séries com o nome (ex.: requisições na fila de todos os modelos). */
export function somar(amostras: AmostraMetrica[], nome: string): number | null {
  const lista = amostras.filter((a) => a.nome === nome);
  return lista.length ? lista.reduce((t, a) => t + a.valor, 0) : null;
}

/**
 * Quantil aproximado a partir dos baldes de um histograma (`<nome>_bucket` com rótulo `le`),
 * somando os baldes de todas as séries. Interpola dentro do balde, como o histogram_quantile.
 */
export function quantilHistograma(amostras: AmostraMetrica[], nome: string, q: number): number | null {
  const baldes = new Map<number, number>();
  for (const a of amostras) {
    if (a.nome !== `${nome}_bucket` || a.rotulos.le === undefined) continue;
    const le = a.rotulos.le === "+Inf" ? Number.POSITIVE_INFINITY : Number(a.rotulos.le);
    baldes.set(le, (baldes.get(le) ?? 0) + a.valor);
  }
  const ordenados = [...baldes.entries()].sort((x, y) => x[0] - y[0]);
  const total = ordenados.at(-1)?.[1] ?? 0;
  if (total <= 0) return null;
  const alvo = q * total;
  let anteriorLe = 0;
  let anteriorConta = 0;
  for (const [le, conta] of ordenados) {
    if (conta >= alvo) {
      if (!Number.isFinite(le)) return anteriorLe;
      const dentro = conta - anteriorConta;
      return dentro <= 0 ? le : anteriorLe + ((le - anteriorLe) * (alvo - anteriorConta)) / dentro;
    }
    anteriorLe = le;
    anteriorConta = conta;
  }
  return anteriorLe;
}
