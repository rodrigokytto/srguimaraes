import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { criarModuloConstrutora } from "./index.ts";
import { criarMonitoramentosLojas, monitoramentosLojas } from "./monitoramentos-lojas.ts";
import { SinapiMemoria } from "./sinapi.ts";

const T = "00000000-0000-4000-8000-000000000001";
const item = { provedor: "mercadolivre" as const, codigo: "MLB123456", rotulo: "Material de teste", cep: "78300000" };
it("limita e valida monitoramentos sem aceitar URLs, duplicatas ou CEP inválido", () => {
  expect(monitoramentosLojas.safeParse([item, item]).success).toBe(false);
  expect(monitoramentosLojas.safeParse([{ ...item, codigo: "https://outro.test" }]).success).toBe(false);
  expect(monitoramentosLojas.safeParse([{ ...item, cep: "0" }]).success).toBe(false);
  expect(
    monitoramentosLojas.safeParse(Array.from({ length: 11 }, (_, i) => ({ ...item, codigo: `MLB${123456 + i}` })))
      .success,
  ).toBe(false);
});
it("separa empresas, mantém auditoria e não faz coleta ao salvar", async () => {
  const repo = new RegistrosMemoria(),
    s = criarMonitoramentosLojas(repo, async (t) => ({ id: t }));
  await s.salvar(T, [item], "equipe");
  expect(await s.listar(T)).toEqual([item]);
  expect(await s.listar("00000000-0000-4000-8000-000000000002")).toEqual([]);
  await s.salvar(T, [], "equipe");
  expect(await s.listar(T)).toEqual([]);
  const auditoria = await repo.transacao(T, (tx) =>
    tx.listar<{ anterior: unknown[] }>("lojas_monitoradas_auditoria", T),
  );
  expect(auditoria).toHaveLength(2);
  expect(auditoria.some((a) => a.anterior.length === 1)).toBe(true);
});
it("tRPC exige orçamento, administração e confirmação para salvar", async () => {
  const modulo = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
  });
  const ctx = (permissoes: string[]) =>
    ({
      tenantId: T,
      usuarioId: "equipe",
      permissoes: new Set(permissoes),
      servicos: new RegistroServicos(),
      eventos: new BarramentoMemoria(),
    }) as unknown as ContextoPlataforma;
  const leitor = modulo.router.createCaller(ctx(["construtora.orcar"]));
  const admin = modulo.router.createCaller(ctx(["construtora.orcar", "automacao.administrar"]));
  await expect(leitor.compras.salvarMonitoramentosLojas({ itens: [item], confirmado: true })).rejects.toThrow();
  await expect(
    admin.compras.salvarMonitoramentosLojas({ itens: [item], confirmado: false } as never),
  ).rejects.toThrow();
  await admin.compras.salvarMonitoramentosLojas({ itens: [item], confirmado: true });
  expect(await leitor.compras.monitoramentosLojas()).toEqual([item]);
  expect(await leitor.compras.estadoLojas()).toEqual({ mercadolivre: false, magalu: false, hiperliga: false });
});

it("histórico de preços usa dia de Cuiabá e compara somente a mesma identidade técnica", async () => {
  const repositorio = new RegistrosMemoria();
  let preco = 7500,
    em = "2026-10-25T01:00:00Z",
    sku = "SKU25";
  const modulo = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    coletarFonteSuprimentos: async (fonte) => ({
      fonte,
      coletadoEm: em,
      registros: [
        {
          id: "hiperliga:1",
          codigo: 1,
          descricao: "Material fictício",
          sku,
          natureza: "preco_anunciado",
          url: "https://loja.hiperliga.com.br/product/teste/",
          valorCentavos: preco,
          valorOriginalReais: preco / 100,
          unidade: "1 embalagem",
        },
      ],
      cobertura: { descricao: "Teste", parcial: true, paginas: 1, totalInformado: 1, rejeitados: 0 },
    }),
  });
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_hiperliga");
  preco = 8500;
  em = "2026-10-25T11:00:00Z";
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_hiperliga");
  const historico = await repositorio.transacao(T, (tx) => tx.listar("lojas_historico", T));
  expect(historico).toHaveLength(2);
  expect(await repositorio.transacao(T, (tx) => tx.listar("fonte_suprimentos", T))).toHaveLength(0);
  expect((await modulo.fontesSuprimentos.consultar(T))[0]?.registros[0]).toMatchObject({
    precoAnteriorCentavos: 7500,
    variacaoCentavos: 1000,
  });
  sku = "OUTRA-EMBALAGEM";
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_hiperliga");
  expect((await modulo.fontesSuprimentos.consultar(T))[0]?.registros[0]?.variacaoCentavos).toBeUndefined();
});

