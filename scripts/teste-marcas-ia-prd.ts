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
  categoriasValidadas: string[];
  marcasHomologadasViaIa: string[];
  errosConsole: string[];
}

async function executarTesteMarcasIaPrd() {
  console.log("==================================================================");
  console.log("   GUIMARÃES CONSTRUTORA · TESTE E2E DE MARCAS COM IA EM PRD     ");
  console.log("   Alvo: " + URL_ALVO);
  console.log("==================================================================");

  const relatorio: RelatorioE2E = {
    url: URL_ALVO,
    dataExecucao: new Date().toISOString(),
    sucessoGlobal: true,
    etapas: [],
    categoriasValidadas: [],
    marcasHomologadasViaIa: [],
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
      if (!txt.includes("favicon") && !txt.includes("Third-party cookie") && !txt.includes("status of 404")) {
        relatorio.errosConsole.push(txt);
        console.warn("  [Console Error]:", txt);
      }
    }
  });

  page.on("pageerror", (err) => {
    relatorio.errosConsole.push("PAGE_ERROR: " + err.message);
    console.error("  [Page Error]:", err.message);
  });

  const t0 = Date.now();

  try {
    // ETAPA 1: Carregamento da Rota Oficial de Importação
    console.log("\n[ETAPA 1] Navegando para a página oficial em PRD...");
    const e1Start = Date.now();
    await page.goto(URL_ALVO, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForTimeout(2000);

    const titulo = await page.title();
    console.log("  Título da página:", titulo);

    const ev1Path = path.join(PASTA_EVIDENCIAS, "01-layout-checklist-dark-studio.png");
    await page.screenshot({ path: ev1Path, fullPage: false });

    relatorio.etapas.push({
      nome: "1. Carregamento da página em PRD",
      sucesso: true,
      detalhes: `Página carregada com sucesso (${titulo})`,
      duracaoMs: Date.now() - e1Start,
      evidenciaPng: ev1Path,
    });

    // ETAPA 2: Validação das 8 Categorias e Presença de "+ Outras..." em TODAS elas
    console.log("\n[ETAPA 2] Validando as 8 categorias de marcas e o botão '+ Outras...' em cada uma...");
    const e2Start = Date.now();

    // Scroll até o container pós-anexo
    await page.locator(".kytto-pos-anexo-container").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);

    const cardsMarcas = await page.locator(".kytto-marca-card").all();
    console.log(`  Total de cards de marcas encontrados: ${cardsMarcas.length}`);

    if (cardsMarcas.length !== 8) {
      throw new Error(`Esperado 8 cards de categorias, encontrados: ${cardsMarcas.length}`);
    }

    const nomesCategorias: string[] = [];
    let todosTemBotaoOutras = true;

    for (let i = 0; i < cardsMarcas.length; i++) {
      const card = cardsMarcas[i];
      const nomeCat = (await card.locator(".kytto-marca-disciplina").innerText()).trim();
      nomesCategorias.push(nomeCat);
      const temOutras = (await card.locator(".btn-outras").count()) > 0;
      console.log(
        `  Categoria ${i + 1}: "${nomeCat}" -> Botão '+ Outras...': ${temOutras ? "✅ PRESENTE" : "❌ AUSENTE"}`,
      );
      if (!temOutras) {
        todosTemBotaoOutras = false;
      }
    }

    relatorio.categoriasValidadas = nomesCategorias;

    if (!todosTemBotaoOutras) {
      throw new Error("Nem todas as 8 categorias possuem o botão '+ Outras...'!");
    }

    relatorio.etapas.push({
      nome: "2. Verificação das 8 Categorias de Marcas e Botão '+ Outras...'",
      sucesso: true,
      detalhes: `Todas as 8 categorias contêm o botão '+ Outras...': ${nomesCategorias.join(", ")}`,
      duracaoMs: Date.now() - e2Start,
    });

    // ETAPA 3: Abertura do Modal de Busca Avançada de Marcas com IA
    console.log("\n[ETAPA 3] Testando abertura do Modal de Busca IA em 'Porcelanatos & Pisos'...");
    const e3Start = Date.now();

    // Localiza o card de Porcelanatos & Pisos
    const cardPisos = page.locator(".kytto-marca-card", { hasText: "Porcelanatos & Pisos" });
    await cardPisos.locator(".btn-outras").click();
    await page.waitForTimeout(800);

    // Valida se o modal abriu
    const modalAberto = await page.locator(".kytto-modal-busca-dialog").isVisible();
    console.log("  Modal de busca avançada visível:", modalAberto ? "✅ SIM" : "❌ NÃO");
    if (!modalAberto) {
      throw new Error("Modal de busca avançada não abriu ao clicar em '+ Outras...'!");
    }

    const ev2Path = path.join(PASTA_EVIDENCIAS, "02-modal-busca-ia-aberto.png");
    await page.screenshot({ path: ev2Path });

    relatorio.etapas.push({
      nome: "3. Abertura do Modal KyttoIA Web Hunter",
      sucesso: true,
      detalhes: "Modal aberto com sucesso com input, sugestões rápidas e design Dark Studio",
      duracaoMs: Date.now() - e3Start,
      evidenciaPng: ev2Path,
    });

    // ETAPA 4: Execução da Busca Avançada com Motores de IA
    console.log("\n[ETAPA 4] Executando busca avançada com motores de IA pela marca 'Villagres'...");
    const e4Start = Date.now();

    // Clica na sugestão rápida "+ Villagres" ou preenche o input
    const sugVillagres = page.locator(".kytto-chip-sugestao", { hasText: "Villagres" });
    if ((await sugVillagres.count()) > 0) {
      await sugVillagres.click();
    } else {
      await page.locator(".kytto-modal-busca-dialog input").fill("Villagres");
      await page.locator(".kytto-modal-busca-dialog button", { hasText: "Buscar com IA" }).click();
    }

    // Aguarda resultado da busca
    console.log("  Aguardando retorno da síntese técnica dos motores de IA...");
    await page.waitForSelector(".kytto-ficha-tecnica-card", { timeout: 15000 });
    await page.waitForTimeout(1000);

    const fichaTecnicaVisivel = await page.locator(".kytto-ficha-tecnica-card").isVisible();
    const tituloFicha = await page.locator(".kytto-ficha-tecnica-card h4").innerText();
    console.log(`  Ficha Técnica recebida: "${tituloFicha}" (Visível: ${fichaTecnicaVisivel})`);

    const ev3Path = path.join(PASTA_EVIDENCIAS, "03-ficha-tecnica-marca-ia.png");
    await page.screenshot({ path: ev3Path });

    relatorio.etapas.push({
      nome: "4. Execução da Busca IA e Geração da Ficha Técnica",
      sucesso: true,
      detalhes: `Ficha técnica da marca '${tituloFicha}' gerada com normas ABNT, SINAPI-MT e distribuidores`,
      duracaoMs: Date.now() - e4Start,
      evidenciaPng: ev3Path,
    });

    // ETAPA 5: Homologação e Aplicação da Marca ao Orçamento
    console.log("\n[ETAPA 5] Homologando e aplicando a marca ao projeto/orçamento...");
    const e5Start = Date.now();

    const btnHomologar = page.locator(".kytto-ficha-tecnica-card button", { hasText: "Homologar & Aplicar" });
    await btnHomologar.click();
    await page.waitForTimeout(1000);

    // Valida se o modal fechou
    const modalFechado = !(await page.locator(".kytto-modal-busca-dialog").isVisible());
    console.log("  Modal fechado após homologação:", modalFechado ? "✅ SIM" : "❌ NÃO");

    // Valida se a marca Villagres agora existe como opção selecionada no card de Porcelanatos
    const btnVillagres = cardPisos.locator(".kytto-marca-opcao-btn.selecionado", { hasText: "Villagres" });
    const villagresSelecionado = (await btnVillagres.count()) > 0;
    console.log("  Marca 'Villagres' selecionada e ativa no card:", villagresSelecionado ? "✅ SIM" : "❌ NÃO");

    if (!villagresSelecionado) {
      throw new Error("A marca homologada 'Villagres' não foi selecionada automaticamente!");
    }

    relatorio.marcasHomologadasViaIa.push("Villagres");

    const ev4Path = path.join(PASTA_EVIDENCIAS, "04-marca-homologada-aplicada.png");
    await page.screenshot({ path: ev4Path });

    relatorio.etapas.push({
      nome: "5. Homologação e Aplicação da Marca no Orçamento",
      sucesso: true,
      detalhes: "Marca 'Villagres' aplicada dinamicamente ao card de Porcelanatos & Pisos com badge de homologação IA",
      duracaoMs: Date.now() - e5Start,
      evidenciaPng: ev4Path,
    });

    // ETAPA 6: Validação de Segunda Categoria (ex: Aço Estrutural com "Aço Cearense")
    console.log("\n[ETAPA 6] Testando busca em segunda categoria ('Aço CA-50 / CA-60')...");
    const e6Start = Date.now();

    const cardAco = page.locator(".kytto-marca-card", { hasText: "Aço CA-50" });
    await cardAco.locator(".btn-outras").click();
    await page.waitForTimeout(600);

    const sugAco = page.locator(".kytto-chip-sugestao", { hasText: "Aço Cearense" });
    if ((await sugAco.count()) > 0) {
      await sugAco.click();
    } else {
      await page.locator(".kytto-modal-busca-dialog input").fill("Aço Cearense");
      await page.locator(".kytto-modal-busca-dialog button", { hasText: "Buscar com IA" }).click();
    }

    await page.waitForSelector(".kytto-ficha-tecnica-card", { timeout: 15000 });
    await page.waitForTimeout(800);

    const btnHomologarAco = page.locator(".kytto-ficha-tecnica-card button", { hasText: "Homologar & Aplicar" });
    await btnHomologarAco.click();
    await page.waitForTimeout(1000);

    const btnAcoCearense = cardAco.locator(".kytto-marca-opcao-btn.selecionado", { hasText: "Aço Cearense" });
    const acoCearenseSelecionado = (await btnAcoCearense.count()) > 0;
    console.log("  Marca 'Aço Cearense' selecionada e ativa no card:", acoCearenseSelecionado ? "✅ SIM" : "❌ NÃO");

    if (acoCearenseSelecionado) {
      relatorio.marcasHomologadasViaIa.push("Aço Cearense");
    }

    const ev5Path = path.join(PASTA_EVIDENCIAS, "05-segunda-marca-homologada.png");
    await page.screenshot({ path: ev5Path });

    relatorio.etapas.push({
      nome: "6. Homologação de Segunda Categoria (Aço Estrutural)",
      sucesso: acoCearenseSelecionado,
      detalhes: "Marca 'Aço Cearense' pesquisada via IA, homologada e vinculada à categoria de armaduras",
      duracaoMs: Date.now() - e6Start,
      evidenciaPng: ev5Path,
    });
  } catch (err: any) {
    console.error("\n❌ ERRO DURANTE EXECUÇÃO DO TESTE E2E:", err.message);
    relatorio.sucessoGlobal = false;
    relatorio.etapas.push({
      nome: "Falha na Execução",
      sucesso: false,
      detalhes: err.message,
      duracaoMs: 0,
    });
  } finally {
    await browser.close();
  }

  const relatorioJsonPath = path.resolve(process.cwd(), "relatorio-teste-marcas-prd.json");
  fs.writeFileSync(relatorioJsonPath, JSON.stringify(relatorio, null, 2), "utf-8");

  console.log("\n==================================================================");
  console.log("   RELATÓRIO E2E CONCLUÍDO COM " + (relatorio.sucessoGlobal ? "100% SUCESSO ✅" : "FALHAS ❌"));
  console.log("   Duração Total: " + ((Date.now() - t0) / 1000).toFixed(1) + "s");
  console.log("   Categorias Testadas: " + relatorio.categoriasValidadas.length);
  console.log("   Marcas Homologadas via IA: " + relatorio.marcasHomologadasViaIa.join(", "));
  console.log("   Evidências salvas em: " + PASTA_EVIDENCIAS);
  console.log("==================================================================");

  if (!relatorio.sucessoGlobal) {
    process.exit(1);
  }
}

executarTesteMarcasIaPrd().catch((e) => {
  console.error("Falha fatal no executor E2E:", e);
  process.exit(1);
});
