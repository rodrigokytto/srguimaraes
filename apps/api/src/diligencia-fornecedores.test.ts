import { describe, expect, it } from "vitest";
import {
  criarClienteDatavalid,
  criarClienteDividaAtivaSerpro,
  criarClienteListaOfac,
  criarClienteListaOnu,
  criarClienteListaSuja,
  criarClienteListaTcu,
  criarClientesDirectd,
  lerListaOfac,
  lerListaOnu,
  lerListaSuja,
} from "./diligencia-fornecedores.ts";

const CPF = "52998224725"; // dígitos válidos, de exemplo; não é de cliente.
const resposta = (corpo: unknown, status = 200, tipo = "application/json") =>
  new Response(typeof corpo === "string" ? corpo : JSON.stringify(corpo), {
    status,
    headers: { "content-type": tipo },
  });

describe("Direct Data (processos, óbito, CNDT, CND estadual)", () => {
  it("processos: polo pelo documento da parte e resumo sem número nem partes", async () => {
    const urls: string[] = [];
    const c = criarClientesDirectd("tk", async (u) => {
      urls.push(String(u));
      return resposta({
        retorno: {
          totalProcessos: 2,
          processos: [
            {
              numeroProcesso: "0001",
              classe: "Despejo por Falta de Pagamento",
              segmento: "Cível",
              status: "Em andamento",
              valorAcao: 1234.5,
              partes: [{ polo: "PASSIVO", documento: "529.982.247-25" }],
            },
            {
              numeroProcesso: "0002",
              classe: "Procedimento Comum",
              status: "Arquivado",
              partes: [{ polo: "ATIVO", documento: CPF }],
            },
          ],
        },
      });
    });
    const r = await c.processos.consultar(CPF);
    expect(urls[0]).toContain("/api/ProcessosJudiciaisSimplificada?");
    expect(r.total).toBe(2);
    expect(r.processos[0]).toEqual({
      classe: "Despejo por Falta de Pagamento",
      polo: "passivo",
      segmento: "Cível",
      ativo: true,
      valorCentavos: 123450,
    });
    expect(r.processos[1]).toMatchObject({ polo: "ativo", ativo: false });
    expect(JSON.stringify(r)).not.toContain("0001");
  });

  it("óbito, CNDT e CND estadual leem o envelope `retorno`", async () => {
    const c = criarClientesDirectd("tk", async (u) => {
      const url = String(u);
      if (url.includes("/Obito?")) return resposta({ retorno: { constaObito: false, status: "VIVO" } });
      if (url.includes("/TSTCertidaoNegativaDebitosTrabalhistas?"))
        return resposta({
          retorno: { possuiProcesso: true, totalProcessos: 1, dataValidade: "20/05/2027", numeroCertidao: "77" },
        });
      if (url.includes("/CertidaoNegativaDebitos?") && url.includes("UF=MT"))
        return resposta({
          retorno: { possuiDebito: false, debitos: [], dataValidade: "2027-01-10", numeroCertidao: "9" },
        });
      return resposta({}, 404);
    });
    expect(await c.obito.consultar(CPF)).toEqual({ consta: false, ano: null });
    expect(await c.certidaoTrabalhista.consultar(CPF, "BR")).toEqual({
      emitida: true,
      possuiDebito: true,
      quantidade: 1,
      validade: "2027-05-20",
      numero: "77",
    });
    expect(await c.cndEstadual.consultar(CPF, "MT")).toMatchObject({ possuiDebito: false, validade: "2027-01-10" });
  });

  it("token recusado vira mensagem sem a URL (que leva o CPF)", async () => {
    const c = criarClientesDirectd("tk", async () => resposta({}, 401));
    await expect(c.obito.consultar(CPF)).rejects.toThrow(/DIRECTD_TOKEN/);
    await expect(c.obito.consultar(CPF)).rejects.not.toThrow(new RegExp(CPF));
  });
});

