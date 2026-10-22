/**
 * Instruções no formato do Dotprompt (google/dotprompt, Apache-2.0): cabeçalho YAML entre "---"
 * com modelo, parâmetros e esquema da saída, seguido do texto. Escrito aqui, sem dependência,
 * cobrindo só os campos que o cérebro usa:
 *
 *   ---
 *   model: proprio/qwen3.5-9b
 *   config:
 *     temperature: 0.2
 *     maxOutputTokens: 800
 *   output:
 *     format: json
 *     schema: {"type":"object"}
 *   metadata:
 *     tarefa: atendimento_whatsapp
 *     versao: 3
 *   ---
 *   Você atende clientes…
 */

export interface ParametrosInstrucao {
  temperatura?: number;
  maxTokensSaida?: number;
  topP?: number;
}

export interface DocumentoPrompt {
  modelo?: string;
  parametros: ParametrosInstrucao;
  formatoSaida?: "texto" | "json";
  /** Esquema JSON da saída, como texto. */
  esquema?: string;
  tarefa?: string;
  versao?: number;
  texto: string;
}

export function exportarDotprompt(d: DocumentoPrompt): string {
  const linhas = ["---"];
  if (d.modelo) linhas.push(`model: ${d.modelo}`);
  const cfg: string[] = [];
  if (d.parametros.temperatura !== undefined) cfg.push(`  temperature: ${d.parametros.temperatura}`);
  if (d.parametros.maxTokensSaida !== undefined) cfg.push(`  maxOutputTokens: ${d.parametros.maxTokensSaida}`);
  if (d.parametros.topP !== undefined) cfg.push(`  topP: ${d.parametros.topP}`);
  if (cfg.length) linhas.push("config:", ...cfg);
  if (d.formatoSaida || d.esquema) {
    linhas.push("output:");
    if (d.formatoSaida) linhas.push(`  format: ${d.formatoSaida === "json" ? "json" : "text"}`);
    if (d.esquema) linhas.push(`  schema: ${JSON.stringify(JSON.parse(d.esquema))}`);
  }
  if (d.tarefa || d.versao !== undefined) {
    linhas.push("metadata:");
    if (d.tarefa) linhas.push(`  tarefa: ${d.tarefa}`);
    if (d.versao !== undefined) linhas.push(`  versao: ${d.versao}`);
  }
  linhas.push("---", d.texto.trim(), "");
  return linhas.join("\n");
}

export function importarDotprompt(conteudo: string): DocumentoPrompt {
  const texto = conteudo.replace(/\r\n/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(texto.trimStart());
  if (!m) return { parametros: {}, texto: texto.trim() };
  const valores = new Map<string, string>();
  let secao = "";
  for (const linha of m[1]!.split("\n")) {
    if (!linha.trim() || linha.trim().startsWith("#")) continue;
    const recuada = /^\s+/.test(linha);
    const sep = linha.indexOf(":");
    if (sep < 0) continue;
    const k = linha.slice(0, sep).trim();
    const v = linha.slice(sep + 1).trim();
    if (!recuada) {
      secao = v ? "" : k;
      if (v) valores.set(k, v);
    } else if (secao) valores.set(`${secao}.${k}`, v);
  }
  const numero = (k: string) => {
    const v = valores.get(k);
    if (v === undefined) return undefined;
    const n = Number(v);
    if (!Number.isFinite(n)) throw new Error(`Valor inválido em ${k}: ${v}`);
    return n;
  };
  const esquema = valores.get("output.schema");
  if (esquema) JSON.parse(esquema);
  const formato = valores.get("output.format");
  const versao = numero("metadata.versao");
  const parametros: ParametrosInstrucao = {};
  const t = numero("config.temperature");
  const mx = numero("config.maxOutputTokens");
  const tp = numero("config.topP");
  if (t !== undefined) parametros.temperatura = t;
  if (mx !== undefined) parametros.maxTokensSaida = mx;
  if (tp !== undefined) parametros.topP = tp;
  return {
    ...(valores.get("model") ? { modelo: valores.get("model") } : {}),
    parametros,
    ...(formato ? { formatoSaida: formato === "json" ? ("json" as const) : ("texto" as const) } : {}),
    ...(esquema ? { esquema } : {}),
    ...(valores.get("metadata.tarefa") ? { tarefa: valores.get("metadata.tarefa") } : {}),
    ...(versao !== undefined ? { versao } : {}),
    texto: m[2]!.trim(),
  };
}
