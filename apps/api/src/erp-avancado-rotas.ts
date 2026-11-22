/**
 * Rotas do ERP Avançado Casa Nova / Kytto
 *
 * Expõe endpoints para:
 * - Aging de títulos a pagar e receber (30/60/90/180 dias)
 * - Apuração de DRE Corporativa com EBITDA CPC 26
 * - Conciliação bancária OFX com matching e partidas dobradas
 * - Emissão de boleto híbrido com linha Febraban e Pix
 * - Classificação fiscal por IA (NCM, CFOP MT, CST e FECOEP)
 * - Curva ABC de estoque
 * - Folha de pagamento com tabela progressiva INSS 2026 e provisões
 * - BI e indicadores executivos (Liquidez, ROE, Ponto de Equilíbrio)
 * - Pacote contábil mensal (Balancete 4 colunas e SPED EFD)
 */

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  apurarDreEbitdaCorporativa,
  calcularAgingTitulos,
  calcularCurvaAbcEstoque,
  calcularFolhaPagamento,
  calcularIndicadoresBi,
  classificarFiscalmentePorIa,
  conciliarExtratoOfx,
  emitirBoletoHibrido,
  gerarPacoteFechamentoContabil,
  type ItemExtratoOfx,
  type TituloFinanceiro,
} from "../../../packages/mod-financeiro/src/erp-avancado.ts";

export async function registrarErpAvancado(app: FastifyInstance) {
  const P = "/api/admin/erp/avancado";

  app.post(`${P}/aging`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as { titulos: TituloFinanceiro[]; dataBase?: string };
      const dtBase = b.dataBase ? new Date(b.dataBase) : new Date();
      const aging = calcularAgingTitulos(b.titulos, dtBase);
      return reply.send({ sucesso: true, aging });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/dre-ebitda`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as Parameters<typeof apurarDreEbitdaCorporativa>[0];
      const dre = apurarDreEbitdaCorporativa(b);
      return reply.send({ sucesso: true, dre });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/conciliacao-ofx`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as { extrato: ItemExtratoOfx[]; titulos: TituloFinanceiro[] };
      const resultado = conciliarExtratoOfx(b.extrato, b.titulos);
      return reply.send({ sucesso: true, ...resultado });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/boleto-hibrido`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as Parameters<typeof emitirBoletoHibrido>[0];
      const boleto = emitirBoletoHibrido(b);
      return reply.send({ sucesso: true, boleto });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/classificacao-fiscal-ia`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as { descricao: string };
      const classificacao = classificarFiscalmentePorIa(b.descricao);
      return reply.send({ sucesso: true, classificacao });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/curva-abc`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as {
        itens: Array<{
          codigo: string;
          descricao: string;
          saldo: number;
          custoUnitarioCentavos: number;
          giroMensal?: number;
        }>;
      };
      const abc = calcularCurvaAbcEstoque(b.itens);
      return reply.send({ sucesso: true, ...abc });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/folha-pagamento`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as Parameters<typeof calcularFolhaPagamento>[0];
      const holerite = calcularFolhaPagamento(b);
      return reply.send({ sucesso: true, holerite });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/bi-indicadores`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as Parameters<typeof calcularIndicadoresBi>[0];
      const bi = calcularIndicadoresBi(b);
      return reply.send({ sucesso: true, bi });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });

  app.post(`${P}/fechamento-contabil`, async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const b = req.body as Parameters<typeof gerarPacoteFechamentoContabil>[0];
      const pacote = gerarPacoteFechamentoContabil(b);
      return reply.send({ sucesso: true, pacote });
    } catch (e) {
      return reply.status(400).send({ sucesso: false, erro: (e as Error).message });
    }
  });
}
