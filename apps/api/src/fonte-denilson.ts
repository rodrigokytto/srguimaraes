import type { AnuncioMercado, FonteMercado } from "@plataforma/mod-integracoes";
import { classificarTipoMercado } from "./radar-mercado.ts";
import { permiteRobo } from "./robots-publicos.ts";

const ORIGEM = "https://www.denilsonimobiliaria.com.br";
export function lerRecentesDenilson(html: string, agora: Date) {
  const blocos = [...html.matchAll(/<tr class="c49-statistic-recent_row"[\s\S]*?<\/tr>/gi)];
  if (!blocos.length) throw Error("Contrato de anúncios recentes alterado.");
  const itens: AnuncioMercado[] = [];
  for (const [b] of blocos) {
    const m =
      /href="https:\/\/www\.denilsonimobiliaria\.com\.br\/(\d+)\/imoveis\/((venda|locacao)-[a-z0-9-]+-tangara-da-serra-mt)"/.exec(
        b,
      );
    if (!m) continue;
    const campo = (classe: string) =>
      new RegExp(`class="${classe}"[^>]*>([\\s\\S]*?)<\\/div>`)
        .exec(b)?.[1]
        ?.replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim() ?? "";
    const preco = /R\$\s*([\d.,]+)/.exec(campo("c49-statistic-info_value"));
    if (!preco) continue;
    const t = classificarTipoMercado(campo("c49-statistic-info_type"));
    itens.push({
      id: m[1]!,
      fonte: "denilson",
      referencia: m[1]!,
      titulo: `${t} · anúncio recente ${m[1]}`,
      url: `${ORIGEM}/${m[1]}/imoveis/${m[2]}`,
      cidade: "Tangará da Serra",
      uf: "MT",
      bairro: campo("c49-statistic-info_neighbourhood"),
      tipo: t,
      operacao: m[3] === "venda" ? "venda" : "locacao",
      preco: Number(preco[1]!.replace(/\./g, "").replace(",", ".")),
      area: null,
      baseArea: null,
      observadoEm: agora.toISOString(),
    });
  }
  return [...new Map(itens.map((i) => [i.referencia, i])).values()];
}
export function fonteDenilson(requisitar: typeof fetch = fetch): FonteMercado {
  const ler = async (caminho: string) => {
    const r = await requisitar(`${ORIGEM}${caminho}`, {
      redirect: "error",
      headers: { "user-agent": "GuimaraesRadar/1.0", accept: "text/html,text/plain" },
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok || !r.body) throw Error("Fonte indisponível.");
    const leitor = r.body.getReader(),
      partes: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const v = await leitor.read();
        if (v.done) break;
        total += v.value.length;
        if (total > 1_000_000) {
          await leitor.cancel();
          throw Error("Resposta excede limite.");
        }
        partes.push(v.value);
      }
    } finally {
      leitor.releaseLock();
    }
    return new TextDecoder().decode(Buffer.concat(partes));
  };
  return {
    id: "denilson",
    nome: "Denilson · feed público de anúncios recentes TGA",
    async coletar() {
      const robots = await ler("/robots.txt");
      if (!permiteRobo(robots, "/")) throw Error("Leitura não permitida.");
      return lerRecentesDenilson(await ler("/"), new Date());
    },
  };
}
