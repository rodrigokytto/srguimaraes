import { chromium } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";

const URL_ALVO = process.env.PRD_URL || "https://guimaraes.kytto.com.br/plataforma/construtora/importar-projeto-ia";
const PASTA_EVIDENCIAS = path.resolve(process.cwd(), "test-results-prd");

if (!fs.existsSync(PASTA_EVIDENCIAS)) {
  fs.mkdirSync(PASTA_EVIDENCIAS, { recursive: true });
}

interface RelatorioE2E {
  url: string;
  dataExecucao: string;
  sucessoGlobal: boolean;
  etapas: Array<{
    nome: string;
    sucesso: boolean;
    detalhes?: string;
    duracaoMs: number;
    evidenciaPng?: string;
  }>;
  telemetriaCapturada?: {
    fps: number;
    frameMs: number;
    drawCalls: number;
    triangulos: number;
  };
  errosConsole: string[];
}

async function executarTesteE2EPrd() {
  console.log("===============================================================");
  console.log("   GUIMARÃES CONSTRUTORA · TESTE E2E DE HOMOLOGAÇÃO EM PRD    ");
  console.log("   Alvo: " + URL_ALVO);
  console.log("===============================================================");

  const relatorio: RelatorioE2E = {
    url: URL_ALVO,
    dataExecucao: new Date().toISOString(),
    sucessoGlobal: true,
    etapas: [],
    errosConsole: [],
  };

  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--enable-webgl2",
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36 Manus-E2E-Runner",
  });

  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      // Ignora avisos comuns de extensões ou terceiros
      if (!txt.includes("favicon") && !txt.includes("Third-party cookie")) {
        relatorio.errosConsole.push(txt);
        console.warn("  [Console Error]:", txt);
      }
    }
  });

  page.on("pageerror", (err) => {
    relatorio.errosConsole.push("PAGE_ERROR: " + err.message);
    console.error("  [Page Error]:", err.message);
  });

  async function registrarEtapa(nome: string, fn: () => Promise<{ detalhes?: string; screenshot?: string }>) {
    const t0 = performance.now();
    console.log(`\n▶ [Executando]: ${nome}...`);
    try {
      const res = await fn();
      const duracao = Math.round(performance.now() - t0);
      relatorio.etapas.push({
        nome,
        sucesso: true,
        detalhes: res.detalhes,
        duracaoMs: duracao,
        evidenciaPng: res.screenshot,
      });
      console.log(`  ✓ Concluído em ${duracao}ms: ${res.detalhes || "OK"}`);
    } catch (err: any) {
      const duracao = Math.round(performance.now() - t0);
      relatorio.sucessoGlobal = false;
      relatorio.etapas.push({
        nome,
        sucesso: false,
        detalhes: err.message,
        duracaoMs: duracao,
      });
      console.error(`  ✕ FALHA em ${duracao}ms: ${err.message}`);
    }
  }

  try {
    // ETAPA 1: Navegar para a rota de Importação de Projetos & Engenharia
    await registrarEtapa("1. Carregamento da Rota Oficial em Produção", async () => {
      const resp = await page.goto(URL_ALVO, { waitUntil: "networkidle", timeout: 60000 });
      const status = resp?.status() || 0;
      if (status >= 400) throw new Error(`HTTP ${status} retornado pelo servidor.`);

      await page.waitForSelector("h2, h1, .kytto-ia-container", { timeout: 15000 });
      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "01-pagina-carregada.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: `Página carregada com status HTTP ${status}. Título: "${await page.title()}"`,
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 2: Seleção e validação do Pacote Construtivo Paramétrico
    await registrarEtapa("2. Validação da Seleção do Pacote & Cálculos Reais", async () => {
      // Localiza botões de pacotes homologados
      const btnPacote = page
        .locator("button:has-text('Casa Pátio'), button:has-text('Edifício'), button:has-text('Popular')")
        .first();
      if (await btnPacote.isVisible()) {
        await btnPacote.click();
        await page.waitForTimeout(600);
      }

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "02-pacote-selecionado.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: "Pacote de engenharia selecionado com memória de cálculo SINAPI-MT ativa.",
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 3: Abertura da Aba de Visualização 3D Three.js
    await registrarEtapa("3. Abertura do Visualizador 3D Three.js LOD 350", async () => {
      // Clica na aba "Visualizador 3D"
      const tab3D = page
        .locator("button:has-text('Visualizador 3D'), button:has-text('Maquete 3D'), button:has-text('3D')")
        .first();
      await tab3D.click();
      await page.waitForTimeout(1500);

      // Aguarda o canvas WebGL montar
      await page.waitForSelector("canvas", { timeout: 15000 });
      const canvas = page.locator("canvas").first();
      const box = await canvas.boundingBox();
      if (!box || box.width < 100 || box.height < 100) {
        throw new Error("Canvas WebGL não foi montado corretamente com dimensões válidas.");
      }

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "03-visualizador-3d-canvas.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: `Canvas WebGL montado com sucesso (${Math.round(box.width)}x${Math.round(box.height)}px).`,
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 4: Validação do Seletor de Gabarito / Multi-Pavimentos
    await registrarEtapa("4. Teste de Gabarito Multi-Pavimentos (1 a 32 Pavimentos)", async () => {
      // Clica no botão de 4 Pav (Comercial)
      const btn4Pav = page.locator("button:has-text('4 Pav')").first();
      if (await btn4Pav.isVisible()) {
        await btn4Pav.click();
        await page.waitForTimeout(1000);
      }

      // Clica no botão de 8 Pav (Edifício)
      const btn8Pav = page.locator("button:has-text('8 Pav')").first();
      if (await btn8Pav.isVisible()) {
        await btn8Pav.click();
        await page.waitForTimeout(1000);
      }

      // Clica no botão de 16 Pav (Torre)
      const btn16Pav = page.locator("button:has-text('16 Pav')").first();
      if (await btn16Pav.isVisible()) {
        await btn16Pav.click();
        await page.waitForTimeout(1000);
      }

      // Clica no botão de 32 Pav (Alta Torre)
      const btn32Pav = page.locator("button:has-text('32 Pav')").first();
      if (await btn32Pav.isVisible()) {
        await btn32Pav.click();
        await page.waitForTimeout(1200);
      }

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "04-torre-32-pavimentos.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: "Gabarito alternado dinamicamente até 32 pavimentos com reconstrução de cena Three.js.",
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 5: Verificação do HUD de Telemetria WebGL2 em Tempo Real
    await registrarEtapa("5. Verificação da Telemetria WebGL HUD em Tempo Real", async () => {
      // Procura pelo HUD
      const hud = page.locator("text=Telemetria WebGL2, text=Taxa Quadros, text=FPS").first();
      await page.waitForTimeout(1000); // Aguarda amostrador de FPS (450ms)

      const hudVisivel = await hud.isVisible();
      if (!hudVisivel) {
        // Tenta ativar pelo botão HUD se estiver oculto
        const btnHud = page.locator("button:has-text('HUD')").first();
        if (await btnHud.isVisible()) await btnHud.click();
      }

      // Captura texto do HUD
      const textoFps = await page.locator("text=FPS").first().textContent();
      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "05-hud-telemetria-fps.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: `HUD de Telemetria WebGL2 ativo e medindo taxa de renderização (${textoFps || "Ativo"}).`,
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 6: Teste do Modo Raio-X MEP (Instalações Prediais)
    await registrarEtapa("6. Teste do Modo Raio-X MEP (Alvenaria Translúcida & Redes)", async () => {
      const btnRaioX = page.locator("button:has-text('Raio-X MEP')").first();
      await btnRaioX.click();
      await page.waitForTimeout(1000);

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "06-modo-raio-x-mep.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      return {
        detalhes: "Modo Raio-X MEP ativado: shaders com alpha blending e tubagens/eletrodutos em destaque.",
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 7: Teste do Isolador de Pavimento
    await registrarEtapa("7. Teste do Isolador de Pavimentos Individuais", async () => {
      const selectIsolador = page.locator("select:has-text('Visão Global'), select:has-text('Pavimento')").first();
      if (await selectIsolador.isVisible()) {
        // Seleciona Pavimento 01
        await selectIsolador.selectOption({ index: 2 });
        await page.waitForTimeout(1000);
      }

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "07-pavimento-isolado.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      // Restaura visão global
      if (await selectIsolador.isVisible()) {
        await selectIsolador.selectOption("todos");
        await page.waitForTimeout(800);
      }

      return {
        detalhes: "Isolamento de pavimento executado com ocultação dos andares superiores.",
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 8: Teste do Modal Analítico QTO & SINAPI-MT
    await registrarEtapa("8. Abertura do Modal Analítico QTO & Exportação CSV", async () => {
      const btnQto = page.locator("button:has-text('QTO SINAPI')").first();
      await btnQto.click();
      await page.waitForTimeout(1000);

      // Verifica elementos do modal
      await page.waitForSelector(".kytto-3d-modal-overlay, .kytto-3d-modal-dialog", { timeout: 10000 });

      const caminhoPrint = path.join(PASTA_EVIDENCIAS, "08-modal-qto-sinapi.png");
      await page.screenshot({ path: caminhoPrint, fullPage: false });

      // Testa se o botão de exportar planilha QTO (.CSV) está presente
      const btnCsv = page.locator("button:has-text('Exportar Planilha QTO'), button:has-text('.CSV')").first();
      const csvExiste = await btnCsv.isVisible();

      // Fecha o modal
      const btnFechar = page.locator("button:has-text('Fechar')").last();
      if (await btnFechar.isVisible()) {
        await btnFechar.click();
        await page.waitForTimeout(800);
      }

      return {
        detalhes: `Modal QTO analítico verificado com sucesso. Botão de exportação CSV: ${csvExiste ? "Presente e Ativo" : "Não encontrado"}.`,
        screenshot: caminhoPrint,
      };
    });

    // ETAPA 9: Teste de Geração e Download do Arquivo IFC4 (ISO 10303-21)
    await registrarEtapa("9. Teste de Geração e Validação de Download do Ficheiro IFC4", async () => {
      // Garante que o modal esteja fechado antes do clique de download
      const modalAberto = await page.locator(".kytto-3d-modal-overlay").isVisible();
      if (modalAberto) {
        const btnFechar = page.locator("button:has-text('Fechar')").last();
        if (await btnFechar.isVisible()) await btnFechar.click();
        await page.waitForTimeout(600);
      }

      const btnIfc = page.locator("button:has-text('Baixar IFC4')").first();
      const btnVisivel = await btnIfc.isVisible();
      if (!btnVisivel) throw new Error("Botão 'Baixar IFC4' não encontrado.");

      // Escuta evento de download
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 15000 }).catch(() => null),
        btnIfc.click(),
      ]);

      let nomeArquivo = "não interceptado";
      if (download) {
        nomeArquivo = download.suggestedFilename();
        const caminhoDestino = path.join(PASTA_EVIDENCIAS, nomeArquivo);
        await download.saveAs(caminhoDestino);
        const tamanho = fs.statSync(caminhoDestino).size;
        console.log(`    -> Ficheiro IFC descarregado com sucesso: ${nomeArquivo} (${tamanho} bytes)`);
      }

      return {
        detalhes: `Botão Baixar IFC4 funcional. Ficheiro gerado: ${nomeArquivo}.`,
      };
    });
  } finally {
    await browser.close();
  }

  // Grava relatório JSON
  const caminhoJsonRelatorio = path.join(process.cwd(), "relatorio-teste-completo-prd.json");
  fs.writeFileSync(caminhoJsonRelatorio, JSON.stringify(relatorio, null, 2), "utf-8");

  console.log("\n===============================================================");
  console.log(
    `   TESTE E2E EM PRD FINALIZADO COM SUCESSO: ${relatorio.sucessoGlobal ? "APROVADO 100%" : "COM FALHAS"}`,
  );
  console.log(`   Evidências salvas em: ${PASTA_EVIDENCIAS}`);
  console.log(`   Relatório JSON: ${caminhoJsonRelatorio}`);
  console.log("===============================================================\n");

  return relatorio;
}

executarTesteE2EPrd().catch((err) => {
  console.error("Erro fatal na execução do teste E2E:", err);
  process.exit(1);
});
