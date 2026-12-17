import { expect, test } from "@playwright/test";

test("pré-cadastro próprio permite conferir e abrir a ficha sem duplicar clientes", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  const nome = `Interessado fictício ${info.project.name}`;
  await page.goto("/plataforma/cliente-360/pre-cadastros");
  await expect(page.getByRole("heading", { name: "Sua fila de interessados" })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar cliente / interessado" }).click();
  await expect(page.getByText("Preencher com documento (opcional)", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar localização para este documento" })).not.toBeVisible();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page
    .getByLabel("E-mail do cliente", { exact: true })
    .fill(`${"f".repeat(45)}-${info.project.name}@example.com`);
  const autorizacao = page.getByRole("checkbox", { name: /Cliente autorizou contato/ });
  await autorizacao.check();
  await expect(autorizacao).toBeChecked();
  await autorizacao.uncheck();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await expect(page).toHaveURL(/cliente-360\/[a-f0-9-]{36}$/);
  const perfil = page.url();
  await page.goto("/plataforma/cliente-360/pre-cadastros");
  await expect(page.getByRole("heading", { name: "Pré-cadastro 360", exact: true })).toBeVisible();
  const cartao = page.getByRole("article").filter({ has: page.getByRole("heading", { name: nome, exact: true }) });
  await expect(cartao).toHaveCount(1);
  await expect(cartao).toContainText("Cadastro da equipe");
  await expect(cartao).toContainText("Autorização de atendimento ausente ou revogada");
  await expect(cartao).toContainText("Registrar objetivo e região na ficha");
  await page.getByLabel("Buscar nome nesta página", { exact: true }).fill("Nome fictício que não existe na fila");
  await expect(page.getByRole("heading", { name: "Nenhum interessado com estes filtros" })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page.getByLabel("Buscar nome nesta página", { exact: true })).toHaveValue("");
  await page.getByRole("combobox", { name: "Mostrar nesta página", exact: true }).selectOption("autorizacao");
  await expect(cartao).toBeVisible();
  await page.getByRole("region", { name: "Resumo desta página" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Atualizar dados", exact: true }).click();
  await expect(cartao).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("precadastro360.png"), fullPage: true });
  await cartao.getByRole("link", { name: "Abrir perfil e ficha comercial" }).click();
  await expect(page).toHaveURL(perfil);
});
