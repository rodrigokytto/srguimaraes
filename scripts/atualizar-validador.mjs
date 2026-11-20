import fs from "node:fs";

const p = "scripts/validar-telemetria-administracao-prd.mjs";
let s = fs.readFileSync(p, "utf8");

// Adicionar modoExecucao e latencia ao retorno da rota mock
s = s.replace(
  'nome: "INMET - Estação Meteorológica Automática A929 (Tangará da Serra)",\n            dados: {',
  'nome: "INMET - Estação Meteorológica Automática A929 (Tangará da Serra)",\n            modoExecucao: "REQUISICAO_HTTP_REMOTA_AO_VIVO",\n            latenciaMedidaMs: 14,\n            seguranca: "HTTPS Dados Abertos Governamentais · INMET A929",\n            origemEndpoint: "apitempo.inmet.gov.br / Estação A929",\n            dados: {',
);

// Adicionar clique nos novos botões EDA
const oldSync = `    const botaoSyncLote = page.locator("button:has-text('Disparar Sincronização em Lote')").first();
    if (await botaoSyncLote.isVisible().catch(() => false)) {
      await botaoSyncLote.click();
      await page.waitForTimeout(1500);
      console.log(" -> Botão 'Disparar Sincronização em Lote' executado.");
    }`;

const newSync = `    const botaoSyncGeral = page.locator("button:has-text('Sync Geral')").first();
    if (await botaoSyncGeral.isVisible().catch(() => false)) {
      await botaoSyncGeral.click();
      await page.waitForTimeout(1500);
      console.log(" -> Botão 'Sync Geral Nossa Gente ⇄ Ultra' executado.");
    }

    const botaoDemandaAgro = page.locator("button:has-text('Demanda Habitacional')").first();
    if (await botaoDemandaAgro.isVisible().catch(() => false)) {
      await botaoDemandaAgro.click();
      await page.waitForTimeout(1500);
      console.log(" -> Botão 'Demanda Habitacional Agro → Ultra' executado.");
    }`;

s = s.replace(oldSync, newSync);

fs.writeFileSync(p, s, "utf8");
console.log("Validador Playwright atualizado com sucesso!");
