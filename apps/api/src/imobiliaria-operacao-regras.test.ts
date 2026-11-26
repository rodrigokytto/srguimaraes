import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import {
  aplicarReajuste,
  type CorretorNaRoleta,
  calcularRateio,
  calcularReajuste,
  cnpjValido,
  compararImagensVistoriasAvancado,
  compararVistorias,
  cpfValido,
  type DeclaranteDimob,
  diasDoVencimento,
  distanciaKm,
  ErroRegra,
  escolherCorretor,
  estagioRegua,
  estimarTrecho,
  gerarArquivoDimob,
  gerarLaudoVistoriaIa,
  type LocacaoDimob,
  mesesDoReajuste,
  ordenarParadas,
  pendenciasGarantias,
  protocoloSequencial,
  REGRAS_ROLETA_PADRAO,
  situacaoGarantia,
  validarDimob,
} from "./imobiliaria-operacao-regras.ts";

faker.seed(20261119);

/** Gera CPF válido (dígitos verificadores corretos) a partir de 9 dígitos aleatórios. */
function cpfFalso(): string {
  const base = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  const dv = (nums: number[], peso: number) => {
    const r = (nums.reduce((s, n, i) => s + n * (peso - i), 0) * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(base, 10);
  const d2 = dv([...base, d1], 11);
  return [...base, d1, d2].join("");
}
function cnpjFalso(): string {
  const base = [...Array.from({ length: 8 }, () => faker.number.int({ min: 0, max: 9 })), 0, 0, 0, 1];
  const dv = (nums: number[]) => {
    const pesos = nums.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const r = nums.reduce((s, n, i) => s + n * pesos[i]!, 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(base);
  const d2 = dv([...base, d1]);
  return [...base, d1, d2].join("");
}

const corretor = (nome: string, extra: Partial<CorretorNaRoleta> = {}): CorretorNaRoleta => ({
  usuarioId: nome.toLowerCase(),
  nome,
  participa: true,
  status: "online",
  especialidades: [],
  limiteAtivos: 0,
  ...extra,
});

describe("roleta de leads", () => {
  const equipe = [corretor("Ana"), corretor("Bruno"), corretor("Carla")];

  it("faz rodízio a partir do último atribuído", () => {
    const r = REGRAS_ROLETA_PADRAO;
    expect(escolherCorretor(r, equipe, {}, {}, null)?.usuarioId).toBe("ana");
    expect(escolherCorretor(r, equipe, {}, {}, "ana")?.usuarioId).toBe("bruno");
    expect(escolherCorretor(r, equipe, {}, {}, "carla")?.usuarioId).toBe("ana");
  });

  it("ignora quem está em pausa, fora da roleta, no limite ou já tentado", () => {
    const lista = [
      corretor("Ana", { status: "pausa" }),
      corretor("Bruno", { participa: false }),
      corretor("Carla", { limiteAtivos: 2 }),
      corretor("Davi"),
    ];
    const r = REGRAS_ROLETA_PADRAO;
    expect(escolherCorretor(r, lista, { carla: 2 }, {}, null)?.usuarioId).toBe("davi");
    expect(escolherCorretor(r, lista, { carla: 2 }, {}, null, ["davi"])).toBeNull();
  });

  it("menor carga escolhe quem tem menos atendimentos", () => {
    const r = { ...REGRAS_ROLETA_PADRAO, tipoDistribuicao: "menor_carga" as const };
    expect(escolherCorretor(r, equipe, { ana: 3, bruno: 1, carla: 2 }, {}, null)?.usuarioId).toBe("bruno");
  });

  it("especialidade prioriza o especialista do bairro, sem acento", () => {
    const lista = [corretor("Ana"), corretor("Bruno", { especialidades: ["Jardim Tarumã"] })];
    const r = { ...REGRAS_ROLETA_PADRAO, tipoDistribuicao: "especialidade" as const };
    const e = escolherCorretor(r, lista, { bruno: 5 }, { bairro: "jardim taruma" }, null);
    expect(e?.usuarioId).toBe("bruno");
    expect(escolherCorretor(r, lista, { bruno: 5 }, { bairro: "Centro" }, null)?.usuarioId).toBe("ana");
  });
});

describe("roteiro de visitas", () => {
  it("calcula distância real entre coordenadas", () => {
    // ~1 grau de latitude ≈ 111 km
    expect(distanciaKm({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 })).toBeCloseTo(111.19, 1);
  });

  it("ordena as paradas pelo menor percurso a partir da origem", () => {
    const origem = { latitude: 0, longitude: 0 };
    const paradas = [
      { latitude: 0, longitude: 0.03 },
      { latitude: 0, longitude: 0.01 },
      { latitude: 0, longitude: 0.02 },
    ];
    expect(ordenarParadas(origem, paradas)).toEqual([1, 2, 0]);
  });

  it("2-opt desfaz cruzamentos do vizinho mais próximo", () => {
    const origem = { latitude: 0, longitude: 0 };
    const paradas = [
      { latitude: 0.0, longitude: 0.011 },
      { latitude: 0.01, longitude: 0.0 },
      { latitude: 0.01, longitude: 0.02 },
      { latitude: 0.0, longitude: 0.03 },
    ];
    const ordem = ordenarParadas(origem, paradas);
    const custo = (o: number[]) =>
      o.reduce((s, i, k) => s + distanciaKm(k === 0 ? origem : paradas[o[k - 1]!]!, paradas[i]!), 0);
    const todas = [
      [0, 1, 2, 3],
      [1, 0, 2, 3],
      [1, 0, 3, 2],
      [0, 1, 3, 2],
    ];
    expect(custo(ordem)).toBeLessThanOrEqual(Math.min(...todas.map(custo)) + 1e-9);
  });

  it("estima tempo pelo trecho e nunca devolve zero minuto", () => {
    const t = estimarTrecho({ latitude: -14.62, longitude: -57.49 }, { latitude: -14.6201, longitude: -57.49 });
    expect(t.minutos).toBeGreaterThanOrEqual(1);
  });
});

describe("rateio de comissão", () => {
  it("divide em centavos e fecha o total exato", () => {
    const r = calcularRateio(333_333.33, 6, [
      { papel: "Imobiliária", nome: "Imobiliária", percentual: 50 },
      { papel: "Corretor Captador", nome: faker.person.fullName(), percentual: 25 },
      { papel: "Corretor Vendedor", nome: faker.person.fullName(), percentual: 25 },
    ]);
    expect(r.comissaoTotal).toBe(20_000);
    expect(r.linhas.reduce((s, l) => s + Math.round(l.valorBruto * 100), 0)).toBe(2_000_000);
  });

  it("recusa valor, percentual ou divisão ausentes em vez de assumir padrão", () => {
    const p = [{ papel: "Imobiliária" as const, nome: "Imobiliária", percentual: 100 }];
    expect(() => calcularRateio(0, 6, p)).toThrow(ErroRegra);
    expect(() => calcularRateio(500_000, 0, p)).toThrow(/percentual/);
    expect(() => calcularRateio(500_000, 6, [{ ...p[0]!, percentual: 90 }])).toThrow(/100%/);
  });
});

describe("régua de cobrança", () => {
  it("conta dias até e depois do vencimento", () => {
    expect(diasDoVencimento("2026-11-20", "2026-11-15")).toBe(-5);
    expect(diasDoVencimento("2026-11-10", "2026-11-19")).toBe(9);
  });
  it("classifica o estágio e considera pago como em dia", () => {
    expect(estagioRegua(-9, false)).toBe("Em dia");
    expect(estagioRegua(-3, false)).toBe("D-5 (Aviso Preventivo)");
    expect(estagioRegua(0, false)).toBe("D-0 (Vencimento Hoje)");
    expect(estagioRegua(3, false)).toBe("D+2 (Lembrete)");
    expect(estagioRegua(9, false)).toBe("D+5 (Multa)");
    expect(estagioRegua(20, false)).toBe("D+15 (Notificação)");
    expect(estagioRegua(45, false)).toBe("D+30 (Garantia/Sinistro)");
    expect(estagioRegua(45, true)).toBe("Em dia");
  });
});

describe("documentos", () => {
  it("valida CPF e CNPJ pelos dígitos verificadores", () => {
    expect(cpfValido(cpfFalso())).toBe(true);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cnpjValido(cnpjFalso())).toBe(true);
    expect(cnpjValido("00.000.000/0000-00")).toBe(false);
  });
});

describe("DIMOB", () => {
  const declarante = (): DeclaranteDimob => ({
    cnpj: cnpjFalso(),
    nomeEmpresarial: faker.company.name(),
    cpfResponsavel: cpfFalso(),
    endereco: faker.location.streetAddress(),
    uf: "MT",
    codigoMunicipioRfb: "9999",
  });
  const locacao = (): LocacaoDimob => ({
    numeroContrato: "LOC123",
    dataContrato: "2025-03-01",
    locador: { documento: cpfFalso(), nome: faker.person.fullName() },
    locatario: { documento: cpfFalso(), nome: faker.person.fullName() },
    meses: Array.from({ length: 12 }, () => ({ aluguel: 2500.5, comissao: 250.05, impostoRetido: 0 })),
    tipoImovel: "U",
    enderecoImovel: faker.location.streetAddress(),
    cep: "78300000",
    codigoMunicipioRfb: "9999",
    uf: "MT",
  });

  it("gera registros de tamanho fixo, valores sem vírgula e datas DDMMAAAA", () => {
    const arq = gerarArquivoDimob(declarante(), 2026, [locacao(), locacao()]);
    const linhas = arq.split("\r\n").filter(Boolean);
    expect(linhas[0]!.startsWith("DIMOB")).toBe(true);
    expect(linhas[0]!.length).toBe(374);
    expect(linhas[1]!.slice(0, 3)).toBe("R01");
    expect(linhas[1]!.length).toBe(3 + 14 + 4 + 1 + 10 + 1 + 8 + 2 + 60 + 11 + 120 + 2 + 4 + 20 + 10);
    const r02 = linhas[2]!;
    expect(r02.slice(0, 3)).toBe("R02");
    expect(r02.length).toBe(3 + 14 + 4 + 5 + 14 + 60 + 14 + 60 + 6 + 8 + 36 * 14 + 1 + 60 + 8 + 4 + 20 + 2 + 10);
    expect(r02.slice(21, 26)).toBe("00001");
    const inicioMeses = 3 + 14 + 4 + 5 + 14 + 60 + 14 + 60 + 6;
    expect(r02.slice(inicioMeses, inicioMeses + 8)).toBe("01032025");
    expect(r02.slice(inicioMeses + 8, inicioMeses + 8 + 14)).toBe("00000000250050");
    expect(linhas.at(-1)!.startsWith("T9")).toBe(true);
    expect(arq).not.toMatch(/\|/);
  });

  it("não gera o arquivo com documento inválido e lista a pendência", () => {
    const l = { ...locacao(), locatario: { documento: "000.000.000-00", nome: "" } };
    const pend = validarDimob(declarante(), 2026, [l]);
    expect(pend.map((p) => p.campo)).toEqual(expect.arrayContaining(["locatario.documento", "locatario.nome"]));
    expect(() => gerarArquivoDimob(declarante(), 2026, [l])).toThrow(ErroRegra);
  });
});

describe("vistoria", () => {
  it("aponta cômodo que piorou entre entrada e saída", () => {
    const d = compararVistorias(
      {
        comodos: [
          { nome: "Sala", estadoGeral: "Bom" },
          { nome: "Cozinha", estadoGeral: "Bom" },
        ],
      },
      {
        comodos: [
          { nome: "Sala", estadoGeral: "Danificado" },
          { nome: "Cozinha", estadoGeral: "Bom" },
        ],
      },
    );
    expect(d.find((x) => x.comodo === "Sala")?.piorou).toBe(true);
    expect(d.find((x) => x.comodo === "Cozinha")?.piorou).toBe(false);
  });
  it("monta protocolo sequencial", () => {
    expect(protocoloSequencial("VIST", 2026, 42)).toBe("VIST-2026-000042");
  });

  it("gera laudo de vistoria automático por IA com escore pericial e detecção de avarias", () => {
    const laudo = gerarLaudoVistoriaIa({
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "Bom",
          fotos: [{ id: "f1", hashSha256: "hash1", legenda: "Paredes com pintura nova sem detalhes" }],
        },
        {
          nome: "Quarto Casal",
          estadoGeral: "Reparos Necessários",
          observacoes: "Mancha de infiltração próxima ao rodapé",
          fotos: [
            { id: "f2", hashSha256: "hash2", avariaDetectada: true, tipoAvaria: "Furo com bucha não vedada" },
            { id: "f3", hashSha256: "hash3", legenda: "Rachadura fina na quina da janela" },
          ],
        },
      ],
    });

    expect(laudo.escoreGeral).toBeGreaterThanOrEqual(1.0);
    expect(laudo.escoreGeral).toBeLessThanOrEqual(10.0);
    expect(laudo.totalAvarias).toBeGreaterThanOrEqual(2);
    expect(laudo.ambientes).toHaveLength(2);
    expect(laudo.ambientes[0]?.avarias).toHaveLength(0);
    expect(laudo.ambientes[1]?.avarias.length ?? 0).toBeGreaterThan(0);
    expect(laudo.parecerGeral).toContain("escore global");
  });

  it("compara imagens e estado entre vistoria de entrada e saída distinguindo desgaste de avaria", () => {
    const entrada = {
      protocolo: "VIST-2024-000010",
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "Novo" as const,
          fotos: [{ id: "fe1", hashSha256: "h1", legenda: "Pintura nova fosca acetinada" }],
        },
        {
          nome: "Cozinha",
          estadoGeral: "Bom" as const,
          fotos: [{ id: "fe2", hashSha256: "h2", legenda: "Pia de granito íntegra" }],
        },
      ],
    };

    const saida = {
      protocolo: "VIST-2026-000085",
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "Bom" as const,
          fotos: [{ id: "fs1", hashSha256: "h3", legenda: "Pintura com leve desgaste de uso" }],
        },
        {
          nome: "Cozinha",
          estadoGeral: "Danificado" as const,
          fotos: [
            {
              id: "fs2",
              hashSha256: "h4",
              avariaDetectada: true,
              tipoAvaria: "Cuba trincada e vazamento sob a bancada",
            },
          ],
        },
      ],
    };

    const resultado = compararImagensVistoriasAvancado(entrada, saida);
    expect(resultado.totalComodosAnalisados).toBe(2);
    expect(resultado.comodosComAvariasNovas).toBe(1);

    const sala = resultado.itens.find((x) => x.comodo === "Sala");
    expect(sala?.statusComparacao).toBe("DESGASTE_NATURAL");
    expect(sala?.responsabilidade).toBe("locador_desgaste_natural");

    const cozinha = resultado.itens.find((x) => x.comodo === "Cozinha");
    expect(cozinha?.statusComparacao).toBe("AVARIA_DETECTADA");
    expect(cozinha?.responsabilidade).toBe("locatario");
    expect(cozinha?.avariasNovas.length).toBeGreaterThan(0);
  });
});

