/**
 * Rotas HTTP Fastify para o ERP Integrado da Casa Nova / Kytto.
 */

import type { FastifyInstance } from "fastify";
import { servicoErp, type UnidadeNegocio } from "./erp-servico.ts";

export async function registrarErp(app: FastifyInstance) {
  // 1. KPIs Gerais
  app.get("/api/erp/kpis", async (req) => {
    const q = req.query as { unidade?: UnidadeNegocio };
    return servicoErp.obterKpis(q.unidade || "todos");
  });

  // 2. Lançamentos
  app.get("/api/erp/lancamentos", async (req) => {
    const q = req.query as any;
    return servicoErp.listarLancamentos(q);
  });

  // 3. Supply Chain & Cotações RFQ & 3-Way Matching
  app.get("/api/erp/supply-chain/cotacoes", async () => {
    return servicoErp.listarCotacoesRfq();
  });

  app.get("/api/erp/supply-chain/3-way-matching", async () => {
    return servicoErp.listarMatchings3Way();
  });

  // 4. Balança Rodoviária 80t, Concreto & Laboratório NBR 5739
  app.get("/api/erp/concreto/pesagens", async () => {
    return servicoErp.listarPesagensBalanca();
  });

  app.get("/api/erp/concreto/cargas", async () => {
    return servicoErp.listarCargasBetoneira();
  });

  app.get("/api/erp/concreto/ensaios", async () => {
    return servicoErp.listarEnsaiosNbr5739();
  });

  // 5. Fechamento Diário & Tesouraria / Cofre
  app.get("/api/erp/tesouraria/fechamentos", async () => {
    return servicoErp.listarFechamentos();
  });

  app.get("/api/erp/tesouraria/cofre", async () => {
    return servicoErp.listarItensCofre();
  });

  // 6. Fiscal Avançado (Matriz, SPED Bloco K, MD-e, Boletos Pix)
  app.get("/api/erp/fiscal/matriz", async () => {
    return servicoErp.listarMatrizTributaria();
  });

  app.get("/api/erp/fiscal/sped-bloco-k", async () => {
    return servicoErp.listarSpedBlocoK();
  });

  app.get("/api/erp/fiscal/mde", async () => {
    return servicoErp.listarNotasMde();
  });

  app.get("/api/erp/fiscal/boletos-pix", async () => {
    return servicoErp.listarBoletosPix();
  });
}
