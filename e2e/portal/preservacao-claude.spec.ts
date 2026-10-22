import { expect, test } from "@playwright/test";

test("preserva radar de leilões, avaliação pública e portal da entrega paralela", async ({ page, request }) => {
  const saude = await request.get("/saude");
  expect(saude.ok()).toBeTruthy();
  const modulos = (await saude.json()).modulos;
  // O radar de oportunidades foi unido ao módulo leiloes (não há mais módulo "oportunidades").
  for (const modulo of ["leiloes", "otica", "portal", "construtora", "credito"]) expect(modulos).toContain(modulo);
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  await page.goto("/plataforma/leiloes");
  await expect(page.getByRole("heading", { level: 1, name: /Radar de oportunidades/ })).toBeVisible();
  await page.goto("/plataforma/credito");
  await expect(page.getByRole("heading", { name: "Mesa de crédito", exact: true })).toBeVisible();
  await page.goto("/quanto-vale");
  await expect(page.getByRole("heading", { name: "Quanto vale o seu imóvel?", exact: true })).toBeVisible();
  await page.goto("/cliente");
  await expect(page.getByRole("heading", { name: "Acesse sua conta", exact: true })).toBeVisible();
});
