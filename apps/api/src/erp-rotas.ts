/**
 * Rotas HTTP Fastify para o ERP Integrado Master.
 */

import type { FastifyInstance } from "fastify";
import { servicoErpMasterCompleto } from "./erp-servico.ts";

export async function registrarErp(app: FastifyInstance) {
  // 1. Fazendas & Agro
  app.get("/api/erp/agro/fazendas", async () => {
    return servicoErpMasterCompleto.listarFazendas();
  });

  app.get("/api/erp/agro/romaneios", async () => {
    return servicoErpMasterCompleto.listarRomaneiosAgro();
  });

  // 2. Holding & Governança Corporativa
  app.get("/api/erp/holding/governanca", async () => {
    return servicoErpMasterCompleto.obterGovernanca();
  });

  // 3. App de Campo & Canhotos Digitais
  app.get("/api/erp/campo/canhotos", async () => {
    return servicoErpMasterCompleto.listarCanhotos();
  });

  // 4. Vision AI & Câmeras LPR
  app.get("/api/erp/vision-ai/cameras", async () => {
    return servicoErpMasterCompleto.listarCameras();
  });
}
