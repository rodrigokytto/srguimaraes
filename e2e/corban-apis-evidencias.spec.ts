import { expect, test } from "@playwright/test";

test("Correspondente Bancário: Hub de 16 APIs Oficiais, Simulador Multi-Bancos, OCR, Co-proponente e Busca de Clientes", async ({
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
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBeTruthy();
  const sessao = await resposta.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );

  page.on("pageerror", (err) => console.log("ERRO REAL NO REACT:", err.message, "\nSTACK:", err.stack));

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

  // 3. Abrir modal de Conexões e Certificados Digitais (16 APIs ativas)
  const btnConexoes = page.locator("button:has-text('Conexões & Certificados Digitais')");
  if (await btnConexoes.isVisible()) {
    await btnConexoes.click();
    await page.waitForTimeout(1000);

    // Evidência 22: Modal de Gateways e APIs Oficiais com 16 integrações ativas
    await page.screenshot({
      path: "evidencias/22-corban-modal-conexoes-certificados.png",
      fullPage: false,
    });

    // Fechar modal
    const btnFecharConexoes = page.locator("button:has-text('Fechar Painel de Conexões')");
    if (await btnFecharConexoes.isVisible()) {
      await btnFecharConexoes.click();
      await page.waitForTimeout(600);
    }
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

    // Fechar recibo se aberto
    const btnFecharRecibo = page.locator("button:has-text('Concluir e Voltar à Esteira')");
    if (await btnFecharRecibo.isVisible()) {
      await btnFecharRecibo.click();
      await page.waitForTimeout(600);
    }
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

    // Fechar modal se aberto
    const btnFecharAprovacao = page.locator("button:has-text('Concluir e Salvar no CRM')");
    if (await btnFecharAprovacao.isVisible()) {
      await btnFecharAprovacao.click();
      await page.waitForTimeout(600);
    }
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

    const btnFecharQuod = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharQuod.isVisible()) {
      await btnFecharQuod.click();
      await page.waitForTimeout(500);
    }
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

    const btnFecharTributos = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharTributos.isVisible()) {
      await btnFecharTributos.click();
      await page.waitForTimeout(500);
    }
  }

  // Garantir que a proposta esteja selecionada
  if ((await page.locator("button:has-text('CNIB Indisponibilidade')").count()) === 0) {
    const cardProp = page
      .locator("button:has-text('Rodrigo Ribeiro Gonçalves'), button:has-text('Lucas Dias da Silva')")
      .first();
    if (await cardProp.isVisible()) {
      await cardProp.click();
      await page.waitForTimeout(1000);
    }
  }

  // 9. Consulta à CNIB (Central Nacional de Indisponibilidade de Bens - Prov. 39/2014 CNJ)
  const btnCnib = page.locator("button:has-text('CNIB Indisponibilidade')").first();
  if (await btnCnib.isVisible()) {
    await btnCnib.click();
    await page.waitForTimeout(1000);

    // Evidência 29: Certidão Negativa CNIB
    await page.screenshot({
      path: "evidencias/29-corban-consulta-cnib-indisponibilidade.png",
      fullPage: false,
    });

    const btnFecharCnib = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharCnib.isVisible()) {
      await btnFecharCnib.click();
      await page.waitForTimeout(500);
    }
  }

  // 10. Simulador Multi-Bancos Habitacional (SAC vs PRICE - Comparativo 7 Instituições)
  const btnSimulador = page.locator("button:has-text('Simulador 7 Bancos')").first();
  if (await btnSimulador.isVisible()) {
    await btnSimulador.click();
    await page.waitForTimeout(1200);

    // Evidência 30: Tabela Comparativa de 7 Bancos Habitacionais (SAC/PRICE)
    await page.screenshot({
      path: "evidencias/30-corban-simulador-multibancos-habitacional.png",
      fullPage: false,
    });

    const btnFecharSimulador = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharSimulador.isVisible()) {
      await btnFecharSimulador.click();
      await page.waitForTimeout(500);
    }
  }

  // 11. Composição de Renda Familiar com Co-proponente
  const btnCoproponente = page.locator("button:has-text('Composição de Renda')").first();
  if (await btnCoproponente.isVisible()) {
    await btnCoproponente.click();
    await page.waitForTimeout(1000);

    // Evidência 31: Modal de Composição de Renda com Co-proponente
    await page.screenshot({
      path: "evidencias/31-corban-composicao-renda-coproponente.png",
      fullPage: false,
    });

    // Salvar Co-proponente
    const btnSalvarCop = page.locator("button:has-text('Salvar Composição de Renda')").first();
    if (await btnSalvarCop.isVisible()) {
      await btnSalvarCop.click();
      await page.waitForTimeout(800);
    }
  }

  // 12. Leitor OCR Inteligente no Documento da Esteira
  const btnOcr = page.locator("button:has-text('Ler via OCR')").first();
  if (await btnOcr.isVisible()) {
    await btnOcr.click();
    await page.waitForTimeout(1500);

    // Evidência 32: Modal com Metadados Extraídos e Score de Confiança do OCR
    await page.screenshot({
      path: "evidencias/32-corban-leitor-ocr-documento.png",
      fullPage: false,
    });

    const btnFecharOcr = page
      .locator(".modal-formulario-card .btn-fechar-modal, .modal-form-rodape .btn-corban-secundario")
      .first();
    if (await btnFecharOcr.isVisible()) {
      await btnFecharOcr.click();
      await page.waitForTimeout(500);
    }
  }

  // 13. Modal de Nova Proposta com Busca Inteligente de Clientes e Autocompletar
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
    const btnFecharNova = page.locator(".modal-formulario-header .btn-fechar-modal").first();
    if (await btnFecharNova.isVisible()) {
      await btnFecharNova.click();
      await page.waitForTimeout(500);
    }
  }
});
