import { Readable } from "node:stream";
import { createInflateRaw } from "node:zlib";
import type { ColetaConstrutoras, Empreendimento, FinanciamentoMunicipal } from "@plataforma/mod-leiloes";
import { textoHtml } from "./fonte-concorrentes.ts";
import { permiteRobo } from "./robots-publicos.ts";

/*
 * Construtoras da região por fontes abertas:
 * - Dados abertos do Minha Casa Minha Vida (Ministério das Cidades, gov.br, no mínimo trimestral):
 *   empreendimentos subsidiados (construtora, unidades, valor contratado) e financiamentos FGTS por município,
 *   mês e faixa. Os arquivos são ZIP com um CSV; a leitura é em fluxo e só guarda as cidades do radar.
 * - Catálogo dos sites das construtoras que permitem robôs (hoje a Lorenzetti): status, quartos e metragem.
 * Nenhum dado de pessoa física entra: CNPJ, CPF e contatos não são lidos.
 */

const PAGINA_BASES_MCMV =
  "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida/bases-de-dados-do-programa-minha-casa-minha-vida";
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
    .toUpperCase()
    .trim();
const PORNOME = new Map(CIDADES.map((c) => [sem(c), c]));
const UA = { "user-agent": "CasaNovaRadar/1.0 (+https://nossacasa.kytto.com.br)" };

/** Links dos ZIPs atuais na página das bases (o nome do arquivo muda a cada publicação). */
export function linksBasesMcmv(html: string) {
  const achar = (prefixo: string) =>
    [...html.matchAll(/href="([^"]+\.zip)(?:\/view)?"/gi)]
      .map((m) => m[1]!)
      .find((u) => new RegExp(`/${prefixo}_[^/]+\\.zip$`, "i").test(u)) ?? null;
  return { subsidiado: achar("mcmv_subsidiado"), sintetico: achar("mcmv_financ_sintetico") };
}

/** Linha CSV com `;` e aspas (`""` dentro de campo entre aspas). */
export function camposCsv(linha: string) {
  const out: string[] = [];
  let atual = "",
    aspas = false,
    citado = false;
  // Campo entre aspas fica como está; campo solto perde aspas soltas das bordas (bases antigas do ministério).
  const fechar = () => {
    out.push(citado ? atual.trim() : atual.replace(/^"+|"+$/g, "").trim());
    atual = "";
    citado = false;
  };
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i]!;
    if (aspas) {
      if (ch === '"' && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else if (ch === '"') aspas = false;
      else atual += ch;
    } else if (ch === '"' && atual === "") {
      aspas = true;
      citado = true;
    } else if (ch === ";") fechar();
    else atual += ch;
  }
  fechar();
  return out;
}
/** "13.898.046,25", "6.500.000" ou "45340.11". */
const valor = (s: string | undefined) => {
  if (!s) return 0;
  const n = /,/.test(s) || /^\d{1,3}(\.\d{3})+$/.test(s) ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(n) ? n : 0;
};
const dataBr = (s: string | undefined) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s ?? "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};

/**
 * Lê as linhas do único arquivo de um ZIP em fluxo: cabeçalho local + deflate (sem carregar o arquivo inteiro).
 * Recusa ZIP com mais de `limite` bytes descompactados.
 */
export async function* linhasZip(corpo: AsyncIterable<Uint8Array>, limite = 600_000_000): AsyncGenerator<string> {
  const iter = corpo[Symbol.asyncIterator]();
  let cabeca = Buffer.alloc(0);
  while (cabeca.length < 30) {
    const r = await iter.next();
    if (r.done) throw Error("ZIP vazio.");
    cabeca = Buffer.concat([cabeca, Buffer.from(r.value)]);
  }
  if (cabeca.readUInt32LE(0) !== 0x04034b50) throw Error("Arquivo não é ZIP.");
  const metodo = cabeca.readUInt16LE(8);
  const tamanhoNome = cabeca.readUInt16LE(26),
    tamanhoExtra = cabeca.readUInt16LE(28);
  const inicio = 30 + tamanhoNome + tamanhoExtra;
  while (cabeca.length < inicio) {
    const r = await iter.next();
    if (r.done) throw Error("ZIP incompleto.");
    cabeca = Buffer.concat([cabeca, Buffer.from(r.value)]);
  }
  if (metodo !== 8) throw Error("ZIP sem deflate.");
  const inflar = createInflateRaw();
  const resto = cabeca.subarray(inicio);
  // Alimenta o inflate em paralelo; o fim do fluxo deflate encerra a leitura (o resto é diretório do ZIP).
  void (async () => {
    try {
      if (resto.length) inflar.write(resto);
      for (let r = await iter.next(); !r.done && !inflar.destroyed && !inflar.writableEnded; r = await iter.next())
        if (!inflar.write(Buffer.from(r.value))) await new Promise((ok) => inflar.once("drain", ok));
      if (!inflar.writableEnded) inflar.end();
    } catch (e) {
      inflar.destroy(e as Error);
    }
  })();
  const dec = new TextDecoder("utf-8");
  let total = 0,
    pendente = "";
  try {
    for await (const pedaco of inflar as AsyncIterable<Buffer>) {
      total += pedaco.length;
      if (total > limite) throw Error("Arquivo descompactado excede o limite.");
      pendente += dec.decode(pedaco, { stream: true });
      const partes = pendente.split(/\r?\n/);
      pendente = partes.pop() ?? "";
      for (const l of partes) if (l) yield l;
    }
  } catch (e) {
    // Lixo depois do fim do deflate (diretório central) não é erro.
    if (!/unexpected end|incorrect header|invalid/i.test((e as Error).message) || total === 0) throw e;
  } finally {
    inflar.destroy();
  }
  if (pendente) yield pendente;
}

