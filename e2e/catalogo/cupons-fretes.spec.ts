import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { novoCupomLoja, novoFreteLoja } from "../../apps/api/src/erp-loja-operacao-modelo.ts";

async function entrar(page: Page, tab: string) {
  await page.goto(`/plataforma/erp?area=loja_online&tab=${tab}`);
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-catalogo-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByRole("region", { name: tab === "promocoes_cupons" ? "Cupons ERP" : "Fretes ERP", exact: true }),
  ).toBeVisible({ timeout: 20000 });
}

test("cupom real cria, salva, recarrega, modifica, duplica editando, pausa e exclui", async ({ page }) => {
  const codigo = `CUP-${randomUUID().slice(0, 8)}`.toUpperCase();
  await entrar(page, "promocoes_cupons");
  const painel = page.getByRole("region", { name: "Cupons ERP", exact: true });
  await painel.getByRole("button", { name: "Novo cupom", exact: true }).first().click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toBeHidden();
  await painel.getByRole("button", { name: "Novo cupom", exact: true }).first().click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Código", { exact: true }).fill(codigo);
  await dialog.getByLabel("Título", { exact: true }).fill(`Promoção fictícia ${codigo}`);
  await dialog.getByLabel("Valor do desconto", { exact: true }).fill("10");
  await dialog.getByLabel("Status", { exact: true }).selectOption("ativo");
  const tamanho = await dialog.boundingBox();
  await page.screenshot({ path: test.info().outputPath("cupons-cadastro-completo.png"), fullPage: false });
  expect(tamanho).toBeTruthy();
  expect(tamanho!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const linha = painel.getByRole("row").filter({ has: page.getByRole("button", { name: codigo, exact: true }) });
  await expect(linha).toContainText("10");
  await linha.getByRole("button", { name: `Editar cupom ${codigo}`, exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título", { exact: true }).fill(`Promoção modificada ${codigo}`);
  await dialog.getByLabel("Valor do desconto", { exact: true }).fill("15");
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(linha).toContainText("Promoção modificada");
  await linha.getByRole("button", { name: `Duplicar cupom ${codigo}`, exact: true }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Código", { exact: true })).toHaveValue("");
  await expect(dialog.getByLabel("Status", { exact: true })).toHaveValue("rascunho");
  await dialog.getByLabel("Código", { exact: true }).fill(`${codigo}-COPIA`);
  await dialog.getByLabel("Título", { exact: true }).fill("Cópia editável fictícia");
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(dialog).toBeHidden();
  const copia = painel
    .getByRole("row")
    .filter({ hasText: `${codigo}-COPIA` })
    .first();
  await expect(copia).toContainText("Rascunho");
  await linha.getByRole("button", { name: `Pausar cupom ${codigo}`, exact: true }).click();
  await expect(linha).toContainText("Pausado");
  await copia.getByRole("button", { name: `Excluir cupom ${codigo}-COPIA`, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar exclusão", exact: true }).click();
  await expect(copia).toHaveCount(0);
  await expect(painel.getByRole("row").filter({ hasText: codigo })).toHaveCount(1);
  await page.screenshot({ path: test.info().outputPath("cupons-erp.png"), fullPage: false });
});

test("frete real salva cobertura e tarifas, modifica, duplica em rascunho e exclui", async ({ page, request }) => {
  const codigo = `FRT-${randomUUID().slice(0, 8)}`.toUpperCase();
  await entrar(page, "entregas_fulfillment");
  const painel = page.getByRole("region", { name: "Fretes ERP", exact: true });
  await painel.getByRole("button", { name: "Nova faixa de frete", exact: true }).first().click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Código", { exact: true }).fill(codigo);
  await dialog.getByLabel("Nome da faixa", { exact: true }).fill(`Entrega fictícia ${codigo}`);
  await dialog.getByRole("combobox", { name: "Região", exact: true }).selectOption("central");
  await dialog.getByLabel(/^Bairros/).fill("Centro");
  await dialog.getByRole("combobox", { name: "Tipo de cálculo", exact: true }).selectOption("fixo");
  await dialog.getByLabel("Valor fixo (R$)", { exact: true }).fill("12.34");
  await dialog.getByLabel("Cobertura conferida", { exact: true }).check();
  await dialog.getByRole("group", { name: "Dias de atendimento", exact: true }).getByRole("checkbox").first().check();
  await dialog.getByLabel("Início da vigência", { exact: true }).fill("2026-11-01");
  await dialog.getByLabel("Fim da vigência", { exact: true }).fill("2026-12-31");
  const tamanho = await dialog.boundingBox();
  expect(tamanho!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const linha = painel
    .getByRole("row")
    .filter({ hasText: codigo })
    .filter({ hasNotText: `${codigo}-COPIA` })
    .first();
  await expect(linha).toContainText("12,34");
  await linha.getByRole("button", { name: "Editar", exact: true }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Início da vigência", { exact: true })).toHaveValue("2026-11-01");
  await expect(dialog.getByLabel("Fim da vigência", { exact: true })).toHaveValue("2026-12-31");
  const valorFixo = dialog.getByLabel("Valor fixo (R$)", { exact: true });
  await expect(valorFixo).toHaveValue("12,34");
  await valorFixo.fill("");
  await valorFixo.pressSequentially("15,90");
  await expect(valorFixo).toHaveValue("15,90");
  await valorFixo.evaluate((campo) => campo.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: test.info().outputPath("fretes-edicao-tarifa.png"), fullPage: false });
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(linha).toContainText("15,90");
  await linha.getByRole("button", { name: "Ativar", exact: true }).click();
  await expect(linha).toContainText("Ativo");
  const lista = await request.get("http://localhost:3128/api/loja-resolve/fretes?site=guimaraes");
  expect(lista.ok()).toBeTruthy();
  const frete = (await lista.json()).fretes.find((f: { codigo: string }) => f.codigo === codigo);
  expect(frete).toBeTruthy();
  expect(frete).not.toHaveProperty("tenantId");
  const simulacao = await request.post("http://localhost:3128/api/loja-resolve/fretes/simular?site=guimaraes", {
    data: { freteId: frete.id, bairro: "Centro", modalidade: "deslocamento_tecnico", valorPedidoCentavos: 10000 },
  });
  expect(simulacao.ok()).toBeTruthy();
  expect(await simulacao.json()).toMatchObject({ disponivel: true, valorFreteCentavos: 1590, simulacao: true });
  await linha.getByRole("button", { name: "Duplicar", exact: true }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Código", { exact: true })).toHaveValue("");
  await expect(dialog.getByLabel("Cobertura conferida", { exact: true })).not.toBeChecked();
  await dialog.getByLabel("Código", { exact: true }).fill(`${codigo}-COPIA`);
  await dialog.getByLabel("Nome da faixa", { exact: true }).fill("Faixa duplicada fictícia");
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(dialog).toBeHidden();
  const copia = painel
    .getByRole("row")
    .filter({ hasText: `${codigo}-COPIA` })
    .first();
  await expect(copia).toContainText("Rascunho");
  await copia.getByRole("button", { name: "Excluir", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar exclusão", exact: true }).click();
  await expect(copia).toHaveCount(0);
  await linha.getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(linha).toContainText("Pausado");
  await page.screenshot({ path: test.info().outputPath("fretes-erp.png"), fullPage: false });
});

test("base de Tangará importa 28 bairros e quatro distritos somente como rascunhos", async ({ page, request }) => {
  await entrar(page, "entregas_fulfillment");
  const painel = page.getByRole("region", { name: "Fretes ERP", exact: true });
  await painel.getByRole("button", { name: "Carregar regiões de Tangará", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Centro");
  await expect(dialog).toContainText("Tapirapuã");
  await dialog.getByRole("button", { name: "Confirmar e adicionar rascunhos", exact: true }).click();
  await expect(dialog.getByText("Importação concluída", { exact: true })).toBeVisible({
    timeout: 30000,
  });
  const login = await request.post("http://localhost:3128/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-catalogo-ficticia-E2E" },
  });
  const { token } = await login.json();
  const resposta = await request.get("http://localhost:3128/api/erp/loja/fretes", {
    headers: { authorization: `Bearer ${token}` },
  });
  const base = (await resposta.json()).fretes.filter((f: { codigo: string }) =>
    /^TGA-(BAIRRO|DISTRITO)-/.test(f.codigo),
  );
  expect(base).toHaveLength(32);
  for (const f of base) {
    expect(f.status).toBe("rascunho");
    expect(f.valorFixoCentavos).toBeNull();
    expect(f.valorKmCentavos).toBeNull();
    expect(f.coberturaConferida).toBe(false);
    expect(f.faixasCep).toEqual([]);
  }
  await page.screenshot({ path: test.info().outputPath("tangara-importacao-32-rascunhos.png"), fullPage: false });
  await dialog.getByRole("button", { name: "Fechar", exact: true }).last().click();
  await painel.getByRole("columnheader", { name: "Código / nome", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("tangara-tabela-regional.png"), fullPage: false });
});

test("simulação pública consulta cupom cadastrado, não presume identidade nem consome usos", async ({
  page,
  request,
}) => {
  const codigo = `PUB-${randomUUID().slice(0, 8)}`.toUpperCase();
  const login = await request.post("http://localhost:3128/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-catalogo-ficticia-E2E" },
  });
  const { token } = await login.json();
  const headers = { authorization: `Bearer ${token}` };
  const dados = novoCupomLoja();
  Object.assign(dados, { codigo, titulo: "Cupom fictício público", status: "ativo", tipoDesconto: "frete_gratis" });
  const criado = await request.post("http://localhost:3128/api/erp/loja/cupons?empresa=guimaraes", {
    headers,
    data: { dados },
  });
  expect(criado.status()).toBe(201);
  const cupom = (await criado.json()).cupom;
  const body = {
    codigo,
    valorPedidoCentavos: 10000,
    freteCentavos: 1900,
    bairro: "Centro",
    categorias: ["hidraulica"],
  };
  const consulta = await request.post("http://localhost:3128/api/loja-resolve/cupons/simular?site=guimaraes", {
    data: body,
  });
  expect(consulta.ok()).toBeTruthy();
  const resultado = await consulta.json();
  expect(resultado).toMatchObject({
    valido: true,
    simulacao: true,
    valorDescontoCentavos: 0,
    descontoFreteCentavos: 1900,
    valorFinalCentavos: 10000,
  });
  expect(resultado.cupom).not.toHaveProperty("tenantId");
  expect(resultado.cupom).not.toHaveProperty("empresaId");
  dados.regras.apenasPrimeiraCompra = true;
  const atualizado = await request.put(`http://localhost:3128/api/erp/loja/cupons/${cupom.id}?empresa=guimaraes`, {
    headers,
    data: { dados, versao: cupom.versao },
  });
  expect(atualizado.ok()).toBeTruthy();
  const recusado = await request.post("http://localhost:3128/api/loja-resolve/cupons/simular?site=guimaraes", {
    data: body,
  });
  expect(await recusado.json()).toMatchObject({ valido: false, simulacao: true });
  const cadastro = await request.get("http://localhost:3128/api/erp/loja/cupons", { headers });
  expect((await cadastro.json()).cupons.find((c: { id: string }) => c.id === cupom.id).usosAtuais).toBe(0);
  const f = novoFreteLoja();
  expect(f.valorFixoCentavos).toBeNull();
  Object.assign(f, {
    codigo: `F-${codigo}`,
    nome: "Faixa fictícia pública",
    status: "ativo",
    bairros: ["Centro"],
    coberturaConferida: true,
    diasAtendimento: [1],
    tipoCalculo: "fixo",
    valorFixoCentavos: 1900,
    prioridade: 100,
  });
  const faixaCriada = await request.post("http://localhost:3128/api/erp/loja/fretes?empresa=guimaraes", {
    headers,
    data: { dados: f },
  });
  expect(faixaCriada.status()).toBe(201);
  const faixa = (await faixaCriada.json()).frete;
  let cuponsConsultadosPelaPagina = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/loja-resolve/cupons/simular")) cuponsConsultadosPelaPagina += 1;
  });
  const cotacaoNaPagina = page.waitForResponse((r) => r.url().includes("/api/loja-resolve/fretes/simular"), {
    timeout: 20000,
  });
  await page.goto(`/loja-resolve?cupom=${codigo}`);
  const respostaFrete = await cotacaoNaPagina;
  expect(respostaFrete.ok()).toBeTruthy();
  expect(respostaFrete.request().postDataJSON().cep).toBe("78300060");
  expect(await respostaFrete.json()).toMatchObject({ disponivel: true, valorFreteCentavos: 1900, simulacao: true });
  expect(cuponsConsultadosPelaPagina).toBe(0);
  await expect(page.getByText("Simulação pela tabela ERP")).toHaveCount(0); // não ativa nem abre checkout só pelo link.
  const removida = await request.delete(`http://localhost:3128/api/erp/loja/fretes/${faixa.id}?empresa=guimaraes`, {
    headers,
    data: { versao: faixa.versao },
  });
  expect(removida.ok()).toBeTruthy();
});

test("solicitação sob medida preserva descrição e não inventa preço de catálogo", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.goto("/loja-resolve");
  await page.getByRole("button", { name: "Pedir Qualquer Serviço", exact: true }).click();
  const descricao = "Solicitação fictícia de reparo fora do catálogo";
  await page.getByPlaceholder(/Ex: Bomba do poço/).fill(descricao);
  await page
    .getByRole("button", { name: "Continuar Agendamento e Pagamento de 50% na Plataforma", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "1. Serviços Selecionados & Imóvel", exact: true })).toBeVisible();
  await expect(page.getByText(`1x ${descricao}`, { exact: true })).toBeVisible();
  await expect(page.getByText("Sob consulta", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByPlaceholder("Ex: Barulho estranho no compressor do ar; vazamento começou ontem..."),
  ).toHaveValue(descricao);
  expect(erros).toEqual([]);
});
