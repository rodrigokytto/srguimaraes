import { expect, test } from "@playwright/test";

test("radar liga procura à oferta e ao território sem inventar pessoas", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.goto("/plataforma/demanda");
  await expect(page.getByRole("heading", { name: "Onde há procura e falta oferta?", exact: true })).toBeVisible();
  const registro = await request.post("/trpc/imobiliaria.publico.registrarBusca", {
    data: {
      site: "guimaraes",
      filtros: {
        tipos: ["casa"],
        precoMax: info.project.name.includes("celular") ? 450001 : 450000,
        cidade: "Tangará da Serra",
        bairros: ["Bairro fictício E2E"],
      },
    },
  });
  expect(registro.ok()).toBe(true);
  await page.getByRole("button", { name: "Atualizar leitura", exact: true }).click();
  await expect(page.getByRole("button", { name: "Investigar no grafo", exact: true }).first()).toBeVisible();
  await page.getByRole("combobox", { name: "Município", exact: true }).selectOption("Tangará da Serra");
  await page.getByRole("combobox", { name: "Janela de demanda", exact: true }).selectOption("7");
  await expect(page.getByRole("heading", { name: "Onde há procura e falta oferta?", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Grafo de demanda e território", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Demanda, oferta e contexto no mesmo grafo", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Buscar no grafo de demanda", { exact: true })).toBeVisible();
  await expect(page.getByText(/Novo Caged, alvarás/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("radar-demanda.png"), fullPage: true });
  await expect(page.getByRole("heading", { name: "Cobertura da concorrência", exact: true })).toBeVisible();
  await expect(page.getByText(/Preço anunciado não é preço de venda/)).toBeVisible();
  expect(erros).toEqual([]);
});
