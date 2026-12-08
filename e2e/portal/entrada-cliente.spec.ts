import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";

/** Sem sessão, o portal do cliente mostra só o acesso: nada de painel de demonstração, propaganda ou barra inferior. */
async function conferirSoLogin(page: Page) {
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  await expect(page.getByLabel("Login", { exact: true })).toBeVisible();
  await expect(page.getByText("Acessar Painel Interativo")).toHaveCount(0);
  await expect(page.getByText("Área Exclusiva do Cliente")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Navegação rápida do App do Cliente" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Autovistoria & Comparador/ })).toHaveCount(0);
}

test("navegador: /cliente sem sessão mostra só o login", async ({ page }) => {
  await page.goto("/cliente?aba=vistorias");
  await conferirSoLogin(page);
});

test("app iOS: sem links de APK/PWA nem saída para o site, e o login abre o portal real", async ({ page, request }) => {
  await page.addInitScript(() => {
    // Mesma ponte que a WKWebView do app iOS registra (MainViewController.swift).
    Object.assign(window, { webkit: { messageHandlers: { casaNovaNative: { postMessage: () => undefined } } } });
  });
  await page.goto("/cliente?aba=vistorias");
  await conferirSoLogin(page);
  await expect(page.getByText(/APK/)).toHaveCount(0);
  await expect(page.getByText(/PWA/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Voltar ao site" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Site da imobiliária" })).toHaveCount(0);

  const login = `entrada-${randomUUID().slice(0, 8)}`;
  const senha = "Senha-cliente-ficticia-E2E";
  const resposta = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const equipe = (await resposta.json()).token;
  const convite = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers: { authorization: `Bearer ${equipe}`, "x-portal-request": "1" },
    data: { nome: "Cliente fictício entrada", login, papel: "locatario" },
  });
  expect(convite.ok(), await convite.text()).toBeTruthy();
  const { codigo } = await convite.json();

  await page.getByRole("button", { name: "Primeiro acesso ou código de recuperação" }).click();
  await page.getByLabel("Código de ativação").fill(codigo);
  await page.getByLabel("Crie sua senha").fill(senha);
  await page.getByRole("button", { name: "Ativar meu acesso", exact: true }).click();
  await page.getByLabel("Login", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Autovistoria Digital & Comparativo Antes x Depois" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir menu lateral completo" }).click();
  await expect(page.getByRole("dialog", { name: "Menu Lateral do Cliente" })).toContainText("Cliente fictício entrada");
  await page
    .getByRole("dialog", { name: "Menu Lateral do Cliente" })
    .getByRole("button", { name: /Consultar boletos e Pix/ })
    .click();
  await expect(page.getByRole("heading", { name: "Boletos e pagamentos" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navegação rápida do App do Cliente" })).toBeVisible();
  await expect(page.getByText(/APK/)).toHaveCount(0);
});
