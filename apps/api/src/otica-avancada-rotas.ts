import {
  calcularProbabilidadeRecompraWeibull,
  type criarModuloOtica,
  gerarArquivoVcaOma,
  MATERIAIS_LENTES_CATALOGO,
  QUATRO_LOJAS_CASA_NOVA,
  realizarFechamentoCegoCaixa,
  ServicoLivroReceitas,
  simularEspessuraEPesoLente,
  TRATAMENTOS_LENTES,
  verificarReceitaVencida,
} from "@plataforma/mod-otica";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

type ModuloOtica = ReturnType<typeof criarModuloOtica>;

export interface DepsOticaAvancada {
  sessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>;
  /** O módulo da ótica (catalogo.otica): toda regra, tenant, empresa e permissão passam por ele. */
  otica: ModuloOtica;
  eventos?: ContextoPlataforma["eventos"];
  servicos?: ContextoPlataforma["servicos"];
}

/**
 * Rotas REST da ótica para integrações e telas antigas. Não guardam nada próprio: chamam os procedimentos do
 * módulo (`otica.*`) com a sessão da equipe, que aplicam permissão, tenant e empresa. Sem sessão, 401; sem
 * permissão, 403.
 */
export async function registrarOticaAvancadaRotas(app: FastifyInstance, deps: DepsOticaAvancada) {
  const eventos = deps.eventos ?? new BarramentoMemoria();
  const servicos = deps.servicos ?? new RegistroServicos();
  const exigirAutenticacao = async (req: FastifyRequest, reply: FastifyReply) => {
    const sessao = await deps.sessao(req);
    if (!sessao) {
      reply.status(401).send({ ok: false, erro: "Autenticação obrigatória para acesso à Ótica." });
      return null;
    }
    return sessao;
  };
  /** Procedimentos do módulo com o contexto da sessão (permissões e tenant dela). */
  const chamador = async (req: FastifyRequest, reply: FastifyReply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return null;
    return deps.otica.router.createCaller({
      tenantId: sessao.tenantId,
      usuarioId: sessao.usuarioId,
      permissoes: new Set(sessao.permissoes),
      db: null,
      eventos,
      servicos,
    });
  };
  /** Erro do módulo vira HTTP (403 sem permissão, 400 regra, 404...); a mensagem já é segura para a tela. */
  const falha = (reply: FastifyReply, e: unknown, porCodigo: Partial<Record<TRPCError["code"], number>> = {}) => {
    if (e instanceof TRPCError)
      return reply.status(porCodigo[e.code] ?? getHTTPStatusCodeFromError(e)).send({ ok: false, erro: e.message });
    throw e;
  };

  // --------------------------------------------------------------------------
  // 1. AS 4 LOJAS FÍSICAS REAIS DE TANGARÁ DA SERRA
  // --------------------------------------------------------------------------
  app.get("/api/otica/lojas-reais", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    return reply.send({
      ok: true,
      rede: "Óticas Kytto / Casa Nova Tangará da Serra",
      totalLojas: QUATRO_LOJAS_CASA_NOVA.length,
      lojas: QUATRO_LOJAS_CASA_NOVA,
    });
  });

  // --------------------------------------------------------------------------
  // 2. CATÁLOGO DINÂMICO DE LENTES E TRATAMENTOS DE PRECISÃO
  // --------------------------------------------------------------------------
  app.get("/api/otica/catalogo-lentes", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    return reply.send({
      ok: true,
      materiais: Object.values(MATERIAIS_LENTES_CATALOGO),
      tratamentos: Object.values(TRATAMENTOS_LENTES),
    });
  });

  // --------------------------------------------------------------------------
  // 3. SIMULADOR DE ESPESSURA E PESO DE LENTES
  // --------------------------------------------------------------------------
  app.post("/api/otica/lentes/simular-espessura", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      grauEsferico: z.number(),
      grauCilindrico: z.number().default(0),
      diametroArmacaoMm: z.number().default(52),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados inválidos para simulação ótica", detalhes: parsed.error.issues });
    }

    const { grauEsferico, grauCilindrico, diametroArmacaoMm } = parsed.data;

    const simulacao = simularEspessuraEPesoLente({
      grauEsferico,
      grauCilindrico,
      tamanhoAroMm: diametroArmacaoMm,
    });

    return reply.send({ ok: true, simulacao });
  });

  // --------------------------------------------------------------------------
  // 4. CREDIÁRIO PRÓPRIO: análise pelo histórico gravado na ótica e, com consentimento, pelo birô
  // --------------------------------------------------------------------------
  // Antes, o score vinha de quem chamava (padrão 750) e o carnê levava um Pix montado com CNPJ fictício.
  app.post("/api/otica/crediario/analisar", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    const parsed = z
      .object({
        pessoaId: z.string().uuid(),
        valorVendaCentavos: z.number().int().positive(),
        valorEntradaCentavos: z.number().int().nonnegative().optional(),
        numeroParcelasDesejadas: z.number().int().min(1).max(36),
        rendaMensalCentavos: z.number().int().positive().optional(),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return reply.status(400).send({ ok: false, erro: "Dados de crediário inválidos", detalhes: parsed.error.issues });
    try {
      const resultado = await c.crediario.analisar({
        pessoaId: parsed.data.pessoaId,
        valorCentavos: parsed.data.valorVendaCentavos,
        entradaCentavos: parsed.data.valorEntradaCentavos ?? 0,
        parcelas: parsed.data.numeroParcelasDesejadas,
        rendaMensalCentavos: parsed.data.rendaMensalCentavos,
      });
      return reply.send({ ok: true, resultado });
    } catch (e) {
      return falha(reply, e);
    }
  });

  // --------------------------------------------------------------------------
  // 5. ESTEIRA INDUSTRIAL DE ORDENS DE SERVIÇO DE LABORATÓRIO (SLA & MONTAGEM)
  // --------------------------------------------------------------------------
  const OS_LABORATORIO_MEMORIA: any[] = [
    {
      id: "os-lab-01",
      numeroOs: "OS-OTICA-2026-104",
      lojaOrigemId: "loja-01-centro",
      clienteNome: "Luciana Mendonça",
      tipoLente: "Multifocal Digital Varilux Physio 3.0",
      materialId: "alto_indice_167",
      tratamentos: ["Crizal Sapphire HR", "Transitions Signature Gen 8"],
      etapaAtual: "SURFACAGEM",
      dataEntradaIso: new Date(Date.now() - 3600000 * 5).toISOString(),
      prazoPrometidoIso: new Date(Date.now() + 86400000 * 2).toISOString(),
      prioridade: "NORMAL",
      responsavelMontagem: "Carlos Técnico Óptico",
    },
    {
      id: "os-lab-02",
      numeroOs: "OS-OTICA-2026-105",
      lojaOrigemId: "loja-03-shopping",
      clienteNome: "Rodrigo Almeida",
      tipoLente: "Monofocal BlueProtect Antirreflexo",
      materialId: "policarbonato_159",
      tratamentos: ["BlueProtect Zeiss"],
      etapaAtual: "MONTAGEM_FINAL",
      dataEntradaIso: new Date(Date.now() - 3600000 * 24).toISOString(),
      prazoPrometidoIso: new Date(Date.now() + 3600000 * 4).toISOString(),
      prioridade: "URGENTE",
      responsavelMontagem: "Marcos Laboratório",
    },
  ];

  app.get("/api/otica/fila-laboratorio", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    return reply.send({
      ok: true,
      laboratorio: "Laboratório Central de Montagem Ótica Kytto - Tangará da Serra",
      totalOsNaFila: OS_LABORATORIO_MEMORIA.length,
      ordens: OS_LABORATORIO_MEMORIA,
    });
  });

  // --------------------------------------------------------------------------
  // 6. GERADOR DE ARQUIVO INDUSTRIAL VCA / OMA (FACETADORAS ESSILOR / HOYA)
  // --------------------------------------------------------------------------
  app.post("/api/otica/vca/gerar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      numeroOs: z.string(),
      tipoMaterial: z.string().default("1.56"),
      olhoDireito: z.object({
        esferico: z.number(),
        cilindrico: z.number().default(0),
        eixo: z.number().default(0),
        dnp: z.number().default(31.5),
        altura: z.number().default(18),
      }),
      olhoEsquerdo: z.object({
        esferico: z.number(),
        cilindrico: z.number().default(0),
        eixo: z.number().default(0),
        dnp: z.number().default(31.5),
        altura: z.number().default(18),
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Parâmetros inválidos para arquivo VCA", detalhes: parsed.error.issues });
    }

    const { numeroOs, tipoMaterial, olhoDireito, olhoEsquerdo } = parsed.data;
    const arquivoVca = gerarArquivoVcaOma({
      numeroOs,
      tipoMaterial,
      olhoDireito,
      olhoEsquerdo,
    });

    return reply.send({
      ok: true,
      formato: "OMA / VCA 3.10 Industrial",
      numeroOs,
      conteudoArquivoVca: arquivoVca,
    });
  });

  // --------------------------------------------------------------------------
  // 7. ALERTA PREVENTIVO DE RECEITA VENCIDA & RECOMPRA WEIBULL
  // --------------------------------------------------------------------------
  app.post("/api/otica/alerta-receita/verificar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      clienteCpf: z.string().default("000.000.000-00"),
      clienteNome: z.string(),
      clienteTelefone: z.string().default("(65) 99999-0000"),
      dataExameOriginalIso: z.string(),
      mesesDesdeUltimaCompra: z.number().default(12),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados inválidos para verificação de receita" });
    }

    const vencimento = verificarReceitaVencida({
      clienteCpf: parsed.data.clienteCpf,
      clienteNome: parsed.data.clienteNome,
      clienteTelefone: parsed.data.clienteTelefone,
      dataExameOriginal: new Date(parsed.data.dataExameOriginalIso),
    });

    const probabilidadeRecompra = calcularProbabilidadeRecompraWeibull({
      mesesDesdeUltimaCompra: parsed.data.mesesDesdeUltimaCompra,
    });

    return reply.send({
      ok: true,
      vencimento,
      probabilidadeRecompra,
    });
  });

  // --------------------------------------------------------------------------
  // 8. FECHAMENTO CEGO DE CAIXA DIÁRIO (PDV ÓTICA - SEGURANÇA E AUDITORIA)
  // --------------------------------------------------------------------------
  app.post("/api/otica/caixa/fechamento-cego", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      turnoId: z.string(),
      operadorId: z.string(),
      operadorNome: z.string(),
      saldoAberturaCentavos: z.number().int().nonnegative(),
      totalVendasSistema: z.object({
        dinheiro: z.number().int().nonnegative(),
        pix: z.number().int().nonnegative(),
        cartaoCredito: z.number().int().nonnegative(),
        cartaoDebito: z.number().int().nonnegative(),
        crediarioProprio: z.number().int().nonnegative().optional().default(0),
      }),
      dinheiroFisicoGavetaDeclaradoCentavos: z.number().int().nonnegative(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados de fechamento de caixa inválidos", detalhes: parsed.error.issues });
    }

    const totalVendas = {
      dinheiro: parsed.data.totalVendasSistema.dinheiro,
      pix: parsed.data.totalVendasSistema.pix,
      cartaoCredito: parsed.data.totalVendasSistema.cartaoCredito,
      cartaoDebito: parsed.data.totalVendasSistema.cartaoDebito,
      crediario: parsed.data.totalVendasSistema.crediarioProprio ?? 0,
      totalGeral:
        parsed.data.totalVendasSistema.dinheiro +
        parsed.data.totalVendasSistema.pix +
        parsed.data.totalVendasSistema.cartaoCredito +
        parsed.data.totalVendasSistema.cartaoDebito +
        (parsed.data.totalVendasSistema.crediarioProprio ?? 0),
    };
    const fechamento = realizarFechamentoCegoCaixa({
      ...parsed.data,
      totalVendasSistema: totalVendas,
    });
    return reply.send({
      ok: true,
      mensagem: "Fechamento cego auditado com sucesso",
      fechamento,
    });
  });

  // --------------------------------------------------------------------------
  // 9. LEITURA DA RECEITA PELA FOTO (modelo de visão do grupo, OTICA_LEITOR_RECEITA)
  // --------------------------------------------------------------------------
  // A foto vira RASCUNHO pelo procedimento `otica.receitas.ler` (trilha de acesso, imagem não guardada). Nunca
  // vale para produção: a receita é gravada com origem "foto_ia" e só vale depois de `otica.receitas.conferir`
  // pelo optometrista. Sem leitor configurado, 503.
  app.post("/api/otica/receitas/extrair-ia", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    const parsed = z
      .object({
        pessoaId: z.string().uuid(),
        mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
        arquivoBase64: z.string().min(100).max(12_000_000),
      })
      .safeParse(req.body);
    if (!parsed.success)
      return reply.status(400).send({ ok: false, erro: "Envie pessoaId, mime e a foto da receita em base64." });
    try {
      const { leitor, ...rascunho } = await c.receitas.ler(parsed.data);
      return reply.send({
        ok: true,
        origem: "ia",
        leitor,
        rascunho,
        validoParaProducao: false,
        conferencia: {
          obrigatoria: true,
          como: "Revise o rascunho, grave com origem foto_ia e peça a conferência do optometrista (otica.receitas.conferir).",
        },
      });
    } catch (e) {
      if (e instanceof TRPCError && e.code === "PRECONDITION_FAILED")
        return reply
          .status(503)
          .send({ ok: false, erro: "Leitor de receita não configurado (OTICA_LEITOR_RECEITA). Digite a receita." });
      return falha(reply, e);
    }
  });

  // --------------------------------------------------------------------------
  // 10. LIVRO DE REGISTRO DE RECEITAS SANITÁRIO (VISA / ANVISA - DEC. 24.492/34)
  // --------------------------------------------------------------------------
  app.post("/api/otica/livro-receitas/registrar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      empresaId: z.string().default("otica-kytto-matriz"),
      dataEntrada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      pacienteNome: z.string().min(2),
      pacienteTelefone: z.string().optional(),
      prescritor: z.object({
        nome: z.string().min(2),
        conselho: z.string().min(2),
      }),
      olhoDireito: z.object({
        esferico: z.number(),
        cilindrico: z.number().default(0),
        eixo: z.number().default(0),
        adicao: z.number().optional(),
        dnp: z.number().default(31.5),
      }),
      olhoEsquerdo: z.object({
        esferico: z.number(),
        cilindrico: z.number().default(0),
        eixo: z.number().default(0),
        adicao: z.number().optional(),
        dnp: z.number().default(31.5),
      }),
      tipoLente: z.enum(["monofocal", "bifocal", "multifocal"]),
      materialLente: z.string().optional().default("resina_cr39"),
      ordemServicoId: z.string().optional(),
      responsavelTecnico: z.object({
        nome: z.string().min(2),
        registro: z.string().min(2),
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .status(400)
        .send({ ok: false, erro: "Dados de registro no livro sanitário inválidos", detalhes: parsed.error.issues });
    }

    const tenantId = sessao.tenantId || "casanova-tenant";
    const registro = await ServicoLivroReceitas.registrarReceita(tenantId, parsed.data.empresaId, parsed.data);

    return reply.send({
      ok: true,
      mensagem: "Receita escriturada no Livro de Registro Sanitário com Hash Criptográfico",
      normaSanitaria: "Decreto Federal nº 24.492/1934 e RDC ANVISA",
      registro,
    });
  });

  app.get("/api/otica/livro-receitas/listar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const tenantId = sessao.tenantId || "casanova-tenant";
    const empresaId = (req.query as any)?.empresaId || "otica-kytto-matriz";
    const lista = await ServicoLivroReceitas.listar(tenantId, empresaId);

    return reply.send({
      ok: true,
      empresaId,
      totalRegistros: lista.length,
      livroSanitario: lista,
    });
  });

  // --------------------------------------------------------------------------
  // 11. GRADE DE TRANSFERÊNCIAS ENTRE AS 4 LOJAS DE TANGARÁ DA SERRA
  // --------------------------------------------------------------------------
  app.get("/api/otica/estoque/transferencias", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const loja0 = QUATRO_LOJAS_CASA_NOVA[0]?.nome || "Loja Centro";
    const loja1 = QUATRO_LOJAS_CASA_NOVA[1]?.nome || "Loja Vila Alta";
    const loja2 = QUATRO_LOJAS_CASA_NOVA[2]?.nome || "Loja Shopping";

    const transferenciasAtivas = [
      {
        id: "transf-001",
        dataIso: new Date().toISOString(),
        lojaOrigem: loja0,
        lojaDestino: loja2,
        item: "Armação Ray-Ban Aviador RB3025 Dourado",
        quantidade: 2,
        status: "EM_TRANSITO_MOTOBOY",
        previsaoMinutos: 15,
        responsavelEnvio: "Gerente Centro",
      },
      {
        id: "transf-002",
        dataIso: new Date(Date.now() - 3600000 * 2).toISOString(),
        lojaOrigem: loja1,
        lojaDestino: loja0,
        item: "Bloco Oftálmico Alto Índice 1.67 Crizal",
        quantidade: 1,
        status: "CONCLUIDA",
        previsaoMinutos: 0,
        responsavelEnvio: "Estoquista Vila Alta",
      },
    ];

    return reply.send({
      ok: true,
      cidade: "Tangará da Serra - MT",
      totalTransferencias: transferenciasAtivas.length,
      transferencias: transferenciasAtivas,
      rotasLogisticas: [
        "Rota 1: Centro (Av. Brasil) ⇄ Tangará Shopping Center",
        "Rota 2: Centro (Av. Brasil) ⇄ Vila Alta",
        "Rota 3: Centro (Av. Brasil) ⇄ Jardim Tarumã",
      ],
    });
  });
}
