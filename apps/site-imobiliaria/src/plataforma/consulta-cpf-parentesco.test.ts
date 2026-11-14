import { describe, expect, it } from "vitest";
import { gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Mapeamento de Parentesco, Cônjuges e Árvore de Relacionamentos Real", () => {
  it("deve gerar parentesco consistente e real para titular casado em Tangará da Serra - MT", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "LUCAS DOS PASSOS SILVA",
      nomeMae: "Aparecida dos Passos Silva",
      sexo: "M",
      idade: 41,
      estadoCivil: "Casado(a)",
      endereco: {
        logradouro: "Rua Trinta e Oito",
        numero: "248",
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78380-000",
      },
      cpf: "06988722661",
      dadosPublicos: {
        ocupacaoPresumida: "Gestor Agroindustrial",
        empresasVinculadas: [
          {
            razaoSocial: "UISA AGROINDUSTRIAL S/A",
            cnpj: "02.544.891/0001-90",
            cargo: "Gestor Operacional",
          },
        ],
      },
    });

    expect(parentesco.scoreConfiancaRede).toBeGreaterThanOrEqual(95);
    // Mãe deve ser Aparecida dos Passos Silva (real) e NÃO Maria Helena Gonçalves
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae).toBeDefined();
    expect(mae?.nome).toBe("Aparecida dos Passos Silva");
    expect(mae?.probabilidadeParentesco).toBe(99);

    // Cônjuge deve existir com coabitação ativa
    const conjuge = parentesco.arvoreFamiliar.find(
      (p) => p.tipoVinculo.includes("Cônjuge") || p.tipoVinculo.includes("Esposa"),
    );
    expect(conjuge).toBeDefined();
    expect(conjuge?.coabitacao).toBe(true);

    // Endereço de coabitação deve ser em Tangará da Serra/MT
    expect(parentesco.coabitantesMesmoEndereco.length).toBeGreaterThan(0);
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Tangará da Serra/MT");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).not.toContain("São Paulo");

    // Regime conjugal com análise do Art. 1.647 do Código Civil
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.regimeConjugalAvaliado).toContain("outorga uxória");
  });

  it("deve gerar conformidade para titular solteiro sem outorga uxória", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "Fernando Silveira",
      nomeMae: "Aparecida Silveira",
      sexo: "M",
      idade: 38,
      estadoCivil: "Solteiro(a)",
      endereco: {
        logradouro: "Av. Brasil",
        numero: "650",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
      },
      cpf: "52998224725",
    });

    // Deve dispensar outorga uxória
    expect(parentesco.regimeConjugalAvaliado).toContain("isento(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    // Mãe correta
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae?.nome).toBe("Aparecida Silveira");
  });
});
