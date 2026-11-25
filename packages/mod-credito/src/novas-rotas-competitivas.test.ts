import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloCredito } from "./index.ts";

describe("Novas Rotas Competitivas da Mesa de Crédito e Corban Casa Nova", () => {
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

  it("deve obter a ata colegiada e registrar 2º voto com alçadas deliberativas", async () => {
    const ata = await caller.segundoVoto.obterAtaColegiada({});
    expect(ata).toBeDefined();
    expect(ata.alcadasDisponiveis.length).toBe(3);
    expect(ata.clienteNome).toBeDefined();

    const registro = await caller.segundoVoto.registrarVotoColegiado({
      propostaId: ata.propostaId,
      segundoVotanteNome: "Fabio Henrique de Oliveira",
      segundoVotanteCargo: "Gerente Executivo de Risco & Crédito",
      decisao: "favoravel",
      parecerFundamentado:
        "Proposta com DTI 24,1%, garantia em alienação fiduciária sólida e capacidade de pagamento verificada.",
      condicionantes: ["Apresentar certidão negativa de débitos municipais de Tangará da Serra"],
    });

    expect(registro.sucesso).toBe(true);
    expect(registro.aprovadoDefinitivo).toBe(true);
    expect(registro.hashSegundoVotoSha256).toBeDefined();
    expect(registro.hashSegundoVotoSha256.length).toBe(64);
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

  it("deve gerar dossiê probatório estruturado para envio à Caixa e Corban", async () => {
    const dossie = await caller.dossieCorban.gerarDossieCompleto({});
    expect(dossie).toBeDefined();
    expect(dossie.propostaId).toBeDefined();
    expect(dossie.hashSha256Dossie).toBeDefined();
    expect(dossie.hashSha256Dossie.length).toBe(64);
    expect(Object.keys(dossie.checklistDocumentos).length).toBeGreaterThan(0);
  });
});
