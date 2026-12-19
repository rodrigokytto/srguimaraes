import { expect, test } from "@playwright/test";

// O menu lateral recolhido abre no hover; o ponteiro do Playwright nasce em (0,0), sobre a faixa.
async function afastarPonteiroDoMenu(page: import("@playwright/test").Page) {
  const vp = page.viewportSize();
  if (vp && vp.width >= 1024) await page.mouse.move(Math.round(vp.width * 0.7), Math.round(vp.height * 0.6));
}

test("assistente organiza tarefas ao salvar e preserva conclusão sem duplicar", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  await page.goto("/plataforma/cliente-360");
  await afastarPonteiroDoMenu(page);
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const empresa = page.getByRole("combobox", { name: "Empresa", exact: true });
  await expect(empresa.getByRole("option", { name: "Guimarães Construtora", exact: true })).toHaveCount(1);
  await empresa.selectOption({ label: "Guimarães Construtora" });
  await expect(empresa.locator("option:checked")).toHaveText("Guimarães Construtora");
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Cliente fictício assistente ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  const assistente = page.getByRole("region", { name: "Assistente do atendimento" });
  await expect(assistente).toBeVisible();
  await assistente.getByText("Rotina automática desta empresa · desativada", { exact: true }).click();
  await assistente.getByRole("button", { name: "Ativar rotina interna ao salvar fichas" }).click();
  await expect(assistente.getByText("Rotina automática desta empresa · ativada", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  const concluir = assistente.getByRole("button", {
    name: "Concluir tarefa: Confirmar os critérios que faltam na demanda",
    exact: true,
  });
  await expect(concluir).toBeVisible();
  const total = await assistente.getByRole("button", { name: /^Concluir tarefa:/ }).count();
  await assistente.getByRole("button", { name: "Organizar atendimento", exact: true }).click();
  await expect(assistente.getByRole("button", { name: /^Concluir tarefa:/ })).toHaveCount(total);
  await concluir.click();
  await expect(concluir).toHaveCount(0);
  await page.reload();
  await expect(assistente.getByText("Tarefas concluídas (1)", { exact: true })).toBeVisible();
  await assistente.getByText("Rotina automática desta empresa · ativada", { exact: true }).click();
  await assistente.getByRole("button", { name: "Desativar rotina interna", exact: true }).click();
  await expect(assistente.getByText("Rotina automática desta empresa · desativada", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("assistente-crm.png"), fullPage: true });
});
