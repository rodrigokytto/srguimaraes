/**
 * Leitura da planilha de quantitativos no navegador (CSV/TXT/XLSX/XLS).
 * Detecta o cabeçalho (Código, Descrição, Unidade, Quantidade, Preço Unitário) e devolve linhas válidas.
 */

export interface LinhaQuantitativo {
  codigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  precoUnitarioCentavos?: number;
  etapa?: string;
}

export interface LeituraQuantitativos {
  linhas: LinhaQuantitativo[];
  ignoradas: number;
  aba?: string;
  aviso?: string;
}

const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const COLUNAS = {
  codigo: ["codigo", "cod", "cod sinapi", "codigo sinapi", "codigo do insumo", "codigo da composicao", "item cod"],
  descricao: [
    "descricao",
    "descricao do insumo",
    "descricao da composicao",
    "insumo",
    "material",
    "servico",
    "item",
    "nome",
    "descricao item",
    "especificacao",
  ],
  unidade: ["unidade", "unid", "un", "unidade de medida", "um", "unid medida", "und"],
  quantidade: [
    "quantidade",
    "qtd",
    "qtde",
    "quant",
    "quantidade total",
    "qtd total",
    "quantidade a comprar",
    "qtd liquida",
  ],
  preco: [
    "preco unitario",
    "preco unit",
    "preco",
    "valor unitario",
    "custo unitario",
    "vlr unit",
    "valor unit",
    "preco de referencia",
    "custo unit",
  ],
  etapa: ["etapa", "fase", "macroservico", "etapa da obra", "disciplina"],
};

function acharColuna(cab: string[], chaves: string[], excluir: Set<number> = new Set()): number {
  for (const chave of chaves) {
    const i = cab.findIndex((c, idx) => !excluir.has(idx) && c === chave);
    if (i >= 0) return i;
  }
  for (const chave of chaves) {
    const i = cab.findIndex((c, idx) => !excluir.has(idx) && c.startsWith(chave));
    if (i >= 0) return i;
  }
  return -1;
}

export function lerNumeroPlanilha(bruto: unknown): number | null {
  if (typeof bruto === "number") return Number.isFinite(bruto) ? bruto : null;
  const s = String(bruto ?? "")
    .trim()
    .replace(/^R\$\s*/, "")
    .replace(/\s/g, "");
  if (!s) return null;
  const n = s.includes(",") ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(n) ? n : null;
}

/** CSV/TXT com separador ";" ou "," e campos entre aspas. */
export function lerTabelaCsv(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, "");
  const primeira = t.slice(0, t.indexOf("\n") === -1 ? t.length : t.indexOf("\n"));
  const sep =
    (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) && primeira.includes(";")
      ? ";"
      : primeira.includes("\t")
        ? "\t"
        : ",";
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo);
      if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
      linha = [];
      campo = "";
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
  return linhas;
}

/** Converte a matriz da planilha em quantitativos. Aceita achar o cabeçalho em qualquer das 15 primeiras linhas. */
export function lerQuantitativosDeTabela(tabela: unknown[][]): LeituraQuantitativos {
  const linhas: LinhaQuantitativo[] = [];
  let cabecalhoIdx = -1;
  let colunas = { codigo: -1, descricao: -1, unidade: -1, quantidade: -1, preco: -1, etapa: -1 };
  const limite = Math.min(tabela.length, 15);
  for (let i = 0; i < limite; i++) {
    const cab = (tabela[i] ?? []).map(norm);
    const desc = acharColuna(cab, COLUNAS.descricao);
    const qtd = acharColuna(cab, COLUNAS.quantidade);
    if (desc >= 0 && qtd >= 0) {
      const usados = new Set<number>();
      colunas = { codigo: -1, descricao: desc, unidade: -1, quantidade: qtd, preco: -1, etapa: -1 };
      usados.add(desc).add(qtd);
      colunas.unidade = acharColuna(cab, COLUNAS.unidade, usados);
      if (colunas.unidade >= 0) usados.add(colunas.unidade);
      colunas.codigo = acharColuna(cab, COLUNAS.codigo, usados);
      if (colunas.codigo >= 0) usados.add(colunas.codigo);
      colunas.preco = acharColuna(cab, COLUNAS.preco, usados);
      if (colunas.preco >= 0) usados.add(colunas.preco);
      colunas.etapa = acharColuna(cab, COLUNAS.etapa, usados);
      cabecalhoIdx = i;
      break;
    }
  }
  if (cabecalhoIdx < 0) {
    return {
      linhas,
      ignoradas: tabela.length,
      aviso:
        "Não encontrei as colunas Descrição e Quantidade. Use um cabeçalho com: Código (opcional), Descrição, Unidade, Quantidade e Preço Unitário (opcional).",
    };
  }
  let ignoradas = 0;
  for (let i = cabecalhoIdx + 1; i < tabela.length; i++) {
    const r = tabela[i] ?? [];
    const cel = (idx: number) => (idx >= 0 ? String(r[idx] ?? "").trim() : "");
    const descricao = cel(colunas.descricao);
    const qtd = lerNumeroPlanilha(r[colunas.quantidade]);
    if (
      !descricao ||
      /^(total|subtotal|totais|soma|resumo|obs|observa|legenda|fonte)/i.test(descricao) ||
      qtd === null ||
      qtd <= 0
    ) {
      ignoradas++;
      continue;
    }
    const preco = colunas.preco >= 0 ? lerNumeroPlanilha(r[colunas.preco]) : null;
    linhas.push({
      codigo: cel(colunas.codigo).replace(/\.0$/, ""),
      descricao,
      unidade: cel(colunas.unidade) || "un",
      quantidade: qtd,
      precoUnitarioCentavos: preco !== null && preco > 0 ? Math.round(preco * 100) : undefined,
      etapa: cel(colunas.etapa) || undefined,
    });
  }
  if (linhas.length === 0) {
    return {
      linhas,
      ignoradas,
      aviso: "A planilha não tem linhas de quantitativo com descrição e quantidade maior que zero.",
    };
  }
  return { linhas, ignoradas };
}

export const ehPlanilha = (nome: string) => /\.(csv|txt|xlsx|xls)$/i.test(nome);

/** Lê o arquivo (CSV/TXT direto; XLSX/XLS via SheetJS carregado sob demanda) e devolve os quantitativos. */
export async function lerArquivoQuantitativos(arquivo: File): Promise<LeituraQuantitativos> {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith(".csv") || nome.endsWith(".txt")) {
    const texto = await arquivo.text();
    return lerQuantitativosDeTabela(lerTabelaCsv(texto));
  }
  if (nome.endsWith(".xlsx") || nome.endsWith(".xls")) {
    // @ts-expect-error dynamic import
    const XLSX: any = await import("xlsx");
    const wb = XLSX.read(await arquivo.arrayBuffer(), { type: "array" });
    let melhor: LeituraQuantitativos | null = null;
    for (const nomeAba of wb.SheetNames) {
      const ws = wb.Sheets[nomeAba];
      if (!ws) continue;
      const tabela = (XLSX.utils.sheet_to_json as any)(ws, { header: 1, raw: true, defval: "" }) as unknown[][];
      const leitura = lerQuantitativosDeTabela(tabela);
      if (!leitura.aviso && (!melhor || leitura.linhas.length > melhor.linhas.length))
        melhor = { ...leitura, aba: nomeAba };
    }
    return (
      melhor ?? { linhas: [], ignoradas: 0, aviso: "Nenhuma aba da planilha tem colunas de Descrição e Quantidade." }
    );
  }
  return { linhas: [], ignoradas: 0, aviso: "Formato não suportado para quantitativos." };
}
