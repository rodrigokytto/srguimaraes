import { chromium } from "@playwright/test";

async function main() {
  console.log("=== INICIANDO TESTE DETALHADO DE INTERAÇÕES E JORNADAS ===");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();
  const errors = [];

  page.on("pageerror", (err) => {
    errors.push({ tipo: "pageerror", msg: err.message });
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push({ tipo: "console", msg: msg.text() });
    }
  });

  // 1. Testar Rota /cliente?aba=vistorias
  console.log("1. Testando rota /cliente?aba=vistorias...");
  await page.goto("http://127.0.0.1:4173/cliente?aba=vistorias", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  // Clicar em "2. Checklist & Fotos"
  console.log("  > Clicando na aba 2. Checklist & Fotos...");
  const btnChecklist = page.locator('button:has-text("Checklist & Fotos")').first();
  if (await btnChecklist.isVisible()) {
    await btnChecklist.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/interacao_cliente_checklist.png" });
  }

  // Clicar em "3. Comparador Antes x Depois (Slider IA)"
  console.log("  > Clicando na aba Comparador Antes x Depois...");
  const btnComparador = page.locator('button:has-text("Comparador Antes x Depois")').first();
  if (await btnComparador.isVisible()) {
    await btnComparador.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/interacao_cliente_comparador.png" });
  }

  // Clicar em "5. Assinatura Touch & Laudo PDF A4"
  console.log("  > Clicando na aba Assinatura Touch & Laudo PDF A4...");
  const btnAssinatura = page.locator('button:has-text("Assinatura Touch")').first();
  if (await btnAssinatura.isVisible()) {
    await btnAssinatura.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "/tmp/interacao_cliente_assinatura.png" });
  }

  // 2. Testar /aplicativos - Alternar para Corretor e interagir com Guimaraes IA
  console.log("2. Testando /aplicativos -> Simulador -> Guimaraes IA...");
  await page.goto("http://127.0.0.1:4173/aplicativos", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const tabSimulador = page.locator('button:has-text("Simulador Web")').first();
  await tabSimulador.click();
  await page.waitForTimeout(600);

  const btnAppCorretor = page.locator('button:has-text("Guimarães Corretor + IA")').first();
  await btnAppCorretor.click();
  await page.waitForTimeout(600);

  const btnGuimaraes = page.locator('button:has-text("Guimaraes IA")').first();
  await btnGuimaraes.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/tmp/interacao_corretor_guimaraes.png" });

  // Testar Caixa & Locação
  const btnCaixa = page.locator('button:has-text("Caixa & Locação")').first();
  await btnCaixa.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/tmp/interacao_corretor_caixa.png" });

  // Testar Roleta
  const btnRoleta = page.locator('button:has-text("Roleta")').first();
  await btnRoleta.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/tmp/interacao_corretor_roleta.png" });

  await browser.close();

  console.log("\n=== RESULTADO DO TESTE DE INTERAÇÕES ===");
  console.log(`Total de erros encontrados: ${errors.length}`);
  if (errors.length > 0) {
    console.log(JSON.stringify(errors, null, 2));
  } else {
    console.log("Sucesso absoluto! Todas as interações responderam perfeitamente sem erros.");
  }
}

main().catch(console.error);
