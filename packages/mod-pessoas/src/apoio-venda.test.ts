import { randomUUID } from "node:crypto";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { lerPreferencias, montarApoioVenda, validarPreferencia } from "./apoio-venda.ts";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { cpfFicticio } from "./exemplo.ts";
import { criarModuloPessoas } from "./modulo.ts";

const empresaId = randomUUID();
const entrada = {
  empresaId,
  empresaTipo: "imobiliaria" as const,
  empresaNome: "Imobiliária fictícia",
  sistema: "crm_casanova",
  idExterno: "c-01",
  nome: "Pessoa Inteiramente Fictícia",
  documento: cpfFicticio("401203305"),
  endereco: { bairro: "Jd. Europa", cidade: "Tangará da Serra", uf: "MT" },
};

function montar() {
  const tenant = randomUUID();
  const consultarCnpj = vi.fn(async () => null);
  const referenciaBairro = vi.fn((nome: string) =>
    nome.toLowerCase().includes("europa")
      ? { nome: "Jardim Europa", codigoIbge: "5107958999", fonte: "IBGE/Censo 2022", url: "https://ibge.gov.br" }
      : undefined,
  );
  const m = criarModuloPessoas({
    armazem: new ArmazemPessoasMemoria(),
    agora: () => new Date("2026-11-05T15:00:00Z"),
    consultarCnpj,
    referenciaBairro,
  });
  const caller = (permissoes = ["*"], t = tenant) =>
    m.router.createCaller({
      tenantId: t,
      usuarioId: "corretor-1",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { m, tenant, caller, consultarCnpj, referenciaBairro };
}

describe("apoio à venda no Cliente 360", () => {
  it("cadastros em empresas diferentes não comprovam que a pessoa seja cliente de várias empresas do grupo", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    await m.servico.identificar(
      tenant,
      {
        ...entrada,
        empresaId: randomUUID(),
        empresaTipo: "outra",
        empresaNome: "Empresa externa fictícia",
        idExterno: "operacional-ficticio",
      },
      "teste",
    );
    const p = await caller().clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    const orientacoes = p.apoioVenda!.proximosPassos.join(" ");
    expect(orientacoes).not.toContain("Cliente de mais de uma empresa do grupo");
    expect(orientacoes).toContain("Cadastros em mais de uma empresa");
    expect(p.apoioVenda!.consentimentos.compartilhamentoGrupo).toBe("sem_registro");
  });

  it("recusa dado sensível, documento e contato como preferência", () => {
    expect(
      validarPreferencia({ categoria: "estilo_de_vida", origem: "titular", texto: "  joga   beach tennis " }).texto,
    ).toBe("joga beach tennis");
    for (const texto of [
      "frequenta a igreja evangélica do bairro",
      "vota em partido X",
      "tem diabetes e usa óculos de grau",
      "CPF 123.456.789-09",
      "WhatsApp (65) 99999-1234",
      "perfil em https://exemplo.com",
    ])
      expect(() => validarPreferencia({ categoria: "estilo_de_vida", origem: "titular", texto })).toThrow();
    expect(() => validarPreferencia({ categoria: "renda", origem: "titular", texto: "qualquer" })).toThrow("Categoria");
  });

  it("registra, mostra e retira preferência declarada, com bairro público e sem consulta por nome ou CPF", async () => {
    const { m, tenant, caller, consultarCnpj, referenciaBairro } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    await m.servico.rastrear(tenant, {
      registro: { empresaId, sistema: "crm_casanova", idExterno: "c-01" },
      tipo: "visita",
      ocorridoEm: "2026-07-01T12:00:00Z",
      canal: "whatsapp",
      referencia: "CA1355",
    });
    const c = caller();
    await c.clientes.complementacao.preferencia.registrar({
      pessoaId: r.pessoaId,
      categoria: "imovel",
      origem: "atendimento",
      texto: "Casa térrea com quintal para dois cachorros, até 3 quartos",
    });
    await c.clientes.complementacao.preferencia.registrar({
      pessoaId: r.pessoaId,
      categoria: "estilo_de_vida",
      origem: "titular",
      texto: "Joga beach tennis aos sábados e trabalha de casa",
    });
    await expect(
      c.clientes.complementacao.preferencia.registrar({
        pessoaId: r.pessoaId,
        categoria: "estilo_de_vida",
        origem: "titular",
        texto: "Católico praticante",
      }),
    ).rejects.toThrow("Dado sensível");

    const p = await c.clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    const a = p.apoioVenda!;
    expect(a.preferencias.map((x) => x.categoria).sort()).toEqual(["estilo_de_vida", "imovel"]);
    expect(a.preferencias[0]!.registradaPor).toBe("corretor-1");
    expect(a.relacionamento.interacoes).toEqual([{ tipo: "visita", rotulo: "Visita", quantidade: 1 }]);
    expect(a.relacionamento.diasSemContato).toBe(127);
    expect(a.proximosPassos.join(" ")).toContain("Visitou sem proposta");
    expect(a.proximosPassos.join(" ")).toContain("Sem consentimento de marketing");
    expect(p.bairrosReferencia).toEqual([
      expect.objectContaining({ informado: "Jd. Europa", nome: "Jardim Europa", fonte: "IBGE/Censo 2022" }),
    ]);
    expect(referenciaBairro).toHaveBeenCalledWith("Jd. Europa", "Tangará da Serra", "MT");
    expect(consultarCnpj).not.toHaveBeenCalled(); // pessoa física sem CNPJ informado: nada é consultado
    expect(p.cnpjsConsultados).toBe(0);

    const id = a.preferencias.find((x) => x.categoria === "imovel")!.id;
    await c.clientes.complementacao.preferencia.remover({ pessoaId: r.pessoaId, preferenciaId: id });
    const depois = await c.clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(depois.apoioVenda!.preferencias.map((x) => x.categoria)).toEqual(["estilo_de_vida"]);
    await expect(
      c.clientes.complementacao.preferencia.remover({ pessoaId: r.pessoaId, preferenciaId: randomUUID() }),
    ).rejects.toThrow("não encontrada");
  });

  it("bloqueia preferência quando o titular recusou atendimento e isola tenant e permissão", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    const nova = {
      pessoaId: r.pessoaId,
      categoria: "contato" as const,
      origem: "titular" as const,
      texto: "Prefere WhatsApp à noite",
    };
    await expect(caller(["pessoas.ler"]).clientes.complementacao.preferencia.registrar(nova)).rejects.toThrow(
      "pessoas.ver_dados_completos",
    );
    await expect(caller(["*"], randomUUID()).clientes.complementacao.preferencia.registrar(nova)).rejects.toThrow(
      "Pessoa não encontrada",
    );
    await m.servico.registrarConsentimento(
      tenant,
      { empresaId, sistema: "crm_casanova", idExterno: "c-01" },
      { finalidade: "atendimento", situacao: "revogado", canal: "whatsapp" },
      "teste",
    );
    await expect(caller().clientes.complementacao.preferencia.registrar(nova)).rejects.toThrow("recusou atendimento");
    const p = await caller().clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(p.apoioVenda!.proximosPassos[0]).toContain("não faça contato ativo");
  });

  it("consulta só o CNPJ que a própria pessoa jurídica informou, sem sócios", async () => {
    const { m, tenant, caller, consultarCnpj } = montar();
    consultarCnpj.mockResolvedValueOnce({
      cnpj: "11222333000181",
      razaoSocial: "AGROINDUSTRIAL TANGARA LTDA",
      nomeFantasia: null,
      situacao: "ATIVA",
      abertura: "2010-01-01",
      atividade: "Comércio varejista",
      porte: "MICRO EMPRESA",
      municipio: "TANGARA DA SERRA",
      uf: "MT",
      fonte: "Receita Federal · CNPJ (BrasilAPI)",
      url: "https://brasilapi.com.br",
    } as never);
    const r = await m.servico.identificar(
      tenant,
      { ...entrada, idExterno: "pj-1", nome: "Agroindustrial Tangará Ltda", documento: "11.222.333/0001-81" },
      "teste",
    );
    const p = await caller().clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(consultarCnpj).toHaveBeenCalledWith("11222333000181");
    expect(p.empresasPublicas[0]?.razaoSocial).toBe("AGROINDUSTRIAL TANGARA LTDA");
    expect(JSON.stringify(p.empresasPublicas)).not.toMatch(/socio|qsa/i);
  });

  it("ignora eventos que não são preferência e preferências apagadas", () => {
    const base = {
      id: randomUUID(),
      tenantId: randomUUID(),
      registroId: randomUUID(),
      empresaId,
      tipo: "atendimento" as const,
      ocorridoEm: "2026-11-01T10:00:00Z",
      valorCentavos: null,
      chave: null,
      recebidoEm: "2026-11-01T10:00:00Z",
    };
    expect(
      lerPreferencias([
        { ...base, canal: "whatsapp", referencia: null, resumo: "conversa" },
        { ...base, canal: "preferencia_declarada", referencia: "preferencia|imovel|titular|x", resumo: null },
        { ...base, canal: "preferencia_declarada", referencia: "preferencia|renda|titular|x", resumo: "R$ 10 mil" },
      ]),
    ).toEqual([]);
    expect(
      montarApoioVenda({ registros: [], eventos: [], vinculos: [], consentimentos: [], agora: new Date() })
        .relacionamento.interacoes,
    ).toEqual([]);
  });
});

