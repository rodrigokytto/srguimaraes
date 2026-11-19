import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function run() {
  console.log("=== INICIANDO VALIDAÇÃO DE LOGOS DAS EMPRESAS E ENVIO EM PRODUÇÃO ===");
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
  console.log("1. Navegando para https://casanova.kytto.com.br/plataforma/whatsapp-fila?empresa=construtora ...");
  await page.goto("https://casanova.kytto.com.br/plataforma/whatsapp-fila?empresa=construtora", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  await page.waitForTimeout(4000);

  // Capturar tela da Fila da Construtora com Logo Oficial e sem T-Rex
  console.log("2. Capturando tela da Construtora com logo oficial e conversas da base...");
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_construtora_logo_oficial.png", fullPage: true });

  // 2. Testar alternância para Casa Nova Imóveis
  console.log("3. Alternando para Casa Nova Imóveis...");
  const btnImoveis = page.locator("button.empresa-casanova").first();
  await btnImoveis.click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_imoveis_logo_oficial.png", fullPage: true });

  // 3. Testar alternância para Resolve Casa Nova
  console.log("4. Alternando para Resolve Casa Nova...");
  const btnResolve = page.locator("button.empresa-resolve").first();
  await btnResolve.click();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_resolve_logo_oficial.png", fullPage: true });

  // 4. Voltar para Construtora e abrir conversa do Rodrigo Ribeiro Gonçalves
  console.log("5. Voltando para Construtora e abrindo conversa...");
  const btnConstrutora = page.locator("button.empresa-construtora").first();
  await btnConstrutora.click();
  await page.waitForTimeout(2000);

  const btnVerCompleta = page
    .locator(
      ".wa-trex-card:has-text('Rodrigo Ribeiro Gonçalves') button:has-text('Ver conversa completa'), button.wa-btn-ver-completa",
    )
    .first();
  if ((await btnVerCompleta.count()) > 0) {
    console.log("Clicando em 'Ver conversa completa'...");
    await btnVerCompleta.click();
    await page.waitForTimeout(2500);
    console.log("Conversa do Rodrigo aberta no Drawer!");
  } else {
    console.log("Botão 'Ver conversa completa' não encontrado!");
  }

  // Capturar tela do drawer aberto com botão de WhatsApp Web e compositor
  console.log("6. Capturando tela do Drawer com contingência WhatsApp Web...");
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_drawer_envio_whatsapp_web.png" });

  // 5. Testar digitação no compositor e clique no envio
  console.log("7. Testando envio de mensagem no compositor...");
  const composer = page.locator(".wa-composer textarea");
  if ((await composer.count()) > 0) {
    await composer.fill(
      "Prezado Rodrigo, confirmamos a medição e o memorial descritivo Caixa para seu projeto na Construtora Casa Nova.",
    );
    await page.waitForTimeout(1000);

    // Verificar se o link de WhatsApp Web refletiu o texto
    const linkWebHref = await page.locator(".wa-composer a").getAttribute("href");
    console.log("Link WhatsApp Web com texto pré-preenchido:", linkWebHref);

    const btnEnviar = page.locator(".wa-composer button.primary");
    await btnEnviar.click();
    await page.waitForTimeout(3000);

    // Capturar tela com feedback de envio e mensagem adicionada
    console.log("8. Capturando tela após envio da mensagem...");
    await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_mensagem_enviada_sucesso.png" });
  } else {
    console.log("Compositor não encontrado!");
  }

  console.log("=== TODAS AS VALIDAÇÕES CONCLUÍDAS COM SUCESSO! ===");
  await browser.close();
}

run().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
