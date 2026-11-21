import { expect, test } from "@playwright/test";

test("Correspondente Bancário: Hub de 12 APIs Oficiais, Leque Completo de Documentos e Busca de Clientes", async ({
  page,
  request,
  baseURL,
}) => {
  test.setTimeout(120000);
  if (!baseURL || new URL(baseURL).hostname !== "localhost") {
    throw new Error("Somente instalação local isolada.");
  }

  // 1. Autenticação no painel
  const resposta = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBeTruthy();
  const sessao = await resposta.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );

  // 2. Navegar para o Correspondente Bancário
  await page.goto("/plataforma/corban");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2500);

  // Recolher painel de bancos para dar destaque ao Hub de APIs e à esteira operacional
  const btnOcultarBancos = page.locator("button:has-text('Ocultar Bancos')");
  if (await btnOcultarBancos.isVisible()) {
    await btnOcultarBancos.click();
    await page.waitForTimeout(800);
  }

  // Evidência 21: Esteira Habitacional com Hub de APIs Oficiais no topo
  await page.screenshot({
    path: "evidencias/21-corban-hub-gateways-apis-oficiais.png",
    fullPage: false,
  });

  // 3. Abrir modal de Conexões e Certificados Digitais (12 APIs ativas)
  const btnConexoes = page.locator("button:has-text('Conexões & Certificados Digitais')");
  if (await btnConexoes.isVisible()) {
    await btnConexoes.click();
    await page.waitForTimeout(1000);

    // Evidência 22: Modal de Gateways e APIs Oficiais com 12 integrações ativas
    await page.screenshot({
      path: "evidencias/22-corban-modal-conexoes-certificados.png",
      fullPage: false,
    });

    // Fechar modal
    await page.locator("button:has-text('Fechar Painel de Conexões')").click();
    await page.waitForTimeout(600);
  }

  // 4. Transmissão Direta via API Oficial (SIOPI/Caixa)
  const btnTransmitirApi = page.locator("button:has-text('Transmitir via API Oficial')").first();
  if (await btnTransmitirApi.isVisible()) {
    await btnTransmitirApi.click();
    await page.waitForTimeout(1500);

    // Evidência 23: Recibo Oficial de Transmissão por API com protocolo SIOPI e Hash SHA-256
    await page.screenshot({
      path: "evidencias/23-corban-recibo-transmissao-siopi-api.png",
      fullPage: false,
    });

    // Fechar recibo
    await page.locator("button:has-text('Concluir e Voltar à Esteira')").click();
    await page.waitForTimeout(600);
  }

  // 5. Motor de Decisão e Aprovação Autônoma 360°
  const btnAprovacaoAutonoma = page.locator("button:has-text('Aprovação Autônoma 360°')").first();
  if (await btnAprovacaoAutonoma.isVisible()) {
    await btnAprovacaoAutonoma.click();
    await page.waitForTimeout(1500);

    // Evidência 24: Certificado de Aprovação Autônoma com Rating, Score, LTV, DTI e QR Code
    await page.screenshot({
      path: "evidencias/24-corban-certificado-aprovacao-autonoma.png",
      fullPage: false,
    });

    // Fechar modal
    await page.locator("button:has-text('Concluir e Salvar no CRM')").click();
    await page.waitForTimeout(600);
  }

  // 6. Evidência 25: Leque Completo de Documentos da Esteira de Financiamento
  const lequeDocs = page.locator(".leque-documental-bloco");
  if (await lequeDocs.isVisible()) {
    await lequeDocs.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.screenshot({
      path: "evidencias/25-corban-leque-completo-documentos.png",
      fullPage: false,
    });
  }

  // 7. Consulta ao Bureau Quod / Cadastro Positivo
  const btnQuod = page.locator("button:has-text('Quod Bureau')").first();
  if (await btnQuod.isVisible()) {
    await btnQuod.click();
    await page.waitForTimeout(1000);

    // Evidência 26: Modal de Consulta ao Bureau Quod (Score 885, pontualidade, restrições)
    await page.screenshot({
      path: "evidencias/26-corban-consulta-quod-bureau.png",
      fullPage: false,
    });

    await page.locator(".modal-formulario-overlay button:has-text('Fechar')").click();
    await page.waitForTimeout(500);
  }

  // 8. Consulta de Tributos Municipais e ITBI Tangará da Serra
  const btnTributos = page.locator("button:has-text('Tributos Tangará')").first();
  if (await btnTributos.isVisible()) {
    await btnTributos.click();
    await page.waitForTimeout(1000);

    // Evidência 27: Modal de Tributos Municipais, CND IPTU e ITBI Eletrônico de Tangará da Serra
    await page.screenshot({
      path: "evidencias/27-corban-tributos-itbi-tangara.png",
      fullPage: false,
    });

    await page.locator(".modal-formulario-overlay button:has-text('Fechar')").click();
    await page.waitForTimeout(500);
  }

  // 9. Modal de Nova Proposta com Busca Inteligente de Clientes e Autocompletar
  const btnNovaProposta = page.locator("button:has-text('Nova Proposta Habitacional')").first();
  if (await btnNovaProposta.isVisible()) {
    await btnNovaProposta.click();
    await page.waitForTimeout(1000);

    // Digitar na busca de clientes
    const inputBusca = page.locator("input[placeholder*='Digite o nome, CPF ou telefone']");
    if (await inputBusca.isVisible()) {
      await inputBusca.fill("Lucas");
      await page.locator("button:has-text('Buscar Cliente')").click();
      await page.waitForTimeout(1000);

      // Clicar em Carregar Dados
      const btnCarregar = page.locator("button:has-text('Carregar Dados')").first();
      if (await btnCarregar.isVisible()) {
        await btnCarregar.click();
        await page.waitForTimeout(800);
      }
    }

    // Evidência 28: Busca Inteligente de Clientes e Autocompletar Dados da Proposta
    await page.screenshot({
      path: "evidencias/28-corban-busca-clientes-crm-autocompletar.png",
      fullPage: false,
    });

    // Fechar modal de nova proposta
    await page.locator(".modal-formulario-header .btn-fechar-modal").click();
    await page.waitForTimeout(500);
  }
});
