import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { montarZipBuffer, registrarErp } from "./erp-rotas.ts";

describe("ERP Integrado Kytto - Suíte de Rotas e Módulos", () => {
  const prepararApp = async () => {
    const app = Fastify();
    await registrarErp(app);
    await app.ready();
    return app;
  };

  it("1. Financeiro & Razão: lista lançamentos, DRE analítica e fluxo de caixa", async () => {
    const app = await prepararApp();
    const respLanc = await app.inject({
      method: "GET",
      url: "/api/admin/razao/lancamentos",
    });
    expect(respLanc.statusCode).toBe(200);
    const lancamentos = JSON.parse(respLanc.body);
    expect(Array.isArray(lancamentos)).toBe(true);
    expect(lancamentos.length).toBeGreaterThan(0);

    const respDre = await app.inject({
      method: "GET",
      url: "/api/admin/razao/dre?periodoInicio=2026-11-01&periodoFim=2026-11-30",
    });
    expect(respDre.statusCode).toBe(200);
    const dre = JSON.parse(respDre.body);
    expect(dre).toHaveProperty("receitaBruta");
    expect(dre).toHaveProperty("resultadoLiquido");

    const respConsolidado = await app.inject({
      method: "GET",
      url: "/api/admin/razao/consolidado",
    });
    expect(respConsolidado.statusCode).toBe(200);
    const consolidado = JSON.parse(respConsolidado.body);
    expect(consolidado.ok).toBe(true);
    expect(consolidado.consolidado).toHaveProperty("saldoTotalCentavos");
  });

  it("2. Fechamento Diário: confere caixas balcão/móveis e executa homologação", async () => {
    const app = await prepararApp();
    const respCaixas = await app.inject({
      method: "GET",
      url: "/api/admin/fechamento-diario?data=2026-11-14",
    });
    expect(respCaixas.statusCode).toBe(200);
    const dados = JSON.parse(respCaixas.body);
    expect(dados.ok).toBe(true);
    expect(Array.isArray(dados.caixas)).toBe(true);
    expect(dados.totais).toHaveProperty("geral");
    expect(dados.totais).toHaveProperty("pix");

    const respFech = await app.inject({
      method: "POST",
      url: "/api/admin/fechamento-diario/executar",
      payload: { empresaId: "casanossa", fecharCaixasAbertos: true },
    });
    expect(respFech.statusCode).toBe(200);
    const fechamento = JSON.parse(respFech.body);
    expect(fechamento.ok).toBe(true);
    expect(fechamento.caixasFechados).toBeGreaterThan(0);
  });

  it("3. Patrimônio & Ativos: lista bens tombados com depreciação linear", async () => {
    const app = await prepararApp();
    const respAtivos = await app.inject({
      method: "GET",
      url: "/api/admin/erp/ativos",
    });
    expect(respAtivos.statusCode).toBe(200);
    const ativos = JSON.parse(respAtivos.body);
    expect(Array.isArray(ativos)).toBe(true);
    expect(ativos[0]).toHaveProperty("codigo_tombamento");
    expect(ativos[0]).toHaveProperty("taxa_depreciacao_anual");
    expect(ativos[0]).toHaveProperty("valor_residual");

    const respKpis = await app.inject({
      method: "GET",
      url: "/api/admin/erp/kpis",
    });
    expect(respKpis.statusCode).toBe(200);
    const kpis = JSON.parse(respKpis.body);
    expect(kpis.patrimonio.totalBens).toBe(6);
  });

  it("4. Compras & Almoxarifado Central: lista estoque ABC e ordens de compra", async () => {
    const app = await prepararApp();
    const respEstoque = await app.inject({
      method: "GET",
      url: "/api/erp/compras/estoque",
    });
    expect(respEstoque.statusCode).toBe(200);
    const estoque = JSON.parse(respEstoque.body);
    expect(estoque.sucesso).toBe(true);
    expect(Array.isArray(estoque.itens)).toBe(true);
    expect(estoque.itens[0]).toHaveProperty("curvaAbc");
    expect(estoque.itens[0]).toHaveProperty("precoReferenciaSinapiMt");

    const respOrdens = await app.inject({
      method: "GET",
      url: "/api/erp/compras/ordens",
    });
    expect(respOrdens.statusCode).toBe(200);
    const ordens = JSON.parse(respOrdens.body);
    expect(ordens.sucesso).toBe(true);
  });

  it("5. WhatsApp Cloud API & NPS: avalia canal oficial e régua de atendimento", async () => {
    const app = await prepararApp();
    const respNps = await app.inject({
      method: "GET",
      url: "/api/erp/whatsapp/nps",
    });
    expect(respNps.statusCode).toBe(200);
    const nps = JSON.parse(respNps.body);
    expect(nps.sucesso).toBe(true);
    expect(nps.scoreGeral).toBeGreaterThanOrEqual(95);
  });

  it("6. Governança Multi-Tenant & Fiscal MT: valida isolamento e SEFAZ-MT", async () => {
    const app = await prepararApp();
    const respGov = await app.inject({
      method: "GET",
      url: "/api/erp/governanca/tenants",
    });
    expect(respGov.statusCode).toBe(200);
    const gov = JSON.parse(respGov.body);
    expect(gov.sucesso).toBe(true);
    expect(gov.tenants.length).toBe(4);
    expect(gov.certificadoA1.status).toBe("VALIDO");

    const respFiscal = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/parametros-mt",
    });
    expect(respFiscal.statusCode).toBe(200);
    const fiscal = JSON.parse(respFiscal.body);
    expect(fiscal.sucesso).toBe(true);
    expect(fiscal.parametros).toHaveProperty("aliquotaIcmsInternaPadrao");
  });

  it("7. Propostas Comerciais 360 & BDI: lista orçamentos e homologa aceite digital", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/propostas",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.total).toBeGreaterThan(0);
    expect(dados.propostas[0]).toHaveProperty("taxaBdiPct");
    expect(dados.propostas[0]).toHaveProperty("linkAceitePublico");

    const respAceite = await app.inject({
      method: "POST",
      url: `/api/admin/erp/propostas/${dados.propostas[0].id}/aceite`,
    });
    expect(respAceite.statusCode).toBe(200);
    const aceite = JSON.parse(respAceite.body);
    expect(aceite.ok).toBe(true);
  });

  it("8. Boletos Híbridos & CNAB: emite Pix Bacen, gera remessa e processa retorno", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/boletos",
    });
    expect(resp.statusCode).toBe(200);
    const boletos = JSON.parse(resp.body);
    expect(boletos.sucesso).toBe(true);
    expect(boletos.boletos[0]).toHaveProperty("chavePixCopiaCola");
    expect(boletos.boletos[0]).toHaveProperty("codigoBarras");

    const respRemessa = await app.inject({
      method: "POST",
      url: "/api/admin/erp/boletos/gerar-remessa",
      payload: { banco: "748-Sicredi", formato: "cnab240" },
    });
    expect(respRemessa.statusCode).toBe(200);
    const remessa = JSON.parse(respRemessa.body);
    expect(remessa.sucesso).toBe(true);
    expect(remessa.nomeArquivo).toMatch(/\.REM$/);

    const respRetorno = await app.inject({
      method: "POST",
      url: "/api/admin/erp/boletos/processar-retorno",
    });
    expect(respRetorno.statusCode).toBe(200);
    const retorno = JSON.parse(respRetorno.body);
    expect(retorno.sucesso).toBe(true);
    expect(retorno.conciliacaoD0).toBe(true);
  });

  it("9. Perdas & Inventário Cíclico: audita avarias de canteiro e acuracidade Bloco K", async () => {
    const app = await prepararApp();
    const respPerdas = await app.inject({
      method: "GET",
      url: "/api/admin/erp/perdas",
    });
    expect(respPerdas.statusCode).toBe(200);
    const perdas = JSON.parse(respPerdas.body);
    expect(perdas.sucesso).toBe(true);
    expect(perdas.totalPerdas).toBeGreaterThan(0);
    expect(perdas.perdas[0]).toHaveProperty("custoTotalPerda");

    const respInv = await app.inject({
      method: "GET",
      url: "/api/admin/erp/inventarios-ciclicos",
    });
    expect(respInv.statusCode).toBe(200);
    const inv = JSON.parse(respInv.body);
    expect(inv.sucesso).toBe(true);
    expect(inv.acuracidadeEstoquePct).toBeGreaterThanOrEqual(95);
  });

  it("10. Cotações RFQ Fornecedores MT: compara propostas e homologa menor preço", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/cotacoes-rfq",
    });
    expect(resp.statusCode).toBe(200);
    const rfqs = JSON.parse(resp.body);
    expect(rfqs.sucesso).toBe(true);
    expect(rfqs.total).toBeGreaterThan(0);

    const respHomologar = await app.inject({
      method: "POST",
      url: `/api/admin/erp/cotacoes-rfq/${rfqs.rfqs[0].id}/homologar`,
    });
    expect(respHomologar.statusCode).toBe(200);
    const hom = JSON.parse(respHomologar.body);
    expect(hom.ok).toBe(true);
  });

  it("11. Crediário Próprio & Carnê MT: lista contratos a prazo e aciona régua WhatsApp", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/crediario",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalContas).toBeGreaterThan(0);
    expect(dados.contas[0]).toHaveProperty("scoreRisco");
    expect(dados.contas[0]).toHaveProperty("limiteDisponivel");

    const respCobrar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/crediario/cobrar-whatsapp",
      payload: { contaId: dados.contas[0].id },
    });
    expect(respCobrar.statusCode).toBe(200);
    const cob = JSON.parse(respCobrar.body);
    expect(cob.sucesso).toBe(true);
  });

  it("12. Contratos Recorrentes & Mensalidades: calcula taxa de administração e reajuste anual", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/contratos-recorrentes",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalContratos).toBeGreaterThan(0);
    expect(dados.contratos[0]).toHaveProperty("taxaAdministracaoPct");
    expect(dados.contratos[0]).toHaveProperty("valorRepasseLiquido");

    const respReaj = await app.inject({
      method: "POST",
      url: `/api/admin/erp/contratos-recorrentes/${dados.contratos[0].id}/reajuste`,
    });
    expect(respReaj.statusCode).toBe(200);
    const reaj = JSON.parse(respReaj.body);
    expect(reaj.sucesso).toBe(true);
    expect(reaj.novoValor).toBeGreaterThan(dados.contratos[0].valorMensalBruto);
  });

  it("13. Frotas & Checklist Operacional: monitora veículos, consumo Km/L e checklist diário", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/frotas",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalVeiculos).toBeGreaterThan(0);
    expect(dados.frotas[0]).toHaveProperty("consumoMedioKmL");

    const respCheck = await app.inject({
      method: "POST",
      url: `/api/admin/erp/frotas/${dados.frotas[0].id}/checklist-saida`,
    });
    expect(respCheck.statusCode).toBe(200);
    const check = JSON.parse(respCheck.body);
    expect(check.sucesso).toBe(true);
  });

  it("14. Conciliação TEF & Maquininhas: audita taxas MDR centavo a centavo e liquida lote", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/tef/conciliacao",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalTransacoes).toBeGreaterThan(0);
    expect(dados.totais).toHaveProperty("taxaMediaMdrPct");
    expect(dados.transacoes[0]).toHaveProperty("taxaMdrContratadaPct");
    expect(dados.transacoes[0]).toHaveProperty("valorMdrCobrado");

    const respSim = await app.inject({
      method: "POST",
      url: "/api/admin/erp/tef/simular",
      payload: { valorBruto: 2000, modalidade: "credito_parcelado", parcelas: 3 },
    });
    expect(respSim.statusCode).toBe(200);
    const sim = JSON.parse(respSim.body);
    expect(sim.sucesso).toBe(true);
    expect(sim.simulacao.valorLiquido).toBeLessThan(2000);

    const respConciliar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/tef/conciliar-lote",
    });
    expect(respConciliar.statusCode).toBe(200);
    const conc = JSON.parse(respConciliar.body);
    expect(conc.sucesso).toBe(true);
    expect(conc.totalConciliadas).toBe(dados.totalTransacoes);
  });

  it("15. SPED Fiscal EFD ICMS/IPI & Pré-PVA: audita blocos 0 a 9, DAR-19 MT e gera arquivo TXT", async () => {
    const app = await prepararApp();
    const respEfd = await app.inject({
      method: "GET",
      url: "/api/admin/erp/sped/efd",
    });
    expect(respEfd.statusCode).toBe(200);
    const efd = JSON.parse(respEfd.body);
    expect(efd.sucesso).toBe(true);
    expect(efd.blocos.length).toBe(9);
    expect(efd.apuracaoIcmsMt).toHaveProperty("totalDar19");
    expect(efd.apuracaoIcmsMt.totalDar19).toBe(9830.0);

    const respPva = await app.inject({
      method: "POST",
      url: "/api/admin/erp/sped/validar-pre-pva",
    });
    expect(respPva.statusCode).toBe(200);
    const pva = JSON.parse(respPva.body);
    expect(pva.sucesso).toBe(true);
    expect(pva.conformidadePva).toBe(true);
    expect(pva.errosImpeditivos).toBe(0);

    const respTxt = await app.inject({
      method: "GET",
      url: "/api/admin/erp/sped/download-txt",
    });
    expect(respTxt.statusCode).toBe(200);
    expect(respTxt.headers["content-disposition"]).toContain("SPED_EFD_112026");
    expect(respTxt.body).toContain("|0000|020|");
    expect(respTxt.body).toContain("|9999|");
  });

  it("16. MD-e Manifestação do Destinatário: lista notas recebidas e confirma operação SEFAZ", async () => {
    const app = await prepararApp();
    const respNotas = await app.inject({
      method: "GET",
      url: "/api/admin/erp/mde/notas",
    });
    expect(respNotas.statusCode).toBe(200);
    const dados = JSON.parse(respNotas.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalNotas).toBeGreaterThan(0);
    expect(dados.notas[0]).toHaveProperty("chaveAcesso");
    expect(dados.notas[0]).toHaveProperty("fornecedorNome");

    const respManifestar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/mde/manifestar",
      payload: { notaId: dados.notas[2].id, tipoEvento: "210200" },
    });
    expect(respManifestar.statusCode).toBe(200);
    const man = JSON.parse(respManifestar.body);
    expect(man.sucesso).toBe(true);
    expect(man.nota.statusManifestacao).toBe("confirmada");
    expect(man.nota.codigoEvento).toBe("210200");

    const respConsulta = await app.inject({
      method: "POST",
      url: "/api/admin/erp/mde/consultar-sefaz",
    });
    expect(respConsulta.statusCode).toBe(200);
    const cons = JSON.parse(respConsulta.body);
    expect(cons.sucesso).toBe(true);
    expect(cons.novosDocumentosLocalizados).toBeGreaterThan(0);
  });

  it("17. Auditoria DIMP vs Fiscal: compara declarações de adquirentes e regulariza em lote", async () => {
    const app = await prepararApp();
    const respAudit = await app.inject({
      method: "GET",
      url: "/api/admin/erp/dimp/auditoria",
    });
    expect(respAudit.statusCode).toBe(200);
    const audit = JSON.parse(respAudit.body);
    expect(audit.sucesso).toBe(true);
    expect(audit.cruzamento).toHaveProperty("taxaCoberturaPct");
    expect(audit.adquirentes.length).toBe(4);
    expect(audit.cruzamento.divergenciaPendente).toBe(920.0);

    const respReg = await app.inject({
      method: "POST",
      url: "/api/admin/erp/dimp/regularizar-lote",
    });
    expect(respReg.statusCode).toBe(200);
    const reg = JSON.parse(respReg.body);
    expect(reg.sucesso).toBe(true);
    expect(reg.divergenciaAtual).toBe(0.0);
    expect(reg.nivelRisco).toBe("ZERO");
  });

  it("18. Conferência Cega 3-Way Matching: confronta PO, NF-e e Físico e libera fatura", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/supply-chain/3way-conferencia",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.total).toBeGreaterThanOrEqual(2);
    expect(dados.conferencias[0]).toHaveProperty("status");
    expect(dados.conferencias[0]).toHaveProperty("itensConferidos");

    const respLiberar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/supply-chain/3way-liberar",
      payload: { id: dados.conferencias[1].id },
    });
    expect(respLiberar.statusCode).toBe(200);
    const lib = JSON.parse(respLiberar.body);
    expect(lib.sucesso).toBe(true);
    expect(lib.conferencia.status).toBe("APROVADO_LIBERADO_PAGAMENTO");
  });

  it("19. MDF-e mod. 58 SEFAZ-MT: lista cargas com averbação RCTR-C e encerra percurso", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/transporte/mdfe",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.total).toBeGreaterThanOrEqual(2);
    expect(dados.mdfes[0]).toHaveProperty("chaveAcesso");
    expect(dados.mdfes[0]).toHaveProperty("seguradoraNome");

    const respEncerrar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/transporte/mdfe/encerrar",
      payload: { id: dados.mdfes[0].id },
    });
    expect(respEncerrar.statusCode).toBe(200);
    const enc = JSON.parse(respEncerrar.body);
    expect(enc.sucesso).toBe(true);
    expect(enc).toHaveProperty("protocoloEncerramento");
  });

  it("20. Comissões, Repasses & Split Pix: calcula rateio e liquida em lote no Pix Bacen", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/comissoes",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalGeral).toBeGreaterThan(0);
    expect(dados.lancamentos[0]).toHaveProperty("chavePix");
    expect(dados.lancamentos[0]).toHaveProperty("aliquotaPercentual");

    const respLote = await app.inject({
      method: "POST",
      url: "/api/admin/erp/comissoes/liquidar-pix",
      payload: { lote: true },
    });
    expect(respLote.statusCode).toBe(200);
    const lote = JSON.parse(respLote.body);
    expect(lote.sucesso).toBe(true);
    expect(lote.totalLiquidados).toBe(dados.lancamentos.length);
  });

  it("21. IA Advisor & Forecast 90d: projeta fluxo preditivo e analisa risco de liquidez", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/ia-advisor/forecast?dias=60&cenario=base",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.horizonteDias).toBe(60);
    expect(dados.projecao).toHaveProperty("saldoFinalPrevisto");
    expect(dados.projecao.nivelRiscoLiquidez).toBe("SEGURO");
    expect(dados.alertasCopilot.length).toBeGreaterThan(0);
  });

  it("22. Retenções Tributárias Fonte & Reinf: apura INSS, ISSQN CNO e transmite DCTFWeb", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/fiscal/retencoes-reinf",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalDocumentos).toBeGreaterThanOrEqual(2);
    expect(dados.totalRetencoes).toBeGreaterThan(0);
    expect(dados.retencoes[0]).toHaveProperty("valorInssRetido");
    expect(dados.retencoes[0]).toHaveProperty("valorIssqnRetido");

    const respTransm = await app.inject({
      method: "POST",
      url: "/api/admin/erp/fiscal/retencoes-reinf/transmitir-dctfweb",
    });
    expect(respTransm.statusCode).toBe(200);
    const transm = JSON.parse(respTransm.body);
    expect(transm.sucesso).toBe(true);
    expect(transm).toHaveProperty("reciboReinf");
    expect(transm).toHaveProperty("protocoloDctfWeb");
  });

  it("23. RH & Folha de Pagamento: proventos com periculosidade NR-10 e fechamento eSocial S-1200", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/rh/folha",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.colaboradoresQtd).toBeGreaterThanOrEqual(2);
    expect(dados.totalProventos).toBeGreaterThan(0);
    expect(dados.totalFgts).toBeGreaterThan(0);
    expect(dados.colaboradores[0]).toHaveProperty("matricula");

    const respFechar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/rh/folha/fechar-esocial",
    });
    expect(respFechar.statusCode).toBe(200);
    const fech = JSON.parse(respFechar.body);
    expect(fech.sucesso).toBe(true);
    expect(fech).toHaveProperty("reciboS1200");
    expect(fech).toHaveProperty("fgtsDigitalGuiaPix");
  });

  it("24. Usina de Concreto CCO: lista romaneios NBR 7212 e executa pesagem computadorizada", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/usina-concreto/romaneios",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalRomaneios).toBeGreaterThanOrEqual(2);
    expect(dados.romaneios[0]).toHaveProperty("slumpMedidoCm");
    expect(dados.romaneios[0]).toHaveProperty("horaLimiteAplicacao");

    const respDosar = await app.inject({
      method: "POST",
      url: "/api/admin/erp/usina-concreto/dosar",
      payload: { tracoCodigo: "TR-FCK30", volumeM3: 8.0, clienteObra: "Canteiro Central CasaNossa" },
    });
    expect(respDosar.statusCode).toBe(200);
    const dos = JSON.parse(respDosar.body);
    expect(dos.sucesso).toBe(true);
    expect(dos.romaneio.fckMpa).toBe(30);
    expect(dos.romaneio.volumeM3).toBe(8.0);
  });

  it("25. Frente de Caixa PDV Balcão Offline: gerencia contingência e sincroniza em lote na SEFAZ", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/pdv/vendas",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.totalVendas).toBeGreaterThanOrEqual(2);
    expect(dados.pendentesSincronizacao).toBeGreaterThanOrEqual(1);

    const respSinc = await app.inject({
      method: "POST",
      url: "/api/admin/erp/pdv/sincronizar-contingencia",
    });
    expect(respSinc.statusCode).toBe(200);
    const sinc = JSON.parse(respSinc.body);
    expect(sinc.sucesso).toBe(true);
    expect(sinc.totalSincronizadas).toBeGreaterThanOrEqual(2);
  });

  it("26. Pacote do Contador (ZIP Mensal): compactação PKZip, SPED EFD, CSV e Guias com Pix Bacen", async () => {
    // Teste unitário da função montarZipBuffer
    const arquivosExemplo = [
      { nome: "relatorio.csv", conteudo: "COMPETENCIA;VALOR\n2026-11;13012.40\n" },
      { nome: "xml/nfe-3290.xml", conteudo: '<nfeProc><NFe><infNFe Id="NFe512611..."></infNFe></nfeProc>' },
      { nome: "SPED-FISCAL.txt", conteudo: "|0000|020|0|20261101|20261130|EMPRESA|\n|9999|3|\n" },
    ];
    const zipBuf = montarZipBuffer(arquivosExemplo);
    expect(Buffer.isBuffer(zipBuf)).toBe(true);
    expect(zipBuf.readUInt32LE(0)).toBe(0x04034b50); // Assinatura PK\x03\x04
    expect(zipBuf.toString("utf8")).toContain("relatorio.csv");
    expect(zipBuf.toString("utf8")).toContain("xml/nfe-3290.xml");
    expect(zipBuf.toString("utf8")).toContain("SPED-FISCAL.txt");

    // Teste dos endpoints Fastify
    const app = await prepararApp();
    const respPacote = await app.inject({
      method: "GET",
      url: "/api/admin/erp/fiscal/pacote-contador?competencia=2026-11",
    });
    expect(respPacote.statusCode).toBe(200);
    const dados = JSON.parse(respPacote.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.competencia).toBe("2026-11");
    expect(dados.totalArquivos).toBeGreaterThanOrEqual(6);
    expect(dados.totalXmls).toBe(2);
    expect(dados).toHaveProperty("sha256Integridade");
    expect(dados).toHaveProperty("zipBase64");

    // Teste do download direto binário do arquivo ZIP
    const respDownload = await app.inject({
      method: "GET",
      url: "/api/admin/erp/fiscal/pacote-contador?competencia=2026-11&download=true",
    });
    expect(respDownload.statusCode).toBe(200);
    expect(respDownload.headers["content-type"]).toBe("application/zip");
    expect(respDownload.headers["content-disposition"]).toContain("Pacote-Contador-Kytto-CasaNossa-2026-11.zip");
    expect(respDownload.rawPayload.readUInt32LE(0)).toBe(0x04034b50);

    // Teste de envio ao escritório contábil
    const respEnvio = await app.inject({
      method: "POST",
      url: "/api/admin/erp/fiscal/pacote-contador/enviar-escritorio",
      payload: { competencia: "2026-11", emailContador: "contabil@casanossa.com.br" },
    });
    expect(respEnvio.statusCode).toBe(200);
    const envio = JSON.parse(respEnvio.body);
    expect(envio.sucesso).toBe(true);
    expect(envio.status).toBe("enviado_e_confirmado");
    expect(envio).toHaveProperty("protocolo");
  });

  it("27. Sincronização por Eventos Internos (Diretório Interno ⇄ Ultra): disparo com SHA-256 e entrega garantida", async () => {
    const app = await prepararApp();

    // Listagem inicial de eventos internos
    const respList = await app.inject({
      method: "GET",
      url: "/api/admin/erp/sincronizacao-eventos/listar",
    });
    expect(respList.statusCode).toBe(200);
    const lista = JSON.parse(respList.body);
    expect(lista.sucesso).toBe(true);
    expect(lista.totalEventos).toBeGreaterThanOrEqual(2);
    expect(lista.eventos[0]).toHaveProperty("sha256Payload");
    expect(lista.eventos[0]).toHaveProperty("origem");
    expect(lista.eventos[0]).toHaveProperty("destino");

    // Despacho de novo evento interno: fechamento de folha Diretório Interno -> Ultra Construtora
    const respDespacho = await app.inject({
      method: "POST",
      url: "/api/admin/erp/sincronizacao-eventos/despachar",
      payload: {
        tipo: "nossagente.rh.folha_fechada",
        origem: "nossagente_rh",
        destino: "ultra_operacoes",
        aggregateId: "FOLHA-2026-11-TESTE",
        payload: {
          competencia: "2026-11",
          totalColaboradores: 45,
          totalLiquidoCentavos: 11250000,
          fgtsDigitalPix: "00020126580014br.gov.bcb.pix...",
        },
      },
    });
    expect(respDespacho.statusCode).toBe(200);
    const despacho = JSON.parse(respDespacho.body);
    expect(despacho.sucesso).toBe(true);
    expect(despacho.evento.tipo).toBe("nossagente.rh.folha_fechada");
    expect(despacho.evento.origem).toBe("nossagente_rh");
    expect(despacho.evento.destino).toBe("ultra_operacoes");
    expect(despacho.evento.estado).toBe("entregue");
    expect(despacho.evento).toHaveProperty("sha256Payload");
  });

  it("28. DRE Gerencial Avançada (CPC / Lei 6.404/76), EBITDA e Ponto de Equilíbrio: valida cálculo contábil multinível", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/dre/gerencial-avancada?competencia=2026-11",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.competencia).toBe("2026-11");

    const dre = dados.dre;
    expect(dre.receitaBruta.total).toBe(385450.0);
    expect(dre.deducoes.total).toBe(41280.0);
    expect(dre.receitaLiquida).toBe(344170.0);
    expect(dre.lucroBruto).toBe(161770.0);
    expect(dre.margemBrutaPct).toBeCloseTo(47.0, 1);
    expect(dre.ebitda).toBe(93470.0);
    expect(dre.margemEbitdaPct).toBeCloseTo(27.2, 1);
    expect(dre.lucroLiquido).toBe(81900.0);
    expect(dre.margemLiquidaPct).toBeCloseTo(23.8, 1);
    expect(dre.pontoEquilibrio).toHaveProperty("valorReais");
    expect(dre.pontoEquilibrio.valorReais).toBeLessThan(dre.receitaLiquida);
    expect(dre.pontoEquilibrio.status).toBe("SUPERAVITARIO");
  });

  it("29. Contratos de Empreitada de Obra, Medições de Canteiro & Disparo de Evento Interno: homologa avanço e despacha para Ultra e Diretório Interno", async () => {
    const app = await prepararApp();

    // 1. Listagem de contratos
    const respList = await app.inject({
      method: "GET",
      url: "/api/admin/erp/contratos-medicoes",
    });
    expect(respList.statusCode).toBe(200);
    const listagem = JSON.parse(respList.body);
    expect(listagem.sucesso).toBe(true);
    expect(listagem.totalContratos).toBeGreaterThanOrEqual(2);
    expect(listagem.metricas).toHaveProperty("totalCaucaoRetida");
    expect(listagem.contratos[0]).toHaveProperty("indiceReajuste");
    expect(listagem.contratos[0].indiceReajuste).toContain("INCC-DI");

    // 2. Homologação de nova medição de avanço físico
    const contratoAlvo = listagem.contratos[0];
    const respMedicao = await app.inject({
      method: "POST",
      url: "/api/admin/erp/contratos-medicoes/homologar-medicao",
      payload: {
        contratoId: contratoAlvo.id,
        valorBrutoMedicao: 50000.0,
        percentualAvanco: 10.4,
        observacoes: "Concretagem de laje do 2º pavimento concluída conforme NBR 7212",
      },
    });
    expect(respMedicao.statusCode).toBe(200);
    const med = JSON.parse(respMedicao.body);
    expect(med.sucesso).toBe(true);
    expect(med.medicao.valorBruto).toBe(50000.0);
    expect(med.medicao.retencaoCaucao).toBe(2500.0); // 5% de caução de garantia
    expect(med.medicao.valorLiquido).toBe(47500.0);

    // Valida que foram despachados eventos internos para Ultra e Diretório Interno
    expect(med.eventosDespachados.length).toBe(2);
    const evtUltra = med.eventosDespachados.find((e: { tipo: string }) => e.tipo === "ultra.obra.medicao_homologada");
    const evtRh = med.eventosDespachados.find((e: { tipo: string }) => e.tipo === "nossagente.rh.empreitada_liberada");
    expect(evtUltra).toBeDefined();
    expect(evtRh).toBeDefined();
    expect(evtUltra.origem).toBe("ultra_operacoes");
    expect(evtRh.destino).toBe("nossagente_rh");
    expect(evtUltra).toHaveProperty("sha256Payload");
  });

  it("30. Balança Rodoviária, Tickets de Pesagem e Romaneios de Carga: pesa caminhão e dispara evento interno para Ultra", async () => {
    const app = await prepararApp();
    // 1. Consulta tickets e silos
    const respGet = await app.inject({
      method: "GET",
      url: "/api/erp/balanca-romaneios",
    });
    expect(respGet.statusCode).toBe(200);
    const dados = JSON.parse(respGet.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.tickets.length).toBeGreaterThanOrEqual(2);
    expect(dados.silos.length).toBeGreaterThanOrEqual(4);

    // 2. Registro de pesagem na balança
    const respPesar = await app.inject({
      method: "POST",
      url: "/api/erp/balanca-romaneios/pesar",
      payload: {
        placa: "TGA-2026",
        motorista: "Carlos Eduardo da Silva",
        produto: "Brita 0 Graduada",
        pesoBrutoKg: 42000,
        taraKg: 15000,
        descontoImpurezaKg: 100,
        siloDestino: "Baia Coberta 02",
      },
    });
    expect(respPesar.statusCode).toBe(200);
    const resPesagem = JSON.parse(respPesar.body);
    expect(resPesagem.sucesso).toBe(true);
    expect(resPesagem.ticket.pesoLiquidoKg).toBe(27000); // 42000 - 15000
    expect(resPesagem.ticket.pesoLiquidoFaturadoKg).toBe(26900); // 27000 - 100
    expect(resPesagem.eventoDespachado.tipo).toBe("balanca.ticket_pesado");
    expect(resPesagem.eventoDespachado.destino).toBe("ultra_canteiro");
  });

  it("31. Torre de Controle Antifraude & Telemetria CCO Toledo DLC-10t: audita células de carga e anomalias de tara", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/torre-antifraude",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.sucesso).toBe(true);
    expect(dados.celulasCarga.length).toBe(8); // 8 células Toledo DLC-10t
    expect(dados.toleranciaTaraPct).toBe(2.5);
    expect(dados.logsAuditoriaForense.length).toBeGreaterThanOrEqual(3);

    // Verifica detecção de desvio e anomalia
    const logAlerta = dados.logsAuditoriaForense.find((l: any) => l.statusAntifraude === "alerta_anomalia_tara");
    expect(logAlerta).toBeDefined();
    expect(logAlerta.desvioPercentual).toBeGreaterThan(2.5);
  });

  it("32. Laboratório Tecnológico do Concreto NBR 5739: cadastra lote, rompe CP e emite laudo", async () => {
    const app = await prepararApp();

    // 1. Cadastra lote
    const respLote = await app.inject({
      method: "POST",
      url: "/api/erp/laboratorio/lotes",
      payload: {
        lote: "TEST-TGA-2026",
        cliente: "CasaNossa Incorporações",
        obra: "Torre Imperial Bloco B",
        fckProjeto: 30,
        slumpMedidoCm: 15,
        tipoCura: "Câmara Úmida 100% UR",
        laboratorista: "Engº Marcelo Ramos",
      },
    });
    expect(respLote.statusCode).toBe(200);
    const dadosLote = JSON.parse(respLote.body);
    expect(dadosLote.sucesso).toBe(true);
    expect(dadosLote.lote.corposProva.length).toBe(4);

    const loteId = dadosLote.lote.id;

    // 2. Ruptura de CP-3 aos 28 dias com 270 kN (~34.4 MPa)
    const respRuptura = await app.inject({
      method: "POST",
      url: "/api/erp/laboratorio/ruptura",
      payload: {
        loteId,
        cpId: "CP-3",
        forcaKn: 270.0,
        tipoFratura: "Cônica",
      },
    });
    expect(respRuptura.statusCode).toBe(200);
    const dadosRuptura = JSON.parse(respRuptura.body);
    expect(dadosRuptura.sucesso).toBe(true);
    expect(dadosRuptura.corpoProva.tensaoMpa).toBeGreaterThanOrEqual(34.0);
    expect(dadosRuptura.eventoDespachado.tipo).toBe("laboratorio.rompimento_fck_homologado");
    expect(dadosRuptura.eventoDespachado.destino).toBe("todos");

    // 3. Emissão de Laudo Técnico HTML
    const respLaudo = await app.inject({
      method: "GET",
      url: `/api/erp/laboratorio/laudo-html/${loteId}`,
    });
    expect(respLaudo.statusCode).toBe(200);
    expect(respLaudo.body).toContain("LAUDO DE CONTROLE TECNOLÓGICO DE CONCRETO");
    expect(respLaudo.body).toContain("NBR 5739");
  });

  it("33. Câmeras CCO & Visão Computacional OCR LPR: scanner de rede, captura segura e leitura Mercosul", async () => {
    const app = await prepararApp();

    // 1. Listar dispositivos
    const respDevs = await app.inject({
      method: "GET",
      url: "/api/erp/cameras-vision/dispositivos",
    });
    expect(respDevs.statusCode).toBe(200);
    const dadosDevs = JSON.parse(respDevs.body);
    expect(dadosDevs.dispositivos.length).toBeGreaterThanOrEqual(4);

    // 2. Scanner de rede
    const respScan = await app.inject({
      method: "POST",
      url: "/api/erp/cameras-vision/scan",
      payload: { subnet: "192.168.1.0/24" },
    });
    expect(respScan.statusCode).toBe(200);
    const dadosScan = JSON.parse(respScan.body);
    expect(dadosScan.dispositivos.length).toBeGreaterThanOrEqual(5);

    // 3. Captura com armazenamento seguro e OCR LPR
    const respLpr = await app.inject({
      method: "POST",
      url: "/api/erp/cameras-vision/capturar-e-analisar-lpr",
      payload: {
        cameraId: "CAM-01",
        placa: "BRA2E19",
      },
    });
    expect(respLpr.statusCode).toBe(200);
    const dadosLpr = JSON.parse(respLpr.body);
    expect(dadosLpr.sucesso).toBe(true);
    expect(dadosLpr.snapshot.placaOcr).toBe("BRA2E19");
    expect(dadosLpr.snapshot.sha256).toBeDefined();
    expect(dadosLpr.eventoDespachado.tipo).toBe("balanca.ocr_lpr_placa_validada");
  });

  it("34. Ordem de Serviço & Manutenção de Frotas: abre OS, aponta peças e finaliza com evento interno", async () => {
    const app = await prepararApp();

    // 1. Listar OS
    const respList = await app.inject({
      method: "GET",
      url: "/api/erp/oficina-frotas/ordens",
    });
    expect(respList.statusCode).toBe(200);
    const dadosList = JSON.parse(respList.body);
    expect(dadosList.ordens.length).toBeGreaterThanOrEqual(2);

    // 2. Abrir nova OS
    const respAbrir = await app.inject({
      method: "POST",
      url: "/api/erp/oficina-frotas/ordens",
      payload: {
        veiculoPrefixo: "BT-10",
        tipoVeiculo: "Caminhão Betoneira 8m³",
        placa: "TGA-5566",
        horimetroTambor: 1540,
        kmChassi: 68000,
        tipoManutencao: "preventiva_250h",
        descricao: "Engraxamento e troca de filtros de diesel.",
        mecanico: "Valdecir Oliveira",
        custoPecas: 450.0,
        custoMaoDeObra: 250.0,
      },
    });
    expect(respAbrir.statusCode).toBe(200);
    const dadosAbrir = JSON.parse(respAbrir.body);
    expect(dadosAbrir.sucesso).toBe(true);
    const osId = dadosAbrir.ordem.id;

    // 3. Finalizar OS com evento despachado para RH e Ultra
    const respFinalizar = await app.inject({
      method: "POST",
      url: "/api/erp/oficina-frotas/finalizar",
      payload: { osId },
    });
    expect(respFinalizar.statusCode).toBe(200);
    const dadosFinalizar = JSON.parse(respFinalizar.body);
    expect(dadosFinalizar.sucesso).toBe(true);
    expect(dadosFinalizar.ordem.status).toBe("concluida");
    expect(dadosFinalizar.eventoDespachado.tipo).toBe("frotas.os_manutencao_finalizada");
    expect(dadosFinalizar.eventoDespachado.destino).toBe("nossagente_rh");
  });

  it("35. Console do Barramento de Eventos Internos: métricas de latência e reprocessamento garantido", async () => {
    const app = await prepararApp();

    // 1. Dashboard de eventos
    const respDash = await app.inject({
      method: "GET",
      url: "/api/admin/erp/sincronizacao-eventos/dashboard",
    });
    expect(respDash.statusCode).toBe(200);
    const dadosDash = JSON.parse(respDash.body);
    expect(dadosDash.sucesso).toBe(true);
    expect(dadosDash.metricas.taxaEntregaPct).toBe(100.0);
    expect(dadosDash.metricas.conexoesAtivas.length).toBe(3);
    expect(dadosDash.ultimosEventos.length).toBeGreaterThanOrEqual(1);

    // 2. Reprocessamento garantido
    const primeiroEvt = dadosDash.ultimosEventos[0];
    const respReproc = await app.inject({
      method: "POST",
      url: `/api/admin/erp/sincronizacao-eventos/reprocessar/${primeiroEvt.id}`,
    });
    expect(respReproc.statusCode).toBe(200);
    const dadosReproc = JSON.parse(respReproc.body);
    expect(dadosReproc.sucesso).toBe(true);
    expect(dadosReproc.evento.estado).toBe("entregue");
  });
  it("36. Multi-Empresa Tenant: Cadastro Fiscal com IM 33102 de Stallone Nutre Sport (Estralo) e Notificação PMT 231836", async () => {
    const app = await prepararApp();

    // 1. Listagem completa de empresas do ecossistema
    const respListagem = await app.inject({
      method: "GET",
      url: "/api/erp/empresas",
    });
    expect(respListagem.statusCode).toBe(200);
    const dadosListagem = JSON.parse(respListagem.body);
    expect(dadosListagem.sucesso).toBe(true);
    expect(dadosListagem.total).toBeGreaterThanOrEqual(8);

    // 2. Localização e validação dos dados de Stallone / Estralo / E. P. DE SOUZA LTDA
    const estralo = dadosListagem.empresas.find((e: any) => e.codigo === "ESTRALO" || e.id === "emp-estralo");
    expect(estralo).toBeDefined();
    expect(estralo.cnpj).toBe("56.099.531/0001-38");
    expect(estralo.razaoSocial).toBe("E. P. DE SOUZA LTDA");
    expect(estralo.inscricaoMunicipal).toBe("33102"); // Notificação nº 231836 da Prefeitura de Tangará da Serra
    expect(estralo.inscricaoEstadual).toBe("13.456.789-0"); // SEFAZ-MT
    expect(estralo.notificacaoNumero).toBe("231836");
    expect(estralo.cep).toBe("78.306-028");
    expect(estralo.cidadeUf).toContain("Tangará da Serra");

    // 3. Consulta individual da empresa por ID
    const respDetalhe = await app.inject({
      method: "GET",
      url: "/api/erp/empresas/emp-estralo",
    });
    expect(respDetalhe.statusCode).toBe(200);
    const dadosDetalhe = JSON.parse(respDetalhe.body);
    expect(dadosDetalhe.sucesso).toBe(true);
    expect(dadosDetalhe.empresa.inscricaoMunicipal).toBe("33102");

    // 4. Atualização cadastral fiscal e despacho de evento interno com garantia at-least-once
    const respAtualizar = await app.inject({
      method: "PUT",
      url: "/api/erp/empresas/emp-estralo/fiscal",
      payload: {
        inscricaoMunicipal: "33102",
        inscricaoEstadual: "13.456.789-0",
        enderecoCompleto: "Av. Brasil, Qd 13, Lt 05-A, Nº 923, S, Jd. Rio Preto, Tangará da Serra - MT",
      },
    });
    expect(respAtualizar.statusCode).toBe(200);
    const dadosAtualizar = JSON.parse(respAtualizar.body);
    expect(dadosAtualizar.sucesso).toBe(true);
    expect(dadosAtualizar.empresa.inscricaoMunicipal).toBe("33102");
    expect(dadosAtualizar.eventoDespachado.tipo).toBe("fiscal.dados_cadastrais_atualizados");
    expect(dadosAtualizar.eventoDespachado.destino).toBe("nossagente_rh");
    expect(dadosAtualizar.eventoDespachado.payload.inscricaoMunicipal).toBe("33102");
  });
  it("37. Emissão de Notas Fiscais com Valores Simbólicos (R$ 1,00 e R$ 0,01): homologação SEFAZ-MT e Tangará da Serra com eventos internos", async () => {
    const app = await prepararApp();

    // 1. Listagem de notas fiscais com filtro de valores simbólicos
    const respNotas = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/notas?somenteSimbolicas=true",
    });
    expect(respNotas.statusCode).toBe(200);
    const dadosNotas = JSON.parse(respNotas.body);
    expect(dadosNotas.sucesso).toBe(true);
    expect(dadosNotas.total).toBeGreaterThanOrEqual(2);
    expect(dadosNotas.notas.every((n: any) => n.valorSimbolico)).toBe(true);

    // 2. Emissão de NFS-e com valor simbólico de R$ 1,00 para E. P. DE SOUZA LTDA (IM: 33102)
    const respEmitir1Real = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/notas/emitir",
      payload: {
        empresaId: "emp-estralo",
        tipo: "NFS-e",
        cliente: "Secretaria de Fazenda / Homologação Teste SEFAZ-MT",
        documento: "56.099.531/0001-38",
        servicoOuItem:
          "[HOMOLOGAÇÃO / VALOR SIMBÓLICO] Teste técnico de integração fiscal com valor simbólico de R$ 1,00",
        valorBruto: 1.0,
        valorSimbolico: true,
        finalidade: "simbolico_teste",
        ambiente: "homologacao",
      },
    });
    expect(respEmitir1Real.statusCode).toBe(200);
    const dadosEmitir1Real = JSON.parse(respEmitir1Real.body);
    expect(dadosEmitir1Real.sucesso).toBe(true);
    expect(dadosEmitir1Real.nota.valorBruto).toBe(1.0);
    expect(dadosEmitir1Real.nota.valorSimbolico).toBe(true);
    expect(dadosEmitir1Real.nota.imEmitente).toBe("33102");
    expect(dadosEmitir1Real.nota.cnpjEmitente).toBe("56.099.531/0001-38");
    expect(dadosEmitir1Real.nota.status).toBe("AUTORIZADA");
    expect(dadosEmitir1Real.eventoDespachado.tipo).toBe("fiscal.nota_fiscal_emitida");
    expect(dadosEmitir1Real.eventoDespachado.destino).toBe("nossagente_rh");
    expect(dadosEmitir1Real.eventoDespachado.payload.valorBruto).toBe(1.0);

    // 3. Emissão de NF-e Mod 55 com valor simbólico de R$ 0,01 (centavo simbólico)
    const respEmitirCentavo = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/notas/emitir",
      payload: {
        empresaId: "emp-estralo",
        tipo: "NF-e Mod 55",
        cliente: "Suple Forc Nutrição & Treinamento Ltda",
        documento: "56.099.531/0001-38",
        servicoOuItem: "[VALOR SIMBÓLICO] Remessa em bonificação / amostra técnica com valor de 1 centavo (CFOP 5.910)",
        valorBruto: 0.01,
        valorSimbolico: true,
        finalidade: "bonificacao",
        ambiente: "homologacao",
      },
    });
    expect(respEmitirCentavo.statusCode).toBe(200);
    const dadosEmitirCentavo = JSON.parse(respEmitirCentavo.body);
    expect(dadosEmitirCentavo.sucesso).toBe(true);
    expect(dadosEmitirCentavo.nota.valorBruto).toBe(0.01);
    expect(dadosEmitirCentavo.nota.ieEmitente).toBe("13.456.789-0");
    expect(dadosEmitirCentavo.nota.xml).toContain("<vNF>0.01</vNF>");
    expect(dadosEmitirCentavo.nota.xml).toContain("<tpAmb>2</tpAmb>");

    // 4. Cancelamento de nota fiscal com justificativa regulamentar SEFAZ
    const notaId = dadosEmitir1Real.nota.id;
    const respCancelar = await app.inject({
      method: "POST",
      url: `/api/erp/fiscal/notas/${notaId}/cancelar`,
      payload: {
        justificativa: "Cancelamento de nota fiscal teste emitida em ambiente de homologação com valor simbólico.",
      },
    });
    expect(respCancelar.statusCode).toBe(200);
    const dadosCancelar = JSON.parse(respCancelar.body);
    expect(dadosCancelar.sucesso).toBe(true);
    expect(dadosCancelar.nota.status).toBe("CANCELADA");
    expect(dadosCancelar.eventoDespachado.tipo).toBe("fiscal.nota_fiscal_cancelada");
  });
  it("38. Monitor de WebServices SEFAZ-MT e Emissão Avançada de NF-e Mod 55 e NFC-e Mod 65 com QR-Code em Produção", async () => {
    const app = await prepararApp();

    // 1. Consulta de status dos WebServices SEFAZ-MT em tempo real
    const respStatus = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/sefaz/status",
    });
    expect(respStatus.statusCode).toBe(200);
    const dadosStatus = JSON.parse(respStatus.body);
    expect(dadosStatus.sucesso).toBe(true);
    expect(dadosStatus.statusGeral).toBe("OPERACIONAL_100_PCT");
    expect(dadosStatus.servicos.length).toBeGreaterThanOrEqual(7);

    // 2. Emissão de NF-e Mod 55 completa em PRD para Stallone Nutre Sport (E. P. DE SOUZA - IM: 33102, IE: 13.456.789-0)
    const respNfe = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/nfe/emitir",
      payload: {
        empresaId: "emp-estralo",
        destinatarioNome: "Academia Pantanal Fitness Ltda",
        destinatarioDoc: "41.982.341/0001-19",
        ambiente: "producao",
        itens: [
          {
            descricao: "Suplemento Whey Protein Isolado 900g Baunilha",
            ncm: "2106.90.90",
            cfop: "5.102",
            quantidade: 10,
            valorUnitario: 180.0,
            valorTotal: 1800.0,
          },
          {
            descricao: "Creatina Creapure 300g Micronizada",
            ncm: "2106.90.90",
            cfop: "5.102",
            quantidade: 5,
            valorUnitario: 120.0,
            valorTotal: 600.0,
          },
        ],
        valorFrete: 50.0,
      },
    });
    expect(respNfe.statusCode).toBe(200);
    const dadosNfe = JSON.parse(respNfe.body);
    expect(dadosNfe.sucesso).toBe(true);
    expect(dadosNfe.nota.tipo).toBe("NF-e Mod 55");
    expect(dadosNfe.nota.valorBruto).toBe(2450.0);
    expect(dadosNfe.chaveAcesso).toHaveLength(44);
    expect(dadosNfe.nota.imEmitente).toBe("33102");
    expect(dadosNfe.nota.ieEmitente).toBe("13.456.789-0");
    expect(dadosNfe.eventoDespachado.tipo).toBe("fiscal.nfe_emitida_prd");
    expect(dadosNfe.eventoDespachado.destino).toBe("ultra_operacoes");

    // 3. Emissão de NFC-e Mod 65 para PDV Balcão com QR-Code Oficial SEFAZ-MT
    const respNfce = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/nfce/emitir",
      payload: {
        empresaId: "emp-estralo",
        valorTotal: 85.5,
        formaPagamento: "Pix Bacen",
        consumidorNome: "Carlos Eduardo Silva",
        consumidorCpf: "034.882.109-88",
        ambiente: "producao",
        descricao: "Barra de Proteína Suple Forc + Bebida Isotônica",
      },
    });
    expect(respNfce.statusCode).toBe(200);
    const dadosNfce = JSON.parse(respNfce.body);
    expect(dadosNfce.sucesso).toBe(true);
    expect(dadosNfce.nota.tipo).toBe("NFC-e Mod 65");
    expect(dadosNfce.qrCodeUrl).toContain("sefaz.mt.gov.br/nfce/consultaqr");
    expect(dadosNfce.cupomTermicoDanfe.larguraMm).toBe(80);
    expect(dadosNfce.eventoDespachado.tipo).toBe("fiscal.nfce_emitida_prd");
  });

  it("39. Carta de Correção Eletrônica (CC-e) e Inutilização de Faixa Fiscal na SEFAZ-MT com Barramento de Eventos", async () => {
    const app = await prepararApp();

    // 1. Emissão de CC-e vinculada a uma chave de NF-e
    const chaveValida = "51261156099531000138550010000008911001984210";
    const respCce = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/cce/emitir",
      payload: {
        chaveAcesso: chaveValida,
        textoCorrecao:
          "Retificamos o endereço de entrega para Rua Júlio Martinez Benevides, nº 420, Tangará da Serra - MT.",
      },
    });
    expect(respCce.statusCode).toBe(200);
    const dadosCce = JSON.parse(respCce.body);
    expect(dadosCce.sucesso).toBe(true);
    expect(dadosCce.cce.status).toBe("HOMOLOGADO_SEFAZ");
    expect(dadosCce.cce.numeroSequencial).toBeGreaterThanOrEqual(1);
    expect(dadosCce.eventoDespachado.tipo).toBe("fiscal.cce_registrada");
    expect(dadosCce.eventoDespachado.aggregateId).toBe(chaveValida);

    // 2. Inutilização de faixa fiscal pulada na SEFAZ-MT
    const respInut = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/inutilizacao",
      payload: {
        modelo: "55",
        serie: "1",
        numeroInicial: 1050,
        numeroFinal: 1055,
        justificativa: "Inutilização de numeração pulada por falha técnica de contingência e restauração de backup.",
      },
    });
    expect(respInut.statusCode).toBe(200);
    const dadosInut = JSON.parse(respInut.body);
    expect(dadosInut.sucesso).toBe(true);
    expect(dadosInut.inutilizacao.status).toBe("HOMOLOGADA");
    expect(dadosInut.inutilizacao.numeroInicial).toBe(1050);
    expect(dadosInut.inutilizacao.numeroFinal).toBe(1055);
    expect(dadosInut.eventoDespachado.tipo).toBe("fiscal.numeracao_inutilizada");
  });

  it("40. Gestão de Certificados Digitais A1 (ICP-Brasil) multi-tenant e ativação para assinaturas fiscais", async () => {
    const app = await prepararApp();

    // 1. Listar certificados digitais
    const respList = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/certificados?empresaId=emp-estralo",
    });
    expect(respList.statusCode).toBe(200);
    const dadosList = JSON.parse(respList.body);
    expect(dadosList.sucesso).toBe(true);
    expect(dadosList.certificados.length).toBeGreaterThanOrEqual(1);
    const certEstralo = dadosList.certificados[0];
    expect(certEstralo.cnpjTitular).toBe("56.099.531/0001-38");
    expect(certEstralo.emissor).toContain("ICP-Brasil");

    // 2. Upload e validação de novo certificado com senha
    const respUpload = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/certificados/upload",
      payload: {
        empresaId: "emp-estralo",
        senha: "senha-segura-pfx-2026",
      },
    });
    expect(respUpload.statusCode).toBe(200);
    const dadosUpload = JSON.parse(respUpload.body);
    expect(dadosUpload.sucesso).toBe(true);
    expect(dadosUpload.certificado.status).toBe("ATIVO");
    expect(dadosUpload.eventoDespachado.tipo).toBe("fiscal.certificado_atualizado");

    // 3. Ativar certificado
    const respAtivar = await app.inject({
      method: "POST",
      url: `/api/erp/fiscal/certificados/${dadosUpload.certificado.id}/ativar`,
    });
    expect(respAtivar.statusCode).toBe(200);
    const dadosAtivar = JSON.parse(respAtivar.body);
    expect(dadosAtivar.sucesso).toBe(true);
    expect(dadosAtivar.certificado.ativoParaAssinatura).toBe(true);
  });

  it("41. Envio de Comprovante Fiscal e Cobrança via WhatsApp oficial com disparo de evento interno", async () => {
    const app = await prepararApp();

    // 1. Verificar status das instâncias WhatsApp por empresa
    const respStatus = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/whatsapp/status",
    });
    expect(respStatus.statusCode).toBe(200);
    const dadosStatus = JSON.parse(respStatus.body);
    expect(dadosStatus.sucesso).toBe(true);
    expect(dadosStatus.instancias.length).toBeGreaterThanOrEqual(2);

    // 2. Enviar comprovante de NFC-e para WhatsApp do cliente
    const respEnvio = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/whatsapp/enviar-comprovante",
      payload: {
        empresaId: "emp-estralo",
        telefone: "65998124500",
        destinatarioNome: "Marcos Paulo Souza",
        tipoDocumento: "NFCE",
        numeroDocumento: "1030",
        chaveAcesso: "51261156099531000138650010000010301098871109",
        valorTotal: 145.9,
      },
    });
    expect(respEnvio.statusCode).toBe(200);
    const dadosEnvio = JSON.parse(respEnvio.body);
    expect(dadosEnvio.sucesso).toBe(true);
    expect(dadosEnvio.envio.statusEnvio).toBe("ENTREGUE");
    expect(dadosEnvio.envio.linkDanfePdf).toContain("nfce-1030.pdf");
    expect(dadosEnvio.eventoDespachado.tipo).toBe("fiscal.whatsapp_comprovante_enviado");
  });

  it("42. Motor de Tributação Kytto & Tabela IBPT / De Olho no Imposto MT com cálculo de ICMS, ST, FCP e transparência fiscal", async () => {
    const app = await prepararApp();

    // 1. Consultar tabela IBPT / Matriz Kytto MT
    const respIbpt = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/ibpt/tabela",
    });
    expect(respIbpt.statusCode).toBe(200);
    const dadosIbpt = JSON.parse(respIbpt.body);
    expect(dadosIbpt.sucesso).toBe(true);
    expect(dadosIbpt.itens.length).toBeGreaterThanOrEqual(3);

    // 2. Calcular tributação para Suplemento com ST e FCP (Stallone Nutre Sport - NCM 2106.90.90)
    const respCalcStallone = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/tributacao/calcular",
      payload: {
        ncm: "2106.90.90",
        valorBruto: 200.0,
        regime: "lucro_presumido",
      },
    });
    expect(respCalcStallone.statusCode).toBe(200);
    const dadosCalcStallone = JSON.parse(respCalcStallone.body);
    expect(dadosCalcStallone.sucesso).toBe(true);
    expect(dadosCalcStallone.icms.mvaSt).toBe(42.5);
    expect(dadosCalcStallone.icms.valorSt).toBeGreaterThan(0);
    expect(dadosCalcStallone.icms.fcp).toBeGreaterThan(0);
    expect(dadosCalcStallone.ibpt.totalTributosAprox).toBeGreaterThan(0);

    // 3. Calcular tributação para Material de Construção (Bloco Concreto - NCM 6810.11.00)
    const respCalcObra = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/tributacao/calcular",
      payload: {
        ncm: "6810.11.00",
        valorBruto: 1000.0,
        regime: "lucro_presumido",
      },
    });
    expect(respCalcObra.statusCode).toBe(200);
    const dadosCalcObra = JSON.parse(respCalcObra.body);
    expect(dadosCalcObra.sucesso).toBe(true);
    expect(dadosCalcObra.icms.valor).toBe(170.0);
    expect(dadosCalcObra.ibpt.federal).toBe(42.0);
    expect(dadosCalcObra.ibpt.estadual).toBe(170.0);
  });

  it("43. Fechamento Diário: executa ajuste contábil de quebra e sobra de caixa com contrapartida", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/admin/fechamento-diario/ajuste-quebra",
      payload: {
        caixaId: "cx-1",
        tipo: "quebra",
        valor: 15.5,
        motivo: "Diferença de troco miúdo no caixa balcão loja Centro",
        supervisor: "Mariana Costa · Controladoria",
      },
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.ok).toBe(true);
    expect(dados.ajuste.tipo).toBe("quebra");
    expect(dados.ajuste.valor).toBe(15.5);
    expect(dados.ajuste.contaDebito).toContain("Despesas com Quebra de Caixa");
    expect(dados.ajuste.lancamentoRazaoId).toBeDefined();
  });

  it("44. Fechamento Mensal: consulta apuração e executa bloqueio formal de período contábil", async () => {
    const app = await prepararApp();
    const respGet = await app.inject({
      method: "GET",
      url: "/api/admin/erp/fechamento-mensal?competencia=2026-11",
    });
    expect(respGet.statusCode).toBe(200);
    const dadosGet = JSON.parse(respGet.body);
    expect(dadosGet.ok).toBe(true);
    expect(dadosGet.dados.receitaBruta).toBeGreaterThan(0);

    const respBloq = await app.inject({
      method: "POST",
      url: "/api/admin/erp/fechamento-mensal/bloquear",
      payload: {
        competencia: "2026-11",
        responsavel: "Mariana Costa · Controladoria Kytto",
      },
    });
    expect(respBloq.statusCode).toBe(200);
    const dadosBloq = JSON.parse(respBloq.body);
    expect(dadosBloq.ok).toBe(true);
    expect(dadosBloq.hashAuditoriaSha256).toBeDefined();
  });

  it("45. Fechamento Consolidado: apura resultado multi-empresa de TODAS as 4 empresas do grupo e homologa ata", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/fechamento-consolidado?competencia=2026-11",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.ok).toBe(true);
    expect(dados.empresas.length).toBe(4);
    expect(dados.consolidado.totalEliminacoesIntercompany).toBeGreaterThan(0);
    expect(dados.consolidado.saldoTotalDisponibilidadesBancarias).toBeGreaterThan(1000000);

    const respHomolog = await app.inject({
      method: "POST",
      url: "/api/admin/erp/fechamento-consolidado/homologar",
      payload: { competencia: "2026-11" },
    });
    expect(respHomolog.statusCode).toBe(200);
    const dadosHomolog = JSON.parse(respHomolog.body);
    expect(dadosHomolog.ok).toBe(true);
    expect(dadosHomolog.ataNumero).toContain("ATA-CONSOLIDA-KYTTO");
  });

  it("46. Inadimplência & PDD: analisa custo por negócio e recalcula matriz IFRS 9 / CPC 48", async () => {
    const app = await prepararApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/admin/erp/inadimplencia-pdd",
    });
    expect(resp.statusCode).toBe(200);
    const dados = JSON.parse(resp.body);
    expect(dados.ok).toBe(true);
    expect(dados.linhasNegocio.length).toBe(4);
    expect(dados.totaisGerais.custoFinanceiroMensalCdi).toBeGreaterThan(0);
    expect(dados.totaisGerais.pddAcumuladaIfrs9).toBeGreaterThan(0);

    const respRecalc = await app.inject({
      method: "POST",
      url: "/api/admin/erp/pdd/recalcular",
    });
    expect(respRecalc.statusCode).toBe(200);
    const dadosRecalc = JSON.parse(respRecalc.body);
    expect(dadosRecalc.ok).toBe(true);
    expect(dadosRecalc.lancamentoContabilProvisao).toBeDefined();
  });

  it("47. Cobrança Ativa & Renegociação: consulta réguas, dispara WhatsApp e formaliza acordo", async () => {
    const app = await prepararApp();
    const respReguas = await app.inject({
      method: "GET",
      url: "/api/admin/erp/cobranca/reguas",
    });
    expect(respReguas.statusCode).toBe(200);
    const dadosReguas = JSON.parse(respReguas.body);
    expect(dadosReguas.ok).toBe(true);
    expect(dadosReguas.reguas.length).toBeGreaterThanOrEqual(5);

    const respWpp = await app.inject({
      method: "POST",
      url: "/api/admin/erp/cobranca/disparar-whatsapp",
      payload: { cliente: "Carlos Eduardo Silveira", valor: 2450.0 },
    });
    expect(respWpp.statusCode).toBe(200);
    const dadosWpp = JSON.parse(respWpp.body);
    expect(dadosWpp.ok).toBe(true);
    expect(dadosWpp.pixCopiaCola).toContain("br.gov.bcb.pix");

    const respAcordo = await app.inject({
      method: "POST",
      url: "/api/admin/erp/cobranca/renegociar",
      payload: {
        tituloId: "tit-inad-01",
        cliente: "Marcos Vinicius Andrade",
        valorOriginal: 2850.0,
        opcao: "parcelado",
        parcelas: 3,
      },
    });
    expect(respAcordo.statusCode).toBe(200);
    const dadosAcordo = JSON.parse(respAcordo.body);
    expect(dadosAcordo.ok).toBe(true);
    expect(dadosAcordo.acordo.parcelas).toBe(3);
  });
});

