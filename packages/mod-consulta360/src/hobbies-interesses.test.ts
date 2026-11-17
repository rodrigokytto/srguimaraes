import { describe, expect, it } from "vitest";
import { ConectorHobbiesInteresses } from "./integracao-hobbies-interesses.ts";

// Regra de 17/11: hobbies, clubes, conselhos, Lattes, consumo e doações eleitorais não são inventados nem
// inferidos por IA a partir de nome e CPF. Sem integração e base legal, tudo volta vazio e "não consultado".
describe("Módulo de Hobbies e Interesses sem perfilamento inventado", () => {
  const conector = new ConectorHobbiesInteresses();

  it("não inventa hobbies, habilitações, clubes, conselhos nem doações eleitorais", async () => {
    const res = await conector.consultarHobbiesInteresses("Cliente Teste", "000.000.001-91", "Tangará da Serra", "MT");
    expect(res.documentoConsultado).toBe("00000000191");
    expect(res.esportesHobbies).toEqual([]);
    expect(res.habilitacoesEspeciais).toEqual([]);
    expect(res.clubesEAssociacoes).toEqual([]);
    expect(res.conselhosDeClasse).toEqual([]);
    expect(res.producaoAcademicaELattes.cursosGraduacao).toEqual([]);
    expect(res.afinidadeMarcasEConsumo.doacoesEleitoraisOficiaisTse).toEqual([]);
    expect(res.afinidadeMarcasEConsumo.scoreAfinidadeMercadoAltoPadrao).toBe(0);
    expect(res.sinteseComportamentalLifestyle).toMatch(/^Não consultado/);
  });
});
