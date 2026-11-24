import {
  analisarCrediarioProprio,
  calcularProbabilidadeRecompraWeibull,
  gerarArquivoVcaOma,
  MATERIAIS_LENTES_CATALOGO,
  QUATRO_LOJAS_CASA_NOVA,
  simularEspessuraEPesoLente,
  TRATAMENTOS_LENTES,
  verificarReceitaVencida,
} from "@plataforma/mod-otica";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export async function registrarOticaAvancadaRotas(
  app: FastifyInstance,
  obterSessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>,
) {
  const exigirAutenticacao = async (req: FastifyRequest, reply: FastifyReply) => {
    const sessao = await obterSessao(req);
    if (!sessao) {
      reply.status(401).send({ ok: false, erro: "Autenticação obrigatória para acesso à Ótica." });
      return null;
    }
    return sessao;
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
  // 4. CREDIÁRIO PRÓPRIO DO GRUPO (5 Cs DE CRÉDITO & PARCELAMENTO COM PIX)
  // --------------------------------------------------------------------------
  app.post("/api/otica/crediario/analisar", async (req, reply) => {
    const sessao = await exigirAutenticacao(req, reply);
    if (!sessao) return;

    const schema = z.object({
      clienteCpf: z.string(),
      clienteNome: z.string(),
      scoreMesaCredito: z.number().min(0).max(1000).default(750),
      rendaMensalCentavos: z.number().positive(),
      valorVendaCentavos: z.number().positive(),
      valorEntradaCentavos: z.number().nonnegative().optional(),
      numeroParcelasDesejadas: z.number().int().min(1).max(12),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados de crediário inválidos", detalhes: parsed.error.issues });
    }

    const resultado = analisarCrediarioProprio(parsed.data);
    return reply.send({ ok: true, resultado });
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
}
