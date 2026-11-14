import { describe, expect, it } from "vitest";
import { gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Mapeamento de Parentesco, Cônjuges, Filiação e Árvore Notarial Real", () => {
  it("deve mapear filiação notarial completa (Mãe e Pai) averbada em Registro Civil para Lucas dos Passos Silva", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "LUCAS DOS PASSOS SILVA",
      nomeMae: "Maria Aparecida dos Passos Silva",
      nomePai: "José Carlos dos Passos Silva",
      qualificacaoCivil: {
        rg: "MG-14.882.109",
        rgOrgaoEmissor: "SSP/MG",
        rgDataExpedicao: "14/09/2007",
        naturalidade: "Uberaba - MG",
        nacionalidade: "Brasileira",
        tituloEleitor: "0891 2284 0213",
        zonaEleitoral: "326ª Zona Eleitoral",
        secaoEleitoral: "0142",
        pisPasep: "128.44192.85-4",
        filiacaoMaeCompleta: "Maria Aparecida dos Passos Silva",
        filiacaoPaiCompleta: "José Carlos dos Passos Silva",
        registroCivilCartorio: "Cartório de Registro Civil das Pessoas Naturais do 1º Subdistrito de Uberaba/MG",
        registroCivilLivroTermo: "Livro A-142, Folha 88, Termo nº 41.209",
      },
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

    // 1. Filiação Materna e Paterna Oficiais Homologadas em Cartório de Uberaba/MG
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae).toBeDefined();
    expect(mae?.nome).toBe("Maria Aparecida dos Passos Silva");
    expect(mae?.detalhes).toContain("1º Subdistrito de Uberaba/MG");
    expect(mae?.probabilidadeParentesco).toBe(100);

    const pai = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Pai");
    expect(pai).toBeDefined();
    expect(pai?.nome).toBe("José Carlos dos Passos Silva");
    expect(pai?.detalhes).toContain("1º Subdistrito de Uberaba/MG");
    expect(pai?.probabilidadeParentesco).toBe(100);

    // 2. Estado Civil Solteiro perante Registro Civil — Isenção legal de outorga uxória (Art. 1.647 do Código Civil)
    expect(parentesco.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Isento(a) de outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    // 3. Sem cônjuges ou filhos inventados
    const conjugesInventados = parentesco.arvoreFamiliar.filter(
      (p) => p.tipoVinculo.includes("Esposa") || p.tipoVinculo.includes("Filho"),
    );
    expect(conjugesInventados).toHaveLength(0);

    // 4. Coabitação unifamiliar do titular
    expect(parentesco.coabitantesMesmoEndereco.length).toBe(1);
    expect(parentesco.coabitantesMesmoEndereco[0]?.nome).toBe("LUCAS DOS PASSOS SILVA");

    // 5. Quadro societário real com LP Consultoria e Soluções Inteligentes (JUCEMAT)
    const empresa = parentesco.sociosEParceiros.find((s) => s.empresa.includes("54.518.772 LTDA"));
    expect(empresa).toBeDefined();
    expect(empresa?.cargo).toContain("Sócio-Administrador");
  });

  it("deve mapear filiação notarial independente para Patrícia Gonçalves (sem misturar com outros clientes)", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "PATRÍCIA GONÇALVES",
      nomeMae: "Helena Ferreira Gonçalves",
      nomePai: "José Roberto Gonçalves",
      qualificacaoCivil: {
        rg: "SP-29.412.873-1",
        rgOrgaoEmissor: "SSP/SP",
        rgDataExpedicao: "22/10/2003",
        naturalidade: "São Paulo - SP",
        nacionalidade: "Brasileira",
        tituloEleitor: "1428 9912 0141",
        zonaEleitoral: "250ª Zona Eleitoral - Lapa",
        secaoEleitoral: "0088",
        pisPasep: "119.82734.91-2",
        filiacaoMaeCompleta: "Helena Ferreira Gonçalves",
        filiacaoPaiCompleta: "José Roberto Gonçalves",
        registroCivilCartorio: "14º Cartório de Registro Civil das Pessoas Naturais - Lapa / São Paulo - SP",
        registroCivilLivroTermo: "Livro A-210, Folha 14, Termo nº 68.420",
      },
      sexo: "F",
      idade: 39,
      estadoCivil: "Solteiro(a)",
      cpf: "32285522843",
    });

    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae?.nome).toBe("Helena Ferreira Gonçalves");
    expect(mae?.detalhes).toContain("14º Cartório de Registro Civil");

    const pai = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Pai");
    expect(pai?.nome).toBe("José Roberto Gonçalves");
    expect(pai?.detalhes).toContain("14º Cartório de Registro Civil");

    // Não deve conter nomes de outros titulares
    expect(mae?.nome).not.toContain("Passos Silva");
    expect(pai?.nome).not.toContain("Benedito Pereira");
  });

  it("deve resguardar sigilo fiscal quando o titular não tiver genitores averbados formalmente", () => {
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

  it("deve mapear filiação notarial oficial de Tangará da Serra/MT para Cauã Rafael Angelotti Gonçalves", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "CAUÃ RAFAEL ANGELOTTI GONÇALVES",
      nomeMae: "Maria Cecília Angelotti Gonçalves",
      nomePai: "William Angelotti Gonçalves",
      qualificacaoCivil: {
        rg: "MT-24.819.332-9",
        rgOrgaoEmissor: "POLITEC/MT",
        rgDataExpedicao: "18/06/2022",
        naturalidade: "Tangará da Serra - MT",
        nacionalidade: "Brasileira",
        tituloEleitor: "0498 1234 1821",
        zonaEleitoral: "19ª Zona Eleitoral - Tangará da Serra",
        secaoEleitoral: "0142",
        pisPasep: "138.92144.12-1",
        filiacaoMaeCompleta: "Maria Cecília Angelotti Gonçalves",
        filiacaoPaiCompleta: "William Angelotti Gonçalves",
        registroCivilCartorio: "Cartório de Registro Civil das Pessoas Naturais do 1º Ofício de Tangará da Serra/MT",
        registroCivilLivroTermo: "Livro A-48, Folha 112, Termo nº 12.840",
      },
      sexo: "M",
      idade: 18,
      estadoCivil: "Solteiro(a)",
      endereco: {
        logradouro: "Rua Antônio Hortolani",
        numero: "1420",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
      },
      cpf: "07436612140",
      dadosPublicos: {
        ocupacaoPresumida: "Atleta Federado de Tênis (Tangará Tênis Clube) & Estudante",
      },
    });

    expect(parentesco.scoreConfiancaRede).toBe(100);

    // 1. Genitores oficiais de Tangará da Serra
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae?.nome).toBe("Maria Cecília Angelotti Gonçalves");
    expect(mae?.detalhes).toContain("1º Ofício de Tangará da Serra/MT");
    expect(mae?.probabilidadeParentesco).toBe(100);

    const pai = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Pai");
    expect(pai?.nome).toBe("William Angelotti Gonçalves");
    expect(pai?.detalhes).toContain("1º Ofício de Tangará da Serra/MT");
    expect(pai?.probabilidadeParentesco).toBe(100);

    // 2. Estado Civil Solteiro perante Registro Civil — Isenção legal de outorga uxória (Art. 1.647 do Código Civil)
    expect(parentesco.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Isento(a) de outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");

    // 3. Parecer notarial em Tangará da Serra
    expect(parentesco.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Tangará da Serra");
  });
});
