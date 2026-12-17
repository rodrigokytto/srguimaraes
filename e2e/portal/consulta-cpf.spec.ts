import { expect, test } from "@playwright/test";

test("consulta interna envia CPF no corpo da requisição e lista apenas cadastros ativos", async ({ page, request }) => {
  const acesso = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(acesso.ok()).toBeTruthy();
  const sessao = await acesso.json();
  await page.addInitScript(({ token, expiraEm }) => {
    sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm }));
  }, sessao);
  const cpf = "10987654357";
  let consultas = 0;
  await page.route("**/trpc/pessoas.clientes.pesquisar?*", async (route) => {
    consultas++;
    expect(route.request().method()).toBe("POST");
    expect(route.request().url()).not.toContain(cpf);
    expect(route.request().postDataJSON()["0"].termo).toBe(cpf);
    await route.fulfill({
      json: [
        {
          result: {
            data: [
              { id: "ficha-ficticia", nome: "Cadastro fictício ativo", tipo: "PF", status: "ativa" },
              { id: "cadastro-excluido", nome: "Cadastro excluído", tipo: "PF", status: "anonimizada" },
            ],
          },
        },
      ],
    });
  });

  await page.goto("/plataforma/consulta-cpf");
  const consulta = page.getByRole("form", { name: "Consultar CPF no Cliente 360" });
  await consulta.getByLabel("CPF", { exact: true }).fill("00000000000");
  await consulta.getByRole("button", { name: "Consultar CPF" }).click();
  await expect(page.getByText("Confira os onze dígitos do CPF.")).toBeVisible();
  expect(consultas).toBe(0);
  await consulta.getByLabel("CPF", { exact: true }).fill(cpf);
  await consulta.getByRole("button", { name: "Consultar CPF" }).click();
  await expect(page.getByRole("link", { name: "Cadastro fictício ativo" })).toHaveAttribute(
    "href",
    "/plataforma/cliente-360/ficha-ficticia",
  );
  await expect(page.getByText("Cadastro excluído")).toHaveCount(0);
  expect(consultas).toBe(1);
});
