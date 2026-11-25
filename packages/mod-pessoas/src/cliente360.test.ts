import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { type EntradaRegistro, ServicoCliente360 } from "./cliente360.ts";
import { cpfFicticio } from "./exemplo.ts";

const T = "00000000-0000-4000-8000-0000000000a1";
const T2 = "00000000-0000-4000-8000-0000000000a2";
const OT = "00000000-0000-4000-8000-00000000e001";
const IM = "00000000-0000-4000-8000-00000000e002";
const CO = "00000000-0000-4000-8000-00000000e003";
const EMP = {
  otica: { empresaId: OT, empresaTipo: "otica", empresaNome: "Ótica Centro" },
  imobiliaria: { empresaId: IM, empresaTipo: "imobiliaria", empresaNome: "Imobiliária" },
  construtora: { empresaId: CO, empresaTipo: "construtora", empresaNome: "Construtora" },
} as const;

function montar() {
  let relogio = new Date("2026-10-21T12:00:00.000Z").getTime();
  const servico = new ServicoCliente360({
    armazem: new ArmazemPessoasMemoria(),
    agora: () => {
      relogio += 1000;
      return new Date(relogio);
    },
  });
  const cadastro = (
    empresa: keyof typeof EMP,
    idExterno: string,
    dados: Partial<EntradaRegistro> & { nome: string },
    tenant = T,
  ) => servico.identificar(tenant, { ...EMP[empresa], sistema: "teste", idExterno, ...dados }, "usuario-teste");
  const evento = (
    empresa: keyof typeof EMP,
    idExterno: string,
    tipo: string,
    ocorridoEm: string,
    valorCentavos?: number,
  ) =>
    servico.rastrear(T, {
      registro: { empresaId: EMP[empresa].empresaId, sistema: "teste", idExterno },
      tipo: tipo as never,
      ocorridoEm,
      valorCentavos,
    });
  return { servico, cadastro, evento };
}

