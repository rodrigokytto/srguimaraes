import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";

/**
 * Ótica da onda 33: todas as rotas saíram (410). Elas devolviam lojas, CNPJs, gerentes, faturamento, NFC-e,
 * estoque e OS fixos no código, com telefone e nome de exemplo. O que é real está no módulo da ótica
 * (`otica.*`, tela /plataforma/otica) e nas rotas de otica-avancada-rotas.ts.
 */
const desativada = (destino: string) => async (_req: unknown, reply: FastifyReply) =>
  reply.code(410).send({ erro: `Rota desativada. Use ${destino}.` });

/** Emissão de NFC-e do balcão pelo fiscal do ERP (Focus NFe), na empresa da sessão de quem vende. */
export interface DepsOticaOnda33 {
  emitirNfce?: (
    autorizacao: string | undefined,
    entrada: {
      chave: string;
      consumidor?: { nome?: string; documento?: string };
      itens: {
        codigo: string;
        descricao: string;
        ncm: string;
        cfop?: string;
        gtin?: string;
        quantidade: number;
        valorUnitarioCentavos: number;
      }[];
      pagamentos: { forma: "pix" | "credito" | "debito" | "crediario"; valorCentavos: number }[];
    },
  ) => Promise<{
    estado: string;
    numero: string | null;
    serie: string | null;
    chaveAcesso: string | null;
    protocolo: string | null;
    qrcodeUrl: string | null;
    urlConsulta: string | null;
    mensagem: string | null;
    ambiente: string;
    cnpjEmitente: string;
  }>;
}

const FORMA_FISCAL = {
  pix: "pix",
  cartao_credito: "credito",
  cartao_debito: "debito",
  crediario_proprio: "crediario",
} as const;

export async function registrarOticaOnda33(app: FastifyInstance, deps: DepsOticaOnda33 = {}) {
  // 1. VENDA BALCÃO PDV COM NFC-E PELA FOCUS NFE (chave, número e protocolo só do provedor)
  app.post("/api/otica/vendas/pdv-balcao", async (req, reply) => {
    try {
      const schema = z.object({
        chave: z.string().regex(/^[a-zA-Z0-9_:.-]{8,120}$/),
        lojaId: z.string().default("otica-loja-01"),
        vendedorNome: z.string().optional(),
        clienteNome: z.string().optional(),
        clienteCpf: z.string().optional(),
        itensVenda: z
          .array(
            z.object({
              codigoEan: z.string().optional(),
              descricao: z.string().min(2).max(120),
              tipo: z.enum(["armacao", "lente_oftalmica", "solar", "acessorio"]),
              loteEstoque: z.string().optional(),
              ncm: z.string().regex(/^\d{4}\.?\d{2}\.?\d{2}$/, "Informe o NCM do item (8 dígitos)."),
              cfop: z
                .string()
                .regex(/^\d{4}$/)
                .optional(),
              quantidade: z.number().int().positive(),
              valorUnitarioCentavos: z.number().int().positive(),
            }),
          )
          .min(1),
        formaPagamento: z.enum(["pix", "cartao_credito", "cartao_debito", "crediario_proprio"]),
        parcelas: z.number().int().min(1).max(10).default(1),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        const i = parsed.error.issues[0];
        return reply
          .status(400)
          .send({ ok: false, erro: i ? `${i.path.join(".")}: ${i.message}` : "Payload inválido" });
      }
      if (!deps.emitirNfce)
        return reply.status(503).send({ ok: false, erro: "Emissor de NFC-e (Focus NFe) não configurado." });

      const { chave, lojaId, vendedorNome, clienteNome, clienteCpf, itensVenda, formaPagamento, parcelas } =
        parsed.data;
      const totalCentavos = itensVenda.reduce((acc, item) => acc + item.valorUnitarioCentavos * item.quantidade, 0);
      const documento = clienteCpf?.replace(/\D/g, "");

      const nota = await deps.emitirNfce(req.headers.authorization, {
        chave,
        ...(clienteNome || documento
          ? { consumidor: { ...(clienteNome ? { nome: clienteNome } : {}), ...(documento ? { documento } : {}) } }
          : {}),
        itens: itensVenda.map((it, i) => ({
          codigo: it.codigoEan || `${it.tipo}-${i + 1}`,
          descricao: it.descricao,
          ncm: it.ncm,
          ...(it.cfop ? { cfop: it.cfop } : {}),
          ...(it.codigoEan && /^\d{8,14}$/.test(it.codigoEan) ? { gtin: it.codigoEan } : {}),
          quantidade: it.quantidade,
          valorUnitarioCentavos: it.valorUnitarioCentavos,
        })),
        pagamentos: [{ forma: FORMA_FISCAL[formaPagamento], valorCentavos: totalCentavos }],
      });

      const autorizada = nota.estado === "autorizada";
      return reply
        .status(autorizada ? 200 : nota.estado === "rejeitada" || nota.estado === "denegada" ? 422 : 202)
        .send({
          ok: autorizada,
          venda: {
            lojaId,
            vendedor: vendedorNome ?? null,
            cliente: {
              nome: clienteNome ?? null,
              cpfMascarado: documento ? `***${documento.slice(-4)}` : null,
            },
            totais: { totalCentavos },
            pagamento: { forma: formaPagamento, parcelas },
            documentoFiscal: {
              modelo: "NFC-e (modelo 65)",
              estado: nota.estado,
              ambiente: nota.ambiente,
              cnpjEmitente: nota.cnpjEmitente,
              numeroNfce: nota.numero,
              serie: nota.serie,
              chaveAcesso: nota.chaveAcesso,
              protocoloAutorizacao: nota.protocolo,
              urlQrCode: nota.qrcodeUrl,
              urlConsulta: nota.urlConsulta,
              mensagem: nota.mensagem,
            },
            // Estoque não é baixado aqui: a baixa é feita pelo estoque da ótica.
          },
        });
    } catch (err: unknown) {
      if (err instanceof z.ZodError) {
        const i = err.issues[0];
        return reply
          .status(400)
          .send({ ok: false, erro: i ? `${i.path.join(".")}: ${i.message}` : "Dados inválidos." });
      }
      const status = (err as { status?: number }).status;
      const msg = err instanceof Error ? err.message : String(err);
      if (status && status >= 400 && status < 600) return reply.status(status).send({ ok: false, erro: msg });
      return reply.status(500).send({ ok: false, erro: "Falha ao processar venda." });
    }
  });

  // 2. RECEITA: saiu daqui (410). Receita é dado de saúde e fica só no módulo da ótica (tRPC otica.receitas.*),
  // com tenant, permissão e auditoria. Esta rota recebia CPF e grau sem login e não gravava nada.
  app.post("/api/otica/receitas/registro-sensivel-lgpd", async (_req, reply) =>
    reply.code(410).send({ erro: "Rota desativada. Registre a receita na tela da Ótica." }),
  );

  // 3. RÉGUA DE RECOMPRA WEIBULL E ALERTA DE RECEITA VENCIDA VIA WHATSAPP (WAHA)
  app.post(
    "/api/otica/relacionamento/regua-disparo-recompra-weibull",
    desativada("a aba Recompra da tela da Ótica (otica.recompra.previsao)"),
  );
  app.post("/api/otica/laboratorio/ordem-servico-os", desativada("otica.os.abrir (tela da Ótica, aba Laboratório)"));
  app.get("/api/otica/gestao/indicadores-reais-lojas", async (_req, reply) =>
    reply.code(410).send({
      erro: "Os indicadores vêm do razão e dos módulos gravados da empresa: use /api/admin/razao/painel.",
    }),
  );
}
