import { describe, expect, it } from "vitest";
import { AgenteCompradorAutonomo } from "./agente-comprador-autonomo.ts";
import { GeradorMinutasContratos } from "./gerador-minutas-contratos.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";

describe("Comprador Inteligente & Pedidos de Compra Autônomos", () => {
  const tenantId = "tenant-teste-nossacasa-01";
  const empresaId = "empresa-casanova-tga";

  it("salva, lista e atualiza o ciclo de vida de pedidos de compra", async () => {
    const pedido = await RepositorioPedidosCompra.salvar(tenantId, {
      tenantId,
      empresaId,
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã - Casa 12",
      fornecedorNome: "Mercado Livre Oficial",
      fornecedorDocumento: "03.007.331/0001-41",
      fornecedorTipo: "mercadolivre",
      reputacaoFornecedor: "MercadoLíder Platinum",
      itens: [
        {
          id: "item-01",
          sku: "CIM-CP2",
          descricao: "Cimento CP-II 50kg Votoran",
          categoria: "Estrutural",
          quantidade: 50,
          unidade: "saco",
          precoUnitarioCentavos: 3850,
          freteItemCentavos: 150,
          totalCentavos: 200000,
          lojaOrigem: "mercadolivre",
        },
      ],
      valorProdutosCentavos: 192500,
      valorFreteCentavos: 7500,
      descontoCentavos: 0,
      valorTotalCentavos: 200000,
      cepDestino: "78300000",
      prazoEntregaDias: 3,
      dataPrevisaoEntrega: "2026-11-15",
      condicaoPagamento: "boleto_faturado_28d",
      status: "emitido",
      alcada: {
        limiteAlcadaCentavos: 500000,
        aprovadoAutomaticamente: true,
        aprovadoPor: "Agente IA",
        dataAprovacao: new Date().toISOString(),
      },
    });

    expect(pedido.numero).toMatch(/^PC-\d{4}-\d{4}$/);
    expect(pedido.status).toBe("emitido");

    // Lista por obra
    const lista = await RepositorioPedidosCompra.listar(tenantId, { obraId: "obra-taruma-01" });
    expect(lista.length).toBeGreaterThanOrEqual(1);

    // Atualiza status para em_transito e depois entregue_obra
    const atualizado = await RepositorioPedidosCompra.atualizarStatus(tenantId, pedido.id, "em_transito");
    expect(atualizado?.status).toBe("em_transito");

    const entregue = await RepositorioPedidosCompra.atualizarStatus(tenantId, pedido.id, "entregue_obra");
    expect(entregue?.status).toBe("entregue_obra");
  });

  it("executa cotação autônoma multi-canal com TCO e frete real para Tangará da Serra", async () => {
    type EventoTipo = { tipo: string; dados: unknown };
    let eventoPublicado: EventoTipo | null = null;

    const resultado = await AgenteCompradorAutonomo.executarCotacao(
      tenantId,
      empresaId,
      {
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12",
        cepDestino: "78300000",
        itens: [
          {
            termo: "Cimento CP-II 50kg Votoran",
            quantidade: 60,
            unidade: "saco",
            categoria: "Estrutural",
          },
          {
            termo: "Cabo Flexível 2.5mm 750V",
            quantidade: 6,
            unidade: "rolo",
            categoria: "Elétrica",
          },
        ],
        limiteAlcadaAutoAprovacaoCentavos: 500000, // R$ 5.000,00
        priorizar: "tco",
      },
      async (tipo, _tId, dados) => {
        eventoPublicado = { tipo, dados };
      },
    );

    expect(resultado.cidadeUf).toBe("Tangará da Serra - MT");
    expect(resultado.itens.length).toBe(2);
    expect(resultado.economiaTotalCentavos).toBeGreaterThan(0);
    expect(resultado.pedidoCriado).toBeDefined();
    expect(resultado.pedidoCriado.numero).toMatch(/^PC-\d{4}-\d{4}$/);
    expect(resultado.parecerIa).toContain("Comprador Inteligente analisou");
    expect(resultado.recomendacoes.length).toBeGreaterThanOrEqual(2);

    // Verifica se publicou evento de integração interno (preferência do usuário)
    const ev = eventoPublicado as EventoTipo | null;
    expect(ev).not.toBeNull();
    expect(ev?.tipo).toBe("construtora.compras.pedido_emitido");
  });
});

