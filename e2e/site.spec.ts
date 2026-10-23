import { expect, test } from "@playwright/test";

// Fumaça do site da imobiliária: as páginas principais abrem e mostram os imóveis do acervo.

test("a página inicial abre com a busca escrita", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Encontre seu imóvel");
  await expect(page.getByRole("heading", { name: /Destaques da/ })).toBeVisible();
  const largura = await page.evaluate(() => ({
    janela: window.innerWidth,
    conteudo: document.documentElement.scrollWidth,
  }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
  const abrirMenu = page.getByRole("button", { name: "Abrir menu", exact: true });
  if (await abrirMenu.isVisible()) {
    await abrirMenu.click();
    await expect(
      page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Área do cliente" }),
    ).toBeVisible();
  }
});

test("a busca lista imóveis", async ({ page }) => {
  await page.goto("/imoveis");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Imóveis");
  const resultados = page.getByRole("region", { name: "Resultados" });
  await expect(resultados.locator("a.cartao-link").first()).toBeVisible();
});

test("o detalhe do imóvel abre a partir da busca", async ({ page }) => {
  await page.goto("/imoveis");
  await page.getByRole("region", { name: "Resultados" }).locator("a.cartao-link").first().click();
  await expect(page).toHaveURL(/\/imovel\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
