import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { novoItemCatalogo } from "../../apps/api/src/erp-catalogo-modelo.ts";

async function entrar(page: Page) {
  await page.goto("/plataforma/erp?area=loja_online&tab=catalogo_produtos");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-catalogo-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("region", { name: "Catálogo ERP" })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("button", { name: "Novo Item", exact: true })).toBeEnabled();
}

test("novo item persiste, edita, duplica somente ao salvar e exclui com confirmação", async ({ page }) => {
  const sku = `E2E-${randomUUID().slice(0, 8)}`;
  const nome = `Material fictício ${sku}`;
  await entrar(page);
  const catalogo = page.getByRole("region", { name: "Catálogo ERP" });
  await catalogo.getByRole("button", { name: "Novo Item", exact: true }).click();
  let modal = page.getByRole("dialog");
  await modal.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(modal).toBeHidden();
  await catalogo.getByRole("button", { name: "Novo Item", exact: true }).click();
  modal = page.getByRole("dialog");
  await modal.getByLabel("SKU", { exact: true }).fill(sku);
  await modal.getByLabel("Nome", { exact: true }).fill(nome);
  await modal.getByLabel("Marca", { exact: true }).fill("Marca fictícia A");
  await modal.getByRole("tab", { name: "Características & Serviço", exact: true }).click();
  await modal.getByLabel("Características", { exact: true }).fill("Cor: branca");
  await modal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(modal).toBeHidden();
  let linha = catalogo.getByRole("row").filter({ hasText: sku }).first();
  await expect(linha).toContainText(nome);
  await page.reload();
  linha = catalogo.getByRole("row").filter({ hasText: sku }).first();
  await expect(linha).toBeVisible();
  await linha.getByRole("button", { name: "Editar", exact: true }).click();
  modal = page.getByRole("dialog");
  await modal.getByLabel("Marca", { exact: true }).fill("Marca fictícia B");
  await modal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(modal).toBeHidden();
  await linha.getByRole("button", { name: "Duplicar", exact: true }).click();
  modal = page.getByRole("dialog");
  await expect(modal.getByLabel("SKU", { exact: true })).toHaveValue("");
  await expect(modal.getByLabel("Marca", { exact: true })).toHaveValue("Marca fictícia B");
  await modal.getByLabel("SKU", { exact: true }).fill(`${sku}-COPIA`);
  await modal.getByLabel("Nome", { exact: true }).fill(`${nome} cópia`);
  await modal.getByLabel("Marca", { exact: true }).fill("Marca fictícia C");
  await modal.getByRole("tab", { name: "Características & Serviço", exact: true }).click();
  await expect(modal.getByLabel("Características", { exact: true })).toHaveValue("Cor: branca");
  await modal.getByLabel("Características", { exact: true }).fill("Cor: cinza");
  await page.screenshot({ path: test.info().outputPath("catalogo-duplicacao-editavel.png"), fullPage: false });
  await expect(catalogo.getByRole("row").filter({ hasText: `${sku}-COPIA` })).toHaveCount(0);
  await modal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(modal).toBeHidden();
  const copia = catalogo.getByRole("row").filter({ hasText: `${sku}-COPIA` });
  await expect(copia).toBeVisible();
  await copia.getByRole("button", { name: "Editar", exact: true }).click();
  modal = page.getByRole("dialog");
  await expect(modal.getByLabel("Marca", { exact: true })).toHaveValue("Marca fictícia C");
  await modal.getByRole("tab", { name: "Características & Serviço", exact: true }).click();
  await expect(modal.getByLabel("Características", { exact: true })).toHaveValue("Cor: cinza");
  await modal.getByRole("button", { name: "Cancelar", exact: true }).click();
  await copia.getByRole("button", { name: "Excluir", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar exclusão", exact: true }).click();
  await expect(copia).toHaveCount(0);
  await expect(catalogo.getByRole("row").filter({ hasText: sku })).toHaveCount(1);
  await linha.getByRole("button", { name: "Inativar", exact: true }).click();
  await expect(linha).toContainText("Inativo");
});

test("serviço novo salva em rascunho com NFSe e sem estoque", async ({ page }) => {
  const sku = `SRV-${randomUUID().slice(0, 8)}`;
  await entrar(page);
  await page.getByRole("button", { name: "Novo Item", exact: true }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("SKU", { exact: true }).fill(sku);
  await modal.getByLabel("Nome", { exact: true }).fill(`Serviço fictício ${sku}`);
  await modal.getByLabel("Tipo", { exact: true }).selectOption("servico");
  await modal.getByRole("tab", { name: "Fiscal & Tributário", exact: true }).click();
  await expect(modal.getByLabel("Documento fiscal", { exact: true })).toHaveValue("nfse");
  await expect(modal.getByLabel("NCM", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("catalogo-fiscal-servico.png"), fullPage: false });
  await modal.getByRole("tab", { name: "Comercial & Estoque", exact: true }).click();
  await expect(modal.getByLabel("Controlar estoque", { exact: true })).toBeDisabled();
  await expect(modal.getByLabel("Controlar estoque", { exact: true })).not.toBeChecked();
  await modal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(modal).toBeHidden();
  await expect(
    page.getByRole("region", { name: "Catálogo ERP" }).getByRole("row").filter({ hasText: sku }),
  ).toContainText("Serviço");
});

test("vitrine recebe projeção comercial sem dados fiscais privados", async ({ page, request }) => {
  const sku = `PUBLICO-${randomUUID().slice(0, 8)}`;
  const login = await request.post("http://localhost:3128/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-catalogo-ficticia-E2E" },
  });
  const { token } = await login.json();
  const dados = novoItemCatalogo("produto");
  Object.assign(dados, {
    sku,
    nome: `Item fictício publicado ${sku}`,
    status: "ativo",
    publicarLoja: true,
    preco: 123.45,
    marca: "Marca fictícia da loja",
    categoria: "outros",
  });
  dados.fiscal.descricaoFiscal = dados.nome;
  dados.fiscal.ncm = "00000000";
  const criado = await request.post("http://localhost:3128/api/erp/loja/catalogo", {
    headers: { authorization: `Bearer ${token}` },
    data: { dados },
  });
  expect(criado.status()).toBe(201);
  const publico = await request.get("http://localhost:3128/api/loja-resolve/catalogo?site=guimaraes");
  expect(publico.ok()).toBeTruthy();
  const payload = await publico.json();
  const item = payload.itens.find((x: { sku: string }) => x.sku === sku);
  expect(item).toBeTruthy();
  expect(item).not.toHaveProperty("fiscal");
  expect(item).not.toHaveProperty("custo");
  expect(item).not.toHaveProperty("tenantId");
  await page.goto("/loja-resolve");
  await expect(page.getByText(dados.nome, { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Catálogo ERP", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("vitrine-catalogo-real.png"), fullPage: false });
});

test("PDV consulta catálogo real, bloqueia pendências e nunca fabrica autorização fiscal", async ({
  page,
  request,
}) => {
  const prefixo = `PDV-${randomUUID().slice(0, 8)}`;
  const login = await request.post("http://localhost:3128/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-catalogo-ficticia-E2E" },
  });
  const { token } = await login.json();
  const pendente = novoItemCatalogo("material");
  Object.assign(pendente, {
    sku: `${prefixo}-P`,
    nome: `${prefixo} material com pendências`,
    status: "ativo",
    disponivelPdv: true,
    preco: 15,
  });
  const completo = structuredClone(pendente);
  Object.assign(completo, { sku: `${prefixo}-C`, nome: `${prefixo} cadastro conferido fictício` });
  Object.assign(completo.fiscal, {
    descricaoFiscal: completo.nome,
    ncm: "32149000",
    origem: "0",
    cfopInterno: "5102",
    cfopInterestadual: "6102",
    unidadeTributavel: "UN",
    cstIcms: "00",
    cstIbsCbs: "000",
    classificacaoTributaria: "000001",
    revisadoContador: true,
  });
  let idCompleto = "";
  for (const dados of [pendente, completo]) {
    const resposta = await request.post("http://localhost:3128/api/erp/loja/catalogo", {
      headers: { authorization: `Bearer ${token}` },
      data: { dados },
    });
    expect(resposta.status()).toBe(201);
    if (dados === completo) idCompleto = (await resposta.json()).item.id;
  }
  await entrar(page);
  await page.goto("/plataforma/erp?area=loja_online&tab=pdv_offline_balcao");
  await expect(page.getByRole("heading", { name: "Frente de Caixa PDV Balcão" })).toBeVisible({ timeout: 20000 });
  const busca = page.getByLabel("Bipar Código de Barras EAN-13 ou Buscar Produto (F2)", { exact: true });
  await busca.fill(pendente.sku);
  await expect(page.getByRole("button", { name: new RegExp(pendente.nome) })).toBeDisabled();
  await busca.fill(completo.sku);
  await page.getByRole("button", { name: new RegExp(completo.nome) }).click();
  await page.getByRole("button", { name: "FINALIZAR VENDA (EMISSÃO INDISPONÍVEL)", exact: true }).click();
  await expect(page.getByText(/Emissão fiscal indisponível: depende de provedor homologado/)).toBeVisible();
  await expect(page.getByText("Nenhuma emissão real registrada neste PDV.", { exact: true })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("pdv-emissao-bloqueada.png"), fullPage: false });
  const consulta = await request.get("http://localhost:3128/api/erp/loja/catalogo", {
    headers: { authorization: `Bearer ${token}` },
  });
  const itens = (await consulta.json()).itens;
  expect(itens.find((item: { id: string }) => item.id === idCompleto).estoqueAtual).toBe(0);
});
