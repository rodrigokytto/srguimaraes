import { createHmac } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { criarEntradaLeadsMeta, type LeadMeta, type RotaLeadMeta } from "./meta-leads.ts";

const rota: RotaLeadMeta = {
  tenantId: "00000000-0000-4000-8000-000000000001",
  empresaId: "00000000-0000-4000-8000-000000000011",
  empresaNome: "Ótica fictícia",
  negocio: "otica",
  paginaId: "123456",
  formularioId: "234567",
  ativo: true,
  tokenRef: "META_TOKEN_TESTE",
  campoConsentimento: "aceita_contato",
  valorConsentimento: "sim",
  politicaUrl: "https://example.test/privacidade",
  politicaVersao: "teste-1",
};
const corpo = Buffer.from(
  JSON.stringify({
    object: "page",
    entry: [
      {
        id: rota.paginaId,
        changes: [
          {
            field: "leadgen",
            value: {
              page_id: rota.paginaId,
              form_id: rota.formularioId,
              leadgen_id: "345678",
              created_time: 1793020000,
            },
          },
        ],
      },
    ],
  }),
);
const assinar = (b: Buffer) => `sha256=${createHmac("sha256", "segredo-ficticio").update(b).digest("hex")}`;
function montar(rotas = [rota], agora?: () => number) {
  const repo = new RegistrosMemoria(),
    entregar = vi.fn<(lead: LeadMeta) => Promise<void>>(async () => {}),
    buscar = vi.fn<typeof fetch>(async () =>
      Response.json({
        id: "345678",
        form_id: rota.formularioId,
        created_time: "2026-10-26T10:00:00+0000",
        platform: "instagram",
        field_data: [
          { name: "full_name", values: ["Cliente fictício"] },
          { name: "phone_number", values: ["65999990000"] },
          { name: "aceita_contato", values: ["sim"] },
          { name: "receita", values: ["dado-saude-descartar"] },
        ],
      }),
    );
  const entrada = criarEntradaLeadsMeta({
    repo,
    rotas,
    appSecret: "segredo-ficticio",
    verifyToken: "verificacao-ficticia",
    versao: "v23.0",
    segredo: () => "token-ficticio",
    entregar,
    buscar,
    agora,
  });
  return { repo, entregar, buscar, entrada };
}
describe("entrada autorizada de leads Meta", () => {
  it("recusa assinatura, corpo e mapeamento inválidos sem consultar contato", async () => {
    const { entrada, buscar } = montar();
    await expect(entrada.receber(corpo, "sha256=invalido")).rejects.toThrow();
    expect(await entrada.receber(corpo, assinar(corpo))).toEqual({ aceitos: 1 });
    const alheia = Buffer.from(corpo.toString().replaceAll('"123456"', '"999999"'));
    expect(await entrada.receber(alheia, assinar(alheia))).toEqual({ aceitos: 0 });
    expect(buscar).not.toHaveBeenCalled();
  });
  it("preserva idempotência, minimiza dados e separa negócio sem presumir compartilhamento", async () => {
    const { entrada, entregar, buscar, repo } = montar();
    await entrada.receber(corpo, assinar(corpo));
    await entrada.receber(corpo, assinar(corpo));
    await entrada.processar(rota.tenantId, rota.empresaId);
    await entrada.processar(rota.tenantId, rota.empresaId);
    expect(entregar).toHaveBeenCalledTimes(1);
    expect(entregar.mock.calls[0]?.[0]).toMatchObject({
      negocio: "otica",
      origem: "instagram",
      nome: "Cliente fictício",
    });
    expect(JSON.stringify(entregar.mock.calls)).not.toMatch(/receita|dado-saude|compartilhamento/);
    expect(buscar).toHaveBeenCalledTimes(1);
    const registros = await repo.transacao(rota.tenantId, (tx) => tx.listar("meta_lead_entrada", rota.empresaId));
    expect(JSON.stringify(registros)).not.toMatch(/Cliente fictício|65999990000|token-ficticio|dado-saude/);
  });
  it("não entrega sem aceite explícito e não muda para outra empresa", async () => {
    const { entrada, buscar, entregar } = montar();
    buscar.mockResolvedValue(
      Response.json({
        id: "345678",
        form_id: rota.formularioId,
        field_data: [{ name: "full_name", values: ["Cliente fictício"] }],
      }),
    );
    await entrada.receber(corpo, assinar(corpo));
    expect(await entrada.processar(rota.tenantId, "00000000-0000-4000-8000-000000000099")).toEqual({ processados: 0 });
    await entrada.processar(rota.tenantId, rota.empresaId);
    expect(entregar).not.toHaveBeenCalled();
  });
  it("fonte pausada não recebe nem processa e configuração duplicada é recusada", async () => {
    const { entrada, buscar } = montar([{ ...rota, ativo: false }]);
    expect(await entrada.receber(corpo, assinar(corpo))).toEqual({ aceitos: 0 });
    await entrada.processar(rota.tenantId, rota.empresaId);
    expect(buscar).not.toHaveBeenCalled();
    expect(() => montar([rota, { ...rota, empresaId: "00000000-0000-4000-8000-000000000099" }])).toThrow();
  });
  it("handshake requer modo, token exato e desafio limitado", () => {
    const { entrada } = montar();
    expect(
      entrada.verificar({
        "hub.mode": "subscribe",
        "hub.verify_token": "verificacao-ficticia",
        "hub.challenge": "123",
      }),
    ).toBe("123");
    expect(
      entrada.verificar({ "hub.mode": "subscribe", "hub.verify_token": "outro", "hub.challenge": "123" }),
    ).toBeNull();
  });
  it("pausa persistida impede processamento e retomada exige a versão atual", async () => {
    const { entrada, buscar } = montar();
    await entrada.receber(corpo, assinar(corpo));
    await entrada.configurar(rota.tenantId, rota.empresaId, false, 0, "operador-ficticio");
    expect(await entrada.processar(rota.tenantId, rota.empresaId)).toEqual({ processados: 0 });
    expect(buscar).not.toHaveBeenCalled();
    await expect(entrada.configurar(rota.tenantId, rota.empresaId, true, 0, "operador-ficticio")).rejects.toThrow();
    await entrada.configurar(rota.tenantId, rota.empresaId, true, 1, "operador-ficticio");
    expect(await entrada.processar(rota.tenantId, rota.empresaId)).toEqual({ processados: 1 });
  });
  it("respeita Retry-After sem trocar token ou consultar antes do prazo", async () => {
    let instante = Date.now();
    const { entrada, buscar } = montar([rota], () => instante);
    buscar.mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "7200" } }));
    await entrada.receber(corpo, assinar(corpo));
    await entrada.processar(rota.tenantId, rota.empresaId);
    instante += 601000;
    await entrada.processar(rota.tenantId, rota.empresaId);
    expect(buscar).toHaveBeenCalledTimes(1);
    instante += 6600000;
    await entrada.processar(rota.tenantId, rota.empresaId);
    expect(buscar).toHaveBeenCalledTimes(2);
  });
  it("duas execuções concorrentes entregam uma vez e usam somente a origem oficial", async () => {
    const { entrada, buscar, entregar } = montar();
    await entrada.receber(corpo, assinar(corpo));
    await Promise.all([
      entrada.processar(rota.tenantId, rota.empresaId),
      entrada.processar(rota.tenantId, rota.empresaId),
    ]);
    expect(entregar).toHaveBeenCalledTimes(1);
    const [url, op] = buscar.mock.calls[0]!;
    const u = new URL(String(url));
    expect(u.origin).toBe("https://graph.facebook.com");
    expect(u.searchParams.has("access_token")).toBe(false);
    expect(op?.method).toBe("GET");
    expect(op?.redirect).toBe("error");
  });
});
