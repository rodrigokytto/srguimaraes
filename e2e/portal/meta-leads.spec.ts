import { expect, test } from "@playwright/test";

test("Meta: Central distingue preparação de conexão ativa e não pede segredo", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  await page.goto("/plataforma/integracoes");
  const painel = page.getByRole("region", { name: "Instagram e Facebook: leads autorizados", exact: true });
  await expect(painel.getByRole("heading", { name: "Instagram e Facebook", exact: true })).toBeVisible();
  await painel.getByRole("button", { name: "Verificar conexões Meta", exact: true }).click();
  await expect(painel.getByRole("status")).toContainText("Nenhuma coleta ativa");
  await expect(painel.getByRole("button", { name: "Processar pendências" })).toHaveCount(0);
  await expect(painel.locator('input[type="password"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await painel.screenshot({ path: info.outputPath("meta-central.png") });
});
