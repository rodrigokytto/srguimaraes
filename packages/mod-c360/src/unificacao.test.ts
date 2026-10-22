import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import type { RegistroFonte } from "./dominio.ts";
import { cpfFicticio } from "./exemplo.ts";
import { calcularChaves } from "./normalizacao.ts";
import { C360Memoria } from "./repositorio.ts";
import type { EmpresaGrupo } from "./scores.ts";
import { type EntradaRegistro, ServicoC360 } from "./servico.ts";
import { agrupar, decidirPar, julgarAutomaticamente } from "./unificacao.ts";

faker.seed(360);
const T = "00000000-0000-4000-8000-0000000000a1";
const IMOB = "00000000-0000-4000-8000-0000000000e1";
const OTICA = "00000000-0000-4000-8000-0000000000e2";
const CONS = "00000000-0000-4000-8000-0000000000e3";
const EMPRESAS: EmpresaGrupo[] = [
  { id: IMOB, nome: "Imobiliária", tipo: "imobiliaria" },
  { id: OTICA, nome: "Ótica", tipo: "otica" },
  { id: CONS, nome: "Construtora", tipo: "construtora" },
];

let seq = 0;
const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const telefone = () => `(65) 99${faker.string.numeric(3)}-${faker.string.numeric(4)}`;
const cpf = () => cpfFicticio(faker.string.numeric({ length: 9, allowLeadingZeros: false }));

function reg(dados: Partial<RegistroFonte> & { nome: string }, pessoaId: string | null = null): RegistroFonte {
  const base = {
    nome: dados.nome,
    documento: dados.documento ?? null,
    nascimento: dados.nascimento ?? null,
    emails: dados.emails ?? [],
    telefones: dados.telefones ?? [],
    endereco: dados.endereco ?? null,
  };
  return {
    id: dados.id ?? id(),
    empresaId: dados.empresaId ?? IMOB,
    sistema: "teste",
    idExterno: faker.string.alphanumeric(8),
    tipoFonte: dados.tipoFonte ?? "importacao",
    ...base,
    chaves: calcularChaves(base),
    pessoaId,
    recebidoEm: "2026-01-01T00:00:00.000Z",
    atualizadoEm: dados.atualizadoEm ?? "2026-01-01T00:00:00.000Z",
  };
}

describe("regras de decisão", () => {
  it("documento igual une; documentos diferentes e PF × PJ impedem", () => {
    const doc = cpf();
    expect(decidirPar(reg({ nome: "A", documento: doc }), reg({ nome: "B", documento: doc }))?.decisao).toBe("mesma");
    expect(decidirPar(reg({ nome: "A", documento: cpf() }), reg({ nome: "A", documento: cpf() }))?.decisao).toBe(
      "nao_e",
    );
    expect(
      decidirPar(reg({ nome: "A", documento: cpf() }), reg({ nome: "A", documento: "11.222.333/0001-81" }))?.motivo,
    ).toBe("Pessoa física e pessoa jurídica");
  });
  it("e-mail descartável não une; e-mail forte une", () => {
    const nome = faker.person.fullName();
    const a = reg({ nome, emails: ["x@mailinator.com"] });
    const b = reg({ nome: faker.person.fullName(), emails: ["x@mailinator.com"] });
    expect(decidirPar(a, b)?.decisao).not.toBe("mesma");
    const email = faker.internet.email({ provider: "exemplo.com.br" });
    expect(decidirPar(reg({ nome, emails: [email] }), reg({ nome: "Outro Nome", emails: [email] }))?.motivo).toBe(
      "Mesmo e-mail",
    );
  });
  it("telefone e primeiro nome geram candidato para confirmação", () => {
    const tel = telefone();
    expect(
      decidirPar(
        reg({ nome: "Luiz Teste", telefones: [tel] }),
        reg({ nome: "Luis Exemplo", telefones: [tel.replace("(65) 9", "65 ")] }),
      )?.motivo,
    ).toBe("Mesmo telefone e primeiro nome: confirmar identidade com revisão humana");
    expect(
      decidirPar(reg({ nome: "Maria Teste", telefones: [tel] }), reg({ nome: "José Teste", telefones: [tel] }))
        ?.decisao,
    ).not.toBe("mesma");
  });
  it("nome, CEP ou nascimento são evidências para revisão humana", () => {
    const nome = faker.person.fullName();
    const cinza = decidirPar(
      reg({ nome, endereco: "Rua A, 10, 78000-100" }),
      reg({ nome, endereco: "Rua B, 99, 78000-100" }),
    );
    expect(cinza?.decisao).toBe("incerto");
    expect(cinza?.origem).toBe("modelo");
    const forte = decidirPar(reg({ nome, nascimento: "1990-01-02" }), reg({ nome, nascimento: "1990-01-02" }));
    expect(forte).toMatchObject({ decisao: "incerto", origem: "modelo" });
  });
});

