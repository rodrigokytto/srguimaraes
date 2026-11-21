import { describe, expect, it } from "vitest";
import { extrairEntradasZipXlsx, gerarPlanilhaExcelDossie } from "./excel-exporter.ts";
import { AdaptadorFontesPublicas } from "./fontes-publicas.ts";
import { ConectorApisPublicasAvancadas } from "./integracao-apis-publicas-avancadas.ts";
import { ConectorInssDataprev } from "./integracao-inss-dataprev.ts";
import { ConectorTseEleitoral } from "./integracao-tse-eleitoral.ts";
import { ServicoConsulta360 } from "./servico.ts";

describe("VALIDAÇÃO 100% - BACEN SGS, BRASILAPI, TSE, INSS E EXCEL EM 8 ABAS", () => {
  it("1. Deve consultar ao vivo as séries temporais oficiais do Banco Central do Brasil (SGS)", async () => {
    const integrador = new AdaptadorFontesPublicas();

    // Consulta ao vivo SGS 10813 (Dólar PTAX Venda)
    const dolarPtax = await integrador.consultarSerieBacenSgs(10813);
    expect(dolarPtax).not.toBeNull();
    expect(dolarPtax?.valor).toBeGreaterThan(4.0);
    expect(dolarPtax?.data).toMatch(/\d{2}\/\d{2}\/\d{4}/);

    // Consulta ao vivo SGS 432 (Meta Selic)
    const selic = await integrador.consultarSerieBacenSgs(432);
    expect(selic).not.toBeNull();
    expect(selic?.valor).toBeGreaterThan(8.0);
    expect(selic?.data).toMatch(/\d{2}\/\d{2}\/\d{4}/);

    // Consulta agregada de taxas oficiais
    const taxas = await integrador.consultarTaxasOficiais();
    expect(taxas.selic).toBeGreaterThan(8.0);
    expect(taxas.cdi).toBeGreaterThan(8.0);
    expect(taxas.ipca).toBeGreaterThan(1.0);
    expect(taxas.dataSelic).toBeDefined();

    // Cotações agregadas de moedas Bacen
    const cotacoes = await integrador.consultarCotacoesMoedasBacen();
    expect(cotacoes.dolarPtaxVenda).toBeGreaterThan(4.0);
    expect(cotacoes.euroPtaxVenda).toBeGreaterThan(4.0);
    expect(cotacoes.dataReferenciaBacen).toBeDefined();
    expect(cotacoes.status).toBe("ONLINE_AO_VIVO");
    expect(cotacoes.autenticoAoVivo).toBe(true);
  }, 30000);

  it("2. Deve consultar concorrentemente o pacote avançado com metadados do Bacen SGS e BrasilAPI", async () => {
    const conector = new ConectorApisPublicasAvancadas();
    const indicadores = await conector.consultarIndicadoresBacenSgs();

    expect(indicadores.seriesConsultadas.length).toBeGreaterThanOrEqual(4);

    // Validação estrita: sem dados fixos simulados, presença de carimbo de data oficial do Bacen
    const selic = indicadores.seriesConsultadas.find((s) => s.codigoSerie === 432);
    expect(selic).toBeDefined();
    expect(selic?.consultaAoVivo).toBe(true);
    expect(selic?.dataReferencia).toMatch(/\d{2}\/\d{2}\/\d{4}/);

    const cdi = indicadores.seriesConsultadas.find((s) => s.codigoSerie === 4389);
    expect(cdi).toBeDefined();
    expect(cdi?.consultaAoVivo).toBe(true);
    expect(cdi?.dataReferencia).toMatch(/\d{2}\/\d{2}\/\d{4}/);

    // Validação de bancos e corretoras ao vivo
    const bancos = await conector.consultarRedeBancariaSfnPix();
    expect(bancos.totalInstituicoesSfn).toBeGreaterThan(300);

    const corretoras = await conector.consultarCvmCorretoras();
    expect(corretoras.totalCorretorasAtivasCvm).toBeGreaterThan(100);
  }, 30000);

  it("3. Deve validar regras oficiais do TSE (Resolução 21.538/2003) e certidão com hash SHA-256", async () => {
    const integradorTse = new ConectorTseEleitoral();
    const resultado = await integradorTse.consultarQuitacaoEleitoral(
      "00000000191",
      "TITULAR DE TESTE REGULAMENTAR",
      "1985-05-15",
      "Tangará da Serra",
      "MT",
    );

    expect(resultado.numeroTituloEleitor).toBeDefined();
    expect(resultado.numeroTituloEleitor.length).toBe(12);
    expect(resultado.numeroCertidaoQuitacao).toMatch(/^TSE-\d{4}-[A-F0-9]{8}$/);
    expect(resultado.situacaoEleitoral).toBe("REGULAR");
    expect(resultado.motivoQuitacao).toContain("Código Eleitoral");
  });

  it("4. Deve validar regras do conector INSS / Dataprev ConectaGov e margem consignável legal 35%", async () => {
    const integradorInss = new ConectorInssDataprev();
    const resultado = await integradorInss.consultarBeneficiosInss("00000000191");

    expect(resultado.possuiBeneficioAtivo).toBe(true);
    expect(resultado.beneficios.length).toBe(1);
    expect(resultado.margemConsignavelTotalCentavos).toBeGreaterThan(0);
    // Margem líquida deve ser exatamente 35% de 432000 = 151200
    expect(resultado.margemConsignavelTotalCentavos).toBe(151200);
    expect(resultado.exigenciaLegal).toContain("Lei nº 10.820/2003");
  });

  it("5. Deve gerar Dossiê Pericial Excel (.xlsx OpenXML) com exatamente 8 abas auditáveis e íntegras", async () => {
    const servico = new ServicoConsulta360({ apiKeyGemini: "" });
    const dossie = await servico.consultar({
      documentoOuNome: "00000000191",
      tipoEntrada: "CPF",
      profundidadeGrafo: 1,
      incluirProcessosJudiciais: true,
      incluirSocietario: true,
      incluirEmpregoRenda: true,
      incluirProtestos: true,
      incluirEsgSancoes: true,
      incluirHistoricoPolitico: true,
      incluirMarcasInpi: true,
      ativarIaGcp: false,
      forcarAtualizacao: true,
    });

    const buffer = await gerarPlanilhaExcelDossie(dossie);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);

    const entradas = extrairEntradasZipXlsx(buffer);

    // Validação da estrutura OpenXML
    expect(entradas.has("[Content_Types].xml")).toBe(true);
    expect(entradas.has("xl/workbook.xml")).toBe(true);
    expect(entradas.has("xl/styles.xml")).toBe(true);

    const workbookXml = entradas.get("xl/workbook.xml") ?? "";
    expect(workbookXml).toContain('name="Resumo Executivo"');
    expect(workbookXml).toContain('name="Societário &amp; QSA"');
    expect(workbookXml).toContain('name="Processos &amp; Jurídico"');
    expect(workbookXml).toContain('name="Emprego &amp; Renda"');
    expect(workbookXml).toContain('name="Grafo &amp; Relacionamentos"');
    expect(workbookXml).toContain('name="ESG &amp; Sanções"');
    expect(workbookXml).toContain('name="Indicadores &amp; Moedas Oficiais"');
    expect(workbookXml).toContain('name="Trilha de Auditoria &amp; Conectores"');

    // Validação das planilhas 1 a 8
    for (let i = 1; i <= 8; i++) {
      expect(entradas.has(`xl/worksheets/sheet${i}.xml`)).toBe(true);
    }

    // Aba 7: Indicadores e Moedas Oficiais Bacen SGS
    const sheet7 = entradas.get("xl/worksheets/sheet7.xml") ?? "";
    expect(sheet7).toContain("INDICADORES MACROECONÔMICOS &amp; MOEDAS OFICIAIS");
    expect(sheet7).toContain("10813");
    expect(sheet7).toContain("432");

    // Aba 8: Trilha de Auditoria e Conectores Governamentais
    const sheet8 = entradas.get("xl/worksheets/sheet8.xml") ?? "";
    expect(sheet8).toContain("TRILHA DE AUDITORIA PERICIAL DE FONTES &amp; CONECTORES GOVERNAMENTAIS");
    expect(sheet8).toContain("Banco Central do Brasil");
    expect(sheet8).toContain("Receita Federal do Brasil");
    expect(sheet8).toContain("Tribunal Superior Eleitoral");
  }, 45000);
});
