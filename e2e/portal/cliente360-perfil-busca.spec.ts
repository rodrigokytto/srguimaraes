import { expect, test } from "@playwright/test";

test("perfil de busca: registra o que o cliente procura e mostra imóveis compatíveis do acervo", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId: "00000000-0000-4000-8000-00000000e2e2",
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária Fictícia E2E",
      sistema: "e2e-perfil",
      idExterno: info.project.name,
      nome: `Pessoa Fictícia Perfil ${info.project.name}`,
    },
  });
  expect(cadastro.ok()).toBe(true);
  const { pessoaId } = (await cadastro.json()).result.data;
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));

  await page.goto(`/plataforma/cliente-360/${pessoaId}?aba=busca`);
  await expect(page.getByRole("heading", { name: /O que o cliente procura/ })).toBeVisible();
  await expect(page.getByText("Perfil 0% completo")).toBeVisible();
  await expect(page.getByText("Que tipo de imóvel procura (casa, apartamento, terreno…)?")).toBeVisible();

  // Dado sensível na observação é recusado.
  await page.getByRole("checkbox", { name: "Casa", exact: true }).check();
  await page.getByLabel("Valor máximo (R$)").fill("2000000");
  await page.getByLabel("Quartos (mínimo)").fill("2");
  await page.getByRole("checkbox", { name: "Financiamento" }).check();
  await page.getByLabel(/Motivo da mudança/).fill("Está grávida e precisa de mais espaço");
  await page.getByRole("button", { name: "Salvar perfil de busca" }).click();
  await expect(page.getByRole("alert")).toContainText("Dado sensível");

  await page.getByLabel(/Motivo da mudança/).fill("Família cresceu e quer quintal");
  await page.getByLabel("Prazo").selectOption("ate_6_meses");
  await page.getByRole("button", { name: "Salvar perfil de busca" }).click();
  await expect(page.getByText(/Perfil \d+% completo/)).not.toHaveText("Perfil 0% completo");
  await expect(page.getByText("Família cresceu e quer quintal")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Imóveis compatíveis do acervo/ })).toBeVisible();
  await expect(page.locator(".pb360-imoveis > li").first()).toBeVisible();
  await expect(page.locator(".pb360-imoveis .c360p-score").first()).toHaveText(/\d+/);
  await page.screenshot({ path: info.outputPath("perfil-busca.png"), fullPage: true });

  // A pedido do titular, apaga todas as versões.
  await page.getByRole("button", { name: /Apagar a pedido do titular/ }).click();
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("1 versão(ões) apagada(s)");
  await expect(page.getByText("Perfil 0% completo")).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  expect(erros).toEqual([]);
});
