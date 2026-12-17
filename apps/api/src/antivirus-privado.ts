import { createHash } from "node:crypto";
import { type Antivirus, LIMITE_BYTES, type ResultadoAntivirus } from "@plataforma/mod-documentos";
import { z } from "zod";

const identidade = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity";
const campos = { motor: z.literal("clamav"), sha256: z.string().regex(/^[a-f0-9]{64}$/) };
const resultado = z.discriminatedUnion("situacao", [
  z.object({ ...campos, situacao: z.literal("limpo") }).strict(),
  z.object({ ...campos, situacao: z.literal("erro") }).strict(),
  z
    .object({
      ...campos,
      situacao: z.literal("infectado"),
      assinatura: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._ -]{0,159}$/),
    })
    .strict(),
]);

async function lerLimitado(resposta: Response, maximo: number): Promise<string> {
  if (!resposta.ok || !resposta.body || Number(resposta.headers.get("content-length")) > maximo) {
    await resposta.body?.cancel().catch(() => undefined);
    throw Error("Resposta do scanner indisponível.");
  }
  const leitor = resposta.body.getReader();
  const partes: Uint8Array[] = [];
  let tamanho = 0;
  try {
    while (true) {
      const { value, done } = await leitor.read();
      if (done) break;
      tamanho += value.length;
      if (tamanho > maximo) {
        await leitor.cancel();
        throw Error("Resposta do scanner excedeu o limite.");
      }
      partes.push(value);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(partes));
  } finally {
    leitor.releaseLock();
  }
}

/** O token é destinado ao serviço fixo de Cloud Run e permanece em memória. */
export function antivirusPrivado(endereco: string, http: typeof fetch = fetch): Antivirus {
  const url = new URL(endereco);
  if (
    !/^https:\/\/guimaraes-antivirus-[a-z0-9-]+(?:\.[a-z0-9-]+)?\.run\.app\/?$/.test(endereco) ||
    url.pathname !== "/"
  )
    throw Error("Endereço do scanner privado inválido.");

  let credencial: { token: string; ate: number } | undefined;
  let renovacao: Promise<string> | undefined;
  async function renovar() {
    const sinal = AbortSignal.timeout(3000);
    const resposta = await http(`${identidade}?audience=${encodeURIComponent(url.origin)}&format=full`, {
      headers: { "Metadata-Flavor": "Google" },
      redirect: "error",
      signal: sinal,
    });
    const token = (await lerLimitado(resposta, 16_000)).trim();
    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))
      throw Error("Identidade do scanner indisponível.");
    credencial = { token, ate: Date.now() + 40 * 60_000 };
    return token;
  }
  async function obterToken() {
    if (credencial && credencial.ate > Date.now()) return credencial.token;
    renovacao ??= renovar().finally(() => {
      renovacao = undefined;
    });
    return renovacao;
  }

  return {
    nome: "clamav",
    async verificar(conteudo) {
      const erro: ResultadoAntivirus = { situacao: "erro", motor: "clamav" };
      if (!conteudo.length || conteudo.length > LIMITE_BYTES) return erro;
      const bytes = new Uint8Array(conteudo);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      try {
        const token = await obterToken();
        const resposta = await http(`${url.origin}/verificar`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/octet-stream",
            accept: "application/json",
          },
          body: bytes,
          redirect: "error",
          signal: AbortSignal.timeout(30_000),
        });
        if ((resposta.status === 401 || resposta.status === 403) && credencial?.token === token) credencial = undefined;
        const r = resultado.parse(JSON.parse(await lerLimitado(resposta, 4096)));
        if (r.sha256 !== sha256) return erro;
        return r.situacao === "infectado"
          ? { situacao: r.situacao, motor: r.motor, assinatura: r.assinatura }
          : { situacao: r.situacao, motor: r.motor };
      } catch {
        return erro;
      }
    },
  };
}
