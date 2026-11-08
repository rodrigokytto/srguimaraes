import { expect, test } from "@playwright/test";
import { NAV_SECTIONS } from "../../apps/site-imobiliaria/src/plataforma/navigation.config";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});

test("menu e busca continuam disponíveis ao rolar a mesa de crédito", async ({ page }) => {
  await page.goto("/plataforma/credito");
  const barra = page.getByRole("region", { name: "Navegação da plataforma", exact: true });
  await expect(barra).toBeVisible();
  await page.getByRole("heading", { name: "Fila de operações", exact: true }).scrollIntoViewIfNeeded();
  await expect(barra).toBeInViewport();
  await barra.getByRole("button", { name: "Buscar uma tela", exact: true }).click();
  const dialogo = page.getByRole("dialog", { name: "Buscar telas", exact: true });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole("button", { name: "Fechar busca de telas", exact: true }).click();
  await expect(dialogo).not.toBeVisible();
});

test("instalação e conexão podem ser consultadas fora da captação", async ({ page }) => {
  await page.goto("/plataforma/credito");
  const painel = page.getByLabel("Aplicativo no celular e tablet", { exact: true });
  await expect(painel).toHaveCount(1);
  await painel.locator("summary").first().click();
  await expect(painel.getByText("Como instalar no iPad, iPhone e Android", { exact: true })).toBeVisible();
});

test("análise de crédito abre sob demanda e conserva valores ao recolher", async ({ page }) => {
  await page.goto("/plataforma/credito");
  const abrir = page.getByText("Viabilidade imobiliária", { exact: true });
  await expect(abrir).toBeVisible();
  const valor = page.getByLabel("Valor do bem para análise (R$)", { exact: true });
  await expect(valor).not.toBeVisible();
  await abrir.click();
  await valor.fill("450000");
  await abrir.click();
  await expect(valor).not.toBeVisible();
  await abrir.click();
  await expect(valor).toHaveValue(/450[.]?000/);
});

test("telas principais cabem na largura do aparelho", async ({ page }) => {
  test.setTimeout(120000);
  for (const secao of NAV_SECTIONS) {
    const rota = secao.path ?? "";
    await page.goto(`/plataforma${rota}`);
    await page.waitForLoadState("networkidle", { timeout: 10000 });
    await expect(page.locator("main h1").first(), rota).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), rota).toBe(true);
  }
});

test("campos do dossiê têm medidas confortáveis para toque", async ({ page }) => {
  await page.goto("/plataforma/credito");
  const gravacoes: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && /\/api\/gestao-portal\/credito[?]/.test(r.url())) gravacoes.push(r.url());
  });
  await page.getByRole("button", { name: "Cadastrar operação", exact: true }).click();
  await expect(page.getByRole("form", { name: "Criar dossiê", exact: true })).toBeVisible();
  expect(gravacoes).toEqual([]);
  const medidas = await page
    .locator(".mesa-credito form input, .mesa-credito form select, .mesa-credito form textarea")
    .evaluateAll((campos) =>
      campos
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && !["checkbox", "radio", "hidden"].includes((e as HTMLInputElement).type);
        })
        .map((e) => ({
          altura: e.getBoundingClientRect().height,
          fonte: Number.parseFloat(getComputedStyle(e).fontSize),
        })),
    );
  expect(medidas.length).toBeGreaterThan(5);
  expect(medidas.every((m) => m.altura >= 44 && m.fonte >= 16)).toBe(true);
});

test("falha no carregamento apresenta recuperação e mantém a navegação", async ({ page }) => {
  await page.route("**/assets/CaptacaoCorretor-*.js", (rota) => rota.abort("failed"));
  await page.goto("/plataforma/captacao");
  await expect(page.getByRole("heading", { name: "Não foi possível abrir esta tela", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Recarregar aplicativo", exact: true })).toBeVisible();
  const barra = page.getByRole("region", { name: "Navegação da plataforma", exact: true });
  await barra.getByRole("button", { name: "Buscar uma tela", exact: true }).click();
  const busca = page.getByRole("dialog", { name: "Buscar telas", exact: true });
  await busca.getByRole("searchbox").fill("mesa de crédito");
  await busca.locator(".plat-busca-ir").first().click();
  await expect(page.getByRole("heading", { name: "Mesa de crédito", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Não foi possível abrir esta tela", exact: true })).toHaveCount(0);
});

test("captação só consulta clientes ao digitar e limpa resultados sem listar a carteira", async ({ page }, info) => {
  const consultas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("pessoas.clientes.pesquisar")) consultas.push(r.postData() ?? "");
  });
  await page.goto("/plataforma/captacao");
  const campo = page.getByRole("searchbox", { name: "Buscar cliente pelo nome ou contato", exact: true });
  await expect(campo).toBeVisible();
  await expect(page.getByText("Digite o nome ou contato para buscar um cliente.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buscar cliente", exact: true })).toBeDisabled();
  await campo.fill("   ");
  await page.waitForTimeout(500);
  expect(consultas).toEqual([]);
  await expect(page.getByRole("list", { name: "Clientes encontrados", exact: true })).toHaveCount(0);

  const nome = `Fictício Busca PWA ${info.project.name} ${Date.now()}`;
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await expect(page.getByRole("heading", { name: `Atendimento de ${nome}`, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trocar cliente", exact: true }).click();
  expect(consultas).toEqual([]);
  await campo.fill(nome);
  const resultados = page.getByRole("list", { name: "Clientes encontrados", exact: true });
  await expect(resultados.getByRole("button", { name: nome, exact: true })).toBeVisible();
  expect(consultas.length).toBeGreaterThan(0);
  expect(consultas.every((c) => c.includes(nome))).toBe(true);
  const quantidade = consultas.length;
  await page.getByRole("button", { name: "Limpar busca", exact: true }).click();
  await expect(campo).toBeEmpty();
  await expect(campo).toBeFocused();
  await expect(resultados).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(consultas).toHaveLength(quantidade);
});

test("busca da captação tem controles de toque e cabe em celular e tablet", async ({ page }, info) => {
  await page.goto("/plataforma/captacao");
  const busca = page.getByRole("region", { name: "Cliente já cadastrado", exact: true });
  await expect(busca).toBeVisible();
  const campo = busca.getByRole("searchbox");
  await expect(campo).toHaveAttribute("enterkeyhint", "search");
  const medidas = await busca.locator("input, button").evaluateAll((controles) =>
    controles.map((e) => ({
      altura: e.getBoundingClientRect().height,
      fonte: Number.parseFloat(getComputedStyle(e).fontSize),
    })),
  );
  expect(medidas.every((m) => m.altura >= 48)).toBe(true);
  expect(medidas[0]?.fonte).toBeGreaterThanOrEqual(16);
  await expect(page.locator('.campo-atalhos a[aria-current="page"]')).toHaveText("Clientes");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await busca.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("busca-clientes.png"), fullPage: true });
});
