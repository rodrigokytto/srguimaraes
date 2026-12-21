import { createHash } from "node:crypto";
import { gerarArquivoIfcProjeto } from "./bim-ifc-integrador.ts";
import {
  carregarCatalogo,
  carregarComposicoesOficiaisSinapiMt,
  carregarInsumosOficiaisSinapiMt,
  type ItemCatalogoMt,
  mesmoProduto,
} from "./catalogo-mt.ts";
import {
  gerarArquivosPdfComplementaresProjetoIa,
  gerarPranchasComplementaresProjetoIa,
} from "./gerador-pranchas-complementares.ts";
import {
  type ArquivoProjetoAnexado,
  CONFIG_PADROES_IMOVEL,
  calcularCurvaAbcDetalhamento,
  ETAPAS_OBRA_NOMES,
  type EtapaObraDetalhamento,
  type ItemMaterialDetalhamento,
  type ModeloBaseInsumo,
  type OpcaoMarcaModelo,
  type PadraoAcabamento,
  type ProjetoDetalhamentoKyttoIa,
} from "./kytto-ia-detalhamento-cotacao.ts";
import type { UnidadeSuprimento } from "./pedidos-compra.ts";
import { lerNumero } from "./sinapi.ts";
import type { EvidenciaPecaProjeto, SeletorCorrespondenciaIa } from "./tipos-extracao-projeto-ia.ts";

/**
 * Importação REAL de quantitativos: lê a planilha de quantitativos da obra (CSV/TXT ou XLSX
 * convertido para matriz), casa cada linha com o catálogo mestre SINAPI/KyttoIA (código ou
 * descrição), classifica a etapa quando não há casamento e monta a BOM completa com Curva ABC.
 * Linhas sem preço ficam marcadas para cotação.
 */

export interface LinhaQuantitativoLida {
  linha: number;
  codigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  precoUnitarioCentavos?: number;
  etapa?: string;
}

export interface ColunasDetectadas {
  codigo: number;
  descricao: number;
  unidade: number;
  quantidade: number;
  preco: number;
  etapa: number;
}

export interface ResultadoLeituraQuantitativos {
  linhas: LinhaQuantitativoLida[];
  colunas: ColunasDetectadas;
  cabecalho: string[];
  ignoradas: number;
  aviso?: string;
}

