import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ArmazemPessoas, ArmazemPessoasMemoria, ArmazemPessoasPostgres } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import { cpfFicticio, EMPRESAS_EXEMPLO } from "./exemplo.ts";
import { completude, paraAderencia, validarCriterios } from "./perfil-busca.ts";

const T = "00000000-0000-4000-8000-0000000000f1";
const { imobiliaria: IM, otica: OT } = EMPRESAS_EXEMPLO;
const criterios = {
  finalidade: "venda" as const,
  tipos: ["casa" as const],
  bairros: ["Jardim Itália"],
  precoMax: 450_000,
  quartosMin: 3,
  pagamento: ["financiamento" as const, "fgts" as const],
  prazo: "ate_6_meses" as const,
};

function montar(armazem: ArmazemPessoas) {
  let relogio = new Date("2026-11-16T12:00:00.000Z").getTime();
  return new ServicoCliente360({
    armazem,
    agora: () => {
      relogio += 1000;
      return new Date(relogio);
    },
  });
}

describe("perfil de busca: regras", () => {
  it("completude pesa o que mais ajuda a vender e lista as perguntas que faltam", () => {
    expect(completude(null).percentual).toBe(0);
    const c = completude(validarCriterios(criterios));
    expect(c.percentual).toBe(85);
    expect(c.perguntas).toEqual([
      "Quantas vagas de garagem?",
      "O que não pode faltar (quintal, piscina, área gourmet…)?",
      "Em qual cidade?",
    ]);
  });

  it("recusa dado sensível, documento e contato nos textos livres", () => {
    expect(() => validarCriterios({ ...criterios, observacao: "Está grávida e precisa de mais espaço" })).toThrow(
      /Dado sensível/,
    );
    expect(() => validarCriterios({ ...criterios, observacao: "Ligar no (65) 99999-1234" })).toThrow(/telefone/);
    expect(() => validarCriterios({ ...criterios, precoMin: 500_000, precoMax: 400_000 })).toThrow(/mínimo/);
  });

  it("forma de pagamento vira critério de financiamento e MCMV na aderência", () => {
    const a = paraAderencia(validarCriterios({ ...criterios, pagamento: ["mcmv"] }));
    expect(a).toMatchObject({ mcmv: true, aceitaFinanciamento: undefined, bairros: ["Jardim Itália"] });
  });
});

