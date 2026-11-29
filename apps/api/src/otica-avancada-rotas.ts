import {
  calcularProbabilidadeRecompraWeibull,
  type criarModuloOtica,
  MATERIAIS_LENTES_CATALOGO,
  QUATRO_LOJAS_CASA_NOVA,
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
  // 5. FILA DO LABORATÓRIO: as OS gravadas da empresa (antes eram duas OS fixas na memória)
  // --------------------------------------------------------------------------
  app.get("/api/otica/fila-laboratorio", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    try {
      const ordens = (await c.os.listar()).filter((o) => o.status === "aberta" || o.status === "enviada_laboratorio");
      return reply.send({ ok: true, totalOsNaFila: ordens.length, ordens });
    } catch (e) {
      return falha(reply, e);
    }
  });

  // --------------------------------------------------------------------------
  // 6. ARQUIVO OMA/VCA: só a partir da OS e da receita gravada (POST /api/otica/os/:id/enviar-oma)
  // --------------------------------------------------------------------------
  // Esta rota recebia graus no corpo, fora da receita isolada e sem trilha.
  app.post("/api/otica/vca/gerar", async (req, reply) => {
    if (!(await exigirAutenticacao(req, reply))) return;
    return reply.status(410).send({
      ok: false,
      erro: "Rota desativada. O pedido OMA sai da OS com a receita gravada: POST /api/otica/os/:id/enviar-oma.",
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
  // 8. CAIXA COM FECHAMENTO CEGO (esperado calculado das vendas gravadas)
  // --------------------------------------------------------------------------
  // Antes, os "totais do sistema" vinham no corpo de quem fechava. Agora o operador informa só o contado.
  app.post("/api/otica/caixa/abrir", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    const parsed = z
      .object({ lojaId: z.string().uuid(), saldoAberturaCentavos: z.number().int().nonnegative() })
      .strict()
      .safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ ok: false, erro: "Informe a loja e o troco de abertura." });
    try {
      return reply.send({ ok: true, caixa: await c.caixa.abrir(parsed.data) });
    } catch (e) {
      return falha(reply, e);
    }
  });
  app.post("/api/otica/caixa/fechamento-cego", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    const parsed = z
      .object({
        caixaId: z.string().uuid(),
        dinheiroContadoCentavos: z.number().int().nonnegative(),
        observacao: z.string().max(500).optional(),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return reply
        .status(400)
        .send({ ok: false, erro: "Informe o caixa e o dinheiro contado na gaveta (os totais saem das vendas)." });
    try {
      return reply.send({ ok: true, caixa: await c.caixa.fechar(parsed.data) });
    } catch (e) {
      return falha(reply, e);
    }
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
  // 10. LIVRO DE REGISTRO DE RECEITAS (Decreto 24.492/1934): referência à receita + SHA-256 encadeado
  // --------------------------------------------------------------------------
  // Antes, recebia nome e graus do paciente no corpo e guardava num serviço em memória que nunca era configurado.
  app.post("/api/otica/livro-receitas/registrar", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    const parsed = z
      .object({
        receitaId: z.string().uuid(),
        pessoaId: z.string().uuid(),
        ordemServicoId: z.string().uuid().optional(),
        dataEntrada: z.string().date().optional(),
        responsavelTecnico: z.object({ nome: z.string().min(2), registro: z.string().min(2) }).strict(),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return reply.status(400).send({
        ok: false,
        erro: "Informe a receita gravada, o cliente e o responsável técnico.",
        detalhes: parsed.error.issues,
      });
    try {
      return reply.send({ ok: true, registro: await c.livro.registrar(parsed.data) });
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.get("/api/otica/livro-receitas/listar", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    try {
      const livro = await c.livro.listar();
      return reply.send({ ok: true, totalRegistros: livro.length, livroSanitario: livro });
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.get("/api/otica/livro-receitas/verificar", async (req, reply) => {
    const c = await chamador(req, reply);
    if (!c) return;
    try {
      return reply.send({ ok: true, ...(await c.livro.verificar()) });
    } catch (e) {
      return falha(reply, e);
    }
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
