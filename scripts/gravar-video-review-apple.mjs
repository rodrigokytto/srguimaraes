import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

async function main() {
  console.log("=== GRAVANDO VÍDEO DE DEMONSTRAÇÃO COMPLETO PARA A APPLE APP REVIEW ===");

  const videoDir = "/tmp/apple_video_raw";
  if (fs.existsSync(videoDir)) {
    fs.rmSync(videoDir, { recursive: true, force: true });
  }
  fs.mkdirSync(videoDir, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    recordVideo: {
      dir: videoDir,
      size: { width: 786, height: 1704 },
    },
  });

  const page = await context.newPage();

  // 1. Abertura do App (Splash & Central de Aplicativos)
  console.log("1. Abertura do App e Apresentação...");
  await page.goto("http://127.0.0.1:4173/aplicativos", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  // 2. Fluxo do App do Cliente: Autovistoria IA e Comparativo
  console.log("2. Demonstrando App do Cliente (Autovistoria e Comparador IA)...");
  await page.goto("http://127.0.0.1:4173/cliente?aba=vistorias", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  // Navegar pelo Checklist & Fotos
  try {
    const btnChecklist = page.locator('button:has-text("Checklist & Fotos")').first();
    if (await btnChecklist.isVisible({ timeout: 2000 })) {
      await btnChecklist.dispatchEvent("click");
      await page.waitForTimeout(2000);
    }
  } catch (e) {
    console.log("Aviso: Checklist não clicado", e.message);
  }

  // Navegar pelo Comparador Antes x Depois
  try {
    const btnComparador = page.locator('button:has-text("Comparador Antes x Depois")').first();
    if (await btnComparador.isVisible({ timeout: 2000 })) {
      await btnComparador.dispatchEvent("click");
      await page.waitForTimeout(2500);
    }
  } catch (e) {
    console.log("Aviso: Comparador não clicado", e.message);
  }

  // Navegar pela Assinatura Touch
  try {
    const btnAssinatura = page.locator('button:has-text("Assinatura Touch")').first();
    if (await btnAssinatura.isVisible({ timeout: 2000 })) {
      await btnAssinatura.dispatchEvent("click");
      await page.waitForTimeout(2000);
    }
  } catch (e) {
    console.log("Aviso: Assinatura não clicada", e.message);
  }

  // 3. Demonstrar Fluxo Obrigatório de Exclusão de Conta (Guideline 5.1.1(v) & 2.1)
  console.log("3. Demonstrando Fluxo de Exclusão de Conta e Dados (LGPD / Guideline 5.1.1)...");
  await page.goto("http://127.0.0.1:4173/privacidade#excluir-conta", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);

  try {
    const inputIdentificador = page.locator("#identificador-exclusao");
    if (await inputIdentificador.isVisible({ timeout: 2000 })) {
      await inputIdentificador.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      await inputIdentificador.fill("locatario.homologado@guimaraes.com.br");
      await page.waitForTimeout(1000);

      const checkbox = page.locator('input[type="checkbox"]').first();
      await checkbox.dispatchEvent("click");
      await page.waitForTimeout(1000);

      const btnSubmitExclusao = page.locator('button[type="submit"]').first();
      await btnSubmitExclusao.dispatchEvent("click");
      await page.waitForTimeout(2500);
    }
  } catch (e) {
    console.log("Aviso no form de exclusão:", e.message);
  }

  // 4. Fluxo do App do Corretor (Showroom e Simulador de Crédito Caixa)
  console.log("4. Demonstrando App do Corretor (Showroom & Simulador Caixa)...");
  await page.goto("http://127.0.0.1:4173/corretor?aba=showroom", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);

  // 5. Finalização
  console.log("5. Finalizando gravação...");
  await page.waitForTimeout(1500);
  await page.close();
  await context.close();
  await browser.close();

  // Localizar o arquivo de vídeo gerado
  const files = fs.readdirSync(videoDir).filter((f) => f.endsWith(".webm"));
  if (files.length === 0) {
    throw new Error("Nenhum vídeo foi gravado pelo Playwright.");
  }

  const rawVideoPath = path.join(videoDir, files[0]);
  const outputMp4Path =
    "/home/ubuntu/imob-facil/apps/site-imobiliaria/public/downloads/Demonstracao_App_Guimaraes_AppleReview.mp4";

  console.log(`Convertendo ${rawVideoPath} para ${outputMp4Path}...`);
  execSync(
    `ffmpeg -y -i "${rawVideoPath}" -c:v libx264 -pix_fmt yuv420p -preset fast -crf 23 -movflags +faststart "${outputMp4Path}"`,
    { stdio: "inherit" },
  );

  console.log(`\nVídeo oficial gerado com sucesso: ${outputMp4Path}`);
  const stats = fs.statSync(outputMp4Path);
  console.log(`Tamanho: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error("Erro fatal na gravação:", err);
  process.exit(1);
});
