import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS } from "@plataforma/mod-core";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOtica, type LeitorReceita, NOME_SERVICO_AVISOS, ReceitasMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-0000000000a1";
const E = "00000000-0000-4000-8000-0000000000e1";
const agora = () => new Date("2026-10-21T15:00:00Z");
const TUDO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os", "otica.receita.ler", "otica.receita.gravar"];

function montar(opcoes: { servicos?: RegistroServicos; leitor?: LeitorReceita } = {}) {
  const eventos = new BarramentoMemoria();
  const receitas = new ReceitasMemoria();
  const m = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas,
    resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
    agora,
    leitorReceita: opcoes.leitor,
  });
  const servicos = opcoes.servicos ?? new RegistroServicos();
  const chamar = (permissoes: string[] = TUDO) =>
    m.router.createCaller({
      tenantId: T,
      usuarioId: "u1",
      permissoes: new Set(permissoes),
      db: null,
      eventos,
      servicos,
    } satisfies ContextoPlataforma);
  return { m, eventos, receitas, chamar };
}

async function preparar(c: ReturnType<ReturnType<typeof montar>["chamar"]>) {
  const loja = await c.lojas.salvar({ codigo: "OT-01", nome: "Loja Centro", cidade: "Cuiabá" });
  const armacao = await c.produtos.salvar({
    codigo: "ARM-1",
    descricao: "Armação retangular",
    marca: "M",
    tipo: "armacao",
    precoVendaCentavos: 30000,
    custoCentavos: 12000,
    atributos: {
      formato: "retangular",
      material: "acetato",
      estilo: "classico",
      publico: "unissex",
      cor: "preto",
      aroVerticalMm: 36,
    },
  });
  const multifocal = await c.produtos.salvar({
    codigo: "LEN-MF",
    descricao: "Lente progressiva",
    marca: "M",
    tipo: "lente",
    categoria: "multifocal",
    precoVendaCentavos: 90000,
    custoCentavos: 40000,
  });
  for (const p of [armacao, multifocal])
    await c.estoque.movimentar({
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 10,
      referencia: "entrada inicial",
    });
  const lab = await c.laboratorios.salvar({
    nome: "Lab Regional",
    prazoMonofocalDias: 4,
    prazoMultifocalDias: 9,
    aceitaOma: true,
  });
  const pessoaId = faker.string.uuid();
  const venda = await c.vendas.registrar({
    chave: "venda-mf-000001",
    lojaId: loja.id,
    pessoaId,
    itens: [
      { produtoId: armacao.id, quantidade: 1 },
      { produtoId: multifocal.id, quantidade: 2 },
    ],
    formaPagamento: "cartao_credito",
  });
  return { loja, armacao, multifocal, lab, pessoaId, venda };
}
const medidas = { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 };
const olho = (altura: number | null) => ({ esferico: -2, cilindrico: -0.5, eixo: 180, adicao: 2, dnp: 31.5, altura });
const profissional = { nome: "Profissional de teste", registro: "CRM-MT 0000" };

