import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("conexões reais e cenários por instituição distinguem simulação de concessão", async ({ page, request }, info) => {
  const chave = randomUUID().slice(0, 8);
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const c = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers,
    data: { nome: `Cliente Fictício Cenários ${chave}`, login: `comparacao-${chave}`, papel: "comprador" },
  });
  expect(c.ok()).toBeTruthy();
  const convite = await c.json();
  const clienteId = convite.cliente.id;
  const senha = "Senha-cliente-ficticia-E2E";
  const ativacao = await request.post("/api/cliente/ativar", {
    headers,
    data: { site: "casanova", codigo: convite.codigo, senha },
  });
  expect(ativacao.ok()).toBeTruthy();
  const acessoCliente = await request.post("/api/cliente/entrar", {
    headers,
    data: { site: "casanova", login: `comparacao-${chave}`, senha },
  });
  expect(acessoCliente.ok()).toBeTruthy();
  const proposta = await request.post("/api/cliente/propostas", {
    headers,
    data: {
      instituicao: `Instituição fictícia do portal ${chave}`,
      valorImovelCentavos: 27500050,
      entradaCentavos: 5500025,
      prazoMeses: 360,
      taxaAnual: 10.75,
      sistema: "sac",
    },
  });
  expect(proposta.ok(), await proposta.text()).toBeTruthy();
  const d = await request.post("/api/gestao-portal/credito?site=casanova", {
    headers,
    data: {
      clienteId,
      produto: "imobiliario",
      referencia: `Comparação fictícia ${chave}`,
      responsavel: "Equipe fictícia",
      prazo: "2020-12-20",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 100000,
      limiteComprometimento: 30,
    },
  });
  expect(d.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/credito");
  const prioridades = page.getByRole("region", { name: "Prioridades da Mesa" });
  await expect(prioridades).toBeVisible();
  await prioridades.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("prioridades-mesa.png"), fullPage: false });
  await prioridades.getByRole("button", { name: /Prazo vencido/ }).click();
  await expect(page.getByRole("combobox", { name: "Acompanhamento", exact: true })).toHaveValue("vencido");
  await expect(page.getByRole("heading", { name: "Fila de operações" })).toBeFocused();
  await page.getByRole("button", { name: "Conexões bancárias" }).click();
  const conexoes = page.getByRole("region", { name: "Conexões e automação de crédito" });
  await conexoes.getByRole("button", { name: "Conferir conexões de crédito" }).click();
  await expect(conexoes).toContainText("0 de 8 conectores disponíveis para envio");
  await expect(conexoes.getByRole("table")).toContainText("Bloqueado");
  await expect(conexoes).toContainText("Última consulta de disponibilidade");
  if (info.project.name.startsWith("prd-")) {
    await expect(conexoes).toContainText("O módulo nativo de Crédito está desativado");
  }
  await page
    .getByRole("button")
    .filter({ hasText: `Comparação fictícia ${chave}` })
    .click();
  const dossie = page.getByRole("region", { name: "Dossiê selecionado" });
  await expect(dossie.getByText("Conferir documentos", { exact: true })).toBeVisible();
  await dossie.getByRole("button", { name: "Ir para a etapa" }).click();
  await expect(dossie.getByRole("heading", { name: "Documentação e conferência" })).toBeFocused();
  const comparacao = page.getByRole("region", { name: "Comparação automática por instituição" });
  await comparacao.getByRole("button", { name: "Consultar instituições disponíveis" }).click();
  await expect(comparacao.getByRole("checkbox", { name: /Banco fictício A/ })).toBeChecked();
  await comparacao.getByRole("button", { name: "Comparar cenário por instituição" }).click();
  await expect(comparacao.getByRole("table")).toContainText("Banco fictício A");
  await expect(comparacao.getByRole("table")).toContainText("Banco fictício B");
  await expect(comparacao.getByRole("table")).toContainText("sem aprovação bancária");
  await expect(comparacao).toContainText("Não são propostas, CET");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await comparacao.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("comparacao-instituicoes.png"), fullPage: false });
  await comparacao.getByLabel("Prazo do cenário (meses)").fill("240");
  await expect(comparacao.getByRole("table")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  const fila = page.getByRole("region", { name: "Fila unificada de crédito" });
  await fila
    .getByRole("article")
    .filter({ hasText: `Instituição fictícia do portal ${chave}` })
    .getByRole("button", { name: "Preparar dossiê" })
    .click();
  const formulario = page.getByRole("form", { name: "Criar dossiê" });
  await expect(formulario.getByLabel("Produto")).toHaveValue("imobiliario");
  await expect(formulario.getByLabel("Valor do bem ou crédito solicitado (R$)")).toHaveValue(/R\$\s275\.000,50/);
  await expect(formulario.getByLabel("Entrada (R$)")).toHaveValue(/R\$\s55\.000,25/);
  await expect(formulario.getByLabel("Renda mensal comprovada (R$)")).toHaveValue("");
  await formulario.getByLabel("Referência do imóvel ou operação").fill(`Solicitação vinculada ${chave}`);
  await formulario.getByLabel("Responsável pela operação").fill("Equipe fictícia");
  await formulario.getByLabel("Prazo de acompanhamento").fill("2030-01-15");
  await formulario.getByLabel("Renda mensal comprovada (R$)").fill("R$ 9.500,50");
  await formulario.getByLabel("Compromissos mensais existentes (R$)").fill("0");
  await formulario.getByLabel("Limite interno de comprometimento (%)").fill("30,25");
  await formulario.getByRole("button", { name: "Criar dossiê" }).click();
  await expect(page.getByRole("heading", { name: `Solicitação vinculada ${chave}` })).toBeFocused();
  const resposta = await request.get("/api/gestao-portal/credito?site=casanova", { headers });
  expect(
    (await resposta.json()).find((x: { referencia: string }) => x.referencia === `Solicitação vinculada ${chave}`),
  ).toMatchObject({
    valorBemCentavos: 27500050,
    entradaCentavos: 5500025,
    rendaCentavos: 950050,
    limiteComprometimento: 30.25,
  });
});
