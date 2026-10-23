import { afterEach, describe, expect, it, vi } from "vitest";
import { baixarPadrao, previaResposta } from "./baixar.ts";

const URL_LISTA = "https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_geral.csv";
const pagina = (texto: string, status = 200) =>
  new Response(`<html><body><script>x()</script>${texto}</body></html>`, {
    status,
    headers: { "content-type": "text/html" },
  });

describe("download das fontes", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("baixa o arquivo com identificação do radar, sem se passar por navegador", async () => {
    let agente = "";
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      agente = new Headers(init.headers).get("user-agent") ?? "";
      return new Response("\n Lista de Imóveis da Caixa;;");
    });
    expect(new TextDecoder().decode(await baixarPadrao(URL_LISTA))).toContain("Lista de Im");
    expect(agente).toContain("radar-de-oportunidades");
  });

  it("explica o bloqueio com o começo da resposta e indica o envio manual", async () => {
    vi.stubGlobal("fetch", async () => pagina("Request unsuccessful. Incapsula incident"));
    await expect(baixarPadrao(URL_LISTA)).rejects.toThrow(/anti-robô.*Request unsuccessful.*Fontes e importação/);
  });

  it("mostra código e tipo quando a fonte responde erro", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response("Forbidden", { status: 403, headers: { "content-type": "text/plain" } }),
    );
    await expect(baixarPadrao("https://olinda.bcb.gov.br/x")).rejects.toThrow("respondeu 403 (text/plain)");
  });

  it("página HTML é conteúdo válido quando a fonte é uma página", async () => {
    vi.stubGlobal("fetch", async () => pagina("Detalhe do imóvel"));
    await expect(
      baixarPadrao("https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?x=1"),
    ).resolves.toBeInstanceOf(Uint8Array);
  });

  it("prévia tira tags e scripts", () => {
    expect(previaResposta(new TextEncoder().encode("<html><script>a</script><p>Ola  mundo</p></html>"))).toBe(
      '"Ola mundo"',
    );
    expect(previaResposta(new Uint8Array())).toBe("(corpo vazio)");
  });
});
