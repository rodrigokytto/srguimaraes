import { expect, test } from "@playwright/test";

test("empresas de TGA: coleta explícita, filtros, grafo e exclusão sem criar pessoa", async ({
  page,
  request,
  baseURL,
}) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente instalação local isolada.");
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBeTruthy();
  const sessao = await resposta.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await request.post("/trpc/integracoes.coletas.alterar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: { site: "guimaraes", id: "empresas_tga", habilitado: false, confirmado: true },
  });
  await page.goto("/plataforma/integracoes#prospeccao");
  const painel = page.locator("#prospeccao");
  await expect(painel.getByText(/estabelecimentos salvos/)).toBeVisible();
  const consultaExcluidas = page.waitForResponse((r) => r.url().includes("integracoes.prospeccao.consultar") && r.ok());
  await painel.getByLabel("Mostrar excluídas da prospecção").check();
  const respostaExcluidas = await (await consultaExcluidas).json();
  if (JSON.stringify(respostaExcluidas).includes('"suprimida":true')) {
    await expect(painel.getByRole("button", { name: "Reconsiderar prospecção" })).toBeVisible();
    await painel.getByRole("button", { name: "Reconsiderar prospecção" }).click();
    await painel.getByLabel("Motivo", { exact: true }).fill("Reiniciar homologação fictícia isolada.");
    await painel.getByRole("button", { name: "Confirmar decisão" }).click();
    await expect(painel.getByRole("status")).toContainText("Decisão registrada");
  }
  await painel.getByLabel("Mostrar excluídas da prospecção").uncheck();
  await painel.getByRole("button", { name: "Continuar coleta", exact: true }).click();
  await expect(painel.getByRole("alert")).toContainText("Habilite");
  const token = sessao.token;
  const habilitar = await request.post("/trpc/integracoes.coletas.alterar", {
    headers: { authorization: `Bearer ${token}` },
    data: { site: "guimaraes", id: "empresas_tga", habilitado: true, confirmado: true },
  });
  expect(habilitar.ok()).toBeTruthy();
  await painel.getByRole("button", { name: "Continuar coleta", exact: true }).click();
  await expect(painel.getByRole("heading", { name: "Empresa Fictícia de Prospecção LTDA" })).toBeVisible();
  await expect(painel).not.toContainText("descartar");
  await expect(painel).toContainText("Paginação da fonte concluída");
  await painel.getByRole("button", { name: "Atualizar grafo" }).click();
  await expect(painel.getByRole("status")).toContainText("projetados no grafo");
  await painel.getByRole("button", { name: "Não prospectar", exact: true }).click();
  await painel.getByLabel("Motivo", { exact: true }).fill("Homologação fictícia: não realizar contato.");
  await painel.getByRole("button", { name: "Confirmar decisão" }).click();
  await expect(painel.getByRole("heading", { name: "Empresa Fictícia de Prospecção LTDA" })).toHaveCount(0);
  await painel.getByLabel("Mostrar excluídas da prospecção").check();
  await expect(painel.getByRole("heading", { name: "Empresa Fictícia de Prospecção LTDA" })).toBeVisible();
  await painel.getByRole("button", { name: "Continuar coleta", exact: true }).click();
  await expect(painel.getByRole("button", { name: "Reconsiderar prospecção" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
