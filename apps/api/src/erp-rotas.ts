/**
 * Rotas HTTP Fastify para o ERP Integrado da Casa Nova / Kytto.
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { servicoErp, type UnidadeNegocio } from "./erp-servico.ts";

export async function registrarErp(app: FastifyInstance) {
  // 1. KPIs Gerais
  app.get("/api/erp/kpis", async (req, reply) => {
    const q = req.query as { unidade?: UnidadeNegocio };
    return servicoErp.obterKpis(q.unidade || "todos");
  });

  // 2. Lançamentos do Razão Contábil
  app.get("/api/erp/lancamentos", async (req, reply) => {
    const q = req.query as {
      unidade?: UnidadeNegocio;
      tipo?: "receita" | "despesa";
      status?: "pendente" | "pago" | "cancelado";
      busca?: string;
    };
    return servicoErp.listarLancamentos(q);
  });

  app.post("/api/erp/lancamentos", async (req, reply) => {
    const corpo = req.body as any;
    const criado = servicoErp.criarLancamento(corpo);
    return reply.code(201).send(criado);
  });

  app.post("/api/erp/lancamentos/:id/baixar", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { meioPagamento } = (req.body as any) || {};
    try {
      const atualizado = servicoErp.baixarLancamento(id, meioPagamento);
      return atualizado;
    } catch (e) {
      return reply.code(404).send({ erro: (e as Error).message });
    }
  });

  // 3. DRE Completa
  app.get("/api/erp/dre", async (req, reply) => {
    const q = req.query as { unidade?: UnidadeNegocio };
    return servicoErp.calcularDreCompleta(q.unidade || "todos");
  });

  // 4. Suprimentos & Estoque
  app.get("/api/erp/suprimentos", async () => {
    return servicoErp.listarSuprimentos();
  });

  // 5. Fiscal
  app.get("/api/erp/fiscal", async () => {
    return servicoErp.listarDocumentosFiscais();
  });

  // 6. Ativos & Patrimônio
  app.get("/api/erp/patrimonio", async () => {
    return servicoErp.listarAtivos();
  });

  // 7. Propostas Comerciais
  app.get("/api/erp/propostas", async () => {
    return servicoErp.listarPropostas();
  });

  // 8. Ordens de Serviço
  app.get("/api/erp/os", async () => {
    return servicoErp.listarOrdensServico();
  });

  // 9. Fechamento Integrado: Venda Imobiliária
  app.post("/api/erp/integrar-venda", async (req, reply) => {
    const corpo = req.body as {
      imovelCodigo: string;
      titulo: string;
      clienteComprador: string;
      valorVenda: number;
      comissaoPct: number;
      corretorCaptador: string;
      corretorVendedor: string;
    };

    const valorComissao = (corpo.valorVenda * corpo.comissaoPct) / 100;
    const comissaoCaptador = valorComissao * 0.3;
    const comissaoVendedor = valorComissao * 0.3;
    const comissaoImobiliaria = valorComissao * 0.4;

    const lancamento = servicoErp.criarLancamento({
      unidadeNegocio: "imobiliaria",
      centroCustoId: "cc-imob-02",
      centroCustoNome: "Vendas de Lançamentos & Avulsos",
      tipo: "receita",
      categoria: "Comissões de Vendas Imobiliárias",
      grupoDre: "receita_bruta",
      descricao: `Comissão Venda Imóvel ${corpo.imovelCodigo} - ${corpo.titulo}`,
      valor: valorComissao,
      dataCompetencia: new Date().toISOString().slice(0, 10),
      dataVencimento: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: "pendente",
      contraparteNome: corpo.clienteComprador,
      origem: "venda_imovel",
      origemRef: corpo.imovelCodigo,
      rateio: [
        {
          centroCustoId: "cc-imob-02",
          centroCustoNome: "Imobiliária Casa Nova",
          percentual: 40,
          valor: comissaoImobiliaria,
        },
        {
          centroCustoId: "cc-imob-02",
          centroCustoNome: `Captador: ${corpo.corretorCaptador}`,
          percentual: 30,
          valor: comissaoCaptador,
        },
        {
          centroCustoId: "cc-imob-02",
          centroCustoNome: `Vendedor: ${corpo.corretorVendedor}`,
          percentual: 30,
          valor: comissaoVendedor,
        },
      ],
    });

    return reply.code(201).send({
      sucesso: true,
      mensagem: "Venda integrada com sucesso ao ERP!",
      lancamento,
    });
  });

  // 10. Fechamento Integrado: Medição de Obra
  app.post("/api/erp/integrar-medicao", async (req, reply) => {
    const corpo = req.body as {
      obraNome: string;
      centroCustoId: string;
      etapaNome: string;
      valorMedicao: number;
      bancoFinanciador: string;
    };

    const lancamento = servicoErp.criarLancamento({
      unidadeNegocio: "construtora",
      centroCustoId: corpo.centroCustoId,
      centroCustoNome: corpo.obraNome,
      tipo: "receita",
      categoria: "Medições de Obras Habitacionais",
      grupoDre: "receita_bruta",
      descricao: `Medição de Obra: ${corpo.etapaNome} - ${corpo.obraNome}`,
      valor: corpo.valorMedicao,
      dataCompetencia: new Date().toISOString().slice(0, 10),
      dataVencimento: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: "pago",
      meioPagamento: "repasse_caixa",
      contraparteNome: corpo.bancoFinanciador,
      origem: "medicao_obra",
    });

    return reply.code(201).send({
      sucesso: true,
      mensagem: "Medição de obra lançada e creditada no ERP!",
      lancamento,
    });
  });
}
