import fs from "node:fs";
import { chromium } from "@playwright/test";

async function main() {
  console.log("=== INICIANDO EMULAÇÃO COMPLETA DOS APLICATIVOS GUIMARÃES ===");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const errors = [];
  const warnings = [];

  // 1. Emulação em Tablet (Galaxy Tab / iPad) - 1280x850
  console.log("\n[1/3] Emulando em Tablet (Galaxy Tab 1280x850)...");
  const tabletContext = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    deviceScaleFactor: 2,
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; SM-X810) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
  });
  const pageTablet = await tabletContext.newPage();

  pageTablet.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push({ contexto: "Tablet Console Error", texto: msg.text(), location: msg.location() });
    } else if (msg.type() === "warning") {
      warnings.push({ contexto: "Tablet Warning", texto: msg.text() });
    }
  });

  pageTablet.on("pageerror", (err) => {
    errors.push({ contexto: "Tablet PageError", texto: err.message, stack: err.stack });
  });

  console.log("Navegando para http://127.0.0.1:4173/aplicativos...");
  await pageTablet.goto("http://127.0.0.1:4173/aplicativos", { waitUntil: "networkidle" });
  await pageTablet.waitForTimeout(1000);

  // Ir para a aba Simulador Web
  console.log("Abrindo aba Simulador Web (Demonstração)...");
  const tabSimulador = pageTablet.locator('button:has-text("Simulador Web")').first();
  await tabSimulador.click();
  await pageTablet.waitForTimeout(1000);

  // Testar App Cliente
  console.log("\n--- Testando App Guimarães Cliente no Simulador ---");
  const btnAppCliente = pageTablet.locator('button:has-text("Cliente · Autovistoria IA")').first();
  await btnAppCliente.click();
  await pageTablet.waitForTimeout(500);

  const subAbasCliente = [
    "Checklist & Cômodos IA",
    "Comparador Antes x Depois",
    "Assinatura Touch & Laudo",
    "Boletos Pix & Contratos",
  ];

  for (const sub of subAbasCliente) {
    console.log(`  > Clicando na sub-aba do Cliente: ${sub}`);
    const btnSub = pageTablet.locator(`button:has-text("${sub}")`).first();
    if (await btnSub.isVisible()) {
      await btnSub.click();
      await pageTablet.waitForTimeout(600);
      await pageTablet.screenshot({
        path: `/tmp/emulacao_cliente_${sub.replace(/[^a-zA-Z0-9]/g, "_")}.png`,
        fullPage: false,
      });
    } else {
      errors.push({ contexto: "Sub-aba Cliente não encontrada", sub });
    }
  }

  // Testar interações do Cliente:
  console.log("  > Testando interações do Cliente: alternando filtro de cômodos...");
  const btnSala = pageTablet.locator('button:has-text("Sala de Estar")').first();
  if (await btnSala.isVisible()) {
    await btnSala.click();
    await pageTablet.waitForTimeout(400);
  }

  // Testar App Corretor
  console.log("\n--- Testando App Guimarães Corretor no Simulador ---");
  const btnAppCorretor = pageTablet.locator('button:has-text("Guimarães Corretor + IA")').first();
  await btnAppCorretor.click();
  await pageTablet.waitForTimeout(500);

  const subAbasCorretor = ["Showroom", "Guimaraes IA", "Caixa & Locação", "Roleta", "Comissões", "Vistorias de Campo"];

  for (const sub of subAbasCorretor) {
    console.log(`  > Clicando na sub-aba do Corretor: ${sub}`);
    const btnSub = pageTablet.locator(`button:has-text("${sub}")`).first();
    if (await btnSub.isVisible()) {
      await btnSub.click();
      await pageTablet.waitForTimeout(600);
      await pageTablet.screenshot({
        path: `/tmp/emulacao_corretor_${sub.replace(/[^a-zA-Z0-9]/g, "_")}.png`,
        fullPage: false,
      });
    } else {
      errors.push({ contexto: "Sub-aba Corretor não encontrada", sub });
    }
  }

  // Testar interações do Corretor:
  console.log("  > Testando interações do Corretor: calculando simulação Caixa...");
  const btnCalcCaixa = pageTablet.locator('button:has-text("Calcular Simulação Caixa Oficial")').first();
  if (await btnCalcCaixa.isVisible()) {
    await btnCalcCaixa.click();
    await pageTablet.waitForTimeout(500);
  }

  // Testar App Técnico
  console.log("\n--- Testando App Resolve Técnico no Simulador ---");
  const btnAppTecnico = pageTablet.locator('button:has-text("Resolve Técnico + IA")').first();
  await btnAppTecnico.click();
  await pageTablet.waitForTimeout(500);

  const subAbasTecnico = ["Ordens", "Laudo & Fotos", "Guimaraes IA", "Assinatura S-Pen", "Viatura", "Garantia 90D"];

  for (const sub of subAbasTecnico) {
    console.log(`  > Clicando na sub-aba do Técnico: ${sub}`);
    const btnSub = pageTablet.locator(`button:has-text("${sub}")`).first();
    if (await btnSub.isVisible()) {
      await btnSub.click();
      await pageTablet.waitForTimeout(600);
      await pageTablet.screenshot({
        path: `/tmp/emulacao_tecnico_${sub.replace(/[^a-zA-Z0-9]/g, "_")}.png`,
        fullPage: false,
      });
    } else {
      errors.push({ contexto: "Sub-aba Técnico não encontrada", sub });
    }
  }

  // 2. Emulação no Mobile (iPhone 15 Pro) - 393x852
  console.log("\n[2/3] Emulando em Mobile (iPhone 15 Pro 393x852)...");
  const mobileContext = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  });
  const pageMobile = await mobileContext.newPage();

  pageMobile.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push({ contexto: "Mobile Console Error", texto: msg.text(), location: msg.location() });
    }
  });

  pageMobile.on("pageerror", (err) => {
    errors.push({ contexto: "Mobile PageError", texto: err.message, stack: err.stack });
  });

  console.log("Acessando /aplicativos no iPhone...");
  await pageMobile.goto("http://127.0.0.1:4173/aplicativos", { waitUntil: "networkidle" });
  await pageMobile.waitForTimeout(1000);
  await pageMobile.screenshot({ path: "/tmp/emulacao_mobile_aplicativos.png", fullPage: false });

  // Testar troca de abas no iPhone
  console.log("  > Alternando abas no iPhone...");
  const tabManuaisMobile = pageMobile.locator('button:has-text("Manuais Oficiais ABNT")').first();
  if (await tabManuaisMobile.isVisible()) {
    await tabManuaisMobile.click();
    await pageMobile.waitForTimeout(500);
    await pageMobile.screenshot({ path: "/tmp/emulacao_mobile_aba_manuais.png" });
  }

  const tabAppleMobile = pageMobile.locator('button:has-text("Apple App Store & iOS")').first();
  if (await tabAppleMobile.isVisible()) {
    await tabAppleMobile.click();
    await pageMobile.waitForTimeout(500);
    await pageMobile.screenshot({ path: "/tmp/emulacao_mobile_aba_apple.png" });
  }

  const tabSimuladorMobile = pageMobile.locator('button:has-text("Simulador Web")').first();
  if (await tabSimuladorMobile.isVisible()) {
    await tabSimuladorMobile.click();
    await pageMobile.waitForTimeout(500);
    await pageMobile.screenshot({ path: "/tmp/emulacao_mobile_aba_simulador.png" });
  }

  // 3. Testando Rotas Reais PWA Móveis
  console.log("\n[3/3] Testando Rotas Reais PWA Móveis...");

  // 3.1 Portal do Cliente Vistorias
  console.log("  > Acessando rota real: /cliente?aba=vistorias");
  try {
    await pageMobile.goto("http://127.0.0.1:4173/cliente?aba=vistorias", { waitUntil: "networkidle" });
    await pageMobile.waitForTimeout(1000);
    await pageMobile.screenshot({ path: "/tmp/emulacao_rota_cliente_vistorias.png", fullPage: false });
  } catch (e) {
    errors.push({ contexto: "Rota /cliente?aba=vistorias", texto: e.message });
  }

  // 3.2 Portal do Corretor Showroom
  console.log("  > Acessando rota real: /corretor?aba=showroom");
  try {
    await pageMobile.goto("http://127.0.0.1:4173/corretor?aba=showroom", { waitUntil: "networkidle" });
    await pageMobile.waitForTimeout(1000);
    await pageMobile.screenshot({ path: "/tmp/emulacao_rota_corretor_showroom.png", fullPage: false });
  } catch (e) {
    errors.push({ contexto: "Rota /corretor?aba=showroom", texto: e.message });
  }

  // 3.3 Portal do Técnico
  console.log("  > Acessando rota real: /resolve/tecnico");
  try {
    await pageMobile.goto("http://127.0.0.1:4173/resolve/tecnico", { waitUntil: "networkidle" });
    await pageMobile.waitForTimeout(1000);
    await pageMobile.screenshot({ path: "/tmp/emulacao_rota_resolve_tecnico.png", fullPage: false });
  } catch (e) {
    errors.push({ contexto: "Rota /resolve/tecnico", texto: e.message });
  }

  await browser.close();

  console.log("\n=== RELATÓRIO DE ERROS ENCONTRADOS ===");
  console.log(`Total de erros capturados: ${errors.length}`);
  console.log(JSON.stringify(errors, null, 2));

  fs.writeFileSync("/tmp/relatorio_emulacao_erros.json", JSON.stringify(errors, null, 2));
}

main().catch(console.error);
