import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  ErroVinculo,
  entradaVinculo,
  FonteVinculoEmpregaticio,
  resumoVinculo,
  salvarVinculo,
  TIPO_REGISTRO_VINCULO,
} from "./vinculo.ts";

const T = "00000000-0000-4000-8000-0000000000c1";
const P = "00000000-0000-4000-8000-0000000000d1";
const P2 = "00000000-0000-4000-8000-0000000000d2";

const vinculo = {
  pessoaId: P,
  origem: { sistema: "nossagente", idExterno: "7" },
  empregador: "Usina Exemplo S/A",
  cargo: "Analista",
  admissao: "2018-03-01",
  situacao: "Ativo",
  salarioMensalCentavos: 650_000,
  estadoCivil: "C",
  grauInstrucao: "9",
  cnh: { numero: "01234567890", categoria: "AB", emissao: "2020-01-10", validade: "2030-01-10" },
};

describe("entradaVinculo", () => {
  it("aceita o vínculo completo e recusa campo fora do contrato", () => {
    expect(entradaVinculo.safeParse(vinculo).success).toBe(true);
    expect(entradaVinculo.safeParse({ ...vinculo, pis: "123" }).success).toBe(false);
  });

  it("recusa salário negativo e data fora do formato", () => {
    expect(entradaVinculo.safeParse({ ...vinculo, salarioMensalCentavos: -1 }).success).toBe(false);
    expect(entradaVinculo.safeParse({ ...vinculo, admissao: "01/03/2018" }).success).toBe(false);
  });
});

describe("resumoVinculo", () => {
  it("mostra renda, tempo de vínculo e CNH sem expor o número inteiro", () => {
    const r = resumoVinculo(entradaVinculo.parse(vinculo), new Date("2026-10-30T12:00:00Z"));
    expect(r).toMatchObject({
      empregador: "Usina Exemplo S/A",
      cargo: "Analista",
      situacao: "Ativo",
      rendaMensalCentavos: 650_000,
      tempoVinculoMeses: 103,
      cnhCategoria: "AB",
      cnhValidade: "2030-01-10",
      cnhFinal: "7890",
      cnhVencida: false,
    });
    expect(JSON.stringify(r)).not.toContain("01234567890");
  });

  it("não inventa campo ausente", () => {
    const r = resumoVinculo(entradaVinculo.parse({ pessoaId: P, origem: vinculo.origem, empregador: "X" }));
    expect(r).toEqual({ empregador: "X", fonte: "nossagente" });
  });
});

describe("FonteVinculoEmpregaticio", () => {
  const montar = async (
    resolver?: (t: string, p: string) => Promise<{ pessoaId: string; aliases: string[] } | null>,
  ) => {
    const repo = new RegistrosMemoria();
    await salvarVinculo(repo, T, entradaVinculo.parse(vinculo));
    return {
      repo,
      fonte: new FonteVinculoEmpregaticio(repo, resolver ?? null, () => new Date("2026-10-30T12:00:00Z")),
    };
  };

  it("é uma consulta de análise de crédito", async () => {
    const { fonte } = await montar();
    expect(fonte.tipo).toBe("vinculo_empregaticio");
  });

  it("devolve o resumo da pessoa", async () => {
    const { fonte } = await montar();
    const r = await fonte.consultar(T, P);
    expect(r.resumo.rendaMensalCentavos).toBe(650_000);
  });

  it("acha o vínculo gravado numa pessoa que depois foi unificada", async () => {
    const { fonte } = await montar(async () => ({ pessoaId: P2, aliases: [P2, P] }));
    const r = await fonte.consultar(T, P2);
    expect(r.resumo.empregador).toBe("Usina Exemplo S/A");
  });

  it("sem vínculo, a consulta falha com mensagem segura (vira situação 'erro' no dossiê)", async () => {
    const { fonte } = await montar();
    await expect(fonte.consultar(T, P2)).rejects.toBeInstanceOf(ErroVinculo);
  });

  it("guarda um registro por pessoa no schema do crédito, e regravar substitui", async () => {
    const { repo } = await montar();
    await salvarVinculo(repo, T, entradaVinculo.parse({ ...vinculo, salarioMensalCentavos: 700_000 }));
    const todos = await repo.transacao(T, (tx) => tx.listar<{ salarioMensalCentavos: number }>(TIPO_REGISTRO_VINCULO));
    expect(todos).toHaveLength(1);
    expect(todos[0]!.salarioMensalCentavos).toBe(700_000);
  });
});
