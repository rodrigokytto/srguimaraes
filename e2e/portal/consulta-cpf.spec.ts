import { expect, test } from "@playwright/test";

test("consulta interna envia CPF no corpo da requisição e vincula o cadastro às revisões", async ({
  page,
  request,
}) => {
  const acesso = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(acesso.ok()).toBeTruthy();
  const sessao = await acesso.json();
  await page.addInitScript(({ token, expiraEm }) => {
    sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm }));
  }, sessao);
  const cpf = "10987654357";
  let consultas = 0;
  await page.route("**/trpc/pessoas.clientes.consultarCpf?*", async (route) => {
    consultas++;
    expect(route.request().method()).toBe("POST");
    expect(route.request().url()).not.toContain(cpf);
    expect(route.request().postDataJSON()["0"].cpf).toBe(cpf);
    await route.fulfill({
      json: [
        {
          result: {
            data: {
              estado: "encontrado",
              id: "ficha-ficticia",
              nome: "Cadastro fictício ativo",
              nascimento: null,
              atualizadoEm: "2026-01-01T00:00:00Z",
              origens: [{ registroId: "origem-ficticia", empresa: "Casa Nova", sistema: "crm", verificada: false }],
            },
          },
        },
      ],
    });
  });

  await page.goto("/plataforma/consulta-cpf");
  const consulta = page.getByRole("region", { name: "Busca por CPF" });
  await consulta.getByLabel("CPF", { exact: true }).fill("00000000000");
  await consulta.getByRole("button", { name: "Consultar Cliente 360" }).click();
  await expect(page.getByText("Confira os 11 dígitos do CPF.")).toBeVisible();
  expect(consultas).toBe(0);
  await consulta.getByLabel("CPF", { exact: true }).fill(cpf);
  await consulta.getByRole("button", { name: "Consultar Cliente 360" }).click();
  await expect(page.getByRole("link", { name: "Abrir ficha e revisões no Cliente 360" })).toHaveAttribute(
    "href",
    "/plataforma/cliente-360/ficha-ficticia?aba=revisoes",
  );
  await expect(page.getByRole("heading", { name: "Cadastro fictício ativo" })).toBeVisible();
  expect(consultas).toBe(1);
});
