import { describe, expect, it, vi } from "vitest";
import { autorizarExecucao } from "./autorizacao-agentes.ts";
import type { UsuarioPublico } from "./usuarios.ts";

const ctx = {
  tenantId: "tenant",
  empresaId: "empresa",
  site: "dominio.local",
  ator: "usuario",
  permissoes: ["dados.ler"],
};
const usuario = { id: "usuario", ativo: true } as UsuarioPublico;
const dependencias = () => ({
  resolverSite: async () => ({ tenantId: "tenant", empresaId: "empresa", chave: "guimaraes" }),
  listarUsuarios: vi.fn(async () => [usuario]),
  permissoes: () => ["dados.ler"],
  agendadorLiberado: () => false,
});
describe("Autorização dos agentes", () => {
  it("resolve o domínio para a chave da conta antes de validar", async () => {
    const d = dependencias();
    expect(await autorizarExecucao(ctx, d)).toBe(true);
    expect(d.listarUsuarios).toHaveBeenCalledWith("tenant", "guimaraes");
  });
  it("recusa outra empresa e permissão revogada", async () => {
    const d = dependencias();
    expect(await autorizarExecucao({ ...ctx, empresaId: "outra" }, d)).toBe(false);
    expect(await autorizarExecucao({ ...ctx, permissoes: ["gravar"] }, d)).toBe(false);
  });
  it("agendador exige opt-in persistente e não pode emitir notas ou publicar", async () => {
    const d = dependencias();
    expect(await autorizarExecucao({ ...ctx, ator: "agendador" }, d)).toBe(false);
    d.agendadorLiberado = () => true;
    expect(await autorizarExecucao({ ...ctx, ator: "agendador" }, d)).toBe(true);
    expect(await autorizarExecucao({ ...ctx, ator: "agendador", permissoes: ["fiscal.nfse.producao"] }, d)).toBe(false);
  });
});
