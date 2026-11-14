import { randomUUID } from "node:crypto";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";

// Menu modular (Módulo → Domínio → Tela): toda rota da plataforma abre no módulo e domínio certos, com o item
// destacado e sem nada no domínio "Outros"; cada perfil vê só os módulos que lhe cabem e entra no certo.

const SENHA_ADMIN = "Senha-equipe-ficticia-E2E";

async function token(request: APIRequestContext, usuario = "admin", senha = SENHA_ADMIN) {
  const r = await request.post("/painel/entrar", { data: { site: "casanova", usuario, senha } });
  expect(r.ok(), `entrar como ${usuario}`).toBeTruthy();
  return (await r.json()) as { token: string; expiraEm: string };
}
async function entrarComo(page: Page, sessao: { token: string; expiraEm: string }) {
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  return erros;
}
const cartaoModulo = (page: Page) => page.getByRole("button", { name: /^Módulo: .*Trocar de módulo$/ });
async function modulosVisiveis(page: Page) {
  await cartaoModulo(page).click();
  const nomes = await page.getByRole("list", { name: "Módulos" }).getByRole("button").allInnerTexts();
  await page.keyboard.press("Escape");
  return nomes.map((n) =>
    n
      .replace(/\s+/g, " ")
      .replace(/,?\s*\d+( avisos)?/g, "")
      .trim(),
  );
}

/** rota (sem /plataforma) | módulo | tela destacada */
const ROTAS: [string, string | null, string][] = [
  ["", null, "Hoje"],
  ["/pedidos", "Imobiliária", "Pedidos"],
  ["/funil", "Imobiliária", "Funil de atendimento"],
  ["/agenda", "Imobiliária", "Agenda de visitas"],
  ["/clientes", "Imobiliária", "Contatos do site"],
  ["/imoveis", "Imobiliária", "Imóveis"],
  ["/imoveis/inexistente", "Imobiliária", "Imóveis"],
  ["/importar", "Imobiliária", "Feed e importação"],
  ["/site", "Imobiliária", "Site e portais"],
  ["/indicadores", "Imobiliária", "Indicadores"],
  ["/estudio-videos", "Imobiliária", "Estúdio de vídeos"],
  ["/operacao-imobiliaria", "Imobiliária", "Operação imobiliária"],
  ["/agentes", "Imobiliária", "Agentes e processos"],
  ["/mercado", "Imobiliária", "Mercado do dia"],
  ["/mercado-regiao", "Imobiliária", "Mercado da região"],
  ["/oportunidades", "Imobiliária", "Radar de oportunidades"],
  ["/leiloes", "Imobiliária", "Radar de oportunidades"],
  ["/demanda", "Imobiliária", "Radar de demanda"],
  ["/grafo", "Imobiliária", "Grafo"],
  ["/cliente-360", "Relacionamento", "Cliente 360"],
  ["/cliente-360/inexistente", "Relacionamento", "Cliente 360"],
  ["/clientes-360", "Relacionamento", "Cliente 360"],
  ["/clientes-360/inexistente", "Relacionamento", "Cliente 360"],
  ["/cliente-360/inicial", "Relacionamento", "Cadastro inicial"],
  ["/cliente-360/revisao", "Relacionamento", "Fila de revisão"],
  ["/cliente-360/segmentos", "Relacionamento", "Segmentos"],
  ["/captacao", "Relacionamento", "Captação pelo celular"],
  ["/negocios", "Relacionamento", "Central de negócios"],
  ["/atendimento", "Relacionamento", "Atendimento WhatsApp"],
  ["/credito", "Crédito e financeiro", "Mesa de crédito"],
  ["/analise-credito", "Crédito e financeiro", "Análise de crédito"],
  ["/portal-clientes", "Crédito e financeiro", "Portal e financeiro"],
  ["/erp", "ERP", "Visão Geral & Hoje"],
  ["/erp?tab=operacao_dia&area=resolve_servicos", "ERP", "Ordens de Serviço (OS 360)"],
  ["/fiscal", "Crédito e financeiro", "NFS-e e recibos"],
  ["/construtora", "Construtora", "Obras"],
  ["/construtora/inteligencia", "Construtora", "Inteligência da construtora"],
  ["/construtora/suprimentos", "Construtora", "Suprimentos"],
  ["/otica", "Ótica", "Ótica"],
  ["/usuarios", "Administração e TI", "Usuários e permissões"],
  ["/privacidade", "Administração e TI", "Privacidade e PLD"],
  ["/integracoes", "Administração e TI", "Integrações"],
  ["/dados", "Administração e TI", "Dados e grafo"],
  ["/documentos", "Administração e TI", "Documentos"],
  ["/cerebro", "Administração e TI", "Cérebro e IA"],
  ["/conhecimento", "Administração e TI", "Base de documentos"],
  ["/automacoes", "Administração e TI", "Automações e execuções"],
];

