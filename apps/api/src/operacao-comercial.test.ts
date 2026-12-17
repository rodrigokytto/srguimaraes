import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, comTenant, RegistrosMemoria } from "@plataforma/db";
import { criarModuloCanais, RoteamentoMemoria } from "@plataforma/mod-canais";
import { coreRouter, moduloCore, NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import {
  criarModuloCrm,
  criarServicoContatos,
  NOME_SERVICO_CONTATOS,
  type ServicoContatos,
  schemaCrm,
} from "@plataforma/mod-crm";
import {
  criarModuloImobiliaria,
  imoveisDemonstracao,
  RepositorioMemoria,
  siteGuimaraes,
} from "@plataforma/mod-imobiliaria";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { BarramentoMemoria, montarPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterEach, describe, expect, it } from "vitest";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const B = "00000000-0000-4000-8000-000000000002";
const abertos: PGlite[] = [];
afterEach(async () => {
  await Promise.all(abertos.splice(0).map((p) => p.close()));
});

async function preparar() {
  const pg = new PGlite();
  abertos.push(pg);
  for (const modulo of ["core", "crm"]) {
    const dir = new URL(`../../../packages/mod-${modulo}/migrations/`, import.meta.url);
    for (const arquivo of readdirSync(dir)
      .filter((a) => a.endsWith(".sql"))
      .sort())
      await pg.exec(readFileSync(new URL(arquivo, dir), "utf8"));
  }
  await pg.exec(`CREATE ROLE operacao_teste; GRANT USAGE ON SCHEMA core, crm TO operacao_teste;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core, crm TO operacao_teste; SET ROLE operacao_teste;`);
  const db = drizzle(pg) as unknown as Banco;
  const eventos = new BarramentoMemoria();
  const servicos = new RegistroServicos();
  const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria() });
  const moduloCrm = criarModuloCrm();
  await montarPlataforma([moduloCore, pessoas.modulo, moduloCrm], ["core", "pessoas", "crm"], {
    db,
    eventos,
    servicos,
  });
  const ctx = (tenantId = T, permissoes = ["*"]) => ({
    tenantId,
    usuarioId: "operador",
    permissoes: new Set(permissoes),
    db,
    eventos,
    servicos,
  });
  const crmRouter = moduloCrm.router;
  return { pg, db, eventos, servicos, pessoas, ctx, crmRouter };
}

