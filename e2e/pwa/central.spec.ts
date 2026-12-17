import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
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
  await expect(page.getByRole("region", { name: "Compromissos da agenda", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Próximas datas", exact: true }).click();
  await page.getByText("Filtros da agenda", { exact: false }).click();
  await page.getByRole("combobox", { name: "Etapa da central", exact: true }).selectOption("proposta");
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Visão da agenda", exact: true }).selectOption("minha");
  await expect(page.getByRole("combobox", { name: "Etapa da central", exact: true })).toHaveValue("proposta");
  await expect(page.getByRole("link", { name: nome, exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar calendário (.ics)", exact: true }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toBe("guimaraes-agenda.ics");
  const caminho = await arquivo.path();
  const texto = (await import("node:fs/promises")).readFile(caminho!, "utf8");
  expect(await texto).toContain("BEGIN:VCALENDAR");
  expect(await texto).toContain(`Conferir proposta fictícia ${info.project.name}`);
  await page.getByRole("link", { name: "Oportunidades", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Oportunidades para conferir", exact: true })).toBeVisible();
  await expect(
    page.getByText("Nenhuma mensagem foi enviada por esta central.", { exact: false }).first(),
  ).toBeVisible();
  expect(envios).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.getByRole("heading", { name: "Oportunidades para conferir", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("central-corretor.png") });
});
test("conexão do aparelho não é apresentada como disponibilidade do servidor", async ({ page }) => {
  await page.route("**/saude", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: '{"erro":"indisponivel-ficticio"}' }),
  );
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Servidor indisponível, mesmo com conexão no aparelho.", { exact: false })).toBeVisible();
});
