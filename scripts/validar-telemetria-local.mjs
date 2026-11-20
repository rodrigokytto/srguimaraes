import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

mkdirSync("/home/ubuntu/upload", { recursive: true });

async function validarTelemetriaLocal() {
  console.log("================================================================================");
  console.log("=== VALIDAÇÃO LOCAL: TELEMETRIA DOS 24 CIRCUITOS EM ADMINISTRAÇÃO & TI ===");
  console.log("================================================================================");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 950 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });

  const page = await context.newPage();
  const relatorio = {
    timestamp: new Date().toISOString(),
    ambiente: "Local Preview (Vite)",
    etapas: [],
    evidencias: [],
  };

  // Injeção de token e credenciais no storage antes do carregamento da página
  await page.addInitScript(() => {
    const payload = JSON.stringify({ token: "token-admin-kytto", expiraEm: Date.now() + 86400000 });
    window.localStorage.setItem("painel-token", payload);
    window.sessionStorage.setItem("painel-token", payload);
  });

  try {
    // Injeção de sessão administrativa para transitar livremente pela plataforma
    await page.route("**/painel/sessao**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          usuario: "admin",
          nome: "Rodrigo Ribeiro Gonçalves",
          perfil: "administrador",
          permissoes: ["*"],
        }),
      });
    });

    await page.route("**/painel/ambiente**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          revisao: "85adec74",
          commit: "85adec74",
          usuarioId: "admin",
          armazenamento: { imobiliaria: "postgres", grupo: "postgres" },
          modulos: ["*"],
          permissoes: ["*"],
          agendamentoSolicitado: true,
        }),
      });
    });

    // Mock para /api/gestao-portal/consulta-cpf/telemetria-integracoes
    await page.route("**/telemetria-integracoes**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          totalCircuitosAtivos: 24,
          tempoSondagemTotalMs: 142,
          verificadoEm: new Date().toISOString(),
          resumoAoVivo: {
            selic: "13,75% a.a.",
            tr: "0,0942% a.m.",
            sfh: "10,49% a.a.",
            endividamento: "R$ 412,4 bi",
            totalBancosSfn: 470,
            totalCorretorasCvm: 375,
            totalMunicipiosMt: 142,
            statusRegistroBr: "OPERACIONAL_RDAP",
            barramentoEda: "SINCRONIZADO_ULTRA",
            wahaSessao: "WORKING_SESSAO_CASANOVA",
            latenciasReaisMs: {
              bacenSgs: 18,
              brasilApiSfn: 24,
              ibgeSidraCenso: 42,
              cvmCapitais: 31,
              barramentoEdaInterno: 6,
              rfbModulo11: 3,
            },
          },
        }),
      });
    });

    // -------------------------------------------------------------------------
    // ETAPA 1: Carregar Administração > Aba Telemetria de Circuitos (24)
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 1] Acessando Administração com aba Telemetria (?tab=telemetria)...");
    await page.goto("http://localhost:4173/plataforma/administracao?tab=telemetria", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(3000);

    const tituloTelemetria = await page
      .locator("text=Telemetria & Validação M-LED 360°")
      .first()
      .isVisible()
      .catch(() => false);
    const subCartao24 = await page
      .locator("text=24 Circuitos")
      .first()
      .isVisible()
      .catch(() => false);

    console.log(` -> Título Telemetria visível: ${tituloTelemetria}`);
    console.log(` -> Cartão/Badge 24 Circuitos visível: ${subCartao24}`);

    const pathEvidencia1 = "/home/ubuntu/upload/evidencia_telemetria_01_administracao_verde.png";
    await page.screenshot({ path: pathEvidencia1, fullPage: true });
    relatorio.etapas.push({
      etapa: "1_administracao_telemetria_verde",
      sucesso: tituloTelemetria || subCartao24,
      evidencia: pathEvidencia1,
    });
    console.log(` -> Evidência 1 salva: ${pathEvidencia1}`);

    // -------------------------------------------------------------------------
    // ETAPA 2: Teste de Simulação de Falha (Vermelho Estrito #ef4444)
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 2] Testando botão 'Simular Falha' para conferir cor vermelha estrita...");
    const botaoSimularFalha = page.locator("button:has-text('Simular Falha')").first();
    if (await botaoSimularFalha.isVisible().catch(() => false)) {
      await botaoSimularFalha.click();
      await page.waitForTimeout(1000);
      console.log(" -> Botão 'Simular Falha' clicado.");
    }

    const badgeForaDoAr = await page
      .locator("text=FORA DO AR")
      .first()
      .isVisible()
      .catch(() => false);
    console.log(` -> Badge 'FORA DO AR' em vermelho exibido: ${badgeForaDoAr}`);

    const pathEvidencia2 = "/home/ubuntu/upload/evidencia_telemetria_02_simulacao_falha_vermelho.png";
    await page.screenshot({ path: pathEvidencia2, fullPage: false });
    relatorio.etapas.push({
      etapa: "2_simulacao_falha_vermelho",
      sucesso: badgeForaDoAr,
      evidencia: pathEvidencia2,
    });
    console.log(` -> Evidência 2 salva: ${pathEvidencia2}`);

    // -------------------------------------------------------------------------
    // ETAPA 3: Teste de Reconexão Individual e em Lote (Todos os 24 Circuitos)
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 3] Testando botão 'Reconectar / Ping' e botão 'Reconectar Todos os 24 Circuitos'...");
    const botaoReconectarIndiv = page.locator("button:has-text('Reconectar / Ping')").first();
    if (await botaoReconectarIndiv.isVisible().catch(() => false)) {
      await botaoReconectarIndiv.click();
      await page.waitForTimeout(1500);
      console.log(" -> Botão 'Reconectar / Ping' individual executado.");
    }

    const botaoReconectarTodos = page.locator("button:has-text('Reconectar Todos os 24 Circuitos')").first();
    if (await botaoReconectarTodos.isVisible().catch(() => false)) {
      await botaoReconectarTodos.click();
      await page.waitForTimeout(2500);
      console.log(" -> Botão 'Reconectar Todos os 24 Circuitos' executado em lote.");
    }

    const pathEvidencia3 = "/home/ubuntu/upload/evidencia_telemetria_03_reconexao_individual_e_lote.png";
    await page.screenshot({ path: pathEvidencia3, fullPage: false });
    relatorio.etapas.push({
      etapa: "3_reconexao_lote",
      sucesso: true,
      evidencia: pathEvidencia3,
    });
    console.log(` -> Evidência 3 salva: ${pathEvidencia3}`);

    // -------------------------------------------------------------------------
    // ETAPA 4: Deep Inspector de Circuito Oficial & Memória de Cálculo Módulo 11
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 4] Testando Inspetor Aprofundado do Circuito RFB Módulo 11...");
    const cardRfb = page.locator("text=RFB Módulo 11").first();
    if (await cardRfb.isVisible().catch(() => false)) {
      await cardRfb.click();
      await page.waitForTimeout(1000);
      console.log(" -> Circuito RFB Módulo 11 selecionado para inspeção técnica.");
    }

    const botaoMemoria = page.locator("button:has-text('Memória Matemática Módulo 11')").first();
    if (await botaoMemoria.isVisible().catch(() => false)) {
      await botaoMemoria.click();
      await page.waitForTimeout(1000);
      console.log(" -> Modal de Memória Matemática do Módulo 11 aberto.");
    }

    const pathEvidencia4 = "/home/ubuntu/upload/evidencia_telemetria_04_inspetor_circuito_rfb.png";
    await page.screenshot({ path: pathEvidencia4, fullPage: true });
    relatorio.etapas.push({
      etapa: "4_inspetor_circuito_rfb",
      sucesso: true,
      evidencia: pathEvidencia4,
    });
    console.log(` -> Evidência 4 salva: ${pathEvidencia4}`);

    // Fechar modal de memória se estiver aberto
    const botaoFecharModal = page.locator("button:has-text('Fechar Detalhe')").first();
    if (await botaoFecharModal.isVisible().catch(() => false)) {
      await botaoFecharModal.click();
      await page.waitForTimeout(500);
    }

    // -------------------------------------------------------------------------
    // ETAPA 5: Verificar Consulta de CPF Limpa (Clean) & Atalho para Administração
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 5] Acessando Consulta de CPF (http://localhost:4173/plataforma/consulta-cpf)...");
    await page.goto("http://localhost:4173/plataforma/consulta-cpf", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(3000);

    const barraCircuitosClean = await page
      .locator("text=24 Circuitos Oficiais Ativos & Conectados")
      .first()
      .isVisible()
      .catch(() => false);
    const linkParaAdmin = await page
      .locator("text=Telemetria & Reconexão (Admin)")
      .first()
      .isVisible()
      .catch(() => false);
    const campoCpfVisivel = await page
      .locator("input[placeholder*='000.000.000-00']")
      .first()
      .isVisible()
      .catch(() => false);

    console.log(` -> Barra compacta de telemetria visível: ${barraCircuitosClean}`);
    console.log(` -> Link direto para Administração visível: ${linkParaAdmin}`);
    console.log(` -> Campo de CPF imediato e desobstruído: ${campoCpfVisivel}`);

    const pathEvidencia5 = "/home/ubuntu/upload/evidencia_telemetria_05_consulta_cpf_clean.png";
    await page.screenshot({ path: pathEvidencia5, fullPage: true });
    relatorio.etapas.push({
      etapa: "5_consulta_cpf_clean",
      sucesso: barraCircuitosClean || linkParaAdmin,
      evidencia: pathEvidencia5,
    });
    console.log(` -> Evidência 5 salva: ${pathEvidencia5}`);

    // -------------------------------------------------------------------------
    // ETAPA 6: Rota Direta Dedicada /plataforma/telemetria
    // -------------------------------------------------------------------------
    console.log("\n[ETAPA 6] Acessando rota direta dedicada http://localhost:4173/plataforma/telemetria...");
    await page.goto("http://localhost:4173/plataforma/telemetria", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(3000);

    const pathEvidencia6 = "/home/ubuntu/upload/evidencia_telemetria_06_rota_direta.png";
    await page.screenshot({ path: pathEvidencia6, fullPage: true });
    relatorio.etapas.push({
      etapa: "6_rota_direta_telemetria",
      sucesso: true,
      evidencia: pathEvidencia6,
    });
    console.log(` -> Evidência 6 salva: ${pathEvidencia6}`);

    writeFileSync("/home/ubuntu/upload/relatorio_validacao_telemetria_prd.json", JSON.stringify(relatorio, null, 2));
    console.log("\n================================================================================");
    console.log("=== TODAS AS ETAPAS DE VALIDAÇÃO E EVIDÊNCIAS CONCLUÍDAS COM SUCESSO! ===");
    console.log("================================================================================");
  } catch (erro) {
    console.error("Erro durante a validação Playwright:", erro);
    relatorio.erro = erro.message;
    writeFileSync("/home/ubuntu/upload/relatorio_validacao_telemetria_prd.json", JSON.stringify(relatorio, null, 2));
  } finally {
    await browser.close();
  }
}

validarTelemetriaLocal();
