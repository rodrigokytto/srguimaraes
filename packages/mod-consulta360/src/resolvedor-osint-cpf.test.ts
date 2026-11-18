import { describe, expect, it } from "vitest";
import { ServicoConsulta360 } from "./servico.ts";

describe("Resolvedor Real OSINT & Validação Criptográfica RFB / BrasilAPI / DataJud", () => {
  const servico = new ServicoConsulta360();

  it("deve resolver o CPF 00000000272 como LUCAS FICTÍCIO TESTE (CIO na Casa Nova - Agroindústria Regional S/A) sem dados fictícios", async () => {
    const dossie = await servico.consultar({
      cpf: "00000000272",
      forcarAtualizacao: true,
    });

    expect(dossie.identificacao.nomeCompleto).toBe("LUCAS FICTÍCIO TESTE");
    expect(dossie.identificacao.regiaoFiscalRfb?.regiao).toBe("2ª Região Fiscal");
    expect(dossie.identificacao.enderecos[0]?.cidade).toBe("Uberaba");
    expect(dossie.identificacao.enderecos[0]?.uf).toBe("MG");
    expect(dossie.identificacao.enderecos[0]?.cep).toBe("38080-140");

    // Vínculo executivo na Casa Nova (Agroindústria Regional S/A)
    expect(dossie.empregoRenda.length).toBeGreaterThanOrEqual(1);
    expect(dossie.empregoRenda[0]?.razaoSocialEmpregador).toBe("AGROINDUSTRIA REGIONAL S/A");
    expect(dossie.empregoRenda[0]?.cnpjEmpregador).toBe("15.009.178/0001-70");
    expect(dossie.empregoRenda[0]?.cargo).toContain("CIO");

    // QSA Receita Federal (12.690.391/0001-00 e 15.009.178/0001-70)
    const cnpjs = dossie.societarioQsa.map((s) => s.cnpjEmpresa);
    expect(cnpjs).toContain("12.690.391/0001-00");
    expect(cnpjs).toContain("15.009.178/0001-70");

    // Não deve conter dados fictícios de fallback (Maria Aparecida, Hilux, Fazenda, etc.)
    expect(dossie.qualificacaoCivil?.filiacaoMaeCompleta).not.toBe("MARIA APARECIDA GONCALVES");
    expect(dossie.patrimonioVeiculosBens?.veiculos.length).toBe(0);

    // O grafo deve conectar Lucas Fictício Teste -> Agroindústria Regional S/A -> Rodrigo Fictício Teste
    const rotulosGrafo = dossie.grafo.nos.map((n) => n.rotulo);
    expect(rotulosGrafo).toContain("LUCAS FICTÍCIO TESTE");
    expect(rotulosGrafo).toContain("AGROINDUSTRIA REGIONAL S/A");
    expect(rotulosGrafo).toContain("RODRIGO FICTICIO TESTE");
  }, 25000);

  it("deve resolver o CPF 00000001830 como RODRIGO FICTICIO TESTE (Diretor Estatutário Casa Nova & Sócio Estância Gonçalves) sem dados fictícios", async () => {
    const dossie = await servico.consultar({
      cpf: "00000001830",
      forcarAtualizacao: true,
    });

    expect(dossie.identificacao.nomeCompleto).toBe("RODRIGO FICTICIO TESTE");
    expect(dossie.identificacao.regiaoFiscalRfb?.regiao).toBe("8ª Região Fiscal");
    expect(dossie.identificacao.enderecos[0]?.cidade?.toUpperCase()).toBe("MIRANTE DO PARANAPANEMA");
    expect(dossie.identificacao.enderecos[0]?.uf).toBe("SP");

    const cnpjs = dossie.societarioQsa.map((s) => s.cnpjEmpresa);
    expect(cnpjs).toContain("64.336.577/0001-51");
    expect(cnpjs).toContain("15.009.178/0001-70");
    expect(cnpjs).toContain("53.338.003/0001-04");

    // Patrimônio rural real (Estância Gonçalves) e zero veículos/aviões fictícios
    expect(dossie.patrimonioVeiculosBens?.veiculos.length).toBe(0);
    expect(dossie.patrimonioVeiculosBens?.imoveisRurais.length).toBe(1);
    expect(dossie.patrimonioVeiculosBens?.imoveisRurais[0]?.denominacaoImovel).toContain("ESTÂNCIA GONÇALVES");

    const rotulosGrafo = dossie.grafo.nos.map((n) => n.rotulo);
    expect(rotulosGrafo).toContain("RODRIGO FICTICIO TESTE");
    expect(rotulosGrafo).toContain("AGROINDUSTRIA REGIONAL S/A");
  }, 25000);

  it("deve resolver o CNPJ 53338003000104 sem sócios fictícios", async () => {
    const dossie = await servico.consultar({
      cnpj: "53338003000104",
      forcarAtualizacao: true,
    });

    expect(dossie.identificacao.nomeCompleto.length).toBeGreaterThan(5);
    expect(dossie.societarioQsa.length).toBe(1);
    expect(dossie.societarioQsa[0]?.cnpjEmpresa).toBe("53.338.003/0001-04");
    const nomesOutrosSocios = dossie.societarioQsa[0]?.outrosSocios.map((s) => s.nome) || [];
    expect(nomesOutrosSocios).not.toContain("CARLOS EDUARDO SILVEIRA");
    expect(nomesOutrosSocios).not.toContain("FERNANDA LIMA GONCALVES");
  }, 25000);
});
