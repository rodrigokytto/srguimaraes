import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";

// Telas das ondas 2 a 4 (construtora, atendimento, documentos, crédito, Cliente 360 e Cérebro):
// abrem com a sessão da equipe, percorrem as abas sem erro de console e sem rolagem horizontal.
async function entrar(page: Page, request: import("@playwright/test").APIRequestContext) {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") erros.push(m.text());
  });
  return erros;
}
// No celular, conteúdo largo amplia a janela de layout (innerWidth); por isso compara com a largura do aparelho.
const semRolagem = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth && window.innerWidth <= screen.width,
  );
async function percorrerAbas(page: Page) {
  const abas = page.getByRole("tab");
  const total = await abas.count();
  for (let i = 0; i < total; i++) {
    const aba = abas.nth(i);
    const nome = (await aba.textContent())?.trim();
    await aba.click();
    await expect(aba).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("alert").filter({ hasText: /erro|falh/i })).toHaveCount(0);
    expect(await semRolagem(page), `Rolagem horizontal na aba ${nome}`).toBe(true);
  }
  return total;
}

test("construtora: cadastra obra e percorre orçamento, cronograma, diário, medições e vendas", async ({
  page,
  request,
}, testInfo) => {
  const erros = await entrar(page, request);
  await page.goto("/plataforma/construtora");
  await expect(page.getByRole("heading", { name: "Construtora", exact: true })).toBeVisible();
  const codigo = `OB-${randomUUID().slice(0, 4).toUpperCase()}`;
  await page.getByText("Nova obra").click();
  const f = page.locator("form").filter({ has: page.locator('input[name="codigo"]') });
  await f.locator('input[name="codigo"]').fill(codigo);
  await f.locator('input[name="nome"]').fill("Casa fictícia do teste");
  await f.locator("select").first().selectOption("casa_venda");
  await f.locator('input[name="logradouro"]').fill("Rua Fictícia");
  await f.locator('input[name="numero"]').fill("100");
  await f.locator('input[name="bairro"]').fill("Centro");
  await f.locator('input[name="inicio"]').fill("2026-11-01");
  await f.locator('input[name="fim"]').fill("2027-05-30");
  await f.locator('input[name="responsavel"]').fill("Engenheira fictícia");
  await f.locator('input[name="registro"]').fill("CREA-MT 000001");
  await f.locator('button[type="submit"]').click();
  await expect(page.getByText("Obra cadastrada.")).toBeVisible();
  await expect(page.getByRole("cell", { name: new RegExp(`${codigo} ·`) })).toBeVisible();
  await page.getByRole("button", { name: `Abrir ${codigo}` }).click();
  await expect(page.getByRole("heading", { level: 2, name: /Casa fictícia do teste/ })).toBeVisible();
  expect(await percorrerAbas(page)).toBeGreaterThanOrEqual(5);
  await page.screenshot({ path: testInfo.outputPath("construtora.png"), fullPage: true });
  expect(erros).toEqual([]);
});

for (const [tela, titulo, minimoAbas] of [
  ["atendimento", "Atendimento", 3],
  ["documentos", "Central de documentos", 4],
  ["analise-credito", "Análise de crédito", 3],
  ["cerebro", "Cérebro e IA", 9],
] as const) {
  test(`${tela}: abre e percorre as abas`, async ({ page, request }, testInfo) => {
    const erros = await entrar(page, request);
    await page.goto(`/plataforma/${tela}`);
    await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
    if (process.env.E2E_PRD_URL && (tela === "documentos" || tela === "analise-credito")) {
      await expect(page.getByRole("region", { name: "Módulo aguardando ativação" })).toBeVisible();
      await expect(page.getByText(/Ativação pendente: armazenamento privado/)).toBeVisible();
      expect(await semRolagem(page)).toBe(true);
    } else expect(await percorrerAbas(page)).toBeGreaterThanOrEqual(minimoAbas);
    await page.screenshot({ path: testInfo.outputPath(`${tela}.png`), fullPage: true });
    expect(erros).toEqual([]);
  });
}

test("documentos: abas cabem em um celular estreito", async ({ page, request }) => {
  test.skip(!!process.env.E2E_PRD_URL, "usa apenas a central de documentos da demonstração local");
  await page.setViewportSize({ width: 320, height: 720 });
  await entrar(page, request);
  await page.goto("/plataforma/documentos");
  await expect(page.getByRole("tab", { name: "Assinaturas Eletrônicas" })).toBeVisible();
  expect(await percorrerAbas(page)).toBeGreaterThanOrEqual(4);
});

