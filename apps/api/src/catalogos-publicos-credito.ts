import { BANCOS_CONHECIDOS } from "@plataforma/mod-credito";
import { z } from "zod";
import { requisitarHttpsPublico } from "./https-publico.ts";
import { raizIcpBrasilV10 } from "./raiz-icp-brasil-v10.ts";

type CodigoBancoIntegrado = (typeof BANCOS_CONHECIDOS)[number]["codigo"];

const basesIntegradas = {
  caixa: "https://api.openbanking.caixa.gov.br",
  bb: "https://opendata.api.bb.com.br",
  sicredi: "https://api.sicredi.com.br",
  sicoob: "https://openfinance.sicoob.com.br",
  inter: "https://api.openbanking.bancointer.com.br",
  itau: "https://api.itau",
  bradesco: "https://api.bradesco.com/bradesco",
  santander: "https://openbanking.api.santander.com.br",
} as const satisfies Record<CodigoBancoIntegrado, string>;

const fontesAdicionais = [
  { codigo: "banrisul", nome: "Banrisul", base: "https://openbanking.banrisul.com.br" },
  { codigo: "safra", nome: "Safra", base: "https://api.safra.com.br" },
  { codigo: "mercantil", nome: "Banco Mercantil do Brasil", base: "https://openfinance.mercantil.com.br" },
  { codigo: "bv", nome: "Banco BV", base: "https://api-openbanking.bvopen.com.br" },
  { codigo: "pan", nome: "Banco PAN", base: "https://api-openbanking.bancopan.com.br" },
] as const;

const fontes = [
  ...BANCOS_CONHECIDOS.map(({ codigo, nome }) => ({ codigo, nome, base: basesIntegradas[codigo] })),
  ...fontesAdicionais,
];
type CodigoBanco = (typeof fontes)[number]["codigo"];
export const instituicoesCatalogo = fontes.map(({ codigo, nome }) => ({ codigo, nome }));

const familias = {
  financiamentos: "opendata-financings/v1/personal-financings",
  emprestimos: "opendata-loans/v1/personal-loans",
} as const;

const hostsIcpBrasil = new Set(
  [basesIntegradas.caixa, basesIntegradas.sicoob, basesIntegradas.inter, basesIntegradas.bradesco].map(
    (base) => new URL(base).host,
  ),
);

const requisitarCatalogo: typeof fetch = (entrada, opcoes) => {
  const url = new URL(String(entrada));
  if (url.protocol === "https:" && hostsIcpBrasil.has(url.host))
    return requisitarHttpsPublico(url, opcoes, raizIcpBrasilV10);
  if (url.origin === "https://api-openbanking.bvopen.com.br") return requisitarHttpsPublico(url, opcoes);
  return fetch(entrada, opcoes);
};

const tamanhoPagina = 20;
const maxRegistrosPorPagina = 100;
const limiteResposta = 256_000;
const maxPaginas = 10;
const pagina = z.object({
  data: z.array(z.object({ type: z.string().regex(/^[A-Z0-9_]{1,100}$/) })).max(maxRegistrosPorPagina),
  meta: z.object({ totalRecords: z.number().int().nonnegative(), totalPages: z.number().int().nonnegative() }),
});

type ResultadoCatalogo =
  | { fonte: string; estado: "consultado"; total: number | null; tipos: string[]; amostra: number }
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
        if (total < data.length || (data.length > 0 && (paginas === 0 || (paginas === 1 && data.length !== total))))
          return {
            fonte,
            estado: "consultado",
            total: null,
            amostra: data.length,
            tipos: [...new Set(data.map((d) => d.type))].sort(),
          };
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

export async function consultarCatalogosPublicos(banco: CodigoBanco, requisitar: typeof fetch = requisitarCatalogo) {
  const base = fontes.find((f) => f.codigo === banco)?.base;
  if (!base) throw new Error("Instituição fora do catálogo.");
  const fonte = (familia: string) => `${base}/open-banking/${familia}?page=1&page-size=${tamanhoPagina}`;
  const [financiamentos, emprestimos] = await Promise.all([
    consultar(fonte(familias.financiamentos), requisitar),
    consultar(fonte(familias.emprestimos), requisitar),
  ]);
  return { banco, consultadoEm: new Date().toISOString(), financiamentos, emprestimos };
}

export type CatalogosPublicosCredito = Awaited<ReturnType<typeof consultarCatalogosPublicos>>;