test("toda rota abre no módulo e no domínio certos, com o item destacado e Outros vazio", async ({
  page,
  request,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("celular"), "a gaveta do celular tem teste próprio");
  test.setTimeout(240_000);
  const erros = await entrarComo(page, await token(request));
  const menu = page.getByRole("navigation", { name: "Menu da plataforma" });
  const checklist: string[] = [];
  for (const [rota, modulo, tela] of ROTAS) {
    await page.goto(`/plataforma${rota}`);
    if (testInfo.project.name.startsWith("prd-") && ["/analise-credito", "/documentos"].includes(rota)) {
      await expect(page.getByRole("region", { name: "Módulo aguardando ativação" }), rota).toBeVisible();
      await expect(menu.getByRole("link", { name: tela, exact: true }), rota).toHaveCount(0);
      checklist.push(`/plataforma${rota} → ativação pendente sem armazenamento privado`);
      continue;
    }
    const destaque = menu.locator('a[aria-current="page"]');
    await expect(destaque, rota).toHaveCount(1);
    await expect(destaque.locator(".rotulo"), rota).toHaveText(tela);
    if (modulo) await expect(cartaoModulo(page), rota).toHaveAccessibleName(`Módulo: ${modulo}. Trocar de módulo`);
    await expect(menu.getByRole("button", { name: "Outros" }), rota).toHaveCount(0);
    checklist.push(`/plataforma${rota} → ${modulo ?? "Início"} › ${tela}`);
  }
  await testInfo.attach("rotas-testadas.txt", { body: checklist.join("\n"), contentType: "text/plain" });
  expect(erros).toEqual([]);
});

