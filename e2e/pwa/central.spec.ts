import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});
test("central integra ações, filtros, indicadores e exportação sem enviar mensagens", async ({ page }, info) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const nome = `Fictício Central ${info.project.name}`;
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("combobox", { name: "Etapa", exact: true }).selectOption("proposta");
  await page.getByRole("combobox", { name: "Tipo principal", exact: true }).selectOption("casa");
  await page.getByLabel("Orçamento máximo (R$)", { exact: true }).fill("1000000");
  await page.getByLabel("Próxima ação", { exact: true }).fill(`Conferir proposta fictícia ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  const envios: string[] = [];
  page.on("request", (r) => {
    if (/enviarContato|whatsapp|mensagens\.enviar/.test(r.url())) envios.push(r.url());
  });
  await page.getByRole("link", { name: "Meu dia", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Meu dia", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Indicadores das fichas carregadas", exact: true })).toBeVisible();
  await expect(page.getByText("Indicadores limitados", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Agenda de ações", exact: true }).click();
  await page.getByRole("combobox", { name: "Etapa da central", exact: true }).selectOption("proposta");
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Somente minhas ações", exact: true }).check();
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  const busca = page.getByRole("searchbox", { name: "Buscar cliente ou próxima ação" });
  await busca.fill(nome);
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await busca.fill("nenhum-resultado-ficticio-xyz");
  await expect(page.getByText("Nenhuma ficha corresponde aos filtros.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros da central", exact: true }).click();
  await expect(busca).toBeEmpty();
  await expect(page.getByRole("checkbox", { name: "Somente minhas ações", exact: true })).not.toBeChecked();
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar ações exibidas para calendário (.ics)", exact: true }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toBe("casanova-acoes.ics");
  const caminho = await arquivo.path();
  const texto = (await import("node:fs/promises")).readFile(caminho!, "utf8");
  expect(await texto).toContain("BEGIN:VCALENDAR");
  await page.getByRole("link", { name: "Oportunidades", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Oportunidades para conferir", exact: true })).toBeVisible();
  await expect(
    page.getByText("Nenhuma mensagem foi enviada por esta central.", { exact: false }).first(),
  ).toBeVisible();
  expect(envios).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.screenshot({ path: info.outputPath("central-corretor.png"), fullPage: true });
});
test("conexão do aparelho não é apresentada como disponibilidade do servidor", async ({ page }) => {
  await page.route("**/saude", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: '{"erro":"indisponivel-ficticio"}' }),
  );
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Servidor indisponível, mesmo com conexão no aparelho.", { exact: false })).toBeVisible();
});
test("agenda navega por dia, semana e mês sem perder a largura do aparelho", async ({ page }) => {
  await page.goto("/plataforma/captacao?painel=agenda");
  const periodo = page.getByRole("region", { name: "Período da agenda", exact: true });
  await expect(periodo).toBeVisible();
  await page.getByLabel("Dia da ação (Cuiabá)", { exact: true }).fill("2028-01-31");
  await periodo.getByRole("button", { name: "Mês", exact: true }).click();
  await expect(periodo.getByRole("status")).toContainText("01/01/2028 a 31/01/2028");
  await periodo.getByRole("button", { name: "Próximo período", exact: true }).click();
  await expect(periodo.getByRole("status")).toContainText("01/02/2028 a 29/02/2028");
  const calendario = page.getByRole("region", { name: "Calendário de ações", exact: true });
  await expect(calendario.locator("button")).toHaveCount(29);
  await calendario.getByRole("button", { name: /^15\/02\/2028:/ }).click();
  await expect(periodo.getByRole("status")).toContainText("15/02/2028 a 15/02/2028");
  await page.getByLabel("Dia da ação (Cuiabá)", { exact: true }).fill("2028-02-01");
  await periodo.getByRole("button", { name: "Semana", exact: true }).click();
  await expect(periodo.getByRole("status")).toContainText("31/01/2028 a 06/02/2028");
  await periodo.getByRole("button", { name: "Dia", exact: true }).click();
  await expect(periodo.getByRole("status")).toContainText("01/02/2028 a 01/02/2028");
  await periodo.getByRole("button", { name: "Todas", exact: true }).click();
  await expect(page.getByLabel("Dia da ação (Cuiabá)", { exact: true })).toBeEmpty();
  const alturas = await periodo
    .locator("button")
    .evaluateAll((botoes) => botoes.map((b) => b.getBoundingClientRect().height));
  expect(alturas.every((h) => h >= 48)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await periodo.getByRole("link", { name: "Criar ficha e programar próxima ação", exact: true }).click();
  await expect(page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true })).toBeVisible();
});

test("cadastro começa pelo documento e permite alternar sem perder dados", async ({ page }) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Começar digitalizando documento", exact: true }).click();
  await expect(page.getByText("Preencher com documento (opcional)", { exact: true }).locator("..")).toHaveAttribute(
    "open",
    "",
  );
  const atalhos = page.getByRole("navigation", { name: "Atalhos do cadastro" });
  await atalhos.getByRole("button", { name: "Revisar dados do cliente", exact: true }).click();
  const nome = page.getByLabel("Nome do cliente", { exact: true });
  await expect(nome).toBeFocused();
  await nome.fill("Cliente fictício fluxo livre");
  await page.getByText("Preencher com documento (opcional)", { exact: true }).click();
  await atalhos.getByRole("button", { name: "Digitalizar documento", exact: true }).click();
  await expect(page.getByText("Preencher com documento (opcional)", { exact: true }).locator("..")).toHaveAttribute(
    "open",
    "",
  );
  await atalhos.getByRole("button", { name: "Revisar dados do cliente", exact: true }).click();
  await expect(nome).toHaveValue("Cliente fictício fluxo livre");
  await expect(page.locator("form").filter({ has: nome })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
