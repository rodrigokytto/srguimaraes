import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS } from "@plataforma/mod-core";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOtica, PERMISSOES_OTICA, ReceitasMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-0000000000e1";
const OUTRA_EMPRESA = "00000000-0000-4000-8000-0000000000e2";
const agora = () => new Date("2026-10-21T15:00:00Z");

function montar(servicos = new RegistroServicos(), relogio = agora) {
  const eventos = new BarramentoMemoria();
  const m = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
    agora: relogio,
  });
  const ctx = (permissoes: string[], tenantId: string | null = T): ContextoPlataforma => ({
    tenantId,
    usuarioId: "usuario-teste",
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos,
  });
  return { m, eventos, chamar: (p: string[], t?: string | null) => m.router.createCaller(ctx(p, t)), ctx };
}
const OPERACAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os"];
const olho = { esferico: -1.25, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 31.5, altura: null };

async function cenario(chamar: ReturnType<typeof montar>["chamar"]) {
  const op = chamar(OPERACAO);
  const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja Centro", cidade: "Cuiabá" });
  const lente = await op.produtos.salvar({
    codigo: "LEN-1",
    descricao: "Lente",
    marca: "Teste",
    tipo: "lente",
    precoVendaCentavos: 15000,
    custoCentavos: 5000,
  });
  await op.estoque.movimentar({
    lojaId: loja.id,
    produtoId: lente.id,
    tipo: "entrada",
    quantidade: 10,
    referencia: "NF 1",
  });
  return { op, loja, lente };
}

