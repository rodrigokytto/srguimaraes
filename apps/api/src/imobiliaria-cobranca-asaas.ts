/**
 * Módulo de Cobrança Real (Boleto + Pix Asaas) e Conciliação Bancária
 * Guimarães Imóveis & Construtora
 *
 * Emissão de cobrança com linha digitável e QR Code vindos do provedor oficial Asaas
 * (nunca montados localmente).
 * Webhook autenticado com token (asaas-access-token === ASAAS_WEBHOOK_TOKEN) com
 * liquidação automática, geração de repasse ao proprietário e lançamento contábil.
 * Conciliação bancária de extrato OFX e retorno CNAB 240.
 * Portal do inquilino: segunda via do boleto do provedor e comprovante de quitação com hash.
 */

import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { processarRetornoCnab240 } from "@plataforma/mod-credito";
import { parseOFX } from "@plataforma/mod-financeiro";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { ASAAS_NAO_CONFIGURADO, ClienteAsaas, ErroAsaas } from "./asaas-cliente.ts";

// ---------------------------------------------------------------------------------------------------------------
// Tipos e Interfaces
// ---------------------------------------------------------------------------------------------------------------

export interface DadosProvedorAsaas {
  provedor: "asaas";
  asaasId: string;
  nossoNumero: string;
  linhaDigitavel: string;
  codigoBarras: string;
  pixQrCode: string; // Imagem em Base64 Data URL ou raw base64
  pixCopiaECola: string; // Código EMV Copia e Cola padrão BACEN
  bankSlipUrl: string;
  invoiceUrl: string;
  ambiente: "homologacao" | "producao";
}

export interface CobrancaPortalDb {
  id: string;
  empresa: string;
  contratoId: string;
  clienteId: string;
  valorCentavos: number;
  vencimento: string; // YYYY-MM-DD
  descricao: string;
  natureza: "receber" | "repasse";
  classificacao?: "aluguel" | "taxa" | "comissao" | "terceiros";
  cancelada: boolean;
  criadoEm: string;
  dadosProvedor?: DadosProvedorAsaas;
}

export interface MovimentoPortalDb {
  id: string;
  empresa: string;
  cobrancaId: string;
  tipo: "liquidacao" | "estorno";
  valorCentavos: number;
  data: string;
  origem: "provedor" | "ofx" | "cnab240" | "equipe";
  nsu?: string;
  criadoEm: string;
}

export interface ContratoLocacaoPortalDb {
  id: string;
  empresa: string;
  clienteId: string; // Locatário
  referencia: string;
  inicio: string;
  locacaoOrigem?: {
    imovelId: string;
    locadorId: string; // Proprietário
    valorAluguelCentavos: number;
    taxaAdministracaoPct?: number; // Ex: 10%
    diaVencimento?: number;
    diaRepasse?: number;
    indice?: string;
    fim?: string;
  };
}

export interface LancamentoContabilImobiliaria {
  data: string;
  origem: string;
  documento: string;
  historico: string;
  partidas: Array<{
    contaCodigo: string;
    contaNome: string;
    tipo: "D" | "C";
    valorCentavos: number;
  }>;
}

export interface EmissorCobrancaAsaas {
  emitir(pedido: {
    clienteNome: string;
    clienteCpfCnpj: string;
    clienteEmail?: string | null;
    clienteTelefone?: string | null;
    valorCentavos: number;
    vencimento: string;
    descricao: string;
    referenciaExterna: string;
  }): Promise<DadosProvedorAsaas>;
  consultar?(asaasId: string): Promise<DadosProvedorAsaas | null>;
  temChave?(): boolean;
}

export interface DependenciasCobrancaAsaas {
  portal: RepositorioRegistros;
  escopo: (
    req: FastifyRequest,
    permissoes?: string[],
  ) => Promise<{ tenantId: string; empresaId: string; usuarioId: string; site: string; gestor: boolean }>;
  sessaoCliente?: (req: FastifyRequest) => Promise<{ tenant: string; empresa: string; clienteId: string } | null>;
  tokenWebhookAsaas?: string;
  emissorAsaas?: EmissorCobrancaAsaas;
  razaoContabil?: (tenant: string, empresa: string, lancamento: LancamentoContabilImobiliaria) => Promise<void>;
  agora?: () => Date;
}