describe("operação comercial integrada", () => {
  it("pedido público percorre imobiliária, C360 e CRM com a mesma referência", async () => {
    const { eventos, pessoas, ctx, crmRouter } = await preparar();
    const site = siteGuimaraes();
    const modulo = criarModuloImobiliaria({
      repositorio: new RepositorioMemoria({ sites: [site], imoveis: imoveisDemonstracao() }),
    });
    await modulo.modulo.iniciar?.(ctx());
    await modulo.router.createCaller({ ...ctx(site.tenantId), tenantId: null }).publico.enviarPedido({
      site: site.chave,
      tipo: "visita",
      imovel: imoveisDemonstracao()[0]!.codigo,
      nome: faker.person.fullName(),
      telefone: `659${faker.string.numeric(8)}`,
      consentimentoContato: true,
      visita: { data: "2026-12-01", periodo: "manha" },
    });
    const agenda = await crmRouter.createCaller(ctx(site.tenantId)).oportunidades.agenda({});
    expect(agenda).toHaveLength(1);
    const perfil = await pessoas.servico.perfil(site.tenantId, agenda[0]!.pessoaId, {
      completo: false,
      autor: "teste",
    });
    const recebido = eventos.historico.find((e) => e.tipo === "imobiliaria.lead.recebido");
    expect(perfil.linhaDoTempo).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ referencia: (recebido?.dados as { leadId?: string } | undefined)?.leadId }),
      ]),
    );
    expect(eventos.historico.filter((e) => e.tipo === "crm.oportunidade.criada")).toHaveLength(1);
  }, 30_000);
  it("combina histórico CRM e Canais, respeita 48h e a fronteira de 30 dias", async () => {
    const { db, servicos } = await preparar();
    let instante = new Date("2026-10-23T12:00:00Z");
    const p = faker.string.uuid();
    const contatos = criarServicoContatos(db, servicos, () => instante);
    await comTenant(db, T, async (tx) => {
      await tx.insert(schemaCrm.atividades).values(
        [20, 15, 10].map((dias) => ({
          tenantId: T,
          pessoaId: p,
          empresaId: E,
          tipo: "ligacao" as const,
          autor: "teste",
          ativa: true,
          ocorridaEm: new Date(instante.getTime() - dias * 86_400_000),
        })),
      );
    });
    servicos.registrar("canais.contatos", {
      listar: async (_t: string, ids: string[]) =>
        ids.includes(p)
          ? [{ pessoaId: p, empresaId: B, chave: "canais:antigo", ocorridaEm: new Date("2026-10-18T12:00:00Z") }]
          : [],
    });
    expect(await contatos.consultar(T, p)).toMatchObject({
      permitido: false,
      motivo: expect.stringContaining("4 contatos"),
    });
    instante = new Date("2026-11-02T12:00:00Z");
    const pedido = { pessoaId: p, empresaId: E, canal: "telefone", chave: "manual:fronteira" };
    expect(await contatos.reservar(T, pedido)).toMatchObject({ permitido: true });
    await contatos.confirmar(T, pedido.chave);
    // Outra pessoa, para isolar a regra de intervalo da regra de quantidade.
    const outro = { ...pedido, pessoaId: faker.string.uuid(), chave: "manual:intervalo" };
    expect(await contatos.reservar(T, outro)).toMatchObject({ permitido: true });
    await contatos.confirmar(T, outro.chave);
    instante = new Date(instante.getTime() + 48 * 3_600_000 - 1);
    expect(await contatos.consultar(T, outro.pessoaId)).toMatchObject({ permitido: false });
    instante = new Date(instante.getTime() + 1);
    expect(await contatos.consultar(T, outro.pessoaId)).toMatchObject({ permitido: true });
  }, 30_000);

  it("WhatsApp real do módulo reserva cota SQL, mantém incerteza e permite conciliação sem reenvio", async () => {
    const { db, servicos, pessoas, eventos, ctx } = await preparar();
    const pessoa = await pessoas.servico.identificar(
      T,
      {
        empresaId: E,
        empresaTipo: "imobiliaria",
        empresaNome: "Teste",
        sistema: "site",
        idExterno: "p1",
        nome: faker.person.fullName(),
        consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "site" }],
      },
      "teste",
    );
    let chamadas = 0;
    const canais = criarModuloCanais({
      repositorio: new RegistrosMemoria(),
      roteamento: new RoteamentoMemoria(),
      segredo: () => "segredo-ficticio",
      adaptador: {
        enviar: async () => {
          chamadas++;
          return { ok: false, retentavel: false, incerto: true, erro: "Timeout simulado" };
        },
      },
    });
    await canais.modulo.iniciar?.({ db, eventos, servicos });
    const canal = await canais.servico.salvarCanal(T, "teste", {
      empresaId: E,
      empresaNome: "Teste",
      empresaTipo: "imobiliaria",
      nome: "Teste",
      phoneNumberId: "100000000001",
      numeroExibicao: "Teste",
      tokenRef: "TOKEN_TESTE",
      botAtivo: false,
      ativo: true,
      siteChave: null,
    });
    const tpl = await canais.servico.salvarTemplate(T, "teste", {
      nome: "oferta_teste",
      idioma: "pt_BR",
      categoria: "marketing",
      situacao: "aprovado",
      corpo: "Confira a oferta",
      canalId: null,
    });
    const recebida = await canais.servico.receber(
      T,
      canal,
      {
        phoneNumberId: canal.phoneNumberId,
        waId: `55659${faker.string.numeric(8)}`,
        wamid: "entrada-teste",
        nomePerfil: null,
        tipo: "texto",
        texto: "Oi",
        midiaId: null,
        em: new Date().toISOString(),
      },
      { estadoInicial: "na_fila", pessoaId: pessoa.pessoaId, sensivel: null },
    );
    const chamar = canais.router.createCaller(ctx());
    const envio = await chamar.conversas.responder({
      id: recebida.conversa.id,
      chave: "marketing-incerto",
      conteudo: { tipo: "template", templateId: tpl.id, variaveis: [] },
    });
    expect(envio).toMatchObject({ estado: "falhou", resultadoIncerto: true });
    expect(chamadas).toBe(1);
    await expect(chamar.envios.reprocessar({ id: envio.id })).rejects.toThrow(/incerto/);
    const contatos = servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS);
    expect(await contatos.consultar(T, pessoa.pessoaId)).toMatchObject({ permitido: false });
    await chamar.envios.conciliar({
      id: envio.id,
      resultado: "nao_enviado",
      evidencia: "Provedor confirmou ausência de envio no teste.",
    });
    expect(await contatos.consultar(T, pessoa.pessoaId)).toMatchObject({ permitido: true });
    expect(chamadas).toBe(1);
    // Novo retry continua incerto; confirmação manual não pode reenviar nem liberar cota.
    await chamar.envios.reprocessar({ id: envio.id });
    await chamar.envios.conciliar({
      id: envio.id,
      resultado: "enviado",
      wamid: "wamid-confirmado-teste",
      evidencia: "Provedor confirmou o identificador no teste.",
    });
    expect(await contatos.consultar(T, pessoa.pessoaId)).toMatchObject({ permitido: false });
    await canais.http.processarFila(T);
    expect(chamadas).toBe(2);
    await expect(
      chamar.envios.conciliar({
        id: envio.id,
        resultado: "nao_enviado",
        evidencia: "Tentativa inválida de regressão.",
      }),
    ).rejects.toThrow(/confirmado/);
  }, 30_000);
  it("WhatsApp: quando acabam as tentativas automáticas, a reserva é liberada e a falha não conta no limite", async () => {
    const { db, servicos, pessoas, eventos, ctx } = await preparar();
    const pessoa = await pessoas.servico.identificar(
      T,
      {
        empresaId: E,
        empresaTipo: "imobiliaria",
        empresaNome: "Teste",
        sistema: "site",
        idExterno: "p-retentavel",
        nome: faker.person.fullName(),
        consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "site" }],
      },
      "teste",
    );
    let instante = new Date();
    let chamadas = 0;
    const canais = criarModuloCanais({
      repositorio: new RegistrosMemoria(),
      roteamento: new RoteamentoMemoria(),
      segredo: () => "segredo-ficticio",
      agora: () => instante,
      adaptador: {
        enviar: async () => {
          chamadas++;
          return { ok: false, retentavel: true, erro: "Meta temporariamente indisponível" };
        },
      },
    });
    await canais.modulo.iniciar?.({ db, eventos, servicos });
    const canal = await canais.servico.salvarCanal(T, "teste", {
      empresaId: E,
      empresaNome: "Teste",
      empresaTipo: "imobiliaria",
      nome: "Teste",
      phoneNumberId: "100000000002",
      numeroExibicao: "Teste",
      tokenRef: "TOKEN_TESTE",
      botAtivo: false,
      ativo: true,
      siteChave: null,
    });
    const tpl = await canais.servico.salvarTemplate(T, "teste", {
      nome: "oferta_retentavel",
      idioma: "pt_BR",
      categoria: "marketing",
      situacao: "aprovado",
      corpo: "Confira a oferta",
      canalId: null,
    });
    const recebida = await canais.servico.receber(
      T,
      canal,
      {
        phoneNumberId: canal.phoneNumberId,
        waId: `55659${faker.string.numeric(8)}`,
        wamid: "entrada-retentavel",
        nomePerfil: null,
        tipo: "texto",
        texto: "Oi",
        midiaId: null,
        em: instante.toISOString(),
      },
      { estadoInicial: "na_fila", pessoaId: pessoa.pessoaId, sensivel: null },
    );
    const chamar = canais.router.createCaller(ctx());
    let envio = await chamar.conversas.responder({
      id: recebida.conversa.id,
      chave: "marketing-retentavel",
      conteudo: { tipo: "template", templateId: tpl.id, variaveis: [] },
    });
    for (let n = 0; n < 10 && envio.estado !== "falhou"; n++) {
      instante = new Date(instante.getTime() + 3 * 3_600_000);
      envio = (await canais.http.processarFila(T)).find((e) => e.id === envio.id) ?? envio;
    }
    expect(envio).toMatchObject({ estado: "falhou", resultadoIncerto: false });
    expect(chamadas).toBeGreaterThan(1);
    const contatos = servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS);
    expect(await contatos.consultar(T, pessoa.pessoaId)).toMatchObject({ permitido: true });
    // Nova oferta é aceita na fila: a tentativa que nunca saiu não conta no diário local.
    const novo = await chamar.conversas.responder({
      id: recebida.conversa.id,
      chave: "marketing-depois-da-falha",
      conteudo: { tipo: "template", templateId: tpl.id, variaveis: [] },
    });
    expect(novo.estado).not.toBe("cancelado");
  }, 30_000);

  it("contato manual: uma empresa não confirma nem cancela a reserva da outra", async () => {
    const { pessoas, ctx, crmRouter, servicos } = await preparar();
    const r = await pessoas.servico.identificar(
      T,
      {
        empresaId: E,
        empresaTipo: "imobiliaria",
        empresaNome: "Imobiliária",
        sistema: "teste",
        idExterno: "manual-empresa",
        nome: faker.person.fullName(),
        consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "site" }],
      },
      "teste",
    );
    const chamar = crmRouter.createCaller(ctx());
    expect(
      await chamar.contato.reservar({ pessoaId: r.pessoaId, empresaId: E, chave: "manual-da-imob", canal: "telefone" }),
    ).toMatchObject({ permitido: true });
    await expect(chamar.contato.cancelar({ chave: "manual-da-imob", empresaId: B })).rejects.toThrow(/outra empresa/);
    await chamar.contato.confirmar({ chave: "manual-da-imob", empresaId: E });
    expect(await servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(T, r.pessoaId)).toMatchObject({
      permitido: false,
    });
    await expect(
      chamar.contato.reservar({ pessoaId: r.pessoaId, empresaId: E, chave: "x".repeat(175), canal: "telefone" }),
    ).rejects.toThrow(/170|too_big|Too big|caracteres/i);
  }, 30_000);

  it("lead vinculado cria oportunidade e funil de entrada uma vez, com próxima ação", async () => {
    const { eventos, ctx, crmRouter } = await preparar();
    const vinculado = {
      leadId: faker.string.uuid(),
      pessoaId: faker.string.uuid(),
      empresaId: E,
      tipo: "visita",
      imovelId: null,
      origem: "site",
    };
    await Promise.all(Array.from({ length: 3 }, () => eventos.publicar("pessoas.lead.vinculado", T, vinculado)));
    const chamar = crmRouter.createCaller(ctx());
    const agenda = await chamar.oportunidades.agenda({});
    expect(agenda).toHaveLength(1);
    expect(agenda[0]).toMatchObject({
      pessoaId: vinculado.pessoaId,
      itemRef: `lead:${vinculado.leadId}`,
      origem: "site",
      etapa: "novo",
      proximaAcao: "Responder ao pedido recebido",
    });
    expect(await chamar.funis.listar()).toHaveLength(1);
    expect(await crmRouter.createCaller(ctx(B)).oportunidades.agenda({})).toEqual([]);
    await expect(chamar.oportunidades.mover({ oportunidadeId: agenda[0]!.id, etapa: "inexistente" })).rejects.toThrow(
      /Etapa/,
    );
  }, 30_000);

  it("autoridade central lê C360, respeita empresa e revogação posterior", async () => {
    const { pessoas, servicos, ctx, crmRouter } = await preparar();
    const registro = {
      empresaId: E,
      empresaTipo: "imobiliaria" as const,
      empresaNome: "Imobiliária",
      sistema: "teste",
      idExterno: "cliente-1",
    };
    const r = await pessoas.servico.identificar(T, { ...registro, nome: faker.person.fullName() }, "teste");
    await pessoas.servico.registrarConsentimento(
      T,
      { empresaId: E, sistema: registro.sistema, idExterno: registro.idExterno },
      { finalidade: "marketing_proprio", situacao: "concedido", canal: "site" },
      "titular",
    );
    const autoridade = servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
    expect(await autoridade.possuiBase(T, r.pessoaId, "marketing_proprio", E)).toBe(true);
    expect(await autoridade.possuiBase(T, r.pessoaId, "marketing_proprio", faker.string.uuid())).toBe(false);
    await coreRouter
      .createCaller(ctx())
      .consentimentos.revogar({ pessoaId: r.pessoaId, finalidade: "marketing_proprio", empresaId: E });
    expect(await autoridade.possuiBase(T, r.pessoaId, "marketing_proprio", E)).toBe(false);
    await pessoas.servico.revogarConsentimento(T, r.pessoaId, E, "marketing_proprio", "titular");
    expect(await autoridade.possuiBase(T, r.pessoaId, "marketing_proprio", E)).toBe(false);
    expect(await autoridade.possuiBase(B, r.pessoaId, "marketing_proprio", E)).toBe(false);
    await expect(
      crmRouter
        .createCaller(ctx(T, ["crm.ler"]))
        .contato.reservar({ pessoaId: r.pessoaId, empresaId: E, chave: "manual-teste", canal: "telefone" }),
    ).rejects.toThrow(/Permissão/);
    await expect(
      crmRouter
        .createCaller(ctx())
        .contato.reservar({ pessoaId: r.pessoaId, empresaId: E, chave: "manual-teste", canal: "telefone" }),
    ).rejects.toThrow(/consentimento/);
  }, 30_000);

  it("revogação no Core vale mesmo se o sistema de origem reenviar o cadastro com a concessão antiga", async () => {
    const { pessoas, servicos, ctx } = await preparar();
    const registro = {
      empresaId: E,
      empresaTipo: "imobiliaria" as const,
      empresaNome: "Imobiliária",
      sistema: "teste",
      idExterno: "cliente-resync",
      nome: faker.person.fullName(),
      consentimentos: [
        { finalidade: "compartilhamento_grupo" as const, situacao: "concedido" as const, canal: "site" },
      ],
    };
    const r = await pessoas.servico.identificar(T, registro, "teste");
    const autoridade = servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
    expect(await autoridade.possuiBase(T, r.pessoaId, "compartilhamento_grupo")).toBe(true);
    await coreRouter
      .createCaller(ctx())
      .consentimentos.revogar({ pessoaId: r.pessoaId, finalidade: "compartilhamento_grupo" });
    expect(await autoridade.possuiBase(T, r.pessoaId, "compartilhamento_grupo")).toBe(false);
    // Uma hora depois a origem sincroniza de novo com a flag antiga.
    await new Promise((ok) => setTimeout(ok, 5));
    await pessoas.servico.identificar(T, registro, "teste");
    expect(await autoridade.possuiBase(T, r.pessoaId, "compartilhamento_grupo")).toBe(false);
  }, 30_000);

  it("dez reservas concorrentes entre empresas autorizam uma única abordagem e repetição não duplica", async () => {
    const { servicos, pg, db } = await preparar();
    const contatos = servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS);
    const pessoaId = faker.string.uuid();
    const pedidos = Array.from({ length: 10 }, (_, n) => ({
      pessoaId,
      empresaId: n % 2 ? E : B,
      canal: "telefone",
      chave: `contato-teste:${n}`,
    }));
    const resultados = await Promise.all(pedidos.map((p) => contatos.reservar(T, p)));
    expect(resultados.filter((r) => r.permitido)).toHaveLength(1);
    const vencedor = pedidos[resultados.findIndex((r) => r.permitido)]!;
    expect(await contatos.reservar(T, vencedor)).toMatchObject({ permitido: true, estado: "reservado" });
    await expect(contatos.reservar(T, { ...vencedor, empresaId: faker.string.uuid() })).rejects.toThrow(/Chave/);
    await contatos.confirmar(T, vencedor.chave);
    const reiniciado = criarServicoContatos(db, servicos);
    expect(await reiniciado.consultar(T, pessoaId)).toMatchObject({ permitido: false });
    expect(await contatos.consultar(T, pessoaId)).toMatchObject({ permitido: false });
    expect(await contatos.consultar(B, pessoaId)).toMatchObject({ permitido: true });
    await pg.exec(`RESET ROLE`);
    expect((await pg.query("select count(*)::int as quantidade from crm.contato_reserva")).rows).toEqual([
      { quantidade: 1 },
    ]);
  }, 30_000);

  it("reserva esquecida bloqueia por até 24 h e depois conta como contato, sem travar a pessoa para sempre", async () => {
    const { db, servicos } = await preparar();
    let instante = new Date("2026-10-23T12:00:00Z");
    const contatos = criarServicoContatos(db, servicos, () => instante);
    const pessoaId = faker.string.uuid();
    const pedido = { pessoaId, empresaId: E, canal: "telefone", chave: "manual:esquecida" };
    expect(await contatos.reservar(T, pedido)).toMatchObject({ permitido: true, estado: "reservado" });
    // Ninguém confirmou nem cancelou: dentro de 24 h o grupo não aborda de novo.
    instante = new Date(instante.getTime() + 23 * 3_600_000);
    expect(await contatos.consultar(T, pessoaId)).toMatchObject({
      permitido: false,
      motivo: expect.stringContaining("reservado"),
    });
    // Depois de 24 h a reserva conta como contato feito: libera só quando cumprir o intervalo de 48 h.
    instante = new Date(instante.getTime() + 2 * 3_600_000);
    expect(await contatos.consultar(T, pessoaId)).toMatchObject({
      permitido: false,
      motivo: expect.stringContaining("48h"),
    });
    instante = new Date(instante.getTime() + 24 * 3_600_000);
    expect(await contatos.consultar(T, pessoaId)).toMatchObject({ permitido: true });
  }, 30_000);

  it("confirmação usa a pessoa canônica atual, mesmo após unificar cadastros", async () => {
    const { db } = await preparar();
    const servicos = new RegistroServicos();
    const antiga = faker.string.uuid();
    const canonica = faker.string.uuid();
    let unificada = false;
    servicos.registrar("pessoas.identidade", {
      resolver: async (_t: string, p: string) =>
        unificada && (p === antiga || p === canonica)
          ? { pessoaId: canonica, aliases: [canonica, antiga] }
          : { pessoaId: p, aliases: [p] },
    });
    const contatos = criarServicoContatos(db, servicos);
    const pedido = { pessoaId: antiga, empresaId: E, canal: "whatsapp", chave: "canais:unificacao" };
    expect(await contatos.reservar(T, pedido)).toMatchObject({ permitido: true });
    unificada = true;
    // Confirmar e, ao mesmo tempo, tentar nova reserva pela pessoa canônica: a cota continua única.
    const [, outra] = await Promise.all([
      contatos.confirmar(T, pedido.chave),
      contatos.reservar(T, { ...pedido, pessoaId: canonica, chave: "canais:unificacao-2" }),
    ]);
    expect(outra).toMatchObject({ permitido: false });
    expect(await contatos.consultar(T, canonica)).toMatchObject({ permitido: false });
  }, 30_000);

  it("aliases da mesma pessoa compartilham histórico e chave; confirmação tardia não perde consumo", async () => {
    const { db } = await preparar();
    const servicos = new RegistroServicos();
    const pessoa = faker.string.uuid();
    const alias = faker.string.uuid();
    servicos.registrar("pessoas.identidade", {
      resolver: async () => ({ pessoaId: pessoa, aliases: [pessoa, alias] }),
    });
    const contatos = criarServicoContatos(db, servicos);
    const pedido = { pessoaId: alias, empresaId: E, canal: "whatsapp", chave: "canais:confirmacao-tardia" };
    expect(await contatos.reservar(T, pedido)).toMatchObject({ permitido: true });
    expect(await contatos.consultar(T, pessoa)).toMatchObject({ permitido: false });
    // A origem confirmou, mas a atualização SQL pode ter sido interrompida.
    servicos.registrar("canais.contatos", {
      listar: async () => [{ ...pedido, ocorridaEm: new Date(), pendente: false }],
    });
    expect(await contatos.reservar(T, pedido)).toMatchObject({ permitido: true, estado: "confirmado" });
    expect(await contatos.consultar(T, pessoa)).toMatchObject({
      permitido: false,
      motivo: expect.stringContaining("48h"),
    });
  }, 30_000);
});
