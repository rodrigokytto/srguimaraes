import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { buscarNcm, montarTabelaNcm, ServicoClassificacaoNcm } from "./classificacao-ncm.ts";

const TENANT = "00000000-0000-4000-8000-00000000f031";
const EMP_A = "00000000-0000-4000-8000-0000000000a1";
const EMP_B = "00000000-0000-4000-8000-0000000000b1";

/** Trecho no formato do JSON oficial da Receita (Classif/NCM). */
const CARGA = {
  Data_Ultima_Atualizacao_NCM: "Vigente a partir de 01/04/2026",
  Ato: "Resolução Gecex nº 812/2025",
  Nomenclaturas: [
    {
      Codigo: "25.23",
      Descricao: "Cimentos hidráulicos (incluindo os cimentos não pulverizados, denominados clinkers)",
    },
    { Codigo: "2523.29", Descricao: "-- Outros" },
    { Codigo: "2523.29.10", Descricao: "--- Cimento Portland comum" },
    {
      Codigo: "90.01",
      Descricao: "Fibras ópticas e feixes de fibras ópticas; lentes de contato; lentes de qualquer matéria",
    },
    { Codigo: "9001.50.00", Descricao: "- Lentes de outras matérias, para óculos" },
    { Codigo: "90.03", Descricao: "Armações para óculos e artigos semelhantes, e suas partes" },
    { Codigo: "9003.1", Descricao: "- Armações:" },
    { Codigo: "9003.11.00", Descricao: "-- De plásticos" },
    { Codigo: "9003.19.10", Descricao: "--- De metais comuns" },
    { Codigo: "9003.19.90", Descricao: "--- Outras", Data_Fim: "31/12/2020" },
  ],
  cest: [{ cest: "2805900", ncm: "9003", descricao: "Armações para óculos" }],
};

const montar = (ia?: ConstructorParameters<typeof ServicoClassificacaoNcm>[0]["ia"]) =>
  new ServicoClassificacaoNcm({
    repositorio: new RegistrosMemoria(),
    ia,
    agora: () => new Date("2026-11-29T12:00:00Z"),
  });

describe("Classificação fiscal NCM/CEST sobre a tabela gravada", () => {
  it("monta a descrição com a hierarquia e ignora NCM fora de vigência", () => {
    const t = montarTabelaNcm(CARGA as never, "2026-11-29");
    expect(t.map((i) => i.codigo)).toEqual(["25232910", "90015000", "90031100", "90031910"]);
    expect(t.find((i) => i.codigo === "90031100")?.descricao).toContain("Armações para óculos");
    expect(buscarNcm(t, "armação de óculos em plástico acetato")[0]?.ncm).toBe("90031100");
  });

  it("sem tabela carregada, 409", async () => {
    await expect(montar().classificar(TENANT, EMP_A, "u", "Armação de acetato")).rejects.toMatchObject({ status: 409 });
  });

  it("sem IA, sugere pela busca textual com origem regra e exige revisão humana", async () => {
    const s = montar();
    const meta = await s.carregarTabela(TENANT, EMP_A, "u", CARGA);
    expect(meta.total).toBe(4);
    expect(meta.dataAtualizacao).toContain("2026");
    const c = await s.classificar(TENANT, EMP_A, "u", "Cimento Portland CP II 50kg");
    expect(c.ncm).toBe("25232910");
    expect(c.origem).toBe("regra");
    expect(c.confianca).toBeLessThanOrEqual(0.6);
    expect(c.revisaoHumanaObrigatoria).toBe(true);
    expect(c.estado).toBe("pendente_revisao");
    expect(c.tabela.ato).toBe("Resolução Gecex nº 812/2025");
  });

  it("com IA, escolhe entre os candidatos; código fora da tabela é ignorado", async () => {
    const executar = vi.fn(async () => ({
      texto: '```json\n{"ncm":"9003.11.00","confianca":0.91,"justificativa":"Armação de plástico (acetato)."}\n```',
    }));
    const s = montar({ executar });
    await s.carregarTabela(TENANT, EMP_A, "u", CARGA);
    const c = await s.classificar(TENANT, EMP_A, "u", "Armação de óculos acetato tartaruga");
    expect(c).toMatchObject({ ncm: "90031100", origem: "ia", confianca: 0.91, cest: "2805900" });
    const prompt = (executar.mock.calls[0] as unknown as [{ prompt: string }])[0].prompt;
    expect(prompt).toContain("90031100");

    const inventa = montar({
      executar: async () => ({ texto: '{"ncm":"12345678","confianca":0.99,"justificativa":"x"}' }),
    });
    await inventa.carregarTabela(TENANT, EMP_A, "u", CARGA);
    const r = await inventa.classificar(TENANT, EMP_A, "u", "Armação de óculos acetato");
    expect(r.origem).toBe("regra");
    expect(r.ncm).toBe("90031100");

    const quebrada = montar({
      executar: async () => {
        throw new Error("sem rota");
      },
    });
    await quebrada.carregarTabela(TENANT, EMP_A, "u", CARGA);
    expect((await quebrada.classificar(TENANT, EMP_A, "u", "Lentes para óculos")).origem).toBe("regra");
  });

  it("revisão humana confirma NCM existente na tabela; isolado por empresa", async () => {
    const s = montar();
    await s.carregarTabela(TENANT, EMP_A, "u", CARGA);
    const c = await s.classificar(TENANT, EMP_A, "u", "Lente para óculos de resina");
    await expect(s.revisar(TENANT, EMP_A, "rev", c.id, { ncm: "1111.11.11" })).rejects.toMatchObject({ status: 422 });
    const r = await s.revisar(TENANT, EMP_A, "rev", c.id, { ncm: "9001.50.00" });
    expect(r.estado).toBe("revisada");
    expect(r.revisao?.ncm).toBe("90015000");
    expect(await s.listar(TENANT, EMP_B)).toEqual([]);
    expect(await s.meta(TENANT, EMP_B)).toBeNull();
    await expect(s.classificar(TENANT, EMP_B, "u", "Lente")).rejects.toMatchObject({ status: 409 });
  });
});
