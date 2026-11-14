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

test("telas principais cabem na largura do aparelho", async ({ context, page }) => {
  test.setTimeout(180000);
  await page.goto("/plataforma");
  const sessao = await page.evaluate(() => sessionStorage.getItem("painel-token"));
  expect(sessao).toBeTruthy();

  const rotas = new Set(NAV_SECTIONS.map(({ path }) => (path ?? "").split("?")[0]));
  for (const rota of rotas) {
    // Uma aba por tela evita que uma atualização tardia de URL no WebKit interrompa a próxima rota.
    const tela = await context.newPage();
    try {
      await tela.addInitScript((s) => sessionStorage.setItem("painel-token", s ?? ""), sessao);
      await tela.goto(`/plataforma${rota}`, { waitUntil: "domcontentloaded" });
      await expect(tela.locator("main h1").first(), rota).toBeVisible();
      if (rota === "/estudio-videos") await expect(tela).toHaveURL(/\/estudio-videos\?projeto=/);
      const largura = await tela.evaluate(() => ({
        cabe: document.documentElement.scrollWidth <= innerWidth + 2,
        excedentes: Array.from(document.querySelectorAll("main *"))
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 2)
          .slice(0, 12)
          .map((el) => ({ classe: el.className, largura: el.getBoundingClientRect().width })),
      }));
      expect(largura.cabe, `${rota}: ${JSON.stringify(largura.excedentes)}`).toBe(true);
    } finally {
      await tela.close();
    }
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

test("boletos carregados cabem na tela e filtros não repetem a consulta", async ({ page }) => {
  let consultas = 0;
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.endsWith("/boletos/listar")) consultas++;
  });
  await page.goto("/plataforma/boletos");
  const tabela = page.locator(".tabela-boletos");
  await expect(tabela).toBeVisible();
  await page.getByRole("button", { name: /^Pendentes \(/ }).click();
  await expect(tabela).toBeVisible();
  await page.getByRole("button", { name: /^Todos \(/ }).click();
  await expect(tabela).toBeVisible();
  expect(consultas).toBe(1);
  const regiao = page.getByRole("region", { name: "Tabela de boletos", exact: true });
  if (await regiao.evaluate((el) => el.scrollWidth > el.clientWidth)) {
    await regiao.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => regiao.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
