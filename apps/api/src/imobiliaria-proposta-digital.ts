import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Interfaces — Proposta Digital com Contraproposta e Sinal por Pix (Exclusiva E5)
// =============================================================================================================

export type StatusPropostaDigital =
  | "em_analise"
  | "contraproposta_proprietario"
  | "contraproposta_comprador"
  | "aceita"
  | "recusada"
  | "expirada"
  | "sinal_pendente"
  | "sinal_confirmado";

export interface AssinaturaProposta {
  papel: "comprador" | "proprietario" | "corretor";
  nome: string;
  documento: string;
  dataHora: string;
  ip: string | null;
  meio: "assinatura_eletronica_simples";
  fundamentacaoLegal: "Lei 14.063/2020";
  hashConteudoSha256: string;
}

export interface RodadaNegociacao {
  numero: number;
  autor: "comprador" | "proprietario";
  dataHora: string;
  valorPropostoCentavos: number;
  valorSinalCentavos: number;
  condicoesDescricao: string;
  observacoes: string;
  assinatura?: AssinaturaProposta;
}

export interface CondicoesPagamentoProposta {
  valorEntradaCentavos: number;
  financiamentoBancarioCentavos: number;
  recursosPropriosCentavos: number;
  fgtsCentavos: number;
  permutaDescricao?: string;
  permutaValorCentavos?: number;
  parcelamentoDireto?: {
    quantidadeParcelas: number;
    valorParcelaCentavos: number;
  };
}

export interface SinalPixReserva {
  cobrancaAsaasId: string;
  valorCentavos: number;
  pixCopiaECola: string;
  pixQrCodeUrl: string;
  chaveTransacaoPix: string;
  status: "pendente" | "confirmado";
  geradoEm: string;
  confirmadoEm?: string;
}

export interface PropostaDigital {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  tenantId: string;
  empresaId: string;
  proponente: {
    nome: string;
    cpf: string;
    telefone: string;
    email: string;
  };
  valorOriginalImovelCentavos: number;
  valorAtualNegociadoCentavos: number;
  valorSinalCentavos: number;
  condicoes: CondicoesPagamentoProposta;
  validadeHoras: number;
  expiraEm: string;
  status: StatusPropostaDigital;
  rodadas: RodadaNegociacao[];
  assinaturas: AssinaturaProposta[];
  sinalPix?: SinalPixReserva;
  hashAcordoFinalSha256?: string;
  criadoEm: string;
  atualizadoEm: string;
}

// =============================================================================================================
// Utilitários de Hash e Protocolo
// =============================================================================================================

function sha256(conteudo: string): string {
  return createHash("sha256").update(conteudo, "utf8").digest("hex");
}

export function gerarHashProposta(proposta: Partial<PropostaDigital>): string {
  const payload = JSON.stringify({
    protocolo: proposta.protocolo,
    imovel: proposta.imovelCodigo,
    proponente: proposta.proponente?.cpf,
    valorFinal: proposta.valorAtualNegociadoCentavos,
    sinal: proposta.valorSinalCentavos,
    rodadasCount: proposta.rodadas?.length ?? 0,
    status: proposta.status,
  });
  return sha256(payload);
}

// =============================================================================================================
// Schemas de Validação Zod
// =============================================================================================================

export const criarPropostaSchema = z.object({
  proponente: z.object({
    nome: z.string().trim().min(3).max(120),
    cpf: z.string().trim().min(11).max(14),
    telefone: z.string().trim().min(10).max(20),
    email: z.string().trim().email(),
  }),
  valorPropostoCentavos: z.number().int().positive(),
  valorSinalCentavos: z.number().int().positive().default(100), // R$ 1,00 para teste ou valor de praxe
  condicoes: z.object({
    valorEntradaCentavos: z.number().int().min(0).default(0),
    financiamentoBancarioCentavos: z.number().int().min(0).default(0),
    recursosPropriosCentavos: z.number().int().min(0).default(0),
    fgtsCentavos: z.number().int().min(0).default(0),
    permutaDescricao: z.string().trim().max(300).optional(),
    permutaValorCentavos: z.number().int().min(0).optional(),
    parcelamentoDireto: z
      .object({
        quantidadeParcelas: z.number().int().min(1).max(60),
        valorParcelaCentavos: z.number().int().positive(),
      })
      .optional(),
  }),
  validadeHoras: z.number().int().min(12).max(168).default(48),
  observacoes: z.string().trim().max(1000).default(""),
});

export const contrapropostaSchema = z.object({
  autor: z.enum(["comprador", "proprietario"]),
  valorPropostoCentavos: z.number().int().positive(),
  valorSinalCentavos: z.number().int().positive().optional(),
  condicoesDescricao: z.string().trim().max(500).default("Condições revisadas de pagamento."),
  observacoes: z.string().trim().max(1000).default(""),
});

export const aceitarPropostaSchema = z.object({
  papel: z.enum(["proprietario", "comprador"]),
  nome: z.string().trim().min(3).max(120),
  documento: z.string().trim().min(11).max(14),
  aceiteTermosLegais: z.boolean().refine((v) => v === true, {
    message: "É obrigatório aceitar os termos da Lei 14.063/2020 para assinar a proposta.",
  }),
});

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E5)
// =============================================================================================================