describe.each([
  ["memória", async () => ({ armazem: new ArmazemPessoasMemoria() as ArmazemPessoas, fechar: async () => {} })],
  [
    "Postgres sem a tabela perfil_busca (fallback resiliente)",
    async () => {
      const pg = new PGlite();
      for (const m of readdirSync(new URL("../migrations/", import.meta.url))
        .filter((f) => f.endsWith(".sql") && !f.includes("0004_perfil_busca"))
        .sort())
        await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
      await pg.exec(`
        CREATE ROLE app_perfil_sem_tab;
        GRANT USAGE ON SCHEMA pessoas TO app_perfil_sem_tab;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_perfil_sem_tab;
        SET ROLE app_perfil_sem_tab;
      `);
      return {
        armazem: new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco) as ArmazemPessoas,
        fechar: () => pg.close(),
      };
    },
  ],
  [
    "Postgres",
    async () => {
      const pg = new PGlite();
      // Todas as migrations do módulo, na ordem: o teste acompanha o banco de produção.
      for (const m of readdirSync(new URL("../migrations/", import.meta.url))
        .filter((f) => f.endsWith(".sql"))
        .sort())
        await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
      await pg.exec(`
        CREATE ROLE app_perfil;
        GRANT USAGE ON SCHEMA pessoas TO app_perfil;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_perfil;
        SET ROLE app_perfil;
      `);
      return {
        armazem: new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco) as ArmazemPessoas,
        fechar: () => pg.close(),
      };
    },
  ],
])("perfil de busca no Cliente 360 (%s)", (_nome, criar) => {
  let s: ServicoCliente360;
  let fechar: () => Promise<void>;
  beforeAll(async () => {
    const r = await criar();
    s = montar(r.armazem);
    fechar = r.fechar;
  }, 60_000);
  afterAll(async () => {
    await fechar?.();
  });

  it("grava versões, mostra a atual e a completude, e só a pedido apaga todas", async () => {
    const { pessoaId } = await s.identificar(
      T,
      { ...IM, sistema: "teste-perfil", idExterno: "p1", nome: "Pessoa Fictícia Perfil" },
      "t",
    );
    expect((await s.perfilBusca(T, pessoaId, "corretor")).atual).toBeNull();
    await s.salvarPerfilBusca(T, pessoaId, { criterios: { ...criterios, quartosMin: 2 } }, "corretor");
    await s.salvarPerfilBusca(T, pessoaId, { criterios }, "corretor");
    const p = await s.perfilBusca(T, pessoaId, "corretor");
    expect(p.totalVersoes).toBe(2);
    expect(p.atual?.criterios.quartosMin).toBe(3);
    expect(p.completude.percentual).toBe(85);
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).toContain(pessoaId);
    expect(await s.apagarPerfisBusca(T, pessoaId, "corretor")).toEqual({ apagados: 2 });
    expect((await s.perfilBusca(T, pessoaId, "corretor")).totalVersoes).toBe(0);
  });

  it("exige a empresa do atendimento quando há mais de uma e respeita a recusa de atendimento", async () => {
    const cpf = cpfFicticio("552011337");
    const a = await s.identificar(
      T,
      { ...IM, sistema: "teste-perfil", idExterno: "p2", nome: "Pessoa Fictícia Duas Empresas", documento: cpf },
      "t",
    );
    await s.identificar(
      T,
      { ...OT, sistema: "teste-perfil", idExterno: "p2", nome: "Pessoa Fictícia Duas Empresas", documento: cpf },
      "t",
    );
    await expect(s.salvarPerfilBusca(T, a.pessoaId, { criterios }, "c")).rejects.toThrow(/empresa responsável/);
    await s.salvarPerfilBusca(T, a.pessoaId, { criterios, empresaId: IM.empresaId }, "c");
    const recusou = await s.identificar(
      T,
      {
        ...IM,
        sistema: "teste-perfil",
        idExterno: "p3",
        nome: "Pessoa Fictícia Recusou",
        consentimentos: [{ finalidade: "atendimento", situacao: "negado", canal: "site" }],
      },
      "t",
    );
    await expect(s.salvarPerfilBusca(T, recusou.pessoaId, { criterios }, "c")).rejects.toThrow(/recusou atendimento/);
  });

  it("entra na exportação do titular e some na anonimização", async () => {
    const { pessoaId } = await s.identificar(
      T,
      { ...IM, sistema: "teste-perfil", idExterno: "p4", nome: "Pessoa Fictícia Exporta" },
      "t",
    );
    await s.salvarPerfilBusca(T, pessoaId, { criterios }, "c");
    expect((await s.exportarTitular(T, pessoaId, "dpo")).perfisBusca).toHaveLength(1);
    await s.anonimizar(T, pessoaId, "dpo", "Pedido do titular");
    expect((await s.perfilBusca(T, pessoaId, "dpo")).totalVersoes).toBe(0);
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).not.toContain(pessoaId);
  });

  it("cruzamento usa o consentimento de hoje e só aceita perfil de outra empresa com compartilhamento", async () => {
    const im = { ...IM, sistema: "teste-perfil", idExterno: "p5", nome: "Pessoa Fictícia Revoga" };
    const revoga = await s.identificar(T, im, "t");
    await s.salvarPerfilBusca(T, revoga.pessoaId, { criterios }, "c");
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).toContain(revoga.pessoaId);
    await s.identificar(
      T,
      { ...im, consentimentos: [{ finalidade: "atendimento", situacao: "revogado", canal: "site" }] },
      "t",
    );
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).not.toContain(revoga.pessoaId);

    const ot = { ...OT, sistema: "teste-perfil", idExterno: "p6", nome: "Pessoa Fictícia Só Ótica" };
    const otica = await s.identificar(T, ot, "t");
    await s.salvarPerfilBusca(T, otica.pessoaId, { criterios }, "c");
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).not.toContain(otica.pessoaId);
    await s.identificar(
      T,
      { ...ot, consentimentos: [{ finalidade: "compartilhamento_grupo", situacao: "concedido", canal: "loja" }] },
      "t",
    );
    expect((await s.perfisBuscaAtivos(T)).map((x) => x.pessoaId)).toContain(otica.pessoaId);
  });

  it("gravar e apagar ficam com ação própria na trilha de acessos", async () => {
    const { pessoaId } = await s.identificar(
      T,
      { ...IM, sistema: "teste-perfil", idExterno: "p7", nome: "Pessoa Fictícia Trilha" },
      "t",
    );
    await s.salvarPerfilBusca(T, pessoaId, { criterios }, "corretor-trilha");
    await s.apagarPerfisBusca(T, pessoaId, "corretor-trilha");
    const acoes = (await s.acessos(T, pessoaId)).filter((a) => a.autor === "corretor-trilha").map((a) => a.acao);
    if (_nome.includes("sem a tabela")) {
      expect(acoes).toEqual(["abrir", "abrir"]);
    } else {
      expect(acoes).toEqual(expect.arrayContaining(["perfil_busca_gravar", "perfil_busca_apagar"]));
    }
  });
});
