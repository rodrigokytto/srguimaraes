import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it, vi } from "vitest";
import { criarModuloDados } from "./index.ts";

it("grafo não revela comprador nem valor contratual sem permissões próprias", async () => {
  const tenant = randomUUID(),
    empresa = randomUUID(),
    contratoId = randomUUID(),
    imovelId = randomUUID();
  const comprador = vi.fn(async () => ({
    contratoId,
    nome: "Comprador inteiramente fictício",
    pessoaId: null,
    confirmadoEm: "2026-10-01",
  }));
  const m = criarModuloDados({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async (t) => (t === tenant ? { id: empresa, nome: "Empresa fictícia" } : null),
    fonteImobiliaria: {
      listar: async () => [
        {
          id: imovelId,
          titulo: "Casa fictícia",
          codigo: "FIC-01",
          status: "vendido",
          atualizadoEm: new Date(),
          cidade: "Tangará da Serra",
          uf: "MT",
        },
      ],
    },
    fonteHistoricoImobiliario: {
      comprador,
      listar: async () => ({
        itens: [{ contratoId, imovelId, confirmadoEm: "2026-10-01", valorNegocioCentavos: 28000000 }],
        semVinculo: 0,
      }),
    },
  });
  const caller = (permissoes: string[], t = tenant) =>
    m.router.createCaller({
      tenantId: t,
      usuarioId: "teste",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  const g = await caller(["dados.ler"]).historicoImobiliario({ site: "guimaraes", termo: "" });
  expect(g.podeVerComprador).toBe(false);
  expect(g.imoveis[0]?.contratos[0]?.valorNegocioCentavos).toBeNull();
  expect(JSON.stringify(g)).not.toContain("Comprador inteiramente fictício");
  await expect(
    caller(["dados.ler", "portal.financeiro"]).compradorContrato({ site: "guimaraes", contratoId }),
  ).rejects.toThrow();
  await expect(caller(["*"], randomUUID()).compradorContrato({ site: "guimaraes", contratoId })).rejects.toThrow();
  expect(comprador).not.toHaveBeenCalled();
  const p = await caller(["*"]).compradorContrato({ site: "guimaraes", contratoId });
  expect(p.nome).toBe("Comprador inteiramente fictício");
  expect(comprador).toHaveBeenCalledWith(tenant, empresa, contratoId, "teste");
});
