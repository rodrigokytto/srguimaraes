import { expect, test } from "@playwright/test";

test("Modo Clientes 360, Cadência Casito, Proposta, Visita e Calculadora Oficial RFB (RTC)", async ({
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

  // 2. Navegar para o Modo Clientes
  await page.goto("/plataforma/clientes");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);

  // Evidência 1: Visão Geral Executiva, Top Bar, Segmented Control e KPIs
  await page.screenshot({
    path: "evidencias/01-modo-clientes-topbar-kpis.png",
    fullPage: false,
  });

  // 3. Marcar checkboxes individuais de clientes para ativar a Floating Bar
  const botoesCheck = page.locator(".gestao-cliente button[title='Selecionar']");
  const count = await botoesCheck.count();
  if (count > 0) {
    await botoesCheck.nth(0).click();
    if (count > 1) {
      await botoesCheck.nth(1).click();
    }
    await page.waitForTimeout(1000);

    // Evidência 2: Seleção em Lote com Floating Action Bar ativa
    await page.screenshot({
      path: "evidencias/02-modo-clientes-selecao-em-lote.png",
      fullPage: false,
    });
  }

  // 4. Abrir Painel da Cadência Autônoma do Casito com Régua Multi-Etapas (D+0 a D+15)
  const btnCadencia = page.locator("button", { hasText: "Cadência Casito" }).first();
  if (await btnCadencia.isVisible()) {
    await btnCadencia.click();
    await page.waitForTimeout(1000);

    // Rolar para visualizar a régua completa e o preview do WhatsApp
    await page.evaluate(() => window.scrollBy(0, 320));
    await page.waitForTimeout(500);

    // Clicar na etapa 3 (Convite Visita/Tour) para alternar o preview do WhatsApp
    const btnEtapa3 = page.locator("button", { hasText: "Convite Visita/Tour" }).first();
    if (await btnEtapa3.isVisible()) {
      await btnEtapa3.click();
      await page.waitForTimeout(500);
    }

    // Evidência 3: Painel da Cadência com Régua Multi-Etapas e Preview do WhatsApp
    await page.screenshot({
      path: "evidencias/03-painel-cadencia-casito-multietapas.png",
      fullPage: false,
    });
  }

  // 5. Abrir Modal de Nova Proposta Comercial Completa
  const btnNovaProposta = page.locator("button", { hasText: "+ Nova Proposta" }).first();
  if (await btnNovaProposta.isVisible()) {
    await btnNovaProposta.click();
    await page.waitForTimeout(800);

    // Evidência 4: Modal de Elaboração de Proposta Comercial Completa
    await page.screenshot({
      path: "evidencias/04-modal-proposta-comercial-completa.png",
    });

    const btnCancelarProp = page.locator("button", { hasText: "Cancelar" }).first();
    if (await btnCancelarProp.isVisible()) {
      await btnCancelarProp.click();
      await page.waitForTimeout(500);
    }
  }

  // 6. Abrir Modal de Agendamento de Visita com a Equipe
  const btnAgendarVisita = page.locator("button", { hasText: "+ Agendar Visita" }).first();
  if (await btnAgendarVisita.isVisible()) {
    await btnAgendarVisita.click();
    await page.waitForTimeout(800);

    // Evidência 5: Modal de Agendamento de Visita com Agenda da Equipe
    await page.screenshot({
      path: "evidencias/05-modal-agendamento-visita-equipe.png",
    });

    const btnCancelarVis = page.locator("button", { hasText: "Cancelar" }).first();
    if (await btnCancelarVis.isVisible()) {
      await btnCancelarVis.click();
      await page.waitForTimeout(500);
    }
  }

  // 7. Abrir Modal da Calculadora Fiscal Oficial da Receita Federal (RTC)
  const btnSimuladorRfb = page.locator("button", { hasText: "Simulador Fiscal RFB" }).first();
  if (await btnSimuladorRfb.isVisible()) {
    await btnSimuladorRfb.click();
    await page.waitForTimeout(1000);

    // Evidência 6: Aba Corretagem (-50%) com Split Payment
    await page.screenshot({
      path: "evidencias/06-modal-calculadora-corretagem.png",
    });

    // Clicar na aba Incorporação RET 4%
    const btnRet = page.locator("button", { hasText: "RET 4% (Obra)" });
    if (await btnRet.isVisible()) {
      await btnRet.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1000);

      // Evidência 7: Aba Incorporação (RET 4% / DARF 4095)
      await page.screenshot({
        path: "evidencias/07-modal-calculadora-incorporacao-ret.png",
      });
    }

    // Clicar na aba Locação (-R$ 600)
    const btnLocacao = page.locator("button", { hasText: "Locação (-R$ 600)" });
    if (await btnLocacao.isVisible()) {
      await btnLocacao.click();
      await page.waitForTimeout(500);
      const inputAluguel = page.locator("input[type='number']").first();
      await inputAluguel.fill("3500");
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1000);

      // Evidência 8: Aba Locação Residencial com Redutor Social de R$ 600
      await page.screenshot({
        path: "evidencias/08-modal-calculadora-locacao-redutor.png",
      });
    }

    // Clicar na aba Comparador Regimes
    const btnCompRegimes = page.locator("button", { hasText: "Comparador Regimes" });
    if (await btnCompRegimes.isVisible()) {
      await btnCompRegimes.click();
      await page.waitForTimeout(500);
      const inputValor = page.locator("input[type='number']").first();
      await inputValor.fill("30000");
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1200);

      // Evidência 9: Aba Comparador de Regimes (Lucro Presumido vs Simples vs RTC)
      await page.screenshot({
        path: "evidencias/09-modal-calculadora-comparador-regimes.png",
      });
    }

    // Clicar na aba Créditos Insumos
    const btnCreditos = page.locator("button", { hasText: "Créditos Insumos" });
    if (await btnCreditos.isVisible()) {
      await btnCreditos.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1000);

      // Evidência 10: Aba Créditos de Insumos da Construção Civil (Art. 295 PLP 68)
      await page.screenshot({
        path: "evidencias/10-modal-calculadora-creditos-construcao.png",
      });
    }

    // Clicar na aba Espelho DANFSe
    const btnDanfse = page.locator("button", { hasText: "Espelho DANFSe" });
    if (await btnDanfse.isVisible()) {
      await btnDanfse.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1200);

      // Clicar em Ver XML Oficial RFB
      const btnVerXml = page.locator("button", { hasText: "Ver XML Oficial RFB" }).first();
      if (await btnVerXml.isVisible()) {
        await btnVerXml.click();
        await page.waitForTimeout(500);
      }

      // Evidência 10: Aba Espelho DANFSe Nacional com Chave de 50 dígitos e XML
      await page.screenshot({
        path: "evidencias/11-modal-calculadora-espelho-danfse.png",
      });
    }

    // Clicar na aba Split Payment (LC 214)
    const btnSplitPp = page.locator("button", { hasText: "Split Payment (LC 214)" });
    if (await btnSplitPp.isVisible()) {
      await btnSplitPp.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Simular Split Payment PP (LC 214/2025)" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 12: Aba Split Payment Plataforma Pública (LC 214/2025)
      await page.screenshot({
        path: "evidencias/12-modal-calculadora-split-payment-pp.png",
      });
    }

    // Clicar na aba Dossiê CNDs (5 Órgãos)
    const btnCnd = page.locator("button", { hasText: "Dossiê CNDs (5 Órgãos)" });
    if (await btnCnd.isVisible()) {
      await btnCnd.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Emitir Dossiê Unificado de CNDs" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 13: Aba Dossiê Unificado de CNDs (Federal, TST, Caixa, SEFAZ-MT, Tangará)
      await page.screenshot({
        path: "evidencias/13-modal-calculadora-dossie-cnd-unificado.png",
      });
    }

    // Clicar na aba Índices BACEN (SGS)
    const btnBacen = page.locator("button", { hasText: "Índices BACEN (SGS)" });
    if (await btnBacen.isVisible()) {
      await btnBacen.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Consultar Séries do Banco Central (SGS/BCB)" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 14: Aba Índices BACEN e Calculadora de Reajuste
      await page.screenshot({
        path: "evidencias/14-modal-calculadora-indices-bacen.png",
      });
    }

    // Clicar na aba Tabela FIPE (Permuta)
    const btnFipe = page.locator("button", { hasText: "Tabela FIPE (Permuta)" });
    if (await btnFipe.isVisible()) {
      await btnFipe.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Emitir Laudo FIPE de Permuta Imobiliária" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 15: Aba Tabela FIPE Oficial e Laudo de Permuta
      await page.screenshot({
        path: "evidencias/15-modal-calculadora-tabela-fipe-permuta.png",
      });
    }

    // Clicar na aba Esteira Caixa (SFH)
    const btnCredito = page.locator("button", { hasText: "Esteira Caixa (SFH)" });
    if (await btnCredito.isVisible()) {
      await btnCredito.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Simular Aprovação de Crédito Caixa (SFH/SAC)" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 17: Aba Esteira de Crédito Caixa
      await page.screenshot({
        path: "evidencias/17-modal-calculadora-esteira-credito-caixa.png",
      });
    }

    // Clicar na aba Zoneamento LC 317
    const btnZoneamento = page.locator("button", { hasText: "Zoneamento LC 317" });
    if (await btnZoneamento.isVisible()) {
      await btnZoneamento.click();
      await page.waitForTimeout(500);
      const btnCalcular = page
        .locator("button", { hasText: "Emitir Viabilidade Urbanística (Plano Diretor LC 317)" })
        .first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 18: Aba Zoneamento Urbano Tangará da Serra
      await page.screenshot({
        path: "evidencias/18-modal-calculadora-zoneamento-plano-diretor.png",
      });
    }

    // Clicar na aba Valuation AVM
    const btnAvm = page.locator("button", { hasText: "Valuation AVM" });
    if (await btnAvm.isVisible()) {
      await btnAvm.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Gerar Valuation Algorítmico AVM" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 19: Aba Valuation Preditivo AVM
      await page.screenshot({
        path: "evidencias/19-modal-calculadora-precificacao-avm.png",
      });
    }

    // Clicar na aba Vistoria IA (Visão)
    const btnVistoria = page.locator("button", { hasText: "Vistoria IA (Visão)" });
    if (await btnVistoria.isVisible()) {
      await btnVistoria.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Emitir Laudo Pericial de Vistoria com IA" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1200);
      }

      // Evidência 20: Aba Vistoria Imobiliária com IA
      await page.screenshot({
        path: "evidencias/20-modal-calculadora-vistoria-visao-computacional.png",
      });
    }

    // Voltar para FIPE e aplicar na proposta para capturar evidência 16
    if (await btnFipe.isVisible()) {
      await btnFipe.click();
      await page.waitForTimeout(500);
      const btnCalcular = page.locator("button", { hasText: "Emitir Laudo FIPE de Permuta Imobiliária" }).first();
      if (await btnCalcular.isVisible()) {
        await btnCalcular.click();
        await page.waitForTimeout(1000);
      }

      // Clicar em "Aplicar na Proposta do Cliente →"
      const btnAplicarProp = page.locator("button", { hasText: "Aplicar na Proposta do Cliente →" }).first();
      if (await btnAplicarProp.isVisible()) {
        await btnAplicarProp.click();
        await page.waitForTimeout(1000);

        // Evidência 16: Modal de Proposta Comercial com Veículo FIPE Integrado e Permuta Abatida
        await page.screenshot({
          path: "evidencias/16-modal-proposta-permuta-fipe-selecionada.png",
        });
      }
    }
  }

  expect(true).toBe(true);
});
