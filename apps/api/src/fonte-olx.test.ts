import { describe, expect, it, vi } from "vitest";
import { fonteOlx, lerPaginaOlx } from "./fonte-olx.ts";

const html = `<script type="application/ld+json">{"@type":"Product","offers":{"@type":"AggregateOffer","offerCount":1}}</script><section class="olx-adcard olx-adcard__horizontal"><a class="olx-adcard__link" title="Casa de teste" href="https://mt.olx.com.br/regiao-de-cuiaba/imoveis/casa-de-teste-1234567890"><h2>Casa de teste</h2></a><div class="olx-adcard__detail" aria-label="80 metros quadrados">80m²</div><div class="olx-adcard__detail" aria-label="3 quartos">3</div><div class="olx-adcard__detail" aria-label="2 banheiros">2</div><div class="olx-adcard__detail" aria-label="5 ou mais vagas de garagem">5+</div><p>Condomínio R$ 350</p><h3 class="olx-adcard__price">R$ 2.000</h3><p class="olx-adcard__location">Tangará da Serra, Centro</p></section>`;
describe("Anúncios públicos OLX", () => {
  it("extrai preço anunciado sem atribuir base de área genérica nem coletar contato", () => {
    const p = lerPaginaOlx(html, "locacao", new Date());
    expect(p.total).toBe(1);
    expect(p.itens[0]).toMatchObject({
      fonte: "olx",
      preco: 2000,
      area: 80,
      baseArea: null,
      cidade: "Tangará da Serra",
      bairro: "Centro",
      quartos: 3,
      banheiros: 2,
      vagas: 5,
      condominioMensal: 350,
    });
    expect(p.itens[0]?.titulo).toBe("casa · Centro");
  });
  it("falha fechada em desafio, HTTP 403 ou proibição sem usar login/cookies", async () => {
    expect(() => lerPaginaOlx("<html>captcha</html>", "venda", new Date())).toThrow();
    const f = vi.fn<typeof fetch>().mockResolvedValue(new Response("User-agent: *\nDisallow: /"));
    await expect(fonteOlx(f).coletar("t", "e")).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
  });
});
