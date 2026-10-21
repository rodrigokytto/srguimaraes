import { z } from "zod";
import type { Nfse, ProvedorNfse, RetornoNfse } from "./documentos.ts";

export function payloadFocus(d: Nfse) {
  const doc = d.tomador.documento.replace(/\D/g, "");
  return {
    data_emissao: d.dataEmissao,
    natureza_operacao: d.naturezaOperacao,
    optante_simples_nacional: d.optanteSimples,
    prestador: {
      cnpj: d.emitente.cnpj,
      inscricao_municipal: d.inscricaoMunicipal,
      codigo_municipio: d.codigoMunicipio,
    },
    tomador: {
      [doc.length === 11 ? "cpf" : "cnpj"]: doc,
      razao_social: d.tomador.nome,
      ...(d.tomador.email ? { email: d.tomador.email } : {}),
    },
    servico: {
      discriminacao: d.discriminacao,
      valor_servicos: d.valorCentavos / 100,
      item_lista_servico: d.itemListaServico,
      codigo_tributario_municipio: d.codigoTributarioMunicipio,
      aliquota: d.aliquotaIss,
      iss_retido: d.issRetido,
      codigo_municipio: d.codigoMunicipio,
    },
  };
}
const respostaSchema = z.object({
  status: z.string(),
  numero: z.union([z.string(), z.number()]).optional(),
  codigo_verificacao: z.string().optional(),
});
function interpretar(body: unknown): RetornoNfse {
  const r = respostaSchema.safeParse(body);
  if (!r.success)
    return {
      estado: "incerta",
      mensagem: "Resposta fiscal fora do contrato esperado. Consulte o provedor pela referência.",
    };
  const d = r.data;
  if (d.status === "autorizado")
    return {
      estado: "autorizada",
      numero: d.numero != null ? String(d.numero) : undefined,
      verificacao: d.codigo_verificacao,
    };
  if (d.status === "cancelado") return { estado: "cancelada" };
  if (["processando_autorizacao", "processando_cancelamento"].includes(d.status)) return { estado: "processando" };
  if (d.status === "erro_autorizacao")
    return {
      estado: "rejeitada",
      mensagem: "A prefeitura ou o provedor rejeitou o documento. Revise o cadastro fiscal no provedor.",
    };
  return { estado: "incerta", mensagem: "Status fiscal ainda não reconhecido. Não reemitir antes de consultar." };
}

/** Hosts oficiais fixos; não aceita URL fornecida por usuário nem segue redirecionamento com credencial. */
export class FocusNfse implements ProvedorNfse {
  private base: string;
  private token: string;
  private requisitar: typeof fetch;
  constructor(token: string, ambiente: "homologacao" | "producao", requisitar: typeof fetch = fetch) {
    this.token = token;
    this.requisitar = requisitar;
    if (!token) throw new Error("Token fiscal não configurado.");
    this.base = ambiente === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
  }
  private async chamar(caminho: string, metodo: string, dados?: unknown): Promise<RetornoNfse> {
    const r = await this.requisitar(`${this.base}${caminho}`, {
      method: metodo,
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      headers: {
        authorization: `Basic ${Buffer.from(`${this.token}:`).toString("base64")}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      ...(dados ? { body: JSON.stringify(dados) } : {}),
    });
    if (!r.ok) {
      if (metodo === "POST" && [400, 422].includes(r.status))
        return { estado: "rejeitada", mensagem: `Pré-validação do provedor recusou o documento (HTTP ${r.status}).` };
      // 401, 404, 409, 429 e 5xx não são prova de rejeição fiscal: conciliar pela mesma referência.
      throw new Error(`Não foi possível confirmar o resultado fiscal (HTTP ${r.status}).`);
    }
    return interpretar(await r.json());
  }
  enviar(ref: string, documento: Nfse) {
    return this.chamar(`/v2/nfse?ref=${encodeURIComponent(ref)}`, "POST", payloadFocus(documento));
  }
  consultar(ref: string) {
    return this.chamar(`/v2/nfse/${encodeURIComponent(ref)}`, "GET");
  }
}
