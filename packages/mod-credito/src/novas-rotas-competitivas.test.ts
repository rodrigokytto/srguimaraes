import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloCredito } from "./index.ts";

describe("Novas Rotas Competitivas da Mesa de Crédito e Corban Guimarães", () => {
  const eventos = new BarramentoMemoria();
  const servicos = new RegistroServicos();
  const m = criarModuloCredito({
    repositorio: new RegistrosMemoria(),
    agora: () => new Date("2026-11-21T15:00:00Z"),
  });

  const ctx: ContextoPlataforma = {
    tenantId: "00000000-0000-4000-8000-000000000001",
    usuarioId: "analista-corban-01",
    permissoes: new Set(["credito.ler", "credito.analisar", "credito.decidir", "credito.integrar"]),
    db: null,
    eventos,
    servicos,
  };

  const caller = m.router.createCaller(ctx);

  it("ata e 2º voto sobre propostas de exemplo foram desligados (a mesa real fica na esteira do Corban)", async () => {
    await expect(caller.segundoVoto.obterAtaColegiada({})).rejects.toThrow(/esteira do Corban/);
    await expect(caller.segundoVoto.registrarVotoColegiado({ propostaId: "PRP-QUALQUER" } as never)).rejects.toThrow(
      /esteira do Corban/,
    );
    await expect(caller.dossieCorban.gerarDossieCompleto({})).rejects.toThrow(/esteira do Corban/);
  });

  it("deve avaliar os 5 Cs do Crédito Imobiliário com pontuação explicável de 0 a 1000", async () => {
    const avaliacao = await caller.cincoCs.avaliar({
      cpf: "000.000.002-72",
      nome: "Lucas Dias da Silva",
      rendaBrutaMensalCentavos: 31_000_00,
      valorImovelCentavos: 85_000_000,
      valorFinanciamentoCentavos: 68_000_000,
      prazoMeses: 360,
      scoreBureau: 895,
      possuiRestricaoBacen: false,
      protestosCartorioQtd: 0,
      tempoEmpregoMeses: 72,
      regimeTrabalho: "empresario",
      saldoFgtsCentavos: 8_500_000,
      valorEntradaRecursosPropriosCentavos: 17_000_000,
      laudoEngenhariaConforme: true,
      matriculaSemGravamesOuOnus: true,
    });

    expect(avaliacao).toBeDefined();
    expect(avaliacao.scoreConsolidado).toBeGreaterThanOrEqual(0);
    expect(avaliacao.scoreConsolidado).toBeLessThanOrEqual(1000);
    expect(avaliacao.dimensoes.length).toBe(5);
    expect(avaliacao.indicadores.dtiComprometimentoPct).toBeGreaterThan(0);
    expect(avaliacao.indicadores.ltvFinanciamentoPct).toBeGreaterThan(0);
  });

  it("deve enquadrar proposta no Minha Casa Minha Vida oficial e simular quotas", async () => {
    const enquadramento = await caller.mcmvCaixa.enquadrar({
      rendaFamiliarCentavos: 420000, // R$ 4.200,00 -> Faixa 2
      valorImovelCentavos: 25000000,
    });

    expect(enquadramento).toBeDefined();
    expect(enquadramento.faixa).toBe("MCMV_FAIXA2");
    expect(enquadramento.subsidioMaximoCentavos).toBeGreaterThan(0);

    const simulacao = await caller.mcmvCaixa.simular({
      valorImovelCentavos: 25000000,
      rendaFamiliarCentavos: 420000,
      prazoMeses: 360,
      sistema: "SAC",
      cotistaFgts: true,
    });

    expect(simulacao).toBeDefined();
    expect(simulacao.valorFinanciadoCentavos).toBeGreaterThan(0);
    expect(simulacao.parcelaInicialCentavos).toBeGreaterThan(0);
  });
});
