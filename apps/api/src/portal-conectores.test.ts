import { afterEach, describe, expect, it, vi } from "vitest";
import { adaptadorPorAmbiente } from "./portal.ts";

const c = {
  id: "ficticia",
  empresa: "empresa-ficticia",
  criadoEm: "2026-10-22T12:00:00Z",
  instituicao: "mercadopago" as const,
  nome: "Conexão fictícia",
  ambiente: "homologacao" as const,
  credencialRef: "PORTAL_BANCO_MP_TESTE_TOKEN",
  ativo: true,
};
afterEach(() => vi.unstubAllEnvs());
describe("Credenciais dos conectores", () => {
  it("só disponibiliza consulta para tenant, empresa, ambiente e segredo correspondentes", () => {
    vi.stubEnv("PORTAL_BANCO_MP_TESTE_TENANT_ID", "tenant-ficticio");
    vi.stubEnv("PORTAL_BANCO_MP_TESTE_EMPRESA_ID", c.empresa);
    vi.stubEnv("PORTAL_BANCO_MP_TESTE_AMBIENTE", c.ambiente);
    vi.stubEnv(c.credencialRef, "credencial-apenas-ficticia");
    expect(adaptadorPorAmbiente(c, "tenant-ficticio", c.empresa)?.emissor).toBeUndefined();
    expect(adaptadorPorAmbiente(c, "tenant-ficticio", c.empresa)?.consultar).toBeTypeOf("function");
    expect(adaptadorPorAmbiente(c, "outro-tenant", c.empresa)).toBeUndefined();
    expect(adaptadorPorAmbiente(c, "tenant-ficticio", "outra-empresa")).toBeUndefined();
    expect(adaptadorPorAmbiente({ ...c, ambiente: "producao" }, "tenant-ficticio", c.empresa)).toBeUndefined();
    vi.stubEnv(c.credencialRef, "");
    expect(adaptadorPorAmbiente(c, "tenant-ficticio", c.empresa)).toBeUndefined();
  });
});