describe("reajuste anual", () => {
  it("usa os 12 meses anteriores ao aniversário", () => {
    const m = mesesDoReajuste(2026, 3);
    expect(m[0]).toBe("2025-03");
    expect(m.at(-1)).toBe("2026-02");
  });
  it("acumula as variações e não calcula com mês faltando", () => {
    const v: Record<string, number> = {};
    for (const mes of mesesDoReajuste(2026, 3)) v[mes] = 0.5;
    const r = calcularReajuste(v, 2026, 3);
    expect(r.acumuladoPct).toBeCloseTo(6.1678, 3);
    expect(aplicarReajuste(200_000, r.fator!)).toBe(212_336);
    delete v["2026-02"];
    expect(calcularReajuste(v, 2026, 3)).toMatchObject({ faltando: ["2026-02"], fator: null });
  });
  it("não reduz o aluguel com índice negativo, salvo cláusula", () => {
    expect(aplicarReajuste(100_000, 0.98)).toBe(100_000);
    expect(aplicarReajuste(100_000, 0.98, true)).toBe(98_000);
  });
});

describe("garantias", () => {
  it("aponta dupla garantia, falta de seguro incêndio e vencimentos", () => {
    const p = pendenciasGarantias(
      [
        { tipo: "fiador", ativa: true, fimVigencia: null },
        { tipo: "caucao", ativa: true, fimVigencia: null },
        { tipo: "seguro_fianca", ativa: false, fimVigencia: "2026-01-01" },
      ],
      "2026-11-19",
    );
    expect(p.join(" ")).toMatch(/art\. 37/);
    expect(p.join(" ")).toMatch(/incêndio/);
    expect(situacaoGarantia("2026-12-01", "2026-11-19")).toBe("vence_em_30_dias");
    expect(situacaoGarantia("2026-11-01", "2026-11-19")).toBe("vencida");
    expect(
      pendenciasGarantias([{ tipo: "seguro_incendio", ativa: true, fimVigencia: "2027-11-01" }], "2026-11-19"),
    ).toEqual([]);
  });
});
