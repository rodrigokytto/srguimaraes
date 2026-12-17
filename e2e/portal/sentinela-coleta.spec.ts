import { expect, test } from "@playwright/test";

test.afterEach(async ({ page }) => {
  if (!page.isClosed()) await page.unrouteAll({ behavior: "wait" });
});

test("Sentinela mostra evidências, pagina e aciona somente a coleta explícita", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  let coletas = 0;
  await page.route(
    (url) => url.pathname.includes("/trpc/"),
    async (route) => {
      const url = new URL(route.request().url()),
        paths = decodeURIComponent(url.pathname).split("/trpc/")[1]!.split(",");
      if (paths.includes("leiloes.mercado.coletar")) {
        coletas++;
        const resultado = { result: { data: {} } };
        return route.fulfill({ json: url.searchParams.get("batch") === "1" ? paths.map(() => resultado) : resultado });
      }
      const response = await route.fetch();
      if (!paths.includes("leiloes.mercado.sentinela")) return route.fulfill({ response });
      const body = await response.json(),
        inputs =
          route.request().method() === "POST"
            ? route.request().postDataJSON()
            : JSON.parse(url.searchParams.get("input") || "{}");
      for (const [i, path] of paths.entries())
        if (path === "leiloes.mercado.sentinela") {
          const bruto = url.searchParams.get("batch") === "1" ? inputs[String(i)] : inputs;
          const input = bruto?.json ?? bruto ?? {},
            pagina = input.pagina ?? 0;
          const alertas = Array.from({ length: 30 }, (_, n) => ({
            id: `teste-${n}`,
            tipo: "queda",
            anuncioId: `a-${n}`,
            titulo: `Oferta fictícia ${n}`,
            fonte: "teste",
            url: "https://example.invalid/imovel",
            cidade: "Tangará da Serra",
            bairro: "Centro",
            em: "2026-11-13T12:00:00Z",
            anteriorEm: "2026-11-12T12:00:00Z",
            anterior: 200000,
            atual: 180000,
            variacaoPct: -10,
          }));
          const filtrados = input.tipo && input.tipo !== "queda" ? [] : alertas;
          const item = Array.isArray(body) ? body[i] : body;
          item.result.data = {
            alertas: filtrados.slice(pagina * 25, (pagina + 1) * 25),
            total: filtrados.length,
            pagina,
            tamanhoPagina: 25,
            consultadoEm: "2026-11-13T13:00:00Z",
            fontes: [
              {
                id: "teste",
                nome: "Fonte fictícia de teste",
                modo: "coleta_diaria",
                habilitado: true,
                ultima: {
                  estado: "falha",
                  iniciadaEm: "2026-11-13T12:00:00Z",
                  detalhe: "Fonte indisponível; dados anteriores preservados.",
                },
              },
            ],
          };
        }
      return route.fulfill({ response, json: body });
    },
  );
  await page.goto("/plataforma/mercado-regiao");
  await page.getByRole("button", { name: "Sentinela · comparação da amostra", exact: true }).click();
  const painel = page.getByRole("region", { name: "Alertas da coleta real" });
  await expect(painel.getByText("Página 1 de 2")).toBeVisible();
  await expect(painel.getByRole("link", { name: "Abrir anúncio na fonte" })).toHaveCount(25);
  await expect(painel.getByText(/200.000,00/).first()).toContainText("180.000,00");
  await painel.getByText("Estado da coleta por fonte", { exact: true }).click();
  await expect(painel.getByText("Fonte indisponível; dados anteriores preservados.")).toBeVisible();
  expect(coletas).toBe(0);
  await painel.getByRole("button", { name: "Próxima", exact: true }).click();
  await expect(painel.getByRole("link", { name: "Abrir anúncio na fonte" })).toHaveCount(5);
  await painel.getByLabel("Tipo de alerta").selectOption("novo");
  await expect(painel.getByText("Nenhum alerta confirmado neste período e filtro.")).toBeVisible();
  await painel.getByRole("button", { name: "Executar coleta real", exact: true }).click();
  await expect(painel.getByRole("status").filter({ hasText: "Solicitação processada" })).toBeVisible();
  expect(coletas).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
});
