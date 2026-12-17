import { chromium } from "@playwright/test";

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // Injetar token no localStorage antes de qualquer script carregar
  await page.addInitScript(() => {
    const payload = JSON.stringify({
      token: "jwt-simulado-painel-guimaraes",
      expiraEm: Date.now() + 30 * 24 * 3600 * 1000,
    });
    localStorage.setItem("painel-token", payload);
    sessionStorage.setItem("painel-token", payload);
  });

  // Interceptar rotas do painel com dados realistas da equipe Guimarães
  await page.route("**/painel/sessao", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        usuario: {
          id: "u-admin-01",
          nome: "Rodrigo Gonçalves",
          login: "rodrigo.goncalves",
          perfil: "administrador",
          ativo: true,
        },
        gerenciar: true,
        persistente: true,
      }),
    });
  });

  await page.route("**/painel/usuarios", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: "u-admin-01",
          nome: "Rodrigo Gonçalves",
          login: "rodrigo.goncalves",
          perfil: "administrador",
          ativo: true,
        },
        {
          id: "u-ger-02",
          nome: "Valéria Oliveira",
          login: "valeria.oliveira",
          perfil: "gerente",
          ativo: true,
        },
        {
          id: "u-apple-corr-01",
          nome: "Corretor Homologação (Apple Review)",
          login: "corretor.apple@guimaraes.com.br",
          perfil: "corretor",
          ativo: true,
        },
        {
          id: "u-apple-cli-02",
          nome: "Cliente Homologação (Apple Review)",
          login: "cliente.apple@guimaraes.com.br",
          perfil: "cliente",
          ativo: true,
        },
        {
          id: "u-corr-03",
          nome: "Carlos Eduardo Mendes",
          login: "carlos.mendes",
          perfil: "corretor",
          ativo: true,
        },
        {
          id: "u-op-04",
          nome: "Marcos Vinícius Silva",
          login: "marcos.silva",
          perfil: "operacao",
          ativo: true,
        },
        {
          id: "u-fin-05",
          nome: "Mariana Souza",
          login: "mariana.souza",
          perfil: "financeiro",
          ativo: true,
        },
        {
          id: "u-atend-06",
          nome: "Central de Atendimento Guimaraes",
          login: "guimaraes.waha",
          perfil: "atendente",
          ativo: true,
        },
        {
          id: "u-cred-07",
          nome: "Ana Paula Corban",
          login: "ana.corban",
          perfil: "analista_credito",
          ativo: true,
        },
        {
          id: "u-inativo-08",
          nome: "Corretor Desligado Teste",
          login: "corretor.antigo",
          perfil: "corretor",
          ativo: false,
        },
      ]),
    });
  });

  await page.route("**/painel/usuarios/status-apple", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        pronto: true,
        corretor: {
          id: "u-apple-corr-01",
          login: "corretor.apple@guimaraes.com.br",
          nome: "Corretor Homologação (Apple Review)",
          perfil: "corretor",
          ativo: true,
        },
        cliente: {
          id: "u-apple-cli-02",
          login: "cliente.apple@guimaraes.com.br",
          nome: "Cliente Homologação (Apple Review)",
          perfil: "cliente",
          ativo: true,
        },
        credenciais: {
          corretor: {
            login: "corretor.apple@guimaraes.com.br",
            senha: "Guimaraes@Corretor2026!",
            perfil: "corretor",
            app: "Guimarães Corretor (iOS)",
            urlAlvo: "https://guimaraes.kytto.com.br/plataforma/imoveis",
          },
          cliente: {
            login: "cliente.apple@guimaraes.com.br",
            senha: "Guimaraes@Cliente2026!",
            perfil: "cliente",
            app: "Guimarães Cliente (iOS)",
            urlAlvo: "https://guimaraes.kytto.com.br/cliente?aba=vistorias",
          },
        },
      }),
    });
  });

  await page.route("**/painel/usuarios/sincronizar-apple", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        mensagem: "Credenciais de homologação Apple sincronizadas e ativas.",
      }),
    });
  });

  await page.route("**/painel/segundo-fator", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        disponivel: true,
        ativo: true,
        recuperacoesRestantes: 8,
      }),
    });
  });

  await page.route("**/painel/passkeys", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  console.log("Navegando para http://127.0.0.1:4173/plataforma/usuarios...");
  await page.goto("http://127.0.0.1:4173/plataforma/usuarios", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);

  // 1. Screenshot da listagem completa com KPIs e tabela moderna
  await page.screenshot({
    path: "/home/ubuntu/imob-facil/relatorios/tela_usuarios_guimaraes_lista.png",
    fullPage: false,
  });
  console.log("Screenshot da listagem salvo!");

  // 2. Clicar no botão "+ Novo Usuário" para abrir o modal
  const btnNovo = page.locator('button:has-text("+ Novo Usuário"), button:has-text("Novo Usuário")').first();
  if (await btnNovo.isVisible()) {
    await btnNovo.click();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: "/home/ubuntu/imob-facil/relatorios/tela_usuarios_guimaraes_modal_novo.png",
      fullPage: false,
    });
    console.log("Screenshot do modal Novo Usuário salvo!");

    // Fechar modal
    await page.locator('button:has-text("Cancelar")').click();
    await page.waitForTimeout(300);
  }

  // 3. Clicar no botão Excluir do segundo usuário (Valéria Oliveira) para ver modal de confirmação
  const btnExcluir = page.locator("button.btn-acao.excluir").nth(1);
  if (await btnExcluir.isVisible()) {
    await btnExcluir.click();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: "/home/ubuntu/imob-facil/relatorios/tela_usuarios_guimaraes_modal_excluir.png",
      fullPage: false,
    });
    console.log("Screenshot do modal Excluir salvo!");
  }

  await browser.close();
}

main().catch((err) => {
  console.error("Erro:", err);
  process.exit(1);
});
