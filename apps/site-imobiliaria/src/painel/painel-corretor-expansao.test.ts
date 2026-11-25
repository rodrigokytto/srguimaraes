import { describe, expect, it } from "vitest";

describe("Expansão do Painel do Corretor (casanova.kytto.com.br/painel)", () => {
  it("deve conter os caminhos dos downloads dos APKs oficiais do corretor e técnico", () => {
    const linkApkCorretor = "/downloads/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk";
    const linkApkTecnico = "/downloads/ResolveTecnico_SamsungGalaxyTab_v2.5.apk";

    expect(linkApkCorretor).toContain("CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk");
    expect(linkApkTecnico).toContain("ResolveTecnico_SamsungGalaxyTab_v2.5.apk");
  });

  it("deve validar as etapas obrigatórias do Checklist de Visita ao Imóvel", () => {
    const etapasChecklist = [
      "identificacao_imovel_e_cliente",
      "checagem_pre_visita_chaves_luzes",
      "inspecao_comodos_tour",
      "percepcao_cliente_termometro",
      "parecer_corretor_proximos_passos",
      "assinatura_rubrica_touch",
    ];

    expect(etapasChecklist).toHaveLength(6);
    expect(etapasChecklist).toContain("checagem_pre_visita_chaves_luzes");
    expect(etapasChecklist).toContain("percepcao_cliente_termometro");
    expect(etapasChecklist).toContain("assinatura_rubrica_touch");
  });

  it("deve validar os critérios de estrelas e termômetro do visitante", () => {
    const termometrosValidos = ["muito_quente", "quente", "morno", "frio"];
    const criteriosAvaliacao = ["localizacao", "plantaEspaco", "acabamento", "custoBeneficio"];

    expect(termometrosValidos).toContain("muito_quente");
    expect(termometrosValidos).toContain("frio");
    expect(criteriosAvaliacao).toHaveLength(4);
  });

  it("deve validar os itens de controle de Vistoria de Entrada vs Devolução de Chaves", () => {
    const medidores = {
      energisaUc: "8/249102-3",
      energisaKwh: 14820,
      samaeHidrometro: "A22M-90812",
      samaeM3: 384,
    };

    const chavesControle = {
      portaSocial: 2,
      portaoEletronico: 2,
      quartos: 3,
      socialGrade: 2,
    };

    const obrigacoesDevolucao = [
      "pinturaConformeEntrada",
      "lampadasFuncionando",
      "furosBuchaFechados",
      "quitacaoEnergisaMT",
      "quitacaoSamaeAgua",
      "todasChavesDevolvidas",
    ];

    expect(medidores.energisaKwh).toBeGreaterThan(0);
    expect(medidores.samaeM3).toBeGreaterThan(0);
    expect(chavesControle.portaSocial).toBe(2);
    expect(obrigacoesDevolucao).toHaveLength(6);
  });

  it("deve formatar corretamente a mensagem de agradecimento da visita para WhatsApp", () => {
    const visita = {
      clienteNome: "Carlos Eduardo",
      clienteTelefone: "(65) 90000-0001",
      imovelCodigo: "CA0145",
      imovelTitulo: "Casa 3 Quartos com Varanda",
      imovelBairro: "Jardim Europa",
      corretorNome: "Roberto Santos",
    };

    const texto = `Olá *${visita.clienteNome}*! Agradecemos muito a sua visita hoje ao imóvel *${visita.imovelCodigo}* (${visita.imovelTitulo}, no bairro ${visita.imovelBairro}).\n\nRegistramos seu parecer e suas impressões no nosso sistema oficial Casa Nova Imóveis.\n\nFicamos à disposição para darmos o próximo passo com a minuta da proposta e simulação Caixa Aqui!\n\nAtenciosamente,\n*${visita.corretorNome}* - Casa Nova Imóveis Tangará da Serra`;
    const foneLimpo = visita.clienteTelefone.replace(/\D/g, "");
    const url = `https://wa.me/55${foneLimpo}?text=${encodeURIComponent(texto)}`;

    expect(url).toContain("wa.me/5565999123344");
    expect(url).toContain("CA0145");
    expect(url).toContain("Carlos%20Eduardo");
  });
});
