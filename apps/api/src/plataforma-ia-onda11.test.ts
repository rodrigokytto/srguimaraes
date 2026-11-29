import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import type { Lead, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { type DepsPlataformaIaOnda11, registrarPlataformaIaOnda11 } from "./plataforma-ia-onda11.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const E1 = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";

const sessoes: Record<string, Sessao> = {
  "Bearer a": { tenantId: TENANT, usuarioId: "ana", permissoes: ["*"], site: "casanova", expiraEm: 0 },
  "Bearer b": { tenantId: TENANT, usuarioId: "bia", permissoes: ["*"], site: "outra", expiraEm: 0 },
  "Bearer leitor": {
    tenantId: TENANT,
    usuarioId: "leo",
    permissoes: ["imobiliaria.ler"],
    site: "casanova",
    expiraEm: 0,
  },
};
const sites: Record<string, Pick<SiteImobiliaria, "tenantId" | "empresaId" | "chave">> = {
  casanova: { tenantId: TENANT, empresaId: E1, chave: "casanova" },
  outra: { tenantId: TENANT, empresaId: E2, chave: "outra" },
};

function leadFalso(empresaId = E1): Lead {
  return {
    id: faker.string.uuid(),
    empresaId,
    tenantId: TENANT,
    nome: faker.person.firstName(),
    telefone: faker.phone.number({ style: "national" }),
    consentimentoContato: true,
  } as unknown as Lead;
}

async function montar(extra: Partial<DepsPlataformaIaOnda11> = {}) {
  const app = fastify();
  const registros = new RegistrosMemoria();
  await registrarPlataformaIaOnda11(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    site: async (chave) => (sites[chave] as SiteImobiliaria) ?? null,
    registros,
    agora: () => new Date("2026-11-29T12:00:00Z"),
    ...extra,
  });
  return { app, registros };
}

describe("SDR no WhatsApp pelo canal oficial", () => {
  const lead = leadFalso();
  const base = () => {
    const enviar = vi.fn(async () => ({ canal: "whatsapp_waha", idMensagem: "msg-1" }));
    const diario = {
      reservar: vi.fn(async () => ({ permitido: true })),
      confirmar: vi.fn(async () => undefined),
      cancelar: vi.fn(async () => undefined),
    };
    return {
      enviar,
      diario,
      deps: {
        leads: { obterLead: async (_t: string, id: string) => (id === lead.id ? lead : null) },
        canalWhatsapp: { disponivel: async (_t: string, e: string) => e === E1, enviar },
        pessoaDoLead: async () => "pessoa-1",
        consentimentoCore: async () => true,
        diarioContatos: diario,
      } satisfies Partial<DepsPlataformaIaOnda11>,
    };
  };
  const pedir = (app: Awaited<ReturnType<typeof montar>>["app"], token?: string, corpo?: unknown) =>
    app.inject({
      method: "POST",
      url: "/api/plataforma/atendimento/sdr/enviar",
      headers: token ? { authorization: token } : {},
      payload: corpo ?? { leadId: lead.id, mensagem: "Olá! Ainda procura imóvel?" },
    });

  it("401 sem sessão e 403 sem permissão", async () => {
    const { app } = await montar(base().deps);
    expect((await pedir(app)).statusCode).toBe(401);
    expect((await pedir(app, "Bearer leitor")).statusCode).toBe(403);
  });

  it("caminho feliz: reserva no diário do grupo, envia pelo WAHA, confirma e grava sem telefone", async () => {
    const { enviar, diario, deps } = base();
    const { app, registros } = await montar(deps);
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(200);
    expect(r.json().envio).toMatchObject({ canal: "whatsapp_waha", idMensagem: "msg-1", leadId: lead.id });
    expect(diario.reservar).toHaveBeenCalledWith(
      TENANT,
      expect.objectContaining({ pessoaId: "pessoa-1", empresaId: E1 }),
    );
    expect(diario.confirmar).toHaveBeenCalled();
    expect(enviar).toHaveBeenCalledTimes(1);
    const gravados = await registros.transacao(TENANT, (tx) => tx.listar("plataforma_sdr_envio", E1));
    expect(gravados).toHaveLength(1);
    expect(JSON.stringify(gravados)).not.toContain(lead.telefone);
    const lista = await app.inject({
      method: "GET",
      url: "/api/plataforma/atendimento/sdr/envios",
      headers: { authorization: "Bearer a" },
    });
    expect(lista.json().envios).toHaveLength(1);
  });

  it("isolamento: outra empresa não envia para o pedido nem vê o histórico", async () => {
    const { deps, enviar } = base();
    const { app } = await montar(deps);
    await pedir(app, "Bearer a");
    expect((await pedir(app, "Bearer b")).statusCode).toBe(404);
    const lista = await app.inject({
      method: "GET",
      url: "/api/plataforma/atendimento/sdr/envios",
      headers: { authorization: "Bearer b" },
    });
    expect(lista.json().envios).toEqual([]);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("sem canal oficial: 503 e nada enviado", async () => {
    const { deps } = base();
    const { app } = await montar({ ...deps, canalWhatsapp: undefined });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toMatch(/não configurado/);
  });

  it("sem consentimento vigente no Cliente 360: 409", async () => {
    const { deps, enviar } = base();
    const { app } = await montar({ ...deps, consentimentoCore: async () => false });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(409);
    expect(r.json().bloqueio).toBe("consentimento");
    expect(enviar).not.toHaveBeenCalled();
  });

  it("limite do grupo atingido: 409 com a data de liberação; sem diário, 503", async () => {
    const { deps, enviar } = base();
    const liberadoEm = new Date("2026-12-01T12:00:00Z");
    const { app } = await montar({
      ...deps,
      diarioContatos: {
        ...deps.diarioContatos,
        reservar: async () => ({ permitido: false, motivo: "48 h", liberadoEm }),
      },
    });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(409);
    expect(r.json()).toMatchObject({ bloqueio: "limite", liberadoEm: liberadoEm.toISOString() });
    const sem = await montar({ ...deps, diarioContatos: undefined });
    expect((await pedir(sem.app, "Bearer a")).statusCode).toBe(503);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("falha do canal: 502, reserva cancelada e nada gravado", async () => {
    const { deps, diario } = base();
    const { app, registros } = await montar({
      ...deps,
      canalWhatsapp: {
        disponivel: async () => true,
        enviar: async () => {
          throw new Error("Envio não confirmado: Servidor Kytto (WAHA) fora do ar.");
        },
      },
    });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(502);
    expect(diario.cancelar).toHaveBeenCalled();
    expect(await registros.transacao(TENANT, (tx) => tx.listar("plataforma_sdr_envio", E1))).toEqual([]);
  });
});