test("trocar de módulo atualiza o menu sem recarregar e abre a tela inicial dele", async ({
  page,
  request,
}, testInfo) => {
  test.skip(testInfo.project.name.includes("celular"), "a gaveta do celular tem teste próprio");
  await entrarComo(page, await token(request));
  await page.goto("/plataforma/pedidos");
  await page.evaluate(() => {
    (window as unknown as { semRecarga: boolean }).semRecarga = true;
  });
  expect(await modulosVisiveis(page)).toEqual([
    "Imobiliária",
    "Relacionamento",
    "Crédito e financeiro",
    "Construtora",
    "Ótica",
    "ERP",
    "Administração e TI",
  ]);
  const iniciais: [string, string][] = [
    ["Relacionamento", "/plataforma/cliente-360"],
    ["Crédito e financeiro", "/plataforma/credito"],
    ["Construtora", "/plataforma/construtora"],
    ["Ótica", "/plataforma/otica"],
    ["ERP", "/plataforma/erp"],
    ["Administração e TI", "/plataforma/integracoes"],
    ["Imobiliária", "/plataforma/pedidos"],
  ];
  const menu = page.getByRole("navigation", { name: "Menu da plataforma" });
  for (const [modulo, url] of iniciais) {
    await cartaoModulo(page).click();
    await page.getByRole("list", { name: "Módulos" }).getByRole("button", { name: modulo }).click();
    await expect(page).toHaveURL(url);
    await expect(cartaoModulo(page)).toHaveAccessibleName(`Módulo: ${modulo}. Trocar de módulo`);
  }
  // Um módulo por vez: com a Imobiliária ativa, telas da Ótica não aparecem no menu.
  await expect(menu.getByRole("link", { name: /^Pedidos(?:\s*,\s*\d+\s+novos)?$/ })).toBeVisible();
  // (a Ótica pode estar em Recentes, que atravessa módulos; os domínios mostram só o módulo ativo)
  await expect(menu.locator(".plat-dominios").getByRole("link", { name: "Ótica", exact: true })).toHaveCount(0);
  await expect(menu.locator(".plat-dominios").getByRole("link", { name: "Obras", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { semRecarga?: boolean }).semRecarga)).toBe(true);

  // Domínio recolhível e lembrado na volta.
  await page.goto("/plataforma/funil");
  await expect(menu.getByRole("button", { name: /^(Expandir|Recolher) menu$/ })).toBeVisible();
  if (await menu.getByRole("button", { name: "Expandir menu", exact: true }).isVisible())
    await menu.getByRole("button", { name: "Expandir menu", exact: true }).click();
  await menu.getByRole("button", { name: "Gestão e mercado" }).click();
  await expect(menu.getByRole("link", { name: "Grafo", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(menu.getByRole("button", { name: /^(Expandir|Recolher) menu$/ })).toBeVisible();
  if (await menu.getByRole("button", { name: "Expandir menu", exact: true }).isVisible())
    await menu.getByRole("button", { name: "Expandir menu", exact: true }).click();
  await expect(menu.getByRole("link", { name: "Grafo", exact: true })).toHaveCount(0);
  await menu.getByRole("button", { name: "Gestão e mercado" }).click();
  await expect(menu.getByRole("link", { name: "Grafo", exact: true })).toBeVisible();

  // Busca global atravessa módulos e fixa favoritos.
  await page.keyboard.press("Control+k");
  const busca = page.getByRole("dialog", { name: "Buscar telas" });
  await busca.getByRole("searchbox").fill("supriment");
  await busca.getByRole("button", { name: "Fixar Suprimentos nos favoritos" }).click();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/plataforma/construtora/suprimentos");
  await expect(cartaoModulo(page)).toHaveAccessibleName("Módulo: Construtora. Trocar de módulo");
  await page.goto("/plataforma/pedidos");
  await expect(menu.getByRole("link", { name: "Suprimentos", exact: true })).toBeVisible();
  await expect(menu.getByRole("button", { name: /^(Expandir|Recolher) menu$/ })).toBeVisible();
  if (await menu.getByRole("button", { name: "Expandir menu", exact: true }).isVisible())
    await menu.getByRole("button", { name: "Expandir menu", exact: true }).click();
  // Recentes: a tela anterior fica no rodapé.
  await expect(menu.locator(".plat-recentes").getByRole("link", { name: "Suprimentos" })).toHaveCount(0);
  await expect(menu.locator(".plat-recentes").getByRole("link").first()).toBeVisible();
});

/** perfil | módulos | entrada */
const PERFIS: [string, string[], string][] = [
  ["operacao", ["Imobiliária", "Relacionamento", "Crédito e financeiro", "Administração e TI"], "/plataforma"],
  [
    "financeiro",
    ["Imobiliária", "Relacionamento", "Crédito e financeiro", "Construtora", "Administração e TI"],
    "/plataforma",
  ],
  [
    "consulta",
    ["Imobiliária", "Relacionamento", "Crédito e financeiro", "Construtora", "Administração e TI"],
    "/plataforma",
  ],
  ["otica_atendente", ["Relacionamento", "Ótica"], "/plataforma/otica"],
  ["otica_optometrista", ["Relacionamento", "Ótica"], "/plataforma/otica"],
  ["construtora_engenheiro", ["Relacionamento", "Construtora"], "/plataforma/construtora"],
  ["construtora_mestre", ["Construtora"], "/plataforma/construtora"],
  ["construtora_comercial", ["Relacionamento", "Construtora"], "/plataforma/construtora"],
  ["atendente", ["Relacionamento"], "/plataforma/atendimento"],
  ["analista_credito", ["Crédito e financeiro", "Administração e TI"], "/plataforma/analise-credito"],
  ["gestor_ia", ["Administração e TI"], "/plataforma/cerebro"],
];

test("cada perfil vê só os seus módulos e entra no módulo certo", async ({ browser, request }, testInfo) => {
  test.skip(testInfo.project.name.includes("celular"), "a gaveta do celular tem teste próprio");
  test.setTimeout(180_000);
  const admin = await token(request);
  for (const [perfil, modulos, entrada] of PERFIS) {
    const login = `e2e-${perfil.replace(/_/g, "-")}-${randomUUID().slice(0, 6)}`;
    const senha = `Senha-ficticia-${randomUUID()}`;
    const criado = await request.post("/painel/usuarios", {
      headers: { authorization: `Bearer ${admin.token}` },
      data: { nome: `Pessoa ${perfil}`, login, perfil, senha },
    });
    expect(criado.ok(), `criar ${perfil}`).toBeTruthy();
    const contexto = await browser.newContext({ locale: "pt-BR" });
    const page = await contexto.newPage();
    await entrarComo(page, await token(request, login, senha));
    await page.goto("/plataforma");
    if (testInfo.project.name.startsWith("prd-") && perfil === "analista_credito") {
      await expect(page, perfil).toHaveURL("/plataforma");
      const menu = page.getByRole("navigation", { name: "Menu da plataforma" });
      await expect(menu.getByRole("link", { name: "Análise de crédito", exact: true })).toHaveCount(0);
      await expect(menu.getByRole("link", { name: "Documentos", exact: true })).toHaveCount(0);
      await page.goto("/plataforma/analise-credito");
      await expect(page.getByRole("region", { name: "Módulo aguardando ativação" })).toBeVisible();
      await contexto.close();
      continue;
    }
    await expect(page, perfil).toHaveURL(entrada);
    await expect(cartaoModulo(page), perfil).toBeVisible();
    expect(await modulosVisiveis(page), perfil).toEqual(modulos);
    const expandir = page.getByRole("button", { name: "Expandir menu", exact: true });
    if (await expandir.isVisible()) await expandir.click();
    await expect(
      page.getByRole("navigation", { name: "Menu da plataforma" }).getByText(`Pessoa ${perfil}`),
    ).toBeVisible();
    await contexto.close();
  }
});

test("no celular a gaveta abre com o seletor de módulo no topo", async ({ page, request }, testInfo) => {
  test.skip(!testInfo.project.name.includes("celular"), "só no celular");
  await entrarComo(page, await token(request));
  await page.goto("/plataforma/cliente-360");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("navigation", { name: "Menu da plataforma" });
  await expect(cartaoModulo(page)).toBeInViewport();
  await expect(cartaoModulo(page)).toHaveAccessibleName("Módulo: Relacionamento. Trocar de módulo");
  await cartaoModulo(page).click();
  await page.getByRole("list", { name: "Módulos" }).getByRole("button", { name: "Construtora" }).click();
  await expect(page).toHaveURL("/plataforma/construtora");
  await expect(menu).not.toBeInViewport();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(menu.locator('a[aria-current="page"]')).toHaveText("Obras");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
});