describe("Cliente 360: unificação", () => {
  it("mesmo CPF em duas empresas vira uma pessoa só, com origem de cada campo", async () => {
    const { servico, cadastro } = montar();
    const cpf = cpfFicticio("401203305");
    const a = await cadastro("otica", "1", { nome: "Mariana Alves Ribeiro", documento: cpf, nascimento: "1988-04-12" });
    const b = await cadastro("imobiliaria", "9", { nome: "MARIANA A. RIBEIRO", documento: cpf });
    expect(b.pessoaId).toBe(a.pessoaId);
    const p = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    expect(p.cadastros).toHaveLength(2);
    expect(p.pessoa.campos.nome).toMatchObject({
      valor: "Mariana Alves Ribeiro",
      empresaId: OT,
      regra: "cadastro_com_documento",
    });
    expect(p.historico[0]).toMatchObject({ tipo: "unir", motivo: "Mesmo CPF válido", podeDesfazer: true });
    expect(p.historico[0]?.autor).toBe("regra:sistema");
  });

  it("Thiago/Tiago no mesmo endereço ficam separados e entram na fila de revisão", async () => {
    const { servico, cadastro } = montar();
    const end = { logradouro: "R. das Flores", numero: "120", complemento: "Qd 3 Lt 4", cep: "78300100" };
    const a = await cadastro("otica", "2", { nome: "Thiago Souza Lima", endereco: end });
    const b = await cadastro("construtora", "15", {
      nome: "Tiago Sousa Lima",
      endereco: { ...end, logradouro: "Rua das Flores" },
    });
    expect(b.pessoaId).not.toBe(a.pessoaId);
    const fila = await servico.conflitos(T, { completo: false });
    expect(fila).toHaveLength(1);
    expect(fila[0]!.pontuacao).toBeCloseTo(0.952, 2);
    // Humano decide "é a mesma": une, e a fila esvazia.
    const r = await servico.julgar(T, fila[0]!.a.id, fila[0]!.b.id, "mesma", "u1", "Confirmado por telefone");
    expect(r.eventos.map((e) => e.tipo)).toContain("pessoas.pessoa.unificada");
    expect(await servico.conflitos(T, { completo: false })).toHaveLength(0);
    expect(await servico.resolverPessoa(T, b.pessoaId)).toBe(await servico.resolverPessoa(T, a.pessoaId));
  });

  it("'não é a mesma pessoa' impede a união mesmo que surja nova evidência automática", async () => {
    const { servico, cadastro } = montar();
    const a = await cadastro("otica", "3", { nome: "Ana Lima", emails: ["familia.lima@exemplo.com"] });
    const b = await cadastro("otica", "4", { nome: "Ana Lima" });
    await servico.julgar(T, a.registroId, b.registroId, "nao_e", "u1", "Mãe e filha");
    // O cadastro B volta com o mesmo e-mail: a regra diria "mesma", mas o humano já decidiu.
    const b2 = await cadastro("otica", "4", { nome: "Ana Lima", emails: ["familia.lima@exemplo.com"] });
    expect(b2.pessoaId).not.toBe(a.pessoaId);
    // E um terceiro cadastro ligado aos dois não consegue juntá-los.
    const c = await cadastro("imobiliaria", "5", { nome: "Ana Lima", emails: ["familia.lima@exemplo.com"] });
    const pessoas = new Set([a.pessoaId, b2.pessoaId, c.pessoaId].map(String));
    expect(pessoas.size).toBeGreaterThanOrEqual(2);
    const pa = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    expect(pa.cadastros.map((x) => x.id)).not.toContain(b.registroId);
  });

  it("separar (desfazer união) reatribui linha do tempo, vínculos e consentimentos com histórico; desfazer de novo reúne", async () => {
    const { servico, cadastro, evento } = montar();
    const cpf = cpfFicticio("555666777");
    const a = await cadastro("otica", "10", {
      nome: "Carlos Pereira",
      documento: cpf,
      vinculos: ["cliente_otica"],
      consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "loja" }],
    });
    const b = await cadastro("imobiliaria", "11", {
      nome: "Carlos Pereira",
      documento: cpf,
      vinculos: ["locatario"],
      consentimentos: [{ finalidade: "marketing_proprio", situacao: "negado", canal: "site" }],
    });
    await evento("imobiliaria", "11", "visita", "2026-10-01T10:00:00Z");
    await evento("imobiliaria", "11", "proposta", "2026-10-05T10:00:00Z", 30_000_000);
    expect(b.pessoaId).toBe(a.pessoaId);
    const antes = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    expect(antes.linhaDoTempo).toHaveLength(4);

    const sep = await servico.separar(T, a.pessoaId, [b.registroId], "u1", "Homônimo: CPF digitado errado");
    const novo = sep.eventos.find((e) => e.tipo === "pessoas.pessoa.criada")!.dados.pessoaId as string;
    expect(novo).not.toBe(a.pessoaId);
    const pa = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    const pb = await servico.perfil(T, novo, { completo: true, autor: "u" });
    expect(pa.linhaDoTempo.map((e) => e.tipo)).toEqual(["cadastro"]);
    expect(pb.linhaDoTempo.map((e) => e.tipo).sort()).toEqual(["cadastro", "proposta", "visita"]);
    expect(pa.vinculos.map((v) => v.papel)).toEqual(["cliente_otica"]);
    expect(pb.vinculos.map((v) => v.papel)).toEqual(["locatario"]);
    expect(pa.consentimentos.map((c) => c.situacao)).toEqual(["concedido"]);
    expect(pb.consentimentos.map((c) => c.situacao)).toEqual(["negado"]);
    const sepHist = pb.historico.find((h) => h.tipo === "separar")!;
    expect(sepHist).toMatchObject({
      pessoaOrigem: a.pessoaId,
      contagens: { eventos: 3, vinculos: 1, consentimentos: 1 },
    });
    // Documento divergente não, igual: o mesmo CPF continua nas duas, mas o "não é" humano segura.
    const de = await servico.desfazer(T, sepHist.id, "u1", "Era a mesma pessoa");
    expect(de.eventos.map((e) => e.tipo)).toContain("pessoas.pessoa.unificada");
    const junto = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    expect(junto.linhaDoTempo).toHaveLength(4);
    // O id separado nunca é reaproveitado: vira redirecionamento para a pessoa original.
    expect(await servico.resolverPessoa(T, novo)).toBe(a.pessoaId);
    await expect(servico.desfazer(T, sepHist.id, "u1", "de novo")).rejects.toThrow("já foi desfeita");
  });

  it("desfazer uma união automática separa de novo com id novo", async () => {
    const { servico, cadastro } = montar();
    const a = await cadastro("otica", "20", { nome: "Bruno Costa", emails: ["bruno.c@exemplo.com"] });
    const b = await cadastro("construtora", "21", { nome: "Bruno Costa", emails: ["bruno.c@exemplo.com"] });
    expect(b.pessoaId).toBe(a.pessoaId);
    const p = await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" });
    const uniao = p.historico.find((h) => h.tipo === "unir")!;
    const r = await servico.desfazer(T, uniao.id, "u1", "E-mail compartilhado");
    const ids = new Set(
      [await servico.resolverPessoa(T, a.pessoaId), (await servico.listar(T, "Bruno Costa")).map((x) => x.id)].flat(),
    );
    expect(ids.size).toBe(2);
    expect(r.eventos.map((e) => e.tipo)).toContain("pessoas.pessoa.separada");
  });

  it("telefone com e sem 9º dígito e Luiz/Luis unem; e-mail descartável não une", async () => {
    const { servico, cadastro } = montar();
    const a = await cadastro("construtora", "40", { nome: "Luiz Henrique Batista", telefones: ["(65) 90000-0001"] });
    const b = await cadastro("otica", "41", { nome: "Luis Henrique Batista", telefones: ["65 9933-5005"] });
    expect(b.pessoaId).toBe(a.pessoaId);
    const c = await cadastro("otica", "42", { nome: faker.person.fullName(), emails: ["x@mailinator.com"] });
    const d = await cadastro("imobiliaria", "43", { nome: faker.person.fullName(), emails: ["x@mailinator.com"] });
    expect(c.pessoaId).not.toBe(d.pessoaId);
    const pc = await servico.perfil(T, c.pessoaId, { completo: true, autor: "u" });
    expect(pc.identidades[0]).toMatchObject({ tipo: "email", forca: "fraca", descartavel: true });
  });
});

