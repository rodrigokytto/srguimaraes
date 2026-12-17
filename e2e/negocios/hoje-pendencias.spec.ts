import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio mutável exclusivo do servidor local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
});
test("Hoje: evidencia, filtra, confere estoque e retorna sem pendência encerrada", async ({ page }, info) => {
  await page.goto("/plataforma");
  const fila = page.getByRole("region", { name: "Decisões para hoje" });
  await expect(fila.getByRole("button", { name: "Atualizar pendências", exact: true })).toBeEnabled();
  await fila.getByRole("button", { name: /^Disponibilidade/ }).click();
  const primeiro = fila.getByRole("listitem").first();
  await expect(primeiro).toBeVisible();
  const href = await primeiro.getByRole("link", { name: "Conferir disponibilidade" }).getAttribute("href");
  await primeiro.getByText("Por que aparece aqui?", { exact: true }).click();
  await expect(primeiro).toContainText("Edição do anúncio não confirma disponibilidade");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("hoje-pendencias.png") });
  await primeiro.getByRole("link", { name: "Conferir disponibilidade" }).click();
  await page.getByRole("button", { name: /^Conferir / }).click();
  const formulario = page.getByRole("form", { name: /^Conferir disponibilidade/ });
  await expect(formulario.getByRole("button", { name: "Salvar conferência" })).toBeDisabled();
  await formulario.getByRole("combobox", { name: "Origem da conferência" }).selectOption("vistoria_equipe");
  await formulario.getByRole("checkbox").check();
  await formulario.getByRole("button", { name: "Salvar conferência" }).click();
  await expect(page.getByRole("cell", { name: /Conferência recente/ })).toBeVisible();
  await page.getByRole("link", { name: "Voltar às decisões de hoje" }).click();
  await expect(fila.getByRole("button", { name: "Atualizar pendências", exact: true })).toBeEnabled();
  await fila.getByRole("button", { name: /^Disponibilidade/ }).click();
  await expect(fila.locator(`a[href="${href}"]`)).toHaveCount(0);
});
test("Hoje: falha parcial não apaga estoque nem apresenta fontes como zero", async ({ page }) => {
  await page.route(
    (url) => url.pathname.includes("integracoes.mercado.saude"),
    async (route) => {
      const resposta = await route.fetch();
      const corpo = await resposta.json();
      const caminhos = decodeURIComponent(new URL(route.request().url()).pathname).split("/trpc/")[1]!.split(",");
      expect(caminhos).toContain("integracoes.mercado.saude");
      for (const [indice, caminho] of caminhos.entries()) {
        if (caminho === "integracoes.mercado.saude")
          corpo[indice] = {
            error: {
              message: "Fonte indisponível no ensaio",
              code: -32603,
              data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
            },
          };
      }
      await route.fulfill({ response: resposta, json: corpo });
    },
  );
  await page.goto("/plataforma");
  const fila = page.getByRole("region", { name: "Decisões para hoje" });
  await expect(fila.getByRole("alert")).toContainText("Consulta parcial");
  await expect(fila.getByRole("button", { name: "Fontes (indisponível)", exact: true })).toBeVisible();
  await fila.getByRole("button", { name: /^Disponibilidade/ }).click();
  await expect(fila.getByRole("link", { name: "Conferir disponibilidade" }).first()).toBeVisible();
});

test("Hoje: dossiê abre no contexto e ações funcionam por teclado", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const { token } = await login.json();
  const ambiente = await request.get("/painel/ambiente", { headers: { authorization: `Bearer ${token}` } });
  test.skip(
    !(await ambiente.json()).modulos.includes("documentos"),
    "Runner sem módulo Documentos; jornada completa na configuração Hoje.",
  );
  await page.goto("/plataforma");
  const fila = page.getByRole("region", { name: "Decisões para hoje" });
  const botao = fila.getByRole("button", { name: /^Documentos/ });
  await expect(botao).not.toContainText("indisponível");
  await expect(fila.getByRole("button", { name: "Atualizar pendências", exact: true })).toBeEnabled();
  await botao.focus();
  await page.keyboard.press("Enter");
  await expect(botao).toHaveAttribute("aria-pressed", "true");
  const link = fila.getByRole("link", { name: "Revisar dossiê" }).first();
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/documentos\?dossie=/);
  await expect(page.locator("#titulo-dossie")).toBeVisible();
});

test("Hoje: fonte abre diagnóstico específico sem rodar a rotina", async ({ page }) => {
  await page.goto("/plataforma");
  const fila = page.getByRole("region", { name: "Decisões para hoje" });
  await expect(fila.getByRole("button", { name: "Atualizar pendências", exact: true })).toBeEnabled();
  await fila.getByRole("button", { name: /^Fontes/ }).click();
  await fila.getByRole("link", { name: "Revisar saúde da fonte" }).first().click();
  await expect(page.getByRole("heading", { name: /^Conferência da Fonte:/ })).toBeVisible();
  const fonte = new URL(page.url()).searchParams.get("fonte");
  expect(fonte).toBeTruthy();
  await page.getByRole("link", { name: "Abrir Diagnóstico em TI & Integrações" }).click();
  await expect(page).toHaveURL(/integracoes\?fonte=.+#saude-fontes/);
  const saude = page.getByRole("region", { name: "Saúde das fontes" });
  await expect(saude.getByRole("heading", { name: "Saúde e Diagnóstico das Fontes de Mercado" })).toBeVisible();
  await expect(saude.getByPlaceholder("Buscar fonte ou conector…")).toHaveValue(fonte!);
  await expect(saude.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Rodar a rotina agora" })).toHaveCount(0);
});