describe("OS inteligente", () => {
  it("multifocal exige receita com adição, altura e DNP; prazo sai do laboratório", async () => {
    const { chamar } = montar();
    const c = chamar();
    const { loja, lab, pessoaId, venda } = await preparar(c);
    const sugestao = await c.os.sugerirPrazo({ vendaId: venda.id, laboratorioId: lab.id });
    expect(sugestao).toMatchObject({ tipoLente: "multifocal", diasUteis: 11, data: "2026-11-06", aceitaOma: true });
    await expect(
      c.os.abrir({ chave: "os-mf-000001", vendaId: venda.id, laboratorioId: lab.id, medidas }),
    ).rejects.toThrow("Lente multifocal: antes de enviar, falta vincular a receita.");
    const semAltura = await c.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional,
      olhoDireito: olho(null),
      olhoEsquerdo: olho(null),
    });
    await expect(
      c.os.abrir({ chave: "os-mf-000002", vendaId: venda.id, laboratorioId: lab.id, receitaId: semAltura.id, medidas }),
    ).rejects.toThrow("altura de montagem nos dois olhos");
    const completa = await c.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional,
      olhoDireito: olho(20),
      olhoEsquerdo: olho(20),
    });
    const os = await c.os.abrir({
      chave: "os-mf-000003",
      vendaId: venda.id,
      laboratorioId: lab.id,
      receitaId: completa.id,
      medidas,
    });
    expect(os).toMatchObject({
      tipoLente: "multifocal",
      prazoPrometido: "2026-11-06",
      prazoLaboratorioDias: 9,
      laboratorio: "Lab Regional",
    });
    const listada = (await c.os.listar())[0]!;
    expect(listada.etapa).toMatchObject({ etapa: "aberta", parada: false });
  });

  it("OS pronta avisa o cliente pelo WhatsApp e o evento leva só ids", async () => {
    const avisos: unknown[] = [];
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_AVISOS, {
      avisar: async (_t: string, p: unknown) => {
        avisos.push(p);
        return { enviado: true, motivo: "Template enviado." };
      },
    });
    const { chamar, eventos } = montar({ servicos });
    const c = chamar();
    const { loja, lab, pessoaId, venda } = await preparar(c);
    const r = await c.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional,
      olhoDireito: olho(20),
      olhoEsquerdo: olho(20),
    });
    const os = await c.os.abrir({
      chave: "os-pronta-0001",
      vendaId: venda.id,
      laboratorioId: lab.id,
      receitaId: r.id,
      medidas,
    });
    for (const para of ["enviada_laboratorio", "recebida"] as const) await c.os.avancar({ id: os.id, para });
    const pronta = await c.os.avancar({ id: os.id, para: "conferida" });
    expect(pronta.aviso).toMatchObject({ enviado: true });
    expect(avisos).toEqual([
      {
        pessoaId,
        empresaId: E,
        modelo: "otica_oculos_prontos",
        variaveis: [os.protocolo, "Loja Centro"],
        referencia: `otica:os:${os.id}`,
      },
    ]);
    const evento = eventos.historico.find((e) => e.tipo === "otica.os.pronta")!;
    expect(Object.keys(evento.dados as object).sort()).toEqual([
      "empresaId",
      "lojaId",
      "osId",
      "pessoaId",
      "protocolo",
    ]);
    expect(JSON.stringify(eventos.historico)).not.toMatch(/esferico|adicao|dnp|altura|cilindrico/);
    expect((await c.os.listar())[0]!.historico.map((h) => h.acao)).toContain("aviso_enviado");
  });

  it("sem atendimento WhatsApp, registra que o aviso ficou pendente", async () => {
    const { chamar } = montar();
    const c = chamar();
    const { loja, lab, pessoaId, venda } = await preparar(c);
    const r = await c.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional,
      olhoDireito: olho(20),
      olhoEsquerdo: olho(20),
    });
    const os = await c.os.abrir({
      chave: "os-pend-00001",
      vendaId: venda.id,
      laboratorioId: lab.id,
      receitaId: r.id,
      medidas,
    });
    for (const para of ["enviada_laboratorio", "recebida", "conferida"] as const)
      await c.os.avancar({ id: os.id, para });
    const aviso = await c.os.avisarCliente({ id: os.id });
    expect(aviso).toEqual({
      enviado: false,
      motivo: "Atendimento WhatsApp não está ligado: avise o cliente por telefone.",
    });
  });

  it("remontagem com motivo só depois do retorno e pedido OMA com trilha", async () => {
    const { chamar, receitas } = montar();
    const c = chamar();
    const { loja, lab, pessoaId, venda } = await preparar(c);
    const r = await c.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional,
      olhoDireito: olho(20),
      olhoEsquerdo: olho(20),
    });
    const os = await c.os.abrir({
      chave: "os-remont-001",
      vendaId: venda.id,
      laboratorioId: lab.id,
      receitaId: r.id,
      medidas,
    });
    await expect(
      c.os.remontar({ id: os.id, chave: "remontagem-0001", motivo: "medida", detalhe: "Altura medida errada" }),
    ).rejects.toThrow("depois que as lentes voltaram");
    await c.os.avancar({ id: os.id, para: "enviada_laboratorio" });
    await c.os.avancar({ id: os.id, para: "recebida" });
    const nova = await c.os.remontar({
      id: os.id,
      chave: "remontagem-0002",
      motivo: "medida",
      detalhe: "Altura medida errada",
    });
    expect(nova.remontagem).toMatchObject({ osOrigemId: os.id, protocoloOrigem: os.protocolo, motivo: "medida" });
    expect(nova.status).toBe("aberta");
    const original = (await c.os.listar()).find((o) => o.id === os.id)!;
    expect(original.remontagens).toEqual([nova.protocolo]);

    await expect(chamar(["otica.os", "otica.ler"]).os.arquivoOma({ id: os.id })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const antes = (await receitas.acessos(T, E)).length;
    const oma = await c.os.arquivoOma({ id: os.id });
    expect(oma.nome).toBe(`${os.protocolo}.oma`);
    expect(oma.conteudo).toContain("SPH=-2.00;-2.00");
    expect(oma.conteudo).toContain("SEGHT=20.0;20.0");
    expect(oma.conteudo).not.toContain(pessoaId);
    expect((await receitas.acessos(T, E)).length).toBe(antes + 1);
  });
});

