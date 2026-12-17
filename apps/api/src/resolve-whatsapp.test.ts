import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ServicoResolve } from "./resolve-servidor.ts";
import {
  type CanalWhatsappResolve,
  escolherPorRegra,
  registrarWhatsappResolve,
  ServicoWhatsappResolve,
} from "./resolve-whatsapp.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const telefoneFicticio = () => `6590000${fakerPT_BR.string.numeric(4)}`;

async function montar(o: { canal?: CanalWhatsappResolve; ia?: boolean; agora?: () => Date } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
      : cab === "Bearer b"
        ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
        : null;
  const servico = new ServicoResolve({ repositorio, resolverSite: site, sessao });
  for (const [codigo, nome, categoria, preco] of [
    ["HID-TORNEIRA", "Troca de torneira", "hidraulica", 9000],
    ["ELE-DISJUNTOR", "Troca de disjuntor", "eletrica", 15000],
  ] as const)
    await servico.salvarItem(TENANT, "emp-a", "u-a", { codigo, nome, categoria, precoCentavos: preco });
  const executar = vi.fn(async () => ({
    texto:
      '{"itens":[{"codigo":"ELE-DISJUNTOR","quantidade":2},{"codigo":"SINAPI-INVENTADO","quantidade":1}],"diagnostico":"disjuntor desarmando","severidade":"Alta","perguntas":[]}',
  }));
  const whatsapp = new ServicoWhatsappResolve({
    repositorio,
    servico,
    site,
    sessao,
    ia: o.ia ? { executar } : undefined,
    canal: o.canal,
    agora: o.agora ?? (() => new Date("2026-11-20T12:00:00Z")),
  });
  registrarWhatsappResolve(app, whatsapp, { site, sessao });
  return { app, servico, executar, repositorio };
}

const url = "/api/erp/resolve/ia/orcamento-express";

describe("Orçamento express da Resolve com o catálogo gravado", () => {
  it("401 sem sessão", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "POST", url, payload: { descricaoPatologia: "torneira" } })).statusCode).toBe(
      401,
    );
  });

  it("isolamento: empresa sem catálogo não usa o catálogo de outra (409)", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer b" },
      payload: { descricaoPatologia: "trocar torneira" },
    });
    expect(r.statusCode).toBe(409);
  });

  it("sem IA: regra marcada como regra, itens e preços só do catálogo, orçamento gravado", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "A torneira da cozinha está pingando" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({
      salvo: true,
      numero: "ORC-2026-000001",
      origem: "regra",
      iaReal: false,
      totalCentavos: 9000,
    });
    expect(r.json().itens).toEqual([expect.objectContaining({ codigo: "HID-TORNEIRA", totalCentavos: 9000 })]);
    expect(JSON.stringify(r.json())).not.toContain("SINAPI-");
    const lista = await app.inject({ url: "/api/resolve/equipe/orcamentos", headers: { authorization: "Bearer a" } });
    expect(lista.json().orcamentos).toHaveLength(1);
  });

  it("com o Cérebro: só códigos do catálogo valem; o preço vem do catálogo", async () => {
    const { app, executar } = await montar({ ia: true });
    const r = await app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "o disjuntor desarma toda hora" },
    });
    expect(executar).toHaveBeenCalledTimes(1);
    expect(r.json()).toMatchObject({ origem: "ia", iaReal: true, totalCentavos: 30000 });
    expect(r.json().itens).toHaveLength(1);
  });

  it("sem canal: só grava e diz por quê; com canal: envia com consentimento e respeita 48 h", async () => {
    const semCanal = await montar();
    const cliente = { nome: fakerPT_BR.person.fullName(), telefone: telefoneFicticio() };
    const r1 = await semCanal.app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "torneira pingando", cliente, consentimento: true, enviar: true },
    });
    expect(r1.json().salvo).toBe(true);
    expect(r1.json().envio).toMatchObject({ enviado: false });
    expect(r1.json().envio.motivo).toContain("não configurado");

    let agora = new Date("2026-11-20T12:00:00Z");
    const enviar = vi.fn(async () => ({ canal: "whatsapp_waha", idMensagem: "msg-1" }));
    const comCanal = await montar({ canal: { disponivel: async () => true, enviar }, agora: () => agora });
    const semConsentimento = await comCanal.app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "torneira pingando", cliente, consentimento: false, enviar: true },
    });
    expect(semConsentimento.json().envio.enviado).toBe(false);
    expect(enviar).not.toHaveBeenCalled();

    const ok = await comCanal.app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "torneira pingando", cliente, consentimento: true, enviar: true },
    });
    expect(ok.json().envio).toMatchObject({ enviado: true, canal: "whatsapp_waha", idMensagem: "msg-1" });
    expect(enviar).toHaveBeenCalledWith(TENANT, "emp-a", cliente.telefone, expect.stringContaining("ORC-2026-"));

    agora = new Date("2026-11-21T12:00:00Z");
    const cedo = await comCanal.app.inject({
      method: "POST",
      url,
      headers: { authorization: "Bearer a" },
      payload: { descricaoPatologia: "torneira pingando", cliente, consentimento: true, enviar: true },
    });
    expect(cedo.json().envio.enviado).toBe(false);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("regra sem correspondência devolve lista vazia e pergunta ao cliente", () => {
    const e = escolherPorRegra("barulho estranho no telhado", []);
    expect(e.itens).toEqual([]);
    expect(e.perguntas.length).toBeGreaterThan(0);
  });
});