const normalizarTexto = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const COL = {
  codigo: [
    "codigo",
    "cod",
    "cod sinapi",
    "codigo sinapi",
    "cod sinapi",
    "codigo do insumo",
    "codigo da composicao",
    "item cod",
  ],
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
    "coeficiente total",
  ],
  preco: [
    "preco unitario",
    "preco unit",
    "preco",
    "valor unitario",
    "custo unitario",
    "preco unitario r",
    "vlr unit",
    "custo unit",
    "valor unit",
    "preco de referencia",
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

const LINHAS_TOTAIS = /^(total|subtotal|totais|soma|resumo|etapa \d|obs|observa|legenda|fonte|refer[eê]ncia)/i;

/** Converte a matriz da planilha (CSV ou XLSX) em linhas de quantitativos. */
export function lerQuantitativosDeTabela(tabela: string[][]): ResultadoLeituraQuantitativos {
  const vazia: ResultadoLeituraQuantitativos = {
    linhas: [],
    colunas: { codigo: -1, descricao: -1, unidade: -1, quantidade: -1, preco: -1, etapa: -1 },
    cabecalho: [],
    ignoradas: 0,
  };
  const cabecalhoIdx = tabela.findIndex((r) => {
    const cab = r.map((c) => normalizarTexto(String(c ?? "")));
    const temDescricao = acharColuna(cab, COL.descricao) >= 0;
    const temQtd = acharColuna(cab, COL.quantidade) >= 0;
    return temDescricao && temQtd;
  });
  if (cabecalhoIdx < 0) {
    return {
      ...vazia,
      aviso:
        "Não encontrei as colunas Descrição e Quantidade na planilha. Use um cabeçalho com: Código, Descrição, Unidade, Quantidade (e Preço Unitário, opcional).",
    };
  }
  const cab = tabela[cabecalhoIdx]!.map((c) => normalizarTexto(String(c ?? "")));
  const usados = new Set<number>();
  const colunas: ColunasDetectadas = { codigo: -1, descricao: -1, unidade: -1, quantidade: -1, preco: -1, etapa: -1 };
  colunas.descricao = acharColuna(cab, COL.descricao, usados);
  usados.add(colunas.descricao);
  colunas.quantidade = acharColuna(cab, COL.quantidade, usados);
  usados.add(colunas.quantidade);
  colunas.unidade = acharColuna(cab, COL.unidade, usados);
  if (colunas.unidade >= 0) usados.add(colunas.unidade);
  colunas.codigo = acharColuna(cab, COL.codigo, usados);
  if (colunas.codigo >= 0) usados.add(colunas.codigo);
  colunas.preco = acharColuna(cab, COL.preco, usados);
  if (colunas.preco >= 0) usados.add(colunas.preco);
  colunas.etapa = acharColuna(cab, COL.etapa, usados);

  const linhas: LinhaQuantitativoLida[] = [];
  let ignoradas = 0;
  for (let i = cabecalhoIdx + 1; i < tabela.length; i++) {
    const r = tabela[i]!;
    const celula = (idx: number) => (idx >= 0 ? String(r[idx] ?? "").trim() : "");
    const descricao = celula(colunas.descricao);
    const brutoQtd = celula(colunas.quantidade);
    if (!descricao || LINHAS_TOTAIS.test(descricao) || /^total/i.test(descricao)) {
      ignoradas++;
      continue;
    }
    const qtd = lerNumero(brutoQtd);
    if (qtd === null || qtd <= 0) {
      ignoradas++;
      continue;
    }
    const preco = colunas.preco >= 0 ? lerNumero(celula(colunas.preco)) : null;
    linhas.push({
      linha: i + 1,
      codigo: celula(colunas.codigo).replace(/\.0$/, ""),
      descricao,
      unidade: normalizarUnidade(celula(colunas.unidade)).texto || "un",
      quantidade: qtd,
      precoUnitarioCentavos: preco !== null && preco > 0 ? Math.round(preco * 100) : undefined,
      etapa: celula(colunas.etapa) || undefined,
    });
  }
  return { linhas, colunas, cabecalho: tabela[cabecalhoIdx]!.map((c) => String(c ?? "")), ignoradas };
}

const UNIDADES_BOM: Record<string, { bom: string; req: UnidadeSuprimento; fator: number }> = {
  un: { bom: "un", req: "un", fator: 1 },
  kg: { bom: "kg", req: "kg", fator: 1 },
  t: { bom: "t", req: "kg", fator: 1000 },
  m: { bom: "m", req: "m", fator: 1 },
  m2: { bom: "m²", req: "m2", fator: 1 },
  m3: { bom: "m³", req: "m3", fator: 1 },
  l: { bom: "l", req: "l", fator: 1 },
  saco: { bom: "saco", req: "saco", fator: 1 },
  barra: { bom: "barra", req: "barra", fator: 1 },
  rolo: { bom: "rolo", req: "rolo", fator: 1 },
  lata: { bom: "lata", req: "lata", fator: 1 },
  milheiro: { bom: "milheiro", req: "un", fator: 1000 },
  "rolo 100m": { bom: "rolo 100m", req: "m", fator: 100 },
  "barra 6m": { bom: "barra 6m", req: "m", fator: 6 },
  "lata 18l": { bom: "lata 18L", req: "l", fator: 18 },
  "saco 20kg": { bom: "saco 20kg", req: "kg", fator: 20 },
  "saco 50kg": { bom: "saco 50kg", req: "kg", fator: 50 },
};

const ALIAS_UNIDADE: Record<string, string> = {
  un: "un",
  unid: "un",
  und: "un",
  unidade: "un",
  pc: "un",
  peça: "un",
  pca: "un",
  pe: "un",
  peca: "un",
  peças: "un",
  pç: "un",
  pcs: "un",
  cj: "un",
  conjunto: "un",
  vb: "un",
  verba: "un",
  global: "un",
  kit: "un",
  uc: "un",
  uma: "un",
  kg: "kg",
  kgs: "kg",
  quilo: "kg",
  quilograma: "kg",
  t: "t",
  tn: "t",
  ton: "t",
  tonelada: "t",
  m: "m",
  mts: "m",
  mt: "m",
  metro: "m",
  ml: "m",
  "m linear": "m",
  m2: "m2",
  mq: "m2",
  "metro quadrado": "m2",
  mt2: "m2",
  m3: "m3",
  mc: "m3",
  "metro cubico": "m3",
  mt3: "m3",
  l: "l",
  lt: "l",
  lts: "l",
  litro: "l",
  litros: "l",
  sc: "saco",
  scs: "saco",
  sacos: "saco",
  saco: "saco",
  "saco 50kg": "saco 50kg",
  "saco 25kg": "saco",
  fardo: "saco",
  fardos: "saco",
  barras: "barra",
  barra: "barra",
  br: "barra",
  rolos: "rolo",
  rolo: "rolo",
  lata: "lata",
  latas: "lata",
  latao: "lata",
  galão: "lata",
  galao: "lata",
  galões: "lata",
  balde: "lata",
  baldes: "lata",
  milheiro: "milheiro",
  milheiros: "milheiro",
  mil: "milheiro",
  "rolo 100m": "rolo 100m",
  rolo100m: "rolo 100m",
  "rolo 100 m": "rolo 100m",
  "rolo de 100m": "rolo 100m",
  "rolo 100 metros": "rolo 100m",
  "barra 6m": "barra 6m",
  "barra 6 m": "barra 6m",
  "barra 6metros": "barra 6m",
  "barra de 6m": "barra 6m",
  "lata 18l": "lata 18l",
  "lata 18 litros": "lata 18l",
  "saco 20kg": "saco 20kg",
  pontos: "un",
  "kit completo": "un",
};

/** Normaliza unidade de planilha ("M²", "UN", "m linear", "pç") para a BOM e para requisição. */
export function normalizarUnidade(bruta: string): {
  texto: string;
  bom: string;
  req: UnidadeSuprimento;
  fator: number;
} {
  const k = normalizarTexto(
    String(bruta ?? "")
      .replace(/²/g, "2")
      .replace(/³/g, "3")
      .replace(/[°º]/g, ""),
  );
  const chave = ALIAS_UNIDADE[k] ?? ALIAS_UNIDADE[k.replace(/[^a-z0-9 ]/g, "")] ?? "un";
  const u = UNIDADES_BOM[chave] ?? UNIDADES_BOM.un!;
  return { texto: u.bom, bom: u.bom, req: u.req, fator: u.fator };
}

/** Famílias de unidades: itens só casam com o catálogo dentro da mesma família (ou conversível). */
const FAMILIA_UNIDADE: Record<string, string> = {
  un: "peca",
  milheiro: "peca",
  m: "linear",
  "barra 6m": "linear",
  "rolo 100m": "linear",
  kg: "massa",
  t: "massa",
  saco: "massa",
  barra: "linear",
  rolo: "linear",
  "saco 25kg": "massa",
  "saco 20kg": "massa",
  "saco 50kg": "massa",
  "m²": "area",
  "m³": "volume",
  l: "volume_l",
  lata: "volume_l",
  "lata 18L": "volume_l",
};

const CONVERSAO_UNIDADE: Record<string, number> = {
  // "de>para": fator que multiplica a quantidade na unidade de origem para obter na unidade do catálogo.
  "un>milheiro": 1 / 1000,
  "milheiro>un": 1000,
  "m>barra 6m": 1 / 6,
  "barra 6m>m": 6,
  "m>rolo 100m": 1 / 100,
  "rolo 100m>m": 100,
  "m>rolo": 1 / 100,
  "rolo>m": 100,
  "l>lata 18L": 1 / 18,
  "lata 18L>l": 18,
  "l>lata": 1 / 18,
  "lata>l": 18,
  "lata>lata 18L": 1,
  "lata 18L>lata": 1,
  "kg>saco 20kg": 1 / 20,
  "saco 20kg>kg": 20,
  "kg>saco 50kg": 1 / 50,
  "saco 50kg>kg": 50,
  "kg>saco": 1 / 50,
  "saco>kg": 50,
  "kg>t": 1 / 1000,
  "saco>saco 50kg": 1,
  "saco 50kg>saco": 1,
  "saco>saco 20kg": 1,
  "saco 20kg>saco": 1,
  "barra>barra 6m": 1,
  "barra 6m>barra": 1,
  "m>barra": 1 / 6,
  "barra>m": 6,
  "rolo>rolo 100m": 1,
  "rolo 100m>rolo": 1,
  "t>kg": 1000,
  "m>m": 1,
  "m²>m²": 1,
};

/** Fator para converter a quantidade da unidade `de` para a unidade `para`; null quando incompatível. */
export function fatorConversaoUnidade(de: string, para: string, descricao = ""): number | null {
  const a = normalizarUnidade(de).bom;
  const b = normalizarUnidade(para).bom;
  if (a === b) return 1;
  const direto = CONVERSAO_UNIDADE[`${a}>${b}`];
  if (direto !== undefined) return direto;
  // Locação de obra: em projetos costuma vir m² de área a locar, e a composição SINAPI mede em m de gabarito.
  // Em edificações térreas típicas, a proporção média é de 0,40 m de gabarito por m² de projeção construída.
  if (a === "m²" && b === "m" && /locacao.*obra|gabarito/i.test(descricao)) return 0.4;
  if (a === "m" && b === "m²" && /locacao.*obra|gabarito/i.test(descricao)) return 2.5;
  const mesmaFamilia = FAMILIA_UNIDADE[a] && FAMILIA_UNIDADE[a] === FAMILIA_UNIDADE[b];
  return mesmaFamilia ? null : null;
}

export function unidadesCompativeis(de: string, para: string, descricao = ""): boolean {
  return fatorConversaoUnidade(de, para, descricao) !== null;
}

/**
 * Teto de quantidade por item: nenhum insumo pode custar mais que uma fração do orçamento-alvo da obra
 * (área × custo/m² do padrão). Protege contra leituras da IA com quantidade em unidade errada.
 */
export function sanearQuantidadesPorOrcamento(
  itens: ItemMaterialDetalhamento[],
  orcamentoAlvoCentavos: number,
  fracaoMaximaPorItem = 0.22,
): { itens: ItemMaterialDetalhamento[]; ajustados: string[] } {
  const ajustados: string[] = [];
  if (orcamentoAlvoCentavos <= 0) return { itens, ajustados };
  const teto = orcamentoAlvoCentavos * fracaoMaximaPorItem;
  return {
    ajustados,
    itens: itens.map((i) => {
      const unit = i.precoUnitarioCentavos + (i.freteUnitarioCentavos || 0);
      const total = i.quantidadeFinal * unit;
      if (unit <= 0 || total <= teto) return i;
      const novaQtd = Math.max(1, Math.floor(teto / unit));
      if (novaQtd >= i.quantidadeFinal) return i;
      ajustados.push(`${i.descricao}: ${i.quantidadeFinal} → ${novaQtd} ${i.unidade}`);
      const subMat = novaQtd * i.precoUnitarioCentavos;
      const subFr = novaQtd * (i.freteUnitarioCentavos || 0);
      return {
        ...i,
        quantidadeLiquidaProjeto: novaQtd,
        quantidadeFinal: novaQtd,
        pesoTotalKg: Math.round(novaQtd * i.pesoUnitarioKg * 10) / 10,
        volumeTotalM3: Math.round(novaQtd * i.volumeUnitarioM3 * 100) / 100,
        subtotalMateriaisCentavos: subMat,
        subtotalFreteCentavos: subFr,
        totalGeralItemCentavos: subMat + subFr,
        analiseKyttoIa:
          `${i.analiseKyttoIa ?? ""} Quantidade limitada pela checagem de sanidade do orçamento (teto de ${Math.round(fracaoMaximaPorItem * 100)}% do custo da obra) — confirmar com o projeto.`.trim(),
      } satisfies ItemMaterialDetalhamento;
    }),
  };
}

const REGRAS_ETAPA: Array<[EtapaObraDetalhamento, RegExp]> = [
  ["PRELIMINARES", /tapume|barrac|mobiliza|placa.*obra|limpeza.*terreno|licen|canteiro|topogr|sondag/],
  ["MOVIMENTO_TERRA", /terraplen|escava|aterro|compacta|retirada de solo|destoc|limpeza de area|caçamba/],
  ["FUNDACAO", /fundac|estaca|sapata|baldrame|broca|tubul|radier|bloco de fundacao|alicerce|lastro/],
  [
    "ESTRUTURA",
    /aço|aco |armadura|armacao|ca-?50|ca-?60|verg|concreto f?ck|fck|forma|escor|tela soldada|estribo|laje|viga|pilar|pilarete|prego|arame|graute|cimento|brita|areia media|areia grossa|concreto usin|tirante|conector/,
  ],
  ["ALVENARIA", /bloco|tijolo|alvenaria|divisoria|canaleta|canaleta|blocos/],
  ["COBERTURA", /telha|calha|rufo|cumeeira|cobertura|tesoura|terca|manta termoac|forro.*subcobertura|subcobertura/],
  [
    "HIDRAULICA",
    /tubo|conex|pvc|esgoto|agua fria|agua quente|pluvial|hidr|gás|gas |registro|caixa d.?agua|caixa dagua|reservatorio|boia|sifao|ralo|ralos|joelho|te |cotovelo|luva|adaptador|hidrometro|esquentador|pia/,
  ],
  [
    "ELETRICA",
    /cabo|fio |fio$|fios|disjuntor|tomada|interruptor|eletroduto|lampada|condulete|quadro|qdc|spda|aterramento|dr |led|ilum|solar|luminaria|fotovoltaic|paine|medidor/,
  ],
  [
    "IMPERMEABILIZACAO",
    /manta|impermeab|mantas|asfaltic|poliur|argamassa polimerica|cristalizante|vedapren|selante|fita.*manta/,
  ],
  [
    "PISOS",
    /piso|porcelanato|ceramic|contrapiso|rejunte|rodape|soleira|argamassa ac|nivelador|azulejo|granito|marmore|deck/,
  ],
  [
    "LOUCAS_METAIS",
    /bacia|vaso|cuba|lavatorio|torneira|chuveiro|monocomando|tanque|ducha|descarga|assento|espelho|box|banheiro|pa.*cup|metais/,
  ],
  [
    "ESQUADRIAS",
    /porta|janela|vidro|alum|esquadria|fechadura|puxador|dobradica|batente|portao|correr|temperado|laminado|grade|soleira de porta/,
  ],
  ["PINTURA", /tinta|massa corrida|selador|verniz|textura|fundo preparador|grafiat|lixa|pincel|rolo de la|epoxi/],
  ["REVESTIMENTO", /chapisco|reboco|emboco|gesso|drywall|textura projetada|taco|azulejo|forro|isolamento/],
];

export function classificarEtapa(descricao: string, etapaPlanilha?: string): EtapaObraDetalhamento {
  const d = normalizarTexto(descricao);
  if (etapaPlanilha) {
    const e = normalizarTexto(etapaPlanilha);
    for (const [etapa, re] of REGRAS_ETAPA) if (re.test(e)) return etapa;
  }
  for (const [etapa, re] of REGRAS_ETAPA) if (re.test(d)) return etapa;
  return "SERVICOS_COMPLEMENTARES";
}

const STOPWORDS = new Set([
  "para",
  "com",
  // Local da aplicação não muda o custo SINAPI ("chapisco interno e externo" = chapisco).
  "interno",
  "externo",
  "interna",
  "externa",
  "ambos",
  "lados",
  "dos",
  "das",
  "por",
  "tipo",
  "linha",
  "modelo",
  "cor",
  "e",
  "de",
  "da",
  "do",
  "em",
  "a",
  "o",
  "x",
  "mm",
  "cm",
]);

/** Minúsculas sem acento e com as medidas separadas: "14x19x39" → "14 19 39" (mesma regra do índice). */
function normalizarMedidas(s: string): string {
  // "10,0 mm" e "10.0 mm" viram o mesmo token; "2,5" e "2.5" também.
  let t = s.replace(/(\d)[,.](\d)/g, "$1$2");
  for (let i = 0; i < 3 && /\d\s*x\s*\d/i.test(t); i++) t = t.replace(/(\d)\s*x\s*(?=\d)/gi, "$1 ");
  return t;
}

/** "blocos" → "bloco", "cerâmicos" → "ceramico": singular simples para casar plural e singular. */
function singular(t: string): string {
  const semPlural = t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t;
  // Gênero do adjetivo: "parede interna" e "emboço interno" são o mesmo termo (-no/-na, -do/-da, -to/-ta, -co/-ca, -vo/-va).
  return semPlural.length > 5 && /(no|na|do|da|to|ta|co|ca|vo|va)$/.test(semPlural)
    ? semPlural.slice(0, -1)
    : semPlural;
}

function tokens(s: string): Set<string> {
  return new Set(
    normalizarMedidas(normalizarTexto(s))
      .replace(/[^a-z0-9 ]/g, " ")
      .split(" ")
      .filter((t) => t.length > 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t))
      .map(normalizarTermo),
  );
}