describe("Cliente 360: consentimento, LGPD e isolamento", () => {
  it("revogar vale só na empresa escolhida (nunca herdado)", async () => {
    const { servico, cadastro } = montar();
    const cpf = cpfFicticio("222333444");
    const c = [{ finalidade: "marketing_proprio" as const, situacao: "concedido" as const, canal: "loja" }];
    const a = await cadastro("otica", "50", { nome: "Paula Mendes", documento: cpf, consentimentos: c });
    await cadastro("imobiliaria", "51", { nome: "Paula Mendes", documento: cpf, consentimentos: c });
    await servico.revogarConsentimento(T, a.pessoaId, OT, "marketing_proprio", "u1");
    const p = await servico.perfil(T, a.pessoaId, { completo: false, autor: "u" });
    expect(Object.fromEntries(p.consentimentos.map((x) => [x.empresaId, x.situacao]))).toEqual({
      [OT]: "revogado",
      [IM]: "concedido",
    });
    await expect(servico.revogarConsentimento(T, a.pessoaId, CO, "marketing_proprio", "u1")).rejects.toThrow(
      "não tem cadastro",
    );
  });

  it("mascara sem permissão, audita quem abriu e a receita nunca entra", async () => {
    const { servico, cadastro, evento } = montar();
    const cpf = cpfFicticio("529982247");
    const a = await cadastro("otica", "60", {
      nome: "Rosa Maria Campos",
      documento: cpf,
      telefones: ["(65) 90000-0001"],
      emails: ["rosa.campos@exemplo.com"],
      nascimento: "1970-02-03",
    });
    const p = await servico.perfil(T, a.pessoaId, { completo: false, autor: "atendente-1" });
    const texto = JSON.stringify(p);
    expect(texto).not.toContain(cpf);
    expect(texto).not.toContain("99988-7766");
    expect(texto).not.toContain("+5565900000001");
    expect(texto).not.toContain("rosa.campos@");
    expect(texto).not.toContain("1970-02-03");
    expect(p.identidades.find((i) => i.tipo === "cpf")?.valor).toMatch(/^\*\*\*\.\d{3}\.\d{3}-\*\*$/);
    const completo = await servico.perfil(T, a.pessoaId, { completo: true, autor: "gestor-1" });
    expect(JSON.stringify(completo)).toContain("rosa.campos@exemplo.com");
    const acessos = await servico.acessos(T, a.pessoaId);
    expect(acessos.map((x) => [x.autor, x.acao, x.completo])).toEqual([
      ["gestor-1", "abrir", true],
      ["atendente-1", "abrir", false],
    ]);
    // Dado de saúde é recusado no cadastro e no evento (por campo e por texto).
    await expect(
      servico.identificar(
        T,
        { ...EMP.otica, sistema: "teste", idExterno: "61", nome: "X Y", receita: { esferico: 1 } } as never,
        "u",
      ),
    ).rejects.toThrow("Dado de saúde");
    await expect(
      servico.rastrear(T, {
        registro: { empresaId: OT, sistema: "teste", idExterno: "60" },
        tipo: "compra",
        ocorridoEm: "2026-10-01T10:00:00Z",
        resumo: "Lente para miopia -2,5",
      }),
    ).rejects.toThrow("Dado de saúde");
    await evento("otica", "60", "compra", "2026-10-01T10:00:00Z", 120_000);
    for (const saida of [
      await servico.perfil(T, a.pessoaId, { completo: true, autor: "u" }),
      await servico.resumoAtendimento(T, a.pessoaId, "agente"),
      { ...(await servico.exportarTitular(T, a.pessoaId, "dpo")), observacao: "" },
    ])
      expect(JSON.stringify(saida)).not.toMatch(/receita|esferic|cilindric|dioptria|olho_?direito|olhoDireito/i);
  });

  it("resumo para agente vem mascarado e sem documento", async () => {
    const { servico, cadastro } = montar();
    const cpf = cpfFicticio("333444555");
    const a = await cadastro("otica", "70", { nome: "Jorge Almeida", documento: cpf, telefones: ["(65) 90000-0001"] });
    const r = await servico.resumoAtendimento(T, a.pessoaId, "agente");
    expect(r.primeiroNome).toBe("Jorge");
    expect(r.contatos).toEqual([{ tipo: "telefone", valor: "(65) 9****-0001" }]);
    expect(JSON.stringify(r)).not.toContain(cpf);
  });

  it("exportação do titular e anonimização", async () => {
    const { servico, cadastro, evento } = montar();
    const cpf = cpfFicticio("444555666");
    const a = await cadastro("otica", "80", {
      nome: "Helena Duarte",
      documento: cpf,
      emails: ["helena.d@exemplo.com"],
    });
    await servico.rastrear(T, {
      registro: { empresaId: OT, sistema: "teste", idExterno: "80" },
      tipo: "atendimento",
      ocorridoEm: "2026-10-01T10:00:00Z",
      resumo: "Pediu orçamento de armação",
    });
    await evento("otica", "80", "compra", "2026-10-02T10:00:00Z", 50_000);
    const dsar = await servico.exportarTitular(T, a.pessoaId, "dpo");
    expect(dsar.pessoa.documento).toBe(cpf);
    expect(dsar.eventos).toHaveLength(3);
    await servico.anonimizar(T, a.pessoaId, "dpo", "Pedido do titular");
    const depois = await servico.exportarTitular(T, a.pessoaId, "dpo");
    const texto = JSON.stringify(depois);
    expect(texto).not.toContain(cpf);
    expect(texto).not.toContain("Helena");
    expect(texto).not.toContain("helena.d@");
    expect(texto).not.toContain("orçamento");
    expect(depois.eventos.find((e) => e.tipo === "compra")?.valorCentavos).toBe(50_000);
    expect(depois.pessoa.status).toBe("anonimizada");
    // Um cadastro novo com o mesmo CPF não volta para a pessoa anonimizada.
    const b = await cadastro("imobiliaria", "81", { nome: "Helena Duarte", documento: cpf });
    expect(b.pessoaId).not.toBe(a.pessoaId);
  });

  it("isola tenants", async () => {
    const { servico, cadastro } = montar();
    const cpf = cpfFicticio("777888999");
    const a = await cadastro("otica", "90", { nome: "Sofia Prado", documento: cpf });
    const b = await cadastro("otica", "90", { nome: "Sofia Prado", documento: cpf }, T2);
    expect(b.pessoaId).not.toBe(a.pessoaId);
    await expect(servico.perfil(T2, a.pessoaId, { completo: true, autor: "u" })).rejects.toThrow("não encontrada");
    expect(await servico.listar(T2, cpf)).toHaveLength(1);
    expect((await servico.listar(T, "sofia"))[0]?.id).toBe(a.pessoaId);
    await expect(servico.listar("nao-e-uuid", "x")).rejects.toThrow("Tenant inválido");
  });

  it("não lista a base quando a pesquisa não contém letras ou números reconhecidos", async () => {
    const { servico, cadastro } = montar();
    const pessoa = await cadastro("imobiliaria", "busca-1", { nome: "Cliente Validação" });
    expect((await servico.listar(T, undefined)).map((p) => p.id)).toContain(pessoa.pessoaId);
    expect(await servico.listar(T, "---")).toEqual([]);
    expect(await servico.listar(T, "山田")).toEqual([]);
  });

  it("segmentos JsonLogic, recálculo em lote e venda da ótica pelo evento", async () => {
    const { servico, cadastro } = montar();
    const a = await cadastro("otica", "100", {
      nome: "Lúcia Martins",
      consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "loja" }],
    });
    await cadastro("imobiliaria", "101", { nome: "Rogério Nunes" });
    await servico.ingerirVendaOtica(T, { vendaId: randomUUID(), pessoaId: a.pessoaId, totalCentavos: 90_000 });
    const regra = { and: [{ in: ["otica", { var: "empresas" }] }, { "==": [{ var: "marketing_otica" }, true] }] };
    const teste = await servico.testarSegmento(T, regra);
    expect(teste).toMatchObject({ total: 1, avaliadas: 2, amostra: [{ id: a.pessoaId, nome: "Lúcia Martins" }] });
    const seg = await servico.salvarSegmento(T, { nome: "Ótica com marketing", regra }, "u1");
    expect((await servico.segmentosDaPessoa(T, a.pessoaId)).map((s) => s.id)).toEqual([seg.id]);
    await expect(servico.salvarSegmento(T, { nome: "ruim", regra: { eval: [1] } }, "u1")).rejects.toThrow(
      "não permitido",
    );
    expect(await servico.recalcular(T)).toEqual({ pessoas: 2, scores: 6 });
    const gravados = await servico.scoresGravados(T, a.pessoaId);
    expect(gravados.find((s) => s.tipo === "rfm" && s.escopo === "grupo")?.detalhes.monetario12mCentavos).toBe(90_000);
  });
});

