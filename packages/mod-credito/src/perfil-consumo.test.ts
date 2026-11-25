import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS } from "@plataforma/mod-core";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloCredito } from "./index.ts";
import { type ClienteOpenFinance, type DadosOpenFinance, ServicoConexoesOpenFinance } from "./open-finance.ts";
import { grupoDaCategoria, perfilConsumo, ServicoPerfilConsumo } from "./perfil-consumo.ts";

const AGORA = new Date("2026-11-25T12:00:00Z");
const TENANT = "00000000-0000-4000-8000-000000000001";
const PESSOA = "00000000-0000-4000-8000-0000000000a1";

/** Três meses sintéticos: só categoria, data e valor (nenhum dado pessoal). */
function dados(extra: Partial<DadosOpenFinance> = {}): DadosOpenFinance {
  const t = (data: string, reais: number, categoria: string | null) => ({
    data,
    valorCentavos: Math.round(reais * 100),
    categoria,
    tipo: reais > 0 ? ("credito" as const) : ("debito" as const),
  });
  const transacoes = ["2026-09", "2026-10", "2026-11"].flatMap((m) => [
    t(`${m}-05`, 6000, "Salary"),
    t(`${m}-06`, -1500, "Rent"),
    t(`${m}-08`, -900, "Groceries"),
    t(`${m}-10`, -300, "Eating out"),
    t(`${m}-12`, -200, "Gas stations"),
    t(`${m}-15`, -100, "Pet supplies and vet"),
    t(`${m}-16`, -55, "Video streaming"),
    // Fora do perfil:
    t(`${m}-18`, -400, "Pharmacy"),
    t(`${m}-19`, -150, "Donations"),
    t(`${m}-20`, -80, "Online bet"),
    t(`${m}-21`, -700, "Real estate financing"),
    t(`${m}-22`, -1000, "Transfer - PIX"),
    t(`${m}-23`, -500, "Same person transfer - TED"),
    t(`${m}-24`, -120, "Optometry"),
    t(`${m}-25`, -60, "Health insurance"),
  ]);
  return {
    instituicoes: ["Banco fictício"],
    saldoContasCentavos: 0,
    transacoes,
    emprestimos: [],
    cartoes: [],
    investimentosCentavos: 0,
    consentimentoAtivo: true,
    ...extra,
  };
}

describe("perfil de consumo (função pura)", () => {
  it("agrupa só as saídas de consumo e calcula médias mensais", () => {
    const p = perfilConsumo(dados(), 3);
    expect(p.gastoMensalCentavos).toBe((1500 + 900 + 300 + 200 + 100 + 55) * 100);
    expect(p.aluguelMensalCentavos).toBe(150_000);
    expect(p.grupos[0]).toMatchObject({ grupo: "aluguel", mensalCentavos: 150_000, meses: 3 });
    expect(p.grupos.find((g) => g.grupo === "mercado")?.percentual).toBeCloseTo((900 / 3055) * 100, 1);
    expect(p.grupos.reduce((s, g) => s + g.percentual, 0)).toBeCloseTo(100, 0);
  });

  it("saúde (inclui óptica), doações, apostas, financiamento e transferências ficam fora, nem em 'outros'", () => {
    const p = perfilConsumo(dados(), 3);
    const grupos = p.grupos.map((g) => g.grupo);
    expect(grupos).not.toContain("outros");
    for (const c of [
      "Pharmacy",
      "Optometry",
      "Health insurance",
      "Donations",
      "Online bet",
      "Real estate financing",
      "Transfer - PIX",
      "Same person transfer - TED",
    ])
      expect(grupoDaCategoria(c)).toBeNull();
    expect(JSON.stringify(p)).not.toMatch(/farm|pharm|saúde|doa|apost|optom/i);
  });

  it("categoria desconhecida ou vazia vai para 'outros'; nome com acento ou caixa diferente ainda casa", () => {
    expect(grupoDaCategoria(null)).toBe("outros");
    expect(grupoDaCategoria("Categoria nova da receptora")).toBe("outros");
    expect(grupoDaCategoria("GROCERIES")).toBe("mercado");
    expect(grupoDaCategoria("Houseware")).toBe("casa_decoracao");
  });

  it("leitura comercial: aluguel recorrente, pet e maiores gastos", () => {
    const p = perfilConsumo(dados(), 3);
    expect(p.leitura.join(" ")).toMatch(/Paga aluguel: R\$\s1\.500 por mês/);
    expect(p.leitura.join(" ")).toContain("pet");
    expect(p.leitura[0]).toMatch(/^Maiores gastos: aluguel/);
  });

  it("sem saídas categorizáveis devolve leitura neutra", () => {
    const p = perfilConsumo({ instituicoes: [], transacoes: [] }, 3);
    expect(p.grupos).toEqual([]);
    expect(p.leitura).toEqual(["Sem gastos categorizados no período nas contas conectadas."]);
  });
});

