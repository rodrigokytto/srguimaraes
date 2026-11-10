import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";

const ipv4Publico = (ip: string) => {
  if (isIP(ip) !== 4) return false;
  const [a, b, c] = ip.split(".").map(Number) as [number, number, number];
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 || b === 2)) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
};
export function enderecoHttpsPublico(texto: string) {
  try {
    const u = new URL(texto),
      h = u.hostname
        .replace(/^\[|\]$/g, "")
        .replace(/\.$/, "")
        .toLowerCase();
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      h === "localhost" ||
      h.endsWith(".localhost") ||
      h.endsWith(".internal") ||
      h.endsWith(".local")
    )
      return false;
    return !isIP(h) || ipv4Publico(h);
  } catch {
    return false;
  }
}
export async function resolverIpv4Publico(
  host: string,
  resolver: (h: string) => Promise<{ address: string; family: number }[]> = (h) => lookup(h, { all: true, family: 4 }),
) {
  const ips = isIP(host) ? [{ address: host, family: isIP(host) }] : await resolver(host);
  if (!ips.length || ips.some((i) => !ipv4Publico(i.address))) throw Error("Endereço de rede não permitido.");
  return ips[0]!.address;
}
/** Resolve e fixa o IP na própria conexão TLS; mantém hostname/SNI e validação do certificado. */
export async function requisitarHttpsPublico(
  entrada: Parameters<typeof fetch>[0],
  opcoes: RequestInit = {},
  ca?: string,
): Promise<Response> {
  const url = new URL(String(entrada));
  if (!enderecoHttpsPublico(url.href)) throw Error("Endereço de rede não permitido.");
  if (opcoes.body != null && typeof opcoes.body !== "string") throw Error("Corpo de requisição incompatível.");
  const ip = await resolverIpv4Publico(url.hostname);
  opcoes.signal?.throwIfAborted();
  return new Promise<Response>((resolve, reject) => {
    const req = request(
      url,
      {
        method: opcoes.method ?? "GET",
        headers: Object.fromEntries(new Headers(opcoes.headers).entries()),
        family: 4,
        ca,
        rejectUnauthorized: true,
        agent: false,
        signal: opcoes.signal ?? undefined,
        lookup: (_host, _op, cb) => cb(null, ip, 4),
      },
      (res) => {
        const partes: Buffer[] = [];
        let tamanho = 0;
        res.on("data", (parte: Buffer) => {
          tamanho += parte.length;
          if (tamanho > 2_000_000) {
            res.destroy();
            reject(Error("Resposta fora do limite."));
          } else partes.push(parte);
        });
        res.on("error", reject);
        res.on("end", () => {
          const status = res.statusCode ?? 502;
          if (status >= 300 && status < 400) {
            reject(Error("Redirecionamento não permitido."));
            return;
          }
          const headers = new Headers();
          for (const [k, v] of Object.entries(res.headers)) if (v) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
          resolve(new Response([204, 205, 304].includes(status) ? null : Buffer.concat(partes), { status, headers }));
        });
      },
    );
    req.on("error", reject);
    req.setTimeout(15000, () => req.destroy(Error("Fonte indisponível.")));
    req.end(opcoes.body ?? undefined);
  });
}
