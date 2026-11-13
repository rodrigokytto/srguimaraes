import { expect, it, vi } from "vitest";
import { criarLocucaoEstudio, normalizarFalaImobiliaria } from "./estudio-locucao.ts";
import { vozesEstudio } from "./estudio-vozes.ts";

function wavFicticio() {
  const pcm = Buffer.alloc(24000, 1);
  const wav = Buffer.alloc(44 + pcm.length);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(24000, 24);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(pcm.length, 40);
  pcm.copy(wav, 44);
  return wav;
}

it("preserva centavos, nomes e unidades do roteiro imobiliário", () => {
  expect(normalizarFalaImobiliaria("Tangará da Serra, MT. 120 m², 1 suíte e R$ 1.235,09.")).toBe(
    "Tangará da Serra, Mato Grosso. 120 metros quadrados, uma suíte e 1235 reais e 9 centavos.",
  );
  expect(normalizarFalaImobiliaria("TGA. R$ 0,01. R$ 1,00. CA1234.")).toBe(
    "Tangará da Serra. 1 centavo. 1 real. código C A 1 2 3 4.",
  );
});

it("seleciona três locutores de cada gênero, com duas direções regionais em pt-BR", async () => {
  const saida = wavFicticio();
  const buscar = vi.fn(async (_url: string | URL | Request, _opcoes?: RequestInit) =>
    Response.json({ audioContent: saida.toString("base64") }),
  );
  const gerar = criarLocucaoEstudio(async () => ({ projeto: "teste", authorization: "Bearer teste" }), buscar);
  const perfis = Object.entries(vozesEstudio);
  expect(perfis.filter(([, v]) => v.genero === "feminino")).toHaveLength(3);
  expect(perfis.filter(([, v]) => v.genero === "masculino")).toHaveLength(3);
  expect(new Set(perfis.map(([, v]) => v.locutor)).size).toBe(6);
  const texto = "Conheça este projeto em Tangará da Serra.";
  for (const voz of ["mato-grosso-feminina", "mato-grosso-masculina"] as const) {
    const { wav, falas } = await gerar({ texto, voz, velocidade: 0.9, tom: "calmo" }, true);
    const corpo = JSON.parse(buscar.mock.lastCall![1]?.body as string);
    expect(corpo.voice).toMatchObject({ languageCode: "pt-BR", name: vozesEstudio[voz].locutor });
    expect(corpo.input).toMatchObject({ text: texto, prompt: expect.stringContaining("sotaque mato-grossense") });
    expect(corpo.input.prompt).toContain("Ritmo mais pausado");
    expect(wav.subarray(0, 4).toString()).toBe("RIFF");
    expect(falas).toEqual([{ texto, inicio: 0, fim: 0.5 }]);
  }
  buscar.mockResolvedValueOnce(Response.json({ audioContent: "aW52YWxpZG8=" }));
  await expect(gerar({ texto, voz: "antonio", velocidade: 1 }, false)).rejects.toThrow("locução inválida");
});
