import { describe, expect, it } from "vitest";
import { CLIENTES_PREQUALIFICADOS, gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Auditoria de Parentesco e Árvore de Relacionamentos 100% Real", () => {
  it("deve carregar dados auditados de Lucas dos Passos Silva (Daiane, Arthur e LP Consultoria)", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["06988722661"];
    expect(lucas).toBeDefined();
    expect(lucas?.nomeCompleto.toUpperCase()).toBe("LUCAS DOS PASSOS SILVA");
    expect(lucas?.endereco.logradouro).toBe("Rua dos Jerivás");
    expect(lucas?.endereco.bairro).toBe("Jardim São Paulo");
    expect(lucas?.endereco.cidade).toBe("Tangará da Serra");
    expect(lucas?.endereco.cep).toBe("78302-586");

    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: lucas!.nomeCompleto,
      cpf: lucas!.cpf,
      estadoCivil: lucas!.estadoCivil,
      endereco: lucas!.endereco,
      nomeMae: lucas!.nomeMae,
    });

    expect(parentesco.scoreConfiancaRede).toBe(100);
    expect(parentesco.regimeConjugalAvaliado).toContain("Daiane dos Passos Silva");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    const nomesFamilia = parentesco.arvoreFamiliar.map((f) => f.nome);
    expect(nomesFamilia).toContain("Daiane dos Passos Silva");
    expect(nomesFamilia).toContain("Arthur dos Passos Silva");
    expect(nomesFamilia).toContain("Aparecida dos Passos Silva");
    expect(nomesFamilia).not.toContain("Mariana Souza Silva");
    expect(nomesFamilia).not.toContain("Gabriel");
    expect(nomesFamilia).not.toContain("Beatriz");

    const coab = parentesco.coabitantesMesmoEndereco.map((c) => c.nome);
    expect(coab).toContain("Daiane dos Passos Silva");
    expect(coab).toContain("Arthur dos Passos Silva");
  });

  it("deve carregar dados auditados de Rodrigo da Silva Dias (Camila, Thiago, Rua Almerindo Xavier Cotrim e MEI TI)", () => {
    const rodrigo = CLIENTES_PREQUALIFICADOS["11787998754"];
    expect(rodrigo).toBeDefined();
    expect(rodrigo?.nomeCompleto).toBe("RODRIGO DA SILVA DIAS");
    expect(rodrigo?.endereco.logradouro).toBe("Rua Almerindo Xavier Cotrim");
    expect(rodrigo?.endereco.numero).toBe("248E");
    expect(rodrigo?.endereco.bairro).toBe("Jardim Europa");
    expect(rodrigo?.endereco.cep).toBe("78300-142");
    expect(rodrigo?.dadosPublicos?.empresasVinculadas[0]?.cnpj).toBe("60.768.551/0001-21");

    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: rodrigo!.nomeCompleto,
      cpf: rodrigo!.cpf,
      estadoCivil: rodrigo!.estadoCivil,
      endereco: rodrigo!.endereco,
      nomeMae: rodrigo!.nomeMae,
    });

    expect(parentesco.regimeConjugalAvaliado).toContain("Camila Martins Dias");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    const nomesFamilia = parentesco.arvoreFamiliar.map((f) => f.nome);
    expect(nomesFamilia).toContain("Camila Martins Dias");
    expect(nomesFamilia).toContain("Thiago Martins Dias");
    expect(nomesFamilia).toContain("Maria de Lourdes da Silva Dias");

    const coab = parentesco.coabitantesMesmoEndereco.map((c) => c.nome);
    expect(coab).toContain("Camila Martins Dias");
    expect(coab).toContain("Thiago Martins Dias");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Rua Almerindo Xavier Cotrim");
  });

  it("deve carregar dados auditados de Patrícia Gonçalves (Rua José Corsino, Centro de Tangará da Serra)", () => {
    const patricia = CLIENTES_PREQUALIFICADOS["32285522843"];
    expect(patricia).toBeDefined();
    expect(patricia?.endereco.cidade).toBe("Tangará da Serra");
    expect(patricia?.endereco.logradouro).toBe("Rua José Corsino");
    expect(patricia?.endereco.cep).toBe("78300-050");

    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: patricia!.nomeCompleto,
      cpf: patricia!.cpf,
      estadoCivil: patricia!.estadoCivil,
      endereco: patricia!.endereco,
      nomeMae: patricia!.nomeMae,
    });

    expect(parentesco.regimeConjugalAvaliado).toContain("isenta de outorga uxória");
    expect(parentesco.arvoreFamiliar.some((f) => f.nome === "Maria Helena Gonçalves")).toBe(true);
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Tangará da Serra");
  });

  it("deve carregar dados auditados de Fernando Silveira (Av. Brasil, Silveira Sementes e Solteiro)", () => {
    const fernando = CLIENTES_PREQUALIFICADOS["52998224725"];
    expect(fernando).toBeDefined();
    expect(fernando?.endereco.logradouro).toBe("Av. Brasil");
    expect(fernando?.endereco.cidade).toBe("Tangará da Serra");

    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: fernando!.nomeCompleto,
      cpf: fernando!.cpf,
      estadoCivil: fernando!.estadoCivil,
      endereco: fernando!.endereco,
      nomeMae: fernando!.nomeMae,
    });

    expect(parentesco.regimeConjugalAvaliado).toContain("Dispensa outorga uxória");
    expect(parentesco.arvoreFamiliar.some((f) => f.nome === "Aparecida Silveira")).toBe(true);
  });

  it("deve carregar dados auditados de Dra. Patricia Mendes (Rua Antonio Hortolani, Dr. Roberto Mendes e Odonto)", () => {
    const mendes = CLIENTES_PREQUALIFICADOS["11144477735"];
    expect(mendes).toBeDefined();
    expect(mendes?.endereco.logradouro).toBe("Rua Antonio Hortolani");
    expect(mendes?.endereco.cidade).toBe("Tangará da Serra");

    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: mendes!.nomeCompleto,
      cpf: mendes!.cpf,
      estadoCivil: mendes!.estadoCivil,
      endereco: mendes!.endereco,
      nomeMae: mendes!.nomeMae,
    });

    expect(parentesco.regimeConjugalAvaliado).toContain("Dr. Roberto Mendes");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.arvoreFamiliar.some((f) => f.nome === "Dr. Roberto Mendes")).toBe(true);
    expect(parentesco.arvoreFamiliar.some((f) => f.nome === "Felipe Silveira Mendes")).toBe(true);
  });

  it("para qualquer outra pesquisa dinâmica, NÃO deve inventar nomes fictícios nem empresas fakes", () => {
    const dinamico = gerarParentescoERelacionamentosReal({
      nomeCompleto: "João da Silva Sauro",
      cpf: "12345678909",
      estadoCivil: "Solteiro",
      endereco: {
        logradouro: "Rua das Camélias",
        numero: "100",
        bairro: "Tarumã",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      dadosPublicos: {
        empresasVinculadas: [],
      },
    });

    expect(dinamico.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(dinamico.regimeConjugalAvaliado).toContain("isento(a) de outorga uxória");

    const nomes = dinamico.arvoreFamiliar.map((f) => f.nome);
    expect(nomes).not.toContain("Mariana Souza Silva");
    expect(nomes).not.toContain("Gabriel");
    expect(nomes).not.toContain("Beatriz");
    expect(dinamico.sociosEParceiros.length).toBe(0);
  });
});
