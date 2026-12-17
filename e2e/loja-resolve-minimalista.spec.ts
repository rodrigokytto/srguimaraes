import { expect, test } from "@playwright/test";

// Somente servidor local isolado: não cria pedidos nem chama provedores de pagamento ou WhatsApp.
test.beforeEach(async ({ baseURL, page }) => {
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) {
    throw new Error("Execute a regressão da loja minimalista somente no servidor local de testes.");
  }
  await page.route("**/api/publico/resolve/sinapi**", async (route) => {
    await route.fulfill({ json: { referencia: null, total: 0, itens: [] } });
  });
});

test("a alternativa tem HTML e metadados próprios no acesso direto", async ({ page, request }) => {
  const resposta = await request.get("/loja-resolve1?comparacao=1");
  expect(resposta.status()).toBe(200);
  const html = await resposta.text();
  expect(html).toContain("Resolve Guimarães · Serviços para sua casa em Tangará");
  expect(html).toContain('content="noindex, follow"');
  expect(html).toContain('href="https://guimaraes.kytto.com.br/loja-resolve1"');
  expect(html).toContain("Sua casa em boas mãos.");
  await page.goto("/loja-resolve1");
  await expect(page.getByTestId("loja-resolve-minimalista")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Sua casa em boas mãos." })).toBeVisible();
  await expect(page.getByLabel("Buscar serviços")).toBeVisible();
  await expect(page.getByLabel("Buscar serviços")).toBeInViewport();
  await expect(page.getByText("URGÊNCIA 24H TGA", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Olá! Eu sou o Bob/)).toHaveCount(0);
  await expect(page.getByText("3 serviços selecionados", { exact: true })).toHaveCount(0);
  await expect(page).toHaveTitle("Resolve Guimarães · Serviços para sua casa em Tangará");
  await page.screenshot({ path: `test-results/loja-resolve1-${test.info().project.name}.png`, fullPage: false });
});

test("busca serviços e só monta orçamento após seleção explícita", async ({ page }) => {
  const envios: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("enviarPedido")) envios.push(request.url());
  });
  await page.goto("/loja-resolve1");
  await page.getByLabel("Buscar serviços").fill("chuveiro");
  await expect(page.getByRole("button", { name: "Adicionar ao orçamento", exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Adicionar ao orçamento", exact: true }).first().click();
  await page
    .getByRole("button", { name: /^Ver orçamento/ })
    .first()
    .click();
  const resumo = page.getByRole("dialog", { name: "Resumo do orçamento", exact: true });
  await expect(resumo).toBeVisible();
  await expect(resumo).toContainText(/chuveiro/i);
  await expect(resumo.getByRole("button", { name: /Agendar Serviços Online/ })).toBeVisible();
  expect(envios).toEqual([]);
});

test("o catálogo permanece navegável além dos primeiros doze serviços", async ({ page }) => {
  await page.goto("/loja-resolve1");
  const catalogo = page.getByTestId("loja-resolve-minimalista").locator("article");
  await expect(catalogo).toHaveCount(12);
  await page.getByRole("button", { name: "Ver mais serviços", exact: true }).click();
  await expect(catalogo).toHaveCount(24);
  await page.getByLabel("Categoria").selectOption("pintura");
  await expect(catalogo.first()).toContainText(/pintura/i);
});

test("item SINAPI preserva título, preço e quantidade no orçamento compartilhado", async ({ page }) => {
  await page.route("**/api/publico/resolve/sinapi**", async (route) => {
    await route.fulfill({
      json: {
        referencia: {
          mes: "2026-10",
          uf: "MT",
          desoneracao: "nao_desonerado",
          fonte: "Tabela de teste",
          total: 1,
          insumos: 0,
          composicoes: 1,
          carregadaEm: "2026-11-01T00:00:00Z",
        },
        total: 1,
        itens: [
          {
            codigo: "TESTE-001",
            tipo: "composicao",
            descricao: "Serviço fictício de manutenção para teste",
            unidade: "UN",
            precoCentavos: 12345,
            mes: "2026-10",
          },
        ],
      },
    });
  });
  await page.goto("/loja-resolve1");
  await page.getByLabel("Categoria").selectOption("sinapi_obras");
  const servico = page.getByRole("article").filter({ hasText: "Serviço fictício de manutenção para teste" });
  await expect(servico).toContainText(/R\$\s*123,45/);
  await servico.getByRole("button", { name: "Adicionar ao orçamento", exact: true }).click();
  await page.getByRole("button", { name: "Ver orçamento", exact: true }).first().click();
  const resumo = page.getByRole("dialog", { name: "Resumo do orçamento", exact: true });
  await expect(resumo).toContainText("Serviço fictício de manutenção para teste");
  await expect(resumo).toContainText("R$ 123.45 cada");
  await resumo.getByRole("button", { name: "+", exact: true }).click();
  await expect(resumo).toContainText("R$ 246.9");
  await expect(resumo).not.toContainText("Serviço Selecionado");
});

test("falha do catálogo complementar é visível e permite nova tentativa sem inventar resultados", async ({ page }) => {
  let permitirResposta = false;
  await page.route("**/api/publico/resolve/sinapi**", async (route) => {
    if (!permitirResposta) return route.fulfill({ status: 503, json: { erro: "Catálogo indisponível no teste" } });
    return route.fulfill({ json: { referencia: null, total: 0, itens: [] } });
  });
  await page.goto("/loja-resolve1");
  await expect(
    page.getByText("Não foi possível carregar o catálogo complementar. Os serviços principais continuam disponíveis."),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(12);
  permitirResposta = true;
  await page.getByRole("button", { name: "Tentar novamente", exact: true }).click();
  await expect(page.getByRole("button", { name: "Tentar novamente", exact: true })).toHaveCount(0);
  await expect(page.getByText("Carregando catálogo complementar…", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(12);
});

test("a loja original mantém sua apresentação e os aliases existentes", async ({ page }) => {
  await page.goto("/loja-resolve");
  await expect(page.getByTestId("loja-resolve-minimalista")).toHaveCount(0);
  await expect(page.getByText(/Olá! Eu sou o Bob/)).toBeVisible();
  await page.goto("/loja");
  await expect(page).toHaveURL(/\/loja-resolve$/);
  await expect(page.getByText(/Olá! Eu sou o Bob/)).toBeVisible();
});

test("a navegação para a versão original restaura a apresentação e os metadados", async ({ page }) => {
  await page.goto("/loja-resolve1");
  await expect(page.getByTestId("loja-resolve-minimalista")).toBeVisible();
  await page.getByRole("link", { name: "Ver versão original", exact: true }).click();
  await expect(page).toHaveURL(/\/loja-resolve$/);
  await expect(page.getByTestId("loja-resolve-minimalista")).toHaveCount(0);
  await expect(page.getByText(/Olá! Eu sou o Bob/)).toBeVisible();
  await expect(page).not.toHaveTitle("Resolve Guimarães · Serviços para sua casa em Tangará");
  await expect(
    page.locator('head link[rel="canonical"][href="https://guimaraes.kytto.com.br/loja-resolve1"]'),
  ).toHaveCount(0);
});

test("layout minimalista cabe na largura do dispositivo", async ({ page }) => {
  await page.goto("/loja-resolve1");
  await expect(page.getByRole("heading", { level: 1, name: "Sua casa em boas mãos." })).toBeVisible();
  const tamanho = await page.evaluate(() => ({
    largura: document.documentElement.clientWidth,
    conteudo: document.documentElement.scrollWidth,
  }));
  expect(tamanho.conteudo).toBeLessThanOrEqual(tamanho.largura + 1);
});
