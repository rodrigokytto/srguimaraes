import { RegistrosMemoria } from "@plataforma/db";
import { DEMO_EMPRESA_CASA_NOVA, DEMO_TENANT, ofertasMercado } from "@plataforma/mod-imobiliaria";
import { anuncioMercado, RadarMercado } from "@plataforma/mod-leiloes";
import { expect, it } from "vitest";
import { fonteOfertasArquivo } from "./radar-mercado.ts";

it("preserva 49 observações externas sem inventar data de publicação ou tipo de área", async () => {
  const fonte = fonteOfertasArquivo();
  const anuncios = await fonte.coletar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  expect(anuncios).toHaveLength(49);
  for (const a of anuncios) {
    expect(anuncioMercado.safeParse(a).success).toBe(true);
    expect(a.url).toContain("https://www.vivareal.com.br/imovel/");
    expect(a.area).toBeGreaterThan(0);
    expect(a.baseArea).toBeNull();
    expect(a.anunciadoDesde).toBeNull();
    expect(a.observadoEm).toBe("2026-10-31T12:00:00Z");
    expect(a).not.toHaveProperty("status");
  }
  expect(anuncios[0]!.bairro).toBe("Jardim São Paulo");
  expect(await fonte.coletar("outro-tenant", DEMO_EMPRESA_CASA_NOVA)).toEqual([]);
  expect(await fonte.coletar(DEMO_TENANT, "outra-empresa")).toEqual([]);
  expect(ofertasMercado().imoveis.every((i) => !("status" in i))).toBe(true);
});
it("reimportar o arquivo não duplica anúncios nem renova a observação", async () => {
  let agora = new Date("2026-10-31T15:00:00Z");
  const radar = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [fonteOfertasArquivo()],
    agora: () => agora,
  });
  await radar.coletar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  const antes = await radar.consultar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  await radar.coletar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  expect(await radar.consultar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA)).toEqual(antes);
  agora = new Date("2026-11-01T15:00:00Z");
  await radar.coletar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  const depois = await radar.consultar(DEMO_TENANT, DEMO_EMPRESA_CASA_NOVA);
  expect(depois.anuncios).toHaveLength(49);
  for (const a of depois.anuncios) {
    expect(a.observadoEm).toBe("2026-10-31T12:00:00Z");
    expect(a.historico).toHaveLength(1);
    expect(a.primeiraVezEm).toBe("2026-10-31T15:00:00.000Z");
  }
  expect(depois.analises.every((a) => a.precoM2 === null && !a.oportunidade)).toBe(true);
});
