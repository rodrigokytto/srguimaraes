import { expect, test } from "@playwright/test";

test.afterEach(async ({ page }) => {
  if (!page.isClosed()) await page.unrouteAll({ behavior: "wait" });
});

test("Mercado vazio não recorre ao catálogo alternativo nem inventa ofertas", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok(), `Login de teste: ${login.status()} ${await login.text()}`).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  await page.route(
    (url) => url.pathname.includes("/trpc/"),
    async (route) => {
      const paths = decodeURIComponent(new URL(route.request().url()).pathname).split("/trpc/")[1]!.split(",");
      const response = await route.fetch();
      if (!paths.some((p) => p === "imobiliaria.admin.imoveis.listar" || p === "leiloes.mercado.consultar"))
        return route.fulfill({ response });
      const body = await response.json();
      for (const [i, path] of paths.entries()) {
        const item = Array.isArray(body) ? body[i] : body;
        if (path === "imobiliaria.admin.imoveis.listar") item.result.data = [];
        if (path === "leiloes.mercado.consultar")
          item.result.data = { ...item.result.data, anuncios: [], analises: [] };
      }
      await route.fulfill({ response, json: body });
    },
  );
  await page.goto("/plataforma/mercado-regiao");
  await expect(page.getByText("Sem ofertas confirmadas na consulta atual.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver Imóvel/i })).toHaveCount(0);
  await expect(page.getByText(/~287|~348|ofertas auditadas/)).toHaveCount(0);
  await page.getByRole("button", { name: "Anúncios para conferir", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Anúncios para revisão comercial" })).toBeVisible();
  await expect(page.getByText(/15 dias sem giro|Proprietários frustrados|Sem Giro na Concorrência/)).toHaveCount(0);
  await page.getByRole("button", { name: "Sentinela · comparação da amostra", exact: true }).click();
  await expect(page.getByText("0 fontes", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Conferir fontes e coleta" })).toBeVisible();
  await expect(page.getByText(/SLA de 100%|Monitoramento Contínuo Ativo|16 Imobiliárias/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Executar Varredura Agora" })).toHaveCount(0);
  await page.goto("/plataforma/mercado-regiao/detalhe?bairro=Bairro%20Inexistente%20de%20Teste");
  await expect(page.getByText("Sem ofertas confirmadas para este bairro.")).toBeVisible();
  await expect(page.getByText(/R\$ 5\.041|R\$ 4\.820|R\$ 2\.500/)).toHaveCount(0);
});
