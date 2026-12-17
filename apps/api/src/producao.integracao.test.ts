import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { criarModuloConstrutora, SinapiMemoria } from "@plataforma/mod-construtora";
import { moduloCore } from "@plataforma/mod-core";
import { AcoesComerciais, FichasCliente, fichaClienteSchema } from "@plataforma/mod-crm";
import {
  ArmazenamentoMemoria,
  criarModuloDocumentos,
  ServicoAssinaturas,
  ServicoDocumentos,
} from "@plataforma/mod-documentos";
import { imoveisDemonstracao, RepositorioPostgres } from "@plataforma/mod-imobiliaria";
import { pessoasRouterLegado } from "@plataforma/mod-pessoas";
import {
  CadastroLocacao,
  EmissoesCobranca,
  LocacoesPostgres,
  MesaCredito,
  ServicoPortal,
} from "@plataforma/mod-portal";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { capacidadeBanco, opcoesPoolBanco } from "./capacidade-banco.ts";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";
import { concederPermissoesRuntime } from "./permissoes-runtime.ts";
import { prontidao, validarPapelBanco } from "./producao.ts";
import { codigoTemporal, ServicoSegundoFator } from "./segundo-fator.ts";
import { ServicoUsuarios } from "./usuarios.ts";

const url = process.env.POSTGRES_TESTE_URL;
describe.skipIf(!url)("Produção com Postgres real isolado", () => {
  let admin: ReturnType<typeof conectar>, outra: ReturnType<typeof conectar>, app: ReturnType<typeof conectar>;
  const tenant = "00000000-0000-4000-8000-000000000001",
    outroTenant = "00000000-0000-4000-8000-000000000002",
    empresa = "00000000-0000-4000-8000-000000000011";
  beforeAll(async () => {
    const u = new URL(url!);
    if (
      !u.pathname.startsWith("/nossaguimaraes_teste_") ||
      u.hostname !== "localhost" ||
      !/^\/tmp\/nossaguimaraes-prd-[a-zA-Z0-9]+\/socket$/.test(u.searchParams.get("host") ?? "")
    )
      throw new Error("A integração só aceita o banco temporário local do teste.");
    admin = conectar(url!);
    outra = conectar(url!);
    const role = `portal_teste_${process.pid}`;
    await admin.pool.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOBYPASSRLS`);
    u.username = role;
    app = conectar(u.toString());
  });
  afterAll(async () => {
    await app?.pool.end();
    await outra?.pool.end();
    await admin?.pool.end();
  });
  it("serializa dois migradores e não executa os mesmos arquivos duas vezes", async () => {
    const resultados = await Promise.all([
      aplicarMigracoes(admin.pool, pastasMigracoes(), () => {}),
      aplicarMigracoes(outra.pool, pastasMigracoes(), () => {}),
    ]);
    const lista = await admin.pool.query("select nome from public.migracao_aplicada");
    expect(resultados.reduce((a, b) => a + b, 0)).toBe(lista.rowCount);
    expect(resultados).toContain(0);
    expect(lista.rowCount).toBeGreaterThan(0);
    expect(new Set(lista.rows.map((r) => r.nome)).size).toBe(lista.rowCount);
    const role = new URL(app.pool.options.connectionString!).username;
    await concederPermissoesRuntime(admin.pool, role);
  });
  it("verifica migrations com runtime sem DDL nem bypass de RLS", async () => {
    expect(await verificarMigracoes(app.pool, pastasMigracoes())).toBeGreaterThan(0);
    await expect(validarPapelBanco(admin.pool)).rejects.toThrow("SUPERUSER");
    await expect(validarPapelBanco(app.pool)).resolves.toBeUndefined();
    await expect(app.pool.query("create table portal.proibida(id int)")).rejects.toThrow();
    expect(await prontidao([app.pool])).toBe(true);
  });
  it("valida a empresa no cadastro legado com Postgres real e não deixa gravação parcial", async () => {
    await admin.pool.query(
      "INSERT INTO core.tenants(id,nome) VALUES ($1,'Grupo fictício A'),($2,'Grupo fictício B') ON CONFLICT DO NOTHING",
      [tenant, outroTenant],
    );
    const empresaOutra = "00000000-0000-4000-8000-000000000012";
    await admin.pool.query(
      "INSERT INTO core.empresas(id,tenant_id,tipo,razao_social,cnpj) VALUES ($1,$2,'imobiliaria','Empresa fictícia A','00000000000001'),($3,$4,'imobiliaria','Empresa fictícia B','00000000000002') ON CONFLICT DO NOTHING",
      [empresa, tenant, empresaOutra, outroTenant],
    );
    const eventos = new BarramentoMemoria(),
      servicos = new RegistroServicos();
    await moduloCore.iniciar?.({ db: app.banco, eventos, servicos });
    const chamar = pessoasRouterLegado.createCaller({
      tenantId: tenant,
      usuarioId: "operador-ficticio",
      permissoes: new Set(["pessoas.gravar", "pessoas.ler"]),
      db: app.banco,
      eventos,
      servicos,
    });
    const nome = faker.person.fullName();
    await expect(
      chamar.criar({
        nome,
        contatos: [{ tipo: "email", valor: faker.internet.email() }],
        vinculo: { empresaId: empresaOutra, papel: "fornecedor" },
      }),
    ).rejects.toThrow("Empresa não disponível neste contexto");
    expect(await chamar.buscar({ termo: nome })).toEqual([]);
    const criada = await chamar.criar({ nome, vinculo: { empresaId: empresa, papel: "fornecedor" } });
    expect((await chamar.perfil({ pessoaId: criada.id }))?.vinculos).toEqual(
      expect.arrayContaining([expect.objectContaining({ empresaId: empresa })]),
    );
  });
  it("recusa empresa de outro tenant nas entradas documentais antes de gravar", async () => {
    const eventos = new BarramentoMemoria(),
      servicos = new RegistroServicos();
    await moduloCore.iniciar?.({ db: app.banco, eventos, servicos });
    const armazenamento = new ArmazenamentoMemoria();
    const documentos = criarModuloDocumentos({
      repositorio: new RegistrosPostgres(app.banco, "documentos"),
      armazenamento,
    });
    const chamar = documentos.router.createCaller({
      tenantId: tenant,
      usuarioId: "operador-ficticio",
      permissoes: new Set(["*"]),
      db: app.banco,
      eventos,
      servicos,
    });
    const pessoaId = "00000000-0000-4000-8000-000000000071";
    for (const empresaId of ["00000000-0000-4000-8000-000000000012", "00000000-0000-4000-8000-000000000099"]) {
      await expect(
        chamar.enviar({
          pessoaId,
          empresaId,
          tipo: "rg",
          nomeArquivo: "teste-ficticio.pdf",
          mime: "application/pdf",
          conteudoBase64: Buffer.from("%PDF-1.4\\nFicticio").toString("base64"),
        }),
      ).rejects.toThrow("Empresa não disponível neste contexto.");
      await expect(chamar.dossies.criar({ jornada: "compra", titulo: "Teste fictício", empresaId })).rejects.toThrow(
        "Empresa não disponível neste contexto.",
      );
    }
    expect(await chamar.listar({ pessoaId })).toEqual([]);
    expect(armazenamento.quantidade).toBe(0);
    const dossie = await chamar.dossies.criar({
      jornada: "compra",
      titulo: "Empresa confirmada fictícia",
      empresaId: empresa,
    });
    expect((await chamar.dossies.detalhar({ id: dossie.id })).dossie.empresaId).toBe(empresa);
  });
  it("consome recuperação MFA atomicamente em duas conexões PostgreSQL com isolamento", async () => {
    const segundaConexao = conectar(app.pool.options.connectionString!);
    try {
      const segredo = "chave-ficticia-exclusiva-teste-segundo-fator";
      const repo = new RegistrosPostgres(app.banco, "acesso");
      const um = new ServicoSegundoFator({ repositorio: repo, segredo });
      const dois = new ServicoSegundoFator({
        repositorio: new RegistrosPostgres(segundaConexao.banco, "acesso"),
        segredo,
      });
      const usuarios = new ServicoUsuarios(repo, um);
      const site = "mfa-ficticio",
        senha = "senha-ficticia-segundo-fator-pg";
      await usuarios.inicializar(tenant, site, "teste", senha);
      const [u] = await usuarios.listar(tenant, site);
      const c = { tenant, site, usuarioId: u!.id, versao: u!.versao };
      const p = await usuarios.prepararSegundoFator(c, senha);
      const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      const bits = [...p.chave].map((x) => alfabeto.indexOf(x).toString(2).padStart(5, "0")).join("");
      const bytes = Buffer.from(bits.match(/.{8}/g)!.map((x) => Number.parseInt(x, 2)));
      const r = await um.confirmar(c, codigoTemporal(bytes, Math.floor(Date.now() / 30_000)));
      const resultados = await Promise.all(
        [um, dois].map((m) => m.verificarEntrada(tenant, site, u!.id, r.versao, r.codigosRecuperacao[0]!)),
      );
      expect(resultados.filter(Boolean)).toHaveLength(1);
      const futuro = codigoTemporal(bytes, Math.floor(Date.now() / 30_000) + 1);
      expect(
        (await Promise.all([um, dois].map((m) => m.verificarEntrada(tenant, site, u!.id, r.versao, futuro)))).filter(
          Boolean,
        ),
      ).toHaveLength(1);
      let relogioLogin = Date.now();
      const loginUm = new ServicoUsuarios(repo, um, () => relogioLogin);
      const loginDois = new ServicoUsuarios(
        new RegistrosPostgres(segundaConexao.banco, "acesso"),
        dois,
        () => relogioLogin,
      );
      for (let i = 0; i < 8; i++)
        expect(await loginUm.autenticar(tenant, site, "teste", "senha-ficticia-incorreta")).toBeNull();
      expect(await loginDois.autenticar(tenant, site, "teste", senha, r.codigosRecuperacao[1]!)).toBeNull();
      relogioLogin += 15 * 60_000 + 1;
      expect(await loginDois.autenticar(tenant, site, "teste", senha, r.codigosRecuperacao[1]!)).not.toBeNull();

      expect(await dois.verificarEntrada(tenant, site, u!.id, r.versao, r.codigosRecuperacao[0]!)).toBe(false);
      expect(await usuarios.validar(tenant, site, u!.id, c.versao)).toBeNull();
      await expect(dois.estado({ ...c, tenant: outroTenant, versao: r.versao })).rejects.toThrow();
      expect(await repo.transacao(outroTenant, (tx) => tx.obter("segundo_fator", u!.id))).toBeNull();
    } finally {
      await segundaConexao.pool.end();
    }
  }, 20_000);
  it("persiste a ficha de mídia no Postgres real e isola leituras por tenant", async () => {
    const repo = new RepositorioPostgres(app.banco);
    const original = imoveisDemonstracao()[0]!;
    const imovel = {
      ...original,
      id: "00000000-0000-4000-8000-000000000051",
      tenantId: tenant,
      empresaId: empresa,
      videos: [
        {
          url: "https://example.com/video-ficticio.mp4",
          titulo: "Visita fictícia",
          descricao: "Ambientes fictícios",
          categoria: "visita_completa" as const,
          ordem: 0,
        },
      ],
      fichaDetalhada: { andar: 0, elevador: false, ambientes: [{ nome: "Sala fictícia", area: 20, descricao: "" }] },
    };
    await repo.salvarImovel(imovel);
    expect((await repo.obterImovel(tenant, imovel.id))?.videos).toEqual(imovel.videos);
    expect((await repo.obterImovel(tenant, imovel.id))?.fichaDetalhada).toEqual(imovel.fichaDetalhada);
    expect(await repo.obterImovel(outroTenant, imovel.id)).toBeNull();
  });
  it("runtime consulta os schemas IA e Cliente 360 sem receber DDL", async () => {
    // O pool pode reutilizar uma conexão cuja configuração local de tenant foi limpa no commit anterior.
    await comTenant(app.banco, tenant, async (b) => {
      await expect(b.execute(sql`select count(*) from ia.registro`)).resolves.toBeDefined();
      await expect(b.execute(sql`select count(*) from pessoas.registro_fonte`)).resolves.toBeDefined();
    });
    await expect(app.pool.query("create table ia.nao_permitida(id int)")).rejects.toThrow();
    await expect(app.pool.query("create table pessoas.nao_permitida(id int)")).rejects.toThrow();
  });
  it("persiste ações comerciais com concorrência, RLS e pausa por empresa", async () => {
    const ator = "00000000-0000-4000-8000-000000000021";
    const repo = new RegistrosPostgres(app.banco, "crm");
    const motor = new AcoesComerciais(repo, () => new Date("2026-10-22T15:00:00Z"));
    await motor.sincronizar(tenant, empresa, "imobiliaria", [
      {
        origem: "imobiliaria",
        referenciaId: "lead-pg-ficticio",
        classe: "primeiro_contato",
        responsavelId: ator,
        pessoaId: null,
        criadaEm: "2026-10-22T14:50:00Z",
        versaoOrigem: "v1",
      },
    ]);
    const acao = (await motor.painel(tenant, empresa)).acoes[0]!;
    const segunda = new AcoesComerciais(new RegistrosPostgres(app.banco, "crm"));
    const comandos = await Promise.allSettled(
      ["concorrencia-a", "concorrencia-b"].map((chave) =>
        segunda.comandar(tenant, empresa, ator, { id: acao.id, versao: 1, chave, acao: "concluir" }),
      ),
    );
    expect(comandos.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await segunda.painel(tenant, empresa)).metricas.concluidas).toBe(1);
    expect((await segunda.painel(outroTenant, empresa)).metricas.total).toBe(0);
    expect((await segunda.painel(tenant, "00000000-0000-4000-8000-000000000099")).metricas.total).toBe(0);
    await segunda.configurar(tenant, empresa, ator, false);
    expect((await motor.painel(tenant, empresa)).ativa).toBe(false);
    const tabela = await admin.pool.query(
      "select relforcerowsecurity from pg_class where oid='crm.registro'::regclass",
    );
    expect(tabela.rows[0].relforcerowsecurity).toBe(true);
    await expect(app.pool.query("alter table crm.registro disable row level security")).rejects.toThrow();
  });

  it("persiste mesa de crédito com RLS e atualização concorrente entre conexões", async () => {
    const e = { tenant, empresa, ator: "analista-ficticio" };
    const repo = new RegistrosPostgres(app.banco, "portal"),
      portal = new ServicoPortal(repo, true);
    const { cliente } = await portal.convidar(e, {
      nome: "Cliente fictício da mesa PG",
      login: "mesa-pg-ficticia",
      papel: "comprador",
    });
    const mesa = new MesaCredito(repo, true);
    const d = await mesa.criar(e, {
      clienteId: cliente.id,
      produto: "imobiliario",
      referencia: "Imóvel fictício PG",
      responsavel: "Equipe fictícia",
      prazo: "2026-12-01",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    });
    const segunda = new MesaCredito(new RegistrosPostgres(app.banco, "portal"), true);
    const comando = { versao: 1, acao: "anotar" as const, evidencia: "Concorrência fictícia em Postgres real" };
    const resultados = await Promise.allSettled([mesa.comandar(e, d.id, comando), segunda.comandar(e, d.id, comando)]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await segunda.listar(e)).find((r) => r.id === d.id)?.historico).toHaveLength(2);
    expect(await segunda.listar({ ...e, tenant: outroTenant })).toEqual([]);
    expect(await segunda.listar({ ...e, empresa: "00000000-0000-4000-8000-000000000099" })).toEqual([]);
  });
  it("mantém conta e liquidação após reconectar e bloqueia outro tenant", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal"),
      s = new ServicoPortal(repo, true),
      e = { tenant, empresa, ator: "integracao-ficticia" };
    const c = await s.convidar(e, {
      nome: "Cliente fictício Postgres real",
      login: "postgres-real",
      papel: "comprador",
    });
    await s.ativar(tenant, empresa, c.codigo, "Senha-ficticia-integracao");
    const cob = await s.cobrar(e, {
      clienteId: c.cliente.id,
      descricao: "Parcela fictícia real PG",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    await Promise.all(
      [1, 2].map(() =>
        s.conciliar(e, cob.id, {
          tipo: "liquidacao",
          referencia: "PG-REAL-1",
          valorCentavos: 10000,
          data: "2026-10-21",
          evidencia: "Liquidação fictícia conferida no teste",
        }),
      ),
    );
    const nova = conectar(app.pool.options.connectionString!);
    try {
      const segunda = new ServicoPortal(new RegistrosPostgres(nova.banco, "portal"), true);
      const login = (await segunda.entrar(tenant, empresa, "postgres-real", "Senha-ficticia-integracao"))!;
      const p = await segunda.painel((await segunda.validar(login.token))!);
      expect(p.cobrancas[0]?.situacao).toBe("paga");
      expect(p.movimentos).toHaveLength(1);
      expect((await segunda.resumo({ ...e, tenant: outroTenant })).clientes).toEqual([]);
    } finally {
      await nova.pool.end();
    }
    const client = await app.pool.connect();
    try {
      await client.query("begin");
      await client.query("select set_config('app.tenant_id',$1,true)", [outroTenant]);
      expect((await client.query("select * from portal.registro")).rows).toEqual([]);
      await expect(
        client.query("insert into portal.registro(tenant_id,tipo,id,payload) values($1,'teste','invasao','{}')", [
          tenant,
        ]),
      ).rejects.toThrow();
      await client.query("rollback");
    } finally {
      client.release();
    }
  });
  it("persiste emissão incerta e recupera o vínculo sem reenviar ao banco", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal"),
      s = new ServicoPortal(repo, true),
      e = { tenant, empresa, ator: "equipe-ficticia" };
    const c = await s.convidar(e, { nome: "Cliente fictício de emissão", login: "pg-emissao", papel: "comprador" });
    const cob = await s.cobrar(e, {
      clienteId: c.cliente.id,
      descricao: "Cobrança fictícia de emissão",
      valorCentavos: 10000,
      vencimento: "2026-12-01",
      natureza: "receber",
    });
    const entrada = {
      cobrancaId: cob.id,
      conexaoId: "00000000-0000-4000-8000-000000000099",
      clienteExterno: "cus_ficticio",
      forma: "PIX" as const,
      valorCentavos: 10000,
      vencimento: cob.vencimento,
      descricao: cob.descricao,
    };
    let chamadas = 0;
    const emissor = {
      emitir: async () => {
        chamadas++;
        throw new Error("timeout fictício");
      },
      recuperar: async () => null,
    };
    expect((await new EmissoesCobranca(repo, true).executar(e, entrada, emissor)).situacao).toBe("incerta");
    await expect(s.cancelarCobranca(e, cob.id, "Cancelamento fictício com emissão pendente")).rejects.toThrow();
    const pago = {
      id: "pay_pg_ficticio",
      cliente: "cus_ficticio",
      valorCentavos: 10000,
      vencimento: cob.vencimento,
      situacao: "aberta" as const,
      ambiente: "homologacao" as const,
    };
    const r = await new EmissoesCobranca(repo, true).executar(e, entrada, { ...emissor, recuperar: async () => pago });
    expect(r.situacao).toBe("emitida");
    expect(chamadas).toBe(1);
    expect((await s.buscarCobranca(e, cob.id)).externa?.id).toBe(pago.id);
  });
  it("reverte transação e recusa migration adulterada no banco real", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal");
    await expect(
      repo.transacao(tenant, async (tx) => {
        await tx.salvar("teste", "rollback", empresa, { valor: 1 });
        throw new Error("falha-ficticia");
      }),
    ).rejects.toThrow();
    expect(await repo.transacao(tenant, (tx) => tx.obter("teste", "rollback"))).toBeNull();
    const dir = mkdtempSync(join(tmpdir(), "prd-hash-"));
    const arquivo = join(dir, "0001_integridade.sql");
    writeFileSync(arquivo, "create table public.integridade_producao(id int);");
    await aplicarMigracoes(admin.pool, [{ modulo: "integridade", dir }], () => {});
    writeFileSync(arquivo, "create table public.integridade_producao(id bigint);");
    await expect(aplicarMigracoes(admin.pool, [{ modulo: "integridade", dir }], () => {})).rejects.toThrow("alterada");
  });
  it("aguarda uma conexão ocupada além de cinco segundos sem ampliar o pool", async () => {
    const limitado = conectar(url!, opcoesPoolBanco({ DB_POOL_MAX: "1" }));
    const retido = await limitado.pool.connect();
    let liberado = false;
    const liberar = () => {
      if (!liberado) {
        liberado = true;
        retido.release();
      }
    };
    const timer = setTimeout(liberar, 5500);
    try {
      const inicio = Date.now();
      const resultado = await limitado.pool.query<{ valor: number }>("select 1::integer as valor");
      expect(resultado.rows[0]?.valor).toBe(1);
      expect(Date.now() - inicio).toBeGreaterThanOrEqual(5000);
      expect(limitado.pool.totalCount).toBe(1);
    } finally {
      clearTimeout(timer);
      liberar();
      await limitado.pool.end();
    }
  }, 20000);
  it("limita concorrência real do pool e expõe somente contagens de capacidade", async () => {
    const limitado = conectar(url!, { maximoConexoes: 2 });
    let simultaneas = 0,
      pico = 0;
    try {
      await Promise.all(
        Array.from({ length: 6 }, async () => {
          const cliente = await limitado.pool.connect();
          simultaneas++;
          pico = Math.max(pico, simultaneas);
          try {
            await cliente.query("select pg_sleep(0.02)");
          } finally {
            simultaneas--;
            cliente.release();
          }
        }),
      );
      expect(pico).toBe(2);
      expect(limitado.pool.totalCount).toBeLessThanOrEqual(2);
      const capacidade = await capacidadeBanco(limitado.pool);
      expect(capacidade.limiteConexoes).toBeGreaterThan(0);
      expect(capacidade.conexoesEmUso).toBeGreaterThan(0);
      expect(capacidade.poolsPorInstancia).toBe(3);
    } finally {
      await limitado.pool.end();
    }
  });
  it("ficha CRM persiste revisões e interações com RLS e conflito concorrente", async () => {
    const repo = new RegistrosPostgres(app.banco, "crm"),
      fichas = new FichasCliente(repo),
      pessoa = "00000000-0000-4000-8000-000000000081",
      id = "00000000-0000-4000-8000-000000000082";
    const dados = fichaClienteSchema.parse({
      objetivo: "locar",
      responsavelId: pessoa,
      proximaAcao: "Conferir UC fictícia",
      prazoAcao: new Date().toISOString(),
      captacao: { energiaUc: "UC-FICTICIA-PG", samaeUc: "UC-SAMAE-FICTICIA-PG" },
    });
    await fichas.salvar(tenant, empresa, pessoa, pessoa, { chave: id, versao: 0, dados });
    const outraInstancia = new FichasCliente(new RegistrosPostgres(app.banco, "crm"));
    expect((await outraInstancia.listar(tenant, empresa, pessoa))[0]?.dados.captacao?.energiaUc).toBe("UC-FICTICIA-PG");
    expect(await outraInstancia.listar(outroTenant, empresa, pessoa)).toHaveLength(0);
    expect(await outraInstancia.listar(tenant, outroTenant, pessoa)).toHaveLength(0);
    const resultados = await Promise.allSettled(
      [1, 2].map(() => fichas.salvar(tenant, empresa, pessoa, pessoa, { chave: id, versao: 1, dados })),
    );
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await fichas.historico(tenant, empresa, pessoa, id)).toHaveLength(2);
    await fichas.registrarInteracao(tenant, empresa, pessoa, pessoa, {
      chave: pessoa,
      tipo: "ligacao",
      direcao: "recebido",
      resumo: "Conversa fictícia persistente",
      ocorridoEm: new Date().toISOString(),
    });
    expect(await outraInstancia.interacoes(tenant, empresa, pessoa)).toHaveLength(1);
  });
  it("contrato locatício normalizado preserva partes, revisão, histórico e RLS", async () => {
    const fonte = { pessoa: async () => true, imovel: async () => true };
    const a = new CadastroLocacao(new LocacoesPostgres(app.banco), fonte, true);
    const b = new CadastroLocacao(new LocacoesPostgres(outra.banco), fonte, true);
    const e = { tenant, empresa, ator: "equipe-ficticia" };
    const id = faker.string.uuid();
    const dados = {
      referencia: "LOC-PG",
      imovelId: faker.string.uuid(),
      partes: [{ pessoaId: faker.string.uuid(), papel: "locador" as const, percentualRepasse: 10000 }],
    };
    const c = await a.salvar(e, { id, revisao: 0, dados });
    expect(c.revisao).toBe(1);
    const [x, y] = await Promise.allSettled([
      a.salvar(e, { id, revisao: 1, dados }),
      b.salvar(e, { id, revisao: 1, dados }),
    ]);
    expect([x, y].filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await b.obter(e, id))?.partes).toEqual(dados.partes);
    expect((await a.historico(e, id)).filter((r) => r.acao === "salvar")).toHaveLength(2);
    expect(await a.obter({ ...e, empresa: faker.string.uuid() }, id)).toBeNull();
    expect(await a.obter({ ...e, tenant: outroTenant }, id)).toBeNull();
    await comTenant(app.banco, outroTenant, async (tx) => {
      const r = await tx.execute(sql`select id from portal.locacao_contrato where id=${id}::uuid`);
      expect(r.rows).toHaveLength(0);
    });
  });
  it("pesquisa locatícia PostgreSQL encontra antigos e não amplia curingas ou empresa", async () => {
    const e = { tenant, empresa: faker.string.uuid(), ator: "equipe-ficticia" };
    const repo = new LocacoesPostgres(app.banco);
    const servico = new CadastroLocacao(repo, { pessoa: async () => true, imovel: async () => true }, true);
    const antigo = await servico.salvar(e, {
      id: faker.string.uuid(),
      revisao: 0,
      dados: { referencia: "Antigo 100% _ TGA" },
    });
    await repo.transacao(e, async (tx) => {
      for (let i = 1; i <= 101; i++)
        await tx.salvar({
          ...antigo,
          id: faker.string.uuid(),
          referencia: `PESQUISA-FICTICIA ${i}`,
          atualizadoEm: "2027-01-01T00:00:00Z",
        });
    });
    const outraEmpresa = { ...e, empresa: faker.string.uuid() };
    await servico.salvar(outraEmpresa, {
      id: faker.string.uuid(),
      revisao: 0,
      dados: { referencia: "Antigo 100% _ TGA" },
    });
    const paginas = await Promise.all([1, 2, 3].map((pagina) => servico.pesquisar(e, { pagina, tamanho: 50 })));
    expect(paginas.map((p) => p.itens.length)).toEqual([50, 50, 2]);
    expect(paginas[0]!.total).toBe(102);
    expect(new Set(paginas.flatMap((p) => p.itens.map((c) => c.id))).size).toBe(102);
    expect((await servico.pesquisar(e, { texto: "antigo 100% _ tga" })).itens.map((c) => c.id)).toEqual([antigo.id]);
    expect((await servico.pesquisar(e, { texto: "%" })).total).toBe(1);
    expect((await servico.pesquisar(e, { texto: "_" })).total).toBe(1);
    expect((await servico.pesquisar({ ...e, tenant: outroTenant }, {})).total).toBe(0);
    expect((await servico.pesquisar({ ...e, empresa: faker.string.uuid() }, {})).total).toBe(0);
  });
  it("despesa e fechamento persistem com concorrência e prévia exata entre duas conexões", async () => {
    const e = { tenant, empresa: faker.string.uuid(), ator: "operador-ficticio" };
    const a = new ServicoPortal(new RegistrosPostgres(app.banco, "portal"), true);
    const b = new ServicoPortal(new RegistrosPostgres(outra.banco, "portal"), true);
    const pessoaId = faker.string.uuid();
    const { cliente } = await a.convidar(e, {
      nome: "Locatário fictício PG",
      login: "locacao-concorrente-pg",
      papel: "locatario",
      pessoaId,
    });
    const cadastro = new CadastroLocacao(
      new LocacoesPostgres(app.banco),
      {
        pessoa: async () => true,
        imovel: async () => true,
        publicar: (e, c, d) => a.publicarLocacao(e, c, d),
      },
      true,
    );
    const r = await cadastro.salvar(e, {
      id: faker.string.uuid(),
      revisao: 0,
      dados: {
        referencia: "DESPESA-PG-FICTICIA",
        imovelId: faker.string.uuid(),
        inicio: "2026-01-01",
        fim: "2027-12-31",
        valorAluguelCentavos: 10000,
        diaVencimento: 10,
        indice: "FIXO",
        mesReajuste: 1,
        garantiaTipo: "sem_garantia",
        taxaAdmTipo: "percentual",
        taxaAdmValor: 1000,
        taxaPrimeiraLocacaoCentavos: 0,
        partes: [
          { pessoaId, papel: "locatario" },
          { pessoaId: faker.string.uuid(), papel: "locador", percentualRepasse: 10000 },
        ],
      },
    });
    const contrato = await cadastro.publicar(e, r.id, 1, {
      clienteId: cliente.id,
      titulo: "Locação fictícia PG",
      texto: "Condições fictícias conferidas pela equipe.",
      primeiraCompetencia: "2026-02",
    });
    await a.confirmarContrato(e, contrato.id, {
      revisao: 1,
      data: "2026-01-01",
      evidencia: "Conferência fictícia PostgreSQL.",
    });
    const [cobranca] = await a.gerarMensalidades(e, {
      contratoId: contrato.id,
      revisaoContrato: 1,
      competenciaInicial: "2026-02",
      quantidade: 1,
      diaVencimento: 10,
      valorCentavos: 10000,
    });
    await a.conciliar(e, cobranca!.id, {
      referencia: "recebimento-ficticio-despesa",
      tipo: "liquidacao",
      data: "2026-02-10",
      valorCentavos: 10000,
      evidencia: "Comprovante fictício PostgreSQL.",
    });
    const alvo = { contratoId: contrato.id, competencia: "2026-02" };
    const previa = await a.apurarLocacao(e, alvo);
    const despesa = await a.registrarDespesaLocacao(e, {
      ...alvo,
      id: faker.string.uuid(),
      descricao: "Reparo fictício PG",
      valorCentavos: 1000,
      evidencia: "Documento fictício de autorização.",
    });
    await expect(b.fecharLocacao(e, { ...alvo, impressaoEsperada: previa.impressao })).rejects.toMatchObject({
      status: 409,
    });
    const decisoes = await Promise.allSettled([
      a.decidirDespesaLocacao(
        { ...e, ator: "revisor-ficticio-a" },
        { id: despesa.id, revisao: 1, acao: "aprovar", motivo: "Conferência fictícia pela segunda pessoa." },
      ),
      b.decidirDespesaLocacao(
        { ...e, ator: "revisor-ficticio-b" },
        { id: despesa.id, revisao: 1, acao: "aprovar", motivo: "Conferência fictícia concorrente." },
      ),
    ]);
    expect(decisoes.filter((d) => d.status === "fulfilled")).toHaveLength(1);
    expect(decisoes.find((d) => d.status === "rejected")).toMatchObject({ reason: { status: 409 } });
    const atual = await b.apurarLocacao(e, alvo);
    expect(atual.resultado?.liquidoCentavos).toBe(8000);
    expect(atual.despesas[0]!.revisao).toBe(2);
    const [f1, f2] = await Promise.all([
      a.fecharLocacao(e, { ...alvo, impressaoEsperada: atual.impressao }),
      b.fecharLocacao(e, { ...alvo, impressaoEsperada: atual.impressao }),
    ]);
    expect(f1).toEqual(f2);
    expect(f1.revisao).toBe(1);
    await b.decidirDespesaLocacao(
      { ...e, ator: "revisor-ficticio-a" },
      { id: despesa.id, revisao: 2, acao: "cancelar", motivo: "Cancelamento fictício após conferência." },
    );
    const alterada = await b.apurarLocacao(e, alvo);
    expect(alterada.fechamentoDesatualizado).toBe(true);
    await expect(a.fecharLocacao(e, { ...alvo, impressaoEsperada: alterada.impressao })).rejects.toMatchObject({
      status: 409,
    });
    await b.reabrirLocacao(
      { ...e, ator: "revisor-ficticio-b" },
      {
        ...alvo,
        impressaoEsperada: alterada.impressao,
        impressaoAnterior: f1.impressao,
        motivo: "Revisão fictícia do cancelamento da despesa.",
      },
    );
    const f3 = await a.fecharLocacao(e, { ...alvo, impressaoEsperada: alterada.impressao });
    expect(f3.resultado.liquidoCentavos).toBe(9000);
    expect((await b.historicoFechamentoLocacao(e, alvo)).map((f) => f.revisao)).toEqual([2, 1]);
    await expect(b.apurarLocacao({ ...e, empresa: faker.string.uuid() }, alvo)).rejects.toThrow();
  });
  it("mensalidades persistem uma vez em duas conexões sem lote parcial", async () => {
    const a = new ServicoPortal(new RegistrosPostgres(app.banco, "portal"), true);
    const b = new ServicoPortal(new RegistrosPostgres(outra.banco, "portal"), true);
    const e = { tenant, empresa, ator: "equipe-ficticia" };
    const { cliente } = await a.convidar(e, {
      nome: faker.person.fullName(),
      login: "mensalidade-pg",
      papel: "locatario",
    });
    const contrato = await a.contrato(e, {
      clienteId: cliente.id,
      referencia: "REC-PG",
      titulo: "Contrato fictício",
      inicio: "2026-01-01",
      texto: "Condições fictícias para integração PostgreSQL.",
    });
    await a.confirmarContrato(e, contrato.id, {
      revisao: 1,
      data: "2026-01-01",
      evidencia: "Conferência fictícia de integração.",
    });
    const d = {
      contratoId: contrato.id,
      revisaoContrato: 1,
      competenciaInicial: "2026-02",
      quantidade: 2,
      diaVencimento: 31,
      valorCentavos: 12345,
    };
    const [x, y] = await Promise.all([a.gerarMensalidades(e, d), b.gerarMensalidades(e, d)]);
    expect(x.map((c) => c.id)).toEqual(y.map((c) => c.id));
    await expect(
      b.gerarMensalidades(e, { ...d, competenciaInicial: "2026-01", quantidade: 3, valorCentavos: 22222 }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await a.resumo(e)).cobrancas.filter((c) => c.contratoId === contrato.id)).toHaveLength(2);
    await expect(a.gerarMensalidades({ ...e, tenant: outroTenant }, d)).rejects.toMatchObject({ status: 404 });
  });
  it("portal persiste edição concorrente, histórico e restauração entre duas conexões", async () => {
    const servicoA = new ServicoPortal(new RegistrosPostgres(app.banco, "portal"), true);
    const servicoB = new ServicoPortal(new RegistrosPostgres(outra.banco, "portal"), true);
    const e = { tenant, empresa, ator: "equipe-ficticia-pg" };
    const c = await servicoA.convidar(e, { nome: "Cliente manutenção PG", login: "manutencao-pg", papel: "locatario" });
    const resultados = await Promise.allSettled([
      servicoA.editarCliente(e, c.cliente.id, { revisao: 1, nome: "Cliente revisado A", login: "manutencao-pg" }),
      servicoB.editarCliente(e, c.cliente.id, { revisao: 1, nome: "Cliente revisado B", login: "manutencao-pg" }),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(resultados.find((r) => r.status === "rejected")).toMatchObject({ reason: { status: 409 } });
    expect((await servicoB.resumo(e)).clientes.find((x) => x.id === c.cliente.id)?.revisaoCadastro).toBe(2);
    const contrato = await servicoA.contrato(e, {
      clienteId: c.cliente.id,
      referencia: "MAN-PG",
      titulo: "Locação fictícia PG",
      inicio: "2026-11-01",
      texto: "Texto original fictício PG",
    });
    const d = {
      revisao: 1,
      referencia: contrato.referencia,
      titulo: "Contrato corrigido PG",
      inicio: contrato.inicio,
      texto: "Texto corrigido fictício PG",
    };
    const edicoes = await Promise.allSettled([
      servicoA.editarContrato(e, contrato.id, d),
      servicoB.editarContrato(e, contrato.id, d),
    ]);
    expect(edicoes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await servicoB.versoesContrato(e, contrato.id)).versoes[0]?.contrato.texto).toBe(contrato.texto);
    await expect(servicoA.versoesContrato({ ...e, tenant: outroTenant }, contrato.id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(servicoA.versoesContrato({ ...e, empresa: outroTenant }, contrato.id)).rejects.toMatchObject({
      status: 404,
    });
    const base64 = Buffer.from("%PDF-1.4 ficticio PG").toString("base64");
    const doc = await servicoA.publicarDocumento(e, { clienteId: c.cliente.id, nome: "ficticio-pg.pdf", base64 });
    await servicoB.manterDocumento(e, doc.id, { revisao: 1, acao: "arquivar" });
    expect((await servicoA.resumo(e)).documentos.find((x) => x.id === doc.id)?.arquivado).toBe(true);
    await servicoA.manterDocumento(e, doc.id, { revisao: 2, acao: "restaurar" });
    expect((await servicoB.resumo(e)).documentos.find((x) => x.id === doc.id)?.arquivado).toBe(false);
  });
  it("serializa vínculo terreno/projeto em duas conexões, preserva histórico e isola empresas/tenants", async () => {
    const terreno = {
      id: "00000000-0000-4000-8000-000000000091",
      site: "guimaraes",
      codigo: "PG91",
      titulo: "Terreno fictício PostgreSQL",
      cidade: "Tangará da Serra",
      bairro: "Centro",
      slug: "terreno-pg-ficticio",
      areaTerreno: 300,
      precoVenda: 150000,
      atualizadoEm: null,
    };
    const segunda = conectar(app.pool.options.connectionString!);
    const modulo = (banco: typeof app.banco, empresaId = empresa) =>
      criarModuloConstrutora({
        repositorio: new RegistrosPostgres(banco, "construtora"),
        sinapi: new SinapiMemoria(),
        resolverEmpresa: async () => ({ id: empresaId, nome: "Construtora fictícia" }),
        terrenos: async () => [terreno],
      });
    const contexto = (tenantId = tenant) => ({
      tenantId,
      usuarioId: "teste-local",
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    try {
      const a = modulo(app.banco).router.createCaller(contexto()),
        b = modulo(segunda.banco).router.createCaller(contexto());
      const p = await a.projetosPrivados.salvar({
        nome: "Projeto fictício terreno PostgreSQL",
        cidade: terreno.cidade,
        empresaFonte: "Fonte fictícia",
        origem: "proprio",
        etapa: "Estudo",
        fonteUrl: "https://example.com/pg",
        referencia: "2026-01-01",
      });
      const entrada = {
        site: "guimaraes",
        projetoId: p.id,
        revisao: p.revisao,
        terrenoId: terreno.id,
        justificativa: "Estudo territorial explícito",
      };
      const r = await Promise.allSettled([
        a.projetosPrivados.vincularTerreno(entrada),
        b.projetosPrivados.vincularTerreno({ ...entrada, justificativa: "Segundo estudo simultâneo" }),
      ]);
      expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
      expect(r.filter((x) => x.status === "rejected")).toHaveLength(1);
      const salvo = (await b.projetosPrivados.listar()).find((x) => x.id === p.id)!;
      expect(salvo.revisao).toBe(2);
      expect(salvo.terrenoVinculo?.terreno?.id).toBe(terreno.id);
      expect(await a.projetosPrivados.historicoTerreno({ projetoId: p.id })).toHaveLength(1);
      await expect(
        modulo(app.banco)
          .router.createCaller(contexto(outroTenant))
          .projetosPrivados.historicoTerreno({ projetoId: p.id }),
      ).rejects.toThrow();
      await expect(
        modulo(app.banco, "00000000-0000-4000-8000-000000000099")
          .router.createCaller(contexto())
          .projetosPrivados.historicoTerreno({ projetoId: p.id }),
      ).rejects.toThrow();
    } finally {
      await segunda.pool.end();
    }
  });
  it("serializa a assinatura da captação em duas conexões e conclui o PDF persistido", async () => {
    const segunda = conectar(app.pool.options.connectionString!);
    const armazenamento = new ArmazenamentoMemoria();
    const servico = (banco: typeof app.banco) => {
      const repositorio = new RegistrosPostgres(banco, "documentos");
      return new ServicoAssinaturas({
        repositorio,
        armazenamento,
        documentos: new ServicoDocumentos({ repositorio, armazenamento }),
        pimenta: "segredo-ficticio-concorrencia-documental",
        chaveId: "teste-local",
        urlPublica: async () => "https://exemplo.invalid",
      });
    };
    try {
      const a = servico(app.banco),
        b = servico(segunda.banco);
      const n = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
      if (new Set(n).size === 1) n[0] = ((n[0] ?? 0) + 1) % 10;
      const dv = (v: number[]) => {
        const r = (v.reduce((s, d, i) => s + d * (v.length + 1 - i), 0) * 10) % 11;
        return r === 10 ? 0 : r;
      };
      const cpf = [...n, dv(n), dv([...n, dv(n)])].join("");
      const entrada = {
        titulo: "Autorização fictícia de teste local",
        texto: "Documento exclusivamente fictício para verificar persistência e concorrência.",
        origemCaptacao: { empresaId: empresa, pessoaId: faker.string.uuid(), fichaId: faker.string.uuid(), versao: 1 },
        signatarios: [{ nome: "Pessoa fictícia de teste", cpf, papel: "proprietario", canal: "presencial" as const }],
      };
      const resultados = await Promise.allSettled([
        a.criar(tenant, "equipe-ficticia", entrada, empresa),
        b.criar(tenant, "equipe-ficticia", entrada, empresa),
      ]);
      expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(resultados.filter((r) => r.status === "rejected")).toHaveLength(1);
      const sucesso = resultados.find((r) => r.status === "fulfilled");
      if (sucesso?.status !== "fulfilled") throw Error("Preparação fictícia não concluiu");
      const r = sucesso.value,
        link = r.links[0]!;
      const token = new URL(link.link).pathname.split("/assinar/")[1]!;
      const rede = { ip: "203.0.113.10", navegador: "Homologação fictícia local" };
      const codigo = await a.codigoPresencial(tenant, "equipe-ficticia", r.envelope.id, link.signatarioId);
      await b.abrir(tenant, token, rede);
      await b.assinar(tenant, token, { cpf, codigo: codigo.codigo, aceite: true }, rede);
      expect(await a.detalhar(tenant, r.envelope.id)).toMatchObject({ estado: "concluido", pdfPronto: true });
      const final = await b.pdfPublico(tenant, token);
      expect(await a.verificar(tenant, r.envelope.codigo, final.bytes)).toMatchObject({
        estado: "concluido",
        cadeiaIntegra: true,
        arquivo: { confere: "final" },
      });
      await expect(a.detalhar(outroTenant, r.envelope.id)).rejects.toThrow();
    } finally {
      await segunda.pool.end();
    }
  });
});
