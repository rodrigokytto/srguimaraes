import { normalizarTexto } from "./regras.ts";
import type { FiltrosBusca, TipoImovel } from "./tipos.ts";

/**
 * Entende a busca escrita do jeito da pessoa, sem IA externa:
 * "casa 3 quartos com piscina no jardim itália até 800 mil" → filtros.
 * Devolve também o que foi entendido, para o site mostrar em chips.
 */
export interface Entendido {
  tipo: "finalidade" | "tipo" | "quartos" | "vagas" | "preco" | "bairro" | "caracteristica" | "condicao" | "codigo" | "area";
  rotulo: string;
}

const TIPOS: [RegExp, TipoImovel[], string][] = [
  [/\bcasas? (em|de) condominio\b|\bcondominio fechado\b/, ["casa_condominio"], "Casa em condomínio"],
  [/\bsobrados?\b/, ["sobrado"], "Sobrado"],
  [/\bcasas?\b|\bresidencia/, ["casa", "casa_condominio", "sobrado"], "Casa"],
  [/\bapartamentos?\b|\bapto\b|\bap\b/, ["apartamento"], "Apartamento"],
  [/\bkit ?nets?\b|\bkitinete|\bconjugad/, ["kitnet"], "Kitnet"],
  [/\bterrenos?\b|\blotes?\b|\bdatas?\b/, ["terreno"], "Terreno"],
  [/\bchacaras?\b|\bpesqueiros?\b/, ["chacara"], "Chácara"],
  [/\bsitios?\b/, ["sitio"], "Sítio"],
  [/\bfazendas?\b|\barea rural\b|\brural\b/, ["fazenda", "sitio", "chacara"], "Área rural"],
  [/\bsalas?( comerciais?| comercial)?\b|\bpontos? comercia|\bloja\b/, ["sala_comercial", "predio_comercial"], "Comercial"],
  [/\bbarrac(ao|oes)\b|\bgalpao\b|\bgalpoes\b/, ["barracao"], "Barracão"],
  [/\bpredios?\b/, ["predio_comercial"], "Prédio"],
];

const ITENS: [RegExp, string][] = [
  [/piscina/, "Piscina"],
  [/churrasqueira/, "Churrasqueira"],
  [/gourmet/, "Espaço gourmet"],
  [/energia solar|placa solar|painel solar|solar/, "Energia solar"],
  [/mobiliad/, "Mobiliado"],
  [/planejad/, "Móveis planejados"],
  [/closet/, "Closet"],
  [/varanda|sacada/, "Varanda"],
  [/ar condicionado|ar-condicionado|climatizad/, "Ar-condicionado"],
  [/edicula/, "Edícula"],
  [/escritorio|home office/, "Escritório"],
  [/poco artesiano/, "Poço artesiano"],
  [/cerca eletrica/, "Cerca elétrica"],
  [/portao eletronico|portao automatico/, "Portão eletrônico"],
  [/\brio\b|corrego|represa|tanque/, "Água na propriedade"],
];

const NUMEROS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5 };

