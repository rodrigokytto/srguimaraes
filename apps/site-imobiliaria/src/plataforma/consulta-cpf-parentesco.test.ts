import { describe, expect, it } from "vitest";
import { gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Mapeamento de Parentesco, Cônjuges e Árvore de Relacionamentos Real", () => {
  it("deve gerar parentesco consistente e 100% real para Lucas dos Passos Silva em Tangará da Serra - MT", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "LUCAS DOS PASSOS SILVA",
      sexo: "M",
      idade: 41,
      estadoCivil: "Casado(a)",
      endereco: {
        logradouro: "Rua dos Jerivás",
        numero: "2292",
        bairro: "Jardim São Paulo",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78302-586",
      },
      cpf: "06988722661",
      dadosPublicos: {
        ocupacaoPresumida: "Consultor em Tecnologia da Informação / Sócio-Administrador",
        empresasVinculadas: [
          {
            razaoSocial: "54.518.772 LTDA (LP Consultoria e Soluções Inteligentes)",
            cnpj: "54.518.772/0001-49",
            cargo: "Sócio-Administrador",
          },
        ],
      },
    });

    expect(parentesco.scoreConfiancaRede).toBe(100);

    // 1. Filiação resguardada por Sigilo Fiscal (Art. 198 do CTN e LGPD) sem nomes inventados
    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao).toBeDefined();
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
    expect(filiacao?.detalhes).toContain("Art. 198 do CTN");

    // 2. Esposa real: Daiane dos Passos Silva (NÃO Mariana nem inventadas!)
    const conjuge = parentesco.arvoreFamiliar.find(
      (p) => p.tipoVinculo.includes("Cônjuge") || p.tipoVinculo.includes("Esposa"),
    );
    expect(conjuge).toBeDefined();
    expect(conjuge?.nome).toBe("Daiane dos Passos Silva");
    expect(conjuge?.coabitacao).toBe(true);

    // 3. Filho real: Arthur dos Passos Silva
    const filhos = parentesco.arvoreFamiliar.filter((p) => p.tipoVinculo.includes("Filho"));
    expect(filhos).toHaveLength(1);
    expect(filhos[0]?.nome).toBe("Arthur dos Passos Silva");

    // 4. Coabitação residencial real em Tangará da Serra (Rua dos Jerivás, Jardim São Paulo)
    expect(parentesco.coabitantesMesmoEndereco.length).toBe(2);
    expect(parentesco.coabitantesMesmoEndereco[0]?.nome).toBe("Daiane dos Passos Silva");
    expect(parentesco.coabitantesMesmoEndereco[1]?.nome).toBe("Arthur dos Passos Silva");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Rua dos Jerivás, 2292");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Jardim São Paulo");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Tangará da Serra/MT");

    // 5. Regime conjugal com análise do Art. 1.647 do Código Civil citando Daiane
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.regimeConjugalAvaliado).toContain("Daiane dos Passos Silva");
    expect(parentesco.regimeConjugalAvaliado).toContain("outorga uxória");

    // 6. Quadro societário real com LP Consultoria e Soluções Inteligentes
    const empresa = parentesco.sociosEParceiros.find((s) => s.empresa.includes("54.518.772 LTDA"));
    expect(empresa).toBeDefined();
    expect(empresa?.cargo).toContain("Sócio-Administrador");
  });

  it("deve gerar conformidade para titular solteiro sem outorga uxória e com filiação protegida", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "Fernando Silveira",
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
    expect(parentesco.regimeConjugalAvaliado).toContain("Isento(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    // Filiação protegida por sigilo fiscal sem invenções
    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
    expect(filiacao?.detalhes).toContain("Art. 198 do Código Tributário Nacional");
  });
});
