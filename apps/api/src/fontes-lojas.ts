import type { ColetaFonteSuprimentos, MonitoramentoLoja } from "@plataforma/mod-construtora";
import { ErroColetaAdiada } from "@plataforma/mod-integracoes";
import { z } from "zod";
import { requisitarHttpsPublico } from "./https-publico.ts";
import { permiteRobo } from "./robots-publicos.ts";

const HIPER = "https://loja.hiperliga.com.br",
  ML = "https://api.mercadolibre.com";
const limpar = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[documento removido]")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[contato removido]")
    .replace(/(?:\+55\s*)?\(?\d{2}\)?[\s.-]*\d{4,5}[\s.-]*\d{4}\b/g, "[contato removido]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1100);
/** Categoria controlada: o corpo e a URL do provedor nunca integram o erro. */
export class ErroLeituraLoja extends Error {
  readonly statusHttp: number;
  readonly recusa: "politica" | "acesso_negado" | "escopos" | "desconhecido";
  readonly etapa: "anuncio" | "preco" | "frete" | "fonte";
  readonly motivo: "acesso" | "anuncio" | "provedor";
  constructor(
    status: number,
    etapa: ErroLeituraLoja["etapa"] = "fonte",
    recusa: ErroLeituraLoja["recusa"] = "desconhecido",
  ) {
    super("A leitura foi recusada pelo provedor.");
    this.statusHttp = status;
    this.recusa = recusa;
    this.etapa = etapa;
    this.motivo = status === 401 || status === 403 ? "acesso" : status === 404 ? "anuncio" : "provedor";
  }
}
async function ler(url: string, buscar: typeof fetch, token?: string) {
  const u = new URL(url);
  if (![HIPER, ML].includes(u.origin)) throw Error("Origem não homologada.");
  const r = await buscar(url, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      accept: "application/json",
      "user-agent": "GuimaraesRadar/1.0 (+https://guimaraes.kytto.com.br)",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (r.status === 429) {
    const valor = r.headers.get("retry-after"),
      segundos = valor && /^\d+$/.test(valor) ? Number(valor) : null;
    const data = segundos !== null ? Date.now() + segundos * 1000 : valor ? Date.parse(valor) : NaN;
    const fim = Number.isFinite(new Date(data).getTime()) && data > Date.now() ? data : Date.now() + 60 * 60 * 1000;
    throw new ErroColetaAdiada(new Date(fim).toISOString());
  }
  if (!r.ok) {
    let recusa: ErroLeituraLoja["recusa"] = "desconhecido";
    // Corpo limitado e descartado: somente códigos oficiais conhecidos viram categorias.
    if (u.origin === ML && r.status === 403 && r.body) {
      const leitor = r.body.getReader();
      const partes: Uint8Array[] = [];
      let total = 0;
      try {
        while (true) {
          const p = await leitor.read();
          if (p.done) break;
          total += p.value.length;
          if (total > 16384) break;
          partes.push(p.value);
        }
        if (total <= 16384) {
          const d = JSON.parse(Buffer.concat(partes).toString("utf8"));
          if (d?.code === "PA_UNAUTHORIZED_RESULT_FROM_POLICIES") recusa = "politica";
          else if (d?.code === "access_denied" || d?.error === "access_denied") recusa = "acesso_negado";
          else if (d?.error === "Invalid scopes") recusa = "escopos";
        }
      } catch {
        /* Resposta desconhecida continua sem corpo bruto. */
      } finally {
        await leitor.cancel().catch(() => {});
      }
    }
    throw new ErroLeituraLoja(
      r.status,
      u.pathname.endsWith("/shipping_options")
        ? "frete"
        : u.pathname.endsWith("/sale_price")
          ? "preco"
          : u.pathname.startsWith("/items/")
            ? "anuncio"
            : "fonte",
      recusa,
    );
  }
  if (Number(r.headers.get("content-length") ?? 0) > 1_500_000 || !r.body) throw Error("Resposta fora do limite.");
  const leitor = r.body.getReader();
  let total = 0;
  const partes: Uint8Array[] = [];
  while (true) {
    const p = await leitor.read();
    if (p.done) break;
    total += p.value.length;
    if (total > 1_500_000) {
      await leitor.cancel();
      throw Error("Resposta fora do limite.");
    }
    partes.push(p.value);
  }
  return { texto: Buffer.concat(partes).toString("utf8"), headers: r.headers };
}
const precoWoo = z.object({
  price: z.string().regex(/^\d+$/),
  currency_code: z.literal("BRL"),
  currency_minor_unit: z.literal(2),
  price_range: z.null(),
});
const produtoWoo = z.object({
  id: z.number().int().positive(),
  name: z.string().min(3),
  sku: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[A-Za-z0-9._-]+$/),
  type: z.literal("simple"),
  permalink: z.url().startsWith(`${HIPER}/product/`),
  is_in_stock: z.boolean(),
  is_purchasable: z.literal(true),
  is_password_protected: z.literal(false).optional(),
  prices: precoWoo,
});
export async function coletarHiperliga(buscar: typeof fetch = requisitarHttpsPublico): Promise<ColetaFonteSuprimentos> {
  const caminho = "/wp-json/wc/store/v1/products",
    robots = await ler(`${HIPER}/robots.txt`, buscar);
  if (!permiteRobo(robots.texto, caminho)) throw Error("Coleta impedida pelo robots da fonte.");
  const registros: ColetaFonteSuprimentos["registros"] = [];
  let rejeitados = 0,
    paginas = 0,
    totalInformado = 0,
    totalPaginas = 1;
  for (let p = 1; p <= Math.min(totalPaginas, 3); p++) {
    const consulta = `${caminho}?per_page=30&page=${p}&orderby=id&order=asc`;
    if (!permiteRobo(robots.texto, consulta)) throw Error("Consulta impedida pelo robots da fonte.");
    const r = await ler(`${HIPER}${consulta}`, buscar);
    const itens = z.array(z.unknown()).max(30).parse(JSON.parse(r.texto));
    paginas++;
    totalInformado = Number(r.headers.get("x-wp-total") ?? itens.length);
    totalPaginas = Number(r.headers.get("x-wp-totalpages") ?? 1);
    if (
      !Number.isSafeInteger(totalInformado) ||
      totalInformado < 0 ||
      !Number.isSafeInteger(totalPaginas) ||
      totalPaginas < 1
    )
      throw Error("Paginação inválida.");
    for (const bruto of itens) {
      const v = produtoWoo.safeParse(bruto);
      if (!v.success) {
        rejeitados++;
        continue;
      }
      const d = v.data,
        centavos = Number(d.prices.price);
      if (!Number.isSafeInteger(centavos) || centavos <= 0 || centavos > 100_000_000_000) {
        rejeitados++;
        continue;
      }
      registros.push({
        id: `hiperliga:${d.id}`,
        codigo: d.id,
        descricao: limpar(d.name),
        sku: limpar(d.sku),
        natureza: "preco_anunciado",
        url: d.permalink,
        valorCentavos: centavos,
        valorOriginalReais: centavos / 100,
        unidade: "1 produto/embalagem do anúncio; conferir especificação",
        disponibilidade: d.is_in_stock ? "anunciada" : "indisponivel",
      });
    }
  }
  const unicos = [...new Map(registros.map((r) => [r.id, r])).values()];
  if (!unicos.length) throw Error("Nenhum produto simples com SKU e preço válido; retrato anterior preservado.");
  return {
    fonte: "suprimentos_hiperliga",
    coletadoEm: new Date().toISOString(),
    registros: unicos,
    cobertura: {
      descricao:
        "Preços anunciados na loja Hiperliga, somente produtos simples com SKU. Variações e preços zerados excluídos. Não incluem frete, desconto negociado ou prazo para TGA. Disponibilidade é a anunciada, sem quantidade ou reserva.",
      parcial: true,
      paginas,
      totalInformado,
      rejeitados,
    },
  };
}
const itemMl = z.object({
  id: z.string(),
  site_id: z.literal("MLB"),
  status: z.literal("active"),
  condition: z.literal("new"),
  currency_id: z.literal("BRL"),
  available_quantity: z.number().nonnegative(),
  title: z.string().min(3),
  permalink: z.url().refine((v) => {
    const u = new URL(v);
    return (
      ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      !u.port &&
      ["produto.mercadolivre.com.br", "www.mercadolivre.com.br"].includes(u.hostname)
    );
  }),
  variations: z.array(z.unknown()).max(0),
  attributes: z.array(z.object({ id: z.string(), value_name: z.string().nullish() })).default([]),
});
const fretes = z.object({
  destination: z.object({ zip_code: z.string() }),
  options: z
    .array(
      z.object({
        currency_id: z.string(),
        cost: z.number().nonnegative(),
        shipping_option_type: z.string(),
        estimated_delivery_time: z.object({ date: z.string().nullish() }).nullish(),
      }),
    )
    .max(100),
});
export async function coletarMercadoLivre(
  monitoramentos: MonitoramentoLoja[],
  token: string,
  buscar: typeof fetch = requisitarHttpsPublico,
): Promise<ColetaFonteSuprimentos> {
  if (!token) throw Error("Mercado Livre aguarda credencial autorizada.");
  const itens = monitoramentos.filter((m) => m.provedor === "mercadolivre");
  if (!itens.length || itens.length > 10) throw Error("Configure de um a dez itens Mercado Livre antes da coleta.");
  const registros: ColetaFonteSuprimentos["registros"] = [];
  let paginas = 0;
  for (const m of itens) {
    if (!/^MLB\d{6,14}$/.test(m.codigo) || !/^\d{8}$/.test(m.cep)) throw Error("Monitoramento inválido.");
    const bruto = await ler(`${ML}/items/${m.codigo}`, buscar, token),
      d = itemMl.parse(JSON.parse(bruto.texto));
    if (d.id !== m.codigo) throw Error("Item retornado não corresponde ao monitoramento.");
    const preco = await diagnosticarPrecoMercadoLivre(m.codigo, token, buscar);
    if (preco.http !== 200 || preco.valorCentavos === undefined)
      throw new ErroLeituraLoja(preco.http, "preco", preco.recusa);
    const centavos = preco.valorCentavos;
    paginas += 2;
    const r: ColetaFonteSuprimentos["registros"][number] = {
      id: `ml:${m.codigo}:${m.cep}`,
      codigo: Number(m.codigo.slice(3)),
      descricao: limpar(d.title),
      sku: m.codigo,
      natureza: "preco_anunciado",
      url: d.permalink.replace(/^http:/, "https:"),
      valorCentavos: centavos,
      valorOriginalReais: centavos / 100,
      unidade: "1 artigo do anúncio; conferir embalagem",
      cep: m.cep,
      disponibilidade: d.available_quantity > 0 ? "anunciada" : "indisponivel",
      marca: limpar(d.attributes.find((a) => a.id === "BRAND")?.value_name ?? "Não informada"),
    };
    if (d.available_quantity === 0) {
      registros.push(r);
      continue;
    }
    const entrega = fretes.parse(
      JSON.parse((await ler(`${ML}/items/${m.codigo}/shipping_options?zip_code=${m.cep}`, buscar, token)).texto),
    );
    paginas++;
    if (entrega.destination.zip_code !== m.cep) throw Error("Destino da estimativa não corresponde ao monitoramento.");
    const op = entrega.options
      .filter((o) => o.currency_id === "BRL" && o.shipping_option_type === "address" && o.cost <= 1_000_000_000)
      .sort((a, b) => a.cost - b.cost)[0];
    if (op) {
      r.freteEstimadoCentavos = Math.round(op.cost * 100);
      r.quantidadeFrete = 1;
      const data = op.estimated_delivery_time?.date;
      if (data && z.iso.datetime({ offset: true }).safeParse(data).success) r.entregaEstimada = data;
    }
    registros.push(r);
  }
  return {
    fonte: "suprimentos_mercadolivre",
    coletadoEm: new Date().toISOString(),
    registros,
    cobertura: {
      descricao:
        "API oficial, itens identificados e sem variação. Frete e prazo são estimativas para um único artigo/embalagem e CEP informado; não valem para o lote da obra. Sem benefícios personalizados de comprador, reserva ou compra.",
      parcial: true,
      paginas,
      totalInformado: itens.length,
      rejeitados: 0,
    },
  };
}

/** Metadados de acesso da aplicação própria; não devolve identidade, segredo ou corpo bruto. */
export async function diagnosticarAplicacaoMercadoLivre(
  appId: string,
  token: string,
  buscar: typeof fetch = requisitarHttpsPublico,
) {
  if (!/^\d{1,25}$/.test(appId) || !token) throw Error("Aplicação não configurada.");
  async function consultar(caminho: string) {
    try {
      return { http: 200, dados: JSON.parse((await ler(`${ML}${caminho}`, buscar, token)).texto) as unknown };
    } catch (e) {
      if (e instanceof ErroLeituraLoja) return { http: e.statusHttp, dados: null };
      throw Error("Diagnóstico não concluído.");
    }
  }
  const conta = await consultar("/users/me");
  const perfil = z.object({ status: z.object({ site_status: z.string() }).optional() }).safeParse(conta.dados);
  const app = await consultar(`/applications/${appId}`);
  const dados = z
    .object({
      active: z.boolean().optional(),
      sandbox_mode: z.boolean().optional(),
      scopes: z.array(z.string().max(200)).max(100).optional(),
      certification_status: z.string().max(50).optional(),
    })
    .safeParse(app.dados);
  return {
    conta: {
      http: conta.http,
      ativa: perfil.success && perfil.data.status ? perfil.data.status.site_status === "active" : null,
    },
    aplicacao: {
      http: app.http,
      ativa: dados.success ? (dados.data.active ?? null) : null,
      modoTeste: dados.success ? (dados.data.sandbox_mode ?? null) : null,
      certificada:
        dados.success && dados.data.certification_status ? dados.data.certification_status === "certified" : null,
      escopos: dados.success
        ? (dados.data.scopes ?? []).filter((s) => /^(read|write|offline_access|urn:ml:[a-zA-Z0-9:._-]{1,150})$/.test(s))
        : [],
    },
  };
}

/** Consulta de capacidade do recurso oficial de preço; não substitui acesso negado ao anúncio. */
export async function diagnosticarPrecoMercadoLivre(
  codigo: string,
  token: string,
  buscar: typeof fetch = requisitarHttpsPublico,
) {
  if (!/^MLB\d{6,14}$/.test(codigo) || !token) throw Error("Diagnóstico de preço inválido.");
  try {
    const r = await ler(`${ML}/items/${codigo}/sale_price?context=channel_marketplace`, buscar, token);
    const d = z
      .object({ amount: z.number().positive().max(1_000_000_000), currency_id: z.literal("BRL") })
      .parse(JSON.parse(r.texto));
    const valorCentavos = Math.round(d.amount * 100);
    if (Math.abs(valorCentavos / 100 - d.amount) > 0.000001) throw Error("Preço fora da precisão monetária.");
    return { http: 200, valorCentavos, moeda: d.currency_id };
  } catch (e) {
    if (e instanceof ErroLeituraLoja) return { http: e.statusHttp, recusa: e.recusa };
    if (e instanceof ErroColetaAdiada) throw e;
    throw Error("Não foi possível validar o preço oficial.");
  }
}

/** Matriz operacional limitada. Cada recurso é independente; não autoriza coleta ou compra. */
export async function diagnosticarCenariosMercadoLivre(token: string, buscar: typeof fetch = requisitarHttpsPublico) {
  if (!token) throw Error("Diagnóstico aguarda conexão autorizada.");
  const resultados: {
    cenario: string;
    http: number | null;
    recusa?: ErroLeituraLoja["recusa"] | "limite" | "formato_ou_rede";
    quantidade?: number;
    statusItens?: number[];
    estruturaLote?: string;
    chavesLote?: string[];
    ofertaCatalogoPresente?: boolean;
    precoCatalogoInformado?: boolean;
    estadoCatalogo?:
      | "sem_oferta"
      | "produto_inativo"
      | "formato_desconhecido"
      | "oferta_sem_preco"
      | "oferta_com_preco";
  }[] = [];
  let usuario: number | undefined;
  const codigo = "MLB4477246229";
  const cenarios: [string, string][] = [
    ["conta", "/users/me"],
    ["busca", "/sites/MLB/search?q=argamassa&limit=1"],
    ["catalogo", "/products/search?status=active&site_id=MLB&q=argamassa&limit=1"],
    ["anuncio", `/items/${codigo}`],
    ["lote", `/items/bulk?ids=${codigo}`],
    ["preco", `/items/${codigo}/sale_price?context=channel_marketplace`],
    ["frete", `/items/${codigo}/shipping_options?zip_code=78300000`],
    ["itens_proprios", ""],
  ];
  for (const [cenario, caminho] of cenarios) {
    if (cenario === "itens_proprios" && !usuario) continue;
    try {
      const bruto = await ler(
        `${ML}${cenario === "itens_proprios" ? `/users/${usuario}/items/search?limit=1` : caminho}`,
        buscar,
        token,
      );
      const d: unknown = JSON.parse(bruto.texto);
      if (cenario === "conta") {
        const perfil = z.object({ id: z.number().int().positive().safe() }).safeParse(d);
        if (perfil.success) usuario = perfil.data.id;
      }
      const lista = z.object({ results: z.array(z.unknown()).max(100) }).safeParse(d);
      if (cenario === "catalogo" && lista.success) {
        const produto = z.object({ id: z.string().regex(/^MLB\d{6,14}$/) }).safeParse(lista.data.results[0]);
        if (produto.success) cenarios.push(["produto_catalogo", `/products/${produto.data.id}`]);
      }
      const produto = z
        .object({
          status: z.literal("active"),
          buy_box_winner: z.object({
            item_id: z.string().regex(/^MLB\d{6,14}$/),
            price: z.number().positive().max(1_000_000_000).optional(),
            currency_id: z.string().optional(),
          }),
        })
        .safeParse(d);
      if (cenario === "produto_catalogo" && produto.success) {
        const item = produto.data.buy_box_winner.item_id;
        cenarios.push(
          ["anuncio_catalogo", `/items/${item}`],
          ["preco_catalogo", `/items/${item}/sale_price?context=channel_marketplace`],
          ["frete_catalogo", `/items/${item}/shipping_options?zip_code=78300000`],
        );
      }
      if (cenario === "itens_proprios" && lista.success) {
        const proprio = z
          .string()
          .regex(/^MLB\d{6,14}$/)
          .safeParse(lista.data.results[0]);
        if (proprio.success)
          cenarios.push(
            ["anuncio_proprio", `/items/${proprio.data}`],
            ["preco_proprio", `/items/${proprio.data}/sale_price?context=channel_marketplace`],
          );
      }
      const envelope = z.record(z.string(), z.unknown()).safeParse(d);
      const precoCatalogoInformado =
        produto.success &&
        produto.data.buy_box_winner.currency_id === "BRL" &&
        produto.data.buy_box_winner.price !== undefined &&
        Math.abs(Math.round(produto.data.buy_box_winner.price * 100) / 100 - produto.data.buy_box_winner.price) <
          0.000001;
      const estadoCatalogo = produto.success
        ? precoCatalogoInformado
          ? ("oferta_com_preco" as const)
          : ("oferta_sem_preco" as const)
        : envelope.success && envelope.data.status === "inactive"
          ? ("produto_inativo" as const)
          : envelope.success && envelope.data.status === "active" && envelope.data.buy_box_winner === null
            ? ("sem_oferta" as const)
            : ("formato_desconhecido" as const);
      const chaveLista = envelope.success
        ? ["results", "items", "data"].find((chave) => Array.isArray(envelope.data[chave]))
        : undefined;
      const valoresLote = Array.isArray(d) ? d : chaveLista && envelope.success ? envelope.data[chaveLista] : null;
      const lote = z
        .array(
          z.union([
            z.object({ status_code: z.number().int().min(100).max(599) }).transform((v) => v.status_code),
            z.object({ code: z.number().int().min(100).max(599) }).transform((v) => v.code),
          ]),
        )
        .max(20)
        .safeParse(valoresLote);
      resultados.push({
        cenario,
        http: 200,
        ...(lista.success ? { quantidade: lista.data.results.length } : {}),
        ...(cenario === "produto_catalogo"
          ? {
              ofertaCatalogoPresente: produto.success,
              precoCatalogoInformado,
              estadoCatalogo,
            }
          : {}),
        ...(cenario === "lote"
          ? {
              estruturaLote: Array.isArray(d) ? "lista" : (chaveLista ?? "outro"),
              chavesLote: envelope.success
                ? [
                    "results",
                    "items",
                    "data",
                    "body",
                    "status_code",
                    "code",
                    "id",
                    "error",
                    "message",
                    "paging",
                  ].filter((chave) => Object.hasOwn(envelope.data, chave))
                : [],
              ...(lote.success ? { statusItens: lote.data } : {}),
            }
          : {}),
      });
    } catch (e) {
      if (e instanceof ErroColetaAdiada) {
        resultados.push({ cenario, http: 429, recusa: "limite" });
        break;
      }
      resultados.push({
        cenario,
        http: e instanceof ErroLeituraLoja ? e.statusHttp : null,
        recusa: e instanceof ErroLeituraLoja ? e.recusa : "formato_ou_rede",
      });
    }
  }
  return resultados;
}