test("crédito: abre um dossiê e mostra parecer como preliminar e decisão humana", async ({ page, request }) => {
  test.skip(!!process.env.E2E_PRD_URL, "usa os dados de exemplo, que não existem em produção");
  const erros = await entrar(page, request);
  await page.goto("/plataforma/analise-credito");
  await page.getByRole("button", { name: /CR-2026-000001/ }).click();
  await expect(page.getByText(/preliminar/i).first()).toBeVisible();
  await expect(page.getByText(/decisão/i).first()).toBeVisible();
  expect(await semRolagem(page)).toBe(true);
  expect(erros).toEqual([]);
});

test("Cliente 360: lista clientes, abre perfil sem dado de saúde", async ({ page, request }, testInfo) => {
  test.skip(!!process.env.E2E_PRD_URL, "usa os dados de exemplo, que não existem em produção");
  const erros = await entrar(page, request);
  await page.goto("/plataforma/cliente-360");
  await expect(page.getByRole("heading", { level: 1, name: "Cliente 360 do grupo" })).toBeVisible();
  const perfil = page.getByRole("table", { name: "Clientes do grupo" }).getByRole("link").first();
  await perfil.click();
  await expect(page).toHaveURL(/\/plataforma\/cliente-360\/[0-9a-f-]{8,}/);
  await expect(page.locator("main")).not.toContainText(/dioptria|esf[ée]rico|cil[ií]ndrico|\bDNP\b|\bOD\b.*\bOE\b/i);
  expect(await semRolagem(page)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("cliente-360-perfil.png"), fullPage: true });
  await page.goto("/plataforma/cliente-360/revisao");
  await expect(page.locator("main h1, main h2").first()).toBeVisible();
  await page.goto("/plataforma/cliente-360/segmentos");
  await expect(page.locator("main h1, main h2").first()).toBeVisible();
  expect(erros).toEqual([]);
});