describe("ERP protegido pela sessão da equipe", () => {
  it("nenhuma rota do ERP responde sem login e certificado digital exige administrador", async () => {
    const { registrarErpProtegido } = await import("./erp-rotas.ts");
    const app = Fastify();
    const sessoes: Record<string, { permissoes: string[] }> = {
      equipe: { permissoes: ["portal.gerenciar"] },
      admin: { permissoes: ["acesso.gerenciar"] },
    };
    await registrarErpProtegido(app, async (a) => sessoes[(a ?? "").replace("Bearer ", "")] ?? null);
    for (const [method, url] of [
      ["GET", "/api/erp/agro/fazendas"],
      ["GET", "/api/erp/holding/governanca"],
      ["POST", "/api/erp/fiscal/nfe/emitir"],
      ["POST", "/api/erp/fiscal/certificados/upload"],
      ["POST", "/api/admin/erp/comissoes/liquidar-pix"],
      ["POST", "/api/erp/fiscal/whatsapp/enviar-comprovante"],
    ] as const)
      expect((await app.inject({ method, url, payload: method === "POST" ? {} : undefined })).statusCode, url).toBe(
        401,
      );
    expect(
      (await app.inject({ url: "/api/erp/agro/fazendas", headers: { authorization: "Bearer equipe" } })).statusCode,
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/erp/fiscal/certificados/upload",
          headers: { authorization: "Bearer equipe" },
          payload: {},
        })
      ).statusCode,
    ).toBe(403);
    for (const url of [
      "/api/erp/fiscal/nfe/emitir",
      "/api/erp/balanca-romaneios/pesar",
      "/api/admin/erp/comissoes/liquidar-pix",
    ]) {
      const r = await app.inject({ method: "POST", url, headers: { authorization: "Bearer admin" }, payload: {} });
      expect(r.statusCode, url).toBe(501);
      expect(r.json().erro).not.toMatch(/sucesso|autorizada/i);
    }
    await app.close();
  });
});
