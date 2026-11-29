import type { FastifyInstance } from "fastify";
import { registrarConstrutoraOnda33 } from "./construtora-onda33.ts";
import { registrarErpCompletoOnda34 } from "./erp-completo-onda34.ts";
import { registrarImobiliariaAvancadaOnda35 } from "./imobiliaria-avancada-onda35.ts";
import { registrarIntegracaoSeguraOnda36 } from "./integracao-segura-onda36.ts";
import { registrarNossaGenteOnda34 } from "./nossa-gente-onda34.ts";
import { type DepsOticaOnda33, registrarOticaOnda33 } from "./otica-onda33.ts";
import { type DepsPlataformaAvancada, registrarRotasPlataformaAvancada } from "./plataforma-avancada-rotas.ts";
import { registrarPlataformaCompletaOnda34 } from "./plataforma-completa-onda34.ts";
import { registrarPlataformaErpOnda33 } from "./plataforma-erp-onda33.ts";

type Sessao = (autorizacao?: string) => Promise<unknown | null>;

/**
 * Registra rotas num escopo próprio em que `exige(caminho)` decide quais pedem sessão da equipe (401 sem ela).
 * O escopo não vaza para as outras rotas do servidor.
 */
export async function registrarComLogin(
  app: FastifyInstance,
  sessao: Sessao,
  registrar: (escopo: FastifyInstance) => Promise<void> | void,
  exige: (caminho: string) => boolean = () => true,
) {
  await app.register(async (escopo) => {
    escopo.addHook("onRequest", async (req, reply) => {
      if (!exige(req.url.split("?")[0] ?? "")) return;
      if (!(await sessao(req.headers.authorization))) return reply.code(401).send({ erro: "Entre novamente." });
    });
    await registrar(escopo);
  });
}

/** Plataforma avançada: /api/admin/* e /api/corretor/* só com sessão; /api/publico/* continua aberto. */
export async function registrarPlataformaAvancadaComLogin(
  app: FastifyInstance,
  sessao: Sessao,
  deps: DepsPlataformaAvancada = {},
) {
  await registrarComLogin(
    app,
    sessao,
    (escopo) => registrarRotasPlataformaAvancada(escopo, deps),
    (c) => /^\/api\/(admin|corretor)\//.test(c),
  );
}

/**
 * Rotas das ondas 33 a 36: só com sessão da equipe. Antes, as 50 respondiam sem login, e algumas recebiam CPF e
 * grau de receita.
 */
export async function registrarOndasComLogin(
  app: FastifyInstance,
  sessao: Sessao,
  deps: { otica?: DepsOticaOnda33 } = {},
) {
  await registrarComLogin(app, sessao, async (escopo) => {
    await registrarConstrutoraOnda33(escopo);
    await registrarOticaOnda33(escopo, deps.otica);
    await registrarPlataformaErpOnda33(escopo);
    await registrarErpCompletoOnda34(escopo, { sessao });
    await registrarNossaGenteOnda34(escopo);
    await registrarPlataformaCompletaOnda34(escopo);
    await registrarImobiliariaAvancadaOnda35(escopo);
    await registrarIntegracaoSeguraOnda36(escopo);
  });
}
