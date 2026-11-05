import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("apoio à venda registra e retira declaração sem mostrar procedência técnica", async ({ page, request }, info) => {
  test.setTimeout(60_000);
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const empresaId = randomUUID();
  const criado = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId,
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária fictícia de atendimento",
      sistema: "uisa_gt",
      idExterno: randomUUID(),
      nome: `Pessoa fictícia apoio ${info.project.name}`,
    },
  });
  expect(criado.ok()).toBe(true);
  const pessoaId = (await criado.json()).result.data.pessoaId;
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto(`/plataforma/cliente-360/${pessoaId}`);
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  await page.getByRole("button", { name: "Conferir complemento do perfil", exact: true }).click();
  const painel = page.getByRole("region", { name: "Conferência de complemento do perfil" });
  await expect(painel.getByRole("heading", { name: "Apoio à venda", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(painel).not.toContainText(/UISA|uisa_gt|BrasilAPI|Receita Federal|código IBGE/);
  const texto = "Quer casa térrea com jardim para os cachorros";
  await painel.getByLabel("O que ele contou").fill(texto);
  await painel.getByRole("button", { name: "Registrar preferência", exact: true }).click();
  await expect(painel.getByText(texto, { exact: false })).toBeVisible({ timeout: 20_000 });
  await painel.getByRole("button", { name: "Retirar", exact: true }).click();
  await expect(painel.getByText(texto, { exact: false })).toHaveCount(0, { timeout: 20_000 });
  await expect(painel.getByText("Nenhuma preferência registrada.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await painel.screenshot({ path: info.outputPath("apoio-venda.png") });
});
