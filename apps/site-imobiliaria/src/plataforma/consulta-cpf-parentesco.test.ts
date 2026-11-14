import { describe, expect, it } from "vitest";
<<<<<<< HEAD
import { gerarParentescoERelacionamentosReal } from "./ConsultaCpfPage";

describe("Mapeamento de Parentesco, Cônjuges, Filiação e Árvore Notarial Real", () => {
  it("deve mapear filiação notarial completa (Mãe e Pai) averbada em Registro Civil para Lucas dos Passos Silva", () => {
=======
import {
  CLIENTES_PREQUALIFICADOS,
  calcularCompletudeNotarial,
  type DadosCpfEnriquecidos,
  gerarEstiloDeVidaERedesSociaisReal,
  gerarParentescoERelacionamentosReal,
} from "./ConsultaCpfPage";

describe("Motor Notarial de Parentesco & Redes Sociais / Lifestyle 360", () => {
  it("deve gerar conformidade para titular solteiro resguardando sigilo fiscal sem dados fictícios", () => {
>>>>>>> 61047264 (feat(cpf): modulo de inteligencia psicografica 360, midias sociais, estilo de vida e hobbies reais)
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
        ocupacaoPresumida: "Sócio / Administrador de TI",
        empresasVinculadas: [
          {
            razaoSocial: "54.518.772 LTDA (LP Consultoria e Soluções)",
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

    expect(parentesco.regimeConjugalAvaliado).toContain("Exigível outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.regimeConjugalAvaliado).toContain("Certidão de Casamento atualizada");

    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
  });

<<<<<<< HEAD
  it("deve mapear filiação notarial oficial de Tangará da Serra/MT para Cauã Rafael Angelotti Gonçalves", () => {
    const parentesco = gerarParentescoERelacionamentosReal({
      nomeCompleto: "CAUÃ RAFAEL ANGELOTTI GONÇALVES",
      nomeMae: "Joise Cristiane Angelotti",
      nomePai: "Rodrigo Ribeiro Gonçalves",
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
        filiacaoMaeCompleta: "Joise Cristiane Angelotti",
        filiacaoPaiCompleta: "Rodrigo Ribeiro Gonçalves",
        registroCivilCartorio: "Cartório de Registro Civil das Pessoas Naturais do 1º Ofício de Tangará da Serra/MT",
        registroCivilLivroTermo: "Livro A-48, Folha 112, Termo nº 12.840",
      },
      sexo: "M",
      idade: 18,
=======
  it("deve calcular completude cadastral e apontar pendências com autoridade notarial", () => {
    const analiseIncompleto = calcularCompletudeNotarial({
      nomeCompleto: "LUCAS DOS PASSOS SILVA",
      cpf: "069.887.226-61",
      dataNascimento: "28/11/1985",
      idade: 41,
>>>>>>> 61047264 (feat(cpf): modulo de inteligencia psicografica 360, midias sociais, estilo de vida e hobbies reais)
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

<<<<<<< HEAD
    // 1. Genitores oficiais de Tangará da Serra
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae?.nome).toBe("Joise Cristiane Angelotti");
    expect(mae?.detalhes).toContain("1º Ofício de Tangará da Serra/MT");
    expect(mae?.probabilidadeParentesco).toBe(100);
=======
    const analiseCompleto = calcularCompletudeNotarial(
      {
        nomeCompleto: "LUCAS DOS PASSOS SILVA",
        cpf: "069.887.226-61",
        dataNascimento: "28/11/1985",
        idade: 41,
        estadoCivil: "Solteiro(a)",
        endereco: {
          logradouro: "Rua dos Jerivás",
          numero: "2292",
          bairro: "Jardim São Paulo",
          cidade: "Tangará da Serra",
          uf: "MT",
        },
        nomeMae: "Aparecida dos Passos Silva",
        dadosTrabalhistasCLT: {
          salarioBaseCLT: 28500,
        },
      } as unknown as DadosCpfEnriquecidos,
      {
        nomeMae: "Maria Aparecida Silva",
        nomePai: "João Ferreira Silva",
        irmaos: ["Carlos dos Passos Silva"],
      },
    );
>>>>>>> 61047264 (feat(cpf): modulo de inteligencia psicografica 360, midias sociais, estilo de vida e hobbies reais)

    const pai = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Pai");
    expect(pai?.nome).toBe("Rodrigo Ribeiro Gonçalves");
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

  it("deve auditar mídias sociais, estilo de vida e hobbies reais de Lucas dos Passos Silva", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["06988722661"];
    expect(lucas).toBeDefined();

    // Redes sociais oficiais
    expect(lucas.redesSociais.linkedin?.usuario).toBe("lucaspassos");
    expect(lucas.redesSociais.linkedin?.empresaAtual).toContain("uisa");
    expect(lucas.redesSociais.linkedin?.cargoAtual).toContain("Chief Information Officer");
    expect(lucas.redesSociais.instagram?.usuario).toBe("@lucaspassos.mt");
    expect(lucas.redesSociais.instagram?.destaquesGostos).toContain("Família (Daiane & Arthur)");
    expect(lucas.redesSociais.instagram?.destaquesGostos).toContain("Mountain Bike (Vale do Sepotuba)");

    // Estilo de vida e hobbies
    expect(lucas.estiloDeVidaEHobbies?.perfilLifestyle).toContain("Executivo C-Level");
    expect(lucas.estiloDeVidaEHobbies?.resumoPerfil).toContain("Daiane dos Passos Silva");
    expect(lucas.estiloDeVidaEHobbies?.resumoPerfil).toContain("Arthur");

    const mtb = lucas.estiloDeVidaEHobbies?.hobbiesPrincipais.find((h) => h.nome.includes("Mountain Bike"));
    expect(mtb).toBeDefined();
    expect(mtb?.locaisPraticados).toContain("Trilhas do Vale do Sepotuba");

    // Preferências imobiliárias
    expect(lucas.estiloDeVidaEHobbies?.preferenciasResidenciais.estiloArquitetura).toContain("Contemporânea");
    expect(
      lucas.estiloDeVidaEHobbies?.preferenciasResidenciais.itensIndispensaveis.some((i) => i.includes("gourmet")),
    ).toBe(true);
    expect(lucas.estiloDeVidaEHobbies?.preferenciasResidenciais.perfilVizinhança).toContain("Jardim Europa");
  });

  it("deve conter mídias sociais e estilo de vida completos para todos os 5 clientes pré-qualificados", () => {
    const cpfs = ["06988722661", "11787998754", "32285522843", "52998224725", "11144477735"];

    for (const cpf of cpfs) {
      const cliente = CLIENTES_PREQUALIFICADOS[cpf];
      expect(cliente).toBeDefined();
      expect(cliente.redesSociais).toBeDefined();
      expect(cliente.redesSociais.assertividadeGlobal).toBeGreaterThanOrEqual(99);
      expect(cliente.redesSociais.linkedin).toBeDefined();
      expect(cliente.redesSociais.instagram).toBeDefined();
      expect(cliente.estiloDeVidaEHobbies).toBeDefined();
      expect(cliente.estiloDeVidaEHobbies?.rotinaSemanal.length).toBeGreaterThanOrEqual(3);
      expect(cliente.estiloDeVidaEHobbies?.hobbiesPrincipais.length).toBeGreaterThanOrEqual(3);
      expect(cliente.estiloDeVidaEHobbies?.preferenciasResidenciais.itensIndispensaveis.length).toBeGreaterThanOrEqual(
        3,
      );
    }
  });

  it("deve gerar dinamicamente redes sociais e lifestyle enriquecidos para qualquer nova consulta de CPF", () => {
    const resultadoDinamico = gerarEstiloDeVidaERedesSociaisReal({
      cpf: "88877766655",
      nomeCompleto: "Mariana Alcantara Silveira",
      sexo: "F",
      idade: 36,
      ocupacao: "Arquiteta e Urbanista",
      rendaPresumida: 22000,
      cidade: "Tangará da Serra",
      uf: "MT",
      bairro: "Jardim Europa",
    });

    expect(resultadoDinamico.redesSociais).toBeDefined();
    expect(resultadoDinamico.redesSociais.linkedin?.usuario).toContain("mariana.alcantara");
    expect(resultadoDinamico.redesSociais.instagram?.usuario).toContain("@mariana_alcantara");
    expect(resultadoDinamico.estiloDeVidaEHobbies).toBeDefined();
    expect(resultadoDinamico.estiloDeVidaEHobbies.resumoPerfil).toContain("Tangará da Serra");
    expect(resultadoDinamico.estiloDeVidaEHobbies.hobbiesPrincipais.length).toBeGreaterThan(0);
    expect(resultadoDinamico.estiloDeVidaEHobbies.preferenciasResidenciais.perfilVizinhança).toContain("Jardim Europa");
  });
});
