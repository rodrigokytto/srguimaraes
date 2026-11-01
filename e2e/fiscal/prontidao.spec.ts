import { expect, test } from "@playwright/test";

test("prontidão distingue integração ausente e configuração pendente", async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio mutável somente local.");
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  const sessao = await r.json();
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto("/plataforma/fiscal");
  const painel = page.getByRole("region", { name: "Prontidão fiscal por documento" });
  await expect(painel).toBeVisible();
  await expect(painel).toContainText("NFC-e · Integração ainda não implementada");
  await expect(painel).toContainText("NFS-e · Configuração pendente");
  await painel.getByText("NFC-e · Integração ainda não implementada", { exact: true }).press("Enter");
  await expect(
    painel.getByText("Conferir certificado, credenciamento e CSC em canal seguro.", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  const cadastro = page.getByRole("region", { name: "Cadastro de implantação fiscal" });
  await cadastro.getByLabel("Código IBGE do município").fill("5107958");
  await cadastro.getByLabel("Regime declarado").selectOption("simples");
  const resposta = page.waitForResponse(
    (r) => r.url().includes("fiscal.implantacao.salvar") && r.request().method() === "POST",
  );
  await cadastro.getByRole("button", { name: "Salvar cadastro de implantação" }).click();
  const salva = await resposta;
  expect(salva.ok()).toBe(true);
  const payload = await salva.json();
  const revisao = (Array.isArray(payload) ? payload[0] : payload).result.data.revisao;
  await expect(cadastro).toContainText(`Revisão ${revisao}`);
  await page.reload();
  await expect(cadastro.getByLabel("Regime declarado")).toHaveValue("simples");
  await expect(cadastro.getByLabel("Certificado digital")).toHaveValue("nao_verificado");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