describe("serviço do perfil de consumo", () => {
  function montar(vigente = true, dadosOf = dados()) {
    const repositorio = new RegistrosMemoria();
    const conexoes = new ServicoConexoesOpenFinance(repositorio, () => AGORA);
    const cliente: ClienteOpenFinance = { receptora: "Receptora fictícia", dados: vi.fn(async () => dadosOf) };
    const consentimento = { vigente };
    const s = new ServicoPerfilConsumo({
      repositorio,
      conexoes,
      cliente,
      agora: () => AGORA,
    });
    const consentiu = async () => consentimento.vigente;
    return { s, conexoes, cliente, consentimento, repositorio, consentiu };
  }

  it("sem consentimento não chama a receptora", async () => {
    const { s, cliente, conexoes, consentiu } = montar(false);
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    await expect(s.atualizar(TENANT, "teste", PESSOA, consentiu)).rejects.toThrow("Sem consentimento");
    expect(cliente.dados).not.toHaveBeenCalled();
    expect((await s.obter(TENANT, PESSOA, consentiu)).situacao).toBe("sem_consentimento");
  });

  it("sem conexão pede o link de autorização", async () => {
    const { s, consentiu } = montar(true);
    expect((await s.obter(TENANT, PESSOA, consentiu)).situacao).toBe("sem_conexao");
    await expect(s.atualizar(TENANT, "teste", PESSOA, consentiu)).rejects.toThrow("não conectou o banco");
  });

  it("atualiza e guarda só agregados; janela de 3 meses", async () => {
    const { s, conexoes, cliente, repositorio, consentiu } = montar(true);
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    const p = await s.atualizar(TENANT, "corretor-1", PESSOA, consentiu);
    expect(cliente.dados).toHaveBeenCalledWith(["item-ficticio-1"], "2026-08-27");
    expect(p.receptora).toBe("Receptora fictícia");
    const guardado = await repositorio.transacao(TENANT, (tx) =>
      tx.obter<Record<string, unknown>>("perfil_consumo", PESSOA),
    );
    expect(Object.keys(guardado!).sort()).toEqual(
      [
        "aluguelMensalCentavos",
        "atualizadoPor",
        "consultadoEm",
        "gastoMensalCentavos",
        "grupos",
        "instituicoes",
        "leitura",
        "meses",
        "receptora",
      ].sort(),
    );
    expect(JSON.stringify(guardado)).not.toContain("transacoes");
    expect((await s.obter(TENANT, PESSOA, consentiu)).perfil?.gastoMensalCentavos).toBe(p.gastoMensalCentavos);
  });

  it("consentimento revogado apaga o perfil guardado na próxima leitura", async () => {
    const { s, conexoes, consentimento, repositorio, consentiu } = montar(true);
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    await s.atualizar(TENANT, "teste", PESSOA, consentiu);
    consentimento.vigente = false;
    expect((await s.obter(TENANT, PESSOA, consentiu)).situacao).toBe("sem_consentimento");
    expect(await repositorio.transacao(TENANT, (tx) => tx.obter("perfil_consumo", PESSOA))).toBeNull();
  });

  it("consentimento expirado no banco bloqueia a atualização", async () => {
    const { s, conexoes, consentiu } = montar(true, dados({ consentimentoAtivo: false }));
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    await expect(s.atualizar(TENANT, "teste", PESSOA, consentiu)).rejects.toThrow("expirou ou foi revogado");
  });
});