describe("leitura de receita por IA", () => {
  const foto = () => {
    const b = new Uint8Array(4096);
    b.set([0xff, 0xd8, 0xff]);
    return Buffer.from(b).toString("base64");
  };
  it("sem leitor configurado, pede a digitação", async () => {
    const { chamar } = montar();
    const c = chamar();
    await expect(
      c.receitas.ler({ pessoaId: faker.string.uuid(), mime: "image/jpeg", arquivoBase64: foto() }),
    ).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
  });

  it("devolve rascunho para conferir, não grava receita e deixa trilha", async () => {
    const recebidas: number[] = [];
    const leitor: LeitorReceita = {
      descricao: "Leitor de teste",
      ler: async (a) => {
        recebidas.push(a.dados.length);
        return '{"legivel":true,"dataExame":"2026-10-01","profissional":{"nome":"Dra. Teste","registro":"CRM-MT 1"},"olhoDireito":{"esferico":"-1,50","cilindrico":"-0,25","eixo":90,"dnp":31},"olhoEsquerdo":{"esferico":"-1,25","cilindrico":0,"eixo":0,"dnp":31}}';
      },
    };
    const { chamar, receitas } = montar({ leitor });
    const c = chamar();
    const pessoaId = faker.string.uuid();
    const r = await c.receitas.ler({ pessoaId, mime: "image/jpeg", arquivoBase64: foto() });
    expect(recebidas).toEqual([4096]);
    expect(r).toMatchObject({
      leitor: "Leitor de teste",
      legivel: true,
      olhoDireito: { esferico: -1.5, cilindrico: -0.25, eixo: 90, dnp: 31 },
    });
    expect(await c.receitas.daPessoa({ pessoaId })).toEqual([]);
    expect((await receitas.acessos(T, E)).map((a) => a.acao)).toEqual(["ler", "ler"]);
    expect((await c.resumo()).leitorReceita).toEqual({ disponivel: true, descricao: "Leitor de teste" });
  });

  it("foto ilegível vira mensagem para tentar de novo ou digitar", async () => {
    const { chamar } = montar({ leitor: { descricao: "x", ler: async () => "não consegui" } });
    await expect(
      chamar().receitas.ler({ pessoaId: faker.string.uuid(), mime: "image/jpeg", arquivoBase64: foto() }),
    ).rejects.toThrow("Não consegui ler esta foto");
  });

  it("cálculos da receita digitada exigem permissão de receita", async () => {
    const { chamar } = montar();
    const entrada = {
      olhoDireito: olho(20),
      olhoEsquerdo: olho(20),
      medidas: { aroHorizontalMm: 52, ponteMm: 18, diagonalMaiorMm: 55 },
    };
    await expect(chamar(["otica.ler"]).calculos.receita(entrada)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const r = await chamar().calculos.receita(entrada);
    expect(r.tipoLente).toBe("multifocal");
    expect(r.olhoDireito.centragem).toEqual({ descentracaoMm: 3.5, diametroMinimoMm: 64 });
    expect(r.olhoDireito.materiais?.length).toBe(6);
  });
});

describe("balcão e gestão", () => {
  it("recomendação, crediário, estoque inteligente, recompra com consentimento e métricas", async () => {
    const servicos = new RegistroServicos();
    const pessoaPermitida = faker.string.uuid();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
      possuiBase: async (_t: string, pessoaId: string, finalidade: string) =>
        finalidade === "marketing_proprio" && pessoaId === pessoaPermitida,
    });
    const { chamar } = montar({ servicos });
    const c = chamar();
    const { loja, venda } = await preparar(c);
    const rec = await c.recomendacao.armacoes({ lojaId: loja.id, formatoRosto: "redondo" });
    expect(rec[0]).toMatchObject({
      codigo: "ARM-1",
      motivos: expect.arrayContaining(["Formato retangular costuma equilibrar rosto redondo."]),
    });
    const sim = await c.crediario.simular({ valorCentavos: venda.totalCentavos, parcelas: 10 });
    expect(sim).toMatchObject({ precoAVistaCentavos: venda.totalCentavos, parcelas: 10, jurosMensalPercent: 2.99 });
    await expect(chamar(["otica.ler"]).crediario.simular({ valorCentavos: 1000, parcelas: 2 })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const estoque = await c.estoqueInteligente({ lojaId: loja.id });
    expect(estoque.itens.find((i) => i.codigo === "ARM-1")).toMatchObject({ saldo: 9, vendidos90Dias: 1 });
    await c.vendas.registrar({
      chave: "venda-perm-0001",
      lojaId: loja.id,
      pessoaId: pessoaPermitida,
      itens: [{ produtoId: rec[0]!.produtoId, quantidade: 1 }],
      formaPagamento: "pix",
    });
    const previsao = await c.recompra.previsao({});
    expect(previsao.itens.map((i) => i.pessoaId)).toEqual([pessoaPermitida]);
    expect(previsao.bloqueadosSemConsentimento).toBe(1);
    const metricas = await c.metricas({});
    expect(metricas.metricas.map((m) => m.chave)).toEqual([
      "conversao_receita",
      "os_no_prazo",
      "remontagem",
      "ticket_medio",
      "giro_armacoes",
      "parados",
      "recompra_24m",
    ]);
  });
});
