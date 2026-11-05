import { describe, expect, it, vi } from "vitest";
import { criarConsultaCnpjPublico } from "./cnpj-publico.ts";

const cnpj = "11222333000181";
describe("consulta de CNPJ público", () => {
  it("recusa CPF e entradas arbitrárias sem rede", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const consultar = criarConsultaCnpjPublico(fetcher);
    expect(await consultar("12345678909")).toBeNull();
    expect(await consultar("https://example.com")).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("recusa resposta de outro CNPJ", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ cnpj: "99999999000199", razao_social: "Empresa fictícia" })));
    expect(await criarConsultaCnpjPublico(fetcher)(cnpj)).toBeNull();
  });
  it("guarda apenas campos permitidos por 24h e não compartilha objetos mutáveis", async () => {
    let agora = 0;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(
        async () =>
          new Response(
            JSON.stringify({ cnpj, razao_social: "Empresa fictícia", qsa: [{ nome_socio: "Não deve sair" }] }),
          ),
      );
    const consultar = criarConsultaCnpjPublico(fetcher, () => agora);
    const primeiro = (await consultar(cnpj))!;
    expect(primeiro.razaoSocial).toBe("Empresa fictícia");
    expect(JSON.stringify(primeiro)).not.toMatch(/qsa|socio|Não deve sair/);
    primeiro.razaoSocial = "Alterada";
    expect((await consultar(cnpj))!.razaoSocial).toBe("Empresa fictícia");
    expect(fetcher).toHaveBeenCalledTimes(1);
    agora = 86_400_001;
    await consultar(cnpj);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("interrompe resposta acima de 200 KB", async () => {
    let cancelada = false;
    const corpo = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(200_001));
        controller.enqueue(new Uint8Array(1));
        controller.close();
      },
      cancel() {
        cancelada = true;
      },
    });
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(corpo));
    expect(await criarConsultaCnpjPublico(fetcher)(cnpj)).toBeNull();
    expect(cancelada).toBe(true);
  });
});
