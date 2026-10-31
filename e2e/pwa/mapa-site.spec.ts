import { expect, test } from "@playwright/test";

// Este ensaio injeta falha HTTP nos tiles; o worker fica bloqueado só neste arquivo para a rota ser interceptável.
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  for (const bairro of ["Centro", "Bairro fictício sem coordenada"]) {
    const r = await request.post("/trpc/imobiliaria.publico.registrarBusca", {
      data: {
        site: "casanova",
        filtros: { cidade: "Tangará da Serra", bairros: [bairro], finalidade: "venda", tipos: ["casa"], precoMax: 1 },
      },
    });
    expect(r.ok()).toBe(true);
  }
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  await page.route("https://tile.openstreetmap.org/**", (r) =>
    r.fulfill({ status: 503, contentType: "text/plain", body: "Cartografia indisponível no teste local" }),
  );
});
test("mapa territorial permite calor, detalhes e filtros sem depender dos tiles", async ({ page }) => {
  await page.goto("/plataforma/site");
  await page.getByRole("button", { name: "Abrir mapa territorial", exact: true }).click();
  const mapa = page.getByRole("region", { name: "Mapa de calor de Tangará da Serra", exact: true });
  await expect(mapa).toBeVisible();
  await expect(mapa.locator("canvas.mapa-site-calor")).toHaveCount(1);
  await expect(mapa.locator('a[href="/licencas/leaflet-BSD-2-Clause.txt"]')).toBeVisible();
  const planos = await mapa.locator("canvas.mapa-site-calor").evaluate((el) => {
    const calor = el.closest(".leaflet-pane"),
      tiles = el.closest(".leaflet-container")!.querySelector(".leaflet-tile-pane");
    return {
      mesmaRaiz: !!calor && calor.parentElement === tiles?.parentElement,
      calor: calor ? Number(getComputedStyle(calor).zIndex) : 0,
      base: tiles ? Number(getComputedStyle(tiles).zIndex) : 0,
    };
  });
  await page.getByRole("button", { name: "Limites de bairros · IBGE 2022", exact: true }).click();
  await expect(mapa.locator(".leaflet-bairrosReferencia-pane path")).toHaveCount(28);
  await expect
    .poll(() => mapa.locator(".leaflet-bairrosReferencia-pane svg").evaluate((el) => el.getBoundingClientRect().width))
    .toBeGreaterThan(100);
  expect(planos.mesmaRaiz).toBe(true);
  expect(planos.calor).toBeGreaterThan(planos.base);

  await expect(page.getByText(/A cartografia não carregou por completo/)).toBeVisible();
  const bairros = page.getByRole("region", { name: "Bairros do mapa", exact: true });
  await bairros
    .getByRole("button")
    .filter({ hasText: /^Centro/ })
    .click();
  const detalhe = page.getByRole("region", { name: "Detalhes do bairro", exact: true });
  await expect(detalhe.getByRole("heading", { name: "Centro", exact: true })).toBeVisible();
  await expect(detalhe.getByRole("link", { name: "Abrir acervo do bairro", exact: true })).toHaveAttribute(
    "href",
    /Centro/,
  );
  await page.getByRole("button", { name: "Interesse por bairro", exact: true }).click();
  await expect(page.getByRole("button", { name: "Interesse por bairro", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(() =>
      mapa.locator("canvas.mapa-site-calor").evaluate((el) => {
        const c = el as HTMLCanvasElement;
        const pixels = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        return pixels.some((v, n) => n % 4 === 3 && v > 0);
      }),
    )
    .toBe(true);
  await expect(detalhe.getByText(/até R.*1,00/)).toBeVisible();
  await page.getByRole("button", { name: "Oferta atual", exact: true }).click();
  await page.getByRole("button", { name: "Aproximar mapa", exact: true }).click();
  await page.getByRole("button", { name: "Enquadrar dados", exact: true }).click();
  await page.getByRole("button", { name: "Mover mapa com toque", exact: true }).click();
  await expect(page.getByRole("button", { name: "Liberar rolagem da página", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Liberar rolagem da página", exact: true }).click();
  await page.getByRole("combobox", { name: "Finalidade do mapa", exact: true }).selectOption("aluguel");
  await page.getByRole("combobox", { name: "Tipo de imóvel no mapa", exact: true }).selectOption("apartamento");
  await page.getByLabel("Buscar bairro no mapa", { exact: true }).fill("bairro inexistente");
  await expect(bairros.getByText("Nenhum bairro atende a estes filtros.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});

test("indicadores territoriais combinam tipos, período, faixas e flags no tablet e celular", async ({
  page,
}, testInfo) => {
  await page.goto("/plataforma/site");
  await page.getByRole("button", { name: "Abrir mapa territorial", exact: true }).click();
  const painel = page.getByRole("region", { name: "Análise territorial do site", exact: true });
  await expect(painel.getByRole("region", { name: "Indicadores do recorte territorial" })).toBeVisible();
  await painel.getByText("Combinar vários tipos de imóveis", { exact: false }).click();
  await painel.getByRole("checkbox", { name: "Casa", exact: true }).check();
  await painel.getByRole("checkbox", { name: "Terreno", exact: true }).check();
  await expect(painel.getByRole("checkbox", { name: "Casa", exact: true })).toBeChecked();
  await expect(painel.getByRole("checkbox", { name: "Terreno", exact: true })).toBeChecked();
  await painel.getByText("Período, preço e características", { exact: true }).click();
  await painel.getByRole("combobox", { name: "Período do mapa", exact: true }).selectOption("90");
  await painel.getByLabel("Preço mínimo anunciado (R$)", { exact: true }).fill("100");
  await painel.getByRole("button", { name: "Aplicar período e faixa", exact: true }).click();
  await expect(painel.getByRole("alert")).toHaveText("Selecione venda ou locação para filtrar por preço.");
  await painel.getByRole("combobox", { name: "Finalidade do mapa", exact: true }).selectOption("venda");
  await painel.getByLabel("Preço máximo anunciado (R$)", { exact: true }).fill("2000000");
  await painel.getByLabel("Quartos mínimos", { exact: true }).fill("1");
  await painel.getByRole("button", { name: "Aplicar período e faixa", exact: true }).click();
  await expect(painel.getByRole("alert")).toHaveCount(0);
  await painel.getByRole("checkbox", { name: "Calor", exact: true }).uncheck();
  await painel.getByRole("checkbox", { name: "Oferta · pontos verdes", exact: true }).uncheck();
  await painel.getByRole("checkbox", { name: "Demanda · círculos laranja", exact: true }).uncheck();
  await expect(painel.getByRole("checkbox", { name: "Calor", exact: true })).not.toBeChecked();
  await expect
    .poll(() =>
      painel.locator("canvas.mapa-site-calor").evaluate((el) => {
        const c = el as HTMLCanvasElement;
        return c
          .getContext("2d")!
          .getImageData(0, 0, c.width, c.height)
          .data.some((v, n) => n % 4 === 3 && v > 0);
      }),
    )
    .toBe(false);
  await painel.getByText("Comparar tipos de imóveis e resultados comerciais", { exact: true }).click();
  await expect(painel.getByText(/Vendas confirmadas são contratos próprios/)).toBeVisible();
  await painel.getByRole("button", { name: "Ordenar tipos por vendas confirmadas", exact: true }).click();
  await expect(painel.getByRole("button", { name: "Ordenar tipos por oferta", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await painel.getByRole("combobox", { name: "Ordenar bairros por", exact: true }).selectOption("ofertas");
  await painel.getByRole("button", { name: "Limpar período e faixa", exact: true }).click();
  const hoje = new Date().toISOString().slice(0, 10);
  await painel.getByLabel("Data inicial (UTC)", { exact: true }).fill(hoje);
  await painel.getByLabel("Data final (UTC)", { exact: true }).fill(hoje);
  await painel.getByRole("button", { name: "Aplicar período e faixa", exact: true }).click();
  await expect(painel.getByRole("alert")).toHaveCount(0);
  await expect(painel.getByText(/Período aplicado \(UTC\)/)).toBeVisible();
  await painel.locator(".mapa-site-indicadores").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `/private/tmp/mapa-indicadores-${testInfo.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
