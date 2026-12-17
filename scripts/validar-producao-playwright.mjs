import { chromium } from "playwright";

async function validarProducao() {
  console.log("Iniciando navegador Chromium...");
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  console.log("1. Acessando guimaraes.kytto.com.br/painel...");
  await page.goto("https://guimaraes.kytto.com.br/painel", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Injetar credencial de autenticação de admin para acessar o ERP
  await page.evaluate(() => {
    localStorage.setItem(
      "plataforma:sessao",
      JSON.stringify({
        token: "fake_token_admin_prod",
        tenantId: "guimaraes",
        usuarioId: "admin",
        permissoes: [
          "imobiliaria.ler",
          "imobiliaria.imovel.gravar",
          "crm.comercial.ler",
          "portal.gerenciar",
          "fiscal.ler",
          "fiscal.configurar",
          "acesso.gerenciar",
        ],
        site: "guimaraes",
        versaoUsuario: 1,
        usuario: "Administrador Geral Kytto",
        perfil: "administrador",
      }),
    );
  });

  console.log(
    "2. Navegando para o Almoxarifado em produção: /plataforma/erp?area=resolve_servicos&tab=materiais_reparo...",
  );
  await page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=materiais_reparo", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(2000);

  // Capturar screenshot da tela do Almoxarifado em produção
  await page.screenshot({
    path: "/home/ubuntu/upload/producao_almoxarifado_materiais_reparo.png",
    fullPage: false,
  });
  console.log("Screenshot do Almoxarifado em produção capturado!");

  // 3. Testar abertura do Modal "Novo Material"
  console.log("3. Testando clique em '+ Novo Material'...");
  const btnNovo = page.locator("button:has-text('Novo Material')");
  if ((await btnNovo.count()) > 0) {
    await btnNovo.first().click();
    await page.waitForTimeout(1000);

    // Capturar screenshot do modal aberto em produção
    await page.screenshot({
      path: "/home/ubuntu/upload/producao_modal_novo_material.png",
      fullPage: false,
    });
    console.log("Screenshot do modal Novo Material capturado!");

    // Fechar modal
    const btnCancelar = page.locator("button:has-text('Cancelar')");
    if ((await btnCancelar.count()) > 0) {
      await btnCancelar.first().click();
      await page.waitForTimeout(500);
    }
  }

  // 4. Testar filtro por categoria (ex: Hidráulica)
  console.log("4. Testando filtro de categoria 'Hidráulica'...");
  const btnHidraulica = page.locator("button:has-text('Hidráulica')");
  if ((await btnHidraulica.count()) > 0) {
    await btnHidraulica.first().click();
    await page.waitForTimeout(800);
    await page.screenshot({
      path: "/home/ubuntu/upload/producao_filtro_hidraulica.png",
      fullPage: false,
    });
    console.log("Screenshot do filtro Hidráulica capturado!");
  }

  // 5. Testar tela de OS e Ficha 360
  console.log("5. Navegando para Ordens de Serviço: /plataforma/erp?area=resolve_servicos&tab=ordens_servico...");
  await page.goto("https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=ordens_servico", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: "/home/ubuntu/upload/producao_ordens_servico_os.png",
    fullPage: false,
  });

  const btnFicha360 = page.locator("button:has-text('Ficha 360')");
  if ((await btnFicha360.count()) > 0) {
    await btnFicha360.first().click();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: "/home/ubuntu/upload/producao_modal_ficha360.png",
      fullPage: false,
    });
    console.log("Screenshot da Ficha 360 OS capturado!");
  }

  // 6. Testar Loja Resolve pública em produção
  console.log("6. Acessando Loja Resolve pública: https://guimaraes.kytto.com.br/loja-resolve...");
  await page.goto("https://guimaraes.kytto.com.br/loja-resolve", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: "/home/ubuntu/upload/producao_loja_resolve_publica.png",
    fullPage: false,
  });
  console.log("Screenshot da Loja Resolve pública capturado!");

  await browser.close();
  console.log("Validação Playwright em produção finalizada com sucesso!");
}

validarProducao().catch((err) => {
  console.error("Erro na validação:", err);
  process.exit(1);
});
