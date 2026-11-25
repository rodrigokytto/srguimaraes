import { describe, expect, it } from "vitest";
import {
  ConsultasPublicas,
  configConsultasPublicasDoAmbiente,
  hashEvidencia,
  indiceDatajud,
  mascararCpfsNoTexto,
  validarNumeroCnj,
} from "./consultas-publicas.ts";

// CNPJ público de referência (Banco do Brasil S.A.).
const CNPJ = "00000000000191";
const semEspera = async () => {};

type Rota = (url: string, init?: RequestInit) => { status: number; corpo?: unknown } | undefined;

function falsoFetch(rotas: Rota[]) {
  const chamadas: Array<{ url: string; init?: RequestInit }> = [];
  const requisitar = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada);
    chamadas.push({ url, init });
    for (const r of rotas) {
      const resp = r(url, init);
      if (resp)
        return new Response(resp.corpo === undefined ? "" : JSON.stringify(resp.corpo), { status: resp.status });
    }
    return new Response("", { status: 599 });
  }) as typeof fetch;
  return { requisitar, chamadas };
}

const RECEITA = {
  cnpj: CNPJ,
  razao_social: "BANCO DO BRASIL SA",
  nome_fantasia: "DIRECAO GERAL",
  descricao_situacao_cadastral: "ATIVA",
  data_inicio_atividade: "1966-08-01",
  cnae_fiscal: 6422100,
  cnae_fiscal_descricao: "Bancos múltiplos, com carteira comercial",
  municipio: "BRASILIA",
  uf: "DF",
  capital_social: 120000000000,
  qsa: [{ nome_socio: "PESSOA FICTICIA" }, { nome_socio: "OUTRA PESSOA" }],
};

function numeroCnj(seq: string, ano: string, j: string, tr: string, origem: string) {
  const dv = 98n - (BigInt(`${seq + ano + j + tr + origem}00`) % 97n);
  return `${seq}${dv.toString().padStart(2, "0")}${ano}${j}${tr}${origem}`;
}

describe("CNPJ por fontes abertas", () => {
  it("cai para a próxima fonte quando a BrasilAPI falha e guarda em cache", async () => {
    const { requisitar, chamadas } = falsoFetch([
      (u) => (u.includes("brasilapi") ? { status: 503 } : undefined),
      (u) => (u.includes("minhareceita.org") ? { status: 200, corpo: RECEITA } : undefined),
    ]);
    const c = new ConsultasPublicas({ esperar: semEspera, requisitar });
    const r = await c.cnpj("00.000.000/0001-91");
    expect(r.empresa?.razaoSocial).toBe("BANCO DO BRASIL SA");
    expect(r.empresa?.fonte).toBe("Receita Federal · Minha Receita");
    expect(r.tentativas.map((t) => t.resultado)).toEqual(["HTTP 503", "ok"]);
    const antes = chamadas.length;
    await c.cnpj(CNPJ);
    expect(chamadas.length).toBe(antes);
  });
  it("não devolve nomes do quadro de sócios, só a quantidade", async () => {
    const { requisitar } = falsoFetch([(u) => (u.includes("brasilapi") ? { status: 200, corpo: RECEITA } : undefined)]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar }).cnpj(CNPJ);
    expect(r.empresa?.quantidadeSocios).toBe(2);
    expect(JSON.stringify(r)).not.toContain("PESSOA FICTICIA");
  });
  it("lê o formato da CNPJá quando as duas primeiras fontes falham", async () => {
    const { requisitar } = falsoFetch([
      (u) =>
        u.includes("open.cnpja.com")
          ? {
              status: 200,
              corpo: {
                taxId: CNPJ,
                alias: null,
                company: { name: "BANCO DO BRASIL SA", equity: 1000 },
                status: { text: "Ativa" },
                address: { city: "Brasília", state: "DF" },
              },
            }
          : { status: 500 },
    ]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar }).cnpj(CNPJ);
    expect(r.empresa).toMatchObject({
      razaoSocial: "BANCO DO BRASIL SA",
      situacao: "Ativa",
      capitalSocialCentavos: 100000,
    });
  });
  it("recusa resposta de outro CNPJ", async () => {
    const { requisitar } = falsoFetch([() => ({ status: 200, corpo: { ...RECEITA, cnpj: "11222333000181" } })]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar }).cnpj(CNPJ);
    expect(r.empresa).toBeNull();
  });
  it("recusa CNPJ com DV errado sem chamar a rede", async () => {
    const { requisitar, chamadas } = falsoFetch([]);
    await expect(new ConsultasPublicas({ esperar: semEspera, requisitar }).cnpj("00000000000192")).rejects.toThrow(
      "CNPJ inválido",
    );
    expect(chamadas).toHaveLength(0);
  });
});

