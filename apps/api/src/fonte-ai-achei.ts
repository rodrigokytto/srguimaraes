import { type AnuncioMercado, ErroFonteMercado, type FonteMercado } from "@plataforma/mod-integracoes";
import { z } from "zod";
import { numeroBr, textoHtml } from "./fonte-concorrentes.ts";
import { classificarTipoMercado } from "./radar-mercado.ts";
import { permiteRobo } from "./robots-publicos.ts";

const ORIGEM = "https://www.aiacheiimoveis.com.br";
const valorBr = (v: unknown) =>
  typeof v === "number" ? v : typeof v === "string" ? numeroBr(v.replace(/R\$\s*/g, "")) : null;
const campo = z.union([z.string().max(1000), z.number()]).optional();
const resposta = z.object({
  quantidade: z.coerce.number().int().min(0).max(5000),
  lista: z
    .array(
      z.object({
        codigo: z.union([z.string().max(60), z.number()]),
        titulo: z.string().max(500),
        finalidade: z.string().max(60),
        tipo: z.string().max(100),
        valor: campo,
        bairro: z.string().max(100),
        cidade: z.string().max(100),
        estado: z.string().max(100),
        areainterna: campo,
        arealote: campo,
        tipomedida: campo,
        numeroquartos: campo,
        numerosuites: campo,
        numerobanhos: campo,
        numerovagas: campo,
      }),
    )
    .max(50),
});
export function interpretarAiAchei(bruto: unknown, operacao: "venda" | "locacao", agora: Date) {
  const d = resposta.parse(bruto);
  const anuncios = d.lista.flatMap((a) => {
    if (
      a.estado !== "MT" ||
      (operacao === "venda" ? !/^venda$/i.test(a.finalidade) : !/^(?:aluguel|loca[çc][aã]o)$/i.test(a.finalidade))
    )
      return [];
    const preco = valorBr(a.valor);
    if (!preco || preco <= 0) return [];
    if (!/^[a-z0-9-]+$/i.test(a.titulo) || !/^\d+$/.test(String(a.codigo))) return [];
    const tipo = classificarTipoMercado(a.tipo),
      terreno = tipo === "terreno" || tipo === "rural";
    const area = /^(?:m²|m2)$/i.test(String(a.tipomedida ?? "")) ? valorBr(terreno ? a.arealote : a.areainterna) : null;
    const anuncio: AnuncioMercado = {
      id: `ai-achei:${a.codigo}:${operacao}`,
      referencia: `${a.codigo}:${operacao}`,
      fonte: "ai-achei",
      titulo: textoHtml(a.titulo.replaceAll("-", " ")).slice(0, 160),
      url: `${ORIGEM}/imovel/${a.titulo}/${a.codigo}`,
      cidade: a.cidade,
      uf: "MT",
      bairro: a.bairro.trim(),
      tipo,
      operacao,
      preco,
      area: area && area > 0 ? area : null,
      baseArea: area && area > 0 ? (terreno ? "terreno" : "construida") : null,
      observadoEm: agora.toISOString(),
    };
    for (const [nome, v] of [
      ["quartos", a.numeroquartos],
      ["suites", a.numerosuites],
      ["banheiros", a.numerobanhos],
      ["vagas", a.numerovagas],
    ] as const) {
      const n = valorBr(v);
      if (!terreno && n !== null && Number.isInteger(n) && n >= 0 && n <= 30) anuncio[nome] = n;
    }
    return [anuncio];
  });
  return { anuncios, total: d.quantidade, recebidos: d.lista.length };
}
async function textoLimitado(r: Response) {
  if ([401, 403].includes(r.status)) throw new ErroFonteMercado("acesso_negado");
  if (!r.ok || !r.body) throw new ErroFonteMercado("contrato");
  const leitor = r.body.getReader(),
    partes: Uint8Array[] = [];
  let tamanho = 0;
  try {
    while (true) {
      const p = await leitor.read();
      if (p.done) break;
      tamanho += p.value.length;
      if (tamanho > 2000000) {
        await leitor.cancel();
        throw new ErroFonteMercado("limite");
      }
      partes.push(p.value);
    }
  } finally {
    leitor.releaseLock();
  }
  return new TextDecoder().decode(Buffer.concat(partes));
}
export function fonteAiAchei(
  deps: { requisitar?: typeof fetch; esperar?: (ms: number) => Promise<void>; agora?: () => Date } = {},
): FonteMercado {
  const requisitar = deps.requisitar ?? fetch,
    esperar = deps.esperar ?? ((ms) => new Promise<void>((ok) => setTimeout(ok, ms)));
  const coletarDetalhado = async () => {
    const headers = { "user-agent": "GuimaraesRadar/1.0 (+https://guimaraes.kytto.com.br)" };
    const robotsResposta = await requisitar(`${ORIGEM}/robots.txt`, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    const robots = [404, 410].includes(robotsResposta.status) ? "" : await textoLimitado(robotsResposta);
    if (!permiteRobo(robots, "/imoveis/ajax/")) throw new ErroFonteMercado("robots");
    const anuncios: AnuncioMercado[] = [];
    const agora = (deps.agora ?? (() => new Date()))();
    let paginas = 0,
      descobertos = 0,
      lidos = 0,
      semDados = 0;
    for (const operacao of ["venda", "locacao"] as const) {
      let esperado: number | null = null,
        recebidos = 0;
      const codigos = new Set<string>();
      for (let pagina = 1; pagina <= 50; pagina++) {
        const valores: Record<string, string> = {
          finalidade: operacao === "venda" ? "venda" : "aluguel",
          codigocidade: "todas-as-cidades",
          codigoregiao: "0",
          codigosbairros: "0",
          endereco: "0",
          numeroquartos: "0-quartos",
          numerovagas: "0-vaga-ou-mais",
          numerobanhos: "0-banheiro-ou-mais",
          numerosuite: "0-suite-ou-mais",
          numerovaranda: "0",
          numeroelevador: "0",
          valorde: "0",
          valorate: "0",
          areade: "0",
          areaate: "0",
          extras: "0",
          destaque: "0",
          opcaoimovel: "4",
          numeropagina: String(pagina),
          pagina: String(pagina),
          numeroregistros: "20",
          ordenacao: "valordesc",
          codigocondominio: "0",
        };
        const body = new URLSearchParams(Object.entries(valores).map(([k, v]) => [`imovel[${k}]`, v]));
        body.append("imovel[codigoTipo][codigo][]", "0");
        body.append("imovel[codigoTipo][nome][]", "imoveis");
        for (const k of [
          "extends",
          "mobiliado",
          "dce",
          "piscina",
          "sauna",
          "salaofestas",
          "academia",
          "boxDespejo",
          "portaria24h",
          "aceitafinanciamento",
          "arealazer",
          "quartoqtdeexata",
          "vagaqtdexata",
          "retornomapa",
          "retornomapaapp",
        ])
          body.append(`imovel[${k}]`, "false");
        const r = await requisitar(`${ORIGEM}/imoveis/ajax/`, {
          method: "POST",
          headers: {
            ...headers,
            "content-type": "application/x-www-form-urlencoded",
            "x-requested-with": "XMLHttpRequest",
          },
          body,
          redirect: "error",
          signal: AbortSignal.timeout(20000),
        });
        const dados = interpretarAiAchei(JSON.parse(await textoLimitado(r)), operacao, agora);
        paginas++;
        esperado ??= dados.total;
        if (esperado !== dados.total) throw new ErroFonteMercado("contrato");
        recebidos += dados.recebidos;
        lidos += dados.recebidos;
        semDados += dados.recebidos - dados.anuncios.length;
        for (const a of dados.anuncios) {
          if (codigos.has(a.referencia)) throw new ErroFonteMercado("contrato");
          codigos.add(a.referencia);
          anuncios.push(a);
        }
        await esperar(800);
        if (recebidos >= esperado) break;
        if (!dados.recebidos || pagina === 50) throw new ErroFonteMercado("limite");
      }
      descobertos += esperado ?? 0;
    }
    return {
      anuncios,
      cobertura: {
        estado: semDados ? ("parcial" as const) : ("percorrida" as const),
        paginas,
        descobertos,
        lidos,
        semDados,
        falhas: 0,
        limite: 2000,
      },
    };
  };
  return {
    id: "ai-achei",
    nome: "Aí Achei Imóveis · pesquisa pública paginada (venda e locação)",
    coletarDetalhado,
    coletar: async () => (await coletarDetalhado()).anuncios,
  };
}