test("todas as telas da plataforma cabem na largura do aparelho", async ({ page, request }, testInfo) => {
  const erros = await entrar(page, request);
  for (const tela of [
    "",
    "otica",
    "portal-clientes",
    "oportunidades",
    "construtora",
    "atendimento",
    "documentos",
    "credito",
    "analise-credito",
    "cliente-360",
    "cliente-360/revisao",
    "cliente-360/segmentos",
    "cerebro",
    "agentes",
    "dados",
    "usuarios",
  ]) {
    await page.goto(`/plataforma/${tela}`);
    await expect(page.locator("main h1").first()).toBeVisible({ timeout: 20_000 });
    expect(await semRolagem(page), `/plataforma/${tela}`).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${tela.replaceAll("/", "-") || "inicio"}.png`) });
  }
  expect(erros).toEqual([]);
});

test("grafo: imóvel, bairro e região abrem o comparativo de mercado sem erro nem rolagem lateral", async ({
  page,
  request,
}, testInfo) => {
  const erros = await entrar(page, request);
  // Região pelo nó do grupo, direto pela URL.
  await page.goto("/plataforma/grafo?no=grupo");
  await expect(page.getByRole("heading", { level: 2, name: "Comparativo de mercado · região" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(/Fontes, datas e limites/)).toBeVisible();
  // Suspense e a troca de painéis podem ocultar temporariamente o canvas.
  const canvas = page.locator(".plat-grafo-canvas");
  await expect(canvas.locator("canvas").first()).toBeVisible();
  const ocultar = await page.addStyleTag({ content: ".plat-grafo-canvas { display: none !important; }" });
  await expect(canvas).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await page.evaluate(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
  await ocultar.evaluate((el) => el.remove());
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await expect(canvas.locator("canvas").first()).toBeVisible();
  await expect
    .poll(() =>
      canvas
        .locator("canvas")
        .first()
        .evaluate((el) => el.width),
    )
    .toBeGreaterThan(1);
  expect(await semRolagem(page)).toBe(true);
  // Um nó sem comparativo explica quais têm.
  await page.goto("/plataforma/grafo?no=agente:inexistente");
  await expect(page.getByText(/O comparativo de mercado abre ao clicar/).or(page.locator("main h1"))).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("grafo-comparativo.png"), fullPage: true });
  expect(erros).toEqual([]);
});

test("mercado do dia: roda a rotina e mostra resumo, tarefas e unidades sem erro nem rolagem", async ({
  page,
  request,
}) => {
  const erros = await entrar(page, request);
  await page.goto("/plataforma/mercado");
  await expect(page.getByRole("heading", { level: 1, name: /Mercado do dia/ })).toBeVisible();
  await page.getByRole("link", { name: /Abrir Saúde das Fontes em TI/ }).click();
  const saude = page.getByRole("region", { name: "Saúde das fontes", exact: true });
  await expect(saude.getByRole("heading", { name: "Saúde e Diagnóstico das Fontes de Mercado" })).toBeVisible();
  await expect(saude.getByRole("listitem").first()).toBeVisible();
  await page.goto("/plataforma/mercado");
  await page.getByRole("button", { name: /Rodar a rotina agora/ }).click();
  await expect(page.getByText(/Rotina de \d{2}\/\d{2}\/\d{4} concluída/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Tarefas de preço" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nossas unidades no mercado" })).toBeVisible();
  // No celular o menu fica recolhido: basta o item existir.
  await expect(page.locator('a[href="/plataforma/mercado"]')).toHaveCount(1);
  expect(await semRolagem(page)).toBe(true);
  // Captura assistida: cola o texto de um anúncio (fictício), confere e salva; o texto some da tela.
  await page.getByLabel("Concorrente da captura", { exact: true }).selectOption("Grupo Moradda");
  await page.getByLabel("Link do anúncio").fill("https://www.exemplo.com.br/imovel/casa-jardim-europa-e2e");
  await page
    .getByLabel("Texto da página")
    .fill(
      "Casa à venda no bairro Jardim Europa, Tangará da Serra - MT. Valor de venda: R$ 685.000,00. 3 quartos (1 suíte), 2 banheiros, 2 vagas, 180 m² construída. Corretor (65) 99999-0000",
    );
  await page.getByRole("button", { name: "Ler anúncio" }).click();
  await expect(page.getByLabel("Preço (R$)")).toHaveValue("685000");
  await expect(page.getByLabel("Bairro", { exact: true })).toHaveValue("Jardim Europa");
  await expect(page.getByText("99999-0000")).toHaveCount(0);
  await page.getByRole("button", { name: "Salvar no radar" }).click();
  await expect(page.getByText(/Anúncio de Grupo Moradda salvo/)).toBeVisible();
  await expect(page.getByRole("cell", { name: "Grupo Moradda" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Construtoras e lançamentos da região/ })).toBeVisible();
  // Avisos: resumo aqui e configuração completa em Integrações.
  await expect(page.getByRole("link", { name: "configurar em Integrações" })).toBeVisible();
  await page.getByRole("link", { name: "configurar em Integrações" }).click();
  await expect(page.getByRole("heading", { name: /WhatsApp interno \((WAHA|Servidor Kytto)\)/ })).toBeVisible();
  // WAHA nas integrações: configura WhatsApp pelo WAHA (fictício), a chave não volta para a tela, e liga com confirmação.
  await expect(page.getByText(/Avisos (des)?ligados/)).toBeVisible();
  if (await page.getByText("Avisos ligados", { exact: true }).isVisible())
    await page.getByRole("button", { name: "Desligar avisos" }).click();
  // Antes de salvar o WAHA (primeira execução no servidor), o QR code fica bloqueado com a explicação do que falta.
  if (await page.getByText(/Preencha e salve o passo 2/).isVisible())
    await expect(page.getByRole("button", { name: "Gerar QR code" })).toBeDisabled();
  await page.getByLabel(/WhatsApp da equipe, com DDI/).fill("5565900000001");
  await page.getByLabel(/Endereço do (WAHA|Servidor Kytto)/).fill("");
  await page.getByLabel(/Endereço do (WAHA|Servidor Kytto)/).fill("https://waha.exemplo.com.br");
  await page.getByLabel(/Chave de acesso do (WAHA|Servidor Kytto)/).fill("chave-ficticia-e2e");
  await page.getByRole("button", { name: "Salvar configuração" }).click();
  await expect(page.getByText(/Configuração salva/)).toBeVisible();
  await expect(page.getByText("chave-ficticia-e2e")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Gerar QR code" })).toBeEnabled();
  await page.getByRole("button", { name: "Ligar avisos" }).click();
  await page.getByRole("button", { name: /Confirmar: ligar avisos/ }).click();
  await expect(page.getByText("Avisos ligados", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Desligar avisos" }).click();
  await expect(page.getByText("Avisos desligados", { exact: true })).toBeVisible();
  expect(await semRolagem(page)).toBe(true);
  expect(await semRolagem(page)).toBe(true);
  await page.screenshot({ path: `test-results/mercado-do-dia-${test.info().project.name}.png`, fullPage: true });
  expect(erros).toEqual([]);
});
