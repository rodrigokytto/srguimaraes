import { expect, test } from "@playwright/test";

async function entrar(page: import("@playwright/test").Page, request: import("@playwright/test").APIRequestContext) {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
}

test("integrações: mostra versão e distingue pedido de agendamento de execução", async ({ page, request }) => {
  await entrar(page, request);
  await page.route("**/painel/ambiente", async (route) => {
    const resposta = await route.fetch();
    await route.fulfill({
      json: {
        ...(await resposta.json()),
        revisao: "revisao-ficticia-operacional-".repeat(4),
        commit: "a".repeat(40),
        agendamentoSolicitado: true,
      },
    });
  });
  const mutacoes: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && /integracoes\.verificar/.test(r.url())) mutacoes.push(r.url());
  });
  await page.goto("/plataforma/integracoes");
  await page.getByText("Informações desta versão", { exact: true }).click();
  const painel = page.getByRole("region", { name: "Ambiente desta versão" });
  await expect(painel).toContainText("revisao-ficticia-operacional-");
  await expect(painel).toContainText("a".repeat(40));
  await expect(painel).toContainText("Solicitado; a última execução precisa ser conferida.");
  await expect(painel.getByRole("link", { name: "Conferir execução e pendências" })).toHaveAttribute(
    "href",
    "/plataforma/automacoes",
  );
  expect(mutacoes).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: test.info().outputPath("ambiente-integracoes.png") });
});

test("integrações: ausência de ambiente não inventa versão ou agendamento ativo", async ({ page, request }) => {
  await entrar(page, request);
  await page.route("**/painel/ambiente", (route) => route.fulfill({ status: 503, json: { erro: "Indisponível" } }));
  await page.goto("/plataforma/integracoes");
  await page.getByText("Informações desta versão", { exact: true }).click();
  const painel = page.getByRole("region", { name: "Ambiente desta versão" });
  await expect(painel).toContainText("Informações do ambiente ainda não confirmadas.");
  await expect(painel.getByText("Agendamento ativo", { exact: true })).toHaveCount(0);
});
