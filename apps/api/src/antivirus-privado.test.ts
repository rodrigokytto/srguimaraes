import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { antivirusPrivado } from "./antivirus-privado.ts";

const url = "https://guimaraes-antivirus-exemplo-uc.a.run.app";
const documento = new TextEncoder().encode("%PDF-1.4 documento fictício");
const sha256 = createHash("sha256").update(documento).digest("hex");
const dados = { motor: "clamav", sha256, situacao: "limpo" };

function simular(resposta: () => Response = () => Response.json(dados)) {
  const http = vi
    .fn<typeof fetch>()
    .mockImplementation(async (entrada) =>
      String(entrada).startsWith("http://metadata.google.internal/")
        ? new Response("token.ficticio.assinatura")
        : resposta(),
    );
  return { http, scanner: antivirusPrivado(url, http) };
}

describe("antivírus privado", () => {
  it("usa a identidade com audience exata e verifica os bytes sem redirecionamento", async () => {
    const { http, scanner } = simular();
    expect(await scanner.verificar(documento)).toEqual({ motor: "clamav", situacao: "limpo" });
    expect(http.mock.calls[0]?.[0]).toContain(`audience=${encodeURIComponent(url)}`);
    expect(http.mock.calls[0]?.[1]).toMatchObject({ redirect: "error", headers: { "Metadata-Flavor": "Google" } });
    expect(http.mock.calls[1]).toMatchObject([
      `${url}/verificar`,
      {
        redirect: "error",
        method: "POST",
        body: documento,
        headers: { authorization: "Bearer token.ficticio.assinatura", "content-type": "application/octet-stream" },
      },
    ]);
  });

  it("preserva uma detecção válida e recusa resposta incompatível com o arquivo", async () => {
    const infectado = simular(() =>
      Response.json({ ...dados, situacao: "infectado", assinatura: "Eicar-Test-Signature" }),
    );
    expect(await infectado.scanner.verificar(documento)).toEqual({
      motor: "clamav",
      situacao: "infectado",
      assinatura: "Eicar-Test-Signature",
    });
    const adulterado = simular(() => Response.json({ ...dados, sha256: "0".repeat(64) }));
    expect(await adulterado.scanner.verificar(documento)).toEqual({ motor: "clamav", situacao: "erro" });
  });

  it("mantém bloqueio com serviço indisponível, resposta extensa ou resultado ambíguo", async () => {
    for (const responder of [
      () => new Response("", { status: 503 }),
      () => new Response("x".repeat(4097)),
      () => Response.json({ ...dados, assinatura: "indevida" }),
      () => Response.json({ ...dados, situacao: "erro" }),
    ]) {
      const { scanner } = simular(responder);
      expect(await scanner.verificar(documento)).toEqual({ motor: "clamav", situacao: "erro" });
    }
  });

  it("rejeita origens não autorizadas e descarta identidade recusada", async () => {
    for (const destino of [
      "https://outro.run.app",
      "https://guimaraes-antivirus-exemplo.run.app.evil.test",
      `${url}:8443`,
      `${url}?redirecionar=1`,
    ]) {
      expect(() => antivirusPrivado(destino)).toThrow("Endereço do scanner privado inválido.");
    }
    const { http, scanner } = simular(() => new Response("", { status: 403 }));
    await scanner.verificar(documento);
    await scanner.verificar(documento);
    expect(http.mock.calls.filter(([endereco]) => String(endereco).startsWith("http://metadata."))).toHaveLength(2);
  });
});
