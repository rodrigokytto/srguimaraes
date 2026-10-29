import { expect, test } from "@playwright/test";

async function entrar(page: import("@playwright/test").Page, request: import("@playwright/test").APIRequestContext) {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
}

test("integrações: todo box abre a configuração, edita, testa e adiciona do catálogo público", async ({
  page,
  request,
}, info) => {
  await entrar(page, request);
  await page.goto("/plataforma/integracoes?locale=pt-BR");
  await expect(page.getByRole("heading", { name: "Central de integrações" })).toBeVisible();

  // Todo cartão tem o botão de configurar.
  const cartoes = page.locator("article.conexao-cartao");
  const total = await cartoes.count();
  expect(total).toBeGreaterThan(20);
  await expect(page.getByRole("button", { name: /^Configurar / })).toHaveCount(total);

  // Clicar no cartão abre a gaveta; editar o cartão e salvar muda o box.
  const rd = cartoes.filter({ has: page.getByRole("heading", { name: /RD Station/ }) }).first();
  await rd.locator("p").first().click();
  const gaveta = page.getByRole("dialog", { name: "Configurar integração" });
  await expect(gaveta).toBeVisible();
  await expect(page).toHaveURL(/configurar=rdstation/);
  await gaveta.getByLabel("Nome", { exact: true }).fill("RD Station · marketing da Casa Nova");
  await gaveta.getByRole("button", { name: "Conexão" }).click();
  // Chave falsa montada em partes para o gitleaks não confundir com chave real.
  await gaveta.getByLabel(/Nome do segredo no cofre/).fill(["sk", "live", "51HxQ2bLkdj39dkf02kdmQpZ"].join("_"));
  await gaveta.getByRole("button", { name: "Salvar configuração" }).click();
  await expect(gaveta.getByRole("alert")).toContainText("nunca a chave");
  await gaveta.getByLabel(/Nome do segredo no cofre/).fill("casanova-rdstation-token");
  await gaveta.getByRole("button", { name: "Salvar configuração" }).click();
  // Só o aviso: o quadro do último teste de conexão (de uma rodada anterior) também lista "Configuração salva".
  await expect(gaveta.getByRole("status").filter({ hasText: /^Configuração salva\.$/ })).toBeVisible();
  await gaveta.getByRole("button", { name: "Testar conexão" }).click();
  await expect(gaveta.getByText(/Conferência local/)).toBeVisible();
  await gaveta.getByRole("button", { name: "Histórico" }).click();
  await expect(gaveta.getByText("Configuração salva", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: info.outputPath("integracao-configuracao.png"), fullPage: false });
  await page.keyboard.press("Escape");
  await expect(gaveta).toBeHidden();
  await expect(page.getByRole("heading", { name: "RD Station · marketing da Casa Nova" })).toBeVisible();

  // Adicionar do catálogo: abre a configuração da nova integração. O servidor é o mesmo nos dois projetos,
  // então cada um adiciona uma integração diferente.
  const celular = info.project.name.includes("celular");
  const [busca, titulo, id] = celular
    ? ["telegram", /Telegram · avisos/, "p-telegram"]
    : ["agenda", /Google Agenda · visitas/, "p-google-agenda"];
  await page.getByRole("button", { name: "Adicionar integração" }).click();
  const catalogo = page.getByRole("dialog", { name: "Adicionar integração" });
  await catalogo.getByLabel(/Buscar/).fill(busca);
  await expect(catalogo.getByRole("heading", { name: titulo })).toBeVisible();
  await page.screenshot({ path: info.outputPath("integracao-catalogo.png"), fullPage: false });
  await catalogo
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: titulo }) })
    .getByRole("button", { name: "Adicionar" })
    .click();
  await expect(page.getByRole("dialog", { name: "Configurar integração" })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`configurar=${id}`));
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("integracoes-lista.png"), fullPage: true });
});
