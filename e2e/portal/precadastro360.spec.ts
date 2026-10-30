import { expect, test } from "@playwright/test";

test("pré-cadastro próprio permite conferir e abrir a ficha sem duplicar clientes", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  const nome = `Interessado fictício ${info.project.name}`;
  await page.goto("/plataforma/cliente-360");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado" }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page
    .getByLabel("E-mail do cliente", { exact: true })
    .fill(`${"f".repeat(45)}-${info.project.name}@example.com`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await expect(page).toHaveURL(/cliente-360\/[a-f0-9-]{36}$/);
  const perfil = page.url();
  await page.goto("/plataforma/cliente-360/pre-cadastros");
  await expect(page.getByRole("heading", { name: "Pré-cadastro 360", exact: true })).toBeVisible();
  const cartao = page.getByRole("article").filter({ has: page.getByRole("heading", { name: nome, exact: true }) });
  await expect(cartao).toHaveCount(1);
  await expect(cartao).toContainText("crm_casanova");
  await expect(cartao).toContainText("Autorização de atendimento ausente ou revogada");
  await expect(cartao).toContainText("completar a ficha");
  await page.getByRole("button", { name: "Atualizar dados", exact: true }).click();
  await expect(cartao).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("precadastro360.png"), fullPage: true });
  await cartao.getByRole("link", { name: "Abrir perfil e ficha comercial" }).click();
  await expect(page).toHaveURL(perfil);
});
