import { lerListaCaixa, normalizarLinhaCaixa } from "./caixa.ts";
import { type Localidades, normalizarNome } from "./localidades.ts";
import {
  modalidade as esquemaModalidade,
  type FonteLeilao,
  type Importacao,
  type Modalidade,
  type Oportunidade,
  type TipoBem,
  tipoBem,
} from "./tipos.ts";

/** Dados de uma oportunidade como vêm da fonte, antes de ganhar id e histórico. */
export type DadosFonte = Omit<
  Oportunidade,
  "id" | "tenantId" | "ativo" | "primeiraVezEm" | "atualizadoEm" | "saiuEm" | "historicoPreco"
>;

const CAMPOS_COMPARADOS: (keyof DadosFonte)[] = [
  "preco",
  "avaliacao",
  "descontoPct",
  "aceitaFinanciamento",
  "aceitaFgts",
  "modalidade",
  "descricao",
  "endereco",
  "bairro",
  "link",
  "dataLeilao",
  "ocupado",
];

const SO_COMPLETA = new Set<keyof DadosFonte>(["aceitaFgts", "ocupado", "dataLeilao"]);

const igual = (a: unknown, b: unknown) =>
  a instanceof Date || b instanceof Date
    ? String(a && new Date(a as Date).getTime()) === String(b && new Date(b as Date).getTime())
    : a === b;

export interface ResultadoImportacao {
  importacao: Importacao;
  /** Só o que mudou (novo, alterado ou que saiu) — é o que precisa ser gravado. */
  alteradas: Oportunidade[];
  novas: Oportunidade[];
}

/**
 * Compara a lista nova da fonte com o que já existe: cria os novos, atualiza os alterados
 * (guardando o histórico de preço) e marca como encerrados os que sumiram da lista.
 * `completa` = a lista cobre a fonte inteira; só então quem não veio é dado como encerrado.
 */
export function conciliar(
  existentes: Oportunidade[],
  chegando: DadosFonte[],
  ctx: {
    tenantId: string;
    fonte: FonteLeilao;
    agora: Date;
    gerarId: () => string;
    completa: boolean;
    erros?: string[];
    dataGeracaoFonte?: string | null;
    ufs?: string[];
    /** Parte da fonte que esta lista cobre (ex.: um parceiro só). Fora dela nada é encerrado. */
    escopo?: (o: Oportunidade) => boolean;
    rotulo?: string | null;
    hash?: string | null;
  },
): ResultadoImportacao {
  const inicio = ctx.agora;
  const porCodigo = new Map(
    existentes.filter((o) => o.fonte === ctx.fonte && (ctx.escopo?.(o) ?? true)).map((o) => [o.codigoFonte, o]),
  );
  const vistos = new Set<string>();
  const alteradas: Oportunidade[] = [];
  const novas: Oportunidade[] = [];
  let atualizados = 0;
  let baixaram = 0;
  let voltaram = 0;
  for (const d of chegando) {
    if (vistos.has(d.codigoFonte)) continue;
    vistos.add(d.codigoFonte);
    const atual = porCodigo.get(d.codigoFonte);
    if (!atual) {
      const o: Oportunidade = {
        ...d,
        id: ctx.gerarId(),
        tenantId: ctx.tenantId,
        ativo: true,
        primeiraVezEm: ctx.agora,
        atualizadoEm: ctx.agora,
        saiuEm: null,
        historicoPreco: [{ em: ctx.agora, preco: d.preco }],
      };
      novas.push(o);
      alteradas.push(o);
      continue;
    }
    // Campo que a fonte não informa (null) não apaga o que já se sabe (ex.: FGTS lido na página do imóvel).
    const mudou =
      !atual.ativo || CAMPOS_COMPARADOS.some((c) => !(SO_COMPLETA.has(c) && d[c] === null) && !igual(atual[c], d[c]));
    if (!mudou) continue;
    const historico =
      atual.preco !== d.preco
        ? [...atual.historicoPreco, { em: ctx.agora, preco: d.preco }].slice(-20)
        : atual.historicoPreco;
    if (d.preco < atual.preco) baixaram++;
    if (!atual.ativo) voltaram++;
    // Volta a valer o que a fonte diz, mas sem perder o que a equipe já marcou (ocupação conferida, data do leilão).
    alteradas.push({
      ...atual,
      ...d,
      ocupado: d.ocupado ?? atual.ocupado,
      aceitaFgts: d.aceitaFgts ?? atual.aceitaFgts,
      detalhes: d.detalhes ?? atual.detalhes ?? null,
      dataLeilao: d.dataLeilao ?? atual.dataLeilao,
      ativo: true,
      saiuEm: null,
      atualizadoEm: ctx.agora,
      historicoPreco: historico,
    });
    atualizados++;
  }
  let sairam = 0;
  if (ctx.completa) {
    for (const o of porCodigo.values()) {
      if (!o.ativo || vistos.has(o.codigoFonte)) continue;
      if (ctx.ufs?.length && !ctx.ufs.includes(o.uf)) continue;
      alteradas.push({ ...o, ativo: false, saiuEm: ctx.agora, atualizadoEm: ctx.agora });
      sairam++;
    }
  }
  return {
    alteradas,
    novas,
    importacao: {
      id: ctx.gerarId(),
      tenantId: ctx.tenantId,
      fonte: ctx.fonte,
      inicio,
      fim: new Date(),
      lidos: chegando.length,
      novos: novas.length,
      atualizados,
      baixaramPreco: baixaram,
      sairam,
      voltaram,
      erros: (ctx.erros ?? []).slice(0, 50),
      dataGeracaoFonte: ctx.dataGeracaoFonte ?? null,
      rotulo: ctx.rotulo ?? null,
      hash: ctx.hash ?? null,
    },
  };
}