describe("agrupamento", () => {
  it("nao_e impede a união transitiva e vira conflito", () => {
    const email = faker.internet.email({ provider: "exemplo.com.br" });
    const a = reg({ nome: "Ana Teste", documento: cpf(), emails: [email] });
    const b = reg({ nome: "Ana Teste", documento: cpf(), emails: [email] });
    const agora = "2026-02-01T00:00:00.000Z";
    const julg = julgarAutomaticamente([a, b], [], id, agora);
    const r = agrupar({ registros: [a, b], julgamentos: julg, pessoas: [], gerarId: id, agora, autor: "teste" });
    expect(new Set(r.atribuicoes.values()).size).toBe(2);
    // Um terceiro sem documento com o mesmo e-mail liga só a um dos lados, nunca aos dois.
    const c = reg({ nome: "Ana Teste", emails: [email] });
    const julg2 = julgarAutomaticamente([a, b, c], julg, id, agora);
    const r2 = agrupar({
      registros: [a, b, c],
      julgamentos: [...julg, ...julg2],
      pessoas: [],
      gerarId: id,
      agora,
      autor: "teste",
    });
    expect(r2.atribuicoes.get(a.id)).not.toBe(r2.atribuicoes.get(b.id));
    expect(r2.conflitos.length).toBe(1);
  });
});

function servico() {
  let agora = new Date("2026-10-21T12:00:00Z");
  const s = new ServicoC360({
    repositorio: new C360Memoria(),
    empresas: async () => EMPRESAS,
    agora: () => agora,
  });
  return { s, avancar: (h: number) => (agora = new Date(agora.getTime() + h * 3_600_000)) };
}
const recibo = { versaoTexto: "v1", texto: "Texto de consentimento de teste, fictício.", origem: "teste" };

