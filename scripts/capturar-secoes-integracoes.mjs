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
    viewport: { width: 1440, height: 1080 },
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
  await page.waitForTimeout(4000);

  // 1. Localizar a seção de Controle de Coletas
  const secaoColetas = page.locator("section[aria-label='Controle dos agentes de coleta']");
  if (await secaoColetas.isVisible().catch(() => false)) {
    console.log("Fotografando seção de Controle de Coletas...");
    await secaoColetas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoColetas.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_secao_controle_coletas.png" });
    console.log("Salvo: evidencia_prd_secao_controle_coletas.png");
  } else {
    console.log("Buscando por texto 'Agentes de coleta periódica'...");
    const heading = page.locator("h2:has-text('Agentes de coleta')").first();
    if (await heading.isVisible().catch(() => false)) {
      await heading.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_secao_controle_coletas.png" });
      console.log("Salvo: evidencia_prd_secao_controle_coletas.png");
    }
  }

  // 2. Localizar a seção de Prospecção de Empresas
  const secaoProspeccao = page.locator("section[aria-label='Prospecção pública de empresas']");
  if (await secaoProspeccao.isVisible().catch(() => false)) {
    console.log("Fotografando seção de Prospecção de Empresas...");
    await secaoProspeccao.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await secaoProspeccao.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_secao_prospeccao_empresas.png" });
    console.log("Salvo: evidencia_prd_secao_prospeccao_empresas.png");
  }

  // 3. Captura da visão de tela inteira
  console.log("Capturando visão geral...");
  await page.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_integracoes_completo.png", fullPage: true });
  console.log("Salvo: evidencia_prd_integracoes_completo.png");

  await browser.close();
}

main().catch((err) => {
  console.error("Erro:", err);
  process.exit(1);
});