/** "800 mil" → 800000; "1,2 milhão" → 1200000; "2.500" → 2500; "350k" → 350000 */
function valor(numero: string, unidade?: string): number {
  let n = Number(numero.replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
  const u = (unidade ?? "").trim();
  if (/^(mil|k)$/.test(u)) n *= 1000;
  else if (/^(mi|milhao|milhoes|milhão|milhões)/.test(u)) n *= 1_000_000;
  return Math.round(n);
}

export function interpretarBusca(texto: string, bairrosConhecidos: string[]): { filtros: FiltrosBusca; entendido: Entendido[] } {
  const t = ` ${normalizarTexto(texto).replace(/[!?;:]/g, " ").replace(/\s+/g, " ")} `;
  const filtros: FiltrosBusca = {};
  const entendido: Entendido[] = [];

  const codigo = t.match(/\b([a-z]{2}) ?(\d{3,5})\b/);
  if (codigo && ["ca", "cc", "so", "ap", "ki", "te", "ch", "si", "fa", "sa", "ba", "pr", "ou"].includes(codigo[1]!)) {
    filtros.texto = `${codigo[1]!.toUpperCase()}${codigo[2]}`;
    entendido.push({ tipo: "codigo", rotulo: `Código ${filtros.texto}` });
    return { filtros, entendido };
  }

  // Bairro primeiro: o nome mais longo citado (com ou sem "jardim", "vila", "parque"...).
  const candidatos = bairrosConhecidos
    .map((b) => ({ b, n: normalizarTexto(b), curto: normalizarTexto(b).replace(/^(jardim|jd|vila|parque|residencial|condominio) /, "") }))
    .map((c) => ({ ...c, exato: t.includes(` ${c.n} `) }))
    .filter((c) => c.exato || (c.curto.length >= 5 && t.includes(` ${c.curto} `)))
    .sort((x, y) => Number(y.exato) - Number(x.exato) || y.n.length - x.n.length);
  const bairro = candidatos[0];
  // O resto do texto, sem o bairro, evita "Rio Preto" virar rio e "Vila Alta III" virar quartos.
  const r = bairro ? t.replace(` ${bairro.n} `, " ").replace(` ${bairro.curto} `, " ") : t;

  if (/\b(alugar|aluguel|locacao|locar|alugo)\b/.test(r)) {
    filtros.finalidade = "aluguel";
    entendido.push({ tipo: "finalidade", rotulo: "Alugar" });
  } else if (/\b(comprar|compra|venda|financiar|adquirir)\b/.test(r)) {
    filtros.finalidade = "venda";
    entendido.push({ tipo: "finalidade", rotulo: "Comprar" });
  }

  for (const [re, tipos, rotulo] of TIPOS) {
    if (re.test(r)) {
      filtros.tipos = tipos;
      entendido.push({ tipo: "tipo", rotulo });
      break;
    }
  }

  const q = r.match(/\b(\d|um|uma|dois|duas|tres|quatro|cinco) ?(quartos?|dormitorios?|suites?)\b/);
  if (q) {
    const n = NUMEROS[q[1]!] ?? Number(q[1]);
    const suite = q[2]!.startsWith("suite");
    filtros.quartosMin = n;
    if (suite) filtros.suitesMin = n;
    entendido.push({ tipo: "quartos", rotulo: `${n}+ ${suite ? (n > 1 ? "suítes" : "suíte") : n > 1 ? "quartos" : "quarto"}` });
  } else if (/\bsuites?\b/.test(r)) {
    filtros.suitesMin = 1;
    entendido.push({ tipo: "quartos", rotulo: "Com suíte" });
  }
  const v = r.match(/\b(\d|uma|duas|tres) ?vagas?\b/);
  if (v) {
    filtros.vagasMin = NUMEROS[v[1]!] ?? Number(v[1]);
    entendido.push({ tipo: "vagas", rotulo: `${filtros.vagasMin}+ ${filtros.vagasMin > 1 ? "vagas" : "vaga"}` });
  } else if (/\bgaragem\b/.test(r)) {
    filtros.vagasMin = 1;
    entendido.push({ tipo: "vagas", rotulo: "Com garagem" });
  }
  const a = r.match(/\b([\d.,]+) ?(m2|m²|metros|hectares?|ha)\b/);
  if (a) {
    const n = valor(a[1]!) * (/^h/.test(a[2]!) ? 10_000 : 1);
    if (n > 0) {
      filtros.areaMin = n;
      entendido.push({ tipo: "area", rotulo: n >= 10_000 ? `${(n / 10_000).toLocaleString("pt-BR")}+ ha` : `${n.toLocaleString("pt-BR")}+ m²` });
    }
  }

  const unidade = "(mil|k|mi|milhao|milhoes)?";
  const num = "(?:r\\$ ?)?([\\d.,]+) ?";
  const entre = r.match(new RegExp(`entre ${num}${unidade} e ${num}${unidade}`));
  if (entre) {
    filtros.precoMin = valor(entre[1]!, entre[2] ?? entre[4]);
    filtros.precoMax = valor(entre[3]!, entre[4]);
  } else {
    const ate = r.match(new RegExp(`(?:ate|no maximo|maximo|abaixo de|menos de|por) ${num}${unidade}`));
    if (ate) filtros.precoMax = valor(ate[1]!, ate[2]);
    const partir = r.match(new RegExp(`(?:a partir de|acima de|mais de|minimo de|minimo) ${num}${unidade}`));
    if (partir) filtros.precoMin = valor(partir[1]!, partir[2]);
  }
  // "até 800" numa compra quer dizer 800 mil; no aluguel são reais.
  const ajustar = (x?: number) => (x && x < 5000 && filtros.finalidade !== "aluguel" ? x * 1000 : x);
  filtros.precoMin = ajustar(filtros.precoMin);
  filtros.precoMax = ajustar(filtros.precoMax);
  if (!filtros.precoMin) delete filtros.precoMin;
  if (!filtros.precoMax) delete filtros.precoMax;
  if ((filtros.precoMax || filtros.precoMin) && !filtros.finalidade) {
    filtros.finalidade = (filtros.precoMax ?? filtros.precoMin!) <= 20_000 ? "aluguel" : "venda";
    entendido.unshift({ tipo: "finalidade", rotulo: filtros.finalidade === "aluguel" ? "Alugar" : "Comprar" });
  }
  const fmt = (x: number) => (x >= 1_000_000 ? `R$ ${(x / 1_000_000).toLocaleString("pt-BR")} mi` : x >= 10_000 ? `R$ ${Math.round(x / 1000)} mil` : `R$ ${x.toLocaleString("pt-BR")}`);
  if (filtros.precoMin && filtros.precoMax) entendido.push({ tipo: "preco", rotulo: `${fmt(filtros.precoMin)} a ${fmt(filtros.precoMax)}` });
  else if (filtros.precoMax) entendido.push({ tipo: "preco", rotulo: `Até ${fmt(filtros.precoMax)}` });
  else if (filtros.precoMin) entendido.push({ tipo: "preco", rotulo: `A partir de ${fmt(filtros.precoMin)}` });

  const itens = ITENS.filter(([re]) => re.test(r)).map(([, nome]) => nome);
  if (itens.length) {
    filtros.caracteristicas = itens;
    for (const i of itens) entendido.push({ tipo: "caracteristica", rotulo: i });
  }
  if (/financ|fgts/.test(r)) {
    filtros.aceitaFinanciamento = true;
    entendido.push({ tipo: "condicao", rotulo: "Aceita financiamento" });
  }
  if (/minha casa|mcmv/.test(r)) {
    filtros.mcmv = true;
    entendido.push({ tipo: "condicao", rotulo: "Minha Casa, Minha Vida" });
  }
  if (bairro) {
    filtros.bairros = [bairro.b];
    entendido.push({ tipo: "bairro", rotulo: bairro.b });
  }
  return { filtros, entendido };
}
