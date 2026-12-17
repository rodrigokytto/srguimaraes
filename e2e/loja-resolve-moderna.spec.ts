import { expect, test } from "@playwright/test";

// Somente servidor local isolado: não cria pedidos nem chama provedores de pagamento ou WhatsApp.
test.beforeEach(async ({ baseURL, page }) => {
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) {
    throw new Error("Execute a regressão da loja moderna somente no servidor local de testes.");
  }
  await page.route("**/api/publico/resolve/sinapi**", async (route) => {
    await route.fulfill({ json: { referencia: null, total: 0, itens: [] } });
  });
});

test("a alternativa moderna tem HTML e metadados próprios no acesso direto", async ({ page, request }) => {
  const resposta = await request.get("/loja-resolve2?comparacao=1");
  expect(resposta.status()).toBe(200);
  const html = await resposta.text();
  expect(html).toContain("Resolve Guimarães · Serviços e Reformas em Tangará");
  expect(html).toContain('content="noindex, follow"');
  expect(html).toContain('href="https://guimaraes.kytto.com.br/loja-resolve2"');
  expect(html).toContain("Cuidar da sua casa nunca foi tão simples.");

  await page.goto("/loja-resolve2");
  await expect(page.getByTestId("loja-resolve-moderna")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Cuidar da sua casa nunca foi tão simples." }),
  ).toBeVisible();
  await expect(page.getByLabel("Buscar serviço")).toBeVisible();
  await expect(page.getByLabel("Selecionar bairro em Tangará da Serra")).toBeVisible();
  await expect(page.getByText("URGÊNCIA 24H TGA", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Olá! Eu sou o Bob/)).toHaveCount(0);
  await expect(page.getByText("3 serviços selecionados", { exact: true })).toHaveCount(0);
  await expect(page).toHaveTitle("Resolve Guimarães · Serviços e Reformas em Tangará");
  await page.screenshot({ path: `test-results/loja-resolve2-${test.info().project.name}.png`, fullPage: false });
});

test("busca serviços com fotos e adiciona ao orçamento exibindo floating dock", async ({ page }) => {
  const envios: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("enviarPedido")) envios.push(request.url());
  });

  await page.goto("/loja-resolve2");
  await page.getByLabel("Buscar serviço").fill("ar split");
  const btnAdicionar = page.getByRole("button", { name: /Adicionar .* ao orçamento/i }).first();
  await expect(btnAdicionar).toBeVisible();

  // Clica no botão de adicionar do primeiro card
  await btnAdicionar.click();

  // Verifica se o botão alternou para "No orçamento"
  await expect(page.getByRole("button", { name: /Remover .* do orçamento/i }).first()).toBeVisible();

  // Verifica se o floating dock apareceu
  const dock = page.locator(".resolve-moderna__floating-dock");
  await expect(dock).toBeVisible();
  await expect(dock.locator(".resolve-moderna__dock-count")).toContainText("1");

  // Abre modal de orçamento
  await page.getByRole("button", { name: "Ver Orçamento Completo" }).click();
  const resumo = page.getByRole("dialog", { name: "Resumo do orçamento", exact: true });
  await expect(resumo).toBeVisible();
  await expect(resumo).toContainText(/ar split/i);
  expect(envios).toEqual([]);
});

test("navegação por carrossel de categorias em pills filtra o catálogo com fotos", async ({ page }) => {
  await page.goto("/loja-resolve2");
  const catalogo = page.getByTestId("loja-resolve-moderna").locator("article");
  await expect(catalogo).toHaveCount(12);

  // Clica na categoria Elétrica & Padrão Energisa
  const pillEletrica = page.locator(".resolve-moderna__cat-pill", { hasText: "Elétrica & Padrão Energisa" });
  await pillEletrica.click();
  await expect(pillEletrica).toHaveClass(/resolve-moderna__cat-pill--ativa/);
  await expect(catalogo.first()).toContainText(/Elétrica|Quadro|Tomada|Chuveiro/i);

  // Verifica que o card possui imagem de cabeçalho
  const imagemCard = catalogo.first().locator(".resolve-moderna__card-img");
  await expect(imagemCard).toBeVisible();
});

test("permite alternar entre as três versões nos links de navegação", async ({ page }) => {
  await page.goto("/loja-resolve2");

  // Link para versão minimalista
  await page
    .getByRole("link", { name: /Minimalista/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/loja-resolve1/);
  await expect(page.getByTestId("loja-resolve-minimalista")).toBeVisible();

  // Link para versão moderna a partir de loja-resolve1
  await page.goto("/loja-resolve2");
  await expect(page.getByTestId("loja-resolve-moderna")).toBeVisible();

  // Link para versão clássica
  await page
    .getByRole("link", { name: /Clássica/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/loja-resolve$/);
});
