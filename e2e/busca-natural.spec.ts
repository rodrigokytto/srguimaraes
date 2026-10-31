import { expect, test } from "@playwright/test";

const rotaEntender = /\/trpc\/imobiliaria\.publico\.entender(?:\?|$)/;
const previa = (total = 118) => ({
  filtros: { tipos: ["casa"], quartosMin: 3 },
  entendido: [
    { tipo: "tipo", rotulo: "Casa" },
    { tipo: "quartos", rotulo: "3+ quartos" },
  ],
  total,
});

test("distingue a busca textual da prévia e permite aplicar a interpretação", async ({ page }) => {
  await page.route(rotaEntender, (route) => route.fulfill({ json: [{ result: { data: previa() } }] }));
  await page.goto("/imoveis?texto=casa+com+3+quartos");
  await expect(page.locator(".busca-total")).toContainText("na busca textual");
  await expect(page.getByText("Prévia da interpretação:", { exact: true })).toBeVisible();
  const aplicar = page.getByRole("button", { name: "Aplicar filtros — 118 imóveis", exact: true });
  await expect(aplicar).toBeVisible();
  await aplicar.click();
  await expect(page).toHaveURL(/tipos=casa/);
  expect(new URL(page.url()).searchParams.get("quartosMin")).toBe("3");
  expect(new URL(page.url()).searchParams.has("texto")).toBe(false);
  await page.goBack();
  await expect(page.locator(".busca-total")).toContainText("na busca textual");
});

test("editar invalida a prévia imediatamente, mesmo antes da próxima resposta", async ({ page }) => {
  let liberar!: () => void;
  const espera = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  let consultas = 0;
  await page.route(rotaEntender, async (route) => {
    consultas += 1;
    if (consultas > 1) await espera;
    await route.fulfill({ json: [{ result: { data: previa() } }] });
  });
  try {
    await page.goto("/");
    const campo = page.getByLabel("Descreva o imóvel que você procura");
    await campo.fill("casa com 3 quartos");
    await expect(page.locator(".entendido-total")).toContainText("118");
    await campo.fill("apartamento com varanda");
    await expect(page.locator(".entendido-total")).toHaveCount(0);
    await campo.press("Enter");
    await expect(page).toHaveURL(/texto=apartamento/);
    expect(new URL(page.url()).searchParams.has("tipos")).toBe(false);
  } finally {
    liberar();
  }
});

test("resposta atrasada não substitui a interpretação mais recente", async ({ page }) => {
  let liberar!: () => void;
  const espera = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  let primeiraRecebida!: () => void;
  const recebida = new Promise<void>((resolve) => {
    primeiraRecebida = resolve;
  });
  let consultas = 0;
  await page.route(rotaEntender, async (route) => {
    const primeira = ++consultas === 1;
    if (primeira) {
      primeiraRecebida();
      await espera;
    }
    await route.fulfill({ json: [{ result: { data: previa(primeira ? 118 : 12) } }] });
  });
  try {
    await page.goto("/");
    const campo = page.getByLabel("Descreva o imóvel que você procura");
    await campo.fill("casa com 3 quartos");
    await recebida;
    await campo.fill("casa com piscina");
    await expect(page.getByRole("button", { name: "Aplicar filtros — 12 imóveis", exact: true })).toBeVisible();
    const resposta = page.waitForResponse(rotaEntender);
    liberar();
    await resposta;
    await expect(page.getByRole("button", { name: "Aplicar filtros — 12 imóveis", exact: true })).toBeVisible();
  } finally {
    liberar();
  }
});

test("falha do interpretador mantém a busca textual disponível", async ({ page }) => {
  await page.route(rotaEntender, (route) => route.fulfill({ status: 503, json: { erro: "Falha de teste" } }));
  await page.goto("/");
  const campo = page.getByLabel("Descreva o imóvel que você procura");
  await campo.fill("casa com jardim");
  await page.waitForResponse(rotaEntender);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page).toHaveURL(/texto=casa/);
  expect(new URL(page.url()).searchParams.has("tipos")).toBe(false);
});

test("prévia vazia oferece encomenda sem inventar resultados", async ({ page }) => {
  await page.route(rotaEntender, (route) => route.fulfill({ json: [{ result: { data: previa(0) } }] }));
  await page.goto("/");
  await page.getByLabel("Descreva o imóvel que você procura").fill("casa com 3 quartos");
  await page.getByRole("button", { name: "Encomendar imóvel com os filtros interpretados", exact: true }).click();
  await expect(page).toHaveURL(/\/encomendar\?/);
  expect(new URL(page.url()).searchParams.get("quartosMin")).toBe("3");
});

test("finalidade e fechamento dos filtros continuam operáveis pelo teclado", async ({ page }) => {
  await page.goto("/imoveis");
  const finalidade = page.getByRole("group", { name: "Finalidade", exact: true });
  await finalidade.getByRole("button", { name: "Comprar", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/finalidade=venda/);
  await expect(finalidade.getByRole("button", { name: "Comprar", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const abrir = page.getByRole("button", { name: /^Filtros/ });
  if (await abrir.isVisible()) {
    await abrir.click();
    await page.getByRole("button", { name: "Fechar painel de filtros", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Fechar painel de filtros", exact: true })).toHaveCount(0);
  }
});
