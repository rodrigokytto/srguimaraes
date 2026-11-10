import type { BANCOS_CONHECIDOS } from "@plataforma/mod-credito";
import { z } from "zod";

type CodigoBanco = (typeof BANCOS_CONHECIDOS)[number]["codigo"];

const bases = {
  caixa: "https://api.openbanking.caixa.gov.br",
  bb: "https://opendata.api.bb.com.br",
  sicredi: "https://api.sicredi.com.br",
  sicoob: "https://openfinance.sicoob.com.br",
  inter: "https://api.openbanking.bancointer.com.br",
  itau: "https://api.itau",
  bradesco: "https://api.bradesco.com/bradesco",
  santander: "https://openbanking.api.santander.com.br",
} as const satisfies Record<CodigoBanco, string>;

const familias = {
  financiamentos: "opendata-financings/v1/personal-financings",
  emprestimos: "opendata-loans/v1/personal-loans",
} as const;

const tamanhoPagina = 20;
const limiteResposta = 256_000;
const maxPaginas = 10;
const pagina = z.object({
  data: z.array(z.object({ type: z.string().regex(/^[A-Z0-9_]{1,100}$/) })).max(tamanhoPagina),
  meta: z.object({ totalRecords: z.number().int().nonnegative(), totalPages: z.number().int().nonnegative() }),
});

type ResultadoCatalogo =
  | { fonte: string; estado: "consultado"; total: number; tipos: string[]; amostra: number }
  | { fonte: string; estado: "indisponivel" | "resposta_invalida" };

async function lerPagina(resposta: Response) {
  const leitor = resposta.body?.getReader();
  if (!leitor) throw new Error("Catálogo sem conteúdo.");
  const decodificador = new TextDecoder();
  let bytes = 0;
  let texto = "";
  try {
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limiteResposta) throw new Error("Catálogo acima do limite.");
      texto += decodificador.decode(value, { stream: true });
    }
    return pagina.parse(JSON.parse(texto + decodificador.decode()));
  } finally {
    await leitor.cancel();
  }
}

async function consultar(fonte: string, requisitar: typeof fetch): Promise<ResultadoCatalogo> {
  const sinal = AbortSignal.timeout(8000);
  const url = new URL(fonte);
  const tipos = new Set<string>();
  let total = 0;
  let amostra = 0;
  let paginas = 1;
  for (let n = 1; n <= Math.min(paginas, maxPaginas); n++) {
    url.searchParams.set("page", String(n));
    let resposta: Response;
    try {
      resposta = await requisitar(url.toString(), {
        method: "GET",
        headers: { accept: "application/json" },
        redirect: "error",
        signal: sinal,
      });
      if (!resposta.ok) {
        await resposta.body?.cancel();
        if (n === 1) return { fonte, estado: "indisponivel" };
        break;
      }
    } catch {
      if (n === 1) return { fonte, estado: "indisponivel" };
      break;
    }
    try {
      const { data, meta } = await lerPagina(resposta);
      if (n === 1) {
        total = meta.totalRecords;
        paginas = meta.totalPages;
      }
      if (
        meta.totalRecords !== total ||
        meta.totalPages !== paginas ||
        total < amostra + data.length ||
        (total > 0 && (data.length === 0 || paginas === 0))
      )
        throw new Error("Paginação incompatível.");
      amostra += data.length;
      for (const item of data) tipos.add(item.type);
      if (amostra === total) break;
    } catch {
      if (n === 1) return { fonte, estado: "resposta_invalida" };
      break;
    }
  }
  return { fonte, estado: "consultado", total, amostra, tipos: [...tipos].sort() };
}

export async function consultarCatalogosPublicos(banco: CodigoBanco, requisitar: typeof fetch = fetch) {
  const fonte = (familia: string) => `${bases[banco]}/open-banking/${familia}?page=1&page-size=${tamanhoPagina}`;
  const [financiamentos, emprestimos] = await Promise.all([
    consultar(fonte(familias.financiamentos), requisitar),
    consultar(fonte(familias.emprestimos), requisitar),
  ]);
  return { banco, consultadoEm: new Date().toISOString(), financiamentos, emprestimos };
}

export type CatalogosPublicosCredito = Awaited<ReturnType<typeof consultarCatalogosPublicos>>;
