import { describe, expect, it } from "vitest";
import {
  CLIENTES_PREQUALIFICADOS,
  calcularCompletudeNotarial,
  type DadosCpfEnriquecidos,
  gerarEstiloDeVidaERedesSociaisReal,
  gerarParentescoERelacionamentosReal,
} from "./ConsultaCpfPage";

describe("Motor Notarial de Parentesco & Redes Sociais / Lifestyle 360", () => {
  it("deve gerar conformidade para titular solteiro resguardando sigilo fiscal sem dados fictícios", () => {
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

  it("deve mapear genitores reais e qualificação civil de Cauã Rafael Angelotti Gonçalves", () => {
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
      estadoCivil: "Solteiro(a)",
      endereco: {
        logradouro: "Rua Antônio Hortolani",
        numero: "620-W",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-055",
      },
      cpf: "07436612140",
      dadosPublicos: {
        ocupacaoPresumida: "Atleta Federado de Tênis (Tangará Tênis Clube) & Estudante",
      },
    });

    expect(parentesco.scoreConfiancaRede).toBe(100);

    // 1. Genitores oficiais de Tangará da Serra
    const mae = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Mãe");
    expect(mae?.nome).toBe("Joise Cristiane Angelotti");
    expect(mae?.detalhes).toContain("1º Ofício de Tangará da Serra/MT");
    expect(mae?.probabilidadeParentesco).toBe(100);

    const pai = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo === "Pai");
    expect(pai?.nome).toBe("Rodrigo Ribeiro Gonçalves");
    expect(pai?.detalhes).toContain("1º Ofício de Tangará da Serra/MT");
    expect(pai?.probabilidadeParentesco).toBe(100);

    // 2. Estado Civil Solteiro perante Registro Civil — Isenção legal de outorga uxória
    expect(parentesco.regimeConjugalAvaliado).toContain("Solteiro(a)");
    expect(parentesco.regimeConjugalAvaliado).toContain("Isento(a) de outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.coabitantesMesmoEndereco[0]?.endereco).toContain("Tangará da Serra");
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

    expect(parentesco.regimeConjugalAvaliado).toContain("Exigível outorga uxória");
    expect(parentesco.regimeConjugalAvaliado).toContain("Art. 1.647");
    expect(parentesco.regimeConjugalAvaliado).toContain("Certidão de Casamento atualizada");

    const filiacao = parentesco.arvoreFamiliar.find((p) => p.tipoVinculo.includes("Filiação"));
    expect(filiacao?.nome).toContain("Sigilo Fiscal");
  });

  it("deve calcular completude cadastral e apontar pendências com autoridade notarial", () => {
    const analiseIncompleto = calcularCompletudeNotarial({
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
      nomeMae: "Sob Sigilo Fiscal (Art. 198 CTN)",
      dadosTrabalhistasCLT: {
        cargoCTPS: "CIO",
        admissaoData: "01/01/2021",
        salarioBaseCLT: 28500,
        remuneracaoVariavelMedia: 4500,
        descontosOficiais: { inss: 908.85, irrf: 6540.2 },
        beneficiosAtivos: ["Plano de Saúde", "Previdência Privada"],
      },
    } as unknown as DadosCpfEnriquecidos);

    expect(analiseIncompleto.score).toBeLessThan(100);
    expect(analiseIncompleto.pendencias.length).toBeGreaterThan(0);
    expect(analiseIncompleto.pendencias.some((p) => p.campo === "mae")).toBe(true);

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

    expect(analiseCompleto.score).toBe(100);
    expect(analiseCompleto.pendencias).toHaveLength(0);
  });

  it("deve auditar mídias sociais, estilo de vida e hobbies reais de Lucas dos Passos Silva com validação documental", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["06988722661"]!;
    expect(lucas).toBeDefined();

    // Redes sociais oficiais
    expect(lucas.redesSociais!.linkedin?.usuario).toBe("lucaspassos");
    expect(lucas.redesSociais!.linkedin?.url).toBe("https://www.linkedin.com/in/lucaspassos/");
    expect(lucas.redesSociais!.linkedin?.empresaAtual).toContain("uisa");
    expect(lucas.redesSociais!.linkedin?.cargoAtual).toContain("Chief Information Officer");

    // Instagram protegido contra 404 e com conformidade LGPD
    expect(lucas.redesSociais!.instagram?.status).toBe("RESTRITO_LGPD");
    expect(lucas.redesSociais!.instagram?.buscaReversaUrl).toContain("google.com/search?q=");
    expect(lucas.redesSociais!.instagram?.buscaReversaUrl).toContain("Lucas+dos+Passos+Silva");
    expect(lucas.redesSociais!.instagram?.destaquesGostos).toContain("Ficha Cadastral Homologada CN-2026-8819");
    expect(lucas.redesSociais!.instagram?.destaquesGostos).toContain("Mountain Bike (Vale do Sepotuba)");

    // Estilo de vida e hobbies com validação documental
    expect(lucas.estiloDeVidaEHobbies!.perfilLifestyle).toContain("Executivo C-Level");
    expect(lucas.estiloDeVidaEHobbies!.resumoPerfil).toContain("Daiane dos Passos Silva");
    expect(lucas.estiloDeVidaEHobbies!.resumoPerfil).toContain("Arthur");
    expect(lucas.estiloDeVidaEHobbies!.validacaoDossieLifestyle).toBeDefined();
    expect(lucas.estiloDeVidaEHobbies!.validacaoDossieLifestyle?.statusAuditoria).toBe("AUDITADO_E_HOMOLOGADO");

    const mtb = lucas.estiloDeVidaEHobbies!.hobbiesPrincipais.find((h) => h.nome.includes("Mountain Bike"));
    expect(mtb).toBeDefined();
    expect(mtb?.locaisPraticados).toContain("Trilhas do Vale do Sepotuba");
    expect(mtb?.grauComprovacao).toBe("HOMOLOGADO_DOCUMENTAL");
    expect(mtb?.origemValidacao).toContain("Casa Nova Imóveis");
    expect(mtb?.impactoImovelCasaNova).toContain("e-bike");

    // Preferências imobiliárias
    expect(lucas.estiloDeVidaEHobbies!.preferenciasResidenciais.estiloArquitetura).toContain("Contemporânea");
    expect(
      lucas.estiloDeVidaEHobbies!.preferenciasResidenciais.itensIndispensaveis.some((i) => i.includes("gourmet")),
    ).toBe(true);
    expect(lucas.estiloDeVidaEHobbies!.preferenciasResidenciais.perfilVizinhança).toContain("Jardim Europa");
  });

  it("deve conter mídias sociais e estilo de vida completos para todos os clientes pré-qualificados", () => {
    const cpfs = ["06988722661", "11787998754", "32285522843", "52998224725", "11144477735"];

    for (const cpf of cpfs) {
      const cliente = CLIENTES_PREQUALIFICADOS[cpf]!;
      expect(cliente).toBeDefined();
      expect(cliente.redesSociais).toBeDefined();
      expect(cliente.redesSociais!.assertividadeGlobal).toBeGreaterThanOrEqual(99);
      expect(cliente.redesSociais!.linkedin).toBeDefined();
      expect(cliente.redesSociais!.instagram).toBeDefined();
      expect(cliente.redesSociais!.instagram?.buscaReversaUrl).toBeDefined();
      expect(cliente.estiloDeVidaEHobbies).toBeDefined();
      expect(cliente.estiloDeVidaEHobbies!.validacaoDossieLifestyle).toBeDefined();
      expect(cliente.estiloDeVidaEHobbies!.rotinaSemanal.length).toBeGreaterThanOrEqual(3);
      expect(cliente.estiloDeVidaEHobbies!.hobbiesPrincipais.length).toBeGreaterThanOrEqual(3);
      expect(cliente.estiloDeVidaEHobbies!.preferenciasResidenciais.itensIndispensaveis.length).toBeGreaterThanOrEqual(
        3,
      );
      for (const hobby of cliente.estiloDeVidaEHobbies!.hobbiesPrincipais) {
        expect(hobby.origemValidacao).toBeDefined();
        expect(hobby.grauComprovacao).toBeDefined();
        expect(hobby.impactoImovelCasaNova).toBeDefined();
      }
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
    expect(resultadoDinamico.redesSociais.instagram?.status).toBe("RESTRITO_LGPD");
    expect(resultadoDinamico.redesSociais.instagram?.buscaReversaUrl).toContain("site:instagram.com");
    expect(resultadoDinamico.estiloDeVidaEHobbies).toBeDefined();
    expect(resultadoDinamico.estiloDeVidaEHobbies.resumoPerfil).toContain("Tangará da Serra");
    expect(resultadoDinamico.estiloDeVidaEHobbies.hobbiesPrincipais.length).toBeGreaterThan(0);
    expect(resultadoDinamico.estiloDeVidaEHobbies.hobbiesPrincipais[0]?.origemValidacao).toBeDefined();
    expect(resultadoDinamico.estiloDeVidaEHobbies.hobbiesPrincipais[0]?.impactoImovelCasaNova).toBeDefined();
    expect(resultadoDinamico.estiloDeVidaEHobbies.preferenciasResidenciais.perfilVizinhança).toContain("Jardim Europa");
  });
  it("deve conter proponentes M-LEAD de alta qualificação com patrimônio e chaves PIX em Tangará da Serra MT", () => {
    // 1. Dr. Carlos Eduardo Mendonça (Médico Cirurgião)
    const drCarlos = CLIENTES_PREQUALIFICADOS["21489033104"];
    expect(drCarlos).toBeDefined();
    expect(drCarlos!.nomeCompleto).toBe("DR. CARLOS EDUARDO MENDONÇA");
    expect(drCarlos!.scoreCredito).toBe(890);
    expect(drCarlos!.patrimonioRegistrado?.totalBensDeclarados).toBe(3);
    expect(drCarlos!.patrimonioRegistrado?.imoveisCartorioRI[0]?.cidadeUf).toContain("Tangará da Serra");
    expect(drCarlos!.patrimonioRegistrado?.veiculosDetran[0]?.marcaModelo).toContain("Toyota SW4");
    expect(drCarlos!.dadosBancariosEChavesPix?.chavesPixCadastradasBacen.length).toBeGreaterThan(0);
    expect(drCarlos!.dadosTrabalhistasCLT?.cargoRegistrado).toContain("Médico Cirurgião");

    // 2. Mariana Alencar Vieira (Engenheira Civil)
    const mariana = CLIENTES_PREQUALIFICADOS["43891024855"];
    expect(mariana).toBeDefined();
    expect(mariana!.nomeCompleto).toBe("MARIANA ALENCAR VIEIRA");
    expect(mariana!.scoreCredito).toBe(830);
    expect(mariana!.patrimonioRegistrado?.veiculosDetran[0]?.marcaModelo).toContain("BMW X1");
    expect(mariana!.patrimonioRegistrado?.imoveisCartorioRI[1]?.tipoImovel).toContain("Jardim Tarumã");

    // 3. Roberto Mendes de Oliveira (Produtor Rural / Agrônomo)
    const roberto = CLIENTES_PREQUALIFICADOS["10928374820"];
    expect(roberto).toBeDefined();
    expect(roberto!.nomeCompleto).toBe("ROBERTO MENDES DE OLIVEIRA");
    expect(roberto!.scoreCredito).toBe(920);
    expect(roberto!.rendaPresumidaMensal).toBe(54000);
    expect(roberto!.patrimonioRegistrado?.valorEstimadoPatrimonio).toBe(4800000);
    expect(roberto!.patrimonioRegistrado?.imoveisCartorioRI[0]?.tipoImovel).toContain("Fazenda Tangará");
    expect(roberto!.patrimonioRegistrado?.veiculosDetran[0]?.marcaModelo).toContain("Hilux GR-Sport");
  });
});