describe("serviço de unificação", () => {
  it("IDs estáveis: o grupo herda o id com mais registros e o id antigo nunca volta", async () => {
    const { s, avancar } = servico();
    const doc = cpf();
    const email = faker.internet.email({ provider: "exemplo.com.br" });
    const entradas: EntradaRegistro[] = [
      { empresaId: IMOB, sistema: "crm", idExterno: "1", tipoFonte: "contrato", nome: "Pessoa Um", documento: doc },
      { empresaId: OTICA, sistema: "pdv", idExterno: "2", tipoFonte: "venda", nome: "Pessoa Um", documento: doc },
      { empresaId: IMOB, sistema: "site", idExterno: "3", tipoFonte: "lead_site", nome: "P. Um", emails: [email] },
    ];
    await s.importar(T, "t", entradas);
    await s.unificar(T, "t");
    const antes = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    const pessoasAntes = new Set(antes.map((r) => r.pessoaId));
    expect(pessoasAntes.size).toBe(2);
    const principal = antes.find((r) => r.idExterno === "1")?.pessoaId as string;
    const lead = antes.find((r) => r.idExterno === "3")?.pessoaId as string;
    // O lead passa a ter o mesmo e-mail no cadastro do CRM: une, e quem tem mais registros fica com o id.
    avancar(1);
    await s.importar(T, "t", [{ ...entradas[0], emails: [email] } as EntradaRegistro]);
    const r = await s.unificar(T, "t");
    expect(r.unioes).toBe(1);
    const depois = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    expect(new Set(depois.map((x) => x.pessoaId))).toEqual(new Set([principal]));
    const antiga = await s.repo.transacao(T, (tx) => tx.obterPessoa(lead));
    expect(antiga).toMatchObject({ status: "unificada", unificadaEm: principal });
    const perfilAntigo = await s.perfil(T, lead, { podeVer: true });
    expect(perfilAntigo?.redirecionar).toBe(principal);
  });

  it("desfazer separa, reatribui linha do tempo e consentimentos e não deixa unir de novo", async () => {
    const { s, avancar } = servico();
    const email = faker.internet.email({ provider: "exemplo.com.br" });
    await s.importar(T, "t", [
      {
        empresaId: IMOB,
        sistema: "crm",
        idExterno: "A",
        tipoFonte: "contrato",
        nome: "Joana Teste",
        documento: cpf(),
        emails: [email],
        telefones: [telefone()],
        consentimentos: [{ finalidade: "compartilhamento_grupo", canal: "whatsapp", status: "concedido", recibo }],
      },
      {
        empresaId: OTICA,
        sistema: "pdv",
        idExterno: "B",
        tipoFonte: "venda",
        nome: "Joana Exemplo",
        emails: [email],
        consentimentos: [{ finalidade: "marketing_proprio", canal: "sms", status: "concedido", recibo }],
      },
    ]);
    await s.registrarEvento(T, "t", {
      contrato: "track",
      empresaId: OTICA,
      sistema: "pdv",
      idExterno: "B",
      tipo: "otica.venda",
      titulo: "Compra",
      valorCentavos: 10000,
    });
    await s.unificar(T, "t");
    const [a] = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    const pessoa = a?.pessoaId as string;
    const perfil = await s.perfil(T, pessoa, { podeVer: true });
    if (perfil?.status !== "ativa") throw new Error("perfil");
    expect(perfil.linhaDoTempo.itens).toHaveLength(1);
    expect(perfil.consentimentos.map((c) => c.empresa).sort()).toEqual(["Imobiliária", "Ótica"]);
    // Consentimento não é herdado: o compartilhamento dado na imobiliária não aparece na ótica.
    expect(perfil.consentimentos.find((c) => c.empresa === "Ótica")?.finalidade).toBe("marketing_proprio");

    const unir = (await s.repo.transacao(T, (tx) => tx.eventosUnificacaoDaPessoa(pessoa))).find(
      (e) => e.tipo === "unir",
    );
    expect(unir).toBeUndefined(); // os dois chegaram juntos: não houve união de pessoas existentes
    // Força o caso de união: separa à mão, depois une pela revisão humana e desfaz.
    const regs = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    const [r1, r2] = regs as [RegistroFonte, RegistroFonte];
    avancar(1);
    await s.julgar(T, "revisor", {
      registroA: r1.id,
      registroB: r2.id,
      decisao: "nao_e",
      motivo: "Pessoas diferentes",
    });
    const separadas = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    expect(new Set(separadas.map((r) => r.pessoaId)).size).toBe(2);
    avancar(1);
    await s.julgar(T, "revisor", {
      registroA: r1.id,
      registroB: r2.id,
      decisao: "mesma",
      motivo: "Confirmado por telefone",
    });
    const juntas = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    expect(new Set(juntas.map((r) => r.pessoaId)).size).toBe(1);
    const dona = juntas[0]?.pessoaId as string;
    const ev = (await s.repo.transacao(T, (tx) => tx.eventosUnificacaoDaPessoa(dona))).find(
      (e) => e.tipo === "unir" && e.pessoaId === dona,
    );
    expect(ev?.julgamentos.length).toBeGreaterThan(0);
    avancar(1);
    await s.desfazer(T, "revisor", ev?.id as string, "União por engano");
    const fim = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    expect(new Set(fim.map((r) => r.pessoaId)).size).toBe(2);
    const daOtica = fim.find((r) => r.empresaId === OTICA) as RegistroFonte;
    const perfilOtica = await s.perfil(T, daOtica.pessoaId as string, { podeVer: true });
    if (perfilOtica?.status !== "ativa") throw new Error("perfil");
    // A compra e o consentimento seguiram o registro da ótica.
    expect(perfilOtica.linhaDoTempo.itens.map((i) => i.titulo)).toEqual(["Compra"]);
    expect(perfilOtica.consentimentos.map((c) => c.finalidade)).toEqual(["marketing_proprio"]);
    // Rodar de novo não une outra vez (o e-mail continua igual).
    avancar(1);
    await s.unificar(T, "t");
    expect(new Set((await s.repo.transacao(T, (tx) => tx.listarRegistros())).map((r) => r.pessoaId)).size).toBe(2);
    await expect(s.desfazer(T, "revisor", ev?.id as string, "De novo")).rejects.toThrow(/já foi desfeita/);
  });

  it("consentimento: o mais restritivo vence na mesma empresa/finalidade/canal", async () => {
    const { s, avancar } = servico();
    const doc = cpf();
    await s.importar(T, "t", [
      {
        empresaId: OTICA,
        sistema: "pdv-centro",
        idExterno: "1",
        tipoFonte: "venda",
        nome: "Cliente Teste",
        documento: doc,
        consentimentos: [{ finalidade: "marketing_proprio", canal: "whatsapp", status: "concedido", recibo }],
      },
    ]);
    avancar(1);
    await s.importar(T, "t", [
      {
        empresaId: OTICA,
        sistema: "pdv-shopping",
        idExterno: "9",
        tipoFonte: "venda",
        nome: "Cliente Teste",
        documento: doc,
        consentimentos: [{ finalidade: "marketing_proprio", canal: "whatsapp", status: "revogado", recibo }],
      },
    ]);
    avancar(1);
    // Concessão mais nova no primeiro registro não apaga a revogação do segundo.
    const [primeiro] = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    await s.registrarConsentimento(T, "t", primeiro?.id as string, {
      finalidade: "marketing_proprio",
      canal: "whatsapp",
      status: "concedido",
      recibo,
    });
    await s.unificar(T, "t");
    const pessoa = (await s.repo.transacao(T, (tx) => tx.listarRegistros()))[0]?.pessoaId as string;
    const p = await s.perfil(T, pessoa, { podeVer: false });
    if (p?.status !== "ativa") throw new Error("perfil");
    expect(p.consentimentos).toHaveLength(1);
    expect(p.consentimentos[0]).toMatchObject({ status: "revogado", conflito: true });
  });

  it("recusa receita oftalmológica em qualquer porta de entrada", async () => {
    const { s } = servico();
    await expect(
      s.registrarEvento(T, "t", {
        contrato: "track",
        empresaId: OTICA,
        sistema: "pdv",
        idExterno: "1",
        tipo: "otica.receita_gravada",
        titulo: "Receita",
      }),
    ).rejects.toThrow(/Receita/);
    await expect(
      s.registrarEvento(T, "t", {
        contrato: "track",
        empresaId: OTICA,
        sistema: "pdv",
        idExterno: "1",
        tipo: "otica.venda",
        titulo: "Venda",
        propriedades: { itens: [{ olho_direito: { esferico: 1 } }] },
      }),
    ).rejects.toThrow(/Receita/);
  });

  it("alias liga o visitante anônimo ao cadastro e a navegação entra na linha do tempo", async () => {
    const { s } = servico();
    await s.importar(T, "t", [
      { empresaId: IMOB, sistema: "site", idExterno: "lead-1", tipoFonte: "lead_site", nome: "Visitante Teste" },
    ]);
    await s.registrarEvento(T, "t", {
      contrato: "track",
      empresaId: IMOB,
      sistema: "site",
      idExterno: "anon-1",
      tipo: "site.pagina",
      titulo: "Viu um imóvel",
    });
    await s.registrarEvento(T, "t", {
      contrato: "alias",
      empresaId: IMOB,
      sistema: "site",
      anonimoId: "anon-1",
      idExterno: "lead-1",
    });
    await s.unificar(T, "t");
    const regs = await s.repo.transacao(T, (tx) => tx.listarRegistros());
    expect(new Set(regs.map((r) => r.pessoaId)).size).toBe(1);
    const p = await s.perfil(T, regs[0]?.pessoaId as string, { podeVer: true });
    if (p?.status !== "ativa") throw new Error("perfil");
    expect(p.linhaDoTempo.itens.map((i) => i.contrato).sort()).toEqual(["alias", "track"]);
  });

  it("scores e próximas ações têm sempre 3 motivos; oferta do grupo só com consentimento", async () => {
    const { s } = servico();
    const doc = cpf();
    await s.importar(T, "t", [
      {
        empresaId: OTICA,
        sistema: "pdv",
        idExterno: "1",
        tipoFonte: "venda",
        nome: "Cliente Score",
        documento: doc,
        consentimentos: [
          { finalidade: "marketing_proprio", canal: "whatsapp", status: "concedido", recibo },
          { finalidade: "compartilhamento_grupo", canal: "whatsapp", status: "concedido", recibo },
        ],
      },
    ]);
    await s.registrarEvento(T, "t", {
      contrato: "track",
      empresaId: OTICA,
      sistema: "pdv",
      idExterno: "1",
      tipo: "otica.venda",
      titulo: "Compra",
      valorCentavos: 50000,
      em: "2025-09-01T12:00:00Z",
    });
    await s.unificar(T, "t");
    await s.recalcularScores(T);
    const pessoa = (await s.repo.transacao(T, (tx) => tx.listarRegistros()))[0]?.pessoaId as string;
    const p = await s.perfil(T, pessoa, { podeVer: false });
    if (p?.status !== "ativa") throw new Error("perfil");
    for (const sc of [...p.scores, ...p.proximasAcoes]) expect(sc.motivos).toHaveLength(3);
    expect(p.proximasAcoes.map((a) => a.tipo)).toEqual(
      expect.arrayContaining(["acao:completar_cadastro", `acao:recompra:${OTICA}`, `acao:oferta_grupo:${IMOB}`]),
    );
  });
});