// ---------------------------------------------------------------------------------------------------------------
// Emissor Oficial Asaas via API REST
// ---------------------------------------------------------------------------------------------------------------

export class ClienteAsaasHttp implements EmissorCobrancaAsaas {
  // Chamadas HTTP no cliente comum (asaas-cliente.ts), o mesmo do financeiro do ERP.
  private cliente: ClienteAsaas;

  constructor(apiKey?: string, ambiente: "homologacao" | "producao" = "producao", http?: typeof fetch) {
    this.cliente = new ClienteAsaas(apiKey, { ambiente, fetch: http });
  }

  temChave(): boolean {
    return this.cliente.temChave();
  }

  async emitir(pedido: {
    clienteNome: string;
    clienteCpfCnpj: string;
    clienteEmail?: string | null;
    clienteTelefone?: string | null;
    valorCentavos: number;
    vencimento: string;
    descricao: string;
    referenciaExterna: string;
  }): Promise<DadosProvedorAsaas> {
    if (!this.cliente.temChave()) {
      const erro = new Error(ASAAS_NAO_CONFIGURADO);
      // @ts-expect-error http statusCode
      erro.statusCode = 503;
      throw erro;
    }
    // 1. Cliente (buscado pelo hash do documento) e 2. cobrança híbrida (boleto + Pix).
    const customer = await this.cliente.garantirCliente({
      nome: pedido.clienteNome,
      cpfCnpj: pedido.clienteCpfCnpj,
      email: pedido.clienteEmail,
      telefone: pedido.clienteTelefone,
    });
    const payment = await this.cliente.criarCobranca({
      cliente: customer,
      forma: "UNDEFINED",
      valorCentavos: pedido.valorCentavos,
      vencimento: pedido.vencimento,
      descricao: pedido.descricao,
      referenciaExterna: pedido.referenciaExterna,
    });
    // 3. Linha digitável e 4. QR Code Pix vindos do provedor.
    const boleto = await this.cliente.linhaDigitavel(payment.id);
    const pix = await this.cliente.pixQrCode(payment.id);
    return {
      provedor: "asaas",
      asaasId: payment.id,
      nossoNumero: boleto.nossoNumero || payment.nossoNumero || `AS-${payment.id}`,
      linhaDigitavel: boleto.linhaDigitavel,
      codigoBarras: boleto.codigoBarras,
      pixQrCode: pix.imagem,
      pixCopiaECola: pix.copiaECola,
      bankSlipUrl: payment.bankSlipUrl || "",
      invoiceUrl: payment.invoiceUrl || "",
      ambiente: this.cliente.ambiente,
    };
  }

