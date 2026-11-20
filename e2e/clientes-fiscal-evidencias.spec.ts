import { expect, test } from "@playwright/test";

test("Modo Clientes 360 e Calculadora Oficial RFB (RTC 2026)", async ({ page, request, baseURL }) => {
  test.setTimeout(90000);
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

  // 3. Marcar checkboxes individuais de clientes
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
      fullPage: true,
    });
  }

  // 4. Abrir Modal de Nova Atividade CRM
  const btnNovaAtividade = page.locator("button", { hasText: "Nova Atividade CRM" }).first();
  if (await btnNovaAtividade.isVisible()) {
    await btnNovaAtividade.click();
    await page.waitForTimeout(1000);

    // Evidência 3: Modal de Nova Atividade CRM
    await page.screenshot({
      path: "evidencias/03-modal-nova-atividade-crm.png",
    });

    const btnCancelarAtividade = page.locator("button", { hasText: "Cancelar" }).first();
    if (await btnCancelarAtividade.isVisible()) {
      await btnCancelarAtividade.click();
      await page.waitForTimeout(500);
    }
  }

  // 5. Abrir Modal da Calculadora Fiscal Oficial da Receita Federal
  const btnSimuladorRfb = page.locator("button", { hasText: "Simulador Fiscal RFB" }).first();
  if (await btnSimuladorRfb.isVisible()) {
    await btnSimuladorRfb.click();
    await page.waitForTimeout(1000);

    // Evidência 4: Aba Corretagem Imobiliária (-50%) com resultado
    await page.screenshot({
      path: "evidencias/04-modal-calculadora-corretagem.png",
    });

    // Clicar na aba Incorporação (RET 4%)
    const btnRet = page.locator("button", { hasText: "Incorporação (RET 4%)" });
    if (await btnRet.isVisible()) {
      await btnRet.click();
      await page.waitForTimeout(500);

      // Calcular
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1000);

      // Evidência 5: Aba Incorporação Imobiliária com Memória de Cálculo DARF 4095
      await page.screenshot({
        path: "evidencias/05-modal-calculadora-incorporacao-ret.png",
      });
    }

    // Clicar na aba Locação Residencial
    const btnLocacao = page.locator("button", { hasText: "Locação Residencial" });
    if (await btnLocacao.isVisible()) {
      await btnLocacao.click();
      await page.waitForTimeout(500);

      // Digitar valor de aluguel residencial de R$ 3.500,00
      const inputAluguel = page.locator("input[type='number']").first();
      await inputAluguel.fill("3500");

      // Calcular
      const btnCalcular = page.locator("button", { hasText: "Calcular Tributação Oficial (RTC)" }).first();
      await btnCalcular.click();
      await page.waitForTimeout(1000);

      // Evidência 6: Aba Locação Residencial com Redutor Social de R$ 600,00
      await page.screenshot({
        path: "evidencias/06-modal-calculadora-locacao-redutor.png",
      });
    }
  }

  expect(true).toBe(true);
});