/** Lista da Caixa (arquivo da UF ou o "geral") → dados normalizados com a localidade do IBGE. */
export function dadosDaListaCaixa(bruto: Uint8Array | string, localidades: Localidades) {
  const lida = lerListaCaixa(bruto);
  return {
    dataGeracao: lida.dataGeracao,
    erros: lida.erros,
    dados: lida.linhas.map((l) => normalizarLinhaCaixa(l, localidades) as DadosFonte),
  };
}

/**
 * Planilha própria (CSV com ";" ou ","), para leilões judiciais, extrajudiciais e de outros bancos
 * que o leiloeiro manda por e-mail. Colunas reconhecidas pelo nome do cabeçalho:
 * codigo, uf, cidade, bairro, endereco, tipo, preco, avaliacao, modalidade, data_leilao, financiamento,
 * area, area_terreno, quartos, vagas, ocupado, link, descricao.
 */
export function dadosDaPlanilha(texto: string, fonte: FonteLeilao, localidades: Localidades) {
  const linhas = texto
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  const sep = (linhas[0] ?? "").split(";").length >= (linhas[0] ?? "").split(",").length ? ";" : ",";
  const cab = (linhas[0] ?? "").split(sep).map((c) => normalizarNome(c).toLowerCase().replace(/ /g, "_"));
  const col = (nome: string, ...alt: string[]) => [nome, ...alt].map((n) => cab.indexOf(n)).find((i) => i >= 0) ?? -1;
  const idx = {
    codigo: col("codigo", "numero", "lote", "id"),
    uf: col("uf", "estado"),
    cidade: col("cidade", "municipio"),
    bairro: col("bairro"),
    endereco: col("endereco"),
    tipo: col("tipo"),
    preco: col("preco", "lance_minimo", "valor"),
    avaliacao: col("avaliacao", "valor_avaliacao"),
    modalidade: col("modalidade"),
    data: col("data_leilao", "data"),
    financiamento: col("financiamento"),
    area: col("area", "area_privativa", "area_construida"),
    areaTerreno: col("area_terreno"),
    quartos: col("quartos"),
    vagas: col("vagas"),
    ocupado: col("ocupado", "ocupacao"),
    link: col("link", "url", "edital"),
    descricao: col("descricao", "observacoes"),
  };
  const erros: string[] = [];
  if (idx.uf < 0 || idx.cidade < 0 || idx.preco < 0) erros.push("A planilha precisa das colunas uf, cidade e preco.");
  const dados: DadosFonte[] = [];
  if (erros.length) return { dados, erros };
  for (const [n, l] of linhas.slice(1).entries()) {
    const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, ""));
    const v = (i: number) => (i >= 0 ? (c[i] ?? "") : "");
    const numero = (i: number) => {
      const s = v(i).replace(/[R$\s]/g, "");
      if (!s) return null;
      const t = /,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
      const x = Number(t);
      return Number.isFinite(x) ? x : null;
    };
    const preco = numero(idx.preco);
    if (!preco || !v(idx.uf) || !v(idx.cidade)) {
      erros.push(`linha ${n + 2}: falta uf, cidade ou preço`);
      continue;
    }
    const avaliacao = numero(idx.avaliacao);
    const tipoTxt = normalizarNome(v(idx.tipo)).toLowerCase();
    const tipo = (tipoBem.options.find((t) => tipoTxt.startsWith(t.slice(0, 4))) ?? "outro") as TipoBem;
    const mod = normalizarNome(v(idx.modalidade)).toLowerCase().replace(/ /g, "_");
    const modalidade: Modalidade = esquemaModalidade.safeParse(mod).success
      ? (mod as Modalidade)
      : fonte === "judicial"
        ? "leilao_judicial"
        : fonte === "extrajudicial" || fonte === "banco"
          ? "leilao_extrajudicial"
          : "outra";
    const dataTxt = v(idx.data);
    const br = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(dataTxt);
    const data = br ? new Date(`${br[3]}-${br[2]}-${br[1]}T12:00:00Z`) : dataTxt ? new Date(dataTxt) : null;
    const sim = (i: number) =>
      /^(s|sim|true|1)/i.test(v(i)) ? true : /^(n|nao|não|false|0)/i.test(v(i)) ? false : null;
    dados.push({
      ...localidades.achar(v(idx.uf), v(idx.cidade)),
      fonte,
      codigoFonte: v(idx.codigo) || `${v(idx.uf)}-${normalizarNome(v(idx.cidade))}-${n + 1}`,
      bairro: v(idx.bairro),
      endereco: v(idx.endereco),
      tipo,
      descricao: v(idx.descricao),
      preco,
      avaliacao,
      descontoPct: avaliacao && avaliacao > preco ? Math.round((1 - preco / avaliacao) * 1000) / 10 : 0,
      aceitaFinanciamento: sim(idx.financiamento),
      aceitaFgts: null,
      modalidade,
      areaPrivativa: numero(idx.area),
      areaTerreno: numero(idx.areaTerreno),
      quartos: numero(idx.quartos),
      vagas: numero(idx.vagas),
      ocupado: sim(idx.ocupado),
      link: v(idx.link),
      dataLeilao: data && !Number.isNaN(data.getTime()) ? data : null,
    });
  }
  return { dados, erros };
}

/** Feed JSON de parceiro: lista de objetos com as mesmas colunas da planilha (ou { itens: [...] }). */
export function dadosDeJson(json: unknown, fonte: FonteLeilao, localidades: Localidades) {
  const lista = Array.isArray(json)
    ? json
    : Array.isArray((json as { itens?: unknown })?.itens)
      ? (json as { itens: unknown[] }).itens
      : null;
  if (!lista)
    return { dados: [] as DadosFonte[], erros: ["O JSON precisa ser uma lista de imóveis (ou { itens: [...] })."] };
  const chaves = [...new Set(lista.flatMap((o) => (o && typeof o === "object" ? Object.keys(o) : [])))];
  const celula = (v: unknown) =>
    v === null || v === undefined
      ? ""
      : String(typeof v === "boolean" ? (v ? "sim" : "não") : v).replace(/[;\r\n]+/g, " ");
  const texto = [
    chaves.join(";"),
    ...lista.map((o) => chaves.map((k) => celula((o as Record<string, unknown>)?.[k])).join(";")),
  ].join("\n");
  return dadosDaPlanilha(texto, fonte, localidades);
}
