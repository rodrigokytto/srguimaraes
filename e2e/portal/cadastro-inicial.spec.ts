import { expect, test } from "@playwright/test";

test("cadastro inicial importa sem duplicar, mantém pendência e navega pelo grafo", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.goto("/plataforma/cliente-360");
  // O menu modular também lista "Cadastro inicial"; aqui vale o atalho dentro do Cliente 360.
  await page.locator("#conteudo-plataforma").getByRole("link", { name: "Cadastro inicial", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Cadastro inicial", exact: true })).toBeVisible();
  await page.getByText("Importar lote pesquisado", { exact: true }).click();
  const lote = [
    {
      idExterno: `e2e-ficticio-${info.project.name}`,
      nome: `Empresa fictícia E2E ${info.project.name}`,
      cidade: "Tangará da Serra",
      papelPesquisado: "locador",
      tipoEvidencia: "ato_preparatorio",
      evidencia: "Ato fictício prevê futura contratação; falta confirmar o contrato.",
      fonteUrl: "https://example.com/documento-ficticio",
      dataEvidencia: new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Cuiaba",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
      pendencias: ["Conferir contrato assinado"],
    },
  ];
  const upload = () =>
    page.getByLabel("Arquivo da pesquisa").setInputFiles({
      name: "pesquisa-ficticia.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(lote)),
    });
  await upload();
  await page.getByRole("button", { name: "Salvar cadastro inicial", exact: true }).click();
  await expect(page.getByRole("cell", { name: new RegExp(`Empresa fictícia E2E ${info.project.name}`) })).toBeVisible();
  await expect(page.getByText("Conferir contrato assinado", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Abrir evidência" })).toHaveCount(0);
  await expect(page.getByRole("columnheader", { name: "Evidência", exact: true })).toHaveCount(0);
  if (!(await page.getByRole("button", { name: "Salvar cadastro inicial", exact: true }).isVisible()))
    await page.getByText("Importar lote pesquisado", { exact: true }).click();
  await upload();
  await page.getByRole("button", { name: "Salvar cadastro inicial", exact: true }).click();
  await expect(page.getByRole("cell", { name: new RegExp(`Empresa fictícia E2E ${info.project.name}`) })).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Grafo dos cadastros", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Selecionar nó do grafo" })
    .selectOption({ label: `Empresa fictícia E2E ${info.project.name}` });
  await expect(
    page.getByRole("heading", { name: `Empresa fictícia E2E ${info.project.name}`, exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Tela cheia", exact: true })).toBeVisible();
  await expect(page.locator('a[href="https://example.com/documento-ficticio"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("cadastro-grafo.png"), fullPage: true });
  expect(erros).toEqual([]);
});