it("telefone e nome semelhantes geram candidato para revisão, sem provar identidade", () => {
  const tel = telefone();
  expect(
    decidirPar(reg({ nome: "Ana Teste", telefones: [tel] }), reg({ nome: "Ana Teste", telefones: [tel] }))?.decisao,
  ).toBe("incerto");
});

it("recusa lote e evento de empresa fora do catálogo do tenant antes de gravar", async () => {
  const { s } = servico();
  const outra = "00000000-0000-4000-8000-0000000000ff";
  await expect(
    s.importar(T, "teste", [
      { empresaId: IMOB, sistema: "cadastro", idExterno: "permitido", tipoFonte: "importacao", nome: "Teste Local" },
      { empresaId: outra, sistema: "cadastro", idExterno: "fora", tipoFonte: "importacao", nome: "Teste Local" },
    ]),
  ).rejects.toThrow("Empresa não disponível");
  await expect(
    s.registrarEvento(T, "teste", {
      contrato: "track",
      empresaId: outra,
      sistema: "site",
      idExterno: "fora",
      tipo: "pagina",
      titulo: "Evento fictício",
    }),
  ).rejects.toThrow("Empresa não disponível");
  expect(await s.repo.transacao(T, (tx) => tx.listarRegistros())).toHaveLength(0);
});
