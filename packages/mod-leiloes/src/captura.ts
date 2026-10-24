import { createHash } from "node:crypto";
import { z } from "zod";
import { type AnuncioMercado, anuncioMercado } from "./anuncio-mercado.ts";

/*
 * Captura assistida: um corretor abre o anúncio de um concorrente no navegador, copia o texto da página e cola
 * aqui. É uma pessoa olhando uma página pública (o robots.txt vale para robôs), então serve também para os sites
 * que proíbem coleta automática. Nada é buscado pelo servidor.
 * O texto colado nunca é guardado: só os campos do imóvel, que o corretor confere antes de salvar.
 * Telefone, e-mail, CPF e CRECI de pessoa são removidos antes de qualquer leitura.
 */

/** Concorrentes que só entram por captura (robots proíbe ou o site não tem listagem legível). */
export const CONCORRENTES_CAPTURA = [
  "Grupo Moradda",
  "Nova Negócios Imobiliários",
  "Bento Imóveis MT",
  "Andreia Barela Imóveis",
  "Blessed Imobiliária",
  "TGA Imóveis",
  "Imobiliária Contrat",
  "Patrícia Negócios Imobiliários",
  "Construtora Lorenzetti",
  "Elevare Construtora",
] as const;

/** Anúncio capturado vale 30 dias sem nova captura: depois sai da comparação. */
export const VALIDADE_CAPTURA_DIAS = 30;

const CIDADES = [
  "Tangará da Serra",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Campo Novo do Parecis",
  "Sapezal",
  "Diamantino",
  "Arenápolis",
];
const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Tira contatos e documentos do texto colado (antes de qualquer outra leitura). */
export function removerContatos(texto: string) {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, " ")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, " ")
    .replace(/creci[\s:-]*[a-z]{0,2}[\s-]*\d[\d.\s-]*[fj]?/gi, " ")
    .replace(/(?:\+?55[\s-]?)?\(?\b\d{2}\)?[\s-]?9?\d{4}[\s.-]?\d{4}\b/g, " ")
    .replace(/https?:\/\/(?:api\.)?wa\.me\S*|https?:\/\/api\.whatsapp\.com\S*/gi, " ");
}

const numero = (s: string | undefined) => {
  if (!s) return null;
  const t = s.trim();
  const n = /,\d{1,2}$/.test(t) ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t.replace(/\./g, ""));
  return Number.isFinite(n) ? n : null;
};
const contagem = (texto: string, rotulos: string) => {
  const rotulado = new RegExp(`(?:${rotulos})\\s*:?\\s*(\\d{1,2})\\b`, "i").exec(texto);
  const solto = new RegExp(`(?<![\\d.,])(\\d{1,2})\\s*(?:${rotulos})`, "i").exec(texto);
  const n = Number((rotulado ?? solto)?.[1]);
  return Number.isInteger(n) && n >= 0 && n <= 30 ? n : null;
};

export const camposCaptura = z.object({
  url: z.string().url().max(1000),
  concorrente: z.string().trim().min(2).max(80),
  titulo: z.string().trim().min(3).max(140),
  cidade: z.string().trim().min(2).max(100),
  bairro: z.string().trim().max(100),
  tipo: anuncioMercado.shape.tipo,
  operacao: z.enum(["venda", "locacao"]),
  preco: z.number().positive().max(10_000_000_000),
  area: z.number().positive().max(100_000_000).nullable(),
  baseArea: z.enum(["construida", "privativa", "terreno"]).nullable(),
  quartos: z.number().int().min(0).max(50).nullable(),
  suites: z.number().int().min(0).max(50).nullable(),
  banheiros: z.number().int().min(0).max(50).nullable(),
  vagas: z.number().int().min(0).max(100).nullable(),
  condominioMensal: z.number().nonnegative().max(1_000_000).nullable(),
});
export type CamposCaptura = z.infer<typeof camposCaptura>;

/** Link canônico: só HTTPS, sem parâmetros, fragmento ou credenciais. */
export function linkCanonico(url: string) {
  const u = new URL(url);
  if (u.protocol !== "https:" || u.username || u.password) throw Error("Use o link HTTPS do anúncio.");
  return `${u.origin}${u.pathname}`;
}

