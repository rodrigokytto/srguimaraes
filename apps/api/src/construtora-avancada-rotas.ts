import {
  auditarMinutaContratual,
  avaliarConformidadeFvs,
  calcularAvancoGlobalObra,
  calcularBdi,
  calcularLinhaBalanco,
  gerarPlanoVendaPlanta,
  processarArquivoIfcTexto,
  processarSaidaMaterialAlmoxarifado,
  processarSincronizacaoAppCampo,
  verificarAlertasRessuprimento,
} from "@plataforma/mod-construtora";
import { calcularApuracaoRet, calcularIssqnConstrucaoMt } from "@plataforma/mod-fiscal";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export async function registrarConstrutoraAvancadaRotas(
  app: FastifyInstance,
  obterSessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>,
) {
  // Middleware de autorização para equipe da construtora
  const exigirAutenticacao = async (req: FastifyRequest, reply: FastifyReply) => {
    const sessao = await obterSessao(req);
    if (!sessao) {
      reply.status(401).send({ ok: false, erro: "Autenticação obrigatória para acesso à Construtora." });
      return null;
    }
    return sessao;
  };

  // --------------------------------------------------------------------------
  // 1. LINHA DE BALANÇO (LINE OF BALANCE - OBRAS REPETITIVAS)
  // --------------------------------------------------------------------------
  app.get("/api/construtora/linha-balanco/modelo-tangara", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const dataInicio = new Date();
    dataInicio.setHours(8, 0, 0, 0);

    const unidades = Array.from({ length: 20 }, (_, idx) => ({
      id: `casa-${String(idx + 1).padStart(2, "0")}`,
      nome: `Casa ${String(idx + 1).padStart(2, "0")}`,
      sequencia: idx + 1,
      setorOuQuadra: `Quadra ${String.fromCharCode(65 + Math.floor(idx / 5))}`,
    }));

    const atividades = [
      {
        id: "atv-01-fundacao",
        nome: "01. Fundação & Baldrame Impermeabilizado",
        cor: "#3b82f6",
        duracaoDiasPorUnidade: 2,
        tamanhoEquipe: 4,
        ritmoUnidadesPorSemana: 2.5,
        bufferDias: 0,
      },
      {
        id: "atv-02-alvenaria",
        nome: "02. Alvenaria Estrutural & Vergas",
        cor: "#10b981",
        duracaoDiasPorUnidade: 3,
        tamanhoEquipe: 5,
        ritmoUnidadesPorSemana: 1.7,
        bufferDias: 1,
        predecessoraId: "atv-01-fundacao",
      },
      {
        id: "atv-03-cobertura",
        nome: "03. Estrutura Metálica & Telhamento Termoacústico",
        cor: "#f59e0b",
        duracaoDiasPorUnidade: 2,
        tamanhoEquipe: 3,
        ritmoUnidadesPorSemana: 2.5,
        bufferDias: 1,
        predecessoraId: "atv-02-alvenaria",
      },
      {
        id: "atv-04-instalacoes",
        nome: "04. Instalações Hidrossanitárias & Elétricas",
        cor: "#8b5cf6",
        duracaoDiasPorUnidade: 2,
        tamanhoEquipe: 3,
        ritmoUnidadesPorSemana: 2.5,
        bufferDias: 0,
        predecessoraId: "atv-03-cobertura",
      },
      {
        id: "atv-05-revestimento",
        nome: "05. Contrapiso, Reboco & Revestimento Cerâmico",
        cor: "#ec4899",
        duracaoDiasPorUnidade: 3,
        tamanhoEquipe: 4,
        ritmoUnidadesPorSemana: 1.7,
        bufferDias: 1,
        predecessoraId: "atv-04-instalacoes",
      },
      {
        id: "atv-06-acabamento",
        nome: "06. Pintura Acrílica, Esquadrias & Vistoria Final",
        cor: "#06b6d4",
        duracaoDiasPorUnidade: 2,
        tamanhoEquipe: 3,
        ritmoUnidadesPorSemana: 2.5,
        bufferDias: 1,
        predecessoraId: "atv-05-revestimento",
      },
    ];

    const resultado = calcularLinhaBalanco({
      obraId: "obra-palmeiras-20c",
      nomeObra: "Residencial Parque das Palmeiras (20 Casas Padrão MCMV)",
      unidades,
      atividades,
      dataInicio,
    });

    return reply.send({
      ok: true,
      modelo: "Residencial Parque das Palmeiras - Tangará da Serra/MT",
      unidadesTotal: unidades.length,
      cronogramaLinhaBalanco: resultado,
    });
  });

  app.post("/api/construtora/linha-balanco/calcular", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const bodySchema = z.object({
      obraId: z.string().default("obra-custom"),
      nomeObra: z.string().min(2),
      unidades: z.array(
        z.object({
          id: z.string(),
          nome: z.string(),
          sequencia: z.number().int().positive(),
          setorOuQuadra: z.string().optional(),
        }),
      ),
      atividades: z.array(
        z.object({
          id: z.string(),
          nome: z.string(),
          cor: z.string().default("#3b82f6"),
          duracaoDiasPorUnidade: z.number().positive(),
          tamanhoEquipe: z.number().positive().default(4),
          ritmoUnidadesPorSemana: z.number().positive().default(2),
          bufferDias: z.number().nonnegative().default(1),
          predecessoraId: z.string().optional(),
        }),
      ),
      dataInicioObraIso: z.string().optional(),
    });

    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Payload inválido para cálculo da Linha de Balanço", detalhes: parsed.error.issues });
    }

    const dataInicio = parsed.data.dataInicioObraIso ? new Date(parsed.data.dataInicioObraIso) : new Date();
    const resultado = calcularLinhaBalanco({
      obraId: parsed.data.obraId,
      nomeObra: parsed.data.nomeObra,
      unidades: parsed.data.unidades,
      atividades: parsed.data.atividades,
      dataInicio,
    });

    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 2. ALMOXARIFADO E ESTOQUE POR OBRA (KARDEX & CUSTO MÉDIO PONDERADO)
  // --------------------------------------------------------------------------
  const ESTOQUE_CANTEIRO_MEMORIA = new Map<string, any[]>([
    [
      "obra-taruma-prime",
      [
        {
          id: "mat-01",
          obraId: "obra-taruma-prime",
          codigoMaterial: "SINAPI-1379",
          descricao: "Cimento Portland Composto CP II-Z-32 (Saco 50 kg)",
          unidadeMedida: "SC",
          categoria: "cimento_agregados",
          saldoFisico: 420,
          saldoDisponivel: 340,
          saldoReservado: 80,
          estoqueMinimoAlerta: 100,
          loteMinimoCompra: 200,
          custoMedioUnitarioCentavos: 3850,
          localizacaoFisica: "Galpão A / Palete 04",
          loteFabricacao: "LOT-CP2-2026-088",
          dataEntradaLote: new Date().toISOString(),
          ultimaMovimentacao: new Date().toISOString(),
        },
        {
          id: "mat-02",
          obraId: "obra-taruma-prime",
          codigoMaterial: "SINAPI-0034",
          descricao: 'Aço CA-50 Barra Reta Ø 10.0 mm (3/8") 12m',
          unidadeMedida: "BR",
          categoria: "aco_armacao",
          saldoFisico: 180,
          saldoDisponivel: 120,
          saldoReservado: 60,
          estoqueMinimoAlerta: 50,
          loteMinimoCompra: 100,
          custoMedioUnitarioCentavos: 4420,
          localizacaoFisica: "Pátio Coberto / Baia Ferro 1",
          loteFabricacao: "GERDAU-2026-F10",
          dataEntradaLote: new Date().toISOString(),
          ultimaMovimentacao: new Date().toISOString(),
        },
        {
          id: "mat-03",
          obraId: "obra-taruma-prime",
          codigoMaterial: "SINAPI-7271",
          descricao: "Tijolo Cerâmico Furado 9x19x19 cm (Milheiro)",
          unidadeMedida: "MIL",
          categoria: "alvenaria_tijolos",
          saldoFisico: 28,
          saldoDisponivel: 13,
          saldoReservado: 15,
          estoqueMinimoAlerta: 10,
          loteMinimoCompra: 15,
          custoMedioUnitarioCentavos: 89000,
          localizacaoFisica: "Pátio Externo Leste",
          loteFabricacao: "OLARIA-TGA-L04",
          dataEntradaLote: new Date().toISOString(),
          ultimaMovimentacao: new Date().toISOString(),
        },
      ],
    ],
  ]);

  const HISTORICO_KARDEX_MEMORIA: any[] = [
    {
      id: "kardex-01",
      itemId: "mat-01",
      obraId: "obra-taruma-prime",
      tipo: "ENTRADA",
      quantidade: 500,
      custoUnitarioCentavos: 3850,
      valorTotalCentavos: 1925000,
      saldoFisicoAposMovimento: 500,
      custoMedioPonderadoAposCentavos: 3850,
      documentoOrigemTipo: "NFE",
      documentoNumero: "NF-e 049182 (Votorantim Cimentos)",
      responsavelNome: "Marcos Almoxarife",
      dataHoraIso: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: "kardex-02",
      itemId: "mat-01",
      obraId: "obra-taruma-prime",
      tipo: "SAIDA",
      quantidade: 80,
      custoUnitarioCentavos: 3850,
      valorTotalCentavos: 308000,
      saldoFisicoAposMovimento: 420,
      custoMedioPonderadoAposCentavos: 3850,
      documentoOrigemTipo: "REQUISICAO_CANTEIRO",
      documentoNumero: "REQ-OBRA-019 (Concretagem Casas 1 a 4)",
      responsavelNome: "Sebastião Mestre de Obras",
      dataHoraIso: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  app.get("/api/construtora/almoxarifado/obras", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const obras = Array.from(ESTOQUE_CANTEIRO_MEMORIA.keys()).map((id) => {
      const itens = ESTOQUE_CANTEIRO_MEMORIA.get(id) || [];
      const valorTotal = itens.reduce((acc, it) => acc + it.saldoFisico * it.custoMedioUnitarioCentavos, 0);
      const alertas = verificarAlertasRessuprimento(itens);
      return {
        obraId: id,
        nome: id === "obra-taruma-prime" ? "Residencial Tarumã Prime (Fase 1)" : id,
        totalItensCadastrados: itens.length,
        valorTotalEstoqueReais: valorTotal / 100,
        alertasRessuprimento: alertas,
        itens,
      };
    });

    return reply.send({ ok: true, obras });
  });

  app.get("/api/construtora/almoxarifado/kardex/:insumoId", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const { insumoId } = req.params as { insumoId: string };
    const movimentos = HISTORICO_KARDEX_MEMORIA.filter((k) => k.itemId === insumoId);

    return reply.send({
      ok: true,
      insumoId,
      totalMovimentos: movimentos.length,
      movimentos,
    });
  });

  app.post("/api/construtora/almoxarifado/requisitar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const reqSchema = z.object({
      obraId: z.string(),
      insumoId: z.string(),
      quantidade: z.number().positive(),
      etapaEap: z.string(),
      unidadeObra: z.string().default("Casa 01"),
      mestreObrasNome: z.string(),
    });

    const parsed = reqSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados de requisição inválidos", detalhes: parsed.error.issues });
    }

    const { obraId, insumoId, quantidade, etapaEap, unidadeObra, mestreObrasNome } = parsed.data;
    const listaItens = ESTOQUE_CANTEIRO_MEMORIA.get(obraId) || [];
    const item = listaItens.find((it) => it.id === insumoId);

    if (!item) {
      return reply.status(404).send({ ok: false, erro: "Insumo não encontrado no almoxarifado da obra." });
    }

    try {
      const resultado = processarSaidaMaterialAlmoxarifado({
        itemAtual: item,
        quantidadeRetirada: quantidade,
        numeroRequisicao: `REQ-${Date.now().toString(36).toUpperCase()}`,
        etapaEap,
        unidadeObra,
        mestreObrasNome,
      });

      // Atualiza o estoque em memória
      const idx = listaItens.findIndex((it) => it.id === insumoId);
      listaItens[idx] = resultado.itemAtualizado;
      ESTOQUE_CANTEIRO_MEMORIA.set(obraId, listaItens);
      HISTORICO_KARDEX_MEMORIA.unshift(resultado.movimento);

      return reply.send({
        ok: true,
        sucesso: true,
        mensagem: `Saída de ${quantidade} ${item.unidadeMedida} registrada com sucesso para ${etapaEap}!`,
        novoSaldo: resultado.itemAtualizado.saldoFisico,
        movimentoKardex: resultado.movimento,
      });
    } catch (err: any) {
      return reply.status(400).send({ ok: false, erro: err.message || "Erro ao processar saída de material" });
    }
  });

  // --------------------------------------------------------------------------
  // 3. PORTAL DO CLIENTE DA OBRA & ASSISTÊNCIA TÉCNICA
  // --------------------------------------------------------------------------
  app.get("/api/construtora/portal-cliente-obra/contratos", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const disciplinasObra = [
      {
        id: "disc-1",
        nome: "Terraplanagem & Drenagem",
        percentualConcluido: 100,
        pesoNoGeral: 10,
        status: "concluido" as const,
      },
      {
        id: "disc-2",
        nome: "Fundações & Contenções",
        percentualConcluido: 100,
        pesoNoGeral: 15,
        status: "concluido" as const,
      },
      {
        id: "disc-3",
        nome: "Estrutura de Concreto Armado",
        percentualConcluido: 85,
        pesoNoGeral: 25,
        status: "em_andamento" as const,
      },
      {
        id: "disc-4",
        nome: "Alvenaria & Fechamentos",
        percentualConcluido: 60,
        pesoNoGeral: 20,
        status: "em_andamento" as const,
      },
      {
        id: "disc-5",
        nome: "Instalações Elétricas e Hidráulicas",
        percentualConcluido: 40,
        pesoNoGeral: 15,
        status: "em_andamento" as const,
      },
      {
        id: "disc-6",
        nome: "Revestimentos & Acabamentos",
        percentualConcluido: 20,
        pesoNoGeral: 15,
        status: "em_andamento" as const,
      },
    ];

    const avancoGlobal = calcularAvancoGlobalObra(disciplinasObra);

    return reply.send({
      ok: true,
      obra: "Residencial Tarumã Prime - Tangará da Serra/MT",
      avancoGlobalPercentual: avancoGlobal,
      previsaoTermino: "30/11/2026",
      diarioRecente: [
        {
          data: new Date().toLocaleDateString("pt-BR"),
          clima: "Ensolarado 34°C",
          resumo: "Concretagem da laje do 2º pavimento e alvenaria bloco cerâmico.",
        },
      ],
      disciplinas: disciplinasObra,
    });
  });

  // --------------------------------------------------------------------------
  // 4. VENDAS NA PLANTA & SIMULAÇÃO FINANCEIRA
  // --------------------------------------------------------------------------
  app.post("/api/construtora/vendas-planta/simular", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      valorImovelCentavos: z.number().positive(),
      percentualEntrada: z.number().min(5).max(50).default(10),
      quantidadeMensais: z.number().int().min(6).max(60).default(36),
      quantidadeBaloesSemestrais: z.number().int().min(0).max(10).default(4),
      dataPrimeiraParcelaIso: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Parâmetros de simulação na planta inválidos", detalhes: parsed.error.issues });
    }

    const { valorImovelCentavos, percentualEntrada, quantidadeMensais, quantidadeBaloesSemestrais } = parsed.data;

    const plano = gerarPlanoVendaPlanta({
      unidadeId: "unid-taruma-101",
      unidadeCodigo: "CS101",
      valorVendaTotalCentavos: valorImovelCentavos,
      dataVenda: new Date().toISOString(),
      dataPrevisaoChaves: "2027-12-31",
      percentualSinal: percentualEntrada,
      quantidadeMensais,
      quantidadeBaloes: quantidadeBaloesSemestrais,
    });

    return reply.send({ ok: true, plano });
  });

  // --------------------------------------------------------------------------
  // 5. AUDITORIA JURÍDICA DE MINUTAS CONTRATUAIS
  // --------------------------------------------------------------------------
  app.post("/api/construtora/minutas-auditoria/analisar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      tipoContrato: z.string().min(2),
      textoMinuta: z.string().min(50),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Minuta inválida para auditoria jurídica", detalhes: parsed.error.issues });
    }

    const auditoria = auditarMinutaContratual({
      minutaId: `minuta-${Date.now()}`,
      tituloContrato: parsed.data.tipoContrato,
      textoMinuta: parsed.data.textoMinuta,
      temPatrimonioAfetacao: true,
    });

    return reply.send({ ok: true, auditoria });
  });

  // --------------------------------------------------------------------------
  // 6. BIM / IFC INTEGRADOR COM QUANTITY TAKEOFF (QTO) SINAPI-MT
  // --------------------------------------------------------------------------
  app.post("/api/construtora/bim/processar-ifc", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      nomeArquivo: z.string().default("projeto-estrutural-taruma.ifc"),
      conteudoIfcTexto: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Parâmetros inválidos para processamento BIM/IFC" });
    }

    const ifcExemplo = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('projeto-taruma-prime.ifc','2026-11-24T10:00:00',('Engenharia Casa Nova'),('Kytto Construtora'),'IFC Engine','Revit 2026','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#100=IFCWALLSTANDARDASE('2O2Fr$t4X7Zf8NOew3FL9r',$,'Parede Alvenaria Bloco 19cm',$,$,$,$,$);
#101=IFCSLAB('3B1Er$t4X7Zf8NOew3FL11',$,'Laje Macica Concreto 12cm',$,$,$,$,$);
#102=IFCCOLUMN('1C9Er$t4X7Zf8NOew3FL22',$,'Pilar Concreto Armado P1 20x30',$,$,$,$,$);
#103=IFCBEAM('4D8Er$t4X7Zf8NOew3FL33',$,'Viga Balde V1 20x40',$,$,$,$,$);
#104=IFCWINDOW('5E7Er$t4X7Zf8NOew3FL44',$,'Janela Alumínio Vidro 120x120',$,$,$,$,$);
#105=IFCDOOR('6F6Er$t4X7Zf8NOew3FL55',$,'Porta Madeira 80x210',$,$,$,$,$);
ENDSEC;
END-ISO-10303-21;`;

    const textoFinal = parsed.data.conteudoIfcTexto || ifcExemplo;
    const relatorioBim = processarArquivoIfcTexto({
      nomeArquivo: parsed.data.nomeArquivo,
      conteudoIfcTexto: textoFinal,
    });

    return reply.send({
      ok: true,
      software: "Integrador BIM/IFC 4D & 5D - Casa Nova",
      relatorioBim,
    });
  });

  // --------------------------------------------------------------------------
  // 7. FISCAL E CONTÁBIL DA CONSTRUTORA (RET LEI 10.931/2004 & ISSQN TANGARÁ)
  // --------------------------------------------------------------------------
  app.post("/api/construtora/fiscal/apurar-ret", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      obraId: z.string().default("obra-taruma-prime"),
      nomeEmpreendimento: z.string().default("Residencial Tarumã Prime"),
      cnpjPatrimonioAfetacao: z.string().default("12.345.678/0002-00"),
      mesAnoCompetencia: z.string().default("2026-11"),
      receitaBrutaVendasCentavos: z.number().positive(),
      receitaBrutaJurosMultasCentavos: z.number().nonnegative().default(0),
      enquadramento: z.enum(["ret_geral_4pct", "ret_mcmv_1pct"]).default("ret_geral_4pct"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados inválidos para apuração do RET", detalhes: parsed.error.issues });
    }

    const apuracao = calcularApuracaoRet(parsed.data);

    return reply.send({
      ok: true,
      legislacao: "Lei Federal nº 10.931/2004 - Regime Especial de Tributação (Patrimônio de Afetação)",
      apuracao,
    });
  });

  app.post("/api/construtora/fiscal/issqn-tangara", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      obraId: z.string().default("obra-taruma-prime"),
      mesAnoCompetencia: z.string().default("2026-11"),
      valorTotalNotasServicoCentavos: z.number().positive(),
      deducoesLegaisMateriaisCentavos: z.number().nonnegative().default(0),
      deducoesSubempreitadasCentavos: z.number().nonnegative().default(0),
      aliquotaIssqnPercentual: z.number().min(2).max(5).default(4),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados inválidos para ISSQN" });
    }

    const apuracaoIss = calcularIssqnConstrucaoMt(parsed.data);

    return reply.send({
      ok: true,
      municipio: "Tangará da Serra / MT (Código IBGE 5107958)",
      apuracaoIss,
    });
  });

  // --------------------------------------------------------------------------
  // 8. APP DE CAMPO & INSPEÇÕES DE QUALIDADE PBQP-H (FVS / FVM)
  // --------------------------------------------------------------------------
  app.post("/api/construtora/app-campo/inspecoes", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      id: z.string().default(() => `fvs-${Date.now()}`),
      codigo: z.string().default("FVS-ALV-TGA-01"),
      obraId: z.string().default("obra-taruma-prime"),
      unidadeOuLocal: z.string().default("Casa 04 - Alvenaria Térreo"),
      etapaEap: z.string().default("02.01 - Alvenaria Estrutural"),
      inspetorNome: z.string().default("Eng. Lucas Santos"),
      inspetorRegistro: z.string().default("CREA-MT 19842/D"),
      geolocalizacao: z.object({
        latitude: z.number().default(-14.6225),
        longitude: z.number().default(-57.4944),
        precisaoMetros: z.number().default(4.2),
      }),
      itens: z.array(
        z.object({
          id: z.string(),
          descricao: z.string(),
          criterioAceitacao: z.string(),
          resultado: z.enum(["conforme", "nao_conforme", "nao_se_aplica"]),
          observacao: z.string().optional(),
        }),
      ),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados de FVS inválidos", detalhes: parsed.error.issues });
    }

    const itensFormatados = parsed.data.itens.map((it) => ({
      ...it,
      resultado: it.resultado as "conforme" | "nao_conforme" | "nao_se_aplica",
    }));
    const statusFinal = avaliarConformidadeFvs(itensFormatados);
    const totalConformes = itensFormatados.filter((i) => i.resultado === "conforme").length;
    const totalNaoConformes = itensFormatados.filter((i) => i.resultado === "nao_conforme").length;
    const taxaConformidadePct =
      itensFormatados.length > 0 ? Number(((totalConformes / itensFormatados.length) * 100).toFixed(1)) : 100;

    return reply.send({
      ok: true,
      norma: "PBQP-H SiAC / NBR 15575 (Desempenho de Edificações)",
      inspecao: {
        ...parsed.data,
        statusFinal,
        taxaConformidadePct,
        totalConformes,
        totalNaoConformes,
        requerPlanoAcao: statusFinal !== "aprovado",
      },
    });
  });

  app.post("/api/construtora/app-campo/sincronizar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      dispositivoId: z.string(),
      versaoApp: z.string().default("1.8.0"),
      loteMedicoes: z.array(z.any()).default([]),
      loteInspecoesFvs: z.array(z.any()).default([]),
      loteOcorrencias: z.array(z.any()).default([]),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Pacote de sincronização inválido" });
    }

    const resultadoSync = processarSincronizacaoAppCampo({
      idDispositivo: parsed.data.dispositivoId,
      timestampEnvio: new Date().toISOString(),
      fvsCriadas: parsed.data.loteInspecoesFvs,
      medicoesCriadas: parsed.data.loteMedicoes,
      ocorrenciasCriadas: parsed.data.loteOcorrencias,
    });

    return reply.send({
      ok: true,
      sincronizacao: resultadoSync,
    });
  });

  // --------------------------------------------------------------------------
  // 9. FINANCEIRO DE OBRAS POR CENTRO DE CUSTO & BDI TCU
  // --------------------------------------------------------------------------
  app.get("/api/construtora/financeiro/centros-custo", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const bdiPadrao = calcularBdi({
      administracao: 4.5,
      seguro: 0.8,
      garantia: 0.8,
      risco: 1.2,
      despesasFinanceiras: 1.23,
      tributos: 8.65, // PIS, COFINS, CPRB, ISS Tangará
      lucro: 7.4,
    });

    const centrosCusto = [
      {
        centroCustoId: "CC-OBRA-01",
        nome: "Residencial Tarumã Prime (32 Casas)",
        orcadoCentavos: 1280000000, // R$ 12.800.000,00
        realizadoCentavos: 691200000, // R$ 6.912.000,00 (54% executado)
        comprometidoCentavos: 185000000, // R$ 1.850.000,00
        saldoDisponivelCentavos: 403800000,
        bdiAplicadoPercentual: bdiPadrao,
        curvaS: {
          avancoFisicoPct: 56.4,
          avancoFinanceiroPct: 54.0,
          desvioPrazoSemanas: 0,
          spiIndiceDesempenhoPrazo: 1.02,
          cpiIndiceDesempenhoCusto: 1.04,
        },
      },
      {
        centroCustoId: "CC-OBRA-02",
        nome: "Residencial Parque das Palmeiras (20 Casas MCMV)",
        orcadoCentavos: 480000000, // R$ 4.800.000,00
        realizadoCentavos: 120000000, // R$ 1.200.000,00 (25% executado)
        comprometidoCentavos: 90000000,
        saldoDisponivelCentavos: 270000000,
        bdiAplicadoPercentual: bdiPadrao,
        curvaS: {
          avancoFisicoPct: 27.0,
          avancoFinanceiroPct: 25.0,
          desvioPrazoSemanas: 0,
          spiIndiceDesempenhoPrazo: 1.05,
          cpiIndiceDesempenhoCusto: 1.02,
        },
      },
    ];

    return reply.send({
      ok: true,
      modeloBdiTcu: "Acórdão TCU nº 2622/2013 - Plenário",
      bdiPadraoPercentual: bdiPadrao,
      centrosCusto,
    });
  });
}
