import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("locação prevê mensalidades e confirma sem duplicar nem emitir boleto", async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost")
    throw Error("Teste sintético exclusivo do ambiente local.");
  const chave = randomUUID().slice(0, 8);
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const headers = { authorization: `Bearer ${(await login.json()).token}`, "x-portal-request": "1" };
  async function admin(caminho: string, data: unknown) {
    const r = await request.post(`/api/gestao-portal${caminho}?site=guimaraes`, { headers, data });
    expect(r.ok(), await r.text()).toBeTruthy();
    return r.json();
  }
  const { cliente } = await admin("/clientes", {
    nome: `Locatário fictício ${chave}`,
    login: `rec-${chave}`,
    papel: "locatario",
  });
  const contrato = await admin("/contratos", {
    clienteId: cliente.id,
    referencia: `LOC-${chave}`,
    titulo: "Contrato fictício recorrente",
    inicio: "2026-01-01",
    fim: "2027-12-31",
    texto: "Condições fictícias para teste local de cobrança recorrente.",
  });
  await admin(`/contratos/${contrato.id}/confirmar`, {
    revisao: 1,
    data: "2026-01-01",
    evidencia: "Conferência fictícia no ambiente de testes.",
  });
  await page.goto("/plataforma/portal-clientes");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: "Cobranças", exact: true }).click();
  await page.getByLabel("Contrato de locação conferido", { exact: true }).selectOption(contrato.id);
  await page.getByLabel("Primeira competência (AAAA-MM)", { exact: true }).fill("2026-01");
  await page.getByLabel("Quantidade de meses", { exact: true }).fill("3");
  await page.getByLabel("Dia de vencimento", { exact: true }).fill("31");
  await page.getByLabel("Aluguel mensal (R$)", { exact: true }).fill("1000,00");
  await page.getByRole("button", { name: "Conferir mensalidades", exact: true }).click();
  const previa = page.getByRole("region", { name: "Prévia das mensalidades" });
  await expect(previa.getByText(/2026-02 · 28\/02\/2026/)).toBeVisible();
  await expect(previa.getByRole("listitem")).toHaveCount(3);
  await page.screenshot({ path: `/tmp/locacao-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Alterar prévia", exact: true }).click();
  await expect(page.getByLabel("Quantidade de meses", { exact: true })).toHaveValue("3");
  await page.getByRole("button", { name: "Conferir mensalidades", exact: true }).click();
  const gravacao = page.waitForResponse((r) => r.url().includes("/locacao/gerar") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Confirmar cobranças internas", exact: true }).click();
  expect((await gravacao).ok()).toBeTruthy();
  await expect(page.getByRole("status").filter({ hasText: "Mensalidades registradas." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Saúde da locação" })).toContainText(
    "Sicredi/Sicoob: implementação e homologação pendentes",
  );
  await expect(page.getByRole("region", { name: "Saúde da locação" })).toContainText(
    "Falhas de webhook bancário: não monitoradas",
  );
  const repeticao = await admin("/locacao/gerar", {
    contratoId: contrato.id,
    revisaoContrato: 1,
    competenciaInicial: "2026-01",
    quantidade: 3,
    diaVencimento: 31,
    valorCentavos: 100000,
  });
  expect(repeticao).toHaveLength(3);
  const r = await request.get("/api/gestao-portal/resumo?site=guimaraes", { headers });
  const cobrancas = (await r.json()).cobrancas.filter((c: { contratoId: string }) => c.contratoId === contrato.id);
  expect(cobrancas).toHaveLength(3);
  expect(cobrancas.every((c: { externa?: unknown }) => !c.externa)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
