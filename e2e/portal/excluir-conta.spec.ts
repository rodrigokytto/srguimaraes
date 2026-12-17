import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

/** App Store 5.1.1(v): quem ativa a conta no app precisa conseguir excluí-la no próprio app. */
test("cliente exclui a própria conta em Meu acesso e não consegue mais entrar", async ({ page, request }, info) => {
  const login = `exclusao-${randomUUID().slice(0, 8)}`;
  const senha = "Senha-cliente-ficticia-E2E";
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const equipe = (await resposta.json()).token;
  const convite = await request.post("/api/gestao-portal/clientes?site=guimaraes", {
    headers: { authorization: `Bearer ${equipe}`, "x-portal-request": "1" },
    data: { nome: "Cliente fictício exclusão", login, papel: "locatario" },
  });
  expect(convite.ok(), await convite.text()).toBeTruthy();
  const { codigo } = await convite.json();

  await page.goto("/cliente");
  await page.getByRole("button", { name: "Primeiro acesso ou código de recuperação" }).click();
  await page.getByLabel("Código de ativação").fill(codigo);
  await page.getByLabel("Crie sua senha").fill(senha);
  await page.getByRole("button", { name: "Ativar meu acesso", exact: true }).click();
  await page.getByLabel("Login", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Seu portal", exact: true })).toBeVisible();

  await page.goto("/cliente?aba=acesso");
  const area = page.locator(".portal-exclusao");
  await expect(area.getByRole("heading", { name: "Excluir minha conta" })).toBeVisible();
  await area.scrollIntoViewIfNeeded();
  await area.screenshot({ path: info.outputPath("excluir-conta.png") });
  await area.getByLabel("Senha atual").fill(senha);
  await area.getByLabel("Digite EXCLUIR para confirmar").fill("EXCLUIR");
  await area.getByRole("button", { name: "Excluir minha conta" }).click();
  await expect(page.getByText("Sua conta foi excluída.")).toBeVisible();

  await page.getByLabel("Login", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("Login ou senha incorretos.")).toBeVisible();
});
