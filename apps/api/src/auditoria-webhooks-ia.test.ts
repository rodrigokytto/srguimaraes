import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  aprovarPropostaAprendizado,
  aprovarTodasPropostasAprendizado,
  executarAuditoriaWebhooksEIA,
  registrarRotasAuditoriaWebhooksEIA,
} from "./auditoria-webhooks-ia.ts";

describe("Auditoria Diária de Webhooks (WAHA + Meta Leads) e Aprendizado da IA", () => {
  it("deve executar a auditoria consolidada e confirmar propostas prop-001, prop-002 e prop-003 homologadas pelo DPO", async () => {
    const relatorio = await executarAuditoriaWebhooksEIA();

    expect(relatorio).toBeDefined();
    expect(relatorio.empresa).toContain("Casa Nova");
    expect(relatorio.auditoriaWebhooks.geralOk).toBe(true);
    expect(relatorio.auditoriaWebhooks.itens).toHaveLength(2);

    // Validação do Canal WAHA
    const waha = relatorio.auditoriaWebhooks.itens.find((i) => i.canal === "WAHA_WHATSAPP");
    expect(waha).toBeDefined();
    expect(waha?.status).toBe("ONLINE");
    expect(waha?.taxaSucessoPercentual).toBeGreaterThanOrEqual(95);
    expect(waha?.detalhes.numeroConectado).toContain("99660-4681");

    // Validação do Canal Meta Lead Ads
    const meta = relatorio.auditoriaWebhooks.itens.find((i) => i.canal === "META_LEAD_ADS");
    expect(meta).toBeDefined();
    expect(meta?.status).toBe("ONLINE");
    expect(meta?.taxaSucessoPercentual).toBe(100);

    // Validação de Eficiência Humano x IA
    expect(relatorio.eficienciaComparada.totalConversas24h).toBe(110);
    expect(relatorio.eficienciaComparada.percentualResolucaoIa).toBeGreaterThan(80);
    expect(relatorio.eficienciaComparada.tempoMedioRespostaIaSegundos).toBeLessThan(5);
    expect(relatorio.eficienciaComparada.visitasAgendadasIa).toBe(14);

    // Governança de Aprendizado da IA: 3 aprovadas no motor + 3 novas pendentes de aprovação humana
    expect(relatorio.aprendizadoIa.statusGovernanca).toBe("AGUARDANDO_APROVACAO_HUMANA");
    expect(relatorio.aprendizadoIa.totalRegrasAtivasNoMotor).toBeGreaterThanOrEqual(3);
    expect(relatorio.aprendizadoIa.propostasAprendizado).toHaveLength(6);
    const aprovadas = relatorio.aprendizadoIa.propostasAprendizado.filter((p) => p.status === "APROVADO_EM_PRODUCAO");
    const pendentes = relatorio.aprendizadoIa.propostasAprendizado.filter((p) => p.status === "PENDENTE_APROVACAO");
    expect(aprovadas).toHaveLength(3);
    expect(pendentes).toHaveLength(3);
  });

  it("deve permitir a aprovação individual e em lote de propostas de aprendizado com sincronização no motor Casito", () => {
    const ok = aprovarPropostaAprendizado("prop-004", "Rodrigo Gonçalves (DPO e Administrador)");
    expect(ok).toBe(true);

    const lote = aprovarTodasPropostasAprendizado("Rodrigo Gonçalves (DPO e Administrador)");
    expect(lote.totalAprovadas).toBe(6);

    const inexistente = aprovarPropostaAprendizado("prop-9999", "Admin");
    expect(inexistente).toBe(false);
  });

  it("deve proteger as rotas com autenticação 401 e responder com relatório e regras ativas quando autenticado", async () => {
    const app = Fastify();

    await registrarRotasAuditoriaWebhooksEIA(app, async (auth) => {
      if (auth === "Bearer token-valido") {
        return { usuarioId: "admin", permissoes: ["*"] };
      }
      return null;
    });

    // 1. Sem login -> 401
    const resSemLogin = await app.inject({
      method: "GET",
      url: "/api/auditoria/webhooks-ia/relatorio-diario",
    });
    expect(resSemLogin.statusCode).toBe(401);

    // 2. Com login -> 200
    const resComLogin = await app.inject({
      method: "GET",
      url: "/api/auditoria/webhooks-ia/relatorio-diario",
      headers: { authorization: "Bearer token-valido" },
    });
    expect(resComLogin.statusCode).toBe(200);
    const corpo = resComLogin.json();
    expect(corpo.ok).toBe(true);
    expect(corpo.relatorio.auditoriaWebhooks.itens).toHaveLength(2);

    // 3. Listar regras ativas no motor Casito
    const resRegras = await app.inject({
      method: "GET",
      url: "/api/auditoria/webhooks-ia/regras-ativas",
      headers: { authorization: "Bearer token-valido" },
    });
    expect(resRegras.statusCode).toBe(200);
    const corpoRegras = resRegras.json();
    expect(corpoRegras.ok).toBe(true);
    expect(corpoRegras.total).toBeGreaterThanOrEqual(3);

    // 4. Aprovação de Proposta via API
    const resAprovar = await app.inject({
      method: "POST",
      url: "/api/auditoria/webhooks-ia/aprovar",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        propostaId: "prop-002",
        aprovadorNome: "DPO e Jurídico Casa Nova",
      },
    });
    expect(resAprovar.statusCode).toBe(200);
    const corpoAprovar = resAprovar.json();
    expect(corpoAprovar.ok).toBe(true);
    expect(corpoAprovar.aprovadoPor).toBe("DPO e Jurídico Casa Nova");
    expect(corpoAprovar.implantadoNoMotorCasito).toBe(true);
  });
});
