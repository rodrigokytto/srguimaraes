import { describe, expect, it, vi } from "vitest";
import { fonteKcf, lerPaginaKcf } from "./fonte-kcf.ts";

const html = `<p>3 imóveis encontrados. Página 1 de 1.</p><div class="imovelcard" data-link="/imovel/123/casa-venda"><h2 class="imovelcard__info__tag">Venda</h2><h2 class="imovelcard__info__local">Centro, Tangará da Serra / MT</h2><p class="imovelcard__info__ref"><strong>Ref: 123</strong> - Casa</p><div class="imovelcard__info__feature"><p><b>3</b> Dormit&oacute;rios</p></div><div class="imovelcard__info__feature"><p><b>1</b> Su&iacute;te</p></div><div class="imovelcard__info__feature"><p><b>2</b> Banheiros</p></div><div class="imovelcard__info__feature"><p><b>2</b> Vagas</p></div><div class="imovelcard__info__feature"><p><b>100 m&sup2;</b> Construído</p></div><p class="imovelcard__valor__valor"><span>R$</span> 200.000</p></div><div class="imovelcard" data-link="/imovel/456/terreno"><h2 class="imovelcard__info__tag">Venda</h2><h2 class="imovelcard__info__local">Centro, Tangará da Serra / MT</h2><p class="imovelcard__info__ref"><strong>Ref: 456</strong> - Terreno</p><p class="imovelcard__valor__valor">Consulte</p></div>`;
describe("Fonte pública KCF", () => {
  it("extrai só fatos públicos sem inventar preço sob consulta nem base de área genérica", () => {
    const r = lerPaginaKcf(html, new Date("2026-10-22T14:00:00Z"));
    expect(r.paginas).toBe(1);
    expect(r.itens).toHaveLength(1);
    expect(r.itens[0]).toMatchObject({
      fonte: "kcf",
      preco: 200000,
      area: 100,
      baseArea: "construida",
      bairro: "Centro",
      operacao: "venda",
      quartos: 3,
      suites: 1,
      banheiros: 2,
      vagas: 2,
    });
    expect(JSON.stringify(r)).not.toContain("telefone");
  });
  it("recusa coleta se robots proibir ou falhar; não usa cookies nem contorna bloqueio", async () => {
    const f = vi.fn<typeof fetch>().mockResolvedValue(new Response("User-agent: *\nDisallow: /"));
    await expect(fonteKcf(f).coletar("t", "e")).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("consulta somente domínio fixo e remove duplicatas de paginação", async () => {
    const f = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("User-agent: *\nAllow: /"))
      .mockResolvedValueOnce(new Response(html));
    const r = await fonteKcf(f).coletar("t", "e");
    expect(r).toHaveLength(1);
    expect(f.mock.calls[1]?.[0]).toBe("https://www.kcfimobiliaria.com.br/imovel/");
  });
});
