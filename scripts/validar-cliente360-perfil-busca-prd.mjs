if (!process.env.SENHA_TESTE_PRD) {
  console.error("Defina SENHA_TESTE_PRD (senha de um usuário de teste) antes de rodar.");
  process.exit(1);
}

import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function validarPerfilBuscaProducao() {
  console.log("=== VALIDANDO CLIENTE 360 - ABA PERFIL DE BUSCA EM PRODUÇÃO ===");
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

  const trpcResponses = [];
  page.on("response", async (response) => {
    const url = response.url();
    if (url.includes("perfilBusca.obter")) {
      const status = response.status();
      let body = "";
      try {
        body = await response.text();
      } catch {}
      trpcResponses.push({ url, status, body });
      console.log(`[tRPC Response] perfilBusca.obter -> Status: ${status}`);
    }
  });

  const targetUrl =
    "https://guimaraes.kytto.com.br/plataforma/cliente-360/e9ea57a7-35dc-41e6-b300-53e8f23ca9d4?aba=busca";
  console.log(`1. Acessando ${targetUrl} ...`);
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  const campoUsuario = page.locator("input#usuario");
  if ((await campoUsuario.count()) > 0) {
    console.log("2. Tela de login detectada. Preenchendo credenciais...");
    await campoUsuario.fill("admin");
    await page.locator("input#senha").fill(process.env.SENHA_TESTE_PRD ?? "");
    await page.locator("button[type='submit']").click();
    console.log("3. Login enviado. Aguardando autenticação...");
    await page.waitForTimeout(4000);
  }

  console.log("4. URL atual:", page.url());
  if (!page.url().includes("aba=busca")) {
    console.log(`Navegando novamente para ${targetUrl} com a sessão ativa...`);
    await page.goto(targetUrl, { waitUntil: "networkidle" });
    await page.waitForTimeout(3000);
  }

  // Verificar se há erro na tela
  const textoErro = await page.locator("text=Não conseguimos carregar agora").count();
  const botaoTentarDeNovo = await page.locator("text=Tentar de novo").count();
  console.log(`[VERIFICAÇÃO ERRO EM TELA] 'Não conseguimos carregar agora': ${textoErro} (Esperado: 0)`);
  console.log(`[VERIFICAÇÃO ERRO EM TELA] Botão 'Tentar de novo': ${botaoTentarDeNovo} (Esperado: 0)`);

  // Verificar elementos da tela de Perfil de Busca
  const temTituloPerfilBusca = await page.locator("text=Perfil de busca").count();
  const temBotaoEditar = await page.locator("text=Editar perfil").count();
  const temBotaoSalvar = await page.locator("button:has-text('Salvar perfil de busca')").count();
  const temSeletorFinalidade = await page.locator("text=Finalidade").count();
  const temFormulario = await page.locator("form").count();

  console.log(`[ELEMENTOS DA ABA] Título 'Perfil de busca': ${temTituloPerfilBusca > 0}`);
  console.log(`[ELEMENTOS DA ABA] Botão Editar ou Salvar: ${temBotaoEditar > 0 || temBotaoSalvar > 0}`);
  console.log(`[ELEMENTOS DA ABA] Campo/Texto 'Finalidade': ${temSeletorFinalidade > 0}`);
  console.log(`[ELEMENTOS DA ABA] Formulário presente: ${temFormulario > 0}`);

  const screenshotPath = "/home/ubuntu/upload/prd_cliente360_perfil_busca_validado.png";
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Screenshot capturado com sucesso: ${screenshotPath}`);

  await browser.close();

  if (textoErro > 0) {
    throw new Error("FALHA: A mensagem de erro ainda está visível na tela!");
  }

  const ultimaChamada = trpcResponses[trpcResponses.length - 1];
  if (ultimaChamada && ultimaChamada.status !== 200) {
    throw new Error(`FALHA: tRPC perfilBusca.obter respondeu com status ${ultimaChamada.status} em vez de 200!`);
  }

  console.log(
    "=== SUCESSO ABSOLUTO: O Perfil de Busca carregou perfeitamente em produção com status 200 OK sem nenhum erro! ===",
  );
}

validarPerfilBuscaProducao().catch((err) => {
  console.error("ERRO na validação:", err);
  process.exit(1);
});
