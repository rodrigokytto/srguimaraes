import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

async function entrar(page: import("@playwright/test").Page, request: import("@playwright/test").APIRequestContext) {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma?locale=pt-BR");
  // O acesso começa pelo link principal e continua pelo menu.
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(page.locator("#menu-plataforma")).toBeAttached();
  if ((page.viewportSize()?.width ?? 1280) <= 760) {
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
  }
  await expect(page.getByRole("navigation", { name: "Menu da plataforma" })).toBeVisible();
  await page.getByRole("link", { name: "Mesa de crédito", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mesa de crédito", exact: true })).toBeVisible();
  return { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
}

test("inteligência: pré-análise mesmo sem dossiê, cenários e resultado invalidado ao editar", async ({
  page,
  request,
}, info) => {
  await entrar(page, request);
  const lab = page.getByRole("region", { name: "Laboratório de viabilidade", exact: true });
  const form = lab.getByRole("form", { name: "Analisar viabilidade", exact: true });
  await form.getByLabel("Taxa efetiva anual para análise (%)", { exact: true }).fill("0");
  await form.getByRole("button", { name: "Analisar viabilidade", exact: true }).click();
  await expect(lab.getByRole("heading", { name: "Análise calculada", exact: true })).toBeVisible();
  await expect(lab.locator(".credito-alternativa")).toHaveCount(2);
  await expect(lab.locator(".credito-alternativa").first()).toContainText("666,67");
  await expect(lab.getByRole("table").getByRole("row")).toHaveCount(4);
  await expect(lab.getByRole("rowheader", { name: "Renda 20% menor" })).toBeVisible();
  await form.getByLabel("Renda comprovável para análise (R$)").fill("5000");
  await expect(lab.getByRole("heading", { name: "Análise calculada", exact: true })).toHaveCount(0);
  await form.getByLabel("Taxa efetiva anual para análise (%)").fill("10");
  await form.getByRole("button", { name: "Analisar viabilidade", exact: true }).click();
  await expect(lab.getByText("Precisa de ajuste na premissa")).toHaveCount(2);
  await expect(lab.getByText(/seria necessária entrada adicional/)).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("inteligencia-credito.png"), fullPage: true });
});

test("inteligência: dados canônicos e plano documental vinculados sem alterar dossiê", async ({ page, request }) => {
  const headers = await entrar(page, request),
    chave = randomUUID().slice(0, 8);
  const c = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers,
    data: { nome: "Cliente fictício inteligência", login: `inteligencia-${chave}`, papel: "comprador" },
  });
  expect(c.ok()).toBeTruthy();
  const cliente = (await c.json()).cliente;
  const criado = await request.post("/api/gestao-portal/credito?site=casanova", {
    headers,
    data: {
      clienteId: cliente.id,
      produto: "imobiliario",
      referencia: `Análise fictícia ${chave}`,
      responsavel: "Equipe fictícia",
      prazo: "2026-01-01",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 100000,
      limiteComprometimento: 30,
    },
  });
  expect(criado.ok()).toBeTruthy();
  const d = await criado.json();
  await page.reload();
  await page.getByRole("button", { name: new RegExp(`Análise fictícia ${chave}`) }).click();
  const automatico = page.getByRole("region", { name: "Preparação automática do dossiê", exact: true });
  await expect(automatico.getByText("Conferir renda", { exact: true })).toBeVisible();
  await expect(automatico).toContainText("Versão 1");
  const lab = page.getByRole("region", { name: "Inteligência do dossiê", exact: true });
  await lab.getByRole("button", { name: "Analisar este dossiê", exact: true }).click();
  await expect(lab.getByRole("heading", { name: "Próximas ações explicadas" })).toBeVisible();
  await expect(lab.getByText("Revisar o prazo vencido", { exact: true })).toBeVisible();
  await expect(lab.getByText("Conferir renda", { exact: true })).toBeVisible();
  const lista = await request.get("/api/gestao-portal/credito?site=casanova", { headers });
  expect((await lista.json()).find((x: { id: string }) => x.id === d.id).versao).toBe(1);
});

