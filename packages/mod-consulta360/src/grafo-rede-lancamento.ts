/**
 * Motor Pericial de Grafo de Rede de Lançamento Imobiliário e Inteligência Comercial
 * Plataforma Casanova / Kytto Tecnologia
 * Mapeia a arquitetura relacional de empreendimentos imobiliários:
 * Incorporadora -> Construtora (Ultra) -> Imobiliária Master (Casanova) ->
 * Equipe de Corretores (CRECI) -> Quadras/Lotes -> Proponentes/Compradores ->
 * Correspondente Caixa -> Cartório de Registro de Imóveis (RI) -> Rede de Indicações (MGM)
 */

import { CONFIG_OFICIAL_KYTTO } from "./config-kytto.ts";
import type {
  ArestaGrafo360,
  EmpreendimentoLancamento,
  LoteUnidadeLancamento,
  NoGrafo360,
  RedeLancamentoGrafoCompleto,
} from "./tipos.ts";

export type { EmpreendimentoLancamento, LoteUnidadeLancamento, RedeLancamentoGrafoCompleto };

export class MotorGrafoRedeLancamento {
  /**
   * Constrói o Grafo Completo da Rede de Lançamento Imobiliário
   */
  public static construirGrafoReservaDoParque(): RedeLancamentoGrafoCompleto {
    const nos: NoGrafo360[] = [];
    const arestas: ArestaGrafo360[] = [];

    // 1. Nó Raiz: Empreendimento Lançamento
    nos.push({
      id: "no-emp-reserva-parque",
      label: "Residencial Reserva do Parque (Tangará da Serra)",
      tipo: "EMPREENDIMENTO",
      categoria: "IMOBILIARIO",
      subcategoria: "Loteamento Fechado de Alto Padrão",
      grauConexao: 12,
      scoreCentralidade: 0.98,
      corHex: "#1e3a8a",
      tamanhoRaio: 32,
      dadosCompletos: {
        vgvTotalReais: 68400000,
        totalLotes: 180,
        metragemPadraoM2: 450,
        infraestruturaCompleta: true,
        asfaltoCBUQ: true,
        redeAguaEsgotoSAMAE: true,
        energiaSubterraneaEnergisa: true,
        portariaGuarita24h: true,
        clubeSocialPiscinaQuadras: true,
        statusObras: "94% Concluído (Fase Final de Paisagismo e Entrega)",
      },
    });

    // 2. Nós Institucionais: Incorporadora, Construtora e Imobiliária Master
    nos.push({
      id: "no-inst-incorporadora",
      label: "Tangará Empreendimentos Imobiliários SPE Ltda",
      tipo: "INCORPORADORA",
      categoria: "INSTITUCIONAL",
      grauConexao: 6,
      scoreCentralidade: 0.88,
      corHex: "#0f766e",
      tamanhoRaio: 24,
      dadosCompletos: {
        cnpj: "38.910.421/0001-84",
        registroIncorporacao: "R-03 na Matrícula Mãe nº 41.280 (1º Ofício RI Tangará da Serra/MT)",
        aprovacaoMunicipal: "Decreto Municipal nº 142/2022 Prefeitura de Tangará da Serra",
        licencaAmbientalInstalacao: "LAI SEMA-MT nº 88.412/2022",
      },
    });

    nos.push({
      id: "no-inst-construtora-ultra",
      label: "Ultra Construtora & Engenharia Integrada",
      tipo: "CONSTRUTORA",
      categoria: "INSTITUCIONAL",
      grauConexao: 8,
      scoreCentralidade: 0.92,
      corHex: "#ea580c",
      tamanhoRaio: 26,
      dadosCompletos: {
        cnpj: "14.819.204/0001-30",
        artExecucaoObras: "ART CREA-MT nº 2022-0491823",
        cronogramaFisicoFinanceiro: "Rigorasamente em dia com auditoria Caixa",
        garantiaQuinquenal: "5 anos de garantia estrutural e pavimentação",
      },
    });

    nos.push({
      id: "no-inst-casanova",
      label: "Casa Nova Imóveis (Comercializadora Master)",
      tipo: "IMOBILIARIA_MASTER",
      categoria: "INSTITUCIONAL",
      grauConexao: 10,
      scoreCentralidade: 0.95,
      corHex: "#047857",
      tamanhoRaio: 28,
      dadosCompletos: {
        creciJ: "CRECI-MT J 6949",
        coordenadorGeral: "Lucas dos Passos (Corretor Especialista Lançamentos)",
        vendaExclusiva: true,
        plantaoVendasLocal: "Avenida Tancredo Neves esq. Rua 08 / Reserva do Parque",
      },
    });

    arestas.push({
      id: "aresta-emp-inc",
      origem: "no-inst-incorporadora",
      destino: "no-emp-reserva-parque",
      tipoRelacionamento: "INCORPOROU",
      pesoConexao: 1.0,
      rotuloCurto: "Incorporação Legal RI",
      direcionada: true,
      corHex: "#0f766e",
    });

    arestas.push({
      id: "aresta-emp-const",
      origem: "no-inst-construtora-ultra",
      destino: "no-emp-reserva-parque",
      tipoRelacionamento: "CONSTRUIU_INFRA",
      pesoConexao: 1.0,
      rotuloCurto: "Execução 94% Obras",
      direcionada: true,
      corHex: "#ea580c",
    });

    arestas.push({
      id: "aresta-emp-casanova",
      origem: "no-inst-casanova",
      destino: "no-emp-reserva-parque",
      tipoRelacionamento: "COMERCIALIZA_EXCLUSIVA",
      pesoConexao: 1.0,
      rotuloCurto: "Gestão Master Vendas",
      direcionada: true,
      corHex: "#047857",
    });

    // 3. Nó Institucional: Cartório de Registro de Imóveis (1º Ofício de Tangará da Serra)
    nos.push({
      id: "no-cartorio-1ri-tga",
      label: "Cartório do 1º Ofício de Tangará da Serra (RI)",
      tipo: "CARTORIO_RI",
      categoria: "REGISTRO_PUBLICO",
      grauConexao: 5,
      scoreCentralidade: 0.85,
      corHex: "#4338ca",
      tamanhoRaio: 22,
      dadosCompletos: {
        oficio: "1º Serviço Notarial e Registral de Tangará da Serra/MT",
        titular: "Dr. Maurício da Silva Valle",
        endereco: "Rua José Corsino, nº 356-W, Centro, Tangará da Serra/MT",
        matriculaMae: "41.280",
        patrimonioAfetacaoAverbado: "Sim (Lei nº 10.931/2004 — Blindagem Total dos Compradores)",
      },
    });

    arestas.push({
      id: "aresta-emp-cartorio",
      origem: "no-cartorio-1ri-tga",
      destino: "no-emp-reserva-parque",
      tipoRelacionamento: "REGISTRO_MATRICULA_MAE",
      pesoConexao: 1.0,
      rotuloCurto: "Matrícula 41.280 Registrada",
      direcionada: true,
      corHex: "#4338ca",
    });

    // 4. Nó Institucional: Correspondente Bancário Caixa Econômica Federal (Corban Caixa)
    nos.push({
      id: "no-corban-caixa-tga",
      label: "Caixa Econômica Federal (Agência 0612 Tangará / Corban)",
      tipo: "BANCO_FINANCIADOR",
      categoria: "MESA_CREDITO",
      grauConexao: 7,
      scoreCentralidade: 0.9,
      corHex: "#0284c7",
      tamanhoRaio: 24,
      dadosCompletos: {
        agencia: "0612 — Agência Tangará da Serra",
        linhasAtivas: [
          "Aquisição de Terreno + Construção Individual Caixa (SBPE)",
          "Financiamento Direto com Incorporadora em até 144 meses",
          "Uso de FGTS para amortização",
        ],
        taxaMediaEfetivaAa: 10.49,
        tempoMedioAprovacaoDias: 3,
      },
    });

    arestas.push({
      id: "aresta-casanova-caixa",
      origem: "no-inst-casanova",
      destino: "no-corban-caixa-tga",
      tipoRelacionamento: "CORRESPONDENTE_HOMOLOGADO",
      pesoConexao: 0.95,
      rotuloCurto: "Mesa Crédito Caixa Ágil",
      direcionada: false,
      corHex: "#0284c7",
    });

    // 5. Quadras Modelo e Lotes Amostrais (Quadra 01 e Quadra 08)
    const quadrasLotesExemplo: {
      quadra: string;
      lote: string;
      status: "DISPONIVEL" | "RESERVADO" | "VENDIDO_ESCRITURADO";
      valorReais: number;
      metragemM2: number;
    }[] = [
      { quadra: "08", lote: "14", status: "VENDIDO_ESCRITURADO", valorReais: 380000, metragemM2: 450 },
      { quadra: "08", lote: "15", status: "RESERVADO", valorReais: 380000, metragemM2: 450 },
      { quadra: "08", lote: "16", status: "DISPONIVEL", valorReais: 395000, metragemM2: 468 },
      { quadra: "01", lote: "05", status: "VENDIDO_ESCRITURADO", valorReais: 420000, metragemM2: 510 },
      { quadra: "01", lote: "06", status: "DISPONIVEL", valorReais: 430000, metragemM2: 520 },
      { quadra: "04", lote: "10", status: "DISPONIVEL", valorReais: 375000, metragemM2: 450 },
    ];

    for (const item of quadrasLotesExemplo) {
      const idNoLote = `no-lote-q${item.quadra}-l${item.lote}`;
      const corLote =
        item.status === "VENDIDO_ESCRITURADO" ? "#dc2626" : item.status === "RESERVADO" ? "#f59e0b" : "#16a34a";

      nos.push({
        id: idNoLote,
        label: `Lote ${item.lote}, Qd ${item.quadra} (${item.metragemM2}m²)`,
        tipo: "UNIDADE_LOTE",
        categoria: "PATRIMONIO_IMOBILIARIO",
        grauConexao: 3,
        scoreCentralidade: 0.65,
        corHex: corLote,
        tamanhoRaio: 16,
        dadosCompletos: {
          quadra: item.quadra,
          lote: item.lote,
          metragemM2: item.metragemM2,
          valorTabelaCentavos: item.valorReais * 100,
          status: item.status,
          matriculaIndividualizada: `R-04/${item.quadra}${item.lote}.192`,
          cndIptuTgaStatus: "REGULAR_QUITADO",
        },
      });

      arestas.push({
        id: `aresta-emp-${idNoLote}`,
        origem: "no-emp-reserva-parque",
        destino: idNoLote,
        tipoRelacionamento: "SUBDIVISAO_LOTEAMENTO",
        pesoConexao: 0.8,
        rotuloCurto: `Qd ${item.quadra} / Lt ${item.lote}`,
        direcionada: true,
        corHex: "#94a3b8",
      });
    }

    // 6. Proponente Comprador do Lote 14 Quadra 08
    const idComprador = "no-proponente-117879";
    nos.push({
      id: idComprador,
      label: "Proponente Homologado (Reserva do Parque)",
      tipo: "PROPONENTE_COMPRADOR",
      categoria: "CLIENTE_360",
      grauConexao: 4,
      scoreCentralidade: 0.8,
      corHex: "#7c3aed",
      tamanhoRaio: 20,
      dadosCompletos: {
        scoreCredito: 840,
        classificacaoRisco: "Diamante (Consistência 99.9%)",
        poderCompraImobiliarioReais: 935000,
        enquadramentoBancario: "Caixa SBPE / SAC (Aprovado)",
        domicilioAuditado: "Tangará da Serra / MT",
      },
    });

    arestas.push({
      id: "aresta-comprador-lote14",
      origem: idComprador,
      destino: "no-lote-q08-l14",
      tipoRelacionamento: "ADQUIRIU_ESCRITURADO",
      pesoConexao: 1.0,
      rotuloCurto: "Escritura Pública Notarial Lavrada",
      direcionada: true,
      corHex: "#7c3aed",
    });

    arestas.push({
      id: "aresta-comprador-caixa",
      origem: idComprador,
      destino: "no-corban-caixa-tga",
      tipoRelacionamento: "FINANCIAMENTO_APROVADO",
      pesoConexao: 0.9,
      rotuloCurto: "Carta de Crédito Aprovada",
      direcionada: true,
      corHex: "#0284c7",
    });

    // 7. Equipe de Corretores de Alta Performance (Casa Nova Imóveis)
    const corretores = [
      {
        id: "no-corretor-lucas",
        nome: "Lucas dos Passos (Especialista Lançamentos)",
        creci: "CRECI-MT 14.819-F",
        vendasCount: 14,
        vgvVendido: 5320000,
      },
      {
        id: "no-corretor-eliane",
        nome: "Eliane Souza (Consultora Alto Padrão)",
        creci: "CRECI-MT 11.204-F",
        vendasCount: 9,
        vgvVendido: 3420000,
      },
      {
        id: "no-corretor-marcos",
        nome: "Marcos Vinícius (Financiamento Caixa)",
        creci: "CRECI-MT 16.910-F",
        vendasCount: 7,
        vgvVendido: 2660000,
      },
    ];

    for (const c of corretores) {
      nos.push({
        id: c.id,
        label: c.nome,
        tipo: "CORRETOR_CRECI",
        categoria: "FORCA_VENDAS",
        grauConexao: 5,
        scoreCentralidade: 0.75,
        corHex: "#d97706",
        tamanhoRaio: 18,
        dadosCompletos: {
          creci: c.creci,
          vendasRealizadas: c.vendasCount,
          vgvVendidoReais: c.vgvVendido,
          avaliacaoMediaClientes: 4.98,
        },
      });

      arestas.push({
        id: `aresta-casanova-${c.id}`,
        origem: "no-inst-casanova",
        destino: c.id,
        tipoRelacionamento: "EQUIPE_COMERCIAL_MASTER",
        pesoConexao: 0.9,
        rotuloCurto: `VGV R$ ${(c.vgvVendido / 1000000).toFixed(1)}M`,
        direcionada: true,
        corHex: "#d97706",
      });
    }

    // Corretor Lucas intermediou a venda do Lote 14
    arestas.push({
      id: "aresta-lucas-venda-lote14",
      origem: "no-corretor-lucas",
      destino: "no-lote-q08-l14",
      tipoRelacionamento: "INTERMEDIOU_VENDA",
      pesoConexao: 1.0,
      rotuloCurto: "Atendimento & Fechamento",
      direcionada: true,
      corHex: "#d97706",
    });

    const empreendimentoInfo: EmpreendimentoLancamento = {
      id: "reserva-do-parque-tga",
      nome: "Residencial Reserva do Parque",
      tipo: "LOTEAMENTO_FECHADO",
      municipio: "Tangará da Serra",
      uf: "MT",
      incorporadora: {
        razaoSocial: "Tangará Empreendimentos Imobiliários SPE Ltda",
        cnpj: "38.910.421/0001-84",
      },
      construtora: {
        razaoSocial: "Ultra Construtora & Engenharia Integrada Ltda",
        cnpj: "14.819.204/0001-30",
      },
      imobiliariaComercializadora: {
        razaoSocial: "Casa Nova Imóveis & Consultoria Imobiliária Ltda",
        creciJ: "CRECI-MT J 6949",
        cnpj: "22.840.192/0001-44",
      },
      cartorioRegistroImoveis: "Cartório do 1º Ofício de Tangará da Serra/MT",
      numeroRegistroIncorporacaoRi: "R-03 na Matrícula nº 41.280",
      dataLancamento: "15/03/2023",
      previsaoEntrega: "Dezembro/2026",
      statusObraPercentual: 94.0,
      vgvTotalCentavos: 6840000000,
      totalUnidades: 180,
      unidadesVendidas: 142,
      unidadesReservadas: 18,
      unidadesDisponiveis: 20,
    };

    return {
      empreendimento: empreendimentoInfo,
      nos,
      arestas,
      metricasComerciais: {
        vgvTotalReais: 68400000,
        vgvVendidoReais: 53960000,
        vgvDisponivelReais: 14440000,
        percentualVendido: 78.88,
        velocidadeVendasVsoPercentual: 8.4,
        ticketMedioReais: 380000,
        scoreMedioCreditoCompradores: 812,
        totalCorretoresAtivos: 18,
        corretorTopPerformer: "Lucas dos Passos (14 unidades vendidas)",
        taxaAprovacaoBancariaCaixaPercentual: 96.5,
        redeIndicacoesFamiliaresCount: 24,
      },
      geradoEm: new Date().toISOString(),
    };
  }
}
