import type { FastifyInstance } from "fastify";
import { registrarConstrutoraOnda33 } from "./construtora-onda33.ts";
import { registrarErpCompletoOnda34 } from "./erp-completo-onda34.ts";
import { registrarImobiliariaAvancadaOnda35 } from "./imobiliaria-avancada-onda35.ts";
import { registrarIntegracaoSeguraOnda36 } from "./integracao-segura-onda36.ts";
import { registrarNossaGenteOnda34 } from "./nossa-gente-onda34.ts";
import { registrarOticaOnda33 } from "./otica-onda33.ts";
import { registrarPlataformaCompletaOnda34 } from "./plataforma-completa-onda34.ts";
import { registrarPlataformaErpOnda33 } from "./plataforma-erp-onda33.ts";

type Sessao = (autorizacao?: string) => Promise<unknown | null>;

/**
 * Rotas das ondas 33 a 36: só com sessão da equipe. Antes, as 50 respondiam sem login, e algumas recebiam CPF e
 * grau de receita.
 */
export async function registrarOndasComLogin(app: FastifyInstance, sessao: Sessao) {
  await app.register(async (escopo) => {
    escopo.addHook("onRequest", async (req, reply) => {
      if (!(await sessao(req.headers.authorization))) return reply.code(401).send({ erro: "Entre novamente." });
    });
    await registrarConstrutoraOnda33(escopo);
    await registrarOticaOnda33(escopo);
    await registrarPlataformaErpOnda33(escopo);
    await registrarErpCompletoOnda34(escopo);
    await registrarNossaGenteOnda34(escopo);
    await registrarPlataformaCompletaOnda34(escopo);
    await registrarImobiliariaAvancadaOnda35(escopo);
    await registrarIntegracaoSeguraOnda36(escopo);
  });
}
