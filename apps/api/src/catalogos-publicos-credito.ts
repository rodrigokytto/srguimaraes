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
  {
    codigo: "aymore",
    nome: "Aymoré Crédito, Financiamento e Investimento",
    base: "https://financiamentos.api.santander.com.br",
  },
  { codigo: "guanabara", nome: "Banco Guanabara", base: "https://openbanking.bancoguanabara.com.br" },
  { codigo: "mercadopago", nome: "Mercado Pago", base: "https://api.mercadopago.com" },
  { codigo: "unicred", nome: "Unicred", base: "https://api.e-unicred.com.br" },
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
const origensHttpsNativo = new Set(
  fontesAdicionais
    .filter(({ codigo }) => codigo === "bv" || codigo === "safra")
    .map(({ base }) => new URL(base).origin),
);

const requisitarCatalogo: typeof fetch = (entrada, opcoes) => {
  const url = new URL(String(entrada));
  if (url.protocol === "https:" && hostsIcpBrasil.has(url.host))
    return requisitarHttpsPublico(url, opcoes, raizIcpBrasilV10);
  if (origensHttpsNativo.has(url.origin)) return requisitarHttpsPublico(url, opcoes);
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
  | {
      fonte: string;
      estado: "consultado";
      total: number | null;
      tipos: string[];
      amostra: number;
      totalDeclarado?: number;
      revalidado?: boolean;
      divergencia?: "total_menor_que_recebido" | "pagina_unica_incompleta" | "paginacao_alterada";
    }
  | { fonte: string; estado: "indisponivel" | "resposta_invalida"; motivo?: "acesso_recusado" };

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

async function carregarPagina(fonte: string, n: number, requisitar: typeof fetch, sinal: AbortSignal) {
  const url = new URL(fonte);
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
      return {
        estado: "indisponivel",
        motivo: resposta.status === 403 ? "acesso_recusado" : undefined,
      } as const;
    }
  } catch {
    return { estado: "indisponivel" } as const;
  }
  try {
    return { estado: "consultado", pagina: await lerPagina(resposta) } as const;
  } catch {
    return { estado: "resposta_invalida" } as const;
  }
}

async function consultar(
  fonte: string,
  requisitar: typeof fetch,
  catalogoExtenso: boolean,
): Promise<ResultadoCatalogo> {
  const sinal = AbortSignal.timeout(catalogoExtenso ? 18_000 : 8000);
  let primeira = await carregarPagina(fonte, 1, requisitar, sinal);
  let revalidado = false;
  const incoerente = (p: z.infer<typeof pagina>) =>
    p.meta.totalRecords < p.data.length ||
    (p.data.length > 0 &&
      (p.meta.totalPages === 0 || (p.meta.totalPages === 1 && p.data.length !== p.meta.totalRecords)));
  if (primeira.estado === "consultado" && incoerente(primeira.pagina)) {
    const confirmacao = await carregarPagina(fonte, 1, requisitar, sinal);
    revalidado = confirmacao.estado === "consultado";
    // Falha na confirmação não apaga os produtos válidos já recebidos.
    if (confirmacao.estado === "consultado") primeira = confirmacao;
  }
  if (primeira.estado !== "consultado") return { fonte, ...primeira };
  const { data, meta } = primeira.pagina;
  const total = meta.totalRecords;
  const paginas = meta.totalPages;
  let amostra = data.length;
  if (total > 0 && amostra === 0) return { fonte, estado: "resposta_invalida" };
  const tipos = new Set(data.map((item) => item.type));
  if (total < amostra || (amostra > 0 && (paginas === 0 || (paginas === 1 && amostra !== total))))
    return {
      fonte,
      estado: "consultado",
      total: null,
      totalDeclarado: total,
      amostra,
      tipos: [...tipos].sort(),
      revalidado,
      divergencia: total < amostra ? "total_menor_que_recebido" : "pagina_unica_incompleta",
    };
  // O Sicoob fixa 25 itens por página. Os demais catálogos mantêm o orçamento anterior.
  const limite = Math.min(paginas, catalogoExtenso ? 40 : maxPaginas);
  const concorrencia = catalogoExtenso ? 4 : 1;
  paginacao: for (let n = 2; n <= limite && amostra < total && !sinal.aborted; n += concorrencia) {
    const lote = await Promise.all(
      Array.from({ length: Math.min(concorrencia, limite - n + 1) }, (_, i) =>
        carregarPagina(fonte, n + i, requisitar, sinal),
      ),
    );
    for (const resultado of lote) {
      if (resultado.estado !== "consultado") break paginacao;
      const { data: registros, meta: contagem } = resultado.pagina;
      if (contagem.totalRecords !== total || contagem.totalPages !== paginas || total < amostra + registros.length)
        return {
          fonte,
          estado: "consultado",
          total: null,
          totalDeclarado: total,
          amostra,
          tipos: [...tipos].sort(),
          revalidado,
          divergencia: "paginacao_alterada",
        };
      if (registros.length === 0) break paginacao;
      amostra += registros.length;
      for (const item of registros) tipos.add(item.type);
      if (amostra === total) break paginacao;
    }
  }
  return {
    fonte,
    estado: "consultado",
    total,
    amostra,
    tipos: [...tipos].sort(),
    ...(revalidado ? { revalidado } : {}),
  };
}

export async function consultarCatalogosPublicos(banco: CodigoBanco, requisitar: typeof fetch = requisitarCatalogo) {
  const base = fontes.find((f) => f.codigo === banco)?.base;
  if (!base) throw new Error("Instituição fora do catálogo.");
  const fonte = (familia: string) => `${base}/open-banking/${familia}?page=1&page-size=${tamanhoPagina}`;
  const catalogoExtenso = banco === "sicoob";
  const [financiamentos, emprestimos] = await Promise.all([
    consultar(fonte(familias.financiamentos), requisitar, catalogoExtenso),
    consultar(fonte(familias.emprestimos), requisitar, catalogoExtenso),
  ]);
  return { banco, consultadoEm: new Date().toISOString(), financiamentos, emprestimos };
}

export type CatalogosPublicosCredito = Awaited<ReturnType<typeof consultarCatalogosPublicos>>;
