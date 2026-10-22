import type { ErroLinha, FonteOportunidade, ItemFonte, LeituraFonte } from "./caixa-mercado-tipos.ts";

/**
 * Leitura da lista oficial de imóveis da Caixa (`Lista_imoveis_<UF>.csv`).
 *
 * Formato observado em 21/10/2026 (ver docs/pesquisa/leiloes_oportunidades.md):
 * separador `;`, ISO-8859-1/Windows-1252, duas linhas de título antes do cabeçalho
 * ("Lista de Imóveis da Caixa; Data de geração: 20/10/2026"), valores em formato brasileiro
 * (`233.554,23`), desconto com ponto (`48.10`) e espaços sobrando nos campos.
 * O mapeamento de colunas é feito pelo nome do cabeçalho, não pela posição, porque a Caixa
 * já publicou versões com e sem a coluna "Financiamento".
 *
 * Referências consultadas (MIT, sem cópia de código): SergioPacheco/imovue (tools/csv_to_json.py)
 * e luigibreda/caixa-sniper.
 */

/** Decodifica o arquivo: UTF-8 quando válido, senão Windows-1252 (superconjunto do Latin-1). */
export function decodificarTexto(conteudo: Uint8Array): string {
  let bytes = conteudo;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) bytes = bytes.subarray(3);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/**
 * Número em formato brasileiro: "233.554,23" → 233554.23; "1.500" → 1500; "48.10" → 48.1.
 * Devolve null para vazio ou texto que não é número.
 */
export function numeroBR(valor: string | undefined): number | null {
  if (valor === undefined) return null;
  let v = valor.replace(/R\$|\s| /g, "");
  if (!v) return null;
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, "");
  if (!/^-?\d+(\.\d+)?$/.test(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Percentual ou área com separador decimal ponto ou vírgula: "48.10", "48,10" → 48.1. */
function decimal(valor: string | undefined): number | null {
  if (!valor) return null;
  const v = valor.trim().replace(/%$/, "");
  if (v.includes(",") && v.includes(".")) return numeroBR(v);
  const n = Number(v.replace(",", "."));
  return v && Number.isFinite(n) ? n : null;
}

const normalizarCabecalho = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

interface Registro {
  linha: number;
  campos: string[];
}

/** Divide o texto em registros `;`, respeitando aspas (inclusive quebra de linha dentro delas). */
function registrosCsv(texto: string): Registro[] {
  const saida: Registro[] = [];
  let campos: string[] = [];
  let campo = "";
  let aspas = false;
  let linha = 1;
  let inicio = 1;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else aspas = false;
      } else {
        if (c === "\n") linha++;
        campo += c;
      }
      continue;
    }
    if (c === '"' && campo.trim() === "") {
      aspas = true;
      campo = "";
    } else if (c === ";") {
      campos.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      campos.push(campo);
      saida.push({ linha: inicio, campos });
      campos = [];
      campo = "";
      linha++;
      inicio = linha;
    } else campo += c;
  }
  if (campo !== "" || campos.length) {
    campos.push(campo);
    saida.push({ linha: inicio, campos });
  }
  return saida.filter((r) => r.campos.some((c) => c.trim() !== ""));
}

type Coluna =
  | "chave"
  | "uf"
  | "cidade"
  | "bairro"
  | "endereco"
  | "preco"
  | "avaliacao"
  | "desconto"
  | "financiamento"
  | "descricao"
  | "modalidade"
  | "link";

function identificarColuna(nome: string): Coluna | null {
  const n = normalizarCabecalho(nome);
  if (/^no? (do )?imovel$/.test(n) || /^numero (do )?imovel$/.test(n)) return "chave";
  if (n === "uf") return "uf";
  if (n === "cidade" || n === "municipio") return "cidade";
  if (n === "bairro") return "bairro";
  if (n === "endereco") return "endereco";
  if (n === "preco" || n === "valor de venda" || n === "preco de venda") return "preco";
  if (n.startsWith("valor de avaliacao") || n === "avaliacao") return "avaliacao";
  if (n.startsWith("desconto")) return "desconto";
  if (n.startsWith("financiamento")) return "financiamento";
  if (n === "descricao") return "descricao";
  if (n.startsWith("modalidade")) return "modalidade";
  if (n.startsWith("link")) return "link";
  return null;
}

const OBRIGATORIAS: Coluna[] = ["chave", "uf", "cidade", "preco"];

/** Tipo, áreas, quartos e vagas a partir da descrição ("Casa, 56.84 de área total, ..."). */
export function extrairDescricao(descricao: string) {
  const area = (rotulo: string) => {
    const m = descricao.match(new RegExp(`([\\d.,]+)\\s*de\\s*[áa]rea\\s*${rotulo}`, "i"));
    const v = decimal(m?.[1]);
    return v && v > 0 ? v : null;
  };
  const tipo = descricao.match(/^\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ /-]*?)\s*(,|$)/)?.[1]?.trim() || null;
  const quartos = descricao.match(/(\d+)\s*qto/i)?.[1];
  const vagas = descricao.match(/(\d+)\s*vaga/i)?.[1];
  return {
    tipo,
    areaTotal: area("total"),
    areaPrivativa: area("privativa"),
    areaTerreno: area("do\\s*terreno"),
    quartos: quartos ? Number(quartos) : null,
    vagas: vagas ? Number(vagas) : null,
  };
}

function simNao(v: string | undefined): boolean | null {
  const n = normalizarCabecalho(v ?? "");
  if (n === "sim" || n === "s") return true;
  if (n === "nao" || n === "n") return false;
  return null;
}

