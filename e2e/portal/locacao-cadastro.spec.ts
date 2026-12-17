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

test("alterações nas partes da locação exigem confirmação antes de descartar", async ({ page, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local.");
  await page.goto("/plataforma/portal-clientes");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  const cadastro = page.getByRole("region", { name: "Cadastro locatício integrado" });
  await cadastro.getByRole("button", { name: "Novo rascunho de locação" }).click();
  const formulario = cadastro.getByRole("form", { name: "Editar rascunho de locação" });
  await cadastro.getByRole("button", { name: "Adicionar parte", exact: true }).click();
  await expect(formulario).toHaveAttribute("data-alterado", "true");
  page.once("dialog", (dialog) => dialog.dismiss());
  await cadastro.getByRole("button", { name: "Fechar rascunho", exact: true }).click();
  await expect(cadastro.getByLabel("Pessoa da parte 1", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await cadastro.getByRole("button", { name: "Fechar rascunho", exact: true }).click();
  await expect(formulario).toHaveCount(0);
});

test("pesquisa e páginas tornam rascunhos antigos acessíveis", async ({ page, request, baseURL }, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const prefixo = `Pesquisa fictícia ${randomUUID().slice(0, 8)}`;
  const antiga = `${prefixo} 100% _ antiga`;
  for (let i = 0; i < 27; i++) {
    const r = await request.post("/trpc/portal.locacao.salvar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        site: "guimaraes",
        id: randomUUID(),
        revisao: 0,
        dados: { referencia: i === 0 ? antiga : `${prefixo} ${i}` },
      },
    });
    expect(r.ok()).toBe(true);
  }
  await page.goto("/plataforma/portal-clientes");
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  const cadastro = page.getByRole("region", { name: "Cadastro locatício integrado" });
  await cadastro.getByLabel("Pesquisar referência da locação", { exact: true }).fill(prefixo);
  await cadastro.getByRole("button", { name: "Pesquisar rascunhos", exact: true }).click();
  await expect(cadastro.getByRole("status")).toContainText("27 rascunhos encontrados · página 1 de 2");
  await cadastro.getByRole("button", { name: "Próxima página de rascunhos", exact: true }).click();
  await expect(cadastro.getByRole("status")).toContainText("página 2 de 2");
  await expect(cadastro.getByRole("button", { name: new RegExp(antiga) })).toBeVisible();
  await cadastro.getByLabel("Pesquisar referência da locação", { exact: true }).fill(antiga);
  await cadastro.getByRole("button", { name: "Pesquisar rascunhos", exact: true }).click();
  await expect(cadastro.getByRole("status")).toContainText("1 rascunho encontrado · página 1 de 1");
  await cadastro.getByRole("button", { name: new RegExp(antiga) }).click();
  await expect(cadastro.getByLabel("Referência da locação", { exact: true })).toHaveValue(antiga);
  await cadastro.getByRole("button", { name: "Fechar rascunho", exact: true }).click();
  await expect(cadastro.getByRole("button", { name: new RegExp(antiga) })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await cadastro.screenshot({ path: `/tmp/pesquisa-locacao-${info.project.name}.png` });
});
