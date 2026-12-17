import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe("ações comerciais da imobiliária com responsável antigo", () => {
  it("troca responsável que não é id de usuário por null e mantém o id válido", async () => {
    const site = siteGuimaraes();
    const repo = new RepositorioMemoria({ sites: [site], imoveis: imoveisDemonstracao(agora) });
    const imob = criarModuloImobiliaria({ repositorio: repo, agora: () => agora });
    const base = {
      tenantId: DEMO_TENANT,
      empresaId: site.empresaId,
      tipo: "contato" as const,
      status: "novo" as const,
      imovelId: null,
      imovelCodigo: null,
      telefone: "+5565999990000",
      email: null,
      mensagem: null,
      visita: null,
      proposta: null,
      encomenda: null,
      consentimentoContato: true,
      consentimentoGrupo: false,
      origem: "painel",
      observacoesInternas: null,
      proximaAcao: null,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    const valido = "3f1c2b4a-1d2e-4f5a-8b6c-7d8e9f0a1b2c";
    await repo.salvarLead({
      ...base,
      id: "00000000-0000-4000-a000-000000000101",
      protocolo: "CN-0001-0001",
      nome: "Pessoa Ficticia Um",
      responsavelId: "c2",
    } as never);
    await repo.salvarLead({
      ...base,
      id: "00000000-0000-4000-a000-000000000102",
      protocolo: "CN-0001-0002",
      nome: "Pessoa Ficticia Dois",
      responsavelId: valido,
    } as never);
    const acoes = await imob.comercial.acoes(DEMO_TENANT, site.empresaId);
    const porLead = new Map(acoes.map((a) => [a.referenciaId, a.responsavelId]));
    expect(porLead.get("00000000-0000-4000-a000-000000000101")).toBeNull();
    expect(porLead.get("00000000-0000-4000-a000-000000000102")).toBe(valido);
    expect(acoes.every((a) => a.responsavelId === null || UUID.test(a.responsavelId))).toBe(true);
  });
});