test("inteligência: resposta atrasada não reaparece após mudar as premissas", async ({ page, request }) => {
  await entrar(page, request);
  let liberar: () => void = () => {};
  const espera = new Promise<void>((r) => {
    liberar = r;
  });
  await page.route("**/api/gestao-portal/credito/analisar?*", async (route) => {
    const resposta = await route.fetch();
    await espera;
    await route.fulfill({ response: resposta });
  });
  const lab = page.getByRole("region", { name: "Laboratório de viabilidade", exact: true });
  await lab.getByRole("button", { name: "Analisar viabilidade", exact: true }).click();
  await lab.getByLabel("Renda comprovável para análise (R$)").fill("4500");
  liberar();
  await expect(lab.getByRole("button", { name: "Analisar viabilidade", exact: true })).toBeEnabled();
  await expect(lab.getByRole("heading", { name: "Análise calculada", exact: true })).toHaveCount(0);
});

test("empréstimos: parcelas, cenários, consignado e invalidação sem criar operação", async ({ page, request }) => {
  await entrar(page, request);
  const lab = page.getByRole("region", { name: "Empréstimos e capital de giro", exact: true });
  await lab.getByLabel("Juros mensais do empréstimo (%)", { exact: true }).fill("0");
  await lab.getByRole("button", { name: "Calcular empréstimo", exact: true }).click();
  await expect(lab.getByRole("heading", { name: "Empréstimo calculado", exact: true })).toBeVisible();
  await expect(lab).toContainText("1.000,00");
  await expect(lab.getByRole("table").getByRole("row")).toHaveCount(4);
  await lab.getByLabel("Modalidade do empréstimo", { exact: true }).selectOption("consignado");
  await expect(lab.getByRole("heading", { name: "Empréstimo calculado", exact: true })).toHaveCount(0);
  await lab.getByRole("button", { name: "Calcular empréstimo", exact: true }).click();
  await expect(lab).toContainText("Exige margem consignável confirmada");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("empréstimo vinculado: valores canônicos, documentos próprios e diagnóstico automático", async ({
  page,
  request,
}) => {
  const headers = await entrar(page, request),
    chave = randomUUID().slice(0, 8);
  const c = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers,
    data: { nome: "Cliente fictício empréstimo", login: `emprestimo-${chave}`, papel: "comprador" },
  });
  expect(c.ok()).toBeTruthy();
  const cliente = (await c.json()).cliente;
  const criado = await request.post("/api/gestao-portal/credito?site=casanova", {
    headers,
    data: {
      clienteId: cliente.id,
      produto: "emprestimo_pessoal",
      referencia: `Empréstimo fictício ${chave}`,
      responsavel: "Equipe fictícia",
      prazo: "2026-12-01",
      valorBemCentavos: 1200000,
      entradaCentavos: 0,
      rendaCentavos: 500000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    },
  });
  expect(criado.ok()).toBeTruthy();
  const d = await criado.json();
  await page.reload();
  await page.getByRole("button", { name: new RegExp(`Empréstimo fictício ${chave}`) }).click();
  const automatico = page.getByRole("region", { name: "Preparação automática do dossiê", exact: true });
  await expect(automatico.getByText("Conferir renda", { exact: true })).toBeVisible();
  await expect(automatico.getByText("Conferir documentação do bem", { exact: true })).toHaveCount(0);
  const lab = page.getByRole("region", { name: "Empréstimo do dossiê", exact: true });
  await expect(lab.getByLabel("Valor líquido solicitado (R$)", { exact: true })).toHaveCount(0);
  await lab.getByLabel("Juros mensais do empréstimo (%)", { exact: true }).fill("0");
  await lab.getByRole("button", { name: "Calcular empréstimo", exact: true }).click();
  await expect(lab.getByRole("heading", { name: "Empréstimo calculado", exact: true })).toBeVisible();
  await expect(lab).toContainText("1.000,00");
  const lista = await request.get("/api/gestao-portal/credito?site=casanova", { headers });
  expect((await lista.json()).find((x: { id: string }) => x.id === d.id).versao).toBe(1);
});