/** Empreendimentos subsidiados (FAR, Entidades, Oferta Pública, FNHIS) nas cidades do radar. */
export async function lerSubsidiado(linhas: AsyncIterable<string>): Promise<Empreendimento[]> {
  let cab: string[] | null = null;
  const itens: Empreendimento[] = [];
  for await (const l of linhas) {
    const c = camposCsv(l);
    if (!cab) {
      cab = c.map((x) => x.toLowerCase());
      continue;
    }
    const v = (k: string) => c[cab!.indexOf(k)] ?? "";
    if (v("txt_sigla_uf") !== "MT") continue;
    const cidade = PORNOME.get(sem(v("txt_nome_municipio")));
    if (!cidade) continue;
    const unidades = Math.round(valor(v("qtd_uh")));
    const total = valor(v("val_contratado_total"));
    const nome = v("txt_nome_empreendimento").replace(/\s+/g, " ").slice(0, 120);
    itens.push({
      id: `mcmv:${v("cod_operacao") || `${cidade}:${nome}`}`.slice(0, 160),
      origem: "mcmv",
      construtora: v("txt_nome_construtora_entidade").replace(/\s+/g, " ").slice(0, 120) || "Poder público ou entidade",
      nome: nome || "Empreendimento sem nome",
      cidade,
      endereco: v("txt_endereco").replace(/\s+/g, " ").slice(0, 160) || null,
      situacao: v("txt_situacao_empreendimento") || "—",
      modalidade: v("txt_modalidade") || null,
      unidades: unidades || null,
      valorPorUnidade: unidades && total ? Math.round(total / unidades) : null,
      assinadoEm: dataBr(v("dt_assinatura")),
      quartos: null,
      area: null,
      url: null,
    });
  }
  if (!cab?.includes("txt_nome_construtora_entidade")) throw Error("Estrutura da base de empreendimentos mudou.");
  return itens;
}

/** Financiamentos FGTS (base sintética): soma por cidade, ano, mês e faixa de renda. */
export async function lerSintetico(linhas: AsyncIterable<string>): Promise<FinanciamentoMunicipal[]> {
  let cab: string[] | null = null;
  const soma = new Map<string, FinanciamentoMunicipal>();
  for await (const l of linhas) {
    // Filtro barato antes de separar os campos: só linhas de MT.
    if (cab && !l.includes(";MT;")) continue;
    const c = camposCsv(l);
    if (!cab) {
      cab = c.map((x) => x.toLowerCase());
      continue;
    }
    const v = (k: string) => c[cab!.indexOf(k)] ?? "";
    const cidade = PORNOME.get(sem(v("txt_municipio")));
    if (!cidade) continue;
    const ano = Number(v("num_ano")),
      mes = Number(v("num_mes"));
    if (!ano || !mes) continue;
    const faixa = v("txt_compatibilidade_faixa_renda") || "fora das faixas";
    const k = `${cidade}|${ano}|${mes}|${faixa}`;
    const atual = soma.get(k) ?? { cidade, ano, mes, faixa, unidades: 0, valorFinanciado: 0, valorSubsidio: 0 };
    atual.unidades += Math.round(valor(v("qtd_uh_financiadas")));
    atual.valorFinanciado += valor(v("vlr_financiamento"));
    atual.valorSubsidio += valor(v("vlr_subsidio"));
    soma.set(k, atual);
  }
  if (!cab?.includes("vlr_financiamento")) throw Error("Estrutura da base de financiamentos mudou.");
  return [...soma.values()].map((f) => ({
    ...f,
    valorFinanciado: Math.round(f.valorFinanciado),
    valorSubsidio: Math.round(f.valorSubsidio),
  }));
}

