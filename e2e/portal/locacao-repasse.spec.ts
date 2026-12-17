import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("simulação locatícia divide centavos entre dois proprietários sem pagamento", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente teste local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  const pessoas: { nome: string; id: string }[] = [];
  for (let i = 0; i < 2; i++) {
    const nome = `Locador fictício ${randomUUID().slice(0, 8)}`;
    await page.goto("/plataforma/cliente-360");
    await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
    await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
    await page.getByLabel("E-mail do cliente", { exact: true }).fill(`locador-${randomUUID()}@example.invalid`);
    await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
    await expect(page).toHaveURL(/cliente-360\/[0-9a-f-]{36}$/);
    pessoas.push({ nome, id: page.url().split("/").at(-1)! });
  }
  await page.goto("/plataforma/portal-clientes");
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  const cadastro = page.getByRole("region", { name: "Cadastro locatício integrado" });
  await cadastro.getByRole("button", { name: "Novo rascunho de locação" }).click();
  await cadastro.getByLabel("Referência da locação", { exact: true }).fill("Simulação fictícia");
  for (let i = 0; i < 2; i++) {
    await cadastro.getByRole("button", { name: "Adicionar parte", exact: true }).click();
    await cadastro.getByLabel(`Buscar pessoa da parte ${i + 1} por nome`, { exact: true }).fill(pessoas[i]!.nome);
    const select = cadastro.getByLabel(`Pessoa da parte ${i + 1}`, { exact: true });
    await expect(select.locator(`option[value="${pessoas[i]!.id}"]`)).toHaveCount(1);
    await select.selectOption(pessoas[i]!.id);
    await cadastro.getByRole("combobox", { name: `Papel da parte ${i + 1}`, exact: true }).selectOption("locador");
    await cadastro.getByLabel("Participação no repasse (%)", { exact: true }).nth(i).fill("50");
  }
  await cadastro.getByText("Reajuste, garantia e administração", { exact: true }).click();
  await cadastro
    .getByRole("combobox", { name: "Tipo da taxa de administração", exact: true })
    .selectOption("percentual");
  await cadastro.getByLabel("Taxa (percentual ou R$, conforme tipo)", { exact: true }).fill("10");
  await cadastro.getByRole("button", { name: "Salvar rascunho de locação" }).click();
  await expect(cadastro.getByText("Rascunho salvo · revisão 1")).toBeVisible();
  await cadastro.getByText("Simular divisão do repasse", { exact: true }).click();
  await cadastro.getByLabel("Recebimento hipotético (R$)", { exact: true }).fill("100,01");
  await cadastro.getByRole("button", { name: "Conferir divisão", exact: true }).click();
  const resultado = cadastro.getByRole("region", { name: "Resultado da simulação de repasse" });
  await expect(resultado).toContainText("90,01");
  await expect(resultado).toContainText("45,01");
  await expect(resultado).toContainText("45,00");
  await expect(resultado).toContainText("nem autoriza pagamento");
  await resultado.screenshot({ path: `/tmp/repasse-resultado-${info.project.name}.png` });
  await cadastro.getByLabel("Despesas hipotéticas (R$)", { exact: true }).fill("1000,00");
  await expect(resultado).toHaveCount(0);
  await cadastro.getByRole("button", { name: "Conferir divisão", exact: true }).click();
  await expect(cadastro.getByRole("alert")).toContainText("Deduções superiores");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `/tmp/repasse-${info.project.name}.png`, fullPage: true });
});
