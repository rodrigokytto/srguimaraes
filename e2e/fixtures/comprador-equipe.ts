import { expect, type Page } from "@playwright/test";

export async function abrirCompradorComoEquipe(page: Page) {
  // O formulário de login encaminha para a página inicial do perfil.
  // A suíte de compras entra por uma sessão real e abre a rota específica.
  const login = await page.request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok(), `O login da equipe retornou HTTP ${login.status()}`).toBe(true);
  const { token, expiraEm } = await login.json();
  await page.addInitScript((sessao) => sessionStorage.setItem("painel-token", JSON.stringify(sessao)), {
    token,
    expiraEm,
  });
  await page.goto("/plataforma/construtora/comprador-inteligente");
}
