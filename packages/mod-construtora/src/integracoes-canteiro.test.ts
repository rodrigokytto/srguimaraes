import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { CompradorSemiAutonomoNacional } from "./comprador-semi-autonomo.ts";
import { ServicoIntegracoesConstrutora } from "./integracoes-canteiro.ts";
import { RepositorioListaMateriais } from "./lista-materiais.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

describe("Integrações Sistêmicas da Construtora & Sincronização por Evento Interno", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoIntegracoesConstrutora.configurar(repo, barramento);
    ServicoSincronizacaoEventosInternos.configurar(repo, barramento);
    RepositorioPedidosCompra.configurarRepositorio(repo);
    RepositorioRequisicoesCompra.configurarRepositorio(repo);
  });

  it("deve listar o status ativo das 20 integrações de canteiro e ecossistema da Construtora", async () => {
    const lista = await ServicoIntegracoesConstrutora.obterStatusIntegracoes(tenantId);

    expect(lista).toHaveLength(40);
    const ids = lista.map((i) => i.id);
    expect(ids).toContain("int-sefaz-mt");
    expect(ids).toContain("int-crea-mt");
    expect(ids).toContain("int-inmet-clima");
    expect(ids).toContain("int-laudos-fck");
    expect(ids).toContain("int-nossagente-sst");
    expect(ids).toContain("int-ultra-almoxarifado");
    expect(ids).toContain("int-ultra-logistica");
    expect(ids).toContain("int-ultra-operacoes");
    expect(ids).toContain("int-ultra-estoque");
    expect(ids).toContain("int-nossagente-engenharia");
    expect(ids).toContain("int-nossagente-aprovacoes");
    expect(ids).toContain("int-nossagente-biometria");
    expect(ids).toContain("int-receita-federal");
    expect(ids).toContain("int-reforma-tributaria");
    expect(ids).toContain("int-abnt-normas");
    expect(ids).toContain("int-iot-cameras");
    expect(ids).toContain("int-sinapi-mt");
    expect(ids).toContain("int-sicro-mt");
    expect(ids).toContain("int-cub-incc");
    expect(ids).toContain("int-marketplaces-industria");
    expect(ids).toContain("int-ultra-balanca");
    expect(ids).toContain("int-ultra-manutencao");
    expect(ids).toContain("int-ultra-locacao");
    expect(ids).toContain("int-nossagente-folha");
    expect(ids).toContain("int-nossagente-polivalencia");
    expect(ids).toContain("int-caixa-pls");
    expect(ids).toContain("int-pmts-alvara");
    expect(ids).toContain("int-pbqph-qualidade");
    expect(ids).toContain("int-conaz-quintoandar");
    expect(ids).toContain("int-sienge-compras");
    expect(ids).toContain("int-mercado-eletronico");
    expect(ids).toContain("int-gerdau-b2b");
    expect(ids).toContain("int-votorantim-vc");
    expect(ids).toContain("int-obramax-b2b");
    expect(ids).toContain("int-fretebras-cargax");
    expect(ids).toContain("int-antt-frete-minimo");
    expect(ids).toContain("int-orse-se");
    expect(ids).toContain("int-fde-emop");
    expect(ids).toContain("int-sinfra-mt-obras");
    expect(ids).toContain("int-bcb-incc-commodities");

    for (const item of lista) {
      expect(item.latenciaMs).toBeGreaterThan(0);
      expect(item.itensTrafegadosTotal).toBeGreaterThan(0);
      expect(item.taxaConformidadePct).toBeGreaterThanOrEqual(95);
      expect(["ativa", "sincronizada"]).toContain(item.estado);
    }
  });

  it("deve consultar telemetria climática INMET Tangará da Serra e calcular praticabilidade", () => {
    const clima = ServicoIntegracoesConstrutora.obterTelemetriaClimatica("Tangará da Serra", "MT");

    expect(clima.estacaoId).toBe("A921-TGA");
    expect(clima.municipio).toBe("Tangará da Serra");
    expect(clima.uf).toBe("MT");
    expect(clima.temperaturaCelsius).toBeGreaterThan(0);
    expect(clima.umidadeRelativaPct).toBeGreaterThan(0);
    expect(clima.praticabilidadeObra.concretagemLiberada).toBe(true);
    expect(clima.praticabilidadeObra.justificativaTecnica).toContain("ABNT");
  });

  it("deve registrar laudo FCK ABNT NBR 5739 e despachar evento interno para Nossa Gente e Ultra", async () => {
    const laudo = await ServicoIntegracoesConstrutora.registrarLaudoFck(tenantId, {
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã - Casa 14",
      elementoEstrutural: "Vigas e Pilares do Pavimento Térreo",
      notaFiscalConcreto: "NF-8921",
      usinaFornecedora: "Polimix Concreto Tangará MT",
      traçoConcreto: "FCK 25 MPa - Brita 1 - Slump 12±2",
      fckProjetoMpa: 25,
      slumpTestMedidoCm: 12.5,
      slumpTestEspecificadoCm: "12 +/- 2 cm",
      dataMoldagem: "2026-11-20",
      fck7diasMpa: 19.8,
      fck14diasMpa: 23.2,
      fck28diasMpa: 28.4,
      responsavelTecnicoCrea: "CREA-MT 145920-D",
    });

    expect(laudo.id).toBeDefined();
    expect(laudo.statusLaudo).toBe("aprovado");
    expect(laudo.sha256Laudo).toHaveLength(64);
    expect(laudo.ensaiosRompimento).toHaveLength(3);

    // Conferir se o evento foi despachado no barramento interno
    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    const evLaudo = eventos.find((e) => e.tipo === "construtora.qualidade.laudo_rompimento_emitido");
    expect(evLaudo).toBeDefined();
    expect(evLaudo?.origem).toBe("nossaguimaraes_construtora");
    expect(evLaudo?.destino).toBe("todos");
  });

  it("deve processar entrada de NF-e Ultra com Three-Way Match e sincronizar com canteiro", async () => {
    const entrada = await ServicoIntegracoesConstrutora.registrarEntradaNfeUltra(tenantId, {
      chaveNfeSefaz: "51261104252011000110550010000458921000458921",
      numeroNfe: "45892",
      fornecedorNome: "Gerdau Aços Brasil S/A",
      fornecedorCnpj: "04.252.011/0001-10",
      pedidoCompraId: "ped-comp-01",
      pedidoCompraNumero: "PC-2026-089",
      obraId: "obra-taruma-01",
      dataEmissao: "2026-11-22",
      valorTotalCentavos: 1850000,
      itens: [
        {
          sku: "ACO-CA50-10",
          descricao: "Aço CA-50 10.0mm Barra 12m",
          quantidadePedido: 100,
          quantidadeNfe: 100,
          quantidadeEntregue: 100,
          unidade: "BR",
        },
      ],
      conferidoPorColaboradorNossaGente: "Marcos Vinícius (Encarregado de Obra)",
    });

    expect(entrada.id).toBeDefined();
    expect(entrada.protocoloUltra).toContain("ULTRA-REC-");
    expect(entrada.threeWayMatch.conferidoComPedido).toBe(true);
    expect(entrada.threeWayMatch.divergenciaEncontrada).toBe(false);

    // Evento ultra.canteiro.conferencia_concluida gerado
    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    const evUltra = eventos.find((e) => e.tipo === "ultra.canteiro.conferencia_concluida");
    expect(evUltra).toBeDefined();
    expect(evUltra?.origem).toBe("ultra_operacoes");
  });

  it("deve executar sonda funcional com sucesso medindo latência real e confirmando handshake", async () => {
    const res = await ServicoIntegracoesConstrutora.executarSonda(tenantId, "int-inmet-clima");

    expect(res.ok).toBe(true);
    expect(res.latenciaMs).toBeGreaterThan(0);
    expect(res.mensagem).toContain("Estação Meteorológica");
    expect(res.timestamp).toBeDefined();
  });

  it("deve listar laudos FCK e entradas NF-e Ultra persistidos", async () => {
    const laudos = await ServicoIntegracoesConstrutora.listarLaudosFck(tenantId);
    expect(laudos.length).toBeGreaterThanOrEqual(3);
    expect(laudos[0]?.elementoEstrutural).toBeDefined();

    const entradas = await ServicoIntegracoesConstrutora.listarEntradasNfeUltra(tenantId);
    expect(entradas.length).toBeGreaterThanOrEqual(3);
    expect(entradas[0]?.threeWayMatch.conferidoComPedido).toBe(true);
  });

  it("deve executar todas as 20 sondas simultaneamente com sucesso", async () => {
    const mapa = await ServicoIntegracoesConstrutora.executarTodasSondas(tenantId);
    expect(Object.keys(mapa)).toHaveLength(40);
    expect(mapa["int-ultra-almoxarifado"]?.ok).toBe(true);
    expect(mapa["int-sefaz-mt"]?.ok).toBe(true);
  });

  it("Comprador Semi-Autônomo auto-aprovado dispara eventos internos para Ultra e Nossa Gente", async () => {
    const res = await CompradorSemiAutonomoNacional.executar(tenantId, "emp-01", {
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã Casa 10",
      ufDestino: "MT",
      cidadeDestino: "Tangará da Serra",
      cepDestino: "78300000",
      limiteAlcadaAutoAprovacaoCentavos: 500000, // R$ 5.000 (valor maior que os itens para garantir auto-aprovação)
      itens: [
        {
          codigo: "SINAPI-00001001",
          termo: "CIMENTO PORTLAND CP II-E-32 SACO 50 KG",
          categoria: "02. Infraestrutura & Fundações",
          unidade: "saco",
          prioridade: "alta",
          quantidade: 10,
        },
      ],
    });

    expect(res.pedidoCriado.status).toBe("emitido");
    expect(res.pedidoCriado.alcada?.aprovadoAutomaticamente).toBe(true);

    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    const evRequisicaoAprovada = eventos.find((e) => e.tipo === "construtora.compras.requisicao_aprovada");
    expect(evRequisicaoAprovada).toBeDefined();
    expect(evRequisicaoAprovada?.origem).toBe("nossaguimaraes_construtora");
    expect(evRequisicaoAprovada?.destino).toBe("ultra_operacoes");

    const evAprovacaoConcluida = eventos.find((e) => e.tipo === "nossagente.gestor.aprovacao_concluida");
    expect(evAprovacaoConcluida).toBeDefined();
    expect(evAprovacaoConcluida?.destino).toBe("nossagente_rh");
  });

  it("salvar Lista de Materiais (BOM) dispara evento interno construtora.bom.calculada para o Ultra", async () => {
    const lista = await RepositorioListaMateriais.gerarPorTipologia(tenantId, "emp-01", {
      obraId: "obra-taruma-02",
      obraNome: "Residencial Tarumã Casa 15",
      tipologia: "casa_padrao_medio",
      areaConstruidaM2: 120,
      ufObra: "MT",
      cidadeObra: "Tangará da Serra",
    });

    expect(lista.id).toBeDefined();

    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    const evBom = eventos.find((e) => e.tipo === "construtora.bom.calculada");
    expect(evBom).toBeDefined();
    expect(evBom?.origem).toBe("nossaguimaraes_construtora");
    expect(evBom?.destino).toBe("ultra_operacoes");
    expect(evBom?.payload.obraId).toBe("obra-taruma-02");
  });
});
