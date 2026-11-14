import { expect, type Page, test } from "@playwright/test";
import { ENTRY_ORDER } from "../../apps/site-imobiliaria/src/plataforma/navigation.config";

async function abrirMenu(page: Page) {
  const botao = page.getByRole("button", { name: "Menu", exact: true });
  const menu = page.getByRole("navigation", { name: "Menu da plataforma", exact: true });
  if (!(await menu.isVisible())) await botao.click();
  await expect(menu).toBeVisible();
  await expect.poll(async () => Math.round((await menu.boundingBox())?.x ?? -999)).toBe(0);
  return menu;
}
test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});

test("troca módulos no tablet e mantém a tela atual identificada", async ({ page }, info) => {
  await page.goto("/plataforma/captacao?painel=hoje");
  const menu = await abrirMenu(page);
  const modulo = menu.getByRole("button", { name: /^Módulo: .*Trocar de módulo$/ });
  await expect(modulo).toHaveAccessibleName("Módulo: Relacionamento. Trocar de módulo");
  await modulo.click();
  const modulos = menu.getByRole("list", { name: "Módulos", exact: true });
  await expect(modulos.getByRole("button")).toHaveCount(ENTRY_ORDER.length);
  await expect(modulos.getByRole("button", { name: /^ERP(?:\s|$)/ })).toBeVisible();
  await menu
    .getByRole("list", { name: "Módulos", exact: true })
    .getByRole("button", { name: /^Imobiliária(?:\s|$)/ })
    .click();
  await expect(page).toHaveURL(/\/plataforma\/pedidos$/);
  await expect(menu).not.toBeVisible();
  await abrirMenu(page);
  await expect(modulo).toHaveAccessibleName("Módulo: Imobiliária. Trocar de módulo");
  await expect(menu.locator('a[aria-current="page"]')).toHaveText(/Pedidos/);
  await expect(menu.getByRole("button", { name: "Outros", exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("menu-modular-tablet.png") });
});

test("busca de telas pode ser fechada por toque sem teclado", async ({ page }) => {
  await page.goto("/plataforma/captacao");
  const menu = await abrirMenu(page);
  await menu.getByRole("button", { name: "Buscar telas", exact: true }).click();
  const dialogo = page.getByRole("dialog", { name: "Buscar telas", exact: true });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole("button", { name: "Fechar busca de telas", exact: true }).click();
  await expect(dialogo).not.toBeVisible();
  await expect(menu).toBeVisible();
});

test("trocar módulo respeita a proteção do atendimento não salvo", async ({ page }) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Pessoa fictícia com edição protegida");
  const menu = await abrirMenu(page);
  await menu.getByRole("button", { name: /^Módulo: .*Trocar de módulo$/ }).click();
  const dialogo = page.waitForEvent("dialog").then((d) => d.dismiss());
  await menu
    .getByRole("list", { name: "Módulos", exact: true })
    .getByRole("button", { name: /^Imobiliária(?:\s|$)/ })
    .click();
  await dialogo;
  await expect(page).toHaveURL(/\/plataforma\/captacao$/);
  await expect(menu.getByRole("button", { name: /^Módulo: .*Trocar de módulo$/ })).toHaveAccessibleName(
    "Módulo: Relacionamento. Trocar de módulo",
  );
  await menu.getByRole("button", { name: "Fechar menu", exact: true }).first().click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Pessoa fictícia com edição protegida");
});