it("análise exige ia.usar e recebe apenas o contexto da empresa resolvida", async () => {
  let chamada: string[] = [];
  const modulo = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    analisarCompras: async (...args) => {
      chamada = args;
      return { texto: "Revisar", provedorId: "teste", modeloId: "teste" };
    },
    coletarFonteSuprimentos: async (fonte) => ({
      fonte,
      coletadoEm: "2026-10-24T12:00:00Z",
      cobertura: { descricao: "Parcial", parcial: true, paginas: 1, totalInformado: 1, rejeitados: 0 },
      registros: [
        {
          id: "hiperliga:1",
          codigo: 1,
          descricao: "Material público",
          natureza: "preco_anunciado",
          url: "https://loja.hiperliga.com.br/teste",
          valorCentavos: 100,
        },
      ],
    }),
  });
  const ctx = (permissoes: string[]) =>
    ({
      tenantId: T,
      usuarioId: "equipe",
      permissoes: new Set(permissoes),
      servicos: new RegistroServicos(),
      eventos: new BarramentoMemoria(),
    }) as unknown as ContextoPlataforma;
  await modulo.fontesSuprimentos.coletar(T, "suprimentos_hiperliga");
  const leitor = modulo.router.createCaller(ctx(["construtora.orcar"]));
  await expect(leitor.compras.analisarInteligencia({ confirmado: true })).rejects.toThrow();
  expect(chamada).toHaveLength(0);
  const admin = modulo.router.createCaller(ctx(["construtora.orcar", "ia.usar"]));
  expect((await admin.compras.analisarInteligencia({ confirmado: true })).texto).toBe("Revisar");
  expect(chamada.slice(0, 2)).toEqual([T, T]);
  expect(chamada[2]).not.toContain("Material público");
  expect(chamada[2]).toContain('"referencia":"E1"');
  expect(chamada[2]).toContain('"valorCentavos":100');
});

it("análise considera o retrato inteiro, mas a tabela continua limitada e IA ausente é declarada", async () => {
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    agora: () => new Date("2026-10-24T12:00:00Z"),
    coletarFonteSuprimentos: async (fonte) => ({
      fonte,
      coletadoEm: "2026-10-24T12:00:00Z",
      cobertura: { descricao: "Parcial", parcial: true, paginas: 2, totalInformado: 36, rejeitados: 0 },
      registros: Array.from({ length: 36 }, (_, i) => ({
        id: `hiperliga:${i + 1}`,
        codigo: i + 1,
        descricao: "Material público",
        natureza: "preco_anunciado" as const,
        url: "https://loja.hiperliga.com.br/teste",
        valorCentavos: 100,
        disponibilidade: "anunciada" as const,
      })),
    }),
  });
  await m.fontesSuprimentos.coletar(T, "suprimentos_hiperliga");
  const ctx = {
    tenantId: T,
    usuarioId: "equipe",
    permissoes: new Set(["construtora.orcar"]),
    servicos: new RegistroServicos(),
    eventos: new BarramentoMemoria(),
  } as unknown as ContextoPlataforma;
  const caller = m.router.createCaller(ctx);
  expect((await caller.compras.fontes())[0]?.registros).toHaveLength(30);
  const r = await caller.compras.inteligencia();
  expect(r.resumo.anuncios).toBe(36);
  expect(r.evidencias).toHaveLength(15);
  expect(r.iaDisponivel).toBe(false);
});
