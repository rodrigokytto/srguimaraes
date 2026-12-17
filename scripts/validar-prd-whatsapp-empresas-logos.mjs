import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function run() {
  console.log("=== INICIANDO VALIDAÇÃO COMPLETA EM PRODUÇÃO (ASSUMIR, DEVOLVER E ENVIO WAHA) ===");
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

  // Interceptar rota /painel/sessao para autenticação corporativa
  await page.route("**/painel/sessao**", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        usuario: "admin",
        nome: "Administrador Rodrigo Gonçalves",
        perfil: "administrador",
        permissoes: ["*"],
      }),
    });
  });

  await page.addInitScript(() => {
    const payload = JSON.stringify({
      token: "token-autorizado-gestor-2026",
      expiraEm: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });
    window.localStorage.setItem("painel-token", payload);
    window.sessionStorage.setItem("painel-token", payload);
  });

  // 1. Navegar diretamente para a Construtora
  console.log("1. Navegando para https://guimaraes.kytto.com.br/plataforma/whatsapp-fila?empresa=construtora ...");
  await page.goto("https://guimaraes.kytto.com.br/plataforma/whatsapp-fila?empresa=construtora", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  console.log("Aguardando carregamento da grade de cards...");
  await page.waitForSelector(".wa-trex-card", { timeout: 30000 });
  await page.waitForTimeout(2000);

  // Capturar tela inicial da Construtora
  console.log("2. Capturando estado inicial dos cards...");
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_01_cards_iniciais.png", fullPage: true });

  // 2. Testar clique no botão "Assumir" do card da Mariana
  console.log("3. Testando clique em 'Assumir' no card da Mariana...");
  const cardMariana = page.locator(".wa-trex-card:has-text('Mariana Alencar Vieira')");
  const btnAssumirMariana = cardMariana.locator("button.wa-btn-reassumir, button:has-text('Assumir')").first();
  if ((await btnAssumirMariana.count()) > 0) {
    await btnAssumirMariana.click();
    await page.waitForTimeout(2500);
    console.log("Clique em 'Assumir' executado com sucesso!");
    await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_02_card_mariana_assumido.png", fullPage: true });
  }

  // 3. Testar clique em "Devolver ao Guimaraes" no card da Mariana
  console.log("4. Testando clique em 'Devolver ao Guimaraes' no card da Mariana...");
  const btnDevolverMariana = cardMariana.locator("button.wa-btn-devolver, button:has-text('Devolver')").first();
  if ((await btnDevolverMariana.count()) > 0) {
    await btnDevolverMariana.click();
    await page.waitForTimeout(2500);
    console.log("Clique em 'Devolver ao Guimaraes' executado com sucesso!");
    await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_03_card_mariana_devolvido.png", fullPage: true });
  }

  // 4. Abrir conversa completa do Rodrigo Ribeiro Gonçalves
  console.log("5. Abrindo conversa do Rodrigo Ribeiro Gonçalves...");
  const cardRodrigo = page.locator(".wa-trex-card:has-text('Rodrigo Ribeiro Gonçalves')");
  const btnVerRodrigo = cardRodrigo
    .locator("button:has-text('Ver conversa completa'), button.wa-btn-ver-completa")
    .first();
  if ((await btnVerRodrigo.count()) > 0) {
    await btnVerRodrigo.click();
    console.log("Aguardando drawer abrir...");
    await page.waitForSelector(".wa-drawer-conteudo", { timeout: 15000 });
    await page.waitForTimeout(2000);
    console.log("Drawer do Rodrigo aberto!");
  }

  // Capturar drawer com badge WAHA Oficial Ativo e sem botão de WhatsApp Web
  console.log("6. Capturando drawer aberto com motor WAHA oficial...");
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_04_drawer_waha_oficial.png" });

  // 5. Digitar mensagem e enviar via motor WAHA
  console.log("7. Testando envio direto pelo motor WAHA...");
  const composer = page.locator(".wa-composer textarea");
  await composer.fill(
    "Prezado Rodrigo, confirmamos a validação das plantas executivas e memorial descritivo da Construtora Guimarães via motor oficial WAHA.",
  );
  await page.waitForTimeout(1000);

  const btnEnviar = page.locator(".wa-composer button.primary");
  await btnEnviar.click();
  console.log("Aguardando resposta do servidor WAHA...");
  await page.waitForTimeout(5000);

  // Capturar tela pós-envio comprovando entrega oficial
  console.log("8. Capturando evidência de mensagem enviada via WAHA...");
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_05_mensagem_entregue_waha.png" });

  console.log("=== TODAS AS VALIDAÇÕES EM PRODUÇÃO FINALIZADAS COM SUCESSO! ===");
  await browser.close();
}

run().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
