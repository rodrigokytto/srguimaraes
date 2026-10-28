import { expect, test } from "@playwright/test";

test.beforeEach(async ({ baseURL, page }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost")
    throw Error("Jornada sintética restrita ao ambiente local.");
  await page.addInitScript(() => localStorage.setItem("aviso-privacidade-visto", "1"));
});
test.afterEach(async ({ page }, info) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.screenshot({ path: info.outputPath("experiencia.png"), fullPage: true });
});
test("início leva à seleção explicada com moeda brasileira e navegação para o imóvel", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Viva seu próximo capítulo");
  await page.getByRole("link", { name: "Criar minha seleção", exact: true }).click();
  await expect(page).toHaveURL(/\/descobrir/);
  const form = page.getByRole("form", { name: "Suas prioridades" });
  await form.getByRole("combobox", { name: "Tipo de imóvel", exact: true }).selectOption("casa");
  await form.getByLabel("Orçamento máximo (R$)", { exact: true }).fill("500000");
  await form.getByRole("combobox", { name: "Quartos", exact: true }).focus();
  await expect(form.getByLabel("Orçamento máximo (R$)", { exact: true })).toHaveValue(/R\$\s500\.000,00/);
  await form.getByRole("combobox", { name: "Como prefere explorar?", exact: true }).selectOption("menor_preco");
  await form.getByRole("button", { name: "Criar minha seleção", exact: true }).click();
  const selecao = page.getByRole("region", { name: "Sua seleção", exact: true });
  await expect(selecao.getByRole("heading", { level: 2 })).toContainText("prioridades");
  await expect(selecao.getByText("SELEÇÃO POR CRITÉRIOS", { exact: true })).toBeVisible();
  await expect(selecao.getByText("Dentro do orçamento informado").first()).toBeVisible();
  await expect(selecao.locator(".cartao-link").first()).toBeVisible();
  await selecao.locator(".cartao-link").first().click();
  await expect(page).toHaveURL(/\/imovel\//);
  expect(erros).toEqual([]);
});
test("nenhuma combinação não vira recomendação falsa e mantém orçamento na encomenda", async ({ page }) => {
  await page.goto("/descobrir");
  await page.getByLabel("Orçamento máximo (R$)", { exact: true }).fill("1,00");
  await page.getByRole("button", { name: "Criar minha seleção", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ainda não encontramos essa combinação.", exact: true }),
  ).toBeVisible();
  expect(await page.locator(".descobrir-resultados .cartao-link").count()).toBe(0);
  await page.getByRole("link", { name: "Encomendar o imóvel com estas prioridades", exact: true }).click();
  await expect(page).toHaveURL(/precoMax=1/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Conte o imóvel");
});
test("troca para locação limpa orçamento de compra e declara despesas adicionais", async ({ page }) => {
  await page.goto("/descobrir");
  await page.getByLabel("Orçamento máximo (R$)", { exact: true }).fill("500.000,00");
  await page.getByRole("button", { name: "Quero alugar", exact: true }).click();
  const campo = page.getByLabel("Aluguel máximo por mês (R$)", { exact: true });
  await expect(campo).toHaveValue("");
  await expect(page.getByText("O limite considera o aluguel anunciado.", { exact: false })).toBeVisible();
  await campo.fill("10.000,00");
  await page.getByRole("button", { name: "Criar minha seleção", exact: true }).click();
  await expect(page.getByRole("region", { name: "Sua seleção" }).getByRole("heading", { level: 2 })).toContainText(
    "prioridades",
  );
});
