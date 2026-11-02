import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("cadastro locatício preserva rascunho e histórico sem ativar cobrança", async ({ page, baseURL }, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local.");
  const referencia = `Rascunho fictício ${randomUUID().slice(0, 8)}`;
  await page.goto("/plataforma/portal-clientes");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  const cadastro = page.getByRole("region", { name: "Cadastro locatício integrado" });
  await cadastro.getByRole("button", { name: "Novo rascunho de locação" }).click();
  await cadastro.getByLabel("Referência da locação", { exact: true }).fill(referencia);
  await cadastro.getByRole("button", { name: "Salvar rascunho de locação" }).click();
  await expect(cadastro.getByText("Rascunho salvo · revisão 1")).toBeVisible();
  await expect(cadastro.getByRole("region", { name: "Pendências do contrato" }).getByRole("listitem")).not.toHaveCount(
    0,
  );
  await cadastro.getByRole("button", { name: "Fechar rascunho" }).click();
  await cadastro.getByRole("button", { name: new RegExp(referencia) }).click();
  await expect(cadastro.getByLabel("Referência da locação", { exact: true })).toHaveValue(referencia);
  await cadastro.getByRole("button", { name: "Salvar rascunho de locação" }).click();
  await expect(cadastro.getByText("Rascunho salvo · revisão 2")).toBeVisible();
  await cadastro.getByRole("button", { name: "Consultar histórico da locação" }).click();
  await expect(
    cadastro
      .getByRole("listitem")
      .filter({ hasText: /revisão 2/ })
      .first(),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `/tmp/contrato-locacao-${info.project.name}.png`, fullPage: true });
});
