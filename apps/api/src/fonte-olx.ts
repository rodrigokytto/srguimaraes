import { type AnuncioMercado, ErroFonteMercado, type FonteMercado } from "@plataforma/mod-integracoes";
import { requisitarPublico } from "./leitura-publica.ts";
import { classificarTipoMercado } from "./radar-mercado.ts";
import { permiteRobo } from "./robots-publicos.ts";

const ORIGEM = "https://www.olx.com.br";
const BASE = "/estado-mt/regiao-de-cuiaba/outras-cidades/tangara-da-serra";
const texto = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|<!--.*?-->/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
export function lerPaginaOlx(html: string, operacao: "venda" | "locacao", agora: Date) {
  let total: number | null = null;
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]!);
      if (
        j["@type"] === "Product" &&
        j.offers?.["@type"] === "AggregateOffer" &&
        Number.isInteger(Number(j.offers.offerCount))
      )
        total = Number(j.offers.offerCount);
    } catch {
      /* Outros scripts não são anúncios. */
    }
  }
  if (total === null || total < 0 || total > 10000) throw Error("Contrato OLX indisponível.");
  const blocos = [...html.matchAll(/<section class="olx-adcard[\s\S]*?<\/section>/gi)];
  if (total > 0 && !blocos.length) throw Error("Listagem OLX incompatível.");
  const itens: AnuncioMercado[] = [];
  for (const [bloco] of blocos) {
    const campo = (classe: string) =>
      texto(
        new RegExp(`<([a-z][a-z0-9]*)[^>]*class="[^"]*${classe}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)<\\/\\1>`, "i").exec(
          bloco,
        )?.[2] ?? "",
      );
    const link = /<a[^>]*class="[^"]*olx-adcard__link[^"]*"[^>]*>/i.exec(bloco)?.[0] ?? "";
    const url = /href="([^"]+)"/.exec(link)?.[1];
    if (!url) continue;
    const u = new URL(url);
    if (u.protocol !== "https:" || u.hostname !== "mt.olx.com.br" || u.search || u.hash) continue;
    const referencia = /-(\d{8,})$/.exec(u.pathname)?.[1];
    if (!referencia) continue;
    const local = campo("olx-adcard__location");
    const bairro = /^Tangará da Serra,\s*(.*)$/i.exec(local)?.[1];
    if (!bairro) continue;
    const preco = /R\$\s*([\d.]+(?:,\d{2})?)/.exec(campo("olx-adcard__price"));
    if (!preco) continue;
    const titulo = /title="([^"]+)"/.exec(link)?.[1] ?? campo("olx-adcard__title"),
      tipo = classificarTipoMercado(titulo);
    const area = /aria-label="([\d.,]+) metros quadrados"/.exec(bloco)?.[1];
    // Detalhes acessíveis do cartão ("3 quartos", "2 banheiros", "1 vaga"); "5 ou mais" conta como 5.
    const conta = (rotulo: string) => {
      const m = new RegExp(`aria-label="(\\d{1,2})(?: ou mais)? ${rotulo}`, "i").exec(bloco);
      return m ? Number(m[1]) : undefined;
    };
    const condominio = /Condom[ií]nio\s*R\$\s*([\d.]+(?:,\d{2})?)/i.exec(texto(bloco))?.[1];
    itens.push({
      id: referencia,
      fonte: "olx",
      referencia,
      titulo: `${tipo} · ${bairro}`.slice(0, 160),
      url: u.href,
      cidade: "Tangará da Serra",
      uf: "MT",
      bairro,
      tipo,
      operacao,
      preco: Number(preco[1]!.replace(/\./g, "").replace(",", ".")),
      area: area ? Number(area.replace(/\./g, "").replace(",", ".")) : null,
      baseArea: null,
      observadoEm: agora.toISOString(),
      ...(tipo === "terreno" || tipo === "rural"
        ? {}
        : {
            quartos: conta("quartos?"),
            banheiros: conta("banheiros?"),
            vagas: conta("vagas?"),
          }),
      ...(condominio ? { condominioMensal: Number(condominio.replace(/\./g, "").replace(",", ".")) } : {}),
    });
  }
  return { total, itens, cartoes: blocos.length };
}
export function fonteOlx(requisitar: typeof fetch = fetch): FonteMercado {
  const ler = async (caminho: string) => {
    const r = await requisitarPublico(requisitar, `${ORIGEM}${caminho}`, {
      headers: { accept: "text/html,text/plain", "user-agent": "GuimaraesRadar/1.0" },
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    if ([401, 403].includes(r.status)) throw new ErroFonteMercado("acesso_negado");
    if (!r.ok || !r.body) throw Error("Fonte OLX indisponível.");
    const leitor = r.body.getReader(),
      partes: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await leitor.read();
        if (done) break;
        total += value.length;
        if (total > 2_000_000) {
          await leitor.cancel();
          throw Error("Resposta excede limite.");
        }
        partes.push(value);
      }
    } finally {
      leitor.releaseLock();
    }
    return new TextDecoder().decode(Buffer.concat(partes));
  };
  return {
    id: "olx",
    nome: "OLX · anúncios públicos TGA (venda e locação)",
    async coletar() {
      const robots = await ler("/robots.txt"),
        itens: AnuncioMercado[] = [];
      const agora = new Date();
      for (const operacao of ["venda", "locacao"] as const) {
        const caminho = `/imoveis/${operacao === "venda" ? "venda" : "aluguel"}${BASE}`;
        if (!permiteRobo(robots, caminho)) throw new ErroFonteMercado("robots");
        const primeira = lerPaginaOlx(await ler(caminho), operacao, agora);
        itens.push(...primeira.itens);
        const paginas = primeira.cartoes ? Math.ceil(primeira.total / primeira.cartoes) : 1;
        if (paginas > 20) throw new ErroFonteMercado("limite");
        for (let p = 2; p <= paginas; p++) {
          const alvo = `${caminho}?o=${p}`;
          if (!permiteRobo(robots, alvo)) throw new ErroFonteMercado("robots");
          itens.push(...lerPaginaOlx(await ler(alvo), operacao, agora).itens);
        }
      }
      return [...new Map(itens.map((i) => [`${i.operacao}:${i.referencia}`, i])).values()];
    },
  };
}
