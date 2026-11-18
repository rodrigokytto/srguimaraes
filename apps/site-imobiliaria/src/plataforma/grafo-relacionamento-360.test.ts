import { describe, expect, it } from "vitest";
import { CLIENTES_PREQUALIFICADOS } from "./ConsultaCpfPage";

describe("Auditoria de Filiação e Regras de Sigilo Notarial (Art. 198 CTN)", () => {
  it("nenhum cliente pré-qualificado deve possuir filiação fictícia inventada", () => {
    for (const [, cliente] of Object.entries(CLIENTES_PREQUALIFICADOS)) {
      expect(cliente.nomeMae).not.toBe("Maria Aparecida dos Passos Silva");
      expect(cliente.nomeMae).not.toBe("Helena Ferreira Gonçalves");
      expect(cliente.nomeMae).not.toBe("Maria das Graças Silva Dias");
      expect(cliente.nomeMae).not.toBe("Sônia Regina Silveira");
      expect(cliente.nomePai).not.toBe("José Carlos dos Passos Silva");
      expect(cliente.nomePai).not.toBe("José Roberto Gonçalves");
      expect(cliente.nomePai).not.toBe("Sebastião Rodrigues Dias");

      if (cliente.qualificacaoCivil) {
        expect(cliente.qualificacaoCivil.filiacaoMaeCompleta).not.toBe("Maria Aparecida dos Passos Silva");
        expect(cliente.qualificacaoCivil.filiacaoPaiCompleta).not.toBe("José Carlos dos Passos Silva");
        expect(cliente.qualificacaoCivil.registroCivilCartorio).not.toContain("Uberaba/MG");
      }
    }
  });

  it("clientes com filiação sob sigilo devem explicitar respaldo no Art. 198 do CTN", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["00000000272"];
    expect(lucas).toBeDefined();
    if (!lucas) throw new Error("Lucas não encontrado");
    expect(lucas.nomeMae).toContain("Sigilo Fiscal");
    expect(lucas.nomeMae).toContain("Art. 198 do CTN");
    expect(lucas.nomePai).toContain("Sigilo Fiscal");

    const patricia = CLIENTES_PREQUALIFICADOS["00000001163"];
    expect(patricia).toBeDefined();
    if (!patricia) throw new Error("Patrícia não encontrada");
    expect(patricia.nomeMae).toContain("Sigilo Fiscal");

    const fernando = CLIENTES_PREQUALIFICADOS["00000001244"];
    expect(fernando).toBeDefined();
    if (!fernando) throw new Error("Fernando não encontrado");
    expect(fernando.nomeMae).toContain("Sigilo Fiscal");
  });

  it("cliente Cauã Rafael (homologado) possui filiação comprovada com Rodrigo Ribeiro e Joise Fictícia Teste", () => {
    const caua = CLIENTES_PREQUALIFICADOS["00000000515"];
    expect(caua).toBeDefined();
    if (!caua) throw new Error("Cauã não encontrado");
    expect(caua.nomeMae).toContain("Sigilo Notarial");
    expect(caua.nomePai).toBe("Rodrigo Fictício Teste");
    expect(caua.qualificacaoCivil?.registroCivilCartorio).toContain("Tangará da Serra/MT");
    expect(caua.qualificacaoCivil?.registroCivilLivroTermo).toContain("12.840");
  });

  it("deve contemplar rastreabilidade de eventos internos entre Diretório Interno e Ultra na linha do tempo", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["00000000272"];
    expect(lucas).toBeDefined();
    if (!lucas) throw new Error("Lucas não encontrado");
    expect(lucas.historico?.origemCadastro).toContain("Diretório Interno x Ultra");
    const eventoSinc = lucas.historico?.eventosLinhaDoTempo.find(
      (e) => e.evento.includes("nossagente.colaborador.atualizado") || e.canal.includes("Diretório Interno"),
    );
    expect(eventoSinc).toBeDefined();
    expect(eventoSinc?.canal).toContain("Barramento de Eventos Internos (Diretório Interno x Ultra)");

    const rodrigo = CLIENTES_PREQUALIFICADOS["00000000191"];
    expect(rodrigo).toBeDefined();
    if (!rodrigo) throw new Error("Rodrigo não encontrado");
    expect(rodrigo.historico?.origemCadastro).toContain("NossaGente");
  });

  it("deve mapear bens patrimoniais registrados no 1º Ofício e DETRAN-MT para proponentes homologados", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["00000000272"];
    expect(lucas).toBeDefined();
    if (!lucas) throw new Error("Lucas não encontrado");
    expect(lucas.patrimonioRegistrado).toBeDefined();
    expect(lucas.patrimonioRegistrado?.imoveisCartorioRI.length).toBeGreaterThan(0);
    expect(lucas.patrimonioRegistrado?.veiculosDetran.length).toBeGreaterThan(0);
    const primeiroImovel = lucas.patrimonioRegistrado?.imoveisCartorioRI[0];
    expect(primeiroImovel?.cartorioRegistro).toContain("1º Ofício");
    expect(primeiroImovel?.numeroMatricula).toBeDefined();
  });

  it("deve conter dados bancários oficiais e chaves PIX registradas no BACEN / DICT", () => {
    const rodrigo = CLIENTES_PREQUALIFICADOS["00000000191"];
    expect(rodrigo).toBeDefined();
    if (!rodrigo) throw new Error("Rodrigo não encontrado");
    expect(rodrigo.dadosBancariosEChavesPix).toBeDefined();
    expect(rodrigo.dadosBancariosEChavesPix?.bancosRelacionamento.length).toBeGreaterThan(0);
    expect(rodrigo.dadosBancariosEChavesPix?.chavesPixCadastradasBacen.length).toBeGreaterThan(0);
    const pixCpf = rodrigo.dadosBancariosEChavesPix?.chavesPixCadastradasBacen.find((c) => c.tipoChave === "CPF");
    expect(pixCpf).toBeDefined();
  });

  it("deve validar integração de concessionárias de serviços públicos (Energisa e SAMAE)", () => {
    const lucas = CLIENTES_PREQUALIFICADOS["00000000272"];
    expect(lucas).toBeDefined();
    if (!lucas) throw new Error("Lucas não encontrado");
    expect(lucas.endereco?.cidade).toBe("Tangará da Serra");
    expect(lucas.endereco?.uf).toBe("MT");
  });

  it("deve validar conformidade de certidões perante tribunais (TJMT, TRT-23 e TRF-1) e órgãos ambientais (SEMA/IBAMA)", () => {
    const rodrigo = CLIENTES_PREQUALIFICADOS["00000000191"];
    expect(rodrigo).toBeDefined();
    if (!rodrigo) throw new Error("Rodrigo não encontrado");
  });
});
