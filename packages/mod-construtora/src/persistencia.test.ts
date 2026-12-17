import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as autoridade from "./carimbo-tempo-icp.ts";
import { criarModuloConstrutora, SinapiPostgres } from "./index.ts";
import { reservarNumeroCompra } from "./repositorio-helper.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const E = "00000000-0000-4000-8000-0000000000e1";
const agora = () => new Date("2026-10-21T15:00:00Z");
const TODAS = [
  "construtora.ler",
  "construtora.orcar",
  "construtora.planejar",
  "construtora.diario",
  "construtora.medir",
  "construtora.aprovar_medicao",
  "construtora.vender",
];

describe("persistência da construtora no schema construtora (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    for (const arquivo of ["0001_registros.sql", "0002_sinapi.sql"])
      await pg.exec(readFileSync(new URL(`../migrations/${arquivo}`, import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS, então os testes rodam como a aplicação rodaria.
    await pg.exec(`
      CREATE ROLE app_construtora;
      GRANT USAGE ON SCHEMA construtora TO app_construtora;
      GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA construtora TO app_construtora;
      SET ROLE app_construtora;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const montar = () => {
    const banco = drizzle(pg) as unknown as Banco;
    return criarModuloConstrutora({
      repositorio: new RegistrosPostgres(banco, "construtora"),
      sinapi: new SinapiPostgres(banco),
      resolverEmpresa: async () => ({ id: E, nome: "Construtora" }),
      exemplo: true, // ignorado fora da memória
      agora,
    });
  };
  const chamador = (m: ReturnType<typeof montar>, tenantId: string, usuarioId: string) =>
    m.router.createCaller({
      tenantId,
      usuarioId,
      permissoes: new Set(TODAS),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });

  it("reserva números de compra no banco sem repetir entre instâncias ou após rollback", async () => {
    const tenantCompras = "00000000-0000-4000-8000-00000000000c";
    const outroTenant = "00000000-0000-4000-8000-00000000000d";
    const conectar = () => new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora");
    const primeira = conectar();
    await primeira.transacao(tenantCompras, (tx) =>
      tx.salvar("compras_pedido", "legado", E, { numero: "PC-2026-0199" }),
    );
    const reservar = (repo: RegistrosPostgres, tenant: string) =>
      repo.transacao(tenant, (tx) => reservarNumeroCompra(tx, "compras_pedido", "2026"));

    const concorrentes = await Promise.all([reservar(primeira, tenantCompras), reservar(conectar(), tenantCompras)]);
    expect(concorrentes.sort()).toEqual(["PC-2026-0200", "PC-2026-0201"]);
    await expect(
      primeira.transacao(tenantCompras, async (tx) => {
        await reservarNumeroCompra(tx, "compras_pedido", "2026");
        throw new Error("cancelado");
      }),
    ).rejects.toThrow("cancelado");
    expect(await reservar(conectar(), tenantCompras)).toBe("PC-2026-0202");
    expect(await reservar(conectar(), outroTenant)).toBe("PC-2026-0101");
  });

  it("preserva a observação do pedido quando outra atualização de status ocorre em paralelo", async () => {
    const tenant = "00000000-0000-4000-8000-00000000000e";
    const repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora");
    await repo.transacao(tenant, (tx) =>
      tx.salvar("compras_pedido", "pedido-concorrente", E, { id: "pedido-concorrente", status: "rascunho" }),
    );
    const operacao = chamador(montar(), tenant, "comprador");
    const [comObservacao, proximoStatus] = await Promise.all([
      operacao.compras.atualizarStatusPedido({
        id: "pedido-concorrente",
        status: "rascunho",
        observacao: "Conferido pelo comprador",
      }),
      operacao.compras.atualizarStatusPedido({ id: "pedido-concorrente", status: "emitido" }),
    ]);
    expect(comObservacao?.observacoes).toBe("Conferido pelo comprador");
    expect(proximoStatus).toMatchObject({ status: "emitido", observacoes: "Conferido pelo comprador" });
    expect(
      await repo.transacao(tenant, (tx) => tx.obterRegistro("compras_pedido", "pedido-concorrente")),
    ).toMatchObject({ empresaId: E, valor: { status: "emitido", observacoes: "Conferido pelo comprador" } });
  });

  it("grava o carimbo da versão do pedido e reutiliza a emissão após remontar o módulo", async () => {
    const tenant = "00000000-0000-4000-8000-00000000000f";
    const outroTenant = "00000000-0000-4000-8000-000000000010";
    const id = "00000000-0000-4000-8000-000000000011";
    const repo = new RegistrosPostgres(drizzle(pg) as unknown as Banco, "construtora");
    const pedido = { id, numero: "PC-2026-0110", status: "emitido" };
    await repo.transacao(tenant, (tx) => tx.salvar("compras_pedido", id, E, pedido));
    const emitir = vi.spyOn(autoridade, "solicitarCarimboTempo").mockImplementation(async (hash) => ({
      hashSha256Documento: hash,
      politicaCarimboOid: "1.2.3.4.5",
      dataHoraUtc: "2026-11-11T12:00:00.000Z",
      tokenCarimboTempoDerBase64: "dGVzdGU=",
    }));
    vi.stubEnv("NOSSA_GUIMARAES_ACT_ENDPOINT", "https://act.example.com");
    vi.stubEnv("NOSSA_GUIMARAES_ACT_CONFIANCA_PEM", "confiança fictícia");
    vi.stubEnv("NOSSA_GUIMARAES_ACT_POLITICA_OID", "1.2.3.4.5");
    try {
      const primeiro = await chamador(montar(), tenant, "comprador").compras.carimbarPedido({ id });
      const repetido = await chamador(montar(), tenant, "comprador").compras.carimbarPedido({ id });
      expect(repetido).toEqual(primeiro);
      await expect(chamador(montar(), outroTenant, "comprador").compras.carimbarPedido({ id })).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      expect(emitir).toHaveBeenCalledTimes(1);
      expect(
        await repo.transacao(tenant, (tx) =>
          tx.obter("compras_pedido_carimbo", `${id}:${primeiro.hashSha256Documento}`, E),
        ),
      ).toMatchObject({ pedido, usuarioId: "comprador", ...primeiro });
    } finally {
      emitir.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it("persiste catálogo SINAPI, orçamento, cronograma e medição aprovada uma vez; isola tenants pelo RLS", async () => {
    const m = montar();
    const eng = chamador(m, A, "engenheiro");
    const r0 = await eng.resumo();
    expect(r0.exemplo).toBe(false);
    expect(r0.obras).toEqual([]);
    const imp = await eng.sinapi.importar({
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "composicao",
      conteudo: "codigo;descricao;unidade;preco\n94965;CONCRETO FCK 25 MPA;M3;512,40\n92775;ARMACAO CA-50;KG;14,85",
    });
    expect(imp.importados).toBe(2);
    // Reimportar com preço novo atualiza, não duplica.
    await eng.sinapi.importar({
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "composicao",
      conteudo: "codigo;descricao;unidade;preco\n94965;CONCRETO FCK 25 MPA;M3;520,00",
    });
    expect(await eng.sinapi.referencias()).toEqual([
      { uf: "MT", mes: "2026-09", desoneracao: "nao_desonerado", quantidade: 2 },
    ]);
    expect(
      (await eng.sinapi.buscar({ uf: "MT", mes: "2026-09", desoneracao: "nao_desonerado", termo: "concreto" }))[0]
        ?.precoCentavos,
    ).toBe(52_000);

    const obra = await eng.obras.salvar({
      codigo: "OB-PG",
      nome: "Obra persistida",
      tipo: "encomenda",
      endereco: { logradouro: "Rua B", numero: "2", bairro: "Centro", cidade: "Cuiabá", uf: "MT" },
      clientePessoaId: faker.string.uuid(),
      inicioPrevisto: "2026-10-01",
      fimPrevisto: "2027-02-01",
      responsavelTecnico: { nome: faker.person.fullName(), registro: "CREA-MT 000000" },
    });
    const v = await eng.orcamento.novaVersao({ obraId: obra.id });
    const origem = {
      tipo: "sinapi" as const,
      uf: "MT" as const,
      mes: "2026-09",
      desoneracao: "nao_desonerado" as const,
      codigo: "94965",
    };
    const salvo = await eng.orcamento.salvar({
      orcamentoId: v.id,
      bdi: v.bdi,
      etapas: [
        {
          id: v.etapas[1]?.id,
          nome: "Fundação",
          itens: [
            {
              tipo: "composicao",
              descricao: "Concreto",
              unidade: "M3",
              quantidade: 10,
              precoUnitarioCentavos: 0,
              origem,
            },
          ],
        },
      ],
    });
    expect(salvo.custoDiretoCentavos).toBe(520_000);
    const aprovado = await eng.orcamento.aprovar({ id: v.id });
    const etapa = aprovado.etapas[0]!;
    await eng.cronograma.salvarTarefa({ obraId: obra.id, nome: "Fundação", etapaId: etapa.id, duracaoDias: 10 });
    await eng.cronograma.linhaBase({ obraId: obra.id });

    const mestre = chamador(m, A, "mestre");
    const med = await mestre.medicoes.salvar({
      obraId: obra.id,
      periodoInicio: "2026-10-01",
      periodoFim: "2026-10-10",
      itens: [{ itemId: etapa.itens[0]!.id, percentualAcumulado: 100 }],
    });
    await mestre.medicoes.enviar({ id: med.id });
    await expect(mestre.medicoes.aprovar({ id: med.id })).rejects.toThrow("Quem mediu");
    // Duas aprovações simultâneas: o lock por tenant serializa e só uma vale.
    const resultados = await Promise.allSettled([
      eng.medicoes.aprovar({ id: med.id }),
      eng.medicoes.aprovar({ id: med.id }),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);

    // Outra instância (outro processo) enxerga o mesmo estado.
    const outra = chamador(montar(), A, "consulta");
    const ind = await outra.indicadores({ obraId: obra.id, dataStatus: "2026-10-10" });
    expect(ind.evm).toMatchObject({ vpCentavos: 520_000, vaCentavos: 520_000, idp: 1 });
    expect((await outra.cronograma.ver({ obraId: obra.id })).linhaBase?.fim).toBe("2026-10-10");

    // Tenant B não vê nada de A, nem pelo módulo nem por consulta direta sob RLS.
    const b = chamador(montar(), B, "outro");
    expect((await b.resumo()).obras).toEqual([]);
    expect(await b.sinapi.referencias()).toEqual([]);
    await expect(b.medicoes.listar({ obraId: obra.id })).rejects.toThrow("Obra não encontrada");
    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    for (const tabela of ["registro", "sinapi_item"])
      expect((await pg.query(`select * from construtora.${tabela}`)).rows).toHaveLength(0);
    await expect(
      pg.query("insert into construtora.registro (tenant_id,tipo,id,payload) values ($1,'obra','invasao','{}')", [A]),
    ).rejects.toThrow();
    await expect(
      pg.query(
        "insert into construtora.sinapi_item (tenant_id,uf,mes,desoneracao,codigo,tipo,descricao,unidade,preco_centavos) values ($1,'MT','2026-09','desonerado','1','insumo','x','UN',1)",
        [A],
      ),
    ).rejects.toThrow();
    await pg.query("select set_config('app.tenant_id', $1, false)", [A]);
    expect((await pg.query("select * from construtora.sinapi_item")).rows).toHaveLength(2);
    // Mês fora do formato é barrado pelo banco.
    await expect(
      pg.query(
        "insert into construtora.sinapi_item (tenant_id,uf,mes,desoneracao,codigo,tipo,descricao,unidade,preco_centavos) values ($1,'MT','2026-13','desonerado','1','insumo','x','UN',1)",
        [A],
      ),
    ).rejects.toThrow();
  });
  it("persiste dossiê privado entre instâncias e mantém isolamento no banco", async () => {
    const admin = chamador(montar(), A, "engenheiro");
    const p = await admin.projetosPrivados.salvar({
      nome: "Projeto privado fictício persistido",
      cidade: "Tangará da Serra",
      empresaFonte: "Empresa fictícia",
      origem: "proprio",
      etapa: "Em estudo",
      fonteUrl: "https://example.com/projeto",
      referencia: "2026-10-20",
    });
    await admin.projetosPrivados.documento({
      projetoId: p.id,
      documento: {
        titulo: "Memorial fictício",
        tipo: "memorial",
        url: "https://example.com/memorial.pdf",
        versao: "1",
        referencia: "2026-10-20",
        conferido: false,
      },
    });
    const salvo = (await chamador(montar(), A, "engenheiro").projetosPrivados.listar()).find((x) => x.id === p.id);
    expect(salvo?.documentos).toHaveLength(1);
    expect((await chamador(montar(), B, "engenheiro").projetosPrivados.listar()).some((x) => x.id === p.id)).toBe(
      false,
    );
  });
  it("cadastro regional e solicitação permanecem no PostgreSQL com isolamento de tenant", async () => {
    const c = chamador(montar(), A, "equipe");
    const fornecedor = await c.compras.salvarFornecedorRegional({
      nome: "Fornecedor fictício persistido",
      documento: "12345678000195",
      cidade: "Cidade teste",
      uf: "MT",
      email: "fornecedor@example.test",
      telefone: "",
      categorias: ["Materiais"],
      versao: 0,
    });
    const solicitacao = await c.compras.criarSolicitacaoRegional({
      id: "00000000-0000-4000-8000-000000000123",
      titulo: "Cotação persistida",
      destino: "Canteiro fictício",
      prazoResposta: "2026-10-25",
      itens: [{ descricao: "Insumo teste", quantidade: 2, unidade: "un" }],
    });
    expect(
      (await chamador(montar(), A, "equipe").compras.fornecedoresRegionais()).some((f) => f.id === fornecedor.id),
    ).toBe(true);
    expect(
      (await chamador(montar(), A, "equipe").compras.solicitacoesRegionais()).solicitacoes.some(
        (r) => r.id === solicitacao.id,
      ),
    ).toBe(true);
    expect(await chamador(montar(), B, "equipe").compras.fornecedoresRegionais()).toEqual([]);
    expect((await chamador(montar(), B, "equipe").compras.solicitacoesRegionais()).solicitacoes).toEqual([]);
    const semPermissao = montar().router.createCaller({
      tenantId: A,
      usuarioId: "leitor",
      permissoes: new Set(["construtora.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    await expect(semPermissao.compras.revogarConviteFornecedor({ id: "a".repeat(64) })).rejects.toThrow();
  });
});
