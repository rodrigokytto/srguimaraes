import { expect, test } from "@playwright/test";

test("atalhos de captação usam cadastro persistente sem pesquisar clientes automaticamente", async ({
  page,
  request,
}) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await resposta.json());
  const pesquisas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("pessoas.clientes.pesquisar")) pesquisas.push(r.url());
  });
  for (const caminho of [
    "/painel/captacao",

    "/plataforma/captacao",
  ]) {
    await page.goto(caminho);
    await expect(page).toHaveURL(/\/plataforma\/captacao$/);
    await expect(page.getByRole("heading", { name: "Captação pelo celular", exact: true })).toBeVisible();
    await expect(page.getByLabel("Buscar cliente pelo nome ou contato")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Buscar cliente", exact: true })).toBeDisabled();
  }
  expect(pesquisas).toHaveLength(0);
});
