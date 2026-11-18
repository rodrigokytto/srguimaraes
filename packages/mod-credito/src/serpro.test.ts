import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { type ClienteSerproCpf, cpfValido, FonteSerproCpf, nomesConferem } from "./serpro.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000002";
// CPF de teste com dígitos válidos (não pertence a pessoa real usada aqui).
const CPF = "000.000.012-44";

function montar(
  opts: { modo?: "demonstracao" | "producao"; limite?: number; resposta?: unknown; documento?: string | null } = {},
) {
  const consultar = vi.fn(async () =>
    opts.resposta === undefined
      ? {
          ni: "00000001244",
          nome: "MARIA DA SILVA SOUZA",
          situacao: { codigo: "0", descricao: "Regular" },
          nascimento: "1980-05-10",
        }
      : (opts.resposta as never),
  );
  const cliente: ClienteSerproCpf = { modo: opts.modo ?? "producao", consultar };
  let agora = new Date("2026-11-14T12:00:00Z");
  const fonte = new FonteSerproCpf({
    repositorio: new RegistrosMemoria(),
    cliente,
    limiteMensal: opts.limite ?? 2,
    agora: () => agora,
    dados: async () => ({
      tipo: "PF",
      nome: "Maria Silva Souza",
      documento: opts.documento === undefined ? CPF : opts.documento,
      nascimento: "1980-05-10",
    }),
  });
  return { fonte, consultar, avancar: (dias: number) => (agora = new Date(agora.getTime() + dias * 864e5)) };
}

describe("CPF na Receita pelo SERPRO", () => {
  it("valida dígitos e confere nome sem acento e com nome do meio abreviado", () => {
    expect(cpfValido(CPF)).toBe(true);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(nomesConferem("MARIA DA SILVA SOUZA", "Maria Silva Souza")).toBe(true);
    expect(nomesConferem("JOÃO PEREIRA", "Joao Pereira")).toBe(true);
    expect(nomesConferem("JOSE LIMA", "Maria Lima")).toBe(false);
  });

  it("consulta, confere nome e nascimento e reaproveita o resultado por 30 dias", async () => {
    const { fonte, consultar, avancar } = montar();
    const r = await fonte.consultar(T, P);
    expect(r.resumo).toMatchObject({
      encontrado: true,
      regular: true,
      nomeConfere: true,
      nascimentoConfere: true,
      doCache: false,
    });
    expect(consultar).toHaveBeenCalledWith("00000001244", "1980-05-10");
    expect((await fonte.consultar(T, P)).resumo.doCache).toBe(true);
    expect(consultar).toHaveBeenCalledTimes(1);
    avancar(31);
    await fonte.consultar(T, P);
    expect(consultar).toHaveBeenCalledTimes(2);
    expect(await fonte.usoNoMes(T, "2026-11")).toMatchObject({ consultas: 1 });
  });

  it("não gasta consulta com CPF inválido ou ausente e respeita o limite mensal pago", async () => {
    const a = montar({ documento: "529.982.247-24" });
    await expect(a.fonte.consultar(T, P)).rejects.toThrow(/dígitos inválidos/);
    expect(a.consultar).not.toHaveBeenCalled();
    await expect(montar({ documento: null }).fonte.consultar(T, P)).rejects.toThrow(/não tem CPF/);
    const b = montar({ limite: 0 });
    await expect(b.fonte.consultar(T, P)).rejects.toThrow(/Limite mensal/);
    expect(b.consultar).not.toHaveBeenCalled();
    // Demonstração não é cobrada: sem limite.
    await expect(montar({ modo: "demonstracao", limite: 0 }).fonte.consultar(T, P)).resolves.toBeTruthy();
  });

  it("CPF não encontrado vira resumo claro, sem inventar dados", async () => {
    const { fonte } = montar({ resposta: null });
    expect((await fonte.consultar(T, P)).resumo).toMatchObject({
      encontrado: false,
      situacao: "CPF não encontrado na Receita",
    });
  });
});