describe("lista consolidada da ONU", () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<CONSOLIDATED_LIST dateGenerated="2026-11-24T00:00:00.000-05:00">
  <INDIVIDUALS>
    <INDIVIDUAL>
      <DATAID>1</DATAID><FIRST_NAME>NOME</FIRST_NAME><SECOND_NAME>DE TESTE</SECOND_NAME><THIRD_NAME/>
      <REFERENCE_NUMBER>QDi.900</REFERENCE_NUMBER>
      <INDIVIDUAL_ALIAS><QUALITY>Good</QUALITY><ALIAS_NAME>APELIDO TESTE</ALIAS_NAME></INDIVIDUAL_ALIAS>
      <INDIVIDUAL_ALIAS><QUALITY>Low</QUALITY><ALIAS_NAME>X</ALIAS_NAME></INDIVIDUAL_ALIAS>
      <INDIVIDUAL_DATE_OF_BIRTH><TYPE_OF_DATE>EXACT</TYPE_OF_DATE><DATE>1970-01-02</DATE></INDIVIDUAL_DATE_OF_BIRTH>
      <INDIVIDUAL_DOCUMENT><TYPE_OF_DOCUMENT>Passport</TYPE_OF_DOCUMENT><NUMBER>AB-123</NUMBER></INDIVIDUAL_DOCUMENT>
    </INDIVIDUAL>
  </INDIVIDUALS>
  <ENTITIES>
    <ENTITY><DATAID>2</DATAID><FIRST_NAME>EMPRESA TESTE</FIRST_NAME><REFERENCE_NUMBER>QDe.900</REFERENCE_NUMBER>
      <ENTITY_ALIAS><QUALITY>a.k.a.</QUALITY><ALIAS_NAME>FACHADA TESTE</ALIAS_NAME></ENTITY_ALIAS>
    </ENTITY>
  </ENTITIES>
</CONSOLIDATED_LIST>`;
  it("lê indivíduos, entidades, apelidos de boa qualidade, nascimento e documento", () => {
    const l = lerListaOnu(xml);
    expect(l.geradaEm).toBe("2026-11-24T00:00:00.000-05:00");
    expect(l.registros).toEqual([
      {
        referencia: "QDi.900",
        tipo: "individuo",
        nomes: ["NOME DE TESTE", "APELIDO TESTE"],
        nascimentos: ["1970-01-02"],
        documentos: ["AB123"],
      },
      {
        referencia: "QDe.900",
        tipo: "entidade",
        nomes: ["EMPRESA TESTE", "FACHADA TESTE"],
        nascimentos: [],
        documentos: [],
      },
    ]);
  });
  it("cliente baixa da URL configurada", async () => {
    let url = "";
    const c = criarClienteListaOnu("https://exemplo.invalid/lista.xml", async (u) => {
      url = String(u);
      return resposta(xml, 200, "application/xml");
    });
    expect((await c.obter()).registros).toHaveLength(2);
    expect(url).toBe("https://exemplo.invalid/lista.xml");
  });
});

describe("SERPRO (dívida ativa e Datavalid)", () => {
  const serpro = (corpo: unknown) => {
    const chamadas: { url: string; init?: RequestInit }[] = [];
    const f = async (u: string | URL | Request, init?: RequestInit) => {
      chamadas.push({ url: String(u), init });
      if (String(u).endsWith("/token")) return resposta({ access_token: "tok", expires_in: 3600 });
      return resposta(corpo);
    };
    return { f: f as typeof fetch, chamadas };
  };

  it("dívida ativa: soma inscrições, cobrança e valor consolidado", async () => {
    const { f, chamadas } = serpro([
      { numeroInscricao: "1", situacaoDescricao: "ATIVA EM COBRANCA", valorConsolidado: 1000.1 },
      { numeroInscricao: "2", situacaoDescricao: "EXTINTA POR PAGAMENTO", valorConsolidado: 50 },
    ]);
    const c = criarClienteDividaAtivaSerpro({ chave: "k", segredo: "s", url: "https://serpro.invalid/divida/{ni}" }, f);
    expect(await c.consultar(CPF)).toEqual({ inscricoes: 2, emCobranca: 1, valorCentavos: 100010 });
    expect(chamadas[1]?.url).toBe(`https://serpro.invalid/divida/${CPF}`);
    expect(new Headers(chamadas[1]?.init?.headers).get("authorization")).toBe("Bearer tok");
  });

  it("Datavalid: manda chave e resposta, lê nome e nascimento", async () => {
    const { f, chamadas } = serpro({ nome: true, data_nascimento: false });
    const c = criarClienteDatavalid({ chave: "k", segredo: "s", url: "https://serpro.invalid/datavalid/pf-basica" }, f);
    expect(await c.validar({ cpf: CPF, nome: "Nome Teste", nascimento: "1980-04-12" })).toEqual({
      nomeConfere: true,
      nascimentoConfere: false,
      similaridadeFace: null,
    });
    const corpo = JSON.parse(String(chamadas[1]?.init?.body));
    expect(corpo).toEqual({ key: { cpf: CPF }, answer: { nome: "Nome Teste", data_nascimento: "1980-04-12" } });
  });
});

