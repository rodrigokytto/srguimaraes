import { describe, expect, it, vi } from "vitest";
import { FocusNfse } from "./focus.ts";

describe("Arquivos oficiais Focus", () => {
  it("aceita o bucket oficial da Focus sem compartilhar o token e restringe o CNPJ", async () => {
    const cnpj = "11222333000181";
    const requisitar = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).includes("/v2/"))
        return Response.json({
          status: "autorizado",
          url_danfse: `https://focusnfe.s3.sa-east-1.amazonaws.com/arquivos/${cnpj}/nota.pdf`,
          caminho_xml_nota_fiscal: "/nota.xml",
        });
      if (String(url).includes("amazonaws")) expect(new Headers(init?.headers).has("authorization")).toBe(false);
      return new Response(String(url).endsWith(".pdf") ? "%PDF-teste" : "<NFSe/>");
    });
    const provedor = new FocusNfse("token-ficticio", "homologacao", requisitar as typeof fetch);
    expect(await provedor.arquivos("ref", cnpj)).toHaveLength(2);
    await expect(provedor.arquivos("ref", "12345678000195")).rejects.toThrow("host fiscal autorizado");
  });
  it("recupera somente PDF e XML autorizados no host do ambiente", async () => {
    const chamadas: string[] = [];
    const fetchTeste = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      chamadas.push(String(url));
      expect(init?.redirect).toBe("error");
      if (String(url).endsWith("/v2/nfse/ref-teste"))
        return Response.json({
          status: "autorizado",
          url_danfse: "/arquivos/nota.pdf",
          caminho_xml_nota_fiscal: "/arquivos/nota.xml",
        });
      return new Response(String(url).endsWith(".pdf") ? "%PDF-1.4 teste" : '<?xml version="1.0"?><NFSe/>');
    }) as typeof fetch;
    const anexos = await new FocusNfse("token-ficticio", "homologacao", fetchTeste).arquivos("ref-teste");
    expect(anexos.map((a) => a.tipo)).toEqual(["application/pdf", "application/xml"]);
    expect(chamadas.every((c) => c.startsWith("https://homologacao.focusnfe.com.br/"))).toBe(true);
  });
  it("não transmite credencial a URL externa ou redirecionamento fornecido no retorno", async () => {
    const fetchTeste = vi.fn(async () =>
      Response.json({
        status: "autorizado",
        url_danfse: "https://externo.example.invalid/nota.pdf",
        caminho_xml_nota_fiscal: "https://externo.example.invalid/nota.xml",
      }),
    );
    await expect(
      new FocusNfse("token-ficticio", "homologacao", fetchTeste as typeof fetch).arquivos("ref"),
    ).rejects.toThrow("host fiscal autorizado");
    expect(fetchTeste).toHaveBeenCalledTimes(1);
  });
  it("rejeita arquivos ausentes, nota cancelada e conteúdo inválido", async () => {
    for (const corpo of [{ status: "cancelado" }, { status: "autorizado" }]) {
      const requisitar = vi.fn(async () => Response.json(corpo));
      await expect(
        new FocusNfse("token-ficticio", "homologacao", requisitar as typeof fetch).arquivos("ref"),
      ).rejects.toThrow();
      expect(requisitar).toHaveBeenCalledTimes(1);
    }
    const requisitar = vi.fn(async (url: string | URL | Request) =>
      String(url).includes("/v2/")
        ? Response.json({ status: "autorizado", url_danfse: "/nota.pdf", caminho_xml_nota_fiscal: "/nota.xml" })
        : new Response("<html>Erro</html>"),
    );
    await expect(
      new FocusNfse("token-ficticio", "homologacao", requisitar as typeof fetch).arquivos("ref"),
    ).rejects.toThrow("Formato");
  });
});