describe("Inclusão explícita no atendimento", () => {
  it("mantém a pessoa, é idempotente e não transfere contatos nem consentimentos", async () => {
    const { servico, cadastro } = montar();
    const origem = await cadastro("otica", "inclusao", {
      nome: faker.person.fullName(),
      emails: [faker.internet.email()],
      consentimentos: [{ finalidade: "atendimento", situacao: "concedido", canal: "presencial" }],
    });
    const entrada = { pessoaId: origem.pessoaId, ...EMP.imobiliaria, motivo: "Atendimento solicitado presencialmente" };
    const a = await servico.iniciarAtendimento(T, entrada, "operador");
    const b = await servico.iniciarAtendimento(T, entrada, "operador");
    expect(a.pessoaId).toBe(origem.pessoaId);
    expect(b.registroId).toBe(a.registroId);
    const perfil = await servico.perfil(T, origem.pessoaId, { completo: true, autor: "operador" });
    expect(perfil.cadastros.filter((c) => c.empresaId === IM)).toHaveLength(1);
    expect(perfil.consentimentos.filter((c) => c.empresaId === IM)).toHaveLength(0);
    expect(perfil.consentimentos.filter((c) => c.empresaId === OT && c.situacao === "concedido")).toHaveLength(1);
    await expect(servico.iniciarAtendimento(T2, entrada, "operador")).rejects.toThrow();
  });
});
