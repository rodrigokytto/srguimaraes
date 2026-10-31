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
