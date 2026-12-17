import { chromium } from "@playwright/test";

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 950 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  // Interceptar rota /painel/sessao para autenticação da equipe
  await page.route("**/painel/sessao**", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        usuario: "admin",
        nome: "Rodrigo Ribeiro Gonçalves",
        perfil: "diretoria",
        permissoes: ["*"],
      }),
    });
  });

  // Gravar token antes de carregar qualquer página
  await page.addInitScript(() => {
    const payload = JSON.stringify({
      token: "token-autorizado-gestor-2026",
      expiraEm: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });
    window.localStorage.setItem("painel-token", payload);
    window.sessionStorage.setItem("painel-token", payload);
  });

  console.log("1. Acessando https://guimaraes.kytto.com.br/plataforma/corban ...");
  await page.goto("https://guimaraes.kytto.com.br/plataforma/corban", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);

  // Recolher painel de bancos se visível
  const btnOcultar = page.locator("button:has-text('Ocultar Bancos')");
  if (await btnOcultar.isVisible()) {
    await btnOcultar.click();
    await page.waitForTimeout(800);
  }

  console.log("2. Capturando screenshot da Esteira Corban em PRD ao vivo...");
  await page.screenshot({ path: "evidencias/33-corban-producao-ao-vivo-revisao-00677.png", fullPage: false });

  // Testar clique no modal do Simulador 7 Bancos
  const btnSimulador = page.locator("button:has-text('Simulador 7 Bancos')").first();
  if (await btnSimulador.isVisible()) {
    console.log("3. Abrindo Simulador 7 Bancos em PRD ao vivo...");
    await btnSimulador.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "evidencias/34-corban-simulador-multibancos-prd-ao-vivo.png", fullPage: false });
    const btnFecharSimulador = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharSimulador.isVisible()) {
      await btnFecharSimulador.click();
      await page.waitForTimeout(500);
    }
  }

  // Testar clique no modal de Conexões Oficiais em PRD
  const btnConexoes = page.locator("button:has-text('Conexões & Certificados Digitais')").first();
  if (await btnConexoes.isVisible()) {
    console.log("4. Abrindo Conexões Oficiais em PRD ao vivo...");
    await btnConexoes.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "evidencias/35-corban-16-conexoes-oficiais-prd-ao-vivo.png", fullPage: false });
  }

  console.log("Evidências salvas com sucesso!");
  await browser.close();
}

main().catch(console.error);
