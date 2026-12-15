import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasMateriaisEReforma } from "./construtora-materiais-e-reforma-rotas.ts";

describe("Integração Completa: Catálogo de Materiais e Reforma Tributária RTC (Receita Federal)", () => {
  const app = Fastify();
  registrarRotasMateriaisEReforma(app);

  it("1. Deve retornar status da integração ativa com SINAPI, CUB 27 UFs e Receita Federal", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/materiais/integracao/status",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe("online");
    expect(body.integracaoOperacional).toBe(true);
    expect(body.totalItensCarregados).toBeGreaterThanOrEqual(18000);
    expect(body.fontesAtivas.length).toBe(4);
    expect(body.fontesAtivas.some((f: any) => f.nome.includes("Receita Federal"))).toBe(true);
  });

  it("2. Deve listar materiais com busca paginada e filtros da carga completa", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/materiais?limite=10&pagina=1&uf=MT",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.itens.length).toBe(10);
    expect(body.total).toBeGreaterThanOrEqual(18000);
    expect(body.ufConsultada).toBe("MT");
    expect(body.integracaoStatus).toBe("online");
  });

  it("3. Deve cadastrar e persistir novo material no catálogo da construtora", async () => {
    const novo = {
      codigo: "GUIM-TESTE-999",
      descricao: "VIGA METALICA DE TESTE I-BEAM 200MM",
      categoria: "Estrutural e Aço",
      unidade: "M",
      precoReferenciaCentavos: 18500,
      ncm: "7308.90.10",
      cest: "10.058.00",
      sujeitoIcmsSt: true,
      marcaSugerida: "Gerdau",
    };
    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/materiais",
      payload: novo,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.material.codigo).toBe("GUIM-TESTE-999");
  });

  it("4. Deve consultar repositórios oficiais git da Receita Federal e Portaria Cotec 342/2026", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/reforma-tributaria/repositorios-oficiais",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.orgao).toContain("Receita Federal");
    expect(body.repositoriosGitOficiais.length).toBe(3);
    expect(body.repositoriosGitOficiais[0].url).toBe(
      "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular",
    );
  });

  it("5. Deve calcular tributos de item via Calculadora RTC Oficial RFB com arredondamento Half-Even", async () => {
    const payload = {
      item: {
        numeroItem: 1,
        descricao: "Cimento CP II-E-32 sc 50kg",
        valorItem: 100.0,
      },
      ano: 2026,
      modoTeste2026: true,
    };
    const res = await app.inject({
      method: "POST",
      url: "/api/reforma-tributaria/calcular-item",
      payload,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.resultado.baseCalculo).toBe(100.0);
    expect(body.resultado.valorDevidoCbs).toBe(0.9); // 0,9% de teste 2026
    expect(body.resultado.valorDevidoIbsTotal).toBe(0.1); // 0,1% de teste 2026
    expect(body.resultado.totalTributosRtc).toBe(1.0);
  });

  it("6. Deve processar operação com Split Payment da Receita Federal / Comitê Gestor IBS", async () => {
    const payload = {
      itens: [
        {
          numeroItem: 1,
          descricao: "Aço CA-50 10mm Barra 12m",
          valorItem: 1000.0,
        },
      ],
      ano: 2026,
      modoTeste2026: true,
    };
    const res = await app.inject({
      method: "POST",
      url: "/api/reforma-tributaria/processar-operacao",
      payload,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.totais.splitPayment.retencaoTotalFisco).toBe(10.0);
    expect(body.totais.splitPayment.valorLiquidoFornecedor).toBe(990.0);
  });

  it("7. Deve apurar créditos da Construção Civil na compra de materiais (Art. 295 LC 214/2025)", async () => {
    const payload = {
      valorReceitaVendaImovel: 500000.0,
      materiaisAdquiridos: [
        { descricao: "Aço e Concreto Usinado", valorAquisicao: 150000.0 },
        { descricao: "Acabamentos e Porcelanatos", valorAquisicao: 50000.0 },
      ],
      modoTeste2026: true,
    };
    const res = await app.inject({
      method: "POST",
      url: "/api/reforma-tributaria/apurar-creditos-materiais",
      payload,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.artigoLegal).toContain("Artigo 295");
    expect(body.totalInsumosAquisicao).toBe(200000.0);
    expect(body.creditosGeradosNaAquisicao.totalCreditosApropriados).toBe(2000.0); // 1% de 200k
    expect(body.saldoLiquidoAPagarAposCompensacao.tributoLiquidoFinalDevido).toBe(3000.0); // 5000 - 2000
  });

  it("8. Deve gerar espelho DANFSe Oficial com destaque CBS/IBS e chave Módulo 11", async () => {
    const payload = {
      valorServico: 10000.0,
      discriminacao: "Serviço de Execução de Estrutura de Concreto Armado",
      tomadorNome: "Condomínio Residencial Tangará",
      tomadorDocumento: "12.345.678/0001-90",
    };
    const res = await app.inject({
      method: "POST",
      url: "/api/reforma-tributaria/gerar-danfse-rtc",
      payload,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.danfse.chaveAcessoDanfse.length).toBeGreaterThan(40);
    expect(body.danfse.tributacaoIbsCbs.valorCbs).toBe(90.0);
    expect(body.danfse.splitPayment.retencaoTotal).toBe(100.0);
  });

  it("9. Deve retornar catalogo oficial de CST RTC com 16 situacoes tributarias da RFB", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/reforma-tributaria/cst-catalogo",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.totalCsts).toBe(16);
    expect(body.csts.some((c: any) => c.codigo === "820")).toBe(true);
  });

  it("10. Deve retornar catalogo oficial de cClassTrib da Receita Federal", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/reforma-tributaria/classtrib-catalogo",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.totalClasses).toBeGreaterThan(0);
    expect(body.classes.some((cl: any) => cl.codigo === "820001")).toBe(true);
  });

  it("11. Deve retornar as 34 redes e fornecedores homologados na rota de cotação multi-locais", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/cotacao-multi-locais/redes",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.totalRedes).toBe(34);
    expect(body.categorias.marketplaces).toBe(13);
    expect(body.categorias.fabricantesDiretos).toBe(9);
    expect(body.categorias.regionaisMatoGrosso).toBe(9);
    expect(body.categorias.basesGovernamentais).toBe(3);
    expect(body.coberturaLogistica.poloPrincipal).toContain("Tangará da Serra");
  });

  it("12. Deve emitir e salvar uma Ordem de Compra oficial a partir da cotação", async () => {
    const payload = {
      fornecedor: {
        id: "loc-reg-todimo",
        codigo: "TODIMO_MATERIAIS_MT",
        nome: "Todimo Materiais de Construção (Rede MT)",
        categoria: "regional_mt",
        ufOrigem: "MT",
        cidadeOrigem: "Tangará da Serra - MT",
        tipoFrete: "CIF" as const,
        condicaoPagamento: "Faturamento 28 dias",
        slaDias: 1,
      },
      obraDestino: {
        nome: "Edifício Residencial Guimarães Imperial",
        cidade: "Tangará da Serra",
        uf: "MT",
        enderecoCanteiro: "Rua Antônio Hortolani, 450 - Centro",
        responsavelRecebimento: "Engº Lucas Guimarães",
        contatoCanteiro: "(65) 99988-1122",
      },
      itens: [
        {
          codigo: "SINAPI-1111",
          descricao: "Cimento Portland CP II-Z-32 saco 50kg",
          categoria: "Cimento e Cal",
          unidade: "sc 50kg",
          quantidade: 200,
          precoUnitarioCentavos: 3690,
          subtotalCentavos: 738000,
        },
      ],
      totais: {
        totalItensCentavos: 738000,
        totalFreteCentavos: 0,
        totalDifalCentavos: 0,
        totalGeralCentavos: 738000,
        creditoTotalRtcCentavos: 7380, // Art. 295 LC 214/2025
        custoLiquidoAposCreditosCentavos: 730620,
        savingVsSinapiCentavos: 40000,
        savingVsSinapiPct: 5.1,
      },
    };

    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/cotacao-multi-locais/pedidos",
      payload,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.sucesso).toBe(true);
    expect(body.pedido.numeroOc).toMatch(/^OC-2026-/);
    expect(body.pedido.status).toBe("emitido");
    expect(body.pedido.itens[0].creditoCbsCentavos).toBeGreaterThan(0);
    expect(body.pedido.itens[0].creditoIbsCentavos).toBeGreaterThan(0);

    // Listar pedidos e verificar persistência
    const resLista = await app.inject({
      method: "GET",
      url: "/api/construtora/cotacao-multi-locais/pedidos",
    });
    expect(resLista.statusCode).toBe(200);
    const bodyLista = resLista.json();
    expect(bodyLista.total).toBeGreaterThanOrEqual(1);
    expect(bodyLista.pedidos.some((p: any) => p.numeroOc === body.pedido.numeroOc)).toBe(true);

    // Atualizar status
    const resPatch = await app.inject({
      method: "PATCH",
      url: `/api/construtora/cotacao-multi-locais/pedidos/${body.pedido.id}/status`,
      payload: {
        status: "confirmado_fornecedor",
        observacaoStatus: "Fornecedor confirmou entrega para 24h em Tangará da Serra.",
      },
    });
    expect(resPatch.statusCode).toBe(200);
    expect(resPatch.json().pedido.status).toBe("confirmado_fornecedor");
  });
});
