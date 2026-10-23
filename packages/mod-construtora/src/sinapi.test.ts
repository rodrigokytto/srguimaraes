import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Diagnostico, ReferenciaSinapi } from "./sinapi.ts";
import { lerCsv, lerNumero, lerTabelaSinapi, SinapiMemoria } from "./sinapi.ts";

const universo = readFileSync(new URL("./fixtures/sinapi-universo-exemplo.csv", import.meta.url), "utf8");
const T = "00000000-0000-4000-8000-000000000001";

describe("leitura do SINAPI", () => {
  it("lê o CSV do universo-sinapi (preço por UF no dicionário, regime pela coluna) com diagnósticos", () => {
    const r = lerTabelaSinapi(universo, {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "insumo",
    });
    const porCodigo = Object.fromEntries(r.itens.map((i) => [i.codigo, i]));
    expect(Object.keys(porCodigo).sort()).toEqual(["1379", "370", "94965"]);
    expect(porCodigo["370"]).toMatchObject({ precoCentavos: 9900, tipo: "insumo", unidade: "M3" }); // vale a última linha
    expect(porCodigo["1379"]?.precoCentavos).toBe(87); // não desonerado (ISD), não o ICD
    expect(porCodigo["94965"]).toMatchObject({ tipo: "composicao", precoCentavos: 51240 });
    expect(porCodigo["94965"]?.descricao).toContain("TRACO 1:2,3:2,7");
    const motivos = r.diagnosticos.map((d: Diagnostico) => d.motivo).join(" | ");
    expect(motivos).toContain("Sem preço para MT"); // pedreiro só tem AC
    expect(motivos).toContain("Código ausente");
    expect(motivos).toContain("repetido");
    const desonerado = lerTabelaSinapi(universo, {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "desonerado",
      tipoPadrao: "insumo",
    });
    expect(desonerado.itens.map((i) => [i.codigo, i.precoCentavos])).toEqual([["1379", 85]]);
  });

  it("recusa linhas de outra referência e cabeçalho sem colunas obrigatórias", () => {
    const r = lerTabelaSinapi(universo, {
      uf: "MT",
      mes: "2026-08",
      desoneracao: "nao_desonerado",
      tipoPadrao: "insumo",
    });
    expect(r.itens).toEqual([]);
    expect(r.diagnosticos[0]?.motivo).toContain("Referência 2026-09");
    const ruim = lerTabelaSinapi("a;b\n1;2", {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "desonerado",
      tipoPadrao: "insumo",
    });
    expect(ruim.diagnosticos[0]?.motivo).toContain("Cabeçalho");
  });

  it("lê planilha tabular com ponto e vírgula, preço desonerado/não desonerado e coluna de UF", () => {
    const csv = [
      "UF;Código SINAPI;Descrição;Unidade;Preço Desonerado;Preço Não Desonerado",
      'MT;88309;"PEDREIRO COM ENCARGOS; HORISTA";H;"28,10";"31,45"',
      "SP;88309;PEDREIRO;H;30,00;33,00",
      "MT;88316;SERVENTE COM ENCARGOS;H;1.020,5;22,7",
    ].join("\r\n");
    const d = lerTabelaSinapi(csv, { uf: "MT", mes: "2026-09", desoneracao: "desonerado", tipoPadrao: "composicao" });
    expect(d.itens.map((i) => [i.codigo, i.descricao, i.precoCentavos, i.tipo])).toEqual([
      ["88309", "PEDREIRO COM ENCARGOS; HORISTA", 2810, "composicao"],
      ["88316", "SERVENTE COM ENCARGOS", 102050, "composicao"],
    ]);
    const n = lerTabelaSinapi(csv, {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "composicao",
    });
    expect(n.itens.map((i) => i.precoCentavos)).toEqual([3145, 2270]);
  });

  it("CSV com aspas duplicadas e números em formato brasileiro", () => {
    expect(lerCsv('a,b\n"x ""y""",2\n')).toEqual([
      ["a", "b"],
      ['x "y"', "2"],
    ]);
    expect(lerNumero("1.234,56")).toBe(1234.56);
    expect(lerNumero("R$ 7,5")).toBe(7.5);
    expect(lerNumero("abc")).toBeNull();
  });

  it("catálogo em memória busca por código ou descrição sem acento e lista referências", async () => {
    const repo = new SinapiMemoria();
    const r = lerTabelaSinapi(universo, {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "insumo",
    });
    expect(await repo.importar(T, r.itens)).toBe(3);
    await repo.importar(T, r.itens); // reimportar não duplica
    const filtro = { uf: "MT", mes: "2026-09", desoneracao: "nao_desonerado" as const, limite: 10 };
    expect((await repo.buscar(T, { ...filtro, termo: "cimento" })).map((i) => i.codigo)).toEqual(["1379"]);
    expect((await repo.buscar(T, { ...filtro, termo: "94965" })).map((i) => i.codigo)).toEqual(["94965"]);
    const referencias: ReferenciaSinapi[] = await repo.referencias(T);
    expect(referencias).toEqual([{ uf: "MT", mes: "2026-09", desoneracao: "nao_desonerado", quantidade: 3 }]);
    expect(await repo.referencias("00000000-0000-4000-8000-000000000002")).toEqual([]);
  });
});
