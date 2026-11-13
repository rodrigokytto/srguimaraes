import { expect, test } from "@playwright/test";

test("atalho do Tour preserva código, consulta e âncora", async ({ page }) => {
  await page.goto("/tours/CA2235?origem=teste#video");
  await expect(page).toHaveURL(/\/tour\/CA2235\?origem=teste#video$/);
});

test("atalho do Sentinela abre os alertas da coleta real", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  await page.goto("/sentinela");
  await expect(page).toHaveURL(/\/plataforma\/mercado-regiao\?aba=sentinela$/);
  await expect(page.getByRole("heading", { name: "Alertas da coleta real", exact: true })).toBeVisible();
});