describe("módulo ótica (router, eventos e ferramentas)", () => {
  it("declara as permissões e não aceita chamada sem permissão ou sem tenant", async () => {
    const { m, chamar } = montar();
    expect(m.modulo.permissoes).toEqual([...PERMISSOES_OTICA]);
    await expect(chamar([]).resumo()).rejects.toThrow("Permissão necessária: otica.ler");
    await expect(chamar(["otica.ler"], null).resumo()).rejects.toThrow("Tenant");
    await expect(
      chamar(["otica.ler"]).lojas.salvar({ codigo: "OT-09", nome: "Loja", cidade: "Cuiabá" }),
    ).rejects.toThrow("otica.estoque");
  });

  it("receita: negada sem permissão específica, auditada e fora de eventos e ferramentas", async () => {
    const { m, chamar, eventos, ctx } = montar();
    const { op, loja, lente } = await cenario(chamar);
    const pessoaId = faker.string.uuid();
    const receita = {
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: { ...olho, esferico: -2 },
    };
    // Perfil de operação completo, sem as permissões de receita: negado.
    await expect(op.receitas.gravar(receita)).rejects.toThrow("otica.receita.gravar");
    await expect(op.receitas.daPessoa({ pessoaId })).rejects.toThrow("otica.receita.ler");
    await expect(chamar(["otica.receita.ler"]).receitas.gravar(receita)).rejects.toThrow("otica.receita.gravar");

    const gravada = await chamar(["otica.receita.gravar"]).receitas.gravar(receita);
    expect(gravada.validade).toBe("2027-10-01");
    const lidas = await chamar(["otica.receita.ler"]).receitas.daPessoa({ pessoaId });
    expect(lidas).toHaveLength(1);
    expect(lidas[0]?.olhoEsquerdo.esferico).toBe(-2);
    const trilha = await m.receitas.repo.acessos(T, E);
    expect(trilha.map((a) => a.acao).sort()).toEqual(["gravar", "ler"]);
    expect(trilha.every((a) => a.autor === "usuario-teste" && a.pessoaId === pessoaId)).toBe(true);
    expect(JSON.stringify(trilha)).not.toContain("esferico");

    // Venda, OS ligada à receita e régua: nenhum evento ou ferramenta carrega dados da receita.
    const venda = await op.vendas.registrar({
      chave: "venda-receita-01",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: lente.id, quantidade: 2 }],
      formaPagamento: "cartao_credito",
      parcelas: 3,
    });
    const os = await op.os.abrir({
      chave: "os-receita-0001",
      vendaId: venda.id,
      laboratorio: "Lab",
      prazoPrometido: "2026-10-30",
      receitaId: gravada.id,
      medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
    });
    await expect(
      op.os.abrir({
        chave: "os-receita-0002",
        vendaId: venda.id,
        laboratorio: "Lab",
        prazoPrometido: "2026-10-30",
        receitaId: faker.string.uuid(),
        medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
      }),
    ).rejects.toThrow("Receita não encontrada");
    await op.os.avancar({ id: os.id, para: "enviada_laboratorio" });
    const proibidos = [
      "esferico",
      "cilindrico",
      "eixo",
      "adicao",
      "dnp",
      "altura",
      "olho",
      "profissional",
      "receitaId",
      gravada.id,
    ];
    const textoEventos = JSON.stringify(eventos.historico);
    expect(eventos.historico.map((e) => e.tipo)).toEqual([
      "otica.produto.salvo",
      "otica.venda.registrada",
      "otica.os.atualizada",
      "otica.os.atualizada",
    ]);
    for (const p of [...proibidos, "receita"]) expect(textoEventos).not.toContain(p);

    const [statusOs, recompra] = m.modulo.ferramentas ?? [];
    const c = { ...ctx(["otica.ler"]), tenantId: T };
    const status = await statusOs?.executar(c, { protocolo: os.protocolo });
    expect(status).toMatchObject({ protocolo: os.protocolo, status: "enviada_laboratorio", atrasada: false });
    // Sem consentimento de lembrete de saúde visual, a receita não gera lembrete.
    const lembretes = await recompra?.executar(c, { lojaId: loja.id, diasAntecedencia: 365 });
    expect(lembretes).toEqual({ itens: [], bloqueadosSemConsentimento: 0 });
    for (const p of proibidos) {
      expect(JSON.stringify(status)).not.toContain(p);
      expect(JSON.stringify(lembretes)).not.toContain(p);
    }
    expect(JSON.stringify(m.modulo.ferramentas?.map((f) => [f.nome, f.permissao]))).not.toContain("receita.");
    await expect(statusOs?.executar({ ...ctx([]), tenantId: T }, { protocolo: os.protocolo })).rejects.toThrow(
      "otica.ler",
    );
  });

  it("receita lida pela foto não vale até a conferência do optometrista (OS e OMA barradas, trilha registra)", async () => {
    const { m, chamar } = montar();
    const { op, loja, lente } = await cenario(chamar);
    const pessoaId = faker.string.uuid();
    const balcao = chamar([...OPERACAO, "otica.receita.ler", "otica.receita.gravar"]);
    const gravada = await balcao.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-01",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
      origem: "foto_ia",
    });
    expect(gravada.aguardandoConferencia).toBe(true);
    const venda = await op.vendas.registrar({
      chave: "venda-foto-ia-01",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: lente.id, quantidade: 2 }],
      formaPagamento: "pix",
    });
    const pedidoOs = {
      chave: "os-foto-ia-0001",
      vendaId: venda.id,
      laboratorio: "Lab",
      prazoPrometido: "2026-10-30",
      receitaId: gravada.id,
      medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
    };
    await expect(op.os.abrir(pedidoOs)).rejects.toThrow("aguarda a conferência do optometrista");
    // O balcão não confere: só quem tem otica.receita.conferir.
    await expect(balcao.receitas.conferir({ id: gravada.id })).rejects.toThrow("otica.receita.conferir");
    const optometrista = chamar(["otica.receita.ler", "otica.receita.conferir"]);
    const conferida = await optometrista.receitas.conferir({ id: gravada.id });
    expect(conferida.conferidaPor).toBe("usuario-teste");
    await expect(optometrista.receitas.conferir({ id: gravada.id })).rejects.toThrow("já foi conferida");
    const os = await op.os.abrir(pedidoOs);
    expect(os.receitaId).toBe(gravada.id);
    const [lida] = await balcao.receitas.daPessoa({ pessoaId });
    expect(lida).toMatchObject({ origem: "foto_ia", conferidaPor: "usuario-teste" });
    const trilha = await m.receitas.repo.acessos(T, E);
    expect(trilha.filter((a) => a.acao === "conferir")).toEqual([
      expect.objectContaining({ receitaId: gravada.id, pessoaId, autor: "usuario-teste" }),
    ]);
    // Receita digitada não passa por conferência.
    const digitada = await balcao.receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-10-02",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
    });
    expect(digitada.aguardandoConferencia).toBe(false);
    await expect(optometrista.receitas.conferir({ id: digitada.id })).rejects.toThrow("não precisa");
  });

  it("agente comercial nunca consulta vencimentos clínicos, mesmo com consentimento de saúde", async () => {
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, { possuiBase: async () => true });
    const { m, chamar, ctx } = montar(servicos);
    const { loja } = await cenario(chamar);
    const pessoaId = faker.string.uuid();
    await chamar(["otica.receita.gravar"]).receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2025-10-01",
      profissional: { nome: "Profissional", registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
    });
    const clinicos = await chamar(["otica.ler"]).recompra.listar({ lojaId: loja.id });
    expect(clinicos.itens).toHaveLength(1);
    const ferramenta = m.modulo.ferramentas!.find((f) => f.nome === "otica_lembretes_recompra")!;
    const comerciais = await ferramenta.executar({ ...ctx(["otica.ler"]), tenantId: T }, { lojaId: loja.id });
    expect(comerciais).toEqual({ itens: [], bloqueadosSemConsentimento: 0 });
    expect(JSON.stringify(comerciais)).not.toContain(pessoaId);
  });

  it("a régua comercial avança 12/18/24 meses e cancela por nova compra ou revogação", async () => {
    let data = new Date("2024-10-21T15:00:00Z");
    let consentiu = true;
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
      possuiBase: async (_t: string, _p: string, finalidade: string) => consentiu && finalidade === "marketing_proprio",
    });
    const { m, chamar, ctx } = montar(servicos, () => data);
    const { op, loja, lente } = await cenario(chamar);
    const pessoaId = faker.string.uuid();
    const venda = await op.vendas.registrar({
      chave: "ciclo-compra-0001",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: lente.id, quantidade: 1 }],
      formaPagamento: "pix",
    });
    await op.vendas.pagar({ id: venda.id });
    const c = { ...ctx(["otica.ler"]), tenantId: T };
    data = new Date("2025-10-21T15:00:00Z");
    expect((await m.comercial.acoes(c)).map((a) => a.referenciaId)).toEqual([`${venda.id}:12`]);
    data = new Date("2026-04-21T15:00:00Z");
    expect((await m.comercial.acoes(c)).map((a) => a.referenciaId)).toEqual([`${venda.id}:18`]);
    data = new Date("2026-10-21T15:00:00Z");
    expect((await m.comercial.acoes(c)).map((a) => a.referenciaId)).toEqual([`${venda.id}:24`]);
    consentiu = false;
    expect(await m.comercial.acoes(c)).toEqual([]);
    consentiu = true;
    await op.vendas.registrar({
      chave: "ciclo-compra-0002",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: lente.id, quantidade: 1 }],
      formaPagamento: "pix",
    });
    expect(await m.comercial.acoes(c)).toEqual([]);
  });

  it("evento de venda sai uma vez só, mesmo com replay da chave", async () => {
    const { chamar, eventos } = montar();
    const { op, loja, lente } = await cenario(chamar);
    const entrada = {
      chave: "venda-replay-01",
      lojaId: loja.id,
      pessoaId: faker.string.uuid(),
      itens: [{ produtoId: lente.id, quantidade: 1 }],
      formaPagamento: "pix" as const,
    };
    const a = await op.vendas.registrar(entrada);
    const b = await op.vendas.registrar(entrada);
    expect(b.id).toBe(a.id);
    expect(eventos.historico.filter((e) => e.tipo === "otica.venda.registrada")).toHaveLength(1);
    const saldo = (await op.estoque.saldos({ lojaId: loja.id }))[0]?.itens[0]?.quantidade;
    expect(saldo).toBe(9);
    await op.vendas.pagar({ id: a.id });
    await op.vendas.devolver({ id: a.id, motivo: "Arrependimento" });
    await op.vendas.devolver({ id: a.id, motivo: "Arrependimento" });
    expect((await op.estoque.saldos({ lojaId: loja.id }))[0]?.itens[0]?.quantidade).toBe(10);
    expect(eventos.historico.filter((e) => e.tipo === "otica.venda.devolvida")).toHaveLength(1);
    for (const evento of eventos.historico.filter((evento) => evento.tipo.startsWith("otica.venda."))) {
      expect(evento.dados).toMatchObject({ empresaId: E, vendaId: a.id, totalCentavos: a.totalCentavos });
      expect(evento.dados).toHaveProperty("status");
    }
    await expect(
      op.vendas.registrar({ ...entrada, chave: "venda-grande-02", itens: [{ produtoId: lente.id, quantidade: 11 }] }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("régua de recompra para oferta de outra empresa do grupo respeita consentimento", async () => {
    const consentiu = faker.string.uuid();
    const semConsentimento = faker.string.uuid();
    const jaCliente = faker.string.uuid();
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
      possuiBase: async (_t: string, pessoaId: string, finalidade: string) =>
        finalidade === "lembrete_saude_visual" || (finalidade === "compartilhamento_grupo" && pessoaId === consentiu),
    });
    servicos.registrar("pessoas.vinculos", {
      empresasDaPessoa: async (_t: string, pessoaId: string) => (pessoaId === jaCliente ? [OUTRA_EMPRESA] : [E]),
    });
    const { chamar } = montar(servicos);
    const { loja } = await cenario(chamar);
    for (const pessoaId of [consentiu, semConsentimento, jaCliente])
      await chamar(["otica.receita.gravar"]).receitas.gravar({
        pessoaId,
        lojaId: loja.id,
        dataExame: "2025-10-01",
        profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
        olhoDireito: olho,
        olhoEsquerdo: olho,
      });
    const leitura = chamar(["otica.ler"]);
    const propria = await leitura.recompra.listar({ lojaId: loja.id });
    expect(propria.itens).toHaveLength(3);
    expect(propria.itens.every((i) => i.motivo === "receita_vencida")).toBe(true);
    const grupo = await leitura.recompra.listar({ lojaId: loja.id, empresaOfertaId: OUTRA_EMPRESA });
    expect(grupo.ofertaDoGrupo).toBe(true);
    expect(grupo.itens.map((i) => i.pessoaId).sort()).toEqual([consentiu, jaCliente].sort());
    expect(grupo.bloqueadosSemConsentimento).toBe(1);
    expect(Object.keys(grupo.itens[0] ?? {}).sort()).toEqual(["dataVencimento", "lojaId", "motivo", "pessoaId"]);

    // Sem os serviços do core/pessoas, a oferta do grupo fica bloqueada para todos.
    const isolado = montar();
    const c2 = await cenario(isolado.chamar);
    await isolado.chamar(["otica.receita.gravar"]).receitas.gravar({
      pessoaId: consentiu,
      lojaId: c2.loja.id,
      dataExame: "2025-10-01",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
    });
    const bloqueado = await isolado.chamar(["otica.ler"]).recompra.listar({ empresaOfertaId: OUTRA_EMPRESA });
    expect(bloqueado.itens).toEqual([]);
    expect(bloqueado.bloqueadosSemConsentimento).toBe(1);
  });

  it("dados de exemplo aparecem só no modo em memória e identificados", async () => {
    const m = criarModuloOtica({
      repositorio: new RegistrosMemoria(),
      receitas: new ReceitasMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
      exemplo: true,
      agora,
    });
    const c = m.router.createCaller({
      tenantId: T,
      usuarioId: null,
      permissoes: new Set(["otica.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    const [r] = await Promise.all([c.resumo(), c.resumo()]);
    expect(r.exemplo).toBe(true);
    expect(r.lojas).toHaveLength(4);
    expect(r.lojas.every((l) => l.nome.includes("(exemplo)"))).toBe(true);
    expect((await c.os.listar()).some((o) => o.atrasada)).toBe(true);
    // Sem consentimentos registrados, ninguém entra na régua: a tela mostra quantos ficaram de fora.
    const regua = await c.recompra.listar({});
    expect(regua.itens).toEqual([]);
    expect(regua.bloqueadosSemConsentimento).toBeGreaterThan(0);
    expect(r.permissoes.receitaLer).toBe(false);
  });
});