/** Mesmo produto com outro nome na planilha e no SINAPI (chaves já no formato de singular()). */
const SINONIMOS: Record<string, string> = {
  reboc: "emboc",
  corredic: "correr",
  ceramic: "ceramic",
  madeirament: "madeira",
  tubulac: "tubo",
  tubulacao: "tubo",
};

/** Normalização única de termos da planilha e do catálogo: plural → singular, depois sinônimo. */
const normalizarTermo = (t: string): string => {
  const s = singular(t);
  return SINONIMOS[s] ?? s;
};

type EntradaIndice = NonNullable<typeof catalogoMtIndex>[number];
let indicePorTermo: Map<string, EntradaIndice[]> | null = null;

let catalogoMtIndex: Array<{
  item: ItemCatalogoMt;
  codigoCaixa: string;
  tokens: Set<string>;
  numeros: Set<string>;
  termosDescricao: Set<string>;
  unidade: string;
}> | null = null;

let chavesComposicao: Set<string> | null = null;
/** Composição de serviço oficial, mesmo quando o preço SINAPI sobrescreveu a origem do registro. */
function ehComposicao(item: {
  codigoCaixa?: string;
  descricao: string;
  origemRegistro?: string;
  tipo?: string;
}): boolean {
  if (item.tipo !== "servico") return false;
  if ((item.origemRegistro ?? "").includes("COMPOSICAO")) return true;
  chavesComposicao ??= new Set(
    carregarComposicoesOficiaisSinapiMt().map((c) => `${(c.codigoCaixa ?? "").replace(/\D/g, "")}|${c.descricao}`),
  );
  return chavesComposicao.has(`${(item.codigoCaixa ?? "").replace(/\D/g, "")}|${item.descricao}`);
}