const STATUS = "Terreno \\/ Loteamentos|Pronto para Morar|Em Obras|Lançamento|Na Planta|Entrega Próxima";
/** Catálogo do site da Construtora Lorenzetti (Framer): status, endereço, quartos, metragem e nome. */
export function lerCatalogoLorenzetti(html: string, origem: string): Empreendimento[] {
  // O menu de filtros repete os nomes dos status: a lista começa depois dele.
  const bruto = textoHtml(html);
  const t = bruto.includes("Reset Filters") ? bruto.slice(bruto.indexOf("Reset Filters")) : bruto;
  const re = new RegExp(
    `(${STATUS})\\s+((?:(?!${STATUS}).){5,140}?)\\s+(?:(\\d{1,2})(?:\\s*-\\s*(\\d{1,2}))?\\s+)?quartos\\s+([\\d.,]+)(?:\\s*-\\s*([\\d.,]+))?\\s+Metros\\s*2\\s+(.{2,40}?)(?=\\s+(?:O\\s|${STATUS}|Converse|$))`,
    "g",
  );
  const n = (s?: string) => (s ? Number(s.replace(/\./g, "").replace(",", ".")) : Number.NaN);
  const itens = new Map<string, Empreendimento>();
  for (const m of t.matchAll(re)) {
    const nome = m[7]!.trim();
    const slug = nome
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (itens.has(slug)) continue;
    const q1 = n(m[3]),
      q2 = n(m[4] ?? m[3]),
      a1 = n(m[5]),
      a2 = n(m[6] ?? m[5]);
    const terreno = m[1]!.startsWith("Terreno");
    const endereco = m[2]!.trim();
    itens.set(slug, {
      id: `site:lorenzetti:${slug}`,
      origem: "site",
      construtora: "Construtora Lorenzetti",
      nome,
      cidade: CIDADES.find((c) => sem(endereco).includes(sem(c))) ?? "Tangará da Serra",
      endereco: endereco.slice(0, 160),
      situacao: m[1]!,
      modalidade: terreno ? "Loteamento" : null,
      unidades: null,
      valorPorUnidade: null,
      assinadoEm: null,
      quartos: !terreno && Number.isFinite(q1) ? { min: q1, max: Number.isFinite(q2) ? q2 : q1 } : null,
      area: Number.isFinite(a1) ? { min: a1, max: Number.isFinite(a2) ? a2 : a1 } : null,
      url: `${origem}/${slug}`,
    });
  }
  return [...itens.values()];
}

async function baixar(requisitar: typeof fetch, url: string, prazo = 20_000) {
  const r = await requisitar(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(prazo) });
  if (!r.ok || !r.body) throw Error(`Fonte respondeu HTTP ${r.status}.`);
  return r;
}
async function texto(requisitar: typeof fetch, url: string) {
  const r = await baixar(requisitar, url);
  const t = await r.text();
  if (t.length > 3_000_000) throw Error("Resposta excede limite.");
  return t;
}
const corpo = (r: Response) => Readable.fromWeb(r.body as import("node:stream/web").ReadableStream<Uint8Array>);

export function coletorConstrutoras(requisitar: typeof fetch = fetch) {
  return async (): Promise<ColetaConstrutoras> => {
    const referencias: ColetaConstrutoras["referencias"] = [];
    const links = linksBasesMcmv(await texto(requisitar, PAGINA_BASES_MCMV));
    if (!links.subsidiado || !links.sintetico) throw Error("Página das bases do MCMV mudou.");
    const ref = (u: string) => {
      const m = /_(\d{4})(\d{2})(\d{2})\d*(?:_v\d+)?\.zip$/i.exec(u);
      return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
    };
    const empreendimentos = await lerSubsidiado(linhasZip(corpo(await baixar(requisitar, links.subsidiado, 120_000))));
    referencias.push({
      fonte: "mcmv_subsidiado",
      arquivo: links.subsidiado.split("/").pop()!,
      referencia: ref(links.subsidiado),
    });
    const financiamentos = await lerSintetico(linhasZip(corpo(await baixar(requisitar, links.sintetico, 300_000))));
    referencias.push({
      fonte: "mcmv_sintetico",
      arquivo: links.sintetico.split("/").pop()!,
      referencia: ref(links.sintetico),
    });
    // Catálogo da Lorenzetti: só se o robots permitir; falha aqui não derruba as bases do ministério.
    const origem = "https://www.construtoralorenzetti.com.br";
    try {
      const robots = await texto(requisitar, `${origem}/robots.txt`).catch(() => "");
      if (permiteRobo(robots, "/encontre-o-seu-novo-lar")) {
        const catalogo = lerCatalogoLorenzetti(await texto(requisitar, `${origem}/encontre-o-seu-novo-lar`), origem);
        empreendimentos.push(...catalogo);
        referencias.push({ fonte: "site_lorenzetti", arquivo: `${origem}/encontre-o-seu-novo-lar`, referencia: null });
      }
    } catch {
      // segue sem o catálogo do site
    }
    return { empreendimentos, financiamentos, referencias };
  };
}
