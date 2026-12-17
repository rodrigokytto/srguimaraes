import { expect, test } from "@playwright/test";

test("território TGA mostra cobertura parcial e leitura sem disparar coleta", async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const mutacoes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("territorio.atualizar")) mutacoes.push(r.url());
  });
  await page.goto("/plataforma/mercado");
  await expect(page.getByRole("heading", { name: "Tangará da Serra · território e oportunidades" })).toBeVisible();
  await expect(page.getByText("Cobertura parcial das fontes consultadas.", { exact: false })).toBeVisible();
  await page.getByText("Estatísticas oficiais, distritos e qualidade das fontes", { exact: true }).click();
  await expect(page.getByRole("link", { name: "IBGE · populacao", exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "IBGE · Custos da construção em Mato Grosso", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Estado: sem coleta", { exact: false })).toHaveCount(6);
  expect(mutacoes).toHaveLength(0);
});
