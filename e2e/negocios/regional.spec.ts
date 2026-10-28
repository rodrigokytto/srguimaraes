import { expect, test } from "@playwright/test";

test("análise regional mostra cobertura parcial, municípios, concorrentes e fontes sem coletar ao abrir", async ({
  page,
}) => {
  const comandos: string[] = [];
  page.on("request", (r) => {
    if (
      r.method() === "POST" &&
      /(?:leiloes\.mercado|crm\.negocios)\.[^?,]*(?:coletar|importar|executar|salvar|atualizar|criar|qualificar|sincronizarGrafo)(?:,|\?|$)/.test(
        r.url(),
      )
    )
      comandos.push(r.url());
  });
  await page.goto("/plataforma/negocios");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Central de negócios", exact: true })).toBeVisible();
  const r = page.getByRole("region", { name: "Inteligência regional", exact: true });
  await expect(r.getByRole("heading", { name: "Oportunidades e cobertura do mercado", exact: true })).toBeVisible();
  await expect(r).toContainText("Cobertura parcial");
  await r.getByLabel("Município da análise").selectOption("Nortelândia");
  await r.getByText("Cobertura por município", { exact: true }).click();
  await expect(r.getByRole("rowheader", { name: "Nortelândia", exact: true })).toBeVisible();
  await r.getByLabel("Município da análise").selectOption("");
  await r.getByText(/^Concorrentes identificados e observados \(\d+\)$/).click();
  await expect(r.getByRole("link", { name: "Ramall", exact: true })).toBeVisible();
  await expect(r.getByRole("link", { name: "Aí Achei Imóveis", exact: true })).toBeVisible();
  await expect(r.getByRole("link", { name: "Construtora Lorenzetti", exact: true })).toBeVisible();
  await expect(r.getByRole("link", { name: "CONTRAT / TDM", exact: true })).toBeVisible();
  await expect(r).toContainText("Identificado, sem anúncio coletado");
  await r.getByText("Saúde das fontes e critérios", { exact: true }).click();
  await expect(r).toContainText("48 horas");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `../regional-${test.info().project.name}.png`, fullPage: false });
  expect(comandos).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
});