describe("barreiras de revisão do apoio à venda", () => {
  it("não deixa permissão de leitura gravar ou retirar preferências", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    const c = caller(["pessoas.ler", "pessoas.ver_dados_completos"]);
    await expect(
      c.clientes.complementacao.preferencia.registrar({
        pessoaId: r.pessoaId,
        categoria: "imovel",
        origem: "titular",
        texto: "Casa térrea com jardim",
      }),
    ).rejects.toThrow("pessoas.gravar");
    await expect(
      c.clientes.complementacao.preferencia.remover({ pessoaId: r.pessoaId, preferenciaId: randomUUID() }),
    ).rejects.toThrow("pessoas.gravar");
  });
  it("recusa atendimento numa empresa não é substituída por concessão de outra", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    const outra = { ...entrada, empresaId: randomUUID(), idExterno: "outro" };
    await m.servico.identificar(tenant, outra, "teste");
    await m.servico.registrarConsentimento(
      tenant,
      { empresaId, sistema: entrada.sistema, idExterno: entrada.idExterno },
      { finalidade: "atendimento", situacao: "negado", canal: "presencial" },
      "teste",
    );
    await m.servico.registrarConsentimento(
      tenant,
      { empresaId: outra.empresaId, sistema: outra.sistema, idExterno: outra.idExterno },
      { finalidade: "atendimento", situacao: "concedido", canal: "presencial" },
      "teste",
    );
    const p = await caller().clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(p.apoioVenda!.consentimentos.atendimento).toBe("negado");
    await expect(
      caller().clientes.complementacao.preferencia.registrar({
        pessoaId: r.pessoaId,
        categoria: "imovel",
        origem: "titular",
        texto: "Casa com jardim",
      }),
    ).rejects.toThrow("recusou atendimento");
  });
  it("negativa não gera recomendações contraditórias de visita e retomada", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    await m.servico.rastrear(tenant, {
      registro: { empresaId, sistema: entrada.sistema, idExterno: entrada.idExterno },
      tipo: "visita",
      ocorridoEm: "2026-07-01T12:00:00Z",
      canal: "whatsapp",
    });
    await m.servico.registrarConsentimento(
      tenant,
      { empresaId, sistema: entrada.sistema, idExterno: entrada.idExterno },
      { finalidade: "atendimento", situacao: "negado", canal: "presencial" },
      "teste",
    );
    const p = await caller().clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(p.apoioVenda!.proximosPassos).toHaveLength(1);
    expect(p.apoioVenda!.proximosPassos[0]).toContain("não faça contato ativo");
  });
});

