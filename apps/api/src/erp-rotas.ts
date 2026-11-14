/**
 * Rotas HTTP Fastify para todos os módulos do ERP Integrado Enterprise.
 */

import type { FastifyInstance } from "fastify";
import { servicoErpMaster, type UnidadeNegocio } from "./erp-servico.ts";

export async function registrarErp(app: FastifyInstance) {
  // 1. Módulo Agro & Fazendas Rurais
  app.get("/api/erp/agro/fazendas", async () => {
    return servicoErpMaster.listarFazendas();
  });

  app.get("/api/erp/agro/romaneios", async () => {
    return servicoErpMaster.listarRomaneiosAgro();
  });

  // 2. Módulo de Contratos Jurídicos
  app.get("/api/erp/contratos", async () => {
    return servicoErpMaster.listarContratos();
  });

  // 3. Módulo Régua de Cobrança
  app.get("/api/erp/cobranca/notificacoes", async () => {
    return servicoErpMaster.listarNotificacoesCobranca();
  });

  // 4. Módulo Crediário Próprio
  app.get("/api/erp/crediario/contas", async () => {
    return servicoErpMaster.listarCrediarios();
  });

  // 5. Módulo Recursos Humanos & Folha (RH)
  app.get("/api/erp/rh/colaboradores", async () => {
    return servicoErpMaster.listarColaboradoresRh();
  });

  // 6. Módulo Business Intelligence (BI)
  app.get("/api/erp/bi/metricas", async () => {
    return servicoErpMaster.obterMetricasBi();
  });

  // 7. Módulo Oficina Mecânica & Frotas
  app.get("/api/erp/oficina/ordens", async () => {
    return servicoErpMaster.listarOrdensOficina();
  });
}
