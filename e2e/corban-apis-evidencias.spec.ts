import { expect, test } from "@playwright/test";

test("Correspondente Bancário: Hub de APIs Oficiais, Transmissão SIOPI e Motor de Aprovação Autônoma", async ({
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

  // 3. Abrir modal de Conexões e Certificados Digitais
  const btnConexoes = page.locator("button:has-text('Conexões & Certificados Digitais')");
  if (await btnConexoes.isVisible()) {
    await btnConexoes.click();
    await page.waitForTimeout(1000);

    // Evidência 22: Modal de Gateways e APIs Oficiais com métricas de latência e certificados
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
});