describe("limites e contexto das preferências", () => {
  it("limite de 60 resiste a duas gravações concorrentes", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    const c = caller();
    const nova = {
      pessoaId: r.pessoaId,
      empresaId,
      categoria: "imovel" as const,
      origem: "titular" as const,
      texto: "Prefere quintal",
    };
    for (let i = 0; i < 59; i++) await c.clientes.complementacao.preferencia.registrar(nova);
    const resultados = await Promise.allSettled([
      c.clientes.complementacao.preferencia.registrar(nova),
      c.clientes.complementacao.preferencia.registrar(nova),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await c.clientes.complementacao.perfil({ pessoaId: r.pessoaId })).apoioVenda!.preferencias).toHaveLength(
      60,
    );
  });
  it("empresa deve estar vinculada à pessoa e ser explícita quando houver duas", async () => {
    const { m, tenant, caller } = montar();
    const r = await m.servico.identificar(tenant, entrada, "teste");
    const c = caller();
    const nova = {
      pessoaId: r.pessoaId,
      categoria: "imovel" as const,
      origem: "titular" as const,
      texto: "Prefere quintal",
    };
    await expect(c.clientes.complementacao.preferencia.registrar({ ...nova, empresaId: randomUUID() })).rejects.toThrow(
      "Empresa sem cadastro",
    );
    await m.servico.identificar(tenant, { ...entrada, empresaId: randomUUID(), idExterno: "segunda" }, "teste");
    await expect(c.clientes.complementacao.preferencia.registrar(nova)).rejects.toThrow("Selecione a empresa");
    await c.clientes.complementacao.preferencia.registrar({ ...nova, empresaId });
    const p = await c.clientes.complementacao.perfil({ pessoaId: r.pessoaId });
    expect(p.apoioVenda!.preferencias[0]!.empresaId).toBe(empresaId);
  });
});

it("anotar preferência não simula nova interação nem aumenta scores", async () => {
  const { m, tenant, caller } = montar();
  const r = await m.servico.identificar(tenant, entrada, "teste");
  const c = caller();
  const antes = await c.clientes.perfil({ pessoaId: r.pessoaId });
  const complemento = await c.clientes.complementacao.perfil({ pessoaId: r.pessoaId });
  expect(complemento.apoioVenda!.relacionamento.primeiroContato).toBeNull();
  await c.clientes.complementacao.preferencia.registrar({
    pessoaId: r.pessoaId,
    empresaId,
    categoria: "imovel",
    origem: "titular",
    texto: "Prefere quintal",
  });
  const depois = await c.clientes.perfil({ pessoaId: r.pessoaId });
  expect(depois.scores).toEqual(antes.scores);
});
