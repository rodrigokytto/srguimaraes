import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoLinhaBalancoObra } from "./linha-balanco-obra.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";
const OUTRA = "00000000-0000-4000-8000-0000000000b2";

const atividades = [
  {
    id: "fundacao",
    nome: "Fundação",
    etapaIds: ["et-fund"],
    duracaoDiasPorUnidade: 2,
    tamanhoEquipe: 4,
    ritmoPlanejadoUnidadesPorSemana: 2,
    bufferDias: 1,
  },
  {
    id: "alvenaria",
    nome: "Alvenaria",
    duracaoDiasPorUnidade: 3,
    tamanhoEquipe: 5,
    ritmoPlanejadoUnidadesPorSemana: 1.5,
    bufferDias: 1,
    predecessoraId: "fundacao",
  },
];

describe("linha de balanço gravada por obra", () => {
  let repo: RegistrosMemoria;
  let servico: ServicoLinhaBalancoObra;
  let obra: string;

  beforeEach(async () => {
    repo = new RegistrosMemoria();
    servico = new ServicoLinhaBalancoObra(repo, () => new Date("2026-11-28T12:00:00Z"));
    obra = randomUUID();
    await repo.transacao(TENANT, async (tx) => {
      await tx.salvar("obra", obra, EMPRESA, { id: obra, empresaId: EMPRESA, codigo: "OB-1", nome: "Obra sintética" });
      for (let i = 1; i <= 4; i++) {
        const id = randomUUID();
        await tx.salvar("unidade", id, EMPRESA, { id, obraId: obra, codigo: `U${i}` });
      }
      await tx.salvar("orcamento", "orc-1", EMPRESA, {
        id: "orc-1",
        obraId: obra,
        status: "aprovado",
        etapas: [
          { id: "et-fund", nome: "Fundação", itens: [{ id: "it-1", totalCentavos: 100_000 }] },
          { id: "et-alv", nome: "Alvenaria", itens: [{ id: "it-2", totalCentavos: 100_000 }] },
        ],
      });
    });
  });

  it("sem configuração não há LOB gravada (nada de modelo fixo)", async () => {
    const r = await servico.obter(TENANT, EMPRESA, obra);
    expect(r.configuracao).toBeNull();
    expect(r.linhaBalanco).toBeNull();
    expect(r.unidadesObra).toBe(4);
    expect(r.etapasOrcamento.map((e) => e.id)).toEqual(["et-fund", "et-alv"]);
  });

  it("usa as unidades da obra e deriva o ritmo real das medições aprovadas", async () => {
    await repo.transacao(TENANT, (tx) =>
      tx.salvar("medicao", "med-1", EMPRESA, {
        id: "med-1",
        obraId: obra,
        status: "aprovada",
        periodoInicio: "2026-11-02",
        periodoFim: "2026-11-15",
        itens: [{ itemId: "it-1", etapaId: "et-fund", percentualAcumulado: 50, percentualPeriodo: 50 }],
      }),
    );
    const lob = await servico.configurar(TENANT, EMPRESA, "u1", obra, { dataInicio: "2026-11-02", atividades });
    expect(lob.origemUnidades).toBe("vendas");
    expect(lob.resultado.totalUnidades).toBe(4);
    const fund = lob.acompanhamento.find((a) => a.atividadeId === "fundacao");
    expect(fund).toMatchObject({
      origem: "medicao_rateada_em_sequencia",
      percentual: 50,
      unidadesEquivalentes: 2,
      unidadesConcluidas: 2,
      ritmoReal: 1,
      desvioRitmoPercentual: -50,
      terminoProjetado: "2026-11-29",
    });
    expect(lob.acompanhamento.find((a) => a.atividadeId === "alvenaria")?.origem).toBe("sem_avanco");
    const gravada = await servico.obter(TENANT, EMPRESA, obra);
    expect(gravada.linhaBalanco?.geradaEm).toBe("2026-11-28T12:00:00.000Z");
    expect(JSON.stringify(gravada)).not.toMatch(/Tangar/);
  });

  it("registro por unidade tem prioridade e entra nos pontos da LOB", async () => {
    await servico.configurar(TENANT, EMPRESA, "u1", obra, {
      dataInicio: "2026-11-02",
      unidades: [
        { id: "P1", nome: "Pavimento 1", sequencia: 1 },
        { id: "P2", nome: "Pavimento 2", sequencia: 2 },
      ],
      atividades,
    });
    await servico.registrarAvanco(TENANT, EMPRESA, "u2", obra, {
      atividadeId: "alvenaria",
      unidadeId: "P1",
      percentual: 40,
      data: "2026-11-10",
    });
    const lob = await servico.registrarAvanco(TENANT, EMPRESA, "u2", obra, {
      atividadeId: "alvenaria",
      unidadeId: "P1",
      percentual: 100,
      data: "2026-11-16",
    });
    const alv = lob.acompanhamento.find((a) => a.atividadeId === "alvenaria");
    expect(alv).toMatchObject({
      origem: "registro_unidade",
      unidadesConcluidas: 1,
      periodo: { inicio: "2026-11-10", fim: "2026-11-16" },
    });
    expect(alv?.ritmoReal).toBe(1);
    const ponto = lob.resultado.atividades.find((a) => a.atividadeId === "alvenaria")?.pontos[0];
    expect(ponto).toMatchObject({ unidadeId: "P1", status: "concluida", dataFimReal: "2026-11-16" });
    await expect(
      servico.registrarAvanco(TENANT, EMPRESA, "u2", obra, {
        atividadeId: "alvenaria",
        unidadeId: "X",
        percentual: 1,
        data: "2026-11-16",
      }),
    ).rejects.toThrow(/Unidade não pertence/);
  });

  it("valida etapa fora do orçamento, predecessora e isola empresas", async () => {
    await expect(
      servico.configurar(TENANT, EMPRESA, "u1", obra, {
        dataInicio: "2026-11-02",
        atividades: [{ ...atividades[0], etapaIds: ["nao-existe"] }],
      }),
    ).rejects.toThrow(/não está no orçamento/);
    await expect(
      servico.configurar(TENANT, EMPRESA, "u1", obra, { dataInicio: "2026-11-02", atividades: [atividades[1]] }),
    ).rejects.toThrow(/predecessora/);
    await expect(servico.obter(TENANT, OUTRA, obra)).rejects.toThrow(/Obra não encontrada/);
  });
});