function obterIndiceCatalogoMt() {
  if (catalogoMtIndex) return catalogoMtIndex;
  const lista = carregarCatalogo();
  // Um código SINAPI de composição também existe como insumo (87905 = chapisco e martelete): só pula a
  // composição quando o catálogo mestre já traz exatamente a mesma descrição.
  const descricoesBase = new Set(lista.map((i) => `${(i.codigoCaixa ?? "").replace(/\D/g, "")}|${i.descricao}`));
  const composicoes = carregarComposicoesOficiaisSinapiMt().filter(
    (c) => !descricoesBase.has(`${(c.codigoCaixa ?? "").replace(/\D/g, "")}|${c.descricao}`),
  );
  // Insumo oficial entra quando o código no catálogo base for de outro produto (ex.: 88628 = calha lá, cimento no SINAPI).
  const basePorCodigo = new Map(lista.filter((i) => i.codigoCaixa).map((i) => [i.codigoCaixa!.replace(/\D/g, ""), i]));
  const insumos = carregarInsumosOficiaisSinapiMt().filter((i) => {
    const b = basePorCodigo.get(i.codigoCaixa ?? "");
    return !b || !mesmoProduto(b.descricao, i.descricao);
  });
  // Composição com código que, no catálogo base, é de outro produto (ex.: 104085 = tubo ocre vs calha).
  const composicoesOk = composicoes.filter((c) => {
    const b = basePorCodigo.get(c.codigoCaixa ?? "");
    return !b || !mesmoProduto(b.descricao, c.descricao);
  });
  chavesComposicao ??= new Set(
    carregarComposicoesOficiaisSinapiMt().map((c) => `${(c.codigoCaixa ?? "").replace(/\D/g, "")}|${c.descricao}`),
  );
  catalogoMtIndex = [...lista, ...insumos, ...composicoesOk].map((item) => {
    const dNorm = normalizarTexto(item.descricao)
      .replace(/x/gi, " ")
      .replace(/[/\-"\x27,.]/g, " ")
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const toks = dNorm
      .split(" ")
      .filter((t) => t.length > 0 && !STOPWORDS.has(t))
      .map(normalizarTermo);
    const nums = toks.filter((t) => /^\d+$/.test(t));
    return {
      item,
      codigoCaixa: (item.codigoCaixa || "").replace(/\D/g, ""),
      tokens: new Set(toks),
      numeros: new Set(nums),
      termosDescricao: tokens(item.descricao),
      unidade: (item.unidade || "un").toLowerCase().trim(),
    };
  });
  indicePorTermo = new Map();
  for (const e of catalogoMtIndex) {
    for (const t of e.termosDescricao) {
      const lista = indicePorTermo.get(t);
      if (lista) lista.push(e);
      else indicePorTermo.set(t, [e]);
    }
  }
  return catalogoMtIndex;
}

function modeloBaseDeItemCatalogoMt(item: ItemCatalogoMt, somenteReferencia: boolean): ModeloBaseInsumo {
  const etapa = classificarEtapa(item.descricao, item.categoria);
  const precoRef = Math.max(item.precoReferenciaCentavos ?? 0, 0);
  const marcas =
    item.marcasHomologadas && item.marcasHomologadas.length > 0
      ? item.marcasHomologadas
      : [item.marcaSugerida || "Fabricante Qualificado ABNT"];
  const marca1 = item.marcaSugerida || marcas[0] || "Fabricante Qualificado ABNT";
  const marca2 = marcas[1] || marcas[0] || marca1;
  const marca3 = marcas[2] || marcas[0] || marca1;
  const uNorm = normalizarUnidade(item.unidade).bom;
  const tipoItem = item.tipo === "servico" ? "SERVICO" : "MATERIAL";
  const perda = item.perdaTecnicaPadrao ?? (tipoItem === "SERVICO" ? 0 : 5);
  // Preço oficial SINAPI-MT: uma referência única, sem fornecedor fictício nem variações inventadas.
  if ((item.origemRegistro ?? "").startsWith("SINAPI_MT_")) {
    const oficial = `${item.mesReferencia ?? ""} · ${item.ufReferencia ?? "MT"}${item.origemRegistro?.includes("COMPOSICAO") ? " · composição oficial" : ""}`;
    return {
      tipoItem,
      etapa,
      codigoSinapi: item.codigoCaixa || item.codigo.replace(/\D/g, ""),
      ncm: item.ncm || "",
      descricao: item.descricao,
      unidade: uNorm,
      coeficientePorM2: 1,
      perdaTecnicaPadrao: perda,
      pesoUnitarioKg: tipoItem === "SERVICO" ? 0 : 1,
      volumeUnitarioM3: tipoItem === "SERVICO" ? 0 : 0.005,
      parecerKyttoIa: `Preço oficial SINAPI-MT (desonerado) ${item.mesReferencia ?? ""}, código ${item.codigoCaixa ?? ""}.`,
      opcoesMarcas: [
        {
          marca: "Referência SINAPI-MT",
          modelo: item.descricao,
          padrao: "padrao",
          precoBaseCentavos: precoRef,
          fornecedorNome: "A cotar no mercado",
          localidade: "MT",
          cnpj: "",
          prazoDias: 0,
          freteUnitarioCentavos: 0,
          tipoFrete: "FOB",
          modal: "A cotar",
          especificacao: item.especificacaoTecnica || item.descricao,
          garantiaMeses: 0,
          abnt: "A conferir",
          vantagem: `Custo oficial SINAPI ${oficial}`,
        },
      ],
    };
  }

  return {
    tipoItem,
    etapa,
    codigoSinapi: item.codigoCaixa || item.codigo.replace(/\D/g, ""),
    ncm: item.ncm || "0000.00.00",
    descricao: item.descricao,
    unidade: uNorm,
    coeficientePorM2: 1,
    perdaTecnicaPadrao: perda,
    pesoUnitarioKg: tipoItem === "SERVICO" ? 0 : 1,
    volumeUnitarioM3: tipoItem === "SERVICO" ? 0 : 0.005,
    parecerKyttoIa:
      "Insumo do catálogo nacional com preço de referência; cotar com fornecedores locais antes da compra.",
    opcoesMarcas: somenteReferencia
      ? [
          {
            marca: "Referência de catálogo",
            modelo: item.descricao,
            padrao: "padrao",
            precoBaseCentavos: precoRef,
            fornecedorNome: "A cotar no mercado",
            localidade: "MT",
            cnpj: "",
            prazoDias: 0,
            freteUnitarioCentavos: 0,
            tipoFrete: "FOB",
            modal: "A cotar",
            especificacao: item.descricao,
            garantiaMeses: 0,
            abnt: "A conferir",
            vantagem: "Referência de custo para estimativa preliminar",
          },
        ]
      : [
          {
            marca: marca1,
            modelo: item.especificacaoTecnica || item.descricao,
            padrao: "padrao",
            precoBaseCentavos: precoRef,
            fornecedorNome: "A cotar no mercado",
            localidade: "MT",
            cnpj: "",
            prazoDias: 0,
            freteUnitarioCentavos: 0,
            tipoFrete: "FOB",
            modal: "A cotar",
            especificacao: item.especificacaoTecnica || item.descricao,
            garantiaMeses: 0,
            abnt: "A conferir",
            vantagem: "Preço de referência do catálogo (estimativa)",
          },
          {
            marca: marca2,
            modelo: `${marca2} Linha Profissional`,
            padrao: "premium",
            precoBaseCentavos: Math.round(precoRef * 1.15),
            fornecedorNome: "A cotar no mercado",
            localidade: "MT",
            cnpj: "",
            prazoDias: 0,
            freteUnitarioCentavos: 0,
            tipoFrete: "FOB",
            modal: "A cotar",
            especificacao: `Linha premium ${marca2} (estimativa)`,
            garantiaMeses: 0,
            abnt: "A conferir",
            vantagem: `Estimativa de faixa premium ${marca2} (+15%)`,
          },
          {
            marca: marca3,
            modelo: `${marca3} Linha Econômica`,
            padrao: "economico",
            precoBaseCentavos: Math.round(precoRef * 0.9),
            fornecedorNome: "A cotar no mercado",
            localidade: "MT",
            cnpj: "",
            prazoDias: 0,
            freteUnitarioCentavos: 0,
            tipoFrete: "FOB",
            modal: "A cotar",
            especificacao: `Linha econômica ${marca3} (estimativa)`,
            garantiaMeses: 0,
            abnt: "A conferir",
            vantagem: `Estimativa de faixa econômica ${marca3} (-10%)`,
          },
        ],
  };
}

function especificacoesComparaveis(descricao: string): string[] {
  const texto = normalizarTexto(descricao).replace(/×/g, "x").replace(/,/g, ".");
  const classes = Array.from(
    texto.matchAll(/\b(fck|pei)\s*(?:maior\s+ou\s+igual\s+a\s*)?(\d+(?:\.\d+)?)|\bac[-\s]*(iii|ii|i|[123])\b/g),
    ([, tipo, numero, argamassa]) =>
      tipo
        ? `${tipo}:${Number(numero)}`
        : `ac:${({ i: 1, ii: 2, iii: 3 } as Record<string, number>)[argamassa!] ?? Number(argamassa)}`,
  );
  const medidas = Array.from(
    texto.matchAll(/\b(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+(?:\.\d+)?))?\s*(mm|cm|m)\b/g),
    ([, largura, altura, profundidade, unidade]) => {
      const fator = unidade === "m" ? 1000 : unidade === "cm" ? 10 : 1;
      return `dim:${[largura, altura, profundidade]
        .filter(Boolean)
        .map((valor) => Math.round(Number(valor) * fator))
        .join("x")}`;
    },
  );
  const volumes = Array.from(
    texto.matchAll(/\b(\d+(?:\.\d+)?)\s*(litros?|l)\b/g),
    ([, valor]) => `litros:${Number(valor)}`,
  );
  const milimetros = Array.from(
    texto.matchAll(/\b(?:dn\s*)?(\d+(?:\.\d+)?)\s*mm\b/g),
    ([, valor]) => `mm:${Number(valor)}`,
  );
  return [...classes, ...medidas, ...volumes, ...milimetros];
}

/**
 * Medidas conferidas: quando a linha informa medidas (14x19x39, 50x50 cm, 800x2100 mm) e o item tem
 * medidas, todas as da linha precisam estar no item. Item sem medidas não bloqueia.
 */
export function medidasCompativeis(descricao: string, itemDescricao: string): boolean {
  const pedidas = especificacoesComparaveis(descricao).filter((e) => e.startsWith("dim:"));
  if (pedidas.length === 0) return true;
  const doItem = especificacoesComparaveis(itemDescricao).filter((e) => e.startsWith("dim:"));
  if (doItem.length === 0) return true;
  return pedidas.every((p) => doItem.includes(p));
}

/** Casa a linha da planilha com o catálogo mestre (código SINAPI exato ou similaridade de descrição). */
export function casarCatalogo(
  linha: Pick<LinhaQuantitativoLida, "codigo" | "descricao" | "unidade">,
  codigoSugeridoPorIa = false,
): {
  base?: ModeloBaseInsumo;
  metodo: "codigo" | "descricao" | "nenhum";
  similaridade: number;
} {
  // "Telha cerâmica colonial ou romana": cada alternativa é um produto; vale a melhor correspondência segura.
  if (/\bou\b/i.test(linha.descricao) && !/\bhouve\b/i.test(linha.descricao)) {
    let melhor: ReturnType<typeof casarCatalogo> | null = null;
    for (const alternativa of linha.descricao.split(/\s+ou\s+/i).map((a) => a.trim())) {
      if (!alternativa || alternativa === linha.descricao) continue;
      const r = casarCatalogo({ ...linha, codigo: "", descricao: alternativa }, codigoSugeridoPorIa);
      if (!r.base) continue;
      if (r.metodo === "codigo" || r.similaridade >= 0.6) {
        if (!melhor || !melhor.base || r.similaridade > melhor.similaridade) melhor = r;
      }
    }
    if (melhor) return melhor;
  }
  const t = tokens(linha.descricao);
  const codigo = (linha.codigo || "").replace(/\D/g, "");
  function correspondeDescricao(candidato: Set<string>, unidade: string): boolean {
    if (!codigo || t.size === 0) return true;
    const cabeca = Array.from(t)[0]!;
    // Regra estrita para o código sugerido pela 2ª passada da IA: ele precisa apontar para o mesmo produto.
    if (codigoSugeridoPorIa) {
      if (!unidadesCompativeis(linha.unidade, unidade, linha.descricao)) return false;
      return [...t].every((termo) => candidato.has(termo)) && (t.size >= 2 || candidato.size === t.size);
    }
    // Código lido na planta/planilha (ou inventado pela extração): vale só se for o mesmo produto
    // (cabeça igual ou 60% dos termos), na mesma unidade. Ex.: 88489 (pintura m²) não é "tinta látex 18L".
    const inter = [...t].filter((x) => candidato.has(x)).length;
    if (candidato.has(cabeca)) return true;
    return inter / t.size >= 0.6 && unidadesCompativeis(linha.unidade, unidade, linha.descricao);
  }
  if (codigo) {
    const indice = obterIndiceCatalogoMt();
    // Preço oficial SINAPI-MT tem prioridade: a lista fixa de insumos não pode trazer fornecedor/preço próprio.
    const porCodMt =
      indice.find((e) => e.codigoCaixa === codigo && e.item.origemRegistro?.startsWith("SINAPI_MT_")) ??
      indice.find((e) => e.codigoCaixa === codigo);
    if (porCodMt && correspondeDescricao(porCodMt.termosDescricao, porCodMt.unidade)) {
      return {
        base: modeloBaseDeItemCatalogoMt(porCodMt.item, codigoSugeridoPorIa),
        metodo: "codigo",
        similaridade: 1,
      };
    }

    // A lista fixa de insumos (com fornecedores de exemplo) não é consultada: só SINAPI-MT oficial e composições.
  }

  // 2. Busca abrangente no catálogo oficial SINAPI-MT (19.000 itens oficiais Caixa / IBGE)
  const qNorm = normalizarTexto(linha.descricao)
    .replace(/x/gi, " ")
    .replace(/[/\-"\x27,.]/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Mesma normalização do índice (singular, sinônimos) para "valas" casar com "VALA" e "reboco" com "EMBOÇO".
  const qToks = qNorm
    .split(" ")
    .filter((w) => w.length > 0 && !STOPWORDS.has(w))
    .map(normalizarTermo);
  if (qToks.length === 0) return { metodo: "nenhum", similaridade: 0 };

  const qNums = new Set(qToks.filter((w) => /^\d+$/.test(w)));
  const indice = obterIndiceCatalogoMt();
  let melhorMt: ItemCatalogoMt | undefined;
  let melhorScoreMt = 0;
  let melhorJaccardMt = 0;
  let melhorDistintivoMt = -1;
  const qDistintivos = qToks.filter((w) => !/^\d+$/.test(w) && w.length >= 5);

  // termosPrincipaisCobertos exige a cabeça do sintagma: só ela (descrição e produto) precisa ser varrida.
  const cabecas = new Set(cabecasDoProduto(linha.descricao));
  const cabecaGeral = Array.from(tokens(linha.descricao))[0];
  if (cabecaGeral) cabecas.add(cabecaGeral);
  const vistos = new Set<ItemCatalogoMt>();
  const candidatos: NonNullable<typeof catalogoMtIndex> = [];
  for (const c of cabecas) {
    for (const entry of indicePorTermo?.get(c) ?? []) {
      if (vistos.has(entry.item)) continue;
      vistos.add(entry.item);
      candidatos.push(entry);
    }
  }
  if (cabecas.size === 0) candidatos.push(...indice);

  for (const entry of candidatos) {
    if (!correspondeDescricao(entry.termosDescricao, entry.unidade)) continue;
    // Mesmas travas da segunda passada da IA: produto (cabeça do sintagma), medidas, material e qualificadores.
    if (!especificacaoCompativel(linha.descricao, entry.item)) continue;
    let inter = 0;
    let extraDim = 0;
    for (const token of qToks) {
      const isNum = /^\d+$/.test(token);
      if (entry.tokens.has(token)) {
        inter++;
        if (isNum) extraDim += 1.5;
      }
    }
    let penNum = 0;
    if (qNums.size > 0 && ![...qNums].some((n) => entry.numeros.has(n))) {
      penNum = 0.6;
    }

    let score = (inter + extraDim - penNum) / (qToks.length + extraDim);
    if (linha.unidade && entry.unidade) {
      if (unidadesCompativeis(linha.unidade, entry.unidade, linha.descricao)) score += 0.15;
      else if (linha.unidade.toLowerCase() !== "un" && linha.unidade.trim() !== "") score -= 0.35;
    }

    // Desempate: a descrição com mais termos em comum (menos termos estranhos) vence.
    let jaccard = 0;
    if (inter > 0) {
      const uniao = new Set([...qToks, ...entry.tokens]).size;
      jaccard = inter / uniao;
    }
    // Termos longos e alfabéticos da linha ("esgoto", "corrugado") pesam mais que números e unidades.
    let distintivos = 0;
    for (const w of qDistintivos) if (entry.tokens.has(w)) distintivos++;
    const venceEmpate =
      distintivos > melhorDistintivoMt || (distintivos === melhorDistintivoMt && jaccard > melhorJaccardMt);
    if (score > melhorScoreMt || (score === melhorScoreMt && venceEmpate)) {
      melhorScoreMt = score;
      melhorJaccardMt = jaccard;
      melhorDistintivoMt = distintivos;
      melhorMt = entry.item;
    }
  }

  const unidadeOk =
    !linha.unidade ||
    linha.unidade.toLowerCase() === "un" ||
    linha.unidade.trim() === "" ||
    (melhorMt ? unidadesCompativeis(linha.unidade, melhorMt.unidade, linha.descricao) : false);

  if (melhorMt && melhorScoreMt >= 0.35 && unidadeOk) {
    return {
      base: modeloBaseDeItemCatalogoMt(melhorMt, codigoSugeridoPorIa),
      metodo: "descricao",
      similaridade: Math.min(1, melhorScoreMt),
    };
  }

  return { metodo: "nenhum", similaridade: melhorScoreMt };
}

function escolherOpcao(opcoes: OpcaoMarcaModelo[], padrao: PadraoAcabamento): OpcaoMarcaModelo | undefined {
  return escolherOpcaoDePadrao(opcoes, padrao);
}

// ---------------------------------------------------------------------------
// Segunda passada com a IA: itens que o casamento determinístico não achou
// ---------------------------------------------------------------------------

/** Recebe um pedido em texto e devolve a resposta crua da IA (JSON em texto) ou null. */
export type { SeletorCorrespondenciaIa } from "./tipos-extracao-projeto-ia.ts";

let seletorCorrespondenciaIa: SeletorCorrespondenciaIa | null = null;

export function definirSeletorCorrespondenciaIa(fn: SeletorCorrespondenciaIa | null): void {
  seletorCorrespondenciaIa = fn;
}

const CANDIDATOS_POR_LINHA = 6;

/** Candidatos do catálogo SINAPI-MT por sobreposição de termos e unidade compatível. */
export function candidatosCatalogoPara(descricao: string, unidade: string): ItemCatalogoMt[] {
  const termos = tokens(descricao);
  if (termos.size === 0) return [];
  const pontuados: Array<{ item: ItemCatalogoMt; nota: number }> = [];
  for (const e of obterIndiceCatalogoMt()) {
    if (!(e.item.precoReferenciaCentavos > 0)) continue;
    let inter = 0;
    for (const t of termos) if (e.tokens.has(t)) inter++;
    if (inter < 2) continue;
    const unidadeOk = unidadesCompativeis(unidade, e.unidade) || unidade.toLowerCase().trim() === "un";
    if (!unidadeOk) continue;
    if (!termosPrincipaisCobertos(descricao, e.item)) continue;
    if (materialIncompativel(descricao, e.item) || qualificadorIncompativel(descricao, e.item)) continue;
    pontuados.push({ item: e.item, nota: inter / termos.size + (unidadesCompativeis(unidade, e.unidade) ? 0.2 : 0) });
  }
  pontuados.sort((a, b) => b.nota - a.nota);
  const vistos = new Set<string>();
  const saida: ItemCatalogoMt[] = [];
  for (const p of pontuados) {
    const chave = `${p.item.descricao} ${p.item.especificacaoTecnica ?? ""}`.trim().toLowerCase();
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(p.item);
    if (saida.length >= CANDIDATOS_POR_LINHA) break;
  }
  return saida;
}

const MATERIAIS_PRODUTO = [
  ["alumin", "aluminio"],
  ["madeira", "madeira"],
  ["pvc", "pvc"],
  ["ceramic", "ceramica"],
  ["metalic", "metalica"],
  ["porcelanato", "porcelanato"],
  ["vinil", "vinil"],
  ["fibrocimento", "fibrocimento"],
  ["concreto", "concreto"],
] as const;

/** Material do produto explícito na linha (ex.: "de alumínio") e o item é de outro material. */
export function materialIncompativel(
  descricao: string,
  item: Pick<ItemCatalogoMt, "descricao"> & { especificacaoTecnica?: string; tipo?: string },
): boolean {
  const linha = normalizarTexto(descricao);
  const cand = normalizarTexto(`${item.descricao} ${item.especificacaoTecnica ?? ""}`);
  for (const [chave] of MATERIAIS_PRODUTO) {
    if (!linha.includes(chave) || cand.includes(chave)) continue;
    if (MATERIAIS_PRODUTO.some(([outro]) => outro !== chave && cand.includes(outro))) return true;
  }
  return false;
}

/**
 * Qualificadores de produto que mudam o preço: se a linha exige um deles, o candidato precisa tê-lo;
 * se o candidato introduz um que a linha não pede (ex.: telha termoacústica para telha colonial), recusa.
 */
const QUALIFICADORES_EXIGIDOS = [
  "correr",
  "basculante",
  "maximar",
  "pivotante",
  "veneziana",
  "temperado",
  "estrutural",
  "laminado",
  "antiderrapante",
  "antirreflex",
  "colonial",
  "romana",
  "esmaltad",
  "porcelanato",
  "caixa acoplada",
  "vidro duplo",
  "vaso com caixa",
  "manual",
];

const QUALIFICADORES_INTRODUZIDOS = [
  "veneziana",
  "integrada",
  "teto",
  "temperado",
  "laminado",
  "colonial",
  "romana",
  "termoacustic",
  "sanduiche",
  "porcelanato",
  "vidro duplo",
  "instrusado",
  "manta",
  "topografic",
  "mecaniz",
  "retroescavadeira",
  "motorizad",
  "concreto",
  "cimento",
  "argamassa",
  "reboco",
  // Tinta de sinalização viária a base de solvente não é tinta acrílica/látex para parede.
  "solvent",
  "sinalizacao",
  "viari",
  // Tubo corrugado perfurado é de drenagem, não de esgoto sanitário.
  "corrugad",
  "perfurad",
  // Pintura de demarcação de vaga em estacionamento não é tinta de parede.
  "demarcacao",
  "vaga",
];

/** Alvo da aplicação ("para paredes" × "para piso"): tinta de piso não é tinta de parede. */
const ALVOS_APLICACAO: Array<[string, RegExp]> = [
  ["parede", /\bparedes?\b/],
  ["piso", /\bpisos?\b/],
  ["teto", /\btetos?\b/],
  ["cobertura", /\bcoberturas?\b|\btelhados?\b/],
];

function alvos(texto: string): Set<string> {
  return new Set(ALVOS_APLICACAO.filter(([, re]) => re.test(texto)).map(([n]) => n));
}

export function qualificadorIncompativel(
  descricao: string,
  item: Pick<ItemCatalogoMt, "descricao"> & { especificacaoTecnica?: string; tipo?: string; origemRegistro?: string },
): boolean {
  const semCorredica = (t: string) => t.replace(/corredi[cç]a/g, "correr");
  const linha = semCorredica(normalizarTexto(descricao));
  const cand = semCorredica(normalizarTexto(`${item.descricao} ${item.especificacaoTecnica ?? ""}`));
  // "Lavatório com coluna" não é "lavatório suspenso (sem coluna)".
  const complementos = (texto: string) =>
    Array.from(texto.matchAll(/\b(com|sem)\s+([a-z]+)/g)).map(([, modo, t]) => ({ modo, t: singular(t!) }));
  const doCand = complementos(cand);
  for (const c of complementos(linha)) {
    const oposto = c.modo === "com" ? "sem" : "com";
    if (doCand.some((d) => d.modo === oposto && d.t === c.t)) return true;
  }
  for (const q of QUALIFICADORES_EXIGIDOS) if (linha.includes(q) && !cand.includes(q)) return true;
  const alvosLinha = alvos(linha);
  if (alvosLinha.size > 0 && !/pintura/.test(linha)) {
    const alvosCand = alvos(cand);
    if (alvosCand.size > 0 && ![...alvosCand].some((a) => alvosLinha.has(a))) return true;
  }
  // Serviço de execução (composição SINAPI ou insumo de aplicação) sempre cita argamassa/concreto de
  // ligação na descrição: não é "produto diferente".
  const composicao = ehComposicao(item) || item.tipo === "servico";
  const ligacao = new Set(["concreto", "cimento", "argamassa", "reboco"]);
  for (const q of QUALIFICADORES_INTRODUZIDOS) {
    if (ligacao.has(q) && composicao) continue;
    if (!linha.includes(q) && cand.includes(q)) return true;
  }
  return false;
}

const SERVICOS_APLICACAO = ["emboco", "chapisco", "assentamento", "lastro", "contrapiso"];
const ehServicoAplicacao = (t: string) => SERVICOS_APLICACAO.some((s) => singular(s) === t);

/** O produto de um serviço SINAPI vem no início ("FABRICAÇÃO DE PONTALETES DE MADEIRA ...") ou após "para" ("REVESTIMENTO CERÂMICO PARA PISO ..."). */
function cabecaNoServico(cabeca: string, item: { descricao: string }): boolean {
  const doTexto = normalizarTexto(item.descricao)
    .replace(/x/gi, " ")
    .replace(/[^a-z0-9 ]/g, " ");
  if (Array.from(tokens(doTexto)).slice(0, 5).includes(cabeca)) return true;
  const posPara = doTexto.search(/\bpara\b/);
  return (
    posPara >= 0 &&
    Array.from(tokens(doTexto.slice(posPara + 4)))
      .slice(0, 2)
      .includes(cabeca)
  );
}

/** Cabeça do sintagma; "argamassa de reboco/emboço" é um serviço de reboco, não argamassa pronta. */
export function cabecasDoProduto(descricao: string): string[] {
  const produto = descricao.split(/\bpara\b/i)[0] ?? descricao;
  const cabecas = new Set<string>();
  for (const texto of [descricao, produto.length >= 3 ? produto : descricao]) {
    const alvo = Array.from(tokens(texto));
    const c = alvo[0];
    if (!c) continue;
    if (c === "argamassa") {
      const servico = alvo.slice(1).find(ehServicoAplicacao);
      cabecas.add(servico ?? c);
    } else cabecas.add(c);
  }
  return Array.from(cabecas);
}

/** A cabeça do sintagma ("telha", "piso", "porta") e ao menos metade dos termos precisam estar no candidato. */
export function termosPrincipaisCobertos(
  descricao: string,
  item: Pick<ItemCatalogoMt, "descricao"> & { especificacaoTecnica?: string; tipo?: string },
): boolean {
  // "Aço CA-50 10 mm para armação de baldrame": a finalidade ("para ...") não faz parte do produto.
  const produto = descricao.split(/\bpara\b/i)[0] ?? descricao;
  const alvo = Array.from(tokens(produto.length >= 3 ? produto : descricao));
  if (alvo.length === 0) return false;
  // "Argamassa de reboco/emboço": o produto é o serviço de reboco, não a argamassa pronta.
  let servicoDeArgamassa = false;
  if (alvo[0] === "argamassa") {
    const servico = alvo.slice(1).find(ehServicoAplicacao);
    if (servico) {
      servicoDeArgamassa = true;
      alvo.splice(alvo.indexOf(servico), 1);
      alvo[0] = servico;
    }
  }
  // Só a descrição do item: a especificação técnica às vezes é genérica ("Mão de obra especializada em ...").
  const doItem = tokens(item.descricao);
  if (!doItem.has(alvo[0]!)) return false;
  // O item precisa ser do mesmo produto: "telha" não é "cumeeira para telha" (sinônimo entre parênteses conta: "(VASO)").
  const cabecaItem = Array.from(tokens(item.descricao))[0];
  const sinonimo = Array.from(item.descricao.matchAll(/\(([^)]*)\)/g)).some((m) => tokens(m[1] ?? "").has(alvo[0]!));
  if (ehComposicao(item)) {
    // "FABRICAÇÃO E INSTALAÇÃO DE PONTALETES DE MADEIRA PARA TELHADOS": o produto vem depois do verbo,
    // antes da finalidade ("para ...").
    const produtoItem = (item.descricao.split(/\bpara\b/i)[0] ?? item.descricao).split(/\bem\s+[a-z]/i)[0] ?? "";
    const inicio = Array.from(tokens(produtoItem)).slice(0, 5);
    // "ARGAMASSA TRAÇO 1:2:8 ... PARA ASSENTAMENTO DE ALVENARIA" é a argamassa do serviço de assentamento.
    const argamassaDoServico =
      servicoDeArgamassa && cabecaItem === "argamassa" && doItem.has(alvo[0]!) && inicio.includes("argamassa");
    if (!inicio.includes(alvo[0]!) && !sinonimo && !argamassaDoServico && !cabecaNoServico(alvo[0]!, item))
      return false;
  } else if (cabecaItem && cabecaItem !== alvo[0] && !sinonimo) return false;
  const presentes = alvo.filter((t) => doItem.has(t)).length;
  // Metade dos termos e, com dois ou mais termos no produto, pelo menos dois deles (evita "concreto" genérico).
  if (presentes / alvo.length < 0.5 || presentes < Math.min(2, alvo.length)) return false;
  // O que vem entre parênteses detalha o produto: "telhado (caibros, ripas e terça)" precisa desses termos.
  const parenteses = Array.from(descricao.matchAll(/\(([^)]*)\)/g)).flatMap((m) => Array.from(tokens(m[1] ?? "")));
  if (parenteses.length >= 2) {
    const dentro = parenteses.filter((t) => doItem.has(t)).length;
    if (dentro < Math.ceil(parenteses.length / 2)) return false;
  }
  return true;
}

/** Todas as especificações pedidas precisam estar no item ("PEI MAIOR OU IGUAL A 4" conta como PEI 4). */
export function especificacoesAtendem(requisitos: string[], informadas: string[]): boolean {
  return requisitos.every((r) => informadas.includes(r));
}

export function especificacaoCompativel(
  descricao: string,
  item: Pick<ItemCatalogoMt, "descricao"> & { especificacaoTecnica?: string; tipo?: string; origemRegistro?: string },
): boolean {
  let requisitos = especificacoesComparaveis(descricao);
  // Concreto magro / lastro: no SINAPI oficial é especificado por traço (ex.: 1:4,5:4,5) e não declara fck no título.
  if (/\b(?:magro|lastro)\b/i.test(descricao) && /\b(?:magro|lastro)\b/i.test(item.descricao)) {
    requisitos = requisitos.filter((r) => !r.startsWith("fck:"));
  }
  const informadas = especificacoesComparaveis(`${item.descricao} ${item.especificacaoTecnica ?? ""}`);
  // Dimensões 2D/3D (ex.: 10x15 cm em verga): composições SINAPI oficiais usam espessura (ex.: "ESPESSURA DE 15 CM")
  // sem a forma "LxA". Se o candidato não declara dimensões 2D, medidasCompativeis já cuida para não bloquear.
  if (!informadas.some((i) => i.startsWith("dim:"))) {
    requisitos = requisitos.filter((r) => !r.startsWith("dim:"));
  }
  return (
    especificacoesAtendem(requisitos, informadas) &&
    medidasCompativeis(descricao, `${item.descricao} ${item.especificacaoTecnica ?? ""}`) &&
    termosPrincipaisCobertos(descricao, item) &&
    !materialIncompativel(descricao, item) &&
    !qualificadorIncompativel(descricao, item) &&
    !naturezaIncompativel(descricao, item)
  );
}

/** Cabeças de descrição que indicam serviço (execução na obra) em vez de insumo comprado. */
const CABECAS_SERVICO = new Set([
  "alvenaria",
  "escavacao",
  "aterro",
  "reaterro",
  "chapisco",
  "reboco",
  "emboco",
  "emassamento",
  "impermeabilizacao",
  "aplicacao",
  "servico",
  "elevacao",
  "assentamento",
  "lastro",
  "contrapiso",
  "forma",
  "escoramento",
  "demolicao",
  "pintura",
  "limpeza",
  "instalacao",
  "montagem",
  "armacao",
  "estrutura",
  "estrutural",
  "cobertura",
  "telhado",
  "telhamento",
  "fundacao",
  "fabricacao",
  "execucao",
  "fixacao",
  "ligacao",
  "passagem",
  "acoplamento",
  "entrada",
  "rasgo",
  "enchimento",
]);

/** Composição/serviço do catálogo não serve de preço para um insumo que se compra pronto. */
export function naturezaIncompativel(
  descricao: string,
  item: Pick<ItemCatalogoMt, "descricao"> & { tipo?: string },
): boolean {
  if (item.tipo !== "servico") return false;
  const cabeca = cabecasDoProduto(descricao)[0];
  if (cabeca === undefined || CABECAS_SERVICO.has(cabeca) || CABECAS_SERVICO_SINGULAR.has(cabeca)) return false;
  // "FIXAÇÃO DE TUBOS HORIZONTAIS ..." não é preço de tubo (a obra paga a barra, não a fixação).
  const cabecaItem = Array.from(tokens(item.descricao))[0];
  if (cabecaItem && CABECAS_NAO_PRODUTO.has(cabecaItem) && cabecaItem !== cabeca) return true;
  // "Sapata corrida" (produto pedido) não compra "ESCAVAÇÃO ... PARA SAPATA CORRIDA": o serviço é outro.
  if (
    cabecaItem &&
    (CABECAS_SERVICO.has(cabecaItem) || CABECAS_SERVICO_SINGULAR.has(cabecaItem)) &&
    cabecaItem !== cabeca
  )
    return true;
  // "Piso cerâmico 45x45" compra o serviço "REVESTIMENTO CERÂMICO PARA PISO ... 45X45".
  return !(ehComposicao(item) && cabecaNoServico(cabeca, item));
}

const CABECAS_SERVICO_SINGULAR = new Set(Array.from(CABECAS_SERVICO).map(singular));

/** Serviços que não nomeiam o produto executado ("fixação de tubo" não é o preço do tubo). */
const CABECAS_NAO_PRODUTO = new Set(["fixacao", "ligacao", "acoplamento", "passagem", "rasgo", "enchimento"]);

/**
 * Para cada linha sem correspondência determinística, a IA escolhe (ou recusa) um candidato real do
 * catálogo SINAPI-MT. Uma escolha é aceita só com unidade compatível e especificações (fck, PEI, medidas)
 * conferidas; caso contrário o item continua "A cotar".
 */
export async function sugerirCorrespondenciasIa(
  linhas: Array<{ descricao: string; unidade: string; codigo?: string }>,
  timeoutMs = 45_000,
): Promise<Map<number, ItemCatalogoMt>> {
  const saida = new Map<number, ItemCatalogoMt>();
  if (!seletorCorrespondenciaIa || linhas.length === 0) return saida;
  const alvo: Array<{ idx: number; linha: (typeof linhas)[number]; candidatos: ItemCatalogoMt[] }> = [];
  linhas.forEach((linha, idx) => {
    if (casarCatalogo({ codigo: linha.codigo ?? "", descricao: linha.descricao, unidade: linha.unidade }, true).base)
      return;
    const candidatos = candidatosCatalogoPara(linha.descricao, linha.unidade);
    if (candidatos.length > 0) alvo.push({ idx, linha, candidatos });
  });
  if (alvo.length === 0) return saida;
  const pedido = [
    "Você é o orçamentista da Guimarães Construtora. Para cada ITEM abaixo, escolha no máximo um CANDIDATO do catálogo SINAPI-MT que seja o mesmo produto/serviço, na mesma natureza (material com material, serviço com serviço) e com a mesma especificação (resistência, tipo, medidas).",
    "Se nenhum candidato servir, use null. Não force uma correspondência: um item sem preço é aceitável, um item com preço errado não.",
    'Responda somente JSON: {"escolhas":[{"id":"<id numérico do item, ex.: 3>","candidato":"<letra do candidato>"|null,"motivo":"curto"}]}.',
    "",
    ...alvo.map(({ idx, linha, candidatos }) => {
      const letras = candidatos.map((c, i) => `   ${"abcdef"[i]}) ${c.descricao} (${c.unidade})`).join("\n");
      return `ITEM ${idx} (id=${idx}): ${linha.descricao} (${linha.unidade})\nCANDIDATOS:\n${letras}`;
    }),
  ].join("\n");
  let texto: string | null = null;
  try {
    texto = await seletorCorrespondenciaIa(pedido, timeoutMs);
  } catch {
    return saida;
  }
  if (!texto) return saida;
  let escolhas: unknown;
  try {
    const limpo = texto
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    const ini = limpo.indexOf("{");
    const fim = limpo.lastIndexOf("}");
    escolhas = JSON.parse(ini >= 0 ? limpo.slice(ini, fim + 1) : limpo);
  } catch {
    return saida;
  }
  const lista = (escolhas as { escolhas?: Array<{ id?: unknown; candidato?: unknown }> })?.escolhas;
  if (!Array.isArray(lista)) return saida;
  const porIdx = new Map(alvo.map((a) => [String(a.idx), a]));
  for (const e of lista) {
    const a = porIdx.get(String(e?.id ?? "").match(/\d+/)?.[0] ?? "");
    if (!a) continue;
    const letra = String(e?.candidato ?? "")
      .trim()
      .toLowerCase();
    if (!letra || letra === "null" || letra === "nenhum") continue;
    const pos = "abcdef".indexOf(letra[0] ?? "");
    const item = pos >= 0 ? a.candidatos[pos] : undefined;
    if (!item) continue;
    if (!unidadesCompativeis(a.linha.unidade, item.unidade)) continue;
    if (!especificacaoCompativel(a.linha.descricao, item)) continue;
    saida.set(a.idx, item);
  }
  return saida;
}

function escolherOpcaoDePadrao(opcoes: OpcaoMarcaModelo[], padrao: PadraoAcabamento): OpcaoMarcaModelo | undefined {
  const equiv =
    padrao === "mcmv"
      ? "economico"
      : padrao === "medio_padrao"
        ? "padrao"
        : padrao === "alto_padrao" || padrao === "luxo" || padrao === "super_luxo" || padrao === "top_luxo"
          ? "premium"
          : padrao;
  return (
    opcoes.find((o) => o.padrao === padrao) ||
    opcoes.find((o) => o.padrao === equiv) ||
    opcoes.find((o) => o.padrao === "padrao") ||
    opcoes[0]
  );
}

export interface EntradaDetalhamentoQuantitativos {
  nomeProjeto: string;
  obraDestino?: string;
  cidadeDestino?: string;
  ufDestino?: string;
  distanciaKmHubTangara?: number;
  areaConstruidaM2?: number;
  areaTerrenoM2?: number;
  padraoConstrucao?: PadraoAcabamento;
  tipoImovel?: string;
  numeroPavimentos?: number;
  formatoArquivo?: ProjetoDetalhamentoKyttoIa["formatoArquivo"];
  nomeArquivoOrigem?: string;
  arquivosAnexos?: ArquivoProjetoAnexado[];
  tamanhoBytes?: number;
  responsavelTecnico?: string;
  artRrtNumero?: string;
  linhas: Array<Omit<LinhaQuantitativoLida, "linha"> & { linha?: number }>;
  /** Quando a lista veio da leitura do projeto pela IA. */
  resumoIa?: string;
  modeloIa?: string;
  observacoesIa?: string[];
  arquivosLidos?: string[];
  evidenciasPecas?: EvidenciaPecaProjeto[];
  somenteProjeto?: boolean;
  /** Correspondências escolhidas pela IA para linhas sem casamento determinístico (índice da linha). */
  correspondenciasIa?: Map<number, ItemCatalogoMt>;
}

export interface DiagnosticoQuantitativosReais {
  origem: "PLANILHA_REAL" | "PROJETO_IA";
  modeloIa?: string;
  resumoIa?: string;
  observacoesIa?: string[];
  arquivosLidos?: string[];
  evidenciasPecas?: EvidenciaPecaProjeto[];
  linhasLidas: number;
  casadasPorCodigo: number;
  casadasPorDescricao: number;
  casadasPelaIa?: number;
  semCasamento: number;
  semPreco: number;
}

export type ProjetoComDiagnostico = ProjetoDetalhamentoKyttoIa & {
  diagnosticoQuantitativos: DiagnosticoQuantitativosReais;
  entradaOrcamento?: Omit<EntradaDetalhamentoQuantitativos, "somenteProjeto">;
};

/** Monta a BOM completa a partir dos quantitativos reais da planilha. */
export function executarDetalhamentoQuantitativosReais(
  params: EntradaDetalhamentoQuantitativos,
): ProjetoComDiagnostico {
  const padrao: PadraoAcabamento = params.padraoConstrucao || "padrao";
  const cidade = params.cidadeDestino || "Tangará da Serra";
  const uf = params.ufDestino || "MT";
  const distanciaKm =
    params.distanciaKmHubTangara !== undefined
      ? params.distanciaKmHubTangara
      : cidade.toLowerCase().includes("cuiab")
        ? 240
        : 6.5;
  const pavimentos = Math.max(1, params.numeroPavimentos || 1);
  const nomeArquivo = params.nomeArquivoOrigem || `Quantitativos_${Date.now()}.csv`;
  const tamanhoBytes = params.tamanhoBytes || 0;
  const cfgPadrao = CONFIG_PADROES_IMOVEL[padrao];

  let casadasCodigo = 0;
  let casadasDescricao = 0;
  let casadasPelaIa = 0;
  let semCasamento = 0;
  let semPreco = 0;

  const itens: ItemMaterialDetalhamento[] = params.linhas.map((l, idx) => {
    const janelaSemConferencia = Boolean(params.modeloIa) && /\bjanelas?\b/i.test(l.descricao);
    let casamento: { metodo: "codigo" | "descricao" | "nenhum"; base: ModeloBaseInsumo | undefined } = {
      metodo: "nenhum",
      base: undefined,
    };
    if (!params.somenteProjeto && !janelaSemConferencia) {
      const achado = casarCatalogo(l, Boolean(params.modeloIa));
      casamento = { metodo: achado.metodo, base: achado.base };
    }
    const sugeridaPelaIa =
      !casamento.base && !params.somenteProjeto && !janelaSemConferencia
        ? params.correspondenciasIa?.get(idx)
        : undefined;
    if (sugeridaPelaIa) casamento = { metodo: "descricao", base: modeloBaseDeItemCatalogoMt(sugeridaPelaIa, true) };
    const u = normalizarUnidade(l.unidade);
    // Unidade do item incompatível com a do catálogo (ex.: "un" de bloco vs "milheiro", "m" de cabo vs "rolo 100m"):
    // não usar o preço do catálogo, pois o custo sairia fora da realidade.
    const conversao = casamento.base ? fatorConversaoUnidade(u.bom, casamento.base.unidade, l.descricao) : null;
    let requisitos = params.modeloIa || sugeridaPelaIa ? especificacoesComparaveis(l.descricao) : [];
    if (
      casamento.base &&
      /\b(?:magro|lastro)\b/i.test(l.descricao) &&
      /\b(?:magro|lastro)\b/i.test(casamento.base.descricao)
    ) {
      requisitos = requisitos.filter((r) => !r.startsWith("fck:"));
    }
    const opcoesCompativeis = casamento.base?.opcoesMarcas.filter((op) => {
      const informadas = especificacoesComparaveis(`${op.modelo} ${op.especificacao}`);
      let req = requisitos;
      if (!informadas.some((i) => i.startsWith("dim:"))) {
        req = req.filter((r) => !r.startsWith("dim:"));
      }
      return especificacoesAtendem(req, informadas);
    });
    const base =
      conversao === null || (requisitos.length > 0 && !opcoesCompativeis?.length) ? undefined : casamento.base;
    const metodo: typeof casamento.metodo = base ? casamento.metodo : "nenhum";
    const unidade = base ? base.unidade : u.bom;
    const fatorUnidade = base ? (conversao ?? 1) : 1;
    const qtdLiquida = Math.round(l.quantidade * fatorUnidade * 1000) / 1000;
    const perda = base ? base.perdaTecnicaPadrao : 0;
    const qtdFinal = base ? Math.ceil(qtdLiquida * (1 + perda / 100)) : qtdLiquida;

    if (metodo === "codigo") casadasCodigo++;
    else if (metodo === "descricao" && sugeridaPelaIa) casadasPelaIa++;
    else if (metodo === "descricao") casadasDescricao++;
    else semCasamento++;

    let opcoes: OpcaoMarcaModelo[] = [];
    let escolhida: OpcaoMarcaModelo | undefined;
    if (base) {
      opcoes = (opcoesCompativeis ?? base.opcoesMarcas).map((op, opIdx) => {
        const acrescimo = base.tipoItem === "MATERIAL" && distanciaKm > 20 ? (distanciaKm - 20) * 0.0035 : 0;
        return {
          id: `OPT-${idx + 1}-${opIdx + 1}`,
          marca: op.marca,
          modelo: op.modelo,
          padrao: op.padrao,
          precoUnitarioCentavos: op.precoBaseCentavos,
          fornecedorId: `FORN-${op.cnpj.replace(/\D/g, "").slice(0, 8)}`,
          fornecedorNome: op.fornecedorNome,
          localidadeFornecedor: op.localidade,
          cnpjFornecedor: op.cnpj,
          prazoEntregaDias: op.prazoDias + (distanciaKm > 100 && base.tipoItem === "MATERIAL" ? 1 : 0),
          freteUnitarioCentavos:
            base.tipoItem === "MATERIAL" ? Math.round(op.freteUnitarioCentavos * (1 + acrescimo)) : 0,
          tipoFrete: base.tipoItem === "SERVICO" ? "CIF" : op.tipoFrete,
          transportadoraOuModal: op.modal,
          especificacaoTecnica: op.especificacao,
          garantiaMeses: op.garantiaMeses,
          conformidadeAbnt: op.abnt,
          vantagemCompetitiva: op.vantagem,
        } satisfies OpcaoMarcaModelo;
      });
      escolhida = escolherOpcao(opcoes, padrao);
    }

    const ehAcabamento =
      base &&
      (base.etapa === "REVESTIMENTO" ||
        base.etapa === "PISOS" ||
        base.etapa === "LOUCAS_METAIS" ||
        base.etapa === "ESQUADRIAS" ||
        base.etapa === "PINTURA" ||
        base.etapa === "SERVICOS_COMPLEMENTARES" ||
        base.etapa === "IMPERMEABILIZACAO" ||
        base.etapa === "ELETRICA");

    let precoUnitarioCentavos = escolhida?.precoUnitarioCentavos ?? 0;
    if (!params.modeloIa && ehAcabamento && cfgPadrao && cfgPadrao.fatorAcabamento !== 1) {
      precoUnitarioCentavos = Math.round(precoUnitarioCentavos * cfgPadrao.fatorAcabamento);
    }
    // Preço informado na planilha (compra real) prevalece sobre a referência.
    if (!params.somenteProjeto && l.precoUnitarioCentavos && l.precoUnitarioCentavos > 0)
      precoUnitarioCentavos = Math.round(l.precoUnitarioCentavos / fatorUnidade);
    if (precoUnitarioCentavos <= 0) semPreco++;

    const freteUnit = escolhida?.freteUnitarioCentavos ?? 0;
    const subtotalMateriais = Math.round(qtdFinal * precoUnitarioCentavos);
    const subtotalFrete = Math.round(qtdFinal * freteUnit);
    const etapa = classificarEtapa(l.descricao, l.etapa);
    const pesoUnit = base?.pesoUnitarioKg ?? 0;
    const volUnit = base?.volumeUnitarioM3 ?? 0;

    return {
      id: `QT-${(idx + 1).toString().padStart(4, "0")}`,
      tipoItem:
        base?.tipoItem ?? (/\bservico|mao de obra|mão de obra|execucao/i.test(l.descricao) ? "SERVICO" : "MATERIAL"),
      etapa,
      etapaNome: ETAPAS_OBRA_NOMES[etapa],
      codigoSinapi: (params.modeloIa ? base?.codigoSinapi : l.codigo || base?.codigoSinapi) || "",
      ncm: base?.ncm ?? "",
      descricao: l.descricao,
      especificacaoProjeto: escolhida?.especificacaoTecnica ?? l.descricao,
      unidade,
      quantidadeLiquidaProjeto: qtdLiquida,
      perdaTecnicaPercentual: perda,
      quantidadeFinal: qtdFinal,
      pesoUnitarioKg: pesoUnit,
      pesoTotalKg: Math.round(qtdFinal * pesoUnit * 10) / 10,
      volumeUnitarioM3: volUnit,
      volumeTotalM3: Math.round(qtdFinal * volUnit * 100) / 100,
      opcaoSelecionadaId: escolhida?.id ?? "",
      marcaAtual: escolhida?.marca ?? "A cotar no mercado",
      modeloAtual: escolhida?.modelo ?? "Sem referência — item da planilha sem correspondência no catálogo SINAPI",
      padraoAtual: padrao,
      precoUnitarioCentavos,
      subtotalMateriaisCentavos: subtotalMateriais,
      freteUnitarioCentavos: freteUnit,
      subtotalFreteCentavos: subtotalFrete,
      totalGeralItemCentavos: subtotalMateriais + subtotalFrete,
      fornecedorCotado: escolhida?.fornecedorNome ?? "—",
      localidadeFornecedor: escolhida?.localidadeFornecedor ?? "—",
      prazoEntregaDias: escolhida?.prazoEntregaDias ?? 5,
      tipoFrete: escolhida?.tipoFrete ?? "FOB",
      transportadoraOuModal: escolhida?.transportadoraOuModal ?? "Retirada no fornecedor",
      opcoesDisponiveis: opcoes,
      analiseKyttoIa:
        metodo === "nenhum"
          ? "Item lido da planilha de quantitativos da obra. Sem correspondência no catálogo SINAPI: cotar no mercado antes de comprar."
          : `Item lido da planilha e casado ao catálogo SINAPI ${l.codigo || base?.codigoSinapi} por ${metodo === "codigo" ? "código" : "descrição"}.`,
    } satisfies ItemMaterialDetalhamento;
  });

  const padraoConfig = (CONFIG_PADROES_IMOVEL as Record<string, { cubMedioM2Centavos?: number } | undefined>)[padrao];
  const cubM2 =
    params.areaConstruidaM2 && params.areaConstruidaM2 > 0 && padraoConfig?.cubMedioM2Centavos
      ? params.areaConstruidaM2 * padraoConfig.cubMedioM2Centavos * 100 // materiais ≈ 40–50% do custo/m²
      : 0;
  const saneado = sanearQuantidadesPorOrcamento(itens, cubM2 * 2);
  const { itensComAbc, curvaAbcResumo } = calcularCurvaAbcDetalhamento(saneado.itens);
  const ehMaterial = (i: ItemMaterialDetalhamento) => i.tipoItem === "MATERIAL" || !i.tipoItem;
  const totalMateriaisCentavos = itensComAbc.filter(ehMaterial).reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
  const totalServicosCentavos = itensComAbc
    .filter((i) => !ehMaterial(i))
    .reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
  const totalFretesCentavos = itensComAbc.reduce((a, i) => a + i.subtotalFreteCentavos, 0);
  const totalGeralCentavos = totalMateriaisCentavos + totalServicosCentavos + totalFretesCentavos;
  const areaM2 =
    params.areaConstruidaM2 && params.areaConstruidaM2 > 0
      ? params.areaConstruidaM2
      : Math.max(1, Math.round(totalMateriaisCentavos / 100 / 4552));
  const custoPorM2Centavos = Math.round(totalGeralCentavos / areaM2);
  const prazoConsolidadoDias = Math.max(...itensComAbc.map((i) => i.prazoEntregaDias), 5);
  const estimativaSinapiMtCentavos = Math.round(totalMateriaisCentavos * 1.155 + totalServicosCentavos * 1.08);
  const economia = Math.max(0, estimativaSinapiMtCentavos - (totalMateriaisCentavos + totalServicosCentavos));
  const percentualEconomia =
    estimativaSinapiMtCentavos > 0 ? Math.round((economia / estimativaSinapiMtCentavos) * 1000) / 10 : 0;

  const etapasLista = Object.keys(ETAPAS_OBRA_NOMES) as EtapaObraDetalhamento[];
  const resumoPorEtapa = {} as ProjetoDetalhamentoKyttoIa["resumoPorEtapa"];
  for (const et of etapasLista) {
    const it = itensComAbc.filter((i) => i.etapa === et);
    const subMat = it.filter(ehMaterial).reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
    const subServ = it.filter((i) => !ehMaterial(i)).reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
    const subFr = it.reduce((a, i) => a + i.subtotalFreteCentavos, 0);
    resumoPorEtapa[et] = {
      etapa: et,
      etapaNome: ETAPAS_OBRA_NOMES[et],
      totalItens: it.length,
      totalMateriaisCentavos: subMat,
      totalServicosCentavos: subServ,
      totalFreteCentavos: subFr,
      totalGeralCentavos: subMat + subServ + subFr,
      prazoMaximoDias: it.length ? Math.max(...it.map((i) => i.prazoEntregaDias)) : 0,
    };
  }

  const fornecedores = new Set(itensComAbc.map((i) => i.fornecedorCotado).filter((f) => f !== "—"));
  const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const viaIa = Boolean(params.modeloIa);
  const parecer =
    (viaIa
      ? `Lista de materiais composta pela IA (${params.modeloIa}) a partir do PROJETO enviado (${(params.arquivosLidos ?? [nomeArquivo]).join(", ")}). `
      : `Lista de materiais gerada a partir da PLANILHA DE QUANTITATIVOS da obra (${nomeArquivo}). `) +
    `${itensComAbc.length} linhas lidas: ${casadasCodigo} casadas pelo código SINAPI, ${casadasDescricao} pela descrição${casadasPelaIa > 0 ? `, ${casadasPelaIa} escolhidas pela IA entre candidatos do catálogo` : ""} e ${semCasamento} sem correspondência no catálogo (marcadas "A cotar"). Catálogo SINAPI-MT carregado nesta execução: ${obterIndiceCatalogoMt().length.toLocaleString("pt-BR")} itens. ` +
    `${semPreco} itens ainda sem preço. ` +
    (totalGeralCentavos > 0
      ? `Custo estimado dos itens com referência: R$ ${brl(totalGeralCentavos)} (R$ ${brl(custoPorM2Centavos)}/m² sobre ${areaM2} m²). `
      : "") +
    (params.resumoIa ? `Leitura do projeto: ${params.resumoIa} ` : "") +
    (params.observacoesIa?.length ? `Premissas: ${params.observacoesIa.slice(0, 6).join("; ")}. ` : "") +
    "Os quantitativos vêm do seu projeto; os preços são referências do catálogo SINAPI e devem ser confirmados na cotação.";

  return {
    id: `KYTTO-QT-${Date.now().toString().slice(-8)}`,
    tenantId: "tenant-guimaraes",
    empresaId: "empresa-construtora",
    nomeProjeto: params.nomeProjeto,
    obraDestino: params.obraDestino || `${params.nomeProjeto} - Canteiro ${cidade}/${uf}`,
    cidadeDestino: cidade,
    ufDestino: uf,
    distanciaKmHubTangara: distanciaKm,
    formatoArquivo: params.formatoArquivo || "CSV",
    nomeArquivoOrigem: nomeArquivo,
    arquivosAnexos: params.arquivosAnexos ?? [],
    pranchasVisuais: gerarPranchasComplementaresProjetoIa({
      idProjeto: `PROJ-${Date.now().toString().slice(-6)}`,
      nomeProjeto: params.nomeProjeto,
      areaConstruidaM2: areaM2,
      areaTerrenoM2: params.areaTerrenoM2,
      padraoConstrucao: padrao,
      cidadeDestino: cidade,
      ufDestino: uf,
      responsavelTecnico: params.responsavelTecnico,
      artRrtNumero: params.artRrtNumero,
      numeroPavimentos: pavimentos,
    }),
    arquivosPdfExecutivos: gerarArquivosPdfComplementaresProjetoIa({
      idProjeto: `PROJ-${Date.now().toString().slice(-6)}`,
      nomeProjeto: params.nomeProjeto,
      areaConstruidaM2: areaM2,
    }),
    arquivoBimIfc: {
      nomeArquivo: `${params.nomeProjeto.replace(/\s+/g, "_")}_BIM_IFC4.ifc`,
      url:
        "data:application/x-step;charset=utf-8," +
        encodeURIComponent(
          gerarArquivoIfcProjeto({
            nomeProjeto: params.nomeProjeto,
            areaConstruidaM2: areaM2,
            cidadeDestino: cidade,
            responsavelTecnico: params.responsavelTecnico,
            artRrtNumero: params.artRrtNumero,
          }),
        ),
      tamanhoBytes: Math.round(areaM2 * 520),
    },
    tamanhoBytes,
    hashArquivoSha256: createHash("sha256")
      .update(
        `${nomeArquivo}:${params.linhas
          .map((l) => `${l.codigo}|${l.descricao}|${l.quantidade}`)
          .join(";")
          .slice(0, 200000)}`,
      )
      .digest("hex"),
    areaConstruidaM2: areaM2,
    areaTerrenoM2: params.areaTerrenoM2 ?? areaM2 * 2.2,
    padraoConstrucao: padrao,
    tipoImovel: params.tipoImovel || (pavimentos > 1 ? "Residencial Multifamiliar" : "Residencial Térrea"),
    numeroPavimentos: pavimentos,
    responsavelTecnico: params.responsavelTecnico || "Engenharia Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || (viaIa ? "Pendente" : `ART-MT-2026${Date.now().toString().slice(-6)}`),
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString(),
    modeloIaUtilizado: params.modeloIa
      ? `${params.modeloIa} (leitura do projeto) + catálogo SINAPI/Guimarães`
      : "Leitura direta da planilha de quantitativos + catálogo SINAPI/Guimarães",
    precisaoIaPercentual: viaIa ? 85 : 100,
    parecerGeralKyttoIa: params.somenteProjeto
      ? "Projeto preliminar elaborado. Orçamento aguardando revisão da base."
      : parecer,
    curvaAbc: {
      totalClasseACentavos: curvaAbcResumo.valorItensACentavos,
      itensClasseA: curvaAbcResumo.qtdItensA,
      percentualClasseA: curvaAbcResumo.percentualValorA,
      totalClasseBCentavos: curvaAbcResumo.valorItensBCentavos,
      itensClasseB: curvaAbcResumo.qtdItensB,
      percentualClasseB: curvaAbcResumo.percentualValorB,
      totalClasseCCentavos: curvaAbcResumo.valorItensCCentavos,
      itensClasseC: curvaAbcResumo.qtdItensC,
      percentualClasseC: curvaAbcResumo.percentualValorC,
    },
    resumoFinanceiro: {
      totalMateriaisCentavos,
      totalServicosCentavos,
      totalFretesCentavos,
      totalGeralCentavos,
      custoPorM2Centavos,
      pesoTotalCargasKg: itensComAbc.reduce((a, i) => a + i.pesoTotalKg, 0),
      volumeTotalCargasM3: Math.round(itensComAbc.reduce((a, i) => a + i.volumeTotalM3, 0) * 100) / 100,
      prazoConsolidadoDias,
      economiaEstimadaVsSinapiOficialCentavos: economia,
      percentualEconomia,
      quantidadeItensTotal: itensComAbc.length,
      quantidadeMateriais: itensComAbc.filter(ehMaterial).length,
      quantidadeServicos: itensComAbc.filter((i) => !ehMaterial(i)).length,
      quantidadeFornecedoresEnvolvidos: fornecedores.size,
      curvaAbc: curvaAbcResumo,
    },
    resumoPorEtapa,
    itens: itensComAbc,
    diagnosticoQuantitativos: {
      origem: viaIa ? "PROJETO_IA" : "PLANILHA_REAL",
      ...(viaIa
        ? {
            modeloIa: params.modeloIa,
            resumoIa: params.resumoIa,
            observacoesIa: params.observacoesIa,
            arquivosLidos: params.arquivosLidos,
            evidenciasPecas: params.evidenciasPecas,
          }
        : {}),
      linhasLidas: params.linhas.length,
      casadasPorCodigo: casadasCodigo,
      casadasPorDescricao: casadasDescricao,
      casadasPelaIa,
      semCasamento,
      semPreco,
    },
  };
}
