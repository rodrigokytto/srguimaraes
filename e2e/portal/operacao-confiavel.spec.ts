import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/operacao-imobiliaria");
  await expect(page.getByRole("heading", { name: "Operação imobiliária confiável", exact: true })).toBeVisible();
});
test.afterEach(async ({ page }, info) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.screenshot({ path: info.outputPath("operacao-confiavel.png"), fullPage: true });
});
test("conferência explícita persiste e a reconciliação informa divergência sem alterar o anúncio", async ({
  page,
  request,
}) => {
  await page.getByRole("combobox", { name: "Conferência", exact: true }).selectOption("sem_conferencia");
  const botao = page.getByRole("button", { name: /^Conferir / }).first();
  const nome = await botao.getAttribute("aria-label");
  const codigo = nome!.replace("Conferir ", "");
  await botao.click();
  const form = page.getByRole("form", { name: `Conferir disponibilidade ${codigo}`, exact: true });
  await expect(form.getByRole("button", { name: "Salvar conferência", exact: true })).toBeDisabled();
  await form.getByRole("checkbox", { name: /Conferi a disponibilidade/ }).check();
  await form.getByRole("button", { name: "Salvar conferência", exact: true }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole("combobox", { name: "Conferência", exact: true }).selectOption("recente");
  await page.getByRole("textbox", { name: "Buscar anúncio", exact: true }).fill(codigo);
  await expect(page.getByRole("table", { name: "Disponibilidade e qualidade dos anúncios" })).toContainText(codigo);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Operação imobiliária confiável", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Conferência", exact: true }).selectOption("recente");
  await page.getByRole("textbox", { name: "Buscar anúncio", exact: true }).fill(codigo);
  await expect(page.getByRole("table", { name: "Disponibilidade e qualidade dos anúncios" })).toContainText(codigo);
  const comparar = page.getByRole("form", { name: "Confrontar estoque", exact: true });
  await comparar
    .getByRole("textbox", { name: "Conteúdo para conferência", exact: true })
    .fill(`codigo;status;precoVenda;precoAluguel\n${codigo};vendido;123,45;`);
  await comparar.getByRole("button", { name: "Gerar prévia sem alterar estoque", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Prévia concluída", exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("123,45");
  const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    }),
    { token } = await login.json();
  const r = await request.get(
    `/trpc/imobiliaria.admin.imoveis.listar?input=${encodeURIComponent(JSON.stringify({ site: "guimaraes", texto: codigo }))}`,
    { headers: { authorization: `Bearer ${token}` } },
  );
  expect(r.ok()).toBeTruthy();
  const itens = (await r.json()).result.data;
  expect(itens.find((i: { codigo: string }) => i.codigo === codigo)?.status).not.toBe("vendido");
});
test("radar distingue oferta confirmada, ações apontam pedidos e funil expõe a base de cálculo", async ({ page }) => {
  await page.getByRole("button", { name: "Radar de captação", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Onde captar e onde conferir primeiro", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Radar de captação", exact: true })).toContainText(
    "Falta de conferência não significa indisponibilidade",
  );
  await page.getByRole("button", { name: "Próximas ações", exact: true }).click();
  await expect(page.getByRole("heading", { name: "O que a equipe precisa fazer agora", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Funil e resultado", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pedidos criados nos últimos 30 dias", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Coorte de pedidos", exact: true })).toContainText(
    "não são pessoas únicas nem visitas realizadas",
  );
  await expect(page.getByRole("heading", { name: "Da oportunidade ao contrato", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Janela de análise", exact: true }).selectOption("7");
  await expect(page.getByRole("heading", { name: "Pedidos criados nos últimos 7 dias", exact: true })).toBeVisible();
});
