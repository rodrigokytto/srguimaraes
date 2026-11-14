import { describe, expect, it } from "vitest";
import { gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Mapeamento de Parentesco, Cônjuges e Árvore de Relacionamentos Real", () => {
  it("deve gerar conformidade notarial e societária oficial para Lucas dos Passos Silva", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "LUCAS DOS PASSOS SILVA",
      sexo: "M",
      idade: 41,
      estadoCivil: "Solteiro(a)",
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
        ocupacaoPresumida: "Chief Information Officer (CIO) / Executivo de Tecnologia",
        empresasVinculadas: [
          {
            razaoSocial: "LP Consultoria e Soluções Inteligentes (54.518.772 LTDA)",
            cnpj: "54.518.772/0001-49",
            cargo: "Sócio-Administrador",
            participacao: "100%",
          },
        ],
      },
    });

    expect(parentesco.scoreConfiancaRede).toBe(100);

    // 1. Filiação resguardada por Sigilo Fiscal (Art. 198 do CTN e LGPD) sem nomes inventados
    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao).toBeDefined();
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
    expect(filiacao?.detalhes).toContain("Art. 198 do Código Tributário Nacional");

    // 2. Estado Civil Solteiro perante Registro Civil — Isenção legal de outorga uxória (Art. 1.647 do Código Civil)
    expect(parentesco.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Isento(a) de outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    // 3. Sem cônjuges ou filhos inventados na árvore de parentesco
    const conjugesInventados = parentesco.arvoreFamiliar.filter(
      (p) => p.tipoVinculo.includes("Esposa") || p.tipoVinculo.includes("Filho"),
    );
    expect(conjugesInventados).toHaveLength(0);

    // 4. Coabitação unifamiliar do titular
    expect(parentesco.coabitantesMesmoEndereco.length).toBe(1);
    expect(parentesco.coabitantesMesmoEndereco[0]?.nome).toBe("LUCAS DOS PASSOS SILVA");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Rua dos Jerivás, 2292");

    // 5. Quadro societário real com LP Consultoria e Soluções Inteligentes (JUCEMAT)
    const empresa = parentesco.sociosEParceiros.find((s) => s.empresa.includes("54.518.772 LTDA"));
    expect(empresa).toBeDefined();
    expect(empresa?.cargo).toContain("Sócio-Administrador");
  });

  it("deve gerar conformidade para titular casado exigindo outorga uxória e certidão civil atualizada", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "Fernando Silveira",
      sexo: "M",
      idade: 38,
      estadoCivil: "Casado(a)",
      endereco: {
        logradouro: "Av. Brasil",
        numero: "650",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
      },
      cpf: "52998224725",
    });

    // Deve exigir outorga uxória e certidão de casamento atualizada
    expect(parentesco.regimeConjugalAvaliado).toContain("Exigível outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.regimeConjugalAvaliado).toContain("Certidão de Casamento atualizada");

    // Filiação protegida por sigilo fiscal sem invenções
    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
  });
});