describe("lista SDN da OFAC", () => {
  const xml = `<?xml version="1.0"?>
<sdnList xmlns="https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/XSD">
  <publshInformation><Publish_Date>11/20/2026</Publish_Date></publshInformation>
  <sdnEntry><uid>101</uid><firstName>Fulano</firstName><lastName>Exemplo</lastName><sdnType>Individual</sdnType>
    <akaList><aka><type>a.k.a.</type><category>strong</category><lastName>Apelido Forte</lastName></aka>
      <aka><type>a.k.a.</type><category>weak</category><lastName>Fraco</lastName></aka></akaList>
    <idList><id><idType>Passport</idType><idNumber>AB-123.45</idNumber></id></idList>
    <dateOfBirthList><dateOfBirthItem><dateOfBirth>12 Mar 1965</dateOfBirth></dateOfBirthItem>
      <dateOfBirthItem><dateOfBirth>circa 1966</dateOfBirth></dateOfBirthItem></dateOfBirthList></sdnEntry>
  <sdnEntry><uid>102</uid><lastName>Empresa Fictícia Ltda</lastName><sdnType>Entity</sdnType></sdnEntry>
  <sdnEntry><uid>103</uid><lastName>NAVIO X</lastName><sdnType>Vessel</sdnType></sdnEntry>
</sdnList>`;
  it("lê pessoas e entidades, ignora navios e apelidos fracos, normaliza datas e documentos", () => {
    const l = lerListaOfac(xml);
    expect(l.geradaEm).toBe("11/20/2026");
    expect(l.registros).toEqual([
      {
        referencia: "OFAC-101",
        tipo: "individuo",
        nomes: ["Fulano Exemplo", "Apelido Forte"],
        nascimentos: ["1965-03-12", "1966"],
        documentos: ["AB12345"],
      },
      { referencia: "OFAC-102", tipo: "entidade", nomes: ["Empresa Fictícia Ltda"], nascimentos: [], documentos: [] },
    ]);
  });
  it("falha clara quando a lista vem vazia", async () => {
    const c = criarClienteListaOfac(
      "https://exemplo.invalid/sdn.xml",
      (async () => new Response("<sdnList></sdnList>")) as unknown as typeof fetch,
    );
    await expect(c.obter()).rejects.toThrow("Lista SDN da OFAC veio vazia");
  });
});

