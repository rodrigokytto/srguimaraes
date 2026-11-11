import { expect, test } from "@playwright/test";

// Fumaça do site da imobiliária: as páginas principais abrem e mostram os imóveis do acervo.

test("a página inicial abre com a busca escrita", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Encontre seu imóvel");
  await expect(page.getByRole("heading", { name: /Destaques da/ })).toBeVisible();
  const largura = await page.evaluate(() => ({
    janela: window.innerWidth,
    conteudo: document.documentElement.scrollWidth,
  }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
  const abrirMenu = page.getByRole("button", { name: "Abrir menu", exact: true });
  if (await abrirMenu.isVisible()) {
    await abrirMenu.click();
    await expect(
      page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Área do cliente" }),
    ).toBeVisible();
  }
});

test("a busca lista imóveis", async ({ page }) => {
  await page.goto("/imoveis");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Imóveis");
  const resultados = page.getByRole("region", { name: "Resultados" });
  await expect(resultados.locator("a.cartao-link").first()).toBeVisible();
});

test("o detalhe do imóvel abre a partir da busca", async ({ page }) => {
  await page.goto("/imoveis");
  await page.getByRole("region", { name: "Resultados" }).locator("a.cartao-link").first().click();
  await expect(page).toHaveURL(/\/imovel\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("assistente público consulta o acervo e mantém a alternativa determinística", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir o assistente do site" }).click();
  const dialogo = page.getByRole("dialog", { name: /Assistente da/ });
  await expect(dialogo).toContainText("Busca no catálogo publicado da Casa Nova");
  await expect(dialogo).toContainText("Confirme disponibilidade e valores com a equipe.");
  await dialogo.getByLabel("Sua mensagem").fill("quero uma casa");
  await dialogo.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(dialogo.locator(".do-assistente").last()).toContainText("Encontrei");
  await expect(dialogo.locator(".assistente-cartoes li").first()).toBeVisible();
  await dialogo.getByRole("button", { name: "Fechar o assistente" }).click();
  await expect(page.getByRole("button", { name: "Abrir o assistente do site" })).toBeVisible();
});

test("favoritos explicam custos e base de área sem prometer avaliação de mercado", async ({ page }) => {
  await page.goto("/imoveis");
  const cartoes = page.getByRole("region", { name: "Resultados" }).locator("article.cartao");
  await cartoes
    .nth(0)
    .getByRole("button", { name: /favorit/i })
    .click();
  await cartoes
    .nth(1)
    .getByRole("button", { name: /favorit/i })
    .click();
  await page.goto("/favoritos");
  await expect(page.getByRole("region", { name: "Guia de decisão" })).toBeVisible();
  await page.getByRole("button", { name: /Comparar 2 imóveis/ }).click();
  await expect(page.getByRole("rowheader", { name: "Venda por m²", exact: true })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Dados a confirmar", exact: true })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Aluguel + condomínio + IPTU/mês", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("anúncio informa atualização sem afirmar confirmação de disponibilidade", async ({ page }) => {
  await page.goto("/imoveis");
  await page.getByRole("region", { name: "Resultados" }).locator("a.cartao-link").first().click();
  await expect(page.locator(".detalhe-acoes")).toContainText(
    /Anúncio atualizado|Reservado|Disponibilidade a confirmar/,
  );
  await expect(page.locator(".detalhe-acoes")).not.toContainText("Disponível (conf.");
});

test("login ignora credenciais da URL e descarta o atalho local antigo", async ({ page }) => {
  test.skip(!!process.env.E2E_URL, "Teste de autenticação restrito ao ambiente local.");
  await page.addInitScript(() => {
    localStorage.setItem("imob_biometria_usuario", "conta-ficticia");
    localStorage.setItem("imob_biometria_token", "token-ficticio");
    localStorage.setItem("imob_biometria_expira", String(Date.now() + 60_000));
  });
  const tentativas: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/painel/entrar") tentativas.push(r.method());
  });
  await page.goto("/painel?autologin=1&u=teste-local&s=ficticia");
  await expect(page.getByLabel("Usuário", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Senha", { exact: true })).toHaveValue("");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("imob_biometria_token"))).toBeNull();
  expect(tentativas).toHaveLength(0);
});

test("cadastro salva com medidas e contagens vazias", async ({ page }) => {
  test.skip(!!process.env.E2E_URL, "Criação fictícia restrita ao servidor local de testes.");
  await page.addInitScript(() => {
    localStorage.setItem("imob_biometria_token", "token-ficticio-antigo");
    localStorage.setItem("imob_biometria_expira", String(Date.now() + 60000));
    localStorage.setItem("imob_biometria_usuario", "usuario-ficticio");
  });
  await page.goto("/painel?autologin=1&usuario=usuario-ficticio&senha=senha-ficticia");
  await expect(page).toHaveURL((url) => url.pathname === "/painel" && !url.search);
  await expect(page.getByLabel("Usuário", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Senha", { exact: true })).toHaveValue("");
  await expect(page.getByRole("button", { name: /Face ID|Touch ID|Entrar como administrador/i })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("imob_biometria_token"))).toBeNull();
  await page.getByLabel(/Usuário/i).fill("admin");
  const senha = page.getByLabel("Senha", { exact: true });
  await senha.fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Ver senha", exact: true }).click();
  await expect(senha).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar senha", exact: true }).click();
  await expect(senha).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Área da equipe", exact: true })).toBeHidden();
  await page.goto("/painel/imoveis/novo");
  await page.locator("#ed-titulo").fill("Casa fictícia para teste de campos vazios");
  await page.locator("#ed-bairro").fill("Centro");
  for (const campo of ["quartos", "suites", "banheiros", "vagas"])
    await expect(page.locator(`#ed-${campo}`)).toHaveValue("");
  const resposta = page.waitForResponse((r) => r.url().includes("imobiliaria.admin.imoveis.salvar"));
  await page
    .getByRole("button", { name: /Salvar/ })
    .first()
    .click();
  expect((await resposta).ok()).toBe(true);
  await expect(page).not.toHaveURL(/\/novo$/);
});

test("mapa público trata títulos como texto e não inventa coordenadas fora da região", async ({ page }) => {
  let foraDaRegiao = false;
  const titulo = '<img src=x onerror="window.__mapaInjetado=1"> Teste fictício';
  await page.route("**/trpc/*", async (route) => {
    if (!route.request().url().includes("imobiliaria.publico.detalhe")) return route.continue();
    const resposta = await route.fetch();
    const corpo = await resposta.json();
    for (const item of Array.isArray(corpo) ? corpo : [corpo]) {
      const imovel = item.result?.data?.imovel;
      if (imovel)
        Object.assign(imovel, {
          titulo,
          bairro: "Centro",
          cidade: foraDaRegiao ? "Cuiabá" : "Tangará da Serra",
          uf: "MT",
        });
    }
    await route.fulfill({ response: resposta, json: corpo });
  });
  await page.goto("/imoveis");
  await page.getByRole("region", { name: "Resultados" }).locator("a.cartao-link").first().click();
  await expect(page.locator(".leaflet-popup-content")).toContainText(titulo);
  await expect(page.locator(".leaflet-popup-content img")).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { __mapaInjetado?: number }).__mapaInjetado)).toBeUndefined();
  foraDaRegiao = true;
  await page.reload();
  await expect(
    page.getByText("Localização no mapa ainda não verificada. Consulte a equipe sobre o endereço."),
  ).toBeVisible();
  await expect(page.locator(".leaflet-container")).toHaveCount(0);
});

test("aviso de privacidade e navegação móvel permanecem acessíveis sem sobreposição", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/");
  const aviso = page.getByRole("region", { name: "Aviso de privacidade" });
  const navegacao = page.getByRole("navigation", { name: "Navegação rápida móvel" });
  await expect(aviso).toBeVisible();
  await expect(navegacao).toBeVisible();
  const avisoBox = await aviso.boundingBox();
  const navBox = await navegacao.boundingBox();
  expect(avisoBox!.y + avisoBox!.height).toBeLessThanOrEqual(navBox!.y);
  await page.getByRole("button", { name: "Entendi", exact: true }).click();
  await expect(aviso).toBeHidden();
  await navegacao.getByRole("link", { name: "Buscar", exact: true }).click();
  await expect(page).toHaveURL(/\/imoveis$/);
  await page.getByRole("button", { name: "Abrir o assistente do site" }).click();
  await expect(page.getByRole("dialog", { name: /Assistente da/ })).toBeVisible();
});
