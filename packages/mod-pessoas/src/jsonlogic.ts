/**
 * Avaliador pequeno e seguro de JsonLogic (jsonlogic.com; referência: jwadhams/json-logic-js, MIT).
 * Sem eval, sem acesso a protótipo, com limite de profundidade e de nós. Operadores aceitos abaixo.
 */

export const OPERADORES = [
  "var",
  "missing",
  "==",
  "!=",
  "===",
  "!==",
  "<",
  "<=",
  ">",
  ">=",
  "and",
  "or",
  "!",
  "!!",
  "in",
  "if",
  "+",
  "-",
  "*",
  "/",
  "max",
  "min",
  "some",
  "all",
  "none",
] as const;
const PERMITIDOS = new Set<string>(OPERADORES);
const LIMITE_PROFUNDIDADE = 12;
const LIMITE_NOS = 400;
const CAMINHO = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/;
const PROIBIDOS = new Set(["__proto__", "prototype", "constructor"]);

export class ErroRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroRegra";
  }
}

const ehRegra = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1;

/** Confere a estrutura antes de salvar ou avaliar. */
export function validarRegra(regra: unknown): void {
  let nos = 0;
  const visitar = (v: unknown, nivel: number) => {
    if (++nos > LIMITE_NOS) throw new ErroRegra("Regra grande demais.");
    if (nivel > LIMITE_PROFUNDIDADE) throw new ErroRegra("Regra com níveis demais.");
    if (Array.isArray(v)) {
      for (const x of v) visitar(x, nivel + 1);
      return;
    }
    if (v && typeof v === "object") {
      if (!ehRegra(v)) throw new ErroRegra("Cada condição precisa ter exatamente um operador.");
      const [op, args] = Object.entries(v)[0]!;
      if (!PERMITIDOS.has(op)) throw new ErroRegra(`Operador não permitido: ${op}`);
      if (op === "var") {
        const caminho = Array.isArray(args) ? args[0] : args;
        if (typeof caminho !== "string" || (caminho !== "" && !CAMINHO.test(caminho)))
          throw new ErroRegra("Campo inválido na regra.");
        if (caminho.split(".").some((p) => PROIBIDOS.has(p))) throw new ErroRegra("Campo inválido na regra.");
      }
      visitar(args, nivel + 1);
      return;
    }
    if (!["string", "number", "boolean"].includes(typeof v) && v !== null)
      throw new ErroRegra("Valor inválido na regra.");
  };
  visitar(regra, 0);
}

/** Verdadeiro no sentido do JsonLogic: lista vazia é falsa. */
export function verdadeiro(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return !!v;
}

function lerVar(dados: unknown, caminho: string, padrao: unknown): unknown {
  if (caminho === "") return dados;
  let atual: unknown = dados;
  for (const parte of caminho.split(".")) {
    if (PROIBIDOS.has(parte) || atual === null || atual === undefined || typeof atual !== "object") return padrao;
    if (!Object.hasOwn(atual as object, parte)) return padrao;
    atual = (atual as Record<string, unknown>)[parte];
  }
  return atual === undefined ? padrao : atual;
}

function igualFrouxo(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return (a ?? null) === (b ?? null);
  if (typeof a === "number" || typeof b === "number") return Number(a) === Number(b);
  if (typeof a === "boolean" || typeof b === "boolean") return Boolean(a) === Boolean(b);
  return String(a) === String(b);
}

const numero = (v: unknown) => (typeof v === "number" ? v : Number(v));

/** Avalia a regra sobre os dados. Lança ErroRegra para regra malformada. */
export function avaliar(regra: unknown, dados: unknown): unknown {
  validarRegra(regra);
  return avaliarNo(regra, dados);
}

function avaliarNo(regra: unknown, dados: unknown): unknown {
  if (Array.isArray(regra)) return regra.map((r) => avaliarNo(r, dados));
  if (!ehRegra(regra)) return regra;
  const [op, bruto] = Object.entries(regra)[0]!;
  const lista = Array.isArray(bruto) ? bruto : [bruto];
  const arg = (i: number) => avaliarNo(lista[i], dados);
  switch (op) {
    case "var": {
      const caminho = arg(0);
      return lerVar(dados, String(caminho ?? ""), lista.length > 1 ? arg(1) : null);
    }
    case "missing":
      return lista
        .map((_, i) => arg(i))
        .filter((c) => {
          const v = lerVar(dados, String(c), null);
          return v === null || v === "";
        });
    case "==":
      return igualFrouxo(arg(0), arg(1));
    case "!=":
      return !igualFrouxo(arg(0), arg(1));
    case "===":
      return arg(0) === arg(1);
    case "!==":
      return arg(0) !== arg(1);
    case "<":
    case "<=": {
      const cmp = (x: unknown, y: unknown) => (op === "<" ? numero(x) < numero(y) : numero(x) <= numero(y));
      if (lista.length === 3) return cmp(arg(0), arg(1)) && cmp(arg(1), arg(2));
      return cmp(arg(0), arg(1));
    }
    case ">":
      return numero(arg(0)) > numero(arg(1));
    case ">=":
      return numero(arg(0)) >= numero(arg(1));
    case "and": {
      let v: unknown = true;
      for (let i = 0; i < lista.length; i++) {
        v = arg(i);
        if (!verdadeiro(v)) return v;
      }
      return v;
    }
    case "or": {
      let v: unknown = false;
      for (let i = 0; i < lista.length; i++) {
        v = arg(i);
        if (verdadeiro(v)) return v;
      }
      return v;
    }
    case "!":
      return !verdadeiro(arg(0));
    case "!!":
      return verdadeiro(arg(0));
    case "in": {
      const alvo = arg(1);
      const item = arg(0);
      if (Array.isArray(alvo)) return alvo.some((x) => igualFrouxo(x, item));
      if (typeof alvo === "string") return alvo.includes(String(item));
      return false;
    }
    case "if": {
      let i = 0;
      for (; i + 1 < lista.length; i += 2) if (verdadeiro(arg(i))) return arg(i + 1);
      return i < lista.length ? arg(i) : null;
    }
    case "+":
      return lista.reduce<number>((s, _, i) => s + numero(arg(i)), 0);
    case "*":
      return lista.reduce<number>((s, _, i) => s * numero(arg(i)), 1);
    case "-":
      return lista.length === 1 ? -numero(arg(0)) : numero(arg(0)) - numero(arg(1));
    case "/":
      return numero(arg(1)) === 0 ? null : numero(arg(0)) / numero(arg(1));
    case "max":
      return lista.length ? Math.max(...lista.map((_, i) => numero(arg(i)))) : null;
    case "min":
      return lista.length ? Math.min(...lista.map((_, i) => numero(arg(i)))) : null;
    case "some":
    case "all":
    case "none": {
      const itens = arg(0);
      if (!Array.isArray(itens)) return op === "none";
      const teste = (x: unknown) => verdadeiro(avaliarNo(lista[1], x));
      if (op === "some") return itens.some(teste);
      if (op === "all") return itens.length > 0 && itens.every(teste);
      return !itens.some(teste);
    }
    default:
      throw new ErroRegra(`Operador não permitido: ${op}`);
  }
}

/** Atalho para segmentos: a pessoa entra quando a regra é verdadeira. */
export function pertence(regra: unknown, dados: unknown): boolean {
  return verdadeiro(avaliar(regra, dados));
}
