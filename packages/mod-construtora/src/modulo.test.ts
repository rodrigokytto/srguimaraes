import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const E2 = "00000000-0000-4000-8000-000000000012";
describe("Módulo de construtora", () => {
  it("aprova a medição uma vez e publica a unidade por evento", async () => {
    const eventos = new BarramentoMemoria();
    const modulo = criarModuloConstrutora({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async (_tenant, site) =>
        site === "outra" ? { id: E2, nome: "Outra construtora" } : { id: E, nome: "Construtora teste" },
      agora: () => new Date("2026-10-21T15:00:00Z"),
    });
    const chamar = criarChamador(modulo.router)({
      tenantId: T,
      usuarioId: "u-1",
      permissoes: new Set(["*"]),
      db: null,
      eventos,
      servicos: new RegistroServicos(),
    });
    const obra = await chamar.obras.criar({
      site: "teste",
      nome: "Casa teste",
      tipo: "casa_venda",
      bairro: "Centro",
      custoPrevisto: 100000,
    });
    const etapa = await chamar.etapas.criar({
      site: "teste",
      obraId: obra.id,
      nome: "Fundação",
      ordem: 1,
      previsto: 40000,
    });
    const medicao = await chamar.medicoes.enviar({
      site: "teste",
      obraId: obra.id,
      etapaId: etapa.id,
      percentual: 50,
      valor: 20000,
      documentoRef: "med-1",
    });
    await chamar.medicoes.aprovar({ site: "teste", medicaoId: medicao.id });
    await chamar.medicoes.aprovar({ site: "teste", medicaoId: medicao.id });
    const segundaMedicao = await chamar.medicoes.enviar({
      site: "teste",
      obraId: obra.id,
      etapaId: etapa.id,
      percentual: 75,
      valor: 30000,
      documentoRef: "med-2",
    });
    await chamar.medicoes.aprovar({ site: "teste", medicaoId: segundaMedicao.id });
    const resumo = await chamar.obras.resumo({ site: "teste" });
    expect(resumo.custoRealizado).toBe(30000);
    expect(resumo.medicoes[0]?.status).toBe("aprovada");
    const publicada = await chamar.obras.publicarUnidade({
      site: "teste",
      obraId: obra.id,
      codigoImovel: "CASA-1",
      precoVenda: 180000,
    });
    expect(publicada.publicadaEm).toBe("2026-10-21T15:00:00.000Z");
    expect(eventos.historico.filter((e) => e.tipo === "construtora.medicao.aprovada")).toHaveLength(2);
    expect(eventos.historico.some((e) => e.tipo === "construtora.unidade.publicada")).toBe(true);
    expect(modulo.modulo.ferramentas?.map((f) => f.nome)).toEqual([
      "construtora_status_obra",
      "construtora_listar_unidades_venda",
    ]);
    await expect(
      chamar.obras.publicarUnidade({ site: "outra", obraId: obra.id, codigoImovel: "CASA-2", precoVenda: 180000 }),
    ).rejects.toThrow(/Obra não encontrada/);
  });
});
