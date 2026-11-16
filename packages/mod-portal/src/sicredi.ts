import { z } from "zod";
import type { AdaptadorCobranca } from "./bancos.ts";
import type { CobrancaExterna } from "./tipos-bancarios.ts";

const nossoNumero = z.string().regex(/^\d{9}$/);
const valor = z.number().positive().max(10_000_000_000);
const boleto = z.object({
  nossoNumero,
  pagador: z.object({ documento: z.string().regex(/^(\d{11}|[0-9A-Z]{12}[0-9]{2})$/i) }),
  dataVencimento: z.string().date(),
  valorNominal: valor,
  situacao: z.string(),
  linhaDigitavel: z
    .string()
    .regex(/^\d{47}$/)
    .optional(),
  dadosLiquidacao: z.object({ data: z.string().datetime({ offset: true }), valor }).nullish(),
});
export const dadosConexaoSicredi = z.object({
  apiKey: z.string().uuid(),
  codigoAcesso: z.string().min(1),
  beneficiario: z.string().regex(/^\d{5}$/),
  cooperativa: z.string().regex(/^\d{4}$/),
  posto: z.string().regex(/^\d{2}$/),
});

type Dados = z.infer<typeof dadosConexaoSicredi>;
type Ambiente = CobrancaExterna["ambiente"];

export function criarConsultaSicredi(d: Dados, ambiente: Ambiente, chamar: typeof fetch = fetch): AdaptadorCobranca {
  const base = `https://api-parceiro.sicredi.com.br${ambiente === "homologacao" ? "/sb" : ""}`;
  let token: { valor: string; expira: number } | undefined;
  let autenticacao: Promise<string> | undefined;
  async function json(url: string, init: RequestInit) {
    const r = await chamar(url, { ...init, redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Consulta ao Sicredi indisponível (${r.status}).`);
    return r.json();
  }
  async function autenticar() {
    if (token && token.expira > Date.now()) return token.valor;
    autenticacao ??= (async () => {
      const acesso = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() }).parse(
        await json(`${base}/auth/openapi/token`, {
          method: "POST",
          headers: { "x-api-key": d.apiKey, context: "COBRANCA", "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "password",
            username: d.beneficiario + d.cooperativa,
            password: d.codigoAcesso,
            scope: "cobranca",
          }),
        }),
      );
      token = { valor: acesso.access_token, expira: Date.now() + Math.max(0, acesso.expires_in - 15) * 1000 };
      return acesso.access_token;
    })().finally(() => {
      autenticacao = undefined;
    });
    return autenticacao;
  }
  return {
    async consultar(id) {
      nossoNumero.parse(id);
      const query = new URLSearchParams({ codigoBeneficiario: d.beneficiario, nossoNumero: id });
      const p = boleto.parse(
        await json(`${base}/cobranca/boleto/v1/boletos?${query}`, {
          headers: {
            Authorization: `Bearer ${await autenticar()}`,
            "x-api-key": d.apiKey,
            cooperativa: d.cooperativa,
            posto: d.posto,
          },
        }),
      );
      if (p.nossoNumero !== id) throw new Error("Nosso Número divergente no Sicredi.");
      const valorCentavos = Math.round(p.valorNominal * 100);
      if (Math.abs(valorCentavos - p.valorNominal * 100) > 0.000001)
        throw new Error("Precisão monetária exige revisão financeira.");
      let situacao: CobrancaExterna["situacao"];
      let pagoEm: string | undefined;
      if (["EM CARTEIRA", "EM CARTEIRA PIX", "VENCIDO"].includes(p.situacao) && !p.dadosLiquidacao) {
        situacao = "aberta";
      } else if (
        ["LIQUIDADO", "LIQUIDADO REDE", "LIQUIDADO COMPE", "LIQUIDADO PIX"].includes(p.situacao) &&
        p.dadosLiquidacao?.valor === p.valorNominal
      ) {
        situacao = "paga";
        pagoEm = new Date(p.dadosLiquidacao.data).toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
      } else {
        throw new Error("Situação ou valor do Sicredi exige revisão financeira.");
      }
      return {
        id,
        cliente: p.pagador.documento,
        valorCentavos,
        vencimento: p.dataVencimento,
        situacao,
        pagoEm,
        linhaDigitavel: p.linhaDigitavel,
        ambiente,
      };
    },
  };
}
