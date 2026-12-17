import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("conexões reais e cenários por instituição distinguem simulação de concessão", async ({ page, request }, info) => {
  const chave = randomUUID().slice(0, 8);
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const c = await request.post("/api/gestao-portal/clientes?site=guimaraes", {
    headers,
    data: { nome: `Cliente Fictício Cenários ${chave}`, login: `comparacao-${chave}`, papel: "comprador" },
  });
  expect(c.ok()).toBeTruthy();
  const clienteId = (await c.json()).cliente.id;
  const d = await request.post("/api/gestao-portal/credito?site=guimaraes", {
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
  await conexoes.getByRole("combobox", { name: "Modalidade dos canais oficiais" }).selectOption("garantia");
  await expect(conexoes.getByRole("link", { name: "Inter · canal oficial" })).toHaveAttribute(
    "href",
    "https://www.inter.co/pra-voce/emprestimos/home-equity/",
  );
  await conexoes.getByRole("button", { name: "Abrir taxas do Banco Central" }).click();
  await expect(page.getByRole("region", { name: "Taxas públicas por instituição" })).toBeVisible();
  await conexoes.getByRole("button", { name: "Conferir conexões de crédito" }).click();
  await expect(conexoes).toContainText("0 de 8 conectores disponíveis para envio");
  await expect(conexoes.getByRole("table")).toContainText("Bloqueado");
  await expect(conexoes).toContainText("Última consulta de disponibilidade");
  if (info.project.name.startsWith("prd-")) {
    await expect(conexoes).toContainText("O módulo nativo de Crédito está desativado");
  } else {
    const rotaCatalogo = "/api/gestao-portal/credito/catalogos-publicos/bb?site=guimaraes";
    expect((await request.get(rotaCatalogo)).status()).toBe(401);
    expect((await request.get(rotaCatalogo.replace("/bb?", "/desconhecido?"), { headers })).status()).toBe(404);
    const catalogos = conexoes.getByRole("region", { name: "Catálogos públicos do Open Finance" });
    await catalogos.getByRole("combobox", { name: "Instituição do catálogo público" }).selectOption("bb");
    await catalogos.getByRole("button", { name: "Consultar catálogos públicos" }).click();
    await expect(catalogos).toContainText("1 de 1 registros consultados");
    await expect(catalogos).toContainText("financiamento imobiliario");
    await expect(catalogos).toContainText("Fonte indisponível no momento");
    await expect(catalogos.getByRole("option")).toHaveCount(14);
    await catalogos.getByRole("combobox", { name: "Instituição do catálogo público" }).selectOption("banrisul");
    await catalogos.getByRole("button", { name: "Consultar catálogos públicos" }).click();
    await expect(catalogos).toContainText("Financiamento imobiliário pelo SFH");
    await expect(catalogos).toContainText("Empréstimo com garantia de imóvel");
    await catalogos.getByRole("combobox", { name: "Instituição do catálogo público" }).selectOption("unicred");
    await catalogos.getByRole("button", { name: "Consultar catálogos públicos" }).click();
    await expect(catalogos.getByText(/total informado pela fonte inconsistente/)).toHaveCount(2);

    await expect(conexoes.getByRole("table").getByRole("row")).toHaveCount(9);

    await expect(conexoes).toContainText("0 de 8 conectores disponíveis para envio");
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
});
