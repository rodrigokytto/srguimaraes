import { expect, test } from "@playwright/test";

test("entrada distingue equipe e público e nunca envia senha por GET", async ({ page }) => {
  await page.goto("/plataforma/mercado");
  const form = page.locator("form.entrar-cartao");
  await expect(form).toHaveAttribute("method", "post");
  await expect(page.getByText("Acesso restrito à equipe autorizada", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver imóveis", exact: true })).toHaveAttribute("href", "/imoveis");
});

test("busca distingue resultado textual da prévia e mantém filtros ao aplicar", async ({ page }) => {
  await page.goto("/imoveis?texto=casa+com+3+quartos&finalidade=venda&precoMax=800000");
  await expect(page.getByText(/Resultado da busca textual/)).toBeVisible();
  const previa = page.getByRole("region", { name: "Prévia da interpretação" });
  await expect(previa).toContainText("Prévia dos filtros");
  await page.getByRole("button", { name: /Aplicar interpretação/ }).click();
  await expect(page).toHaveURL(/tipos=/);
  expect(new URL(page.url()).searchParams.get("precoMax")).toBe("800000");
  expect(new URL(page.url()).searchParams.get("finalidade")).toBe("venda");
  await expect(page.getByText(/Resultado da busca textual/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});

test("grade, lista e mapa preservam filtros e têm alternativa sem mapa", async ({ page }, info) => {
  await page.goto("/imoveis?finalidade=venda&quartosMin=3&ordem=menor_preco");
  await page.getByRole("button", { name: "Lista", exact: true }).click();
  await expect(page).toHaveURL(/visualizacao=lista/);
  await expect(page.locator(".lista-cartoes")).toBeVisible();
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  await expect(page).toHaveURL(/visualizacao=mapa/);
  await expect(page.getByRole("region", { name: "Mapa de todos os resultados filtrados" })).toBeVisible();
  await expect(page.getByText(/Localizações aproximadas/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Resultados" }).locator(".cartao").first()).toBeVisible();
  await expect(page.getByText(/Contagem de anúncios, não de negócios fechados/)).toBeVisible();
  expect(new URL(page.url()).searchParams.get("quartosMin")).toBe("3");
  expect(new URL(page.url()).searchParams.get("ordem")).toBe("menor_preco");
  await page.screenshot({ path: info.outputPath("catalogo-mapa.png"), fullPage: true });
});

test("ficha mostra custos ausentes, origem e premissas sem oferta garantida", async ({ page }, info) => {
  await page.goto("/imoveis");
  await page.locator(".cartao-link").first().click();
  await expect(page.getByRole("region", { name: "Dados e custos do anúncio" })).toBeVisible();
  await expect(page.getByText("IPTU anual", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Atualização do cadastro/).first()).toBeVisible();
  await expect(page.locator(".armadilha")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page
    .getByRole("region", { name: "Dados e custos do anúncio" })
    .screenshot({ path: info.outputPath("ficha-custos.png") });
});

test("texto novo invalida a interpretação antiga antes do próximo debounce", async ({ page }) => {
  await page.goto("/imoveis");
  const campo = page.getByLabel("Descreva o imóvel que você procura", { exact: true });
  await campo.fill("casa com 3 quartos");
  await expect(page.getByRole("button", { name: /Aplicar interpretação/ })).toBeVisible();
  await campo.fill("terreno novo");
  await campo.press("Enter");
  await expect(page).toHaveURL(/texto=terreno/);
  const p = new URL(page.url()).searchParams;
  expect(p.get("texto")).toBe("terreno novo");
  expect(p.get("tipos")).toBeNull();
});

test("falha de tiles mantém lista utilizável e oferece nova tentativa", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await page.goto("/imoveis?visualizacao=mapa");
  await expect(page.getByRole("button", { name: "Tentar carregar mapa novamente", exact: true })).toBeVisible();
  await expect(page.locator(".cartao-link").first()).toBeVisible();
});

test("aviso de privacidade não encobre o assistente em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/imoveis");
  const aviso = page.getByRole("region", { name: "Aviso de privacidade" });
  const botao = page.getByRole("button", { name: "Abrir o assistente do site" });
  await expect(aviso).toBeVisible();
  const a = await aviso.boundingBox(),
    b = await botao.boundingBox();
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  expect(b!.y + b!.height).toBeLessThanOrEqual(a!.y);
  await botao.click();
  await expect(page.getByRole("dialog", { name: /Assistente da/ })).toBeVisible();
  await expect(aviso).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(botao).toBeFocused();
});

test("filtros móveis fecham por Escape e devolvem o foco", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) > 900, "Painel compacto existe até 900 px, inclusive em tablets.");
  await page.goto("/imoveis");
  const abrir = page.getByRole("button", { name: /^Filtros/ });
  await abrir.click();
  await expect(page.getByRole("button", { name: "Fechar filtros", exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(abrir).toBeFocused();
});

test("painel e CSS alternam juntos no limite de 900 px", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1000 });
  await page.goto("/imoveis?tipos=casa,casa_condominio,sobrado&quartosMin=3");
  const painel = page.locator("#painel-filtros");
  await expect(painel).toBeHidden();
  const abrir = page.getByRole("button", { name: /^Filtros/ });
  await abrir.click();
  await expect(page.getByRole("button", { name: "Fechar filtros", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  await page.setViewportSize({ width: 901, height: 1000 });
  await expect(painel).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.setViewportSize({ width: 834, height: 1194 });
  await expect(painel).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