describe("sanções da CGU por CNPJ", () => {
  it('sem chave não diz "nada consta"', async () => {
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar: falsoFetch([]).requisitar }).sancoesCnpj(
      CNPJ,
    );
    expect(r.estado).toBe("sem_chave");
    expect(r.mensagem).toContain("não significa");
  });
  it("junta CEIS, CNEP, CEPIM e leniência com a chave no cabeçalho", async () => {
    const { requisitar, chamadas } = falsoFetch([
      (u) =>
        u.includes("/ceis?")
          ? {
              status: 200,
              corpo: [
                {
                  tipoSancao: { descricaoResumida: "Impedimento" },
                  orgaoSancionador: { nome: "Prefeitura" },
                  dataInicioSancao: "01/02/2026",
                  dataFimSancao: "01/02/2027",
                  sancionado: { codigoFormatado: "00.000.000/0001-91" },
                },
              ],
            }
          : undefined,
      (u) => (u.includes("portaldatransparencia") ? { status: 200, corpo: [] } : undefined),
    ]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar, chaveCgu: "chave-teste" }).sancoesCnpj(
      CNPJ,
    );
    expect(r.estado).toBe("ok");
    expect(r.sancoes).toEqual([
      expect.objectContaining({
        cadastro: "CEIS",
        tipo: "Impedimento",
        orgao: "Prefeitura",
        inicio: "2026-02-01",
        fim: "2027-02-01",
      }),
    ]);
    expect(chamadas).toHaveLength(4);
    expect(new Headers(chamadas[0]?.init?.headers).get("chave-api-dados")).toBe("chave-teste");
  });
  it("chave recusada vira falha explicada", async () => {
    const { requisitar } = falsoFetch([() => ({ status: 401 })]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar, chaveCgu: "x" }).sancoesCnpj(CNPJ);
    expect(r).toMatchObject({ estado: "falha", mensagem: expect.stringContaining("recusou a chave") });
  });
});

describe("número CNJ e DataJud", () => {
  const tjmt = numeroCnj("1000123", "2026", "8", "11", "0055");
  it("confere o dígito verificador (módulo 97)", () => {
    expect(validarNumeroCnj(tjmt)).toBe(true);
    expect(validarNumeroCnj(`${tjmt.slice(0, 7)}00${tjmt.slice(9)}`)).toBe(tjmt.slice(7, 9) === "00");
  });
  it("acha o índice do tribunal", () => {
    expect(indiceDatajud(tjmt)).toBe("api_publica_tjmt");
    expect(indiceDatajud(numeroCnj("0000001", "2025", "5", "23", "0001"))).toBe("api_publica_trt23");
    expect(indiceDatajud(numeroCnj("0000001", "2025", "4", "01", "3600"))).toBe("api_publica_trf1");
    expect(indiceDatajud(numeroCnj("0000001", "2025", "6", "11", "0001"))).toBe("api_publica_tre-mt");
    expect(indiceDatajud(numeroCnj("0000001", "2025", "8", "07", "0001"))).toBe("api_publica_tjdft");
  });
  it("sem chave avisa onde pegar a chave pública", async () => {
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar: falsoFetch([]).requisitar }).processo(tjmt);
    expect(r).toMatchObject({ estado: "sem_chave", mensagem: expect.stringContaining("DATAJUD_API_KEY") });
  });
  it("lê classe, órgão e movimentos mais recentes primeiro", async () => {
    const { requisitar, chamadas } = falsoFetch([
      (u) =>
        u.endsWith("/api_publica_tjmt/_search")
          ? {
              status: 200,
              corpo: {
                hits: {
                  hits: [
                    {
                      _source: {
                        tribunal: "TJMT",
                        grau: "G1",
                        classe: { nome: "Procedimento Comum Cível" },
                        orgaoJulgador: { nome: "1ª Vara de Tangará da Serra" },
                        dataAjuizamento: "20260110000000",
                        assuntos: [{ nome: "Locação de Imóvel" }],
                        movimentos: [
                          { nome: "Distribuição", dataHora: "2026-01-10T10:00:00.000Z" },
                          { nome: "Conclusão", dataHora: "2026-03-02T10:00:00.000Z" },
                        ],
                      },
                    },
                  ],
                },
              },
            }
          : undefined,
    ]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar, chaveDatajud: "pub" }).processo(tjmt);
    expect(r.estado).toBe("ok");
    expect(r.processo).toMatchObject({
      classe: "Procedimento Comum Cível",
      orgaoJulgador: "1ª Vara de Tangará da Serra",
      ajuizamento: "2026-01-10",
      assuntos: ["Locação de Imóvel"],
    });
    expect(r.processo?.movimentos[0]?.nome).toBe("Conclusão");
    expect(new Headers(chamadas[0]?.init?.headers).get("Authorization")).toBe("APIKey pub");
  });
  it("recusa número com DV errado", async () => {
    const errado = `${tjmt.slice(0, 7)}${((Number(tjmt.slice(7, 9)) + 1) % 100).toString().padStart(2, "0")}${tjmt.slice(9)}`;
    await expect(new ConsultasPublicas({ esperar: semEspera, chaveDatajud: "x" }).processo(errado)).rejects.toThrow(
      "CNJ inválido",
    );
  });
});

