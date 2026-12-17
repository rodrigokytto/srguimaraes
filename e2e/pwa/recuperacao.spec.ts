import { expect, test } from "@playwright/test";

// As respostas de rede são controladas neste arquivo; os demais ensaios PWA mantêm o worker ativo.
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page, request }) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript(
    (sessao) => sessionStorage.setItem("painel-token", JSON.stringify(sessao)),
    await resposta.json(),
  );
});

test("recuperação de rede confere novamente antes de anunciar disponibilidade", async ({ page, context }) => {
  let atrasar = false;
  let liberar = () => {};
  const espera = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  await page.route("**/saude", async (rota) => {
    if (atrasar) await espera;
    await rota.fulfill({ status: 200, body: "{}" });
  });
  await page.goto("/plataforma/credito");
  const painel = page.getByLabel("Aplicativo no celular e tablet", { exact: true });
  await expect(painel.locator("summary").first()).toContainText("Sistema disponível");
  await context.setOffline(true);
  await expect(painel.locator("summary").first()).toContainText("Sem internet");
  atrasar = true;
  await context.setOffline(false);
  try {
    await expect(painel.locator("summary").first()).toContainText("Conferindo conexão");
  } finally {
    liberar();
  }
  await expect(painel.locator("summary").first()).toContainText("Sistema disponível");
});

test("falha do servidor permite conferir novamente sem recarregar o formulário", async ({ page }) => {
  let disponivel = false;
  await page.route("**/saude", (rota) => rota.fulfill({ status: disponivel ? 200 : 503, body: "{}" }));
  await page.goto("/plataforma/credito");
  const painel = page.getByLabel("Aplicativo no celular e tablet", { exact: true });
  await painel.locator("summary").first().click();
  await expect(painel.getByText("Servidor indisponível", { exact: false })).toBeVisible();
  await page.getByText("Viabilidade imobiliária", { exact: true }).click();
  const valor = page.getByLabel("Valor do bem para análise (R$)", { exact: true });
  await valor.fill("450000");
  disponivel = true;
  await painel.getByRole("button", { name: "Verificar conexão novamente", exact: true }).click();
  await expect(painel.getByText("Servidor disponível.", { exact: false })).toBeVisible();
  await expect(valor).toHaveValue(/450[.]?000/);
});

test("instalação recusada pelo navegador explica como continuar sem erro não tratado", async ({ page }, info) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.goto("/plataforma/credito");
  const painel = page.getByLabel("Aplicativo no celular e tablet", { exact: true });
  await painel.locator("summary").first().click();
  await page.evaluate(() => {
    const evento = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(evento, {
      prompt: async () => {
        throw new Error("Falha fictícia");
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    });
    window.dispatchEvent(evento);
  });
  await painel.getByRole("button", { name: "Instalar aplicativo Guimarães", exact: true }).click();
  await expect(painel.getByText("Não foi possível iniciar a instalação.", { exact: false })).toBeVisible();
  expect(erros).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await painel.screenshot({ path: info.outputPath("recuperacao-instalacao.png") });
});

test("instalação em andamento bloqueia repetição e conclusão remove convite", async ({ page }) => {
  await page.goto("/plataforma/credito");
  const painel = page.getByLabel("Aplicativo no celular e tablet", { exact: true });
  await painel.locator("summary").first().click();
  await page.evaluate(() => {
    const evento = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(evento, {
      prompt: async () => {},
      userChoice: new Promise((resolve) =>
        window.addEventListener("teste-concluir-instalacao", () => resolve({ outcome: "accepted" }), { once: true }),
      ),
    });
    window.dispatchEvent(evento);
  });
  await painel.getByRole("button", { name: "Instalar aplicativo Guimarães", exact: true }).click();
  await expect(painel.getByRole("button", { name: "Aguardando instalação…", exact: true })).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event("teste-concluir-instalacao")));
  await expect(painel.getByText("Instalação solicitada.", { exact: true })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(painel.getByText("Aplicativo instalado.", { exact: false })).toBeVisible();
  await expect(painel.getByText("Como instalar no iPad, iPhone e Android", { exact: true })).toHaveCount(0);
});
