import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { C360Memoria, criarModuloC360, type EmpresaGrupo } from "./index.ts";

const T = "00000000-0000-4000-8000-0000000000c1";
const EMPRESAS: EmpresaGrupo[] = [
  { id: "00000000-0000-4000-8000-0000000000e1", nome: "Imobiliária", tipo: "imobiliaria" },
  { id: "00000000-0000-4000-8000-0000000000e2", nome: "Óticas", tipo: "otica" },
  { id: "00000000-0000-4000-8000-0000000000e3", nome: "Construtora", tipo: "construtora" },
];

describe("módulo c360 com dados de exemplo", () => {
  let api: ReturnType<ReturnType<typeof criarModuloC360>["router"]["createCaller"]>;
  beforeEach(() => {
    let instante = Date.parse("2026-10-21T12:00:00Z");
    const m = criarModuloC360({
      repositorio: new C360Memoria(),
      empresas: async () => EMPRESAS,
      exemplo: true,
      agora: () => new Date(instante++),
    });
    api = m.router.createCaller({
      tenantId: T,
      usuarioId: "teste",
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  });

  it("mostra os casos que a tela ensina", async () => {
    const resumo = await api.resumo();
    expect(resumo.exemplo).toBe(true);
    const pessoas = await api.buscar({ termo: "" });
    const ana = pessoas.find((p) => p.nome.startsWith("Ana Paula") && p.empresas.length === 2);
    expect(ana?.registros).toBe(4); // contrato, venda (CPF), lead (e-mail) e visitante do site (alias)
    const fila = await api.revisao.fila();
    expect(fila.length).toBeGreaterThan(0);
    expect(fila[0]?.lados.map((l) => l.nome).join(" ")).toMatch(/Carlos/);
    const perfil = await api.perfil({ pessoaId: ana?.id as string });
    if (perfil.status !== "ativa") throw new Error("perfil");
    expect(perfil.familia.map((f) => f.tipo)).toEqual(["conjuge"]);
    expect(perfil.pessoa.segmentos.map((s) => s.nome)).toContain("Clientes em mais de uma empresa");
    expect(perfil.linhaDoTempo.itens.length).toBeGreaterThanOrEqual(4);
    // O homônimo com outro CPF ficou separado.
    expect(pessoas.filter((p) => p.nome.startsWith("Ana Paula")).length).toBe(2);
    expect(JSON.stringify(perfil)).not.toMatch(/receita|esferico|olho_/i);
  });

  it("julgar pela fila une e desfazer a última união volta a separar", async () => {
    const [par] = await api.revisao.fila();
    if (!par) throw new Error("fila vazia");
    const [a, b] = par.lados;
    await api.revisao.julgar({
      registroA: a?.registroId as string,
      registroB: b?.registroId as string,
      decisao: "mesma",
      motivo: "Mesmo endereço confirmado",
    });
    // Telefone semelhante agora exige revisão própria, além do par por endereço.
    for (let n = 0; n < 3; n++) {
      const pendente = (await api.revisao.fila()).find((p) => p.lados.every((l) => l.nome.includes("Carlos")));
      if (!pendente || (await api.buscar({ termo: "Carlos" })).length === 1) break;
      await api.revisao.julgar({
        registroA: pendente.lados[0]!.registroId,
        registroB: pendente.lados[1]!.registroId,
        decisao: "mesma",
        motivo: "Identidade confirmada pelo responsável no cenário fictício",
      });
    }
    const depois = await api.buscar({ termo: "Carlos" });
    expect(depois).toHaveLength(1);
    const perfil = await api.perfil({ pessoaId: depois[0]?.id as string });
    if (perfil.status !== "ativa") throw new Error("perfil");
    const unir = perfil.historico.find((h) => h.podeDesfazer);
    expect(unir).toBeDefined();
    await api.unificacao.desfazer({ eventoId: unir?.id as string, motivo: "Teste de desfazer pela tela" });
    expect(await api.buscar({ termo: "Carlos" })).toHaveLength(2);
  });
});
