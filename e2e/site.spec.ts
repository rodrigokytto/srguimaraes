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

test("assistente público consulta o acervo e mantém a alternativa determinística", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir o assistente do site" }).click();
  const dialogo = page.getByRole("dialog", { name: /Assistente da/ });
  await dialogo.getByLabel("Sua mensagem").fill("quero uma casa");
  await dialogo.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(dialogo.locator(".do-assistente").last()).toContainText("Encontrei");
  await expect(dialogo.locator(".assistente-cartoes li").first()).toBeVisible();
  await dialogo.getByRole("button", { name: "Fechar o assistente" }).click();
  await expect(page.getByRole("button", { name: "Abrir o assistente do site" })).toBeVisible();
});

test("favoritos explicam custos e base de área sem prometer avaliação de mercado", async ({ page }) => {
  await page.goto("/imoveis");
  const cartoes = page.getByRole("region", { name: "Resultados" }).locator("article.cartao");
  await cartoes
    .nth(0)
    .getByRole("button", { name: /favorit/i })
    .click();
  await cartoes
    .nth(1)
    .getByRole("button", { name: /favorit/i })
    .click();
  await page.goto("/favoritos");
  await expect(page.getByRole("region", { name: "Guia de decisão" })).toBeVisible();
  await page.getByRole("button", { name: /Comparar 2 imóveis/ }).click();
  await expect(page.getByRole("rowheader", { name: "Venda por m²", exact: true })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Dados a confirmar", exact: true })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Aluguel + condomínio + IPTU/mês", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