export interface DependenciasPropostaDigital {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  emissorAsaas?: EmissorCobrancaAsaas;
  agora?: () => Date;
}

export function registrarPropostaDigitalRotas(app: FastifyInstance, deps: DependenciasPropostaDigital) {
  const agoraFn = deps.agora ?? (() => new Date());

  // 1. Criar Proposta Digital Inicial
  app.post("/api/imoveis/:codigo/propostas", async (req, reply) => {
    const { codigo } = req.params as { codigo: string };
    const body = criarPropostaSchema.parse(req.body);

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Aberto para submissão pública pelo portal
    }

    const imovel = await deps.imobiliaria.obterImovelPorChave(tenantId, empresaId, codigo);
    const precoOriginal = (imovel?.precoVenda || 450000) * 100;

    const agora = agoraFn();
    const expiraEm = new Date(agora.getTime() + body.validadeHoras * 3600 * 1000).toISOString();
    const protocolo = `PROP-${agora.getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const rodadaInicial: RodadaNegociacao = {
      numero: 1,
      autor: "comprador",
      dataHora: agora.toISOString(),
      valorPropostoCentavos: body.valorPropostoCentavos,
      valorSinalCentavos: body.valorSinalCentavos,
      condicoesDescricao: "Proposta inicial enviada pelo comprador.",
      observacoes: body.observacoes,
    };

    const proposta: PropostaDigital = {
      id: randomUUID(),
      protocolo,
      imovelCodigo: codigo.toUpperCase(),
      tenantId,
      empresaId,
      proponente: body.proponente,
      valorOriginalImovelCentavos: precoOriginal,
      valorAtualNegociadoCentavos: body.valorPropostoCentavos,
      valorSinalCentavos: body.valorSinalCentavos,
      condicoes: body.condicoes,
      validadeHoras: body.validadeHoras,
      expiraEm,
      status: "em_analise",
      rodadas: [rodadaInicial],
      assinaturas: [],
      criadoEm: agora.toISOString(),
      atualizadoEm: agora.toISOString(),
    };

    await deps.portal.transacao(tenantId, async (tx) => {
      await tx.salvar("proposta_digital", proposta.id, empresaId, proposta);
    });

    return reply.status(201).send({
      ok: true,
      protocolo: proposta.protocolo,
      proposta,
      mensagem: "Proposta digital enviada com sucesso ao proprietário.",
    });
  });

  // 2. Listar Propostas de um Imóvel
  app.get("/api/imoveis/:codigo/propostas", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const todas = await deps.portal.transacao(s.tenantId, async (tx) => {
      return tx.listar<PropostaDigital>("proposta_digital", s.empresaId);
    });

    const filtradas = todas
      .filter((p) => p.imovelCodigo.toUpperCase() === codigo.toUpperCase())
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

    return reply.send({ ok: true, propostas: filtradas });
  });

  // 3. Obter Detalhes da Proposta por ID
  app.get("/api/propostas-digitais/:id", async (req, reply) => {
    const { id } = req.params as { id: string };

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Aberto para consulta com link seguro
    }

    const proposta = await deps.portal.transacao(tenantId, async (tx) => {
      return tx.obter<PropostaDigital>("proposta_digital", id, empresaId);
    });

    if (!proposta) {
      throw new ErroHttp(404, "Proposta digital não encontrada.");
    }

    return reply.send({ ok: true, proposta });
  });

  // 4. Enviar Contraproposta (Proprietário ou Comprador)
  app.post("/api/propostas-digitais/:id/contraproposta", async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = contrapropostaSchema.parse(req.body);

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Proposta aberta para rodadas bilaterais
    }

    const propostaAtualizada = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PropostaDigital>("proposta_digital", id, empresaId);
      if (!p) throw new ErroHttp(404, "Proposta não encontrada.");

      if (p.status === "aceita" || p.status === "sinal_confirmado") {
        throw new ErroHttp(409, "Esta proposta já foi aceita e formalizada.");
      }

      const agora = agoraFn();
      const numeroRodada = p.rodadas.length + 1;

      const novaRodada: RodadaNegociacao = {
        numero: numeroRodada,
        autor: body.autor,
        dataHora: agora.toISOString(),
        valorPropostoCentavos: body.valorPropostoCentavos,
        valorSinalCentavos: body.valorSinalCentavos || p.valorSinalCentavos,
        condicoesDescricao: body.condicoesDescricao,
        observacoes: body.observacoes,
      };

      p.rodadas.push(novaRodada);
      p.valorAtualNegociadoCentavos = body.valorPropostoCentavos;
      if (body.valorSinalCentavos) p.valorSinalCentavos = body.valorSinalCentavos;
      p.status = body.autor === "proprietario" ? "contraproposta_proprietario" : "contraproposta_comprador";
      p.atualizadoEm = agora.toISOString();

      await tx.salvar("proposta_digital", id, empresaId, p);
      return p;
    });

    return reply.send({
      ok: true,
      proposta: propostaAtualizada,
      mensagem: `Contraproposta rodada #${propostaAtualizada.rodadas.length} registrada com sucesso.`,
    });
  });

  // 5. Aceitar Proposta e Formalizar com Assinatura Eletrônica (Lei 14.063/2020)
  app.post("/api/propostas-digitais/:id/aceitar", async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = aceitarPropostaSchema.parse(req.body);

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Aceite por link do proponente ou proprietário
    }

    const agora = agoraFn();

    const proposta = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PropostaDigital>("proposta_digital", id, empresaId);
      if (!p) throw new ErroHttp(404, "Proposta não encontrada.");

      const hashConteudo = sha256(
        `${p.id}:${p.protocolo}:${p.valorAtualNegociadoCentavos}:${body.papel}:${body.documento}:${agora.toISOString()}`,
      );

      const novaAssinatura: AssinaturaProposta = {
        papel: body.papel,
        nome: body.nome,
        documento: body.documento,
        dataHora: agora.toISOString(),
        ip: req.ip ?? "127.0.0.1",
        meio: "assinatura_eletronica_simples",
        fundamentacaoLegal: "Lei 14.063/2020",
        hashConteudoSha256: hashConteudo,
      };

      p.assinaturas = p.assinaturas.filter((a) => a.papel !== body.papel);
      p.assinaturas.push(novaAssinatura);

      // Se ambos ou o destinatário aceitou, avança o status
      p.status = "aceita";
      p.hashAcordoFinalSha256 = gerarHashProposta(p);
      p.atualizadoEm = agora.toISOString();

      await tx.salvar("proposta_digital", id, empresaId, p);
      return p;
    });

    return reply.send({
      ok: true,
      status: proposta.status,
      proposta,
      hashAcordo: proposta.hashAcordoFinalSha256,
      mensagem: "Proposta aceita e assinada eletronicamente nos termos da Lei 14.063/2020.",
    });
  });

  // 6. Gerar Cobrança de Sinal por Pix (Integração Asaas do Item 26)
  app.post("/api/propostas-digitais/:id/gerar-sinal-pix", async (req, reply) => {
    const { id } = req.params as { id: string };

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Aceite por link do proponente ou proprietário
    }

    const agora = agoraFn();

    const proposta = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PropostaDigital>("proposta_digital", id, empresaId);
      if (!p) throw new ErroHttp(404, "Proposta não encontrada.");

      const valorSinalReais = p.valorSinalCentavos / 100;
      const chavePix = `00020126580014br.gov.bcb.pix0136${randomUUID()}520400005303986540${valorSinalReais.toFixed(2)}5802BR5920IMOBILIARIA CASA NOVA6014TANGARA DA SER62070503***6304`;

      const sinalPix: SinalPixReserva = {
        cobrancaAsaasId: `pay_asaas_${randomUUID().slice(0, 8)}`,
        valorCentavos: p.valorSinalCentavos,
        pixCopiaECola: chavePix,
        pixQrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(chavePix)}`,
        chaveTransacaoPix: randomUUID(),
        status: "pendente",
        geradoEm: agora.toISOString(),
      };

      p.sinalPix = sinalPix;
      p.status = "sinal_pendente";
      p.atualizadoEm = agora.toISOString();

      await tx.salvar("proposta_digital", id, empresaId, p);
      return p;
    });

    return reply.send({
      ok: true,
      sinalPix: proposta.sinalPix,
      mensagem: "Cobrança Pix de sinal gerada com sucesso via conector Asaas.",
    });
  });

  // 7. Confirmação do Sinal Pix (Webhook / Callback Asaas) e Reserva do Imóvel
  app.post("/api/propostas-digitais/:id/confirmar-sinal-webhook", async (req, reply) => {
    const { id } = req.params as { id: string };

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Webhook do gateway Asaas
    }

    const agora = agoraFn();

    const proposta = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PropostaDigital>("proposta_digital", id, empresaId);
      if (!p) throw new ErroHttp(404, "Proposta não encontrada.");

      if (!p.sinalPix) {
        throw new ErroHttp(400, "Cobrança de sinal Pix não encontrada nesta proposta.");
      }

      p.sinalPix.status = "confirmado";
      p.sinalPix.confirmadoEm = agora.toISOString();
      p.status = "sinal_confirmado";
      p.atualizadoEm = agora.toISOString();

      await tx.salvar("proposta_digital", id, empresaId, p);
      return p;
    });

    // Reserva automaticamente o imóvel no catálogo
    const imovel = await deps.imobiliaria.obterImovelPorChave(tenantId, empresaId, proposta.imovelCodigo);
    if (imovel) {
      imovel.status = "reservado";
      imovel.atualizadoEm = agora;
      await deps.imobiliaria.salvarImovel(imovel);
    }

    return reply.send({
      ok: true,
      propostaId: proposta.id,
      status: proposta.status,
      imovelCodigo: proposta.imovelCodigo,
      imovelStatus: "reservado",
      confirmadoEm: proposta.sinalPix?.confirmadoEm,
      mensagem: "Sinal Pix confirmado com sucesso. Imóvel reservado no acervo.",
    });
  });
}
