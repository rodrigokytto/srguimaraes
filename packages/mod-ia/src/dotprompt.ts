/**
 * Instruções no formato dotprompt (Google/Firebase): front-matter YAML com modelo, parâmetros e
 * esquema, seguido do texto da instrução. O parser cobre o subconjunto que usamos — mapas por
 * indentação de 2 espaços, listas com "- ", números, booleanos, texto entre aspas e JSON em linha.
 *
 *   ---
 *   model: proprio/qwen3.5
 *   config:
 *     temperature: 0.2
 *     maxOutputTokens: 400
 *   output:
 *     format: json
 *     schema: {"type":"object","required":["resposta"]}
 *   ---
 *   Você atende clientes...
 */

export type ValorYaml = string | number | boolean | null | ValorYaml[] | { [chave: string]: ValorYaml };

export interface Dotprompt {
  frontMatter: Record<string, ValorYaml>;
  corpo: string;
  modelo?: string;
  temperatura?: number;
  maxTokens?: number;
  formatoSaida?: string;
  esquemaSaida?: Record<string, unknown>;
}

function escalar(bruto: string, linha: number): ValorYaml {
  const v = bruto.trim();
  if (v === "" || v === "~" || v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v.startsWith("{") || v.startsWith("[")) {
    try {
      return JSON.parse(v) as ValorYaml;
    } catch {
      throw new Error(`Linha ${linha}: JSON inválido no front-matter.`);
    }
  }
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v.replace(/\s+#.*$/, "");
}

interface Linha {
  n: number;
  recuo: number;
  texto: string;
}

function bloco(linhas: Linha[], inicio: number, recuo: number): [ValorYaml, number] {
  const primeira = linhas[inicio];
  if (!primeira || primeira.recuo < recuo) return [null, inicio];
  if (primeira.texto.startsWith("- ")) {
    const lista: ValorYaml[] = [];
    let i = inicio;
    while (i < linhas.length && linhas[i]!.recuo === recuo && linhas[i]!.texto.startsWith("- ")) {
      lista.push(escalar(linhas[i]!.texto.slice(2), linhas[i]!.n));
      i++;
    }
    return [lista, i];
  }
  const mapa: Record<string, ValorYaml> = {};
  let i = inicio;
  while (i < linhas.length && linhas[i]!.recuo >= recuo) {
    const l = linhas[i]!;
    if (l.recuo > recuo) throw new Error(`Linha ${l.n}: indentação inesperada.`);
    const m = /^([A-Za-z_][\w.-]*)\s*:(.*)$/.exec(l.texto);
    if (!m) throw new Error(`Linha ${l.n}: esperado "chave: valor".`);
    const [, chave, resto] = m;
    if (resto!.trim() === "") {
      const proxima = linhas[i + 1];
      if (proxima && proxima.recuo > recuo) {
        const [valor, fim] = bloco(linhas, i + 1, proxima.recuo);
        mapa[chave!] = valor;
        i = fim;
        continue;
      }
      mapa[chave!] = null;
    } else mapa[chave!] = escalar(resto!, l.n);
    i++;
  }
  return [mapa, i];
}

export function lerYamlSimples(texto: string): Record<string, ValorYaml> {
  const linhas: Linha[] = texto
    .split("\n")
    .map((t, i) => ({ n: i + 2, recuo: t.length - t.trimStart().length, texto: t.trim() }))
    .filter((l) => l.texto !== "" && !l.texto.startsWith("#"));
  if (linhas.some((l) => l.recuo % 2 !== 0)) throw new Error("Use indentação de 2 espaços no front-matter.");
  if (!linhas.length) return {};
  const [valor, fim] = bloco(linhas, 0, linhas[0]!.recuo);
  if (fim < linhas.length) throw new Error(`Linha ${linhas[fim]!.n}: indentação inesperada.`);
  if (!valor || Array.isArray(valor) || typeof valor !== "object") throw new Error("Front-matter precisa ser um mapa.");
  return valor;
}

const numeroOu = (v: ValorYaml | undefined) => (typeof v === "number" ? v : undefined);

export function lerDotprompt(fonte: string): Dotprompt {
  const normalizada = fonte.replace(/\r\n/g, "\n");
  let frontMatter: Record<string, ValorYaml> = {};
  let corpo = normalizada;
  if (normalizada.startsWith("---\n")) {
    const fim = normalizada.indexOf("\n---", 4);
    if (fim < 0) throw new Error('Front-matter sem o "---" de fechamento.');
    frontMatter = lerYamlSimples(normalizada.slice(4, fim));
    corpo = normalizada.slice(fim + 4).replace(/^[^\n]*\n/, "");
  }
  corpo = corpo.trim();
  if (corpo.length < 10) throw new Error("A instrução precisa de texto depois do front-matter.");
  const config = (frontMatter.config ?? {}) as Record<string, ValorYaml>;
  const output = (frontMatter.output ?? {}) as Record<string, ValorYaml>;
  const temperatura = numeroOu(config.temperature);
  if (temperatura !== undefined && (temperatura < 0 || temperatura > 2))
    throw new Error("config.temperature deve ficar entre 0 e 2.");
  const esquema = output.schema;
  return {
    frontMatter,
    corpo,
    ...(typeof frontMatter.model === "string" ? { modelo: frontMatter.model } : {}),
    ...(temperatura !== undefined ? { temperatura } : {}),
    ...(numeroOu(config.maxOutputTokens) !== undefined ? { maxTokens: numeroOu(config.maxOutputTokens) } : {}),
    ...(typeof output.format === "string" ? { formatoSaida: output.format } : {}),
    ...(esquema && typeof esquema === "object" && !Array.isArray(esquema)
      ? { esquemaSaida: esquema as Record<string, unknown> }
      : {}),
  };
}

/** Monta a fonte dotprompt de uma instrução que ainda não tinha front-matter (rotas do ambiente). */
export function dotpromptInicial(instrucoes: string, modelo: string): string {
  return `---\nmodel: ${modelo}\nconfig:\n  temperature: 0.3\n---\n${instrucoes.trim()}\n`;
}
