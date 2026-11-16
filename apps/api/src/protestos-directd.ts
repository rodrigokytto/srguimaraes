/**
 * Protestos nacionais (IEPTB/CENPROT) pela Direct Data, fornecedor que se declara homologado pela CENPROT
 * (confira a homologação e o contrato antes de ligar em produção).
 *
 * Endpoint: GET apiv3.directd.com.br/api/ProtestosOnline?CPF|CNPJ=...&TOKEN=... (pay-per-use).
 * O fornecedor recebe o documento na query string: a URL completa nunca vai para log nem para mensagem de erro
 * daqui. Ligado por PROTESTOS_DIRECTD_TOKEN (Secret Manager).
 */
import type { ClienteProtestos, ResultadoProtestos } from "@plataforma/mod-credito";

const BASE = "https://apiv3.directd.com.br/api/ProtestosOnline";
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const numero = (v: unknown) => {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = Number(v.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};

/** Lê a resposta (com ou sem o envelope `retorno`) para o resumo da mesa. */
export function lerProtestosDirectd(corpo: unknown): ResultadoProtestos {
  const raiz = obj(corpo);
  const r = obj(raiz.retorno ?? raiz.Retorno ?? raiz);
  const quantidade = Math.round(numero(r.numeroTotalProtestos ?? r.NumeroTotalProtestos));
  const constam = r.constamProtestos === true || r.constamProtestos === "true" || quantidade > 0;
  const ufs = new Set<string>();
  const lista = r.protestosPorUF ?? r.ufs ?? r.detalhamento ?? r.cartorios ?? [];
  if (Array.isArray(lista))
    for (const x of lista) {
      const uf = obj(x).uf ?? obj(x).UF;
      if (typeof uf === "string" && /^[A-Z]{2}$/.test(uf)) ufs.add(uf);
    }
  return {
    constam,
    quantidade,
    valorTotalCentavos: Math.round(numero(r.valorTotalProtestos ?? r.ValorTotalProtestos) * 100),
    ufs: [...ufs].sort(),
  };
}

export function criarClienteProtestosDirectd(token: string, requisitar: typeof fetch = fetch): ClienteProtestos {
  return {
    fornecedor: "Direct Data",
    async consultar(documento) {
      const campo = documento.length === 14 ? "CNPJ" : "CPF";
      const url = `${BASE}?${campo}=${documento}&TOKEN=${encodeURIComponent(token)}`;
      let r: Response;
      try {
        r = await requisitar(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
      } catch {
        throw new Error("Consulta de protestos indisponível (falha de rede).");
      }
      if (r.status === 401 || r.status === 403)
        throw new Error("Direct Data recusou o token (PROTESTOS_DIRECTD_TOKEN).");
      if (r.status === 429)
        throw Object.assign(new Error("Limite de consultas de protesto: tente em instantes."), {
          name: "ErroProtestos",
        });
      if (!r.ok) throw new Error(`Consulta de protestos indisponível (HTTP ${r.status}).`);
      return lerProtestosDirectd(await r.json());
    },
  };
}