describe("Central de Minutas & Contratos em Minutos com Auditoria IA", () => {
  const tenantId = "tenant-teste-nossacasa-02";

  it("gera contrato de compra e venda de lote em Tangará da Serra com parecer IA", async () => {
    type EventoTipo = { tipo: string; dados: unknown };
    let eventoContrato: EventoTipo | null = null;

    const minuta = await GeradorMinutasContratos.gerarMinuta(
      tenantId,
      {
        tipo: "compra_venda_imovel",
        obraNome: "Residencial Tarumã - Casa 12",
        imovelDescricao: "Lote 12 da Quadra 04, Loteamento Tarumã, Tangará da Serra - MT",
        partes: {
          contratante: {
            nome: "Pessoa <img src=x onerror=alert(1)>",
            documento: "111.222.333-44",
            rg: "12.345.678 SSP-MT",
            estadoCivil: "Casado",
            profissao: "Comerciante",
            endereco: "Av. Tancredo Neves, 100, Tangará da Serra - MT",
          },
          contratada: {
            nome: "CASA NOVA EMPREENDIMENTOS & CONSTRUTORA LTDA",
            documento: "12.345.678/0001-90",
            representante: "Rodrigo Gonçalves",
            cargo: "Diretor Executivo",
            creciCrea: "CRECI-MT J 6949",
            endereco: "Av. Brasil, Tangará da Serra - MT",
          },
        },
        valores: {
          valorTotalCentavos: 35000000, // R$ 350.000,00
          sinalEntradaCentavos: 5000000,
          saldoFinanciamentoCentavos: 30000000,
          quantidadeParcelas: 1,
          valorParcelaCentavos: 30000000,
          condicaoPagamento: "Financiamento Habitacional Caixa",
        },
        prazos: {
          prazoExecucaoDias: 120,
          indiceReajuste: "INCC-DI / FGV",
        },
        cidadeComarca: "Tangará da Serra - MT",
      },
      async (tipo, _tId, dados) => {
        eventoContrato = { tipo, dados };
      },
    );

    expect(minuta.numeroContrato).toMatch(/^CTR-\d{4}-\d{4}$/);
    expect(minuta.clausulas.length).toBeGreaterThanOrEqual(4);
    expect(minuta.conteudoHtml).toContain("CASA NOVA · PLATAFORMA DE GESTÃO");
    expect(minuta.conteudoHtml).toContain("Tangará da Serra - MT");
    expect(minuta.conteudoHtml).toContain("Pessoa &lt;img src=x onerror=alert(1)&gt;");
    expect(minuta.conteudoHtml).not.toContain("<img");
    expect(minuta.conteudoHtml).toContain("Minuta de demonstração");
    expect(minuta.conteudoHtml).not.toContain("SHA-256:");

    expect(minuta.parecerIa.aprovadoSegurancaJuridica).toBe(true);
    expect(minuta.parecerIa.scoreConformidade).toBeGreaterThanOrEqual(95);

    const evCtr = eventoContrato as EventoTipo | null;
    expect(evCtr).not.toBeNull();
    expect(evCtr?.tipo).toBe("construtora.contratos.minuta_gerada");
  });

  it("gera contrato de construção civil e empreitada com garantia legal de 5 anos (Art. 618 CC)", async () => {
    const minuta = await GeradorMinutasContratos.gerarMinuta(tenantId, {
      tipo: "construcao_empreitada",
      obraNome: "Jardim São Paulo - Casa 08",
      partes: {
        contratante: {
          nome: "Mariana Souza e Silva",
          documento: "222.333.444-55",
          rg: "98.765.432 SSP-MT",
          estadoCivil: "Solteira",
          profissao: "Arquiteta",
          endereco: "Rua 26, Tangará da Serra - MT",
        },
        contratada: {
          nome: "CASA NOVA CONSTRUTORA LTDA",
          documento: "12.345.678/0001-90",
          representante: "Rodrigo Gonçalves",
          cargo: "Diretor",
          creciCrea: "CREA-MT 12345",
          endereco: "Tangará da Serra - MT",
        },
      },
      valores: {
        valorTotalCentavos: 28000000,
        sinalEntradaCentavos: 3000000,
        saldoFinanciamentoCentavos: 25000000,
        quantidadeParcelas: 1,
        valorParcelaCentavos: 25000000,
        condicaoPagamento: "Medições quinzenais com retenção técnica de 5%",
      },
      prazos: {
        prazoExecucaoDias: 180,
        indiceReajuste: "INCC-DI",
      },
      cidadeComarca: "Tangará da Serra - MT",
    });

    // Verifica presença da cláusula essencial de garantia de 5 anos do Código Civil
    const temArt618 = minuta.clausulas.some((c) => c.conteudo.includes("618"));
    expect(temArt618).toBe(true);
  });
});
