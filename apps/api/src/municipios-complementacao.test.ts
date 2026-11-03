import { FONTES_PUBLICAS } from "@plataforma/mod-integracoes";
import { expect, it, vi } from "vitest";
import { criarFonteMunicipiosComplementacao } from "./municipios-complementacao.ts";

it("carrega catálogo público uma vez, sem dados de pessoas, e deduplica consultas", async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])),
  );
  const fonte = criarFonteMunicipiosComplementacao(fetcher, () => new Date("2026-10-30T12:00:00Z"));
  const [a, b] = await Promise.all([fonte(), fonte()]);
  expect(a).toEqual(b);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0]?.[0]).toBe(FONTES_PUBLICAS.ibge.url);
  expect(a.municipios).toEqual([{ id: 5107958, nome: "Tangará da Serra", uf: "MT" }]);
  a.municipios[0]!.nome = "Alteração local";
  expect((await fonte()).municipios[0]!.nome).toBe("Tangará da Serra");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("expira cache e não repete fonte indisponível nem oculta falha", async () => {
  let em = Date.parse("2026-10-30T12:00:00Z");
  const fetcher = vi.fn(async () => new Response("[]", { status: 503 }));
  const fonte = criarFonteMunicipiosComplementacao(fetcher, () => new Date(em));
  await expect(fonte()).rejects.toThrow("Catálogo IBGE indisponível");
  await expect(fonte()).rejects.toThrow("Catálogo IBGE indisponível");
  expect(fetcher).toHaveBeenCalledTimes(1);
  em += 61_000;
  fetcher.mockImplementation(async () => new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])));
  await fonte();
  em += 86_400_001;
  await fonte();
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it.each([{ dados: [] }, { dados: [{ id: 3550308, nome: "São Paulo" }] }, { dados: [{ id: 5107958, nome: "" }] }])(
  "recusa resposta inválida",
  async ({ dados }) => {
    const fonte = criarFonteMunicipiosComplementacao(async () => new Response(JSON.stringify(dados)));
    await expect(fonte()).rejects.toThrow("Catálogo IBGE indisponível");
  },
);
