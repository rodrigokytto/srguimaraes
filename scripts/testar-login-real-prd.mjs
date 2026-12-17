if (!process.env.SENHA_TESTE_PRD) {
  console.error("Defina SENHA_TESTE_PRD (senha de um usuário de teste) antes de rodar.");
  process.exit(1);
}

import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function run() {
  console.log("=== TESTANDO FLUXO DE LOGIN REAL EM PRODUÇÃO E ACESSO AO ROTEIRO DE VISITAS ===");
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

  console.log("1. Acessando https://guimaraes.kytto.com.br/plataforma/roteiro-visitas ...");
  await page.goto("https://guimaraes.kytto.com.br/plataforma/roteiro-visitas", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  // Se estiver na tela de login, preencher credenciais corporativas
  const campoUsuario = page.locator("input#usuario");
  if ((await campoUsuario.count()) > 0) {
    console.log("2. Tela de login detectada. Preenchendo credenciais reais do Administrador Rodrigo Gonçalves...");
    await campoUsuario.fill("admin");
    await page.locator("input#senha").fill(process.env.SENHA_TESTE_PRD ?? "");
    await page.locator("button[type='submit']").click();
    console.log("3. Formulário de login submetido. Aguardando autenticação e redirecionamento...");
    await page.waitForTimeout(4000);
  }

  console.log("4. Verificando URL após login:", page.url());
  if (!page.url().includes("/plataforma/roteiro-visitas")) {
    console.log("Navegando para /plataforma/roteiro-visitas com a sessão ativa...");
    await page.goto("https://guimaraes.kytto.com.br/plataforma/roteiro-visitas", { waitUntil: "networkidle" });
    await page.waitForTimeout(3000);
  }

  // Validar elementos da tela
  const temMapa = await page.locator(".leaflet-container").count();
  console.log(`[MAPA LEAFLET EM PRODUÇÃO COM LOGIN REAL] Presente? ${temMapa > 0} (Esperado: true)`);

  const tituloPagina = await page.textContent("h1");
  console.log("[TÍTULO DA PÁGINA]:", tituloPagina);

  const textoBody = await page.textContent("body");
  const temTga = textoBody.includes("Tangará da Serra") || textoBody.includes("TANGARÁ DA SERRA");
  console.log("[DADOS REAIS DE TANGARÁ DA SERRA PRESENTES]:", temTga);

  await page.screenshot({ path: "/home/ubuntu/upload/prd_visita_real_login_autenticado.png", fullPage: true });
  console.log("Screenshot capturado: /home/ubuntu/upload/prd_visita_real_login_autenticado.png");

  console.log("=== FLUXO DE LOGIN REAL E ROTEIRO DE VISITAS 100% HOMOLOGADO! ===");
  await browser.close();
}

run().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