describe("rotas credito.consumo", () => {
  function montarModulo(consentidos: string[], comServico = true) {
    const repositorio = new RegistrosMemoria();
    const conexoes = new ServicoConexoesOpenFinance(repositorio, () => AGORA);
    const cliente: ClienteOpenFinance = { receptora: "Receptora fictícia", dados: vi.fn(async () => dados()) };
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
      possuiBase: async (_t: string, p: string, f: string) => consentidos.includes(`${p}:${f}`),
    });
    const tokenConexao = vi.fn(async () => ({ token: "token-ficticio", expiraEm: null }));
    const m = criarModuloCredito({
      repositorio,
      openFinance: { conexoes, tokenConexao },
      perfilConsumo: comServico
        ? new ServicoPerfilConsumo({ repositorio, conexoes, cliente, agora: () => AGORA })
        : undefined,
      agora: () => AGORA,
    });
    const chamar = (permissoes: string[]) =>
      m.router.createCaller({
        tenantId: TENANT,
        usuarioId: "corretor-1",
        permissoes: new Set(permissoes),
        db: null,
        eventos: new BarramentoMemoria(),
        servicos,
      });
    return { chamar, conexoes, cliente, tokenConexao };
  }

  it("conectar o banco exige o consentimento de perfil de consumo antes", async () => {
    const sem = montarModulo([]);
    await expect(sem.chamar(["credito.consumo"]).consumo.tokenConexao({ pessoaId: PESSOA })).rejects.toThrow(
      "Registre antes o consentimento",
    );
    expect(sem.tokenConexao).not.toHaveBeenCalled();
    const com = montarModulo([`${PESSOA}:perfil_consumo`]);
    const c = com.chamar(["credito.consumo"]);
    expect((await c.consumo.tokenConexao({ pessoaId: PESSOA })).token).toBe("token-ficticio");
    expect(await c.consumo.vincular({ pessoaId: PESSOA, itemId: "item-ficticio-2" })).toEqual({ conexoes: 1 });
    expect((await c.consumo.obter({ pessoaId: PESSOA })).situacao).toBe("pronto");
  });

  it("exige credito.consumo", async () => {
    const { chamar } = montarModulo([`${PESSOA}:perfil_consumo`]);
    await expect(chamar(["credito.analisar"]).consumo.obter({ pessoaId: PESSOA })).rejects.toThrow();
  });

  it("consentimento de crédito (open_finance) não libera o perfil de consumo", async () => {
    const { chamar, conexoes, cliente } = montarModulo([`${PESSOA}:open_finance`]);
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    const c = chamar(["credito.consumo"]);
    expect((await c.consumo.obter({ pessoaId: PESSOA })).situacao).toBe("sem_consentimento");
    await expect(c.consumo.atualizar({ pessoaId: PESSOA })).rejects.toThrow("Sem consentimento");
    expect(cliente.dados).not.toHaveBeenCalled();
  });

  it("com consentimento e conexão atualiza e devolve o perfil, com aviso", async () => {
    const { chamar, conexoes } = montarModulo([`${PESSOA}:perfil_consumo`]);
    await conexoes.vincular(TENANT, "teste", { pessoaId: PESSOA, itemId: "item-ficticio-1" });
    const c = chamar(["credito.consumo"]);
    expect((await c.consumo.obter({ pessoaId: PESSOA })).perfil).toBeNull();
    const p = await c.consumo.atualizar({ pessoaId: PESSOA });
    expect(p.aluguelMensalCentavos).toBe(150_000);
    const r = await c.consumo.obter({ pessoaId: PESSOA });
    expect(r.situacao).toBe("pronto");
    expect(r.aviso).toContain("Não use para decidir crédito");
    expect(r.podeConectar).toBe(false);
  });

  it("sem Open Finance contratado responde 'desligado'", async () => {
    const { chamar } = montarModulo([`${PESSOA}:perfil_consumo`], false);
    expect((await chamar(["credito.consumo"]).consumo.obter({ pessoaId: PESSOA })).situacao).toBe("desligado");
  });
});