describe("Querido Diário", () => {
  it("busca o CNPJ formatado, filtra município e mascara CPF nos trechos", async () => {
    const { requisitar, chamadas } = falsoFetch([
      (u) =>
        u.includes("/gazettes?")
          ? {
              status: 200,
              corpo: {
                total_gazettes: 1,
                gazettes: [
                  {
                    territory_name: "Tangará da Serra",
                    state_code: "MT",
                    date: "2026-09-01",
                    url: "https://exemplo.gov.br/diario.pdf",
                    excerpts: ["Contrato com 00.000.000/0001-91, fiscal CPF 123.456.789-09"],
                  },
                ],
              },
            }
          : undefined,
    ]);
    const r = await new ConsultasPublicas({ esperar: semEspera, requisitar }).diariosCnpj(CNPJ, "5107958");
    expect(decodeURIComponent(chamadas[0]!.url)).toContain('"00.000.000/0001-91"');
    expect(chamadas[0]!.url).toContain("territory_ids=5107958");
    expect(r.mencoes[0]?.trechos[0]).toContain("***.456.789-**");
    expect(r.mencoes[0]?.trechos[0]).not.toContain("123.456.789-09");
  });
  it("mascara CPF sem pontuação e preserva CNPJ", () => {
    expect(mascararCpfsNoTexto("cpf 12345678909 cnpj 00000000000191")).toBe("cpf ***456789** cnpj 00000000000191");
  });
});

describe("dossiê de empresa e saúde das fontes", () => {
  it("marca sanção vigente como risco alto", async () => {
    const { requisitar } = falsoFetch([
      (u) => (u.includes("brasilapi") ? { status: 200, corpo: RECEITA } : undefined),
      (u) =>
        u.includes("/cnep?")
          ? {
              status: 200,
              corpo: [{ tipoSancao: "Multa", dataInicioSancao: "01/01/2026", sancionado: { codigoFormatado: CNPJ } }],
            }
          : undefined,
      (u) => (u.includes("portaldatransparencia") ? { status: 200, corpo: [] } : undefined),
      (u) => (u.includes("queridodiario") ? { status: 200, corpo: { total_gazettes: 0, gazettes: [] } } : undefined),
    ]);
    const d = await new ConsultasPublicas({
      esperar: semEspera,
      requisitar,
      chaveCgu: "k",
      agora: () => Date.parse("2026-11-25T12:00:00Z"),
    }).dossieEmpresa(CNPJ);
    expect(d.risco).toBe("alto");
    expect(d.alertas).toContain("Consta no CNEP: Multa.");
  });
  it('sem chave da CGU o dossiê fica em atenção, nunca "sem apontamentos"', async () => {
    const { requisitar } = falsoFetch([
      (u) => (u.includes("brasilapi") ? { status: 200, corpo: RECEITA } : undefined),
      (u) => (u.includes("queridodiario") ? { status: 200, corpo: { total_gazettes: 0, gazettes: [] } } : undefined),
    ]);
    const d = await new ConsultasPublicas({ esperar: semEspera, requisitar }).dossieEmpresa(CNPJ);
    expect(d.risco).toBe("atencao");
  });
  it("mede cada fonte e marca as que dependem de chave", async () => {
    const { requisitar } = falsoFetch([
      (u) => (u.includes("brasilapi") || u.includes("queridodiario") ? { status: 200, corpo: {} } : { status: 503 }),
    ]);
    const s = await new ConsultasPublicas({ esperar: semEspera, requisitar }).verificarFontes();
    const por = Object.fromEntries(s.map((f) => [f.id, f.estado]));
    expect(por).toMatchObject({
      cnpj_0: "ok",
      cnpj_1: "falha",
      cgu: "sem_chave",
      datajud: "sem_chave",
      querido_diario: "ok",
    });
    expect(s.find((f) => f.id === "cgu")?.latenciaMs).toBeNull();
  });
  it("lê as chaves do ambiente", () => {
    expect(configConsultasPublicasDoAmbiente({ PORTAL_TRANSPARENCIA_CHAVE: " a ", DATAJUD_API_KEY: "b" })).toEqual({
      chaveCgu: "a",
      chaveDatajud: "b",
      urlOpenCnpj: undefined,
    });
  });
});

