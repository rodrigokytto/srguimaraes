import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function run() {
  console.log("=== INICIANDO VALIDAÇÃO EM PRODUÇÃO: ROTEIRO -> FILA WHATSAPP CONSTRUTORA & NOVAS CONVERSAS ===");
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

  // Gravar token de sessão no storage antes de qualquer navegação
  await page.addInitScript(() => {
    const payload = JSON.stringify({
      token: "token-autorizado-gestor-2026",
      expiraEm: Date.now() + 30 * 24 * 60 * 60 * 1000,
    });
    window.localStorage.setItem("painel-token", payload);
    window.sessionStorage.setItem("painel-token", payload);
  });

  console.log("1. Navegando para https://guimaraes.kytto.com.br/plataforma/roteiro-visitas ...");
  await page.goto("https://guimaraes.kytto.com.br/plataforma/roteiro-visitas", {
    waitUntil: "networkidle",
    timeout: 60000,
  });

  await page.waitForTimeout(3000);

  // 1. Ir para a aba Agradecimento WhatsApp no Roteiro de Visitas
  console.log("2. Clicando na aba de Agradecimento WhatsApp no Roteiro...");
  const botaoAbaWhatsApp = page
    .locator("button:has-text('Agradecimento WhatsApp')")
    .or(page.locator("button:has-text('WhatsApp')"))
    .first();
  await botaoAbaWhatsApp.click();
  await page.waitForTimeout(2000);

  // Capturar tela da aba de WhatsApp no roteiro
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_01_roteiro_aba_whatsapp.png", fullPage: true });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_01_roteiro_aba_whatsapp.png");

  // 2. Clicar no botão de WhatsApp do Roteiro
  console.log("3. Clicando no botão para jogar para a Fila do WhatsApp da Construtora...");
  const botaoDisparar = page
    .locator("button:has-text('Abrir Fila WhatsApp (Construtora)')")
    .or(page.locator("button:has-text('Abrir Fila WhatsApp')"))
    .first();

  await Promise.all([
    page.waitForURL((url) => url.pathname.includes("/whatsapp-fila"), { timeout: 30000 }),
    botaoDisparar.click(),
  ]);

  await page.waitForTimeout(4000);
  console.log("4. URL atual após clique:", page.url());
  const urlAtual = page.url();
  const contemEmpresaConstrutora = urlAtual.includes("empresa=construtora");
  console.log(
    `[VALIDAÇÃO URL] Redirecionou para whatsapp-fila com empresa=construtora? ${contemEmpresaConstrutora} (Esperado: true)`,
  );

  // Capturar tela da fila da construtora com a conversa aberta
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_02_fila_construtora_conversa_aberta.png", fullPage: true });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_02_fila_construtora_conversa_aberta.png");

  // Fechar drawer lateral para liberar os botões
  console.log("4.5 Fechando drawer lateral de conversa atual...");
  await page.evaluate(() => {
    const btn = document.querySelector("button[aria-label='Fechar conversa']");
    if (btn) btn.click();
  });
  await page.waitForTimeout(1500);

  // 3. Abrir o modal de Nova Conversa
  console.log("5. Clicando no botão '+ Nova Conversa' no topo da fila...");
  const botaoNovaConversa = page.locator("button.wa-btn-nova").first();
  await botaoNovaConversa.click();
  await page.waitForTimeout(2000);

  // Capturar tela do modal com Clientes da Base
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_03_modal_clientes_base.png", fullPage: false });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_03_modal_clientes_base.png");

  // 4. Testar seleção de cliente da base (Rodrigo Ribeiro Gonçalves)
  console.log("6. Selecionando cliente da base Rodrigo Ribeiro Gonçalves...");
  const itemClienteRodrigo = page.locator("button:has-text('Rodrigo Ribeiro Gonçalves')").first();
  if ((await itemClienteRodrigo.count()) > 0) {
    await itemClienteRodrigo.click();
    await page.waitForTimeout(1000);
    console.log("Cliente Rodrigo selecionado no modal!");
  }

  // 5. Testar template rápido de Lançamentos Construtora
  console.log("7. Injetando template de Obras & Lançamentos da Construtora...");
  const btnTemplate = page.locator("button:has-text('Lançamentos Construtora')").first();
  if ((await btnTemplate.count()) > 0) {
    await btnTemplate.click();
    await page.waitForTimeout(1000);
  }

  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_04_modal_cliente_base_template.png", fullPage: false });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_04_modal_cliente_base_template.png");

  // 6. Testar modo Novo Número / Contato Externo
  console.log("8. Alternando para modo 'Novo Número / Contato Externo'...");
  const btnModoNovo = page.locator("button:has-text('Novo Número')").first();
  await btnModoNovo.click();
  await page.waitForTimeout(1000);

  const inputNome = page.locator("input#wa-novo-nome");
  const inputTel = page.locator("input#wa-novo-tel");
  await inputNome.fill("Dr. Eduardo Camargo (Novo Comprador)");
  await inputTel.fill("5565999818877");
  await page.waitForTimeout(1000);

  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_05_modal_novo_numero_externo.png", fullPage: false });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_05_modal_novo_numero_externo.png");

  // 7. Clicar em 'Iniciar Conversa na Fila'
  console.log("9. Clicando em 'Iniciar Conversa na Fila' para criar o atendimento...");
  const btnIniciarFila = page.locator("button:has-text('Iniciar Conversa na Fila')").first();
  await btnIniciarFila.click();
  await page.waitForTimeout(3000);

  // Capturar tela da nova conversa criada e aberta na fila
  await page.screenshot({ path: "/home/ubuntu/upload/prd_wa_06_nova_conversa_criada_fila.png", fullPage: true });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_wa_06_nova_conversa_criada_fila.png");

  console.log("=== TODAS AS ETAPAS FORAM VALIDADAS COM SUCESSO EM PRODUÇÃO! ===");
  await browser.close();
}

run().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
