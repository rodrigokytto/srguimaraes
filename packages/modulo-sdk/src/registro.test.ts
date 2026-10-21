import { describe, expect, it } from "vitest";
import { BarramentoMemoria } from "./eventos.ts";
import { definirModulo, type DefinicaoModulo } from "./modulo.ts";
import { montarPlataforma, ordenarModulos } from "./registro.ts";
import { RegistroServicos } from "./servicos.ts";
import { router } from "./trpc.ts";

const mod = (nome: string, dependeDe: string[] = [], extra: Partial<DefinicaoModulo> = {}) =>
  definirModulo({
    nome,
    versao: "0.0.1",
    descricao: nome,
    dependeDe,
    permissoes: [],
    eventosPublicados: [],
    router: router({}),
    ...extra,
  });

describe("registro de módulos", () => {
  it("ordena por dependência", () => {
    const ordem = ordenarModulos([mod("crm", ["pessoas"]), mod("pessoas", ["core"]), mod("core")], ["crm", "pessoas", "core"]);
    expect(ordem.map((m) => m.nome)).toEqual(["core", "pessoas", "crm"]);
  });

  it("falha se a dependência não estiver habilitada", () => {
    expect(() => ordenarModulos([mod("crm", ["pessoas"]), mod("pessoas")], ["crm"])).toThrow(/depende de "pessoas"/);
  });

  it("detecta ciclo", () => {
    expect(() => ordenarModulos([mod("a", ["b"]), mod("b", ["a"])], ["a", "b"])).toThrow(/circular/);
  });

  it("liga eventos consumidos e registra serviços", async () => {
    const recebidos: unknown[] = [];
    const eventos = new BarramentoMemoria();
    const servicos = new RegistroServicos();
    await montarPlataforma(
      [
        mod("core", [], { iniciar: ({ servicos: s }) => s.registrar("core.relogio", { agora: () => 1 }) }),
        mod("crm", ["core"], { eventosConsumidos: { "pessoas.pessoa.criada": (e) => void recebidos.push(e.dados) } }),
      ],
      ["crm", "core"],
      { db: null, eventos, servicos },
    );
    await eventos.publicar("pessoas.pessoa.criada", "t1", { pessoaId: "p1" });
    expect(recebidos).toEqual([{ pessoaId: "p1" }]);
    expect(servicos.existe("core.relogio")).toBe(true);
  });
});
