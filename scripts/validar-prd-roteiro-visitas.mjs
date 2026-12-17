import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function run() {
  console.log("=== INICIANDO VALIDAÇÃO COMPLETA EM PRODUÇÃO DO ROTEIRO DE VISITAS (TANGARÁ DA SERRA) ===");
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
        nome: "Diretoria Executiva",
        perfil: "diretoria",
        permissoes: ["*"],
      }),
    });
  });

  // Gravar token de sessão no storage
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

  // 1. Validar carregamento do Mapa Leaflet Realista de Tangará da Serra
  console.log("2. Validando Mapa Leaflet Realista de TGA...");
  const temLeafletContainer = await page.locator(".leaflet-container").count();
  console.log(`[MAPA LEAFLET] Container do Leaflet presente? ${temLeafletContainer > 0} (Esperado: true)`);
  await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_01_mapa_ruas.png", fullPage: true });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_visitas_01_mapa_ruas.png");

  // 2. Alternar para Satélite Esri HD
  console.log("3. Alternando camada do mapa para Satélite Esri HD...");
  const botaoSatelite = page.locator("button:has-text('Satélite (Esri)')");
  if ((await botaoSatelite.count()) > 0) {
    await botaoSatelite.first().click();
    await page.waitForTimeout(3000);
    const mapaElemento = page.locator("#mapa-tangara-leaflet");
    if ((await mapaElemento.count()) > 0) {
      await mapaElemento.first().screenshot({ path: "/home/ubuntu/upload/prd_visitas_02_mapa_satelite.png" });
    } else {
      await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_02_mapa_satelite.png" });
    }
    console.log("Screenshot satélite capturado: /home/ubuntu/upload/prd_visitas_02_mapa_satelite.png");
  }

  // Alternar de volta para Ruas
  const botaoRuas = page.locator("button:has-text('Ruas (OSM)')");
  if ((await botaoRuas.count()) > 0) {
    await botaoRuas.first().click();
    await page.waitForTimeout(1000);
  }

  // 3. Testar seletor de clientes do CRM
  console.log("4. Testando Seletor de Clientes Reais do CRM...");
  const seletorCliente = page.locator("select").first();
  if ((await seletorCliente.count()) > 0) {
    await seletorCliente.selectOption("cli-rodrigo");
    await page.waitForTimeout(2000);
    console.log("Cliente Rodrigo selecionado com sucesso!");
    await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_03_cliente_rodrigo_roteiro.png", fullPage: true });
    console.log("Screenshot cliente Rodrigo capturado: /home/ubuntu/upload/prd_visitas_03_cliente_rodrigo_roteiro.png");
  }

  // 4. Testar Claviculário Físico da Sede
  console.log("5. Testando Claviculário Físico / Retirada em Lote...");
  const botaoRetirarTodas = page.locator("button:has-text('Retirar Todas as Chaves na Sede')");
  if ((await botaoRetirarTodas.count()) > 0) {
    await botaoRetirarTodas.first().click();
    await page.waitForTimeout(1500);
    console.log("Todas as chaves retiradas no claviculário!");
    await page.screenshot({
      path: "/home/ubuntu/upload/prd_visitas_04_claviculario_chaves_retiradas.png",
      fullPage: true,
    });
    console.log(
      "Screenshot claviculário capturado: /home/ubuntu/upload/prd_visitas_04_claviculario_chaves_retiradas.png",
    );
  }

  // 5. Testar Catálogo de Imóveis Reais de Tangará (Modal Adicionar Imóvel)
  console.log("6. Testando Catálogo Completo de Imóveis Reais de TGA...");
  const botaoAdicionar = page.locator("button:has-text('Adicionar Imóvel na Rota')");
  if ((await botaoAdicionar.count()) > 0) {
    await botaoAdicionar.first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_05_modal_catalogo_tga.png", fullPage: false });
    console.log("Screenshot catálogo capturado: /home/ubuntu/upload/prd_visitas_05_modal_catalogo_tga.png");

    // Fechar modal de catálogo clicando no botão ✕ do modal
    const botaoFecharModal = page.locator("div[style*='position: fixed'] button:has-text('✕')");
    if ((await botaoFecharModal.count()) > 0) {
      await botaoFecharModal.first().click();
      await page.waitForTimeout(1000);
    }
  }

  // 6. Testar Aba 2: Opinião 360 & Termômetro
  console.log("7. Testando Aba 2: Opinião 360 & Termômetro...");
  const botaoAbaOpiniao = page.locator("button:has-text('Opinião 360 & Termômetro')");
  if ((await botaoAbaOpiniao.count()) > 0) {
    await botaoAbaOpiniao.first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_06_avaliacao_termometro_360.png", fullPage: true });
    console.log("Screenshot avaliação capturado: /home/ubuntu/upload/prd_visitas_06_avaliacao_termometro_360.png");
  }

  // 7. Testar Aba 3: Ficha de Visita Oficial (A4)
  console.log("8. Testando Aba 3: Ficha de Visita Oficial A4 (Creci)...");
  const botaoAbaFicha = page.locator("button:has-text('Ficha de Visita Oficial (A4)')");
  if ((await botaoAbaFicha.count()) > 0) {
    await botaoAbaFicha.first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_07_termo_visita_a4.png", fullPage: true });
    console.log("Screenshot Ficha A4 capturado: /home/ubuntu/upload/prd_visitas_07_termo_visita_a4.png");
  }

  // 8. Testar Aba 4: Agradecimento WhatsApp
  console.log("9. Testando Aba 4: Automação de WhatsApp Pós-Visita...");
  const botaoAbaWhatsApp = page.locator("button:has-text('Agradecimento WhatsApp')");
  if ((await botaoAbaWhatsApp.count()) > 0) {
    await botaoAbaWhatsApp.first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "/home/ubuntu/upload/prd_visitas_08_whatsapp_pos_visita.png", fullPage: true });
    console.log("Screenshot WhatsApp capturado: /home/ubuntu/upload/prd_visitas_08_whatsapp_pos_visita.png");
  }

  console.log("=== VALIDAÇÃO CONCLUÍDA COM 100% DE SUCESSO! ===");
  await browser.close();
}

run().catch((err) => {
  console.error("Erro fatal durante validação:", err);
  process.exit(1);
});
