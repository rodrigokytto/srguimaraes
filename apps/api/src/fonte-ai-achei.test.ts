import { expect, it } from "vitest";
import { fonteAiAchei, interpretarAiAchei } from "./fonte-ai-achei.ts";

const agora = new Date("2026-10-27T12:00:00Z");
const item = (codigo = 1) => ({
  codigo,
  titulo: `casa-a-venda-${codigo}`,
  finalidade: "Venda",
  tipo: "Casa",
  valor: "R$ 350.000,00",
  bairro: "Centro",
  cidade: "Tangará da Serra",
  estado: "MT",
  areainterna: "100,00",
  tipomedida: "m²",
  telefone: "não importar",
  proprietario: "não importar",
});
it("seleciona somente dados da oferta e não converte unidade desconhecida para m²", () => {
  const r = interpretarAiAchei({ quantidade: 1, lista: [item()] }, "venda", agora);
  expect(r.anuncios[0]).toMatchObject({ preco: 350000, area: 100, baseArea: "construida" });
  expect(r.anuncios[0]).not.toHaveProperty("telefone");
  expect(r.anuncios[0]).not.toHaveProperty("proprietario");
  expect(
    interpretarAiAchei({ quantidade: 1, lista: [{ ...item(), tipomedida: "ha" }] }, "venda", agora).anuncios[0]?.area,
  ).toBeNull();
});
it("percorre venda e locação e não aceita repetir uma página como catálogo completo", async () => {
  const requisitar = (async (url, op) => {
    if (String(url).endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /");
    const p = new URLSearchParams(String(op?.body));
    const venda = p.get("imovel[finalidade]") === "venda";
    const pagina = Number(p.get("imovel[pagina]"));
    return Response.json({ quantidade: venda ? 2 : 0, lista: venda ? [item(pagina)] : [] });
  }) as typeof fetch;
  const f = fonteAiAchei({ requisitar, esperar: async () => {}, agora: () => agora });
  expect((await f.coletarDetalhado!("t", "e")).cobertura).toMatchObject({
    paginas: 3,
    descobertos: 2,
    lidos: 2,
    estado: "percorrida",
  });
  const repetida = fonteAiAchei({
    requisitar: (async (url) =>
      String(url).endsWith("/robots.txt")
        ? new Response("User-agent: *\nAllow: /")
        : Response.json({ quantidade: 2, lista: [item()] })) as typeof fetch,
    esperar: async () => {},
  });
  await expect(repetida.coletar("t", "e")).rejects.toMatchObject({ motivo: "contrato" });
});