/** Junta registros quebrados: uma linha com colunas faltando continua na próxima (que não começa com número do imóvel). */
function juntarQuebradas(registros: Registro[], colunas: number): Registro[] {
  const saida: Registro[] = [];
  for (let i = 0; i < registros.length; i++) {
    const atual = { linha: registros[i]!.linha, campos: [...registros[i]!.campos] };
    while (atual.campos.length < colunas && i + 1 < registros.length) {
      const prox = registros[i + 1]!;
      if (/^\s*\d{6,}\s*$/.test(prox.campos[0] ?? "")) break;
      const [primeiro = "", ...resto] = prox.campos;
      atual.campos[atual.campos.length - 1] = `${atual.campos[atual.campos.length - 1] ?? ""} ${primeiro}`;
      atual.campos.push(...resto);
      i++;
    }
    saida.push(atual);
  }
  return saida;
}

function dataDoTitulo(registros: Registro[]): string | null {
  for (const r of registros) {
    const m = r.campos.join(";").match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  }
  return null;
}

export function lerListaCaixa(conteudo: Uint8Array, arquivo: string): LeituraFonte {
  const registros = registrosCsv(decodificarTexto(conteudo));
  const vazio = (falhaGeral: string): LeituraFonte => ({
    itens: [],
    erros: [],
    escopoUfs: [],
    dataGeracao: null,
    totalLinhas: registros.length,
    falhaGeral,
  });
  const idxCabecalho = registros.findIndex((r) => r.campos.some((c) => identificarColuna(c) === "chave"));
  if (idxCabecalho < 0)
    return vazio(
      "Cabeçalho da lista da Caixa não encontrado (coluna “N° do imóvel”). Confira se é o arquivo Lista_imoveis_<UF>.csv.",
    );
  const cabecalho = registros[idxCabecalho]!.campos;
  const posicao = new Map<Coluna, number>();
  cabecalho.forEach((c, i) => {
    const col = identificarColuna(c);
    if (col && !posicao.has(col)) posicao.set(col, i);
  });
  const faltando = OBRIGATORIAS.filter((c) => !posicao.has(c));
  if (faltando.length) return vazio(`Colunas obrigatórias ausentes: ${faltando.join(", ")}.`);
  const ultimaUsada = Math.max(...posicao.values()) + 1;

  const itens: ItemFonte[] = [];
  const erros: ErroLinha[] = [];
  const vistos = new Set<string>();
  const corpo = juntarQuebradas(registros.slice(idxCabecalho + 1), ultimaUsada);
  for (const r of corpo) {
    const campo = (c: Coluna) => {
      const i = posicao.get(c);
      return i === undefined ? undefined : r.campos[i]?.trim().replace(/\s+/g, " ");
    };
    if (r.campos.length < ultimaUsada) {
      erros.push({ linha: r.linha, motivo: `Linha incompleta: ${r.campos.length} de ${ultimaUsada} colunas.` });
      continue;
    }
    const chave = (campo("chave") ?? "").replace(/\D/g, "");
    if (chave.length < 6) {
      erros.push({ linha: r.linha, motivo: "Número do imóvel ausente ou inválido." });
      continue;
    }
    if (vistos.has(chave)) {
      erros.push({ linha: r.linha, motivo: `Imóvel ${chave} repetido no arquivo; mantida a primeira linha.` });
      continue;
    }
    const uf = (campo("uf") ?? "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(uf)) {
      erros.push({ linha: r.linha, motivo: `UF inválida no imóvel ${chave}.` });
      continue;
    }
    const preco = numeroBR(campo("preco"));
    if (preco === null || preco <= 0) {
      erros.push({ linha: r.linha, motivo: `Preço inválido no imóvel ${chave}.` });
      continue;
    }
    const avaliacaoBruta = campo("avaliacao");
    const valorAvaliacao = numeroBR(avaliacaoBruta);
    if (avaliacaoBruta && valorAvaliacao === null) {
      erros.push({ linha: r.linha, motivo: `Valor de avaliação inválido no imóvel ${chave}.` });
      continue;
    }
    vistos.add(chave);
    const descricao = campo("descricao") ?? "";
    const link = campo("link") ?? "";
    itens.push({
      chave,
      uf,
      cidade: campo("cidade") ?? "",
      bairro: campo("bairro") ?? "",
      endereco: campo("endereco") ?? "",
      preco,
      valorAvaliacao: valorAvaliacao && valorAvaliacao > 0 ? valorAvaliacao : null,
      descontoFonte: decimal(campo("desconto")),
      financiamento: simNao(campo("financiamento")),
      descricao,
      ...extrairDescricao(descricao),
      modalidade: campo("modalidade") ?? "",
      link: /^https:\/\//.test(link) ? link : null,
      linha: r.linha,
    });
  }
  const ufArquivo = arquivo.match(/Lista_imoveis_([A-Za-z]{2})\.csv$/i)?.[1]?.toUpperCase();
  const ufsItens = [...new Set(itens.map((i) => i.uf))].sort();
  return {
    itens,
    erros,
    // Arquivo de uma UF só cobre aquela UF; sem nenhum item lido, nada pode "sair da lista".
    escopoUfs: itens.length === 0 ? [] : ufArquivo ? [ufArquivo] : ufsItens,
    dataGeracao: dataDoTitulo(registros.slice(0, idxCabecalho)),
    totalLinhas: corpo.length,
    falhaGeral: null,
  };
}

export const fonteCaixa: FonteOportunidade = {
  id: "caixa",
  nome: "Caixa — lista de imóveis à venda",
  descricao:
    "Arquivo CSV oficial publicado diariamente pela Caixa (Lista_imoveis_<UF>.csv). Importação manual pelo painel.",
  interpretar: lerListaCaixa,
};
