import { z } from "zod";
import type { AdaptadorCobranca } from "./bancos.ts";
import type { CobrancaExterna } from "./tipos-bancarios.ts";

export const dadosConexaoBB = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  appKey: z.string().min(1),
  convenio: z.string().regex(/^\d{7}$/),
});

const boleto = z.object({
  numeroInscricaoSacadoCobranca: z.number().int().positive().max(99999999999999),
  codigoTipoInscricaoSacado: z.union([z.literal(1), z.literal(2)]),
  codigoEstadoTituloCobranca: z.number().int(),
  dataVencimentoTituloCobranca: z.string(),
  valorOriginalTituloCobranca: z.number().positive().max(10_000_000_000),
  valorPagoSacado: z.number().nonnegative(),
  valorPagamentoParcialTitulo: z.number().nonnegative(),
  dataRecebimentoTitulo: z.string(),
});

function dataBB(data: string) {
  const [dia, mes, ano] = data.split(".");
  return z.string().date().parse(`${ano}-${mes}-${dia}`);
}

export function criarConsultaBB(
  dados: z.infer<typeof dadosConexaoBB>,
  ambiente: CobrancaExterna["ambiente"],
  chamar: typeof fetch = fetch,
): AdaptadorCobranca {
  const hom = ambiente === "homologacao";
  async function json(url: URL, init: RequestInit) {
    const r = await chamar(url, { ...init, redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Consulta ao Banco do Brasil indisponível (${r.status}).`);
    return r.json();
  }

  return {
    async consultar(id) {
      if (!/^000\d{17}$/.test(id) || id.slice(3, 10) !== dados.convenio)
        throw new Error("Número do boleto incompatível com o convênio.");
      const tokenUrl = new URL("/oauth/token", hom ? "https://oauth.hm.bb.com.br" : "https://oauth.bb.com.br");
      const { access_token } = z.object({ access_token: z.string().min(1) }).parse(
        await json(tokenUrl, {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${dados.clientId}:${dados.clientSecret}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ grant_type: "client_credentials", scope: "cobrancas.boletos-info" }),
        }),
      );
      const url = new URL(`/cobrancas/v2/boletos/${id}`, hom ? "https://api.hm.bb.com.br" : "https://api.bb.com.br");
      url.search = new URLSearchParams({ numeroConvenio: dados.convenio, "gw-dev-app-key": dados.appKey }).toString();
      const p = boleto.parse(await json(url, { headers: { Authorization: `Bearer ${access_token}` } }));
      const tamanho = p.codigoTipoInscricaoSacado === 1 ? 11 : 14;
      const cliente = String(p.numeroInscricaoSacadoCobranca).padStart(tamanho, "0");
      const valorCentavos = Math.round(p.valorOriginalTituloCobranca * 100);
      if (cliente.length !== tamanho || Math.abs(valorCentavos - p.valorOriginalTituloCobranca * 100) > 0.000001)
        throw new Error("Identificação ou valor do título exige revisão financeira.");
      let situacao: CobrancaExterna["situacao"];
      let pagoEm: string | undefined;
      if (p.codigoEstadoTituloCobranca === 1 && p.valorPagoSacado === 0 && p.valorPagamentoParcialTitulo === 0) {
        situacao = "aberta";
      } else if (
        p.codigoEstadoTituloCobranca === 6 &&
        p.valorPagoSacado === p.valorOriginalTituloCobranca &&
        p.valorPagamentoParcialTitulo === 0
      ) {
        situacao = "paga";
        pagoEm = dataBB(p.dataRecebimentoTitulo);
      } else {
        throw new Error("Situação ou valor do Banco do Brasil exige revisão financeira.");
      }
      return {
        id,
        cliente,
        valorCentavos,
        vencimento: dataBB(p.dataVencimentoTituloCobranca),
        situacao,
        pagoEm,
        ambiente,
      };
    },
  };
}
