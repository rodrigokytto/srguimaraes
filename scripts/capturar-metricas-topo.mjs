import { chromium } from "@playwright/test";

async function main() {
  const BASE_URL = "https://guimaraes.kytto.com.br";
  const loginRes = await fetch(`${BASE_URL}/painel/entrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site: "guimaraes", usuario: "gestor", senha: process.env.SENHA_TESTE_PRD ?? "" }),
  });
  const authData = await loginRes.json();
  const token = authData.token;
  const expiraEm = authData.expiraEm || Date.now() + 86400000;

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1080 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  await page.addInitScript(
    ({ token, expiraEm }) => {
      const payload = JSON.stringify({ token, expiraEm });
      localStorage.setItem("painel-token", payload);
      sessionStorage.setItem("painel-token", payload);
      localStorage.setItem("plataforma-menu", "aberto");
      localStorage.setItem(
        "plataforma:sessao",
        JSON.stringify({
          token,
          tenantId: "guimaraes",
          empresaId: "emp-guimaraes",
          usuarioId: "gestor",
          permissoes: ["*"],
          site: "guimaraes",
          versaoUsuario: 1,
          usuario: "Gestor Geral Guimaraes",
          perfil: "gestor",
        }),
      );
    },
    { token, expiraEm },
  );

  await page.goto(`${BASE_URL}/plataforma/integracoes`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(4000);

  // 1. Capturar Seção de Sincronização por Eventos Internos (EDA)
  const secaoEda = page.locator("section[aria-label='Sincronização por eventos internos']").first();
  if (await secaoEda.isVisible().catch(() => false)) {
    await secaoEda.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoEda.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_sincronizacao_eda_nossagente_ultra.png" });
    console.log("Salvo: evidencia_prd_sincronizacao_eda_nossagente_ultra.png");
  }

  // 2. Capturar Seção de Resumo Métrico
  const secaoResumo = page.locator("section.conexoes-resumo").first();
  if (await secaoResumo.isVisible().catch(() => false)) {
    await secaoResumo.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoResumo.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_58_resumo_metricas.png" });
    console.log("Salvo: evidencia_prd_58_resumo_metricas.png");
  }

  // 3. Capturar primeiro bloco de cartões (zoom nos 4 primeiros cartões com caixas E2E)
  const quatroCartoes = page.locator("section.grupo-integracoes");
  if (await quatroCartoes.isVisible().catch(() => false)) {
    await quatroCartoes.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    // clip dos primeiros 1200px de altura
    await page.screenshot({
      path: "/home/ubuntu/upload/evidencia_prd_detalhe_4_cartoes_e2e.png",
      clip: { x: 0, y: 1200, width: 1440, height: 1100 },
    });
    console.log("Salvo: evidencia_prd_detalhe_4_cartoes_e2e.png");
  }

  await browser.close();
}

main().catch(console.error);
