import { chromium } from "@playwright/test";

async function main() {
  const BASE_URL = "https://guimaraes.kytto.com.br";
  const loginRes = await fetch(`${BASE_URL}/painel/entrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site: "guimaraes", usuario: "gestor", senha: process.env.SENHA_TESTE_PRD ?? "" }),
  });
  const authData = await loginRes.json();
  const token = authData.token;
  const expiraEm = authData.expiraEm || Date.now() + 86400000;

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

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
          tenantId: "casanossa",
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

  console.log("Navegando para https://guimaraes.kytto.com.br/plataforma/integracoes...");
  await page.goto(`${BASE_URL}/plataforma/integracoes`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(3000);

  // 1. Abrir os 58 agentes e tirar screenshot
  const detailsColetas = page.locator("summary:has-text('Configurar os 58 agentes')").first();
  if (await detailsColetas.isVisible().catch(() => false)) {
    console.log("Expandindo lista dos 58 agentes...");
    await detailsColetas.click();
    await page.waitForTimeout(1000);
    const secaoColetas = page.locator("section[aria-label='Controle dos agentes de coleta']");
    await secaoColetas.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_58_agentes_detalhes_ativos.png" });
    console.log("Salvo: evidencia_prd_58_agentes_detalhes_ativos.png");
  }

  // 2. Localizar e fotografar Prospecção de Empresas
  const headingProsp = page.locator("h2:has-text('Prospecção'), h3:has-text('Prospecção')").first();
  if (await headingProsp.isVisible().catch(() => false)) {
    console.log("Fotografando Prospecção de Empresas...");
    await headingProsp.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    // Selecionar o container pai
    const secaoProsp = headingProsp.locator("xpath=ancestor::section[1]");
    await secaoProsp.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_prospeccao_empresas_enriquecida.png" });
    console.log("Salvo: evidencia_prd_prospeccao_empresas_enriquecida.png");
  }

  await browser.close();
}

main().catch((err) => {
  console.error("Erro:", err);
  process.exit(1);
});