describe("resiliência e evidência", () => {
  it("repete GET com 503 e aceita quando a fonte volta", async () => {
    let n = 0;
    const requisitar = (async () => {
      n++;
      return n < 3 ? new Response("", { status: 503 }) : new Response(JSON.stringify(RECEITA), { status: 200 });
    }) as typeof fetch;
    const esperas: number[] = [];
    const r = await new ConsultasPublicas({ requisitar, esperar: async (ms) => void esperas.push(ms) }).cnpj(CNPJ);
    expect(r.empresa?.razaoSocial).toBe("BANCO DO BRASIL SA");
    expect(n).toBe(3);
    expect(esperas).toHaveLength(2);
    expect(esperas[1]!).toBeGreaterThan(esperas[0]!);
  });
  it("suspende a fonte depois de 5 falhas seguidas", async () => {
    let n = 0;
    const requisitar = (async () => {
      n++;
      return new Response("", { status: 503 });
    }) as typeof fetch;
    const c = new ConsultasPublicas({ requisitar, esperar: semEspera, tentativasExtras: 0 });
    for (let i = 0; i < 5; i++) await c.diariosCnpj(CNPJ);
    const antes = n;
    const r = await c.diariosCnpj(CNPJ);
    expect(r.estado).toBe("falha");
    expect(r.mensagem).toContain("suspensa");
    expect(n).toBe(antes);
    expect(c.disjuntoresAbertos()).toEqual(["queridodiario.ok.org.br"]);
  });
  it("não repete POST (DataJud) para não duplicar consulta", async () => {
    let n = 0;
    const requisitar = (async () => {
      n++;
      return new Response("", { status: 503 });
    }) as typeof fetch;
    const tjmt = numeroCnj("1000123", "2026", "8", "11", "0055");
    const r = await new ConsultasPublicas({ requisitar, esperar: semEspera, chaveDatajud: "k" }).processo(tjmt);
    expect(r.estado).toBe("falha");
    expect(n).toBe(1);
  });
  it("hash da evidência não depende da ordem das chaves", () => {
    expect(hashEvidencia({ a: 1, b: [{ y: 2, x: 1 }] })).toBe(hashEvidencia({ b: [{ x: 1, y: 2 }], a: 1 }));
    expect(hashEvidencia({ a: 1 })).toMatch(/^[0-9a-f]{64}$/);
  });
  it("cada resposta traz fonte oficial, horário UTC e hash", async () => {
    const { requisitar } = falsoFetch([
      (u) => (u.includes("brasilapi") ? { status: 200, corpo: RECEITA } : undefined),
      (u) => (u.includes("queridodiario") ? { status: 200, corpo: { total_gazettes: 0, gazettes: [] } } : undefined),
    ]);
    const c = new ConsultasPublicas({
      requisitar,
      esperar: semEspera,
      agora: () => Date.parse("2026-11-25T12:00:00Z"),
    });
    const d = await c.dossieEmpresa(CNPJ);
    expect(d.cadastro.evidencia).toEqual({
      fonteOficial: "Receita Federal · BrasilAPI",
      consultadoEmUtc: "2026-11-25T12:00:00.000Z",
      hashSha256: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(d.diarios.evidencia?.fonteOficial).toContain("Querido Diário");
    expect(d.evidencia.hashSha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