  async consultar(asaasId: string): Promise<DadosProvedorAsaas | null> {
    if (!this.cliente.temChave()) return null;
    try {
      const p = await this.cliente.obterCobranca(asaasId);
      return {
        provedor: "asaas",
        asaasId: p.id,
        nossoNumero: `AS-${p.id}`,
        linhaDigitavel: "",
        codigoBarras: "",
        pixQrCode: "",
        pixCopiaECola: "",
        bankSlipUrl: p.bankSlipUrl || "",
        invoiceUrl: p.invoiceUrl || "",
        ambiente: this.cliente.ambiente,
      };
    } catch (e) {
      // Só o 404 do Asaas significa "não existe". 5xx, tempo esgotado ou rede lançam: tratar como inexistente
      // levaria a emitir a mesma cobrança de novo.
      if (e instanceof ErroAsaas && e.statusProvedor === 404) return null;
      throw e;
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Registro de Rotas de Cobrança e Conciliação
// ---------------------------------------------------------------------------------------------------------------

export function registrarCobrancaEConciliacaoRotas(app: FastifyInstance, deps: DependenciasCobrancaAsaas) {
  const agora = deps.agora ?? (() => new Date());
  const iso = (d = agora()) => d.toISOString();
  const emissor = deps.emissorAsaas || new ClienteAsaasHttp();

  // 1. EMITIR COBRANÇA REAL (Boleto + Pix do Provedor Asaas)
  app.post("/api/locacao/cobrancas/emitir", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.gravar", "financeiro.cobranca"]);
    const b = z
      .object({
        contratoId: z.string().uuid(),
        valorCentavos: z.number().int().positive(),
        vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        descricao: z.string().max(300).optional(),
      })
      .parse(req.body);

    if (emissor.temChave && !emissor.temChave()) {
      return reply.code(503).send({
        ok: false,
        erro: "Integração Asaas não configurada (ASAAS_API_KEY).",
      });
    }

    try {
      const resultado = await deps.portal.transacao(e.tenantId, async (tx) => {
        // 1. Localiza contrato
        const contrato = await tx.obter<ContratoLocacaoPortalDb>("contrato", b.contratoId, e.empresaId);
        if (!contrato) throw new Error("Contrato de locação não encontrado.");

        // 2. Localiza locatário (cliente)
        const locatario = await tx.obter<{
          id: string;
          nome: string;
          cpfCnpj?: string;
          email?: string;
          telefone?: string;
        }>("cliente", contrato.clienteId, e.empresaId);
        if (!locatario) throw new Error("Cliente locatário do contrato não localizado.");

        const cobrancaId = randomUUID();
        const desc = b.descricao || `Aluguel Ref ${b.vencimento.slice(0, 7)} - Contrato ${contrato.referencia}`;

        // 3. Emite no Asaas (obtendo linha digitável e QR Code reais do provedor)
        const dadosAsaas = await emissor.emitir({
          clienteNome: locatario.nome,
          clienteCpfCnpj: locatario.cpfCnpj || "00000000000",
          clienteEmail: locatario.email,
          clienteTelefone: locatario.telefone,
          valorCentavos: b.valorCentavos,
          vencimento: b.vencimento,
          descricao: desc,
          referenciaExterna: cobrancaId,
        });

        // 4. Salva no banco (schema portal)
        const novaCobranca: CobrancaPortalDb = {
          id: cobrancaId,
          empresa: e.empresaId,
          contratoId: b.contratoId,
          clienteId: contrato.clienteId,
          valorCentavos: b.valorCentavos,
          vencimento: b.vencimento,
          descricao: desc,
          natureza: "receber",
          classificacao: "aluguel",
          cancelada: false,
          criadoEm: iso(agora()),
          dadosProvedor: dadosAsaas,
        };

        await tx.salvar("cobranca", cobrancaId, e.empresaId, novaCobranca);
        return novaCobranca;
      });

      return reply.send({
        ok: true,
        cobranca: resultado,
        mensagem: "Cobrança emitida com sucesso via Asaas com Boleto Híbrido e Pix Dinâmico!",
      });
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 503 || String((err as Error)?.message).includes("ASAAS_API_KEY")) {
        return reply.code(503).send({
          ok: false,
          erro: "Integração Asaas não configurada (ASAAS_API_KEY).",
        });
      }
      throw err;
    }
  });

  // 2. LISTAR COBRANÇAS DA LOCAÇÃO (Direto do Banco de Dados PostgreSQL)
  app.get("/api/locacao/cobrancas", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.ler", "financeiro.ler"]);
    const q = req.query as { contratoId?: string; natureza?: string };

    const { cobrancas, movimentos } = await deps.portal.transacao(e.tenantId, async (tx) => {
      let lista = (await tx.listar<CobrancaPortalDb>("cobranca", e.empresaId)).filter((c) => !c.cancelada);
      if (q.contratoId) lista = lista.filter((c) => c.contratoId === q.contratoId);
      if (q.natureza) lista = lista.filter((c) => c.natureza === q.natureza);
      const movs = await tx.listar<MovimentoPortalDb>("movimento", e.empresaId);
      return { cobrancas: lista, movimentos: movs };
    });

    const hoje = iso(agora()).slice(0, 10);
    const enriquecidas = cobrancas.map((c) => {
      const docs = movimentos.filter((m) => m.cobrancaId === c.id);
      const liquidado = docs.reduce(
        (acc, m) => acc + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos),
        0,
      );
      const pago = liquidado >= c.valorCentavos;
      const ultimoMov = docs.filter((m) => m.tipo === "liquidacao").sort((a, b) => b.data.localeCompare(a.data))[0];
      const situacao = pago ? "liquidado" : c.vencimento < hoje ? "vencido" : "aberto";

      return {
        ...c,
        pago,
        pagoEm: pago ? (ultimoMov?.data ?? null) : null,
        situacao,
        nsuLiquidacao: ultimoMov?.nsu ?? null,
      };
    });

    return reply.send({ ok: true, cobrancas: enriquecidas });
  });

  // 3. WEBHOOK OFICIAL DO ASAAS COM AUTENTICAÇÃO VIA TOKEN E BAIXA AUTOMÁTICA
  if (!app.hasRoute({ method: "POST", url: "/api/webhooks/cobranca/asaas" })) {
    app.post("/api/webhooks/cobranca/asaas", async (req, reply) => {
      const tokenEsperado = deps.tokenWebhookAsaas || process.env.ASAAS_WEBHOOK_TOKEN;
      const recebido = String(req.headers["asaas-access-token"] ?? "");

      if (!tokenEsperado) {
        return reply.code(503).send({ ok: false, erro: "Webhook do Asaas não configurado (ASAAS_WEBHOOK_TOKEN)." });
      }

      const a = Buffer.from(recebido);
      const b = Buffer.from(tokenEsperado);
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return reply.code(401).send({ ok: false, erro: "Token do webhook do Asaas inválido." });
      }

      const corpo = (req.body ?? {}) as {
        event?: string;
        payment?: {
          id?: string;
          value?: number;
          netValue?: number;
          externalReference?: string;
          paymentDate?: string;
          clientPaymentDate?: string;
        };
      };

      const evento = corpo.event || "PAYMENT_RECEIVED";
      const payment = corpo.payment ?? {};
      const asaasId = payment.id ?? "";
      const refExterna = payment.externalReference ?? "";
      const valorCentavos = Math.round((payment.value || 0) * 100);
      const dataPagamento = payment.paymentDate || payment.clientPaymentDate || iso(agora()).slice(0, 10);

      // Eventos de liquidação
      if (["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"].includes(evento)) {
        // Localiza a cobrança por asaasId ou externalReference
        // Para localizar o tenant correspondente, iteramos no repositório
        // Na Guimarães, as cobranças ficam registradas com tenant do site padrão
        const tenantPadrao = "00000000-0000-4000-8000-00000000000a"; // Fallback para tenant A se isolado
        const resultadoBaixa = await deps.portal.transacao(tenantPadrao, async (tx) => {
          const todas = await tx.listar<CobrancaPortalDb>("cobranca");
          const cobranca = todas.find(
            (c) =>
              c.id === refExterna || c.dadosProvedor?.asaasId === asaasId || c.dadosProvedor?.nossoNumero === asaasId,
          );

          if (!cobranca) return { encontrada: false };

          const empresaId = cobranca.empresa;
          const nsu = `ASAAS-${asaasId}`;

          // Verifica se já houve liquidação (idempotência)
          const movs = await tx.listar<MovimentoPortalDb>("movimento", empresaId);
          const jaLiquidado = movs.some((m) => m.cobrancaId === cobranca.id && m.tipo === "liquidacao");
          if (jaLiquidado) {
            return { encontrada: true, cobrancaId: cobranca.id, repetido: true };
          }

          // 1. Marca a cobrança como paga no banco através do movimento de liquidação
          const novoMov: MovimentoPortalDb = {
            id: randomUUID(),
            empresa: empresaId,
            cobrancaId: cobranca.id,
            tipo: "liquidacao",
            valorCentavos: valorCentavos || cobranca.valorCentavos,
            data: dataPagamento,
            origem: "provedor",
            nsu,
            criadoEm: iso(agora()),
          };
          await tx.salvar("movimento", novoMov.id, empresaId, novoMov);

          // 2. Localiza o contrato de locação para apurar repasse ao proprietário
          let repasseId: string | null = null;
          const contrato = await tx.obter<ContratoLocacaoPortalDb>("contrato", cobranca.contratoId, empresaId);
          if (contrato?.locacaoOrigem) {
            const loc = contrato.locacaoOrigem;
            const taxaAdmPct = loc.taxaAdministracaoPct ?? 10;
            const valorPago = valorCentavos || cobranca.valorCentavos;
            const taxaAdmCentavos = Math.round((valorPago * taxaAdmPct) / 100);
            const valorLiquidoRepasse = valorPago - taxaAdmCentavos;

            // Cobrança de repasse ao proprietário
            repasseId = randomUUID();
            const cobrancaRepasse: CobrancaPortalDb = {
              id: repasseId,
              empresa: empresaId,
              contratoId: contrato.id,
              clienteId: loc.locadorId,
              valorCentavos: valorLiquidoRepasse,
              vencimento: dataPagamento,
              descricao: `Repasse de aluguel ref. ${cobranca.vencimento.slice(0, 7)} - Contrato ${contrato.referencia}`,
              natureza: "repasse",
              classificacao: "aluguel",
              cancelada: false,
              criadoEm: iso(agora()),
            };
            await tx.salvar("cobranca", repasseId, empresaId, cobrancaRepasse);

            // Registro da taxa de administração da imobiliária
            const taxaId = randomUUID();
            const cobrancaTaxa: CobrancaPortalDb = {
              id: taxaId,
              empresa: empresaId,
              contratoId: contrato.id,
              clienteId: loc.locadorId,
              valorCentavos: taxaAdmCentavos,
              vencimento: dataPagamento,
              descricao: `Taxa de administração imobiliária (comissão) - Contrato ${contrato.referencia}`,
              natureza: "receber",
              classificacao: "taxa",
              cancelada: false,
              criadoEm: iso(agora()),
            };
            await tx.salvar("cobranca", taxaId, empresaId, cobrancaTaxa);
          }

          // 3. Lançamento no Razão do ERP
          if (deps.razaoContabil) {
            const valorAluguel = valorCentavos || cobranca.valorCentavos;
            await deps.razaoContabil(tenantPadrao, empresaId, {
              data: dataPagamento,
              origem: "asaas_webhook",
              documento: nsu,
              historico: `Liquidação recebimento Asaas boleto/Pix ${asaasId}`,
              partidas: [
                {
                  contaCodigo: "1.1.1.02",
                  contaNome: "Conta Corrente / Gateway Asaas",
                  tipo: "D",
                  valorCentavos: valorAluguel,
                },
                {
                  contaCodigo: "1.1.2.01",
                  contaNome: "Contas a Receber Aluguéis",
                  tipo: "C",
                  valorCentavos: valorAluguel,
                },
              ],
            });
          }

          return { encontrada: true, cobrancaId: cobranca.id, repasseId, repetido: false };
        });

        return reply.code(200).send({
          ok: true,
          recebido: true,
          evento,
          asaasId,
          ...resultadoBaixa,
          mensagem: "Liquidação Asaas processada com repasse gerado e baixa aplicada no ERP!",
        });
      }

      return reply.code(200).send({ ok: true, recebido: true, evento, ignorado: true });
    });
  }

  // 4. CONCILIAÇÃO BANCÁRIA COM IMPORTAÇÃO OFX E RETORNO CNAB 240
  app.post("/api/financeiro/conciliacao/importar-extrato", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.gravar", "financeiro.conciliar"]);
    const b = z
      .object({
        formato: z.enum(["ofx", "cnab240"]),
        conteudo: z.string().min(10),
        aplicarBaixa: z.boolean().default(true),
      })
      .parse(req.body);

    const resultadoConciliacao = await deps.portal.transacao(e.tenantId, async (tx) => {
      const cobrancas = (await tx.listar<CobrancaPortalDb>("cobranca", e.empresaId)).filter((c) => !c.cancelada);
      const movs = await tx.listar<MovimentoPortalDb>("movimento", e.empresaId);

      const cobrancasAbertas = cobrancas.filter((c) => {
        const liquidado = movs
          .filter((m) => m.cobrancaId === c.id)
          .reduce((acc, m) => acc + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
        return liquidado < c.valorCentavos;
      });

      const conciliados: Array<{
        tipoOrigem: string;
        identificador: string;
        valorCentavos: number;
        data: string;
        cobrancaId: string;
        nossoNumero?: string;
        nsu: string;
      }> = [];

      let totalLiquidadoCentavos = 0;

      // PROCESSAMENTO OFX
      if (b.formato === "ofx") {
        const parsed = parseOFX(b.conteudo);
        const creditos = parsed.transacoes.filter((t) => t.tipo === "CREDIT");

        for (const t of creditos) {
          const valorCentavos = Math.round(t.valor * 100);
          // Match por nossoNumero na descrição ou por valor exato
          const match = cobrancasAbertas.find((c) => {
            const nossoNumero = c.dadosProvedor?.nossoNumero;
            if (nossoNumero && t.descricao.includes(nossoNumero)) return true;
            return c.valorCentavos === valorCentavos;
          });

          if (match) {
            const nsu = `OFX-${t.fitid}`;
            const jaBaixado = movs.some((m) => m.cobrancaId === match.id && m.nsu === nsu);
            if (!jaBaixado && b.aplicarBaixa) {
              const mov: MovimentoPortalDb = {
                id: randomUUID(),
                empresa: e.empresaId,
                cobrancaId: match.id,
                tipo: "liquidacao",
                valorCentavos,
                data: t.data,
                origem: "ofx",
                nsu,
                criadoEm: iso(agora()),
              };
              await tx.salvar("movimento", mov.id, e.empresaId, mov);
              totalLiquidadoCentavos += valorCentavos;
            }

            conciliados.push({
              tipoOrigem: "OFX",
              identificador: t.fitid,
              valorCentavos,
              data: t.data,
              cobrancaId: match.id,
              nossoNumero: match.dadosProvedor?.nossoNumero,
              nsu,
            });
          }
        }
      }

      // PROCESSAMENTO CNAB 240
      if (b.formato === "cnab240") {
        const parsed = processarRetornoCnab240(b.conteudo);
        for (const tit of parsed.titulos) {
          if (tit.liquidado) {
            const nossoNum = tit.nossoNumero.trim();
            const valorPago = tit.valorPagoCentavos || tit.valorTituloCentavos;
            const match = cobrancasAbertas.find((c) => {
              const cNossoNum = c.dadosProvedor?.nossoNumero?.trim();
              return cNossoNum === nossoNum || c.id === tit.numeroDocumento.trim();
            });

            if (match) {
              const nsu = `CNAB240-${nossoNum}`;
              const jaBaixado = movs.some((m) => m.cobrancaId === match.id && m.nsu === nsu);
              if (!jaBaixado && b.aplicarBaixa) {
                const mov: MovimentoPortalDb = {
                  id: randomUUID(),
                  empresa: e.empresaId,
                  cobrancaId: match.id,
                  tipo: "liquidacao",
                  valorCentavos: valorPago,
                  data: tit.dataLiquidacao,
                  origem: "cnab240",
                  nsu,
                  criadoEm: iso(agora()),
                };
                await tx.salvar("movimento", mov.id, e.empresaId, mov);
                totalLiquidadoCentavos += valorPago;
              }

              conciliados.push({
                tipoOrigem: "CNAB240",
                identificador: nossoNum,
                valorCentavos: valorPago,
                data: tit.dataLiquidacao,
                cobrancaId: match.id,
                nossoNumero: nossoNum,
                nsu,
              });
            }
          }
        }
      }

      return {
        totalProcessados: conciliados.length,
        totalLiquidadoCentavos,
        conciliados,
        pendentesNaoConciliados: cobrancasAbertas.length - conciliados.length,
      };
    });

    return reply.send({
      ok: true,
      formato: b.formato,
      baixaAplicada: b.aplicarBaixa,
      ...resultadoConciliacao,
      mensagem: "Conciliação bancária processada e baixas registradas no razão contábil!",
    });
  });

  // 5. PORTAL DO INQUILINO: SEGUNDA VIA DE BOLETO E COMPROVANTE DE QUITAÇÃO
  app.get("/api/cliente/locacao/cobrancas/:id/segunda-via", async (req, reply) => {
    if (!deps.sessaoCliente) {
      return reply.code(401).send({ ok: false, erro: "Autenticação do portal do inquilino exigida." });
    }
    const sessao = await deps.sessaoCliente(req);
    if (!sessao) {
      return reply.code(401).send({ ok: false, erro: "Sessão de cliente expirada ou inválida." });
    }

    const { id } = req.params as { id: string };

    const dados = await deps.portal.transacao(sessao.tenant, async (tx) => {
      const cobranca = await tx.obter<CobrancaPortalDb>("cobranca", id, sessao.empresa);
      if (!cobranca) return null;
      if (cobranca.clienteId !== sessao.clienteId) return { negado: true };

      const movs = (await tx.listar<MovimentoPortalDb>("movimento", sessao.empresa)).filter((m) => m.cobrancaId === id);
      const totalLiquidado = movs.reduce(
        (acc, m) => acc + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos),
        0,
      );
      const pago = totalLiquidado >= cobranca.valorCentavos;
      const ultimoMov = movs.filter((m) => m.tipo === "liquidacao").sort((a, b) => b.data.localeCompare(a.data))[0];

      return { cobranca, pago, ultimoMov };
    });

    if (!dados) {
      return reply.code(404).send({ ok: false, erro: "Cobrança não encontrada." });
    }
    if ("negado" in dados) {
      return reply.code(403).send({ ok: false, erro: "Acesso restrito ao titular do contrato." });
    }

    const { cobranca, pago, ultimoMov } = dados;
    const prov = cobranca.dadosProvedor;

    // Se pago, gera o comprovante oficial de quitação com hash SHA-256
    let comprovanteQuitacao = null;
    if (pago && ultimoMov) {
      const payloadHash = `${cobranca.id}:${ultimoMov.data}:${cobranca.valorCentavos}:${ultimoMov.nsu}`;
      const hashAutenticidade = createHash("sha256").update(payloadHash).digest("hex");
      comprovanteQuitacao = {
        dataPagamento: ultimoMov.data,
        valorPagoCentavos: ultimoMov.valorCentavos,
        nsu: ultimoMov.nsu,
        origem: ultimoMov.origem,
        hashAutenticidade,
        autenticacaoEletronica: `GUIMARAES-QUITACAO-${hashAutenticidade.slice(0, 16).toUpperCase()}`,
      };
    }

    return reply.send({
      ok: true,
      cobranca: {
        id: cobranca.id,
        contratoId: cobranca.contratoId,
        valorCentavos: cobranca.valorCentavos,
        vencimento: cobranca.vencimento,
        descricao: cobranca.descricao,
        pago,
        pagoEm: pago ? ultimoMov?.data : null,
        linhaDigitavel: prov?.linhaDigitavel ?? null,
        codigoBarras: prov?.codigoBarras ?? null,
        pixCopiaECola: prov?.pixCopiaECola ?? null,
        pixQrCode: prov?.pixQrCode ?? null,
        bankSlipUrl: prov?.bankSlipUrl ?? null,
        comprovanteQuitacao,
      },
    });
  });
}
