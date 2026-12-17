import { expect, test } from "@playwright/test";

test("cadastra, usa e revoga uma passkey com verificação do autenticador", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const senha = "Senha-equipe-ficticia-E2E";
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  const origemInvalida = await request.post("/painel/passkeys/entrada/iniciar", {
    data: { site: "guimaraes" },
    headers: { origin: "https://outro.example.com" },
  });
  expect(origemInvalida.status()).toBe(401);
  async function sair() {
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "Sair", exact: true }).click();
  }
  await page.goto("/plataforma/usuarios#minha-senha");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const nome = `Autenticador virtual ${test.info().project.name}`;
  const painel = page.getByRole("region", { name: "Passkeys" });
  await painel.getByLabel("Nome da passkey").fill(nome);
  await painel.getByLabel("Senha atual para passkeys").fill(senha);
  await painel.getByRole("button", { name: "Cadastrar passkey" }).click();
  await expect(painel.getByText(nome, { exact: false })).toBeVisible();
  await sair();
  const confirmacao = page.waitForResponse((r) => r.url().endsWith("/painel/passkeys/entrada/concluir"));
  await page.getByRole("button", { name: "Entrar com passkey", exact: true }).click();
  const entrada = await confirmacao;
  expect(entrada.status()).toBe(200);
  await expect(page).toHaveURL(/\/plataforma\/?$/);
  const replay = await request.post("/painel/passkeys/entrada/concluir", {
    data: entrada.request().postDataJSON(),
    headers: { origin: new URL(baseURL).origin },
  });
  expect(replay.status()).toBe(401);
  await page.goto("/plataforma/usuarios#minha-senha");
  await painel.getByLabel("Senha atual para passkeys").fill(senha);
  await painel.getByRole("button", { name: `Remover passkey ${nome}` }).click();
  await expect(painel.getByText(nome, { exact: false })).toHaveCount(0);
  await sair();
  await page.getByRole("button", { name: "Entrar com passkey", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Não foi possível usar a passkey");
});
