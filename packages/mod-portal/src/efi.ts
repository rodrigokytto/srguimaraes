import { request } from "node:https";
import { z } from "zod";
import type { AdaptadorCobranca } from "./bancos.ts";
import type { CobrancaExterna } from "./tipos-bancarios.ts";

const txid = z.string().regex(/^[a-zA-Z0-9]{26,35}$/);
const dinheiro = z.string().regex(/^\d{1,10}\.\d{2}$/);
const cobranca = z.object({
  txid,
  status: z.enum(["ATIVA", "CONCLUIDA", "REMOVIDA_PELO_USUARIO_RECEBEDOR", "REMOVIDA_PELO_PSP"]),
  calendario: z.object({ dataDeVencimento: z.string().date() }),
  devedor: z.union([
    z.object({ cpf: z.string().regex(/^\d{11}$/) }),
    z.object({ cnpj: z.string().regex(/^[0-9A-Z]{12}[0-9]{2}$/i) }),
  ]),
  valor: z.object({ original: dinheiro }),
  pix: z
    .array(
      z.object({
        txid,
        endToEndId: z.string().min(1),
        valor: dinheiro,
        horario: z.string().datetime({ offset: true }),
        devolucoes: z.array(z.unknown()).optional(),
      }),
    )
    .default([]),
});
const oauth = z.object({ access_token: z.string().min(1).max(8192) });

type ChamadaEfi = (
  url: URL,
  opcoes: { pfx: Buffer; passphrase?: string; method: string; headers: Record<string, string> },
  corpo?: string,
) => Promise<unknown>;

const chamarEfi: ChamadaEfi = (url, opcoes, corpo) =>
  new Promise((resolve, reject) => {
    const req = request(url, { ...opcoes, signal: AbortSignal.timeout(8000) }, (res) => {
      if (res.statusCode !== 200) {
        res.destroy();
        reject(new Error(`Consulta ao provedor Pix indisponível (${res.statusCode}).`));
        return;
      }
      let texto = "";
      res.setEncoding("utf8");
      res.on("error", reject);
      res.on("data", (parte: string) => {
        texto += parte;
        if (texto.length > 262144) res.destroy(new Error("Resposta do provedor Pix acima do limite."));
      });
      res.on("end", () => {
        try {
          resolve(JSON.parse(texto));
        } catch {
          reject(new Error("Resposta inválida do provedor Pix."));
        }
      });
    });
    req.on("error", reject);
    req.end(corpo);
  });

type CredencialEfi = { clientId: string; clientSecret: string; pfx: Buffer; passphrase?: string };

export class SicoobPixConsulta implements AdaptadorCobranca {
  private readonly credencial: CredencialEfi;
  private readonly ambiente: CobrancaExterna["ambiente"];
  private readonly chamar: ChamadaEfi;

  constructor(credencial: CredencialEfi, ambiente: CobrancaExterna["ambiente"], chamar: ChamadaEfi = chamarEfi) {
    this.credencial = credencial;
    this.ambiente = ambiente;
    this.chamar = chamar;
  }

  async consultar(id: string): Promise<CobrancaExterna> {
    txid.parse(id);
    const base = this.ambiente === "producao" ? "https://apis.sisbr.com.br" : "https://api-homol.sicoob.com.br";
    const { pfx, passphrase, clientId, clientSecret } = this.credencial;
    const corpo = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      scope: "cobv.read",
    }).toString();
    const token = oauth.parse(
      await this.chamar(
        new URL("/cooperado/pix/token", base),
        {
          pfx,
          passphrase,
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Content-Length": String(Buffer.byteLength(corpo)),
          },
        },
        corpo,
      ),
    );
    const resposta = await this.chamar(new URL(`/cooperado/pix/api/v2/cobv/${id}`, base), {
      pfx,
      passphrase,
      method: "GET",
      headers: { client_id: clientId, Authorization: `Bearer ${token.access_token}` },
    });
    return normalizarPixComVencimento(resposta, id, this.ambiente);
  }
}

export class EfiConsulta implements AdaptadorCobranca {
  private readonly credencial: CredencialEfi;
  private readonly ambiente: CobrancaExterna["ambiente"];
  private readonly chamar: ChamadaEfi;

  constructor(credencial: CredencialEfi, ambiente: CobrancaExterna["ambiente"], chamar: ChamadaEfi = chamarEfi) {
    this.credencial = credencial;
    this.ambiente = ambiente;
    this.chamar = chamar;
  }

  async consultar(id: string): Promise<CobrancaExterna> {
    txid.parse(id);
    const base = this.ambiente === "producao" ? "https://pix.api.efipay.com.br" : "https://pix-h.api.efipay.com.br";
    const { pfx, passphrase, clientId, clientSecret } = this.credencial;
    const tls = { pfx, passphrase };
    const corpo = JSON.stringify({ grant_type: "client_credentials" });
    const token = oauth.parse(
      await this.chamar(
        new URL("/oauth/token", base),
        {
          ...tls,
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
            "Content-Type": "application/json",
            "Content-Length": String(Buffer.byteLength(corpo)),
          },
        },
        corpo,
      ),
    );
    const resposta = await this.chamar(new URL(`/v2/cobv/${id}`, base), {
      ...tls,
      method: "GET",
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    return normalizarPixComVencimento(resposta, id, this.ambiente);
  }
}

function normalizarPixComVencimento(
  resposta: unknown,
  id: string,
  ambiente: CobrancaExterna["ambiente"],
): CobrancaExterna {
  const p = cobranca.parse(resposta);
  if (p.txid !== id) throw new Error("Identificador divergente no provedor Pix.");
  const pix = p.pix[0];
  let situacao: CobrancaExterna["situacao"] = "aberta";
  let pagoEm: string | undefined;
  if (p.status === "CONCLUIDA") {
    if (p.pix.length !== 1 || !pix || pix.txid !== id || pix.valor !== p.valor.original || pix.devolucoes?.length)
      throw new Error("Liquidação Pix exige revisão financeira.");
    situacao = "paga";
    pagoEm = new Date(pix.horario).toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
  } else if (p.status !== "ATIVA") {
    throw new Error("Cobrança Pix removida exige revisão financeira.");
  } else if (pix) {
    throw new Error("Cobrança ativa com Pix recebido exige revisão financeira.");
  }
  return {
    id,
    cliente: "cpf" in p.devedor ? p.devedor.cpf : p.devedor.cnpj,
    valorCentavos: Number(p.valor.original.replace(".", "")),
    vencimento: p.calendario.dataDeVencimento,
    situacao,
    pagoEm,
    ambiente,
  };
}