/** Sugestão de campos a partir do texto colado; o corretor confere e corrige antes de salvar. */
export function lerAnuncioColado(p: { texto: string; url: string; concorrente: string }) {
  const texto = removerContatos(p.texto).replace(/\s+/g, " ").slice(0, 20_000);
  const caminho = sem(new URL(p.url).pathname.replace(/[-/_]/g, " "));
  const inicio = sem(texto.slice(0, 600));
  const avisos: string[] = [];
  const tipo: AnuncioMercado["tipo"] = /terreno|lote/.test(caminho)
    ? "terreno"
    : /apartamento|\bapto\b/.test(caminho)
      ? "apartamento"
      : /casa|sobrado/.test(caminho)
        ? "casa"
        : /chacara|sitio|fazenda|rural/.test(caminho)
          ? "rural"
          : /galpao|barracao/.test(caminho)
            ? "galpao"
            : /sala|comercial|ponto/.test(caminho)
              ? "comercial"
              : /terreno|lote/.test(inicio)
                ? "terreno"
                : /apartamento/.test(inicio)
                  ? "apartamento"
                  : /casa|sobrado/.test(inicio)
                    ? "casa"
                    : /chacara|sitio|fazenda/.test(inicio)
                      ? "rural"
                      : "outro";
  const locacao = /alug|loca[cç][aã]o|\/m[eê]s/i.test(`${caminho} ${texto.slice(0, 400)}`) && !/venda/.test(caminho);
  // Preço: rotulado primeiro ("Valor de venda: R$", "Venda R$", "Preço"); senão, o primeiro R$ que não é taxa.
  const rotulado =
    /(?:valor(?:\s+de\s+(?:venda|loca[cç][aã]o))?|venda|pre[cç]o|aluguel)\s*:?\s*R\$\s*([\d.]+(?:,\d{2})?)/i.exec(
      texto,
    );
  let preco = numero(rotulado?.[1]);
  if (!preco || preco < 300)
    for (const m of texto.matchAll(/R\$\s*([\d.]+(?:,\d{2})?)/g)) {
      const antes = sem(texto.slice(Math.max(0, m.index - 30), m.index));
      if (/condom|iptu|taxa|parcela|entrada|sinal|seguro/.test(antes)) continue;
      preco = numero(m[1]);
      if (preco && preco >= 300) break;
    }
  if (!preco) avisos.push("Não achei o preço: preencha à mão.");
  const condominio = numero(/condom[ií]nio\s*:?\s*R\$\s*([\d.]+(?:,\d{2})?)/i.exec(texto)?.[1]);
  const medidas = [
    ...texto.matchAll(/([\d.]+(?:,\d+)?)\s*m(?:²|2\b)\s*(de\s+)?(privativ\w*|constru\w*|[úu]til|total|terreno)?/gi),
  ].map((m) => ({ valor: numero(m[1]), rotulo: sem(m[3] ?? "") }));
  const semComodos = tipo === "terreno" || tipo === "rural";
  const escolhida = semComodos
    ? (medidas.find((m) => /terreno|total/.test(m.rotulo)) ?? medidas[0])
    : (medidas.find((m) => /constru|privativ|util/.test(m.rotulo)) ?? medidas.find((m) => !/terreno/.test(m.rotulo)));
  const ha = /(\d+(?:[.,]\d+)?)\s*(?:hectares|ha)\b/i.exec(texto);
  const area = escolhida?.valor ?? (semComodos && ha ? (numero(ha[1]) ?? 0) * 10_000 || null : null);
  const baseArea: CamposCaptura["baseArea"] = !area
    ? null
    : semComodos || /terreno/.test(escolhida?.rotulo ?? "")
      ? "terreno"
      : /privativ/.test(escolhida?.rotulo ?? "")
        ? "privativa"
        : "construida";
  if (!area) avisos.push("Não achei a área: preencha se o anúncio informar.");
  const cidade = CIDADES.find((c) => sem(texto).includes(sem(c)) || caminho.includes(sem(c))) ?? "Tangará da Serra";
  const bairro =
    /bairro\s*:?\s*([A-Za-zÀ-ú0-9 .'-]{3,40}?)(?:\s*[,|–-]|\s+em\s|\s+cidade|\s{2}|$)/i.exec(texto)?.[1]?.trim() ?? "";
  if (!bairro) avisos.push("Informe o bairro: sem ele a comparação usa só a cidade.");
  const titulo =
    texto
      .split(/(?<=[.!?|])\s|\s[|–]\s/)
      .map((s) => s.trim())
      .find((s) => s.length >= 8 && /[a-zà-ú]{3}/i.test(s))
      ?.slice(0, 120) ?? `${tipo} em ${cidade}`;
  const campos: CamposCaptura = {
    url: linkCanonico(p.url),
    concorrente: p.concorrente,
    titulo,
    cidade,
    bairro,
    tipo,
    operacao: locacao ? "locacao" : "venda",
    preco: preco ?? 0,
    area,
    baseArea,
    quartos: semComodos ? null : contagem(texto, "quartos?|dormit[óo]rios?|dorms?"),
    suites: semComodos ? null : contagem(texto, "su[ií]tes?"),
    banheiros: semComodos ? null : contagem(texto, "banheiros?|wc"),
    vagas: semComodos ? null : contagem(texto, "vagas?|garage[mn]s?"),
    condominioMensal: condominio,
  };
  return { campos, avisos };
}

/** Campos conferidos pelo corretor → anúncio do radar (fonte "captura", com o nome do concorrente). */
export function anuncioCapturado(c: CamposCaptura, agora: Date): AnuncioMercado {
  const url = linkCanonico(c.url);
  const referencia = createHash("sha256").update(url).digest("hex").slice(0, 16);
  const semComodos = c.tipo === "terreno" || c.tipo === "rural";
  const a: AnuncioMercado = {
    id: `captura:${referencia}`,
    fonte: "captura",
    referencia,
    titulo: `${c.titulo} · ${c.concorrente}`.slice(0, 160),
    url,
    cidade: c.cidade,
    uf: "MT",
    bairro: c.bairro,
    tipo: c.tipo,
    operacao: c.operacao,
    preco: Math.round(c.preco),
    area: c.area,
    baseArea: c.area ? c.baseArea : null,
    observadoEm: agora.toISOString(),
    concorrente: c.concorrente,
  };
  if (!semComodos) for (const k of ["quartos", "suites", "banheiros", "vagas"] as const) if (c[k] !== null) a[k] = c[k];
  if (c.condominioMensal !== null) a.condominioMensal = c.condominioMensal;
  return anuncioMercado.parse(a);
}
