import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { type OrdemResolveParaPortal, ordensResolveDoTelefone, registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-0000000000e1";
const empresa = "00000000-0000-4000-8000-0000000000f1";
const escopo = { tenant, empresa, ator: "admin" };
const senha = "Senha-ficticia-portal-2026";
const cabecalhos = { "x-portal-request": "1" };

const ordem = (protocolo: string, telefone: string, extra: Partial<OrdemResolveParaPortal> = {}) =>
  ({
    protocolo,
    cliente: { nome: "Cliente sintético", telefone },
    itens: [{ nome: "Troca de torneira", quantidade: 1 }],
    estimativaCentavos: 9000,
    valorCombinadoCentavos: null,
    agendamento: null,
    status: "recebida",
    historico: [{ em: "2026-11-20T12:00:00Z", status: "recebida", texto: "Pedido recebido." }],
    criadaEm: "2026-11-20T12:00:00Z",
    atualizadaEm: "2026-11-20T12:00:00Z",
    ...extra,
  }) as OrdemResolveParaPortal;

async function preparar(comConsulta = true) {
  const portal = new ServicoPortal(new RegistrosMemoria(), false);
  const pessoaA = randomUUID();
  const pessoaB = randomUUID();
  const telefones: Record<string, string> = { [pessoaA]: "5565900000011", [pessoaB]: "5565900000022" };
  // Ordens gravadas pela Resolve (telefone como o pedido guarda: só dígitos, sem DDI).
  const ordensResolve = [
    ordem("RES-2026-000001", "65900000011", {
      agendamento: { data: "2026-11-25", faixa: "manha", tecnicoNome: "Técnico sintético" },
      status: "agendada",
      valorCombinadoCentavos: 12000,
    }),
    ordem("RES-2026-000002", "65900000022"),
  ];
  const consultas: string[] = [];
  const app = Fastify();
  await registrarPortal(app, {
    portal,
    producao: false,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "site-teste" ? { tenantId: tenant, empresaId: empresa, chave: "site-teste" } : null,
    sessaoEquipe: async () => null,
    ordensServicoDoCliente: comConsulta
      ? async (t, e, cliente) => {
          consultas.push(`${t}:${e}`);
          const telefone = cliente.pessoaId ? telefones[cliente.pessoaId] : undefined;
          return telefone ? ordensResolveDoTelefone(ordensResolve, telefone) : [];
        }
      : undefined,
  });
  const entrar = async (login: string, pessoaId?: string) => {
    const c = await portal.convidar(escopo, { nome: "Cliente sintético", login, papel: "locatario", pessoaId });
    await portal.ativar(tenant, empresa, c.codigo, senha);
    const r = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: cabecalhos,
      payload: { site: "site-teste", login, senha },
    });
    return r.headers["set-cookie"]!.toString().split(";")[0]!;
  };
  return { app, entrar, pessoaA, pessoaB, consultas };
}

describe("GET /api/cliente/ordens-servico", () => {
  it("401 sem sessão", async () => {
    const { app } = await preparar();
    try {
      expect((await app.inject({ url: "/api/cliente/ordens-servico" })).statusCode).toBe(401);
    } finally {
      await app.close();
    }
  });

  it("cliente A vê só as ordens ligadas a ele, nunca as do cliente B", async () => {
    const { app, entrar, pessoaA, pessoaB, consultas } = await preparar();
    try {
      const cookieA = await entrar("cliente-a", pessoaA);
      const cookieB = await entrar("cliente-b", pessoaB);
      const a = (await app.inject({ url: "/api/cliente/ordens-servico", headers: { cookie: cookieA } })).json();
      expect(a.ordensServico.map((o: { protocolo: string }) => o.protocolo)).toEqual(["RES-2026-000001"]);
      expect(a.ordensServico[0]).toMatchObject({
        status: "agendada",
        valorCentavos: 12000,
        agendamento: { data: "2026-11-25", faixa: "manha", tecnico: "Técnico sintético" },
      });
      // Não devolve telefone nem endereço do pedido.
      expect(JSON.stringify(a)).not.toContain("65900000011");
      const b = (await app.inject({ url: "/api/cliente/ordens-servico", headers: { cookie: cookieB } })).json();
      expect(b.ordensServico.map((o: { protocolo: string }) => o.protocolo)).toEqual(["RES-2026-000002"]);
      expect(consultas.every((c) => c === `${tenant}:${empresa}`)).toBe(true);
    } finally {
      await app.close();
    }
  });

  it("sem vínculo com pessoa, sem ordens ou sem a Resolve ligada: lista vazia (nada fixo)", async () => {
    const semVinculo = await preparar();
    try {
      const cookie = await semVinculo.entrar("cliente-sem-pessoa");
      const r = (await semVinculo.app.inject({ url: "/api/cliente/ordens-servico", headers: { cookie } })).json();
      expect(r).toMatchObject({ ok: true, ordensServico: [] });
    } finally {
      await semVinculo.app.close();
    }
    const semResolve = await preparar(false);
    try {
      const cookie = await semResolve.entrar("cliente-a", semResolve.pessoaA);
      const r = (await semResolve.app.inject({ url: "/api/cliente/ordens-servico", headers: { cookie } })).json();
      expect(r).toMatchObject({ ok: true, ordensServico: [] });
      expect(r.motivo).toBeTruthy();
    } finally {
      await semResolve.app.close();
    }
  });

  it("casamento por telefone ignora DDI e formatação e não aceita número parecido", () => {
    const ordens = [ordem("RES-2026-000010", "(65) 90000-0033"), ordem("RES-2026-000011", "65900000034")];
    expect(ordensResolveDoTelefone(ordens, "5565900000033").map((o) => o.protocolo)).toEqual(["RES-2026-000010"]);
    expect(ordensResolveDoTelefone(ordens, "")).toEqual([]);
  });
});
