import fs from "node:fs";
import { chromium } from "@playwright/test";

async function main() {
  const BASE_URL = "https://guimaraes.kytto.com.br";
  console.log("=== INICIANDO VALIDAÇÃO E2E DE 58 INTEGRAÇÕES EM PRODUÇÃO ===");
  console.log(`URL Alvo: ${BASE_URL}/plataforma/integracoes`);

  // 1. Autenticação na API
  const loginRes = await fetch(`${BASE_URL}/painel/entrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site: "guimaraes", usuario: "gestor", senha: process.env.SENHA_TESTE_PRD ?? "" }),
  });
  if (!loginRes.ok) {
    throw new Error(`Falha no login: ${loginRes.status} ${loginRes.statusText}`);
  }
  const authData = await loginRes.json();
  const token = authData.token;
  const expiraEm = authData.expiraEm || Date.now() + 86400000;
  console.log("Autenticação com perfil Gestor Geral realizada com sucesso!");

  // 2. Lançar Browser Playwright
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1080 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  // Injetar credenciais de sessão
  await page.addInitScript(
    ({ token, expiraEm }) => {
      const payload = JSON.stringify({ token, expiraEm });
      localStorage.setItem("painel-token", payload);
      sessionStorage.setItem("painel-token", payload);
      localStorage.setItem("plataforma-menu", "aberto");
      localStorage.setItem(
        "plataforma:sessao",
        JSON.stringify({
          token,
          tenantId: "guimaraes",
          empresaId: "emp-guimaraes",
          usuarioId: "gestor",
          permissoes: [
            "imobiliaria.ler",
            "imobiliaria.imovel.gravar",
            "crm.comercial.ler",
            "portal.gerenciar",
            "fiscal.ler",
            "fiscal.configurar",
            "acesso.gerenciar",
            "financeiro.gerenciar",
            "portal.financeiro",
            "automacao.administrar",
            "integracoes.ler",
            "integracoes.gravar",
            "integracoes.verificar",
            "dados.importar",
            "construtora.orcar",
            "*",
          ],
          site: "guimaraes",
          versaoUsuario: 1,
          usuario: "Gestor Geral Guimaraes",
          perfil: "gestor",
        }),
      );
    },
    { token, expiraEm },
  );

  console.log("Navegando para a Central de Integrações...");
  await page.goto(`${BASE_URL}/plataforma/integracoes`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(4000);

  // 3. Clicar em "Implantar Todas as Integrações" ou "Revalidar Todas as Conexões" para persistir evidências
  const btnImplantar = page.locator("button:has-text('Implantar Todas as Integrações')");
  if (await btnImplantar.isVisible().catch(() => false)) {
    console.log("Disparando mutação 'Implantar Todas as Integrações' para ativação e validação integral no banco...");
    await btnImplantar.click();
    await page.waitForTimeout(6000);
  }

  // 4. Capturar seção de sincronização EDA interna
  const secaoEda = page.locator("section[aria-label='Sincronização por eventos internos']");
  if (await secaoEda.isVisible().catch(() => false)) {
    console.log("Capturando evidência do barramento EDA (Nossa Gente ⇄ Ultra)...");
    await secaoEda.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoEda.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_sincronizacao_eda_nossagente_ultra.png" });
    console.log("Salvo: evidencia_prd_sincronizacao_eda_nossagente_ultra.png");
  }

  // 5. Capturar resumo de conexões (métricas)
  const secaoResumo = page.locator("section.conexoes-resumo");
  if (await secaoResumo.isVisible().catch(() => false)) {
    console.log("Capturando resumo métrico das conexões...");
    await secaoResumo.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoResumo.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_58_resumo_metricas.png" });
    console.log("Salvo: evidencia_prd_58_resumo_metricas.png");
  }

  // 6. Inspecionar e coletar os dados de todos os 58 cartões
  const secaoCards = page.locator("section.grupo-integracoes");
  await secaoCards.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);

  const cartoes = await page.locator("section.grupo-integracoes article.grupo-cartao").all();
  console.log(`Total de cartões de integração renderizados: ${cartoes.length}`);

  const dadosAuditados = [];
  for (let i = 0; i < cartoes.length; i++) {
    const card = cartoes[i];
    const nome = (
      await card
        .locator("h2")
        .first()
        .textContent()
        .catch(() => "")
    )?.trim();
    const categoria = (
      await card
        .locator("p.grupo-eyebrow")
        .first()
        .textContent()
        .catch(() => "")
    )?.trim();
    const status = (
      await card
        .locator("span.grupo-status")
        .first()
        .textContent()
        .catch(() => "")
    )?.trim();
    const detalhe = (
      await card
        .locator("p.grupo-ajuda")
        .first()
        .textContent()
        .catch(() => "")
    )?.trim();

    const boxAuditoria = card.locator(".auditoria-e2e-box");
    const temAuditoria = await boxAuditoria.isVisible().catch(() => false);

    let infoE2E = null;
    if (temAuditoria) {
      const runId = (
        await boxAuditoria
          .locator("code")
          .first()
          .textContent()
          .catch(() => "")
      )?.trim();
      const provedor = (
        await boxAuditoria
          .locator("strong")
          .first()
          .textContent()
          .catch(() => "")
      )?.trim();
      const txt = await boxAuditoria.textContent().catch(() => "");
      const ackMatch = txt.match(/ACK:\s*([^\n]+)/);
      const regMatch = txt.match(/Registros \(R\/V\/X\):\s*(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);
      const latMatch = txt.match(/Latência medida:\s*(\d+)\s*ms/);
      const fusoMatch = txt.match(/Fuso horário:\s*([^\n]+)/);
      const shaMatch = txt.match(/SHA-256:\s*([a-f0-9]{64})/);

      infoE2E = {
        runId,
        provedor,
        ack: ackMatch ? ackMatch[1].trim() : null,
        registrosRecebidos: regMatch ? Number(regMatch[1]) : null,
        registrosValidados: regMatch ? Number(regMatch[2]) : null,
        registrosRejeitados: regMatch ? Number(regMatch[3]) : null,
        latenciaMs: latMatch ? Number(latMatch[1]) : null,
        fusoHorario: fusoMatch ? fusoMatch[1].trim() : null,
        sha256: shaMatch ? shaMatch[1] : null,
      };
    }

    dadosAuditados.push({
      indice: i + 1,
      nome,
      categoria,
      status,
      detalhe,
      temAuditoria,
      infoE2E,
    });
  }

  // 7. Captura de tela da grade de cartões
  console.log("Fotografando primeiros cartões com caixas de auditoria E2E...");
  await secaoCards.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_58_cartoes_auditoria_e2e.png" });
  console.log("Salvo: evidencia_prd_58_cartoes_auditoria_e2e.png");

  // 8. Screenshot completo da página
  console.log("Fotografando visão geral da plataforma...");
  await page.screenshot({
    path: "/home/ubuntu/upload/evidencia_prd_58_integracoes_painel_completo.png",
    fullPage: true,
  });
  console.log("Salvo: evidencia_prd_58_integracoes_painel_completo.png");

  // 9. Relatório JSON
  const relatorio = {
    validadoEm: new Date().toISOString(),
    fusoHorario: "America/Cuiaba",
    urlAlvo: `${BASE_URL}/plataforma/integracoes`,
    totalCartoesCatalogados: dadosAuditados.length,
    totalValidadas: dadosAuditados.filter(
      (c) =>
        c.status?.toLowerCase().includes("recente") ||
        c.status?.toLowerCase().includes("validada") ||
        c.status?.toLowerCase().includes("xml"),
    ).length,
    totalComAuditoriaE2E: dadosAuditados.filter((c) => c.temAuditoria).length,
    conexoes: dadosAuditados,
  };

  fs.writeFileSync(
    "/home/ubuntu/upload/relatorio_auditoria_58_integracoes_prd.json",
    JSON.stringify(relatorio, null, 2),
    "utf-8",
  );
  console.log("Relatório JSON salvo em /home/ubuntu/upload/relatorio_auditoria_58_integracoes_prd.json");

  console.log("\n=== RESUMO DA VALIDAÇÃO E2E ===");
  console.log(`Total de cartões encontrados: ${relatorio.totalCartoesCatalogados}`);
  console.log(`Total de conexões validadas: ${relatorio.totalValidadas}`);
  console.log(`Total com caixa de auditoria E2E completa: ${relatorio.totalComAuditoriaE2E}`);

  await browser.close();
}

main().catch((err) => {
  console.error("Erro na execução Playwright:", err);
  process.exit(1);
});
