import { expect, test } from "@playwright/test";

test("especialistas: fontes públicas, pendências reais e quatro análises por área", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma?locale=pt-BR");
  await expect(page.locator("#menu-plataforma")).toBeAttached();
  const prioridades = page.getByRole("region", { name: "Prioridades do grupo" });
  await expect(prioridades.getByRole("heading", { name: "O que merece atenção no grupo" })).toBeVisible();
  await expect(prioridades.getByRole("article")).toHaveCount(4);
  await expect(prioridades).toContainText("não é uma decisão do modelo");
  if ((page.viewportSize()?.width ?? 1280) <= 760)
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("link", { name: "Automações e execuções", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Automações e execuções", exact: true })).toBeVisible();
  const economia = page.getByRole("region", { name: "Contexto econômico oficial" });
  await expect(economia.getByRole("heading", { name: "Meta Selic", exact: true })).toBeVisible();
  await expect(economia.getByRole("heading", { name: "IPCA mensal", exact: true })).toBeVisible();
  for (const nome of [
    "Especialista de mercado imobiliário",
    "Especialista financeiro e de crédito",
    "Especialista de estoque da ótica",
    "Especialista de planejamento de obras",
  ]) {
    const cartao = page.getByRole("article").filter({ has: page.getByRole("heading", { name: nome, exact: true }) });
    await expect(cartao).toContainText("Configurar e validar o modelo");
    await expect(cartao.getByRole("button", { name: "Iniciar plano", exact: true })).toBeDisabled();
  }
  const r = await request.get(
    "/trpc/integracoes.economia.consultar?input=" + encodeURIComponent(JSON.stringify({ site: "casanova" })),
    { headers: { authorization: `Bearer ${sessao.token}` } },
  );
  expect(r.ok()).toBeTruthy();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("especialistas-economia.png"), fullPage: true });
});
