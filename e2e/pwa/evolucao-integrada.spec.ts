import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
});
test("seleção privada permite preferências e cancelamento sem expor cliente e deixa de abrir após revogação", async ({
  page,
  request,
  context,
}, info) => {
  const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    }),
    { token } = await login.json(),
    headers = { authorization: `Bearer ${token}` };
  const enviado = await request.post("/trpc/imobiliaria.publico.enviarPedido", {
    data: {
      site: "guimaraes",
      tipo: "contato",
      nome: "Pessoa fictícia do ensaio de seleção",
      telefone: "(65) 99999-0019",
      mensagem: `Teste local ${crypto.randomUUID()}`,
      consentimentoContato: true,
    },
  });
  expect(enviado.ok()).toBe(true);
  const protocolo = (await enviado.json()).result.data.protocolo;
  const pedidos = await request.get(
    `/trpc/imobiliaria.admin.pedidos.listar?input=${encodeURIComponent(JSON.stringify({ site: "guimaraes" }))}`,
    { headers },
  );
  expect(pedidos.ok()).toBe(true);
  const pedido = (await pedidos.json()).result.data.find((p: { protocolo: string }) => p.protocolo === protocolo);
  expect(pedido).toBeTruthy();
  await page.goto(`/plataforma/pedidos?id=${pedido.id}`);
  await page.getByText("Seleção privada e preferências do cliente", { exact: true }).click();
  const selecao = page
    .locator("details")
    .filter({ has: page.getByText("Seleção privada e preferências do cliente", { exact: true }) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await selecao.locator('input[type="checkbox"]').first().check();
  await selecao.getByRole("button", { name: "Criar link privado", exact: true }).click();
  const link = await selecao.getByRole("textbox", { name: "Link privado da seleção", exact: true }).inputValue();
  expect(link).toContain("/selecao#");
  const cliente = await context.newPage();
  let liberarFoto = () => {};
  const fotoLiberada = new Promise<void>((resolve) => {
    liberarFoto = resolve;
  });
  await cliente.route(/\/photo-/, async (rota) => {
    await fotoLiberada;
    await rota.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#cdd7d0"/></svg>',
    });
  });
  await cliente.goto(link, { waitUntil: "domcontentloaded" });
  const foto = cliente.locator(".selecao-privada-item img").first();
  try {
    await expect(cliente.getByRole("heading", { name: "Sua seleção de imóveis", exact: true })).toBeVisible();
    await foto.scrollIntoViewIfNeeded();
    // Foto lenta não pode deslocar as ações quando terminar de carregar.
    await expect(foto).toHaveCSS("height", "200px");
  } finally {
    liberarFoto();
  }
  await expect.poll(() => foto.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBe(600);
  await expect(foto).toHaveCSS("height", "200px");
  await cliente.getByRole("button", { name: "Gostei", exact: true }).first().click();
  await expect(cliente.getByRole("button", { name: "Gostei", exact: true }).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await cliente.getByRole("checkbox", { name: "Solicitar novidades desta seleção à equipe", exact: true }).check();
  await expect(
    cliente.getByRole("checkbox", { name: "Solicitar novidades desta seleção à equipe", exact: true }),
  ).toBeChecked();
  expect(await cliente.locator("body").textContent()).not.toContain("Pessoa fictícia do ensaio");
  expect(await cliente.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await cliente.screenshot({ path: info.outputPath("selecao-privada.png") });
  const invalido = new URL(link);
  invalido.hash = `${invalido.hash.split(".")[0]}.${"0".repeat(64)}`;
  await cliente.goto(invalido.href);
  await expect(cliente.getByRole("alert")).toContainText("indisponível ou expirada");
  await expect(cliente.locator(".selecao-privada-item")).toHaveCount(0);
  await cliente.goto(link);
  await expect(cliente.locator(".selecao-privada-item")).toHaveCount(1);
  await page.reload();
  await page.getByText("Seleção privada e preferências do cliente", { exact: true }).click();
  await expect(page.getByText(/acompanhamento solicitado/)).toBeVisible();
  await page.getByRole("button", { name: "Revogar link desta seleção", exact: true }).first().click();
  await expect(page.getByText(/Revogada/, { exact: false })).toBeVisible();
  await cliente.reload();
  await expect(cliente.getByRole("alert")).toContainText("indisponível ou expirada");
  await cliente.close();
});
test("origem de campanha só persiste após escolha e pode ser apagada durante a navegação", async ({ page }) => {
  await page.goto("/imoveis?utm_source=portal-teste&utm_campaign=casas");
  expect(await page.evaluate(() => sessionStorage.getItem("origem-campanha-v1"))).toBeNull();
  await page.getByText("Preferências deste acesso", { exact: true }).click();
  const preferencia = page.getByRole("checkbox", {
    name: "Lembrar a campanha nesta aba para identificar a origem do meu pedido",
    exact: true,
  });
  await preferencia.check();
  await page.locator(".cartao-link").first().click();
  // Aguarda o conteúdo de destino antes de voltar ao rodapé: a navegação reposiciona a página.
  await expect(page).toHaveURL(/\/imovel\//);
  await expect(page.locator("main article h1")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("origem-campanha-v1"))).toContain("portal-teste");
  const preferencias = page
    .locator("details")
    .filter({ has: page.getByText("Preferências deste acesso", { exact: true }) });
  if ((await preferencias.getAttribute("open")) === null)
    await page.getByText("Preferências deste acesso", { exact: true }).click();
  await expect(preferencia).toBeChecked();
  await preferencia.uncheck();
  await expect(preferencia).not.toBeChecked();
  expect(await page.evaluate(() => sessionStorage.getItem("origem-campanha-v1"))).toBeNull();
});
test("cenários da construtora cabem no aparelho e são invalidados quando as premissas mudam", async ({ page }) => {
  await page.goto("/plataforma/construtora/inteligencia");
  await page.getByText("Simular cenários de um empreendimento", { exact: true }).click();
  const form = page.locator("form.ict-viabilidade-form");
  for (const [nome, valor] of Object.entries({
    terreno: "100000",
    obra: "300000",
    outros: "50000",
    unidades: "2",
    preco: "400000",
    mesesObra: "12",
    inicio: "6",
    mesesRecebimentos: "12",
    despesas: "5",
    taxa: "10",
  }))
    await form.locator(`[name="${nome}"]`).fill(valor);
  await form.getByRole("button", { name: "Calcular cenários", exact: true }).click();
  const tabela = page.getByRole("table", { name: "Cenários hipotéticos pelas premissas informadas", exact: true });
  await expect(tabela).toBeVisible();
  await expect(tabela.getByRole("row")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await form.getByLabel("Preço previsto por unidade (R$)", { exact: true }).fill("500000");
  await expect(tabela).toHaveCount(0);
  await form.getByRole("button", { name: "Calcular cenários", exact: true }).click();
  await expect(tabela).toBeVisible();
  await expect(
    tabela.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Base", exact: true }) }),
  ).toContainText("1.000.000,00");
});
