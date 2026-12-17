import { expect, test } from "@playwright/test";

test("agenda real cria, reabre, edita e cancela mantendo histórico", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  // Exercita indisponibilidade financeira tanto no servidor em memória quanto no PostgreSQL local.
  await page.route("**/api/gestao-portal/resumo?*", async (route) => {
    const resposta = await route.fetch();
    await route.fulfill({ response: resposta, json: { ...(await resposta.json()), persistente: false } });
  });
  await page.goto("/plataforma/agenda");
  await expect(page.getByRole("heading", { name: "Agenda da equipe", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Demonstração de calendário" })).toHaveCount(0);
  await page.getByRole("button", { name: "Novo compromisso", exact: true }).click();
  const modal = page.getByRole("dialog");
  const dia = test.info().project.name.includes("celular") ? "2027-03-21" : "2027-03-20";
  const titulo = `Visita fictícia E2E ${Date.now()}`;
  await modal.getByLabel("Título", { exact: true }).fill(titulo);
  await modal.getByLabel("Início", { exact: true }).fill(`${dia}T09:00`);
  await modal.getByLabel("Fim", { exact: true }).fill(`${dia}T10:00`);
  await modal.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(modal.getByRole("status").filter({ hasText: "Compromisso salvo." })).toHaveText("Compromisso salvo.");
  await modal.getByRole("button", { name: "Fechar compromisso" }).click();
  await page.reload();
  await page
    .getByRole("button")
    .filter({ has: page.getByText(titulo, { exact: true }) })
    .click();
  await expect(modal.getByLabel("Título", { exact: true })).toHaveValue(titulo);
  await modal.getByLabel("Informações e próximos passos").fill("Informação fictícia acrescentada após reabrir.");
  await modal.getByLabel("Status", { exact: true }).selectOption("cancelado");
  await modal.getByLabel("Motivo do cancelamento").fill("Cancelamento fictício para validar histórico.");
  await modal.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(modal.getByRole("status").filter({ hasText: "Compromisso salvo." })).toHaveText("Compromisso salvo.");
  await modal.getByText("Histórico · 2 alterações", { exact: true }).click();
  await expect(modal.getByText(/versão 2/)).toBeVisible();
  const largura = await page.evaluate(() => ({ viewport: innerWidth, pagina: document.documentElement.scrollWidth }));
  expect(largura.pagina).toBeLessThanOrEqual(largura.viewport);
  await modal.getByText("Pagamento e cobrança", { exact: true }).click();
  await modal.getByRole("button", { name: "Pagar fornecedor ou funcionário" }).click();
  await expect(modal.getByText("O financeiro persistente desta empresa não está disponível neste site.")).toBeVisible();
  await expect(modal.getByRole("button", { name: "Abrir Automação & Demonstração Offline" })).toHaveCount(0);
  await modal.getByRole("button", { name: "Voltar ao compromisso" }).click();
  await page.screenshot({ path: test.info().outputPath("agenda-compromisso.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await expect(modal).not.toBeVisible();
});
