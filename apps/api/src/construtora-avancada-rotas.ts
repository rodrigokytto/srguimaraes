import type { RepositorioRegistros } from "@plataforma/db";
import {
  aplicarPadraoGlobalObra,
  atualizarMarcaModeloItemProjeto,
  auditarMinutaContratual,
  calcularAvancoGlobalObra,
  calcularLinhaBalanco,
  calcularOrcamentoEdificioVertical,
  configurarRepositorioKyttoIaDetalhamento,
  executarDetalhamentoCotacaoKyttoIa,
  gerarParecerEngenhariaIa,
  gerarPlanoVendaPlanta,
  gerarRequisicoesComprasDeProjetoKyttoIa,
  listarProjetosDetalhamentoAsync,
  obterProjetoDetalhamentoAsync,
  PROJETOS_PREDEFINIDOS_KYTTO_IA,
  processarArquivoIfcTexto,
  RepositorioRequisicoesCompra,
  salvarProjetoDetalhamentoAsync,
  TABELA_CUB_BRASIL_27_UFS,
  TIPOLOGIAS_EDIFICIOS,
} from "@plataforma/mod-construtora";
import { calcularIssqnConstrucaoMt } from "@plataforma/mod-fiscal";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export async function registrarConstrutoraAvancadaRotas(
  app: FastifyInstance,
  obterSessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>,
  repositorio?: RepositorioRegistros,
) {
  if (repositorio) {
    configurarRepositorioKyttoIaDetalhamento(repositorio);
    RepositorioRequisicoesCompra.configurarRepositorio(repositorio);
  }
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
  // Linha de balanço gravada por obra: rotas em construtora-obra-rotas.ts (sem modelo fixo).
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

  // 2. Almoxarifado por obra: rotas gravadas em construtora-obra-rotas.ts (sem estoque em memória).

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
FILE_NAME('projeto-taruma-prime.ifc','2026-11-24T10:00:00',('Engenharia Guimarães'),('Kytto Construtora'),'IFC Engine','Revit 2026','');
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
      software: "Integrador BIM/IFC 4D & 5D - Guimarães",
      relatorioBim,
    });
  });

  // --------------------------------------------------------------------------
  // 7. FISCAL E CONTÁBIL DA CONSTRUTORA (RET LEI 10.931/2004 & ISSQN TANGARÁ)
  // --------------------------------------------------------------------------
  // Apuração do RET por obra: gravada por competência em construtora-obra-financeiro.ts, a partir das
  // receitas recebidas no razão (a rota antiga com CNPJ e competência padrão inventados foi removida).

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

  // 8. App de campo (FVS e não conformidades offline, assinadas): construtora-app-campo.ts grava no banco.
  //    As rotas antigas que só ecoavam o pacote com inspetor e obra padrão inventados foram removidas.

  // 9. Financeiro de obras por centro de custo: lido do razão do ERP em construtora-obra-financeiro.ts
  //    (o painel fixo com obras, valores e curva S inventados foi removido).

  // --------------------------------------------------------------------------
  // 10. KYTTO-IA: IMPORTAÇÃO DE PROJETOS, DETALHAMENTO & COTAÇÃO DE MATERIAIS E FRETES
  // --------------------------------------------------------------------------
  app.get("/api/construtora/kytto-ia/predefinidos", async (_req, reply) => {
    return reply.send({
      ok: true,
      projetos: PROJETOS_PREDEFINIDOS_KYTTO_IA,
    });
  });

  app.get("/api/construtora/kytto-ia/projetos", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const empresaId = sessao.empresaId || "empresa-construtora";
    const lista = await listarProjetosDetalhamentoAsync(sessao.tenantId, empresaId);
    return reply.send({ ok: true, projetos: lista });
  });

  app.get("/api/construtora/kytto-ia/projetos/:id", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const { id } = req.params as { id: string };
    const empresaId = sessao.empresaId || "empresa-construtora";
    const projeto = await obterProjetoDetalhamentoAsync(sessao.tenantId, empresaId, id);
    if (!projeto) {
      return reply.status(404).send({ ok: false, erro: "Projeto KyttoIA não encontrado." });
    }
    return reply.send({ ok: true, projeto });
  });

  app.post("/api/construtora/kytto-ia/importar-detalhar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const schema = z.object({
      nomeProjeto: z.string().min(2),
      obraDestino: z.string().optional(),
      cidadeDestino: z.string().optional(),
      ufDestino: z.string().optional(),
      distanciaKmHubTangara: z.number().nonnegative().optional(),
      areaConstruidaM2: z.number().positive().optional(),
      padraoConstrucao: z.enum(["economico", "padrao", "premium"]).optional(),
      numeroPavimentos: z.number().int().positive().optional(),
      formatoArquivo: z.enum(["IFC", "BIM", "PDF_MEMORIAL", "DWG", "CSV", "PARAMETRICO"]).optional(),
      nomeArquivoOrigem: z.string().optional(),
      conteudoArquivoTexto: z.string().max(2_000_000).optional(),
      tamanhoBytes: z.number().nonnegative().optional(),
      responsavelTecnico: z.string().optional(),
      artRrtNumero: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados inválidos para importação de projeto", detalhes: parsed.error });
    }
    try {
      const empresaId = sessao.empresaId || "empresa-construtora";
      const projeto = executarDetalhamentoCotacaoKyttoIa(parsed.data);
      await salvarProjetoDetalhamentoAsync(sessao.tenantId, empresaId, projeto);
      return reply.send({ ok: true, projeto });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      app.log.error(`[KyttoIA] Erro ao importar e detalhar: ${msg}`);
      return reply.status(500).send({ ok: false, erro: `Falha no detalhamento KyttoIA: ${msg}` });
    }
  });

  app.post("/api/construtora/kytto-ia/ajustar-marca-modelo", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const schema = z.object({
      projetoId: z.string(),
      itemId: z.string(),
      novaOpcaoId: z.string(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Parâmetros inválidos para ajuste de marca/modelo." });
    }
    try {
      const empresaId = sessao.empresaId || "empresa-construtora";
      const projeto = await obterProjetoDetalhamentoAsync(sessao.tenantId, empresaId, parsed.data.projetoId);
      if (!projeto) {
        return reply.status(404).send({ ok: false, erro: "Projeto não encontrado." });
      }
      const atualizado = atualizarMarcaModeloItemProjeto(projeto, parsed.data.itemId, parsed.data.novaOpcaoId);
      await salvarProjetoDetalhamentoAsync(sessao.tenantId, empresaId, atualizado);
      return reply.send({ ok: true, projeto: atualizado });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      app.log.error(`[KyttoIA] Erro ao ajustar marca/modelo: ${msg}`);
      return reply.status(500).send({ ok: false, erro: `Falha ao ajustar marca/modelo: ${msg}` });
    }
  });

  app.post("/api/construtora/kytto-ia/aplicar-padrao-global", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const schema = z.object({
      projetoId: z.string(),
      novoPadrao: z.enum(["economico", "padrao", "premium"]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Parâmetros inválidos para aplicação de padrão global." });
    }
    try {
      const empresaId = sessao.empresaId || "empresa-construtora";
      const projeto = await obterProjetoDetalhamentoAsync(sessao.tenantId, empresaId, parsed.data.projetoId);
      if (!projeto) {
        return reply.status(404).send({ ok: false, erro: "Projeto não encontrado." });
      }
      const atualizado = aplicarPadraoGlobalObra(projeto, parsed.data.novoPadrao);
      await salvarProjetoDetalhamentoAsync(sessao.tenantId, empresaId, atualizado);
      return reply.send({ ok: true, projeto: atualizado });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      app.log.error(`[KyttoIA] Erro ao aplicar padrão global: ${msg}`);
      return reply.status(500).send({ ok: false, erro: `Falha ao aplicar padrão global: ${msg}` });
    }
  });

  app.post("/api/construtora/kytto-ia/gerar-requisicoes", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;
    const schema = z.object({
      projetoId: z.string(),
      itensIds: z.array(z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Parâmetros inválidos para geração de requisições." });
    }
    try {
      const empresaId = sessao.empresaId || "empresa-construtora";
      const resultado = await gerarRequisicoesComprasDeProjetoKyttoIa(
        sessao.tenantId,
        empresaId,
        parsed.data.projetoId,
        parsed.data.itensIds,
      );
      return reply.send({ ok: true, ...resultado });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      app.log.error(`[KyttoIA] Erro ao gerar requisições de compra: ${msg}`);
      return reply.status(500).send({ ok: false, erro: `Falha ao gerar requisições: ${msg}` });
    }
  });

  // --------------------------------------------------------------------------
  // EDIFÍCIOS VERTICAIS (PRÉDIOS) & COPILOTO DE IA DA GUIMARÃES CONSTRUTORA
  // --------------------------------------------------------------------------
  app.get("/api/construtora/edificios/tipologias", async (_req, reply) => {
    return reply.send({
      ok: true,
      tipologias: TIPOLOGIAS_EDIFICIOS,
      ufsCubDisponiveis: Object.keys(TABELA_CUB_BRASIL_27_UFS).map((uf) => ({
        uf,
        estado: TABELA_CUB_BRASIL_27_UFS[uf]?.estado,
        regiao: TABELA_CUB_BRASIL_27_UFS[uf]?.regiao,
        cubMedioM2: TABELA_CUB_BRASIL_27_UFS[uf]?.cubMedioM2,
        sinduscon: TABELA_CUB_BRASIL_27_UFS[uf]?.sindusconResponsavel,
      })),
    });
  });

  app.post("/api/construtora/edificios/calcular", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      nomeEdificio: z.string().default("Edifício Guimarães Vertical"),
      tipologia: z.enum([
        "TORRE_RESIDENCIAL_PADRAO",
        "TORRE_RESIDENCIAL_LUXO",
        "EDIFICIO_CORPORATIVO_OFFICES",
        "EDIFICIO_MISTO_STUDIOS",
      ] as const),
      uf: z.string().min(2).max(2).default("MT"),
      numeroPavimentosTipo: z.number().int().min(4).max(45),
      numeroSubsolos: z.number().int().min(0).max(5).default(2),
      unidadesPorAndar: z.number().int().min(1).max(20).optional(),
      areaPrivativaPorUnidadeM2: z.number().positive().optional(),
      areaLajeTipoM2: z.number().positive().optional(),
      areaSubsoloPorNivelM2: z.number().positive().optional(),
      areaTerreoLazerM2: z.number().positive().optional(),
      bdiPercentual: z.number().min(10).max(40).optional(),
      acabamentoFachada: z
        .enum(["VENTILADA_PORCELANATO", "PELE_DE_VIDRO", "ARGAMASSA_PINTURA", "MISTA_ACM_VIDRO"] as const)
        .optional(),
      incluirPressurizacaoEscada: z.boolean().optional(),
      incluirGeradorTotal: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        erro: "Parâmetros inválidos para dimensionamento do edifício vertical.",
        detalhes: parsed.error.issues,
      });
    }

    try {
      const orcamento = calcularOrcamentoEdificioVertical(parsed.data);
      const parecer = gerarParecerEngenhariaIa(orcamento);
      return reply.send({
        ok: true,
        orcamento,
        parecerIa: parecer,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      app.log.error(`[EdificiosVerticais] Erro no cálculo paramétrico: ${msg}`);
      return reply.status(500).send({ ok: false, erro: `Falha no cálculo: ${msg}` });
    }
  });

  app.post("/api/construtora/edificios/parecer-ia", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    try {
      const orcamento = calcularOrcamentoEdificioVertical(req.body as any);
      const parecer = gerarParecerEngenhariaIa(orcamento);
      return reply.send({ ok: true, parecer });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return reply.status(500).send({ ok: false, erro: `Falha ao gerar parecer IA: ${msg}` });
    }
  });
}
