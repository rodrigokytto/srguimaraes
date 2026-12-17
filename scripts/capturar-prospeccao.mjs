import { chromium } from "@playwright/test";

const BASE_URL = "https://guimaraes.kytto.com.br";
const loginRes = await fetch(`${BASE_URL}/painel/entrar`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ site: "guimaraes", usuario: "gestor", senha: process.env.SENHA_TESTE_PRD ?? "" }),
});
const { token, expiraEm } = await loginRes.json();
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.addInitScript(
  ({ token, expiraEm }) => {
    const payload = JSON.stringify({ token, expiraEm });
    localStorage.setItem("painel-token", payload);
    sessionStorage.setItem("painel-token", payload);
    localStorage.setItem(
      "plataforma:sessao",
      JSON.stringify({
        token,
        tenantId: "casanossa",
        empresaId: "emp-guimaraes",
        usuarioId: "gestor",
        permissoes: [
          "imobiliaria.ler",
          "integracoes.ler",
          "integracoes.gravar",
          "integracoes.verificar",
          "dados.importar",
          "automacao.administrar",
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

await page.goto(`${BASE_URL}/plataforma/integracoes`, { waitUntil: "networkidle", timeout: 45000 });
await page.waitForTimeout(3000);
const el = page.locator("#prospeccao");
if (await el.isVisible()) {
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  await el.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_secao_prospeccao_empresas.png" });
  console.log("SUCESSO: foto salva em /home/ubuntu/upload/evidencia_prd_secao_prospeccao_empresas.png");
} else {
  console.log("Elemento #prospeccao nao visivel");
}
await browser.close();