describe("birô pela Direct Data", () => {
  const responder = (corpo: unknown) =>
    (async () => new Response(JSON.stringify({ metaDados: {}, retorno: corpo }))) as unknown as typeof fetch;
  it("Quod traz score, faixa e capacidade de pagamento", async () => {
    const f = responder({ pessoaFisica: { score: 712, faixaScore: "B", capacidadePagamento: "Média" } });
    const r = await criarClientesDirectd("tk", f).biroQuod.consultar(CPF);
    expect(r).toMatchObject({ score: 712, faixa: "B", pendencias: 0, capacidadePagamento: "Média" });
  });
  it("Boa Vista soma pendências, cheques e conta credores sem guardar nomes", async () => {
    const f = responder({
      scores: { ocorrencias: [{ score: "540", classificacaoABC: "C", probabilidadeInadimplencia: "12,5" }] },
      pendenciasFinanceiras: {
        quantidadeOcorrencia: "2",
        valorTotal: "1.234,50",
        ocorrencias: [{ credor: "LOJA A" }, { credor: "LOJA B" }],
      },
      restricoes: { quantidadeOcorrencias: 1 },
      chequeSemFundoVarejo: { quantidadeOcorrencia: 1 },
      chequeSemFundoBacen: { quantidadeOcorrencia: "0" },
      rendaPresumida: { faixa: "R$ 3 mil a R$ 5 mil" },
      controlePositivo: { ocorrenciasNotaComportamentosContratosRecentes: [{ nota: "Bom" }] },
    });
    const r = await criarClientesDirectd("tk", f).biroBoaVista.consultar(CPF);
    expect(r).toEqual({
      score: 540,
      faixa: "C",
      pendencias: 2,
      valorPendenciasCentavos: 123450,
      probabilidadeInadimplencia: 12.5,
      restricoes: 1,
      chequesSemFundo: 1,
      acoesCiveis: 0,
      rendaPresumidaFaixa: "R$ 3 mil a R$ 5 mil",
      notaCadastroPositivo: "Bom",
      credores: 2,
    });
    expect(JSON.stringify(r)).not.toContain("LOJA");
  });
});

describe("listas do TCU", () => {
  it("segue a paginação e normaliza documento, referência e data final", async () => {
    const paginas = [
      {
        items: [
          {
            cpf: "529.982.247-25",
            processo: "000.001/2020-1",
            deliberacao: "AC-1/2021-PL",
            data_final: "2031-03-01T00:00:00Z",
          },
        ],
        hasMore: true,
      },
      {
        items: [
          {
            cpf_cnpj: "11.222.333/0001-81",
            processo: "000.002/2020-2",
            deliberacao: "",
            data_final: "2025-01-01T00:00:00Z",
          },
        ],
        hasMore: false,
      },
    ];
    const urls: string[] = [];
    const requisitar = (async (u: string) => {
      urls.push(u);
      return new Response(JSON.stringify(paginas[urls.length - 1]));
    }) as unknown as typeof fetch;
    const l = await criarClienteListaTcu("inabilitados", "https://exemplo.invalid", requisitar).obter();
    expect(urls[1]).toContain("offset=1");
    expect(l.registros).toEqual([
      { documento: CPF, referencia: "000.001/2020-1 · AC-1/2021-PL", vigenteAte: "2031-03-01" },
      { documento: "11222333000181", referencia: "000.002/2020-2", vigenteAte: "2025-01-01" },
    ]);
  });
});

describe("Lista Suja do MTE", () => {
  it("extrai CPFs e CNPJs e a data da atualização, sem nomes", () => {
    const l = lerListaSuja(
      "Cadastro atualizado em 14/07/2026. 1 2024 MT FULANO FICTICIO 529.982.247-25 FAZENDA X 2 2025 PR EMPRESA Y 11.222.333/0001-81 529.982.247-25",
    );
    expect(l.atualizadaEm).toBe("2026-07-14");
    expect(l.registros.map((r) => r.documento)).toEqual([CPF, "11222333000181"]);
    expect(JSON.stringify(l)).not.toContain("FULANO");
  });
  it("falha clara quando o PDF não tem documentos", async () => {
    const c = criarClienteListaSuja(
      "https://exemplo.invalid/x.pdf",
      (async () => new Response(new Uint8Array([1, 2]))) as unknown as typeof fetch,
      async () => "sem documentos",
    );
    await expect(c.obter()).rejects.toThrow("formato do PDF mudou");
  });
});
