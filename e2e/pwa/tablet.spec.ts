import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});

test("menu de toque abre, fecha e libera o conteúdo em tablets e celulares", async ({ page }, info) => {
  await page.goto("/plataforma/captacao?painel=hoje");
  const abrir = page.getByRole("button", { name: "Menu", exact: true });
  const nav = page.getByRole("navigation", { name: "Menu da plataforma", exact: true });
  await expect(abrir).toBeVisible();
  await expect(nav).not.toBeVisible();
  await abrir.click();
  await expect(nav).toBeVisible();
  await expect(abrir).toHaveAttribute("aria-expanded", "true");
  await nav.getByRole("button", { name: "Fechar menu", exact: true }).first().click();
  await expect(nav).not.toBeVisible();
  await expect(abrir).toBeFocused();
  await abrir.click();
  await nav.getByRole("link", { name: "Captação pelo celular", exact: true }).click();
  await expect(nav).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true })).toBeEnabled();
  await abrir.click();
  await page.keyboard.press("Escape");
  await expect(nav).not.toBeVisible();
  await page.screenshot({ path: info.outputPath("tablet-menu-fechado.png"), fullPage: false });
});

test("filtros e indicadores não se sobrepõem em Safari e Android", async ({ page }, info) => {
  await page.goto("/plataforma/captacao?painel=hoje");
  const data = page.getByLabel("Dia da ação (Cuiabá)", { exact: true });
  const etapa = page.getByRole("combobox", { name: "Etapa da central", exact: true });
  await expect(data).toBeVisible();
  const a = await data.boundingBox(),
    b = await etapa.boundingBox();
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  expect(a!.height).toBeGreaterThanOrEqual(44);
  expect(b!.height).toBeGreaterThanOrEqual(44);
  expect(a!.x + a!.width <= b!.x + 1 || a!.y + a!.height <= b!.y + 1 || b!.y + b!.height <= a!.y + 1).toBe(true);
  const checkbox = await page.getByRole("checkbox", { name: "Somente minhas ações", exact: true }).boundingBox();
  expect(checkbox!.width).toBeLessThanOrEqual(28);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.screenshot({ path: info.outputPath("tablet-central.png"), fullPage: false });
});

test("iPad largo continua com menu de toque", async ({ page }) => {
  await page.setViewportSize({ width: 1376, height: 1032 });
  await page.goto("/plataforma/captacao?painel=hoje");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menu da plataforma", exact: true })).not.toBeVisible();
});

test.describe("computador sem toque", () => {
  test.use({ hasTouch: false, isMobile: false, viewport: { width: 1440, height: 1000 } });
  test("mantém o menu lateral recolhível", async ({ page }) => {
    await page.goto("/plataforma/captacao?painel=hoje");
    const nav = page.getByRole("navigation", { name: "Menu da plataforma", exact: true });
    await expect(nav).toBeVisible();
    await nav.getByRole("button", { name: "Recolher menu", exact: true }).click();
    await expect(nav).toHaveClass(/recolhido/);
    await nav.getByRole("button", { name: "Expandir menu", exact: true }).click();
    await expect(nav).not.toHaveClass(/recolhido/);
  });
});
