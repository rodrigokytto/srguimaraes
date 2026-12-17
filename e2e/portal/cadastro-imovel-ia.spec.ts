import { expect, test } from "@playwright/test";

test.describe("Cadastro Inteligente de Imóveis com IA e Integração WhatsApp Oficial", () => {
  test("deve carregar a interface completa com WhatsApp conectado e permitir fluxo integral", async ({
    page,
    request,
  }) => {
    // 1. Autenticação oficial no painel da plataforma
    const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    });
    expect(login.ok()).toBeTruthy();
    const sessao = await login.json();
    await page.addInitScript(
      ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
      sessao,
    );
    page.on("pageerror", (err) => console.log("REACT PAGEERROR:", err.message, err.stack));
    page.on("console", (msg) => {
      if (msg.type() === "error") console.log("BROWSER ERROR:", msg.text());
    });

    // 2. Navega até a página de cadastro inteligente
    await page.goto("/plataforma/cadastro-imovel-ia");

    // Verifica elementos do cabeçalho
    await expect(page.getByText("Cadastro Inteligente de Imóveis com IA")).toBeVisible();
    await expect(page.getByText(/WhatsApp Oficial Conectado/)).toBeVisible();
    await expect(page.getByText("+55 65 99660-4681")).toBeVisible();

    // 3. Abre o modal de Captações do WhatsApp da Plataforma
    const btnWpp = page.getByRole("button", { name: /Puxar Captações do WhatsApp/ });
    await expect(btnWpp).toBeVisible();
    await btnWpp.click();

    // Modal aberto com mensagens recebidas
    await expect(page.getByRole("heading", { name: /Captações Recentes do WhatsApp/ })).toBeVisible();
    const btnUsarNaIa = page.getByRole("button", { name: "Usar na IA & Analisar" }).first();
    await expect(btnUsarNaIa).toBeVisible();
    if (page.viewportSize()?.width && page.viewportSize()!.width > 600) {
      await page.screenshot({ path: "evidencia-cadastro-imovel-ia-whatsapp.png", fullPage: true });
    }
    await btnUsarNaIa.click();

    // Verifica que o texto foi importado para a área de transferência da IA
    const textarea = page.locator("textarea").first();
    await expect(textarea).not.toBeEmpty();

    // 4. Executa a extração cognitiva com IA (Guimaraes AI)
    const btnExtrair = page.getByRole("button", { name: /Extrair Dados com IA/ });
    await expect(btnExtrair).toBeVisible();
    await btnExtrair.click();

    // Aguarda extração da ficha
    await expect(page.getByText("2. Ficha do Imóvel Estruturada")).toBeVisible();
    await expect(page.getByText(/Confiança:/)).toBeVisible();
    await expect(page.getByText(/Galeria de Imagens/)).toBeVisible();
    if (page.viewportSize()?.width && page.viewportSize()!.width > 600) {
      await page.screenshot({ path: "evidencia-cadastro-imovel-ia-desktop.png", fullPage: true });
    }

    // 5. Testa a edição inline de campos
    const btnEditar = page.getByRole("button", { name: "Editar Campos" });
    await expect(btnEditar).toBeVisible();
    await btnEditar.scrollIntoViewIfNeeded();
    await btnEditar.click();
    await expect(page.getByRole("button", { name: "Salvar Edição" })).toBeVisible();
    await page.getByRole("button", { name: "Salvar Edição" }).click();

    // 6. Aciona o Agente Fotógrafo IA (HDR)
    const btnFotografo = page.getByRole("button", { name: /Agente Fotógrafo/ });
    await expect(btnFotografo).toBeVisible();
    await btnFotografo.click();
    await expect(page.getByText(/Diagnóstico do Agente Fotógrafo IA/)).toBeVisible();

    // 7. Abre modal e dispara ficha no WhatsApp
    const btnDispararWpp = page.getByRole("button", { name: "Disparar WhatsApp" });
    await expect(btnDispararWpp).toBeVisible();
    await btnDispararWpp.click();

    await expect(page.getByRole("heading", { name: "Disparar Ficha no WhatsApp Oficial" })).toBeVisible();
    const btnEnviarAgora = page.getByRole("button", { name: "Enviar Agora" });
    await expect(btnEnviarAgora).toBeVisible();
    await btnEnviarAgora.click();

    await expect(page.getByText(/Ficha disparada com sucesso via WhatsApp oficial/)).toBeVisible();
    await expect(page.getByText(/Abrir no WhatsApp Web/)).toBeVisible();
    await page.getByRole("button", { name: "Fechar" }).click();

    // 8. Salva o imóvel no repositório oficial
    const btnSalvar = page.getByRole("button", { name: "Salvar no Acervo" });
    await expect(btnSalvar).toBeVisible();
    await btnSalvar.click();
    await expect(page.getByText("Salvo & Publicado!")).toBeVisible();

    // 9. Alterna para a aba do Acervo Cadastrado
    await page.getByRole("button", { name: /Acervo Cadastrado/ }).click();
    await expect(page.getByRole("heading", { name: /Acervo de Imóveis Cadastrados com IA/ })).toBeVisible();
    await expect(page.locator("text=Abrir na IA").first()).toBeVisible();

    // Captura screenshot de evidência visual
    await page.screenshot({ path: "evidencia-cadastro-imovel-ia.png", fullPage: true });
    if (page.viewportSize()?.width && page.viewportSize()!.width < 600) {
      await page.screenshot({ path: "evidencia-cadastro-imovel-ia-mobile.png", fullPage: true });
    }
  });

  test("deve suportar upload de arquivo de áudio e certidão de matrícula do 1º RI", async ({ page, request }) => {
    // 1. Autenticação oficial no painel da plataforma
    const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    });
    expect(login.ok()).toBeTruthy();
    const sessao = await login.json();
    await page.addInitScript(
      ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
      sessao,
    );

    await page.goto("/plataforma/cadastro-imovel-ia");

    // Testa seletor Matrícula RI
    await page.getByRole("button", { name: "Matrícula RI" }).click();
    await expect(page.getByText(/Certidão de Matrícula do 1º Ofício de Tangará da Serra/)).toBeVisible();

    // Testa exemplo da matrícula
    await page.getByRole("button", { name: "Ex. 1º RI" }).click();
    const textarea = page.locator("textarea").first();
    await expect(textarea).toContainText("MATRÍCULA Nº 42.189");

    // Testa seletor Áudio / Voz
    await page.getByRole("button", { name: "Voz / Áudio" }).click();
    await expect(page.getByRole("button", { name: "Gravar pelo Microfone" })).toBeVisible();
    await expect(page.getByText("Upload Áudio (.opus, .ogg, .mp3)")).toBeVisible();
  });
});
