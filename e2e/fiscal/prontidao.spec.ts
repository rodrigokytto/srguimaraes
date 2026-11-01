import { expect, test } from "@playwright/test";

test("prontidão distingue integração ausente e configuração pendente", async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  const sessao = await r.json();
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto("/plataforma/fiscal");
  const painel = page.getByRole("region", { name: "Prontidão fiscal por documento" });
  await expect(painel).toBeVisible();
  await expect(painel).toContainText("NFC-e · Integração ainda não implementada");
  await expect(painel).toContainText("NFS-e · Configuração pendente");
  await painel.getByText("NFC-e · Integração ainda não implementada", { exact: true }).press("Enter");
  await expect(
    painel.getByText("Conferir certificado, credenciamento e CSC em canal seguro.", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
