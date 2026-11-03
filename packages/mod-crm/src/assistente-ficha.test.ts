import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { AssistenteFicha, planejarFicha } from "./assistente-ficha.ts";
import { FichasCliente, fichaClienteSchema } from "./ficha-cliente.ts";

const agora = () => new Date("2026-10-28T12:00:00Z");
const dados = () =>
  fichaClienteSchema.parse({
    objetivo: "comprar",
    responsavelId: "equipe",
    proximaAcao: "Confirmar critérios",
    prazoAcao: "2026-10-27T12:00:00Z",
    observacoes: "SEGREDO-PESSOAL",
    preferencias: "OUTRO-SEGREDO",
  });
async function montar() {
  const repo = new RegistrosMemoria(),
    fichas = new FichasCliente(repo, agora);
  const ficha = await fichas.salvar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", {
    chave: "ficha",
    versao: 0,
    dados: dados(),
  });
  return { repo, fichas, ficha, assistente: new AssistenteFicha(repo, agora) };
}
describe("assistente da ficha", () => {
  it("prioriza pendências reais e não trata acompanhamento encerrado como tarefa", () => {
    expect(planejarFicha(dados(), [], agora()).map((a) => a.codigo)).toContain("qualificar");
    expect(planejarFicha({ ...dados(), etapa: "concluido" }, [], agora())).toEqual([]);
  });
  it("ordena com IA sem enviar texto livre ou identidade e recusa códigos inventados", async () => {
    const { assistente, ficha } = await montar();
    const modelo = vi.fn(async (_prompt: string) => ({
      texto: JSON.stringify({ ordem: ["inventado"] }),
      bloqueado: false,
    }));
    const r = await assistente.organizar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", ficha, [], modelo);
    expect(r.origem).toBe("regras");
    expect(r.motivo).toContain("validada");
    expect(modelo.mock.calls[0]?.[0]).not.toContain("SEGREDO");
    expect(modelo.mock.calls[0]?.[0]).not.toContain('"pessoa');
  });
  it("repete a execução sem duplicar e preserva conclusão", async () => {
    const { assistente, ficha } = await montar();
    const a = await assistente.organizar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", ficha, []);
    await assistente.concluir("00000000-0000-4000-8000-000000000001", "e", "p", "equipe", a.tarefas[0]!.id);
    await assistente.organizar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", ficha, []);
    const tarefas = await assistente.tarefas("00000000-0000-4000-8000-000000000001", "e", "p");
    expect(tarefas).toHaveLength(a.tarefas.length);
    expect(tarefas.find((t) => t.id === a.tarefas[0]!.id)?.estado).toBe("concluida");
    expect(await assistente.tarefas("00000000-0000-4000-8000-000000000002", "e", "p")).toEqual([]);
    await expect(
      assistente.concluir("00000000-0000-4000-8000-000000000001", "outra", "p", "autor", a.tarefas[0]!.id),
    ).rejects.toThrow();
  });
  it("não grava plano de versão antiga nem da pessoa errada", async () => {
    const { assistente, ficha, fichas } = await montar();
    await fichas.salvar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", {
      chave: ficha.id,
      versao: 1,
      dados: dados(),
    });
    await expect(
      assistente.organizar("00000000-0000-4000-8000-000000000001", "e", "p", "autor", ficha, []),
    ).rejects.toThrow();
    await expect(
      assistente.organizar("00000000-0000-4000-8000-000000000001", "e", "outra", "autor", ficha, []),
    ).rejects.toThrow();
    expect(await assistente.tarefas("00000000-0000-4000-8000-000000000001", "e", "p")).toEqual([]);
  });
  it("usa apenas uma permutação completa de ações permitidas como IA", async () => {
    const { assistente, ficha } = await montar();
    const ordem = planejarFicha(ficha.dados, [], agora())
      .map((a) => a.codigo)
      .reverse();
    const r = await assistente.organizar(
      "00000000-0000-4000-8000-000000000001",
      "e",
      "p",
      "autor",
      ficha,
      [],
      async () => ({
        texto: JSON.stringify({ ordem }),
        bloqueado: false,
      }),
    );
    expect(r.origem).toBe("ia");
    expect(r.tarefas.map((t) => t.codigo)).toEqual(ordem);
  });
  it("supera tarefas antigas ao encerrar a ficha sem apagar o histórico", async () => {
    const { assistente, ficha, fichas, repo } = await montar();
    const t = "00000000-0000-4000-8000-000000000001";
    await assistente.organizar(t, "e", "p", "autor", ficha, []);
    const encerrada = await fichas.salvar(t, "e", "p", "autor", {
      chave: ficha.id,
      versao: ficha.versao,
      dados: { ...dados(), etapa: "concluido" },
    });
    await assistente.organizar(t, "e", "p", "autor", encerrada, []);
    expect(await assistente.tarefas(t, "e", "p")).toEqual([]);
    const historico = await repo.transacao(t, (tx) => tx.listar<{ estado: string }>("assistente_ficha_tarefa", "e"));
    expect(historico.length).toBeGreaterThan(0);
    expect(historico.every((x) => x.estado === "superada")).toBe(true);
  });
  it("isola configuração por empresa e recusa conclusão por terceiro", async () => {
    const { assistente, ficha } = await montar();
    const t = "00000000-0000-4000-8000-000000000001";
    await assistente.configurar(t, "e", "autor", true);
    expect((await assistente.configuracao(t, "outra")).habilitado).toBe(false);
    const r = await assistente.organizar(t, "e", "p", "autor", ficha, []);
    await expect(assistente.concluir(t, "e", "p", "terceiro", r.tarefas[0]!.id)).rejects.toThrow("responsável");
  });
  it("não apresenta uma resposta bloqueada como IA ativa", async () => {
    const { assistente, ficha } = await montar();
    const ordem = planejarFicha(ficha.dados, [], agora()).map((x) => x.codigo);
    const r = await assistente.organizar(
      "00000000-0000-4000-8000-000000000001",
      "e",
      "p",
      "autor",
      ficha,
      [],
      async () => ({ texto: JSON.stringify({ ordem }), bloqueado: true }),
    );
    expect(r.origem).toBe("regras");
    expect(r.tarefas.every((x) => x.origem === "regras")).toBe(true);
  });
  it("oculta pendências de versão anterior mesmo com rotina desligada e recusa conclusão", async () => {
    const { assistente, ficha, fichas } = await montar();
    const t = "00000000-0000-4000-8000-000000000001";
    const r = await assistente.organizar(t, "e", "p", "autor", ficha, []);
    await fichas.salvar(t, "e", "p", "autor", { chave: ficha.id, versao: ficha.versao, dados: dados() });
    expect(await assistente.tarefas(t, "e", "p")).toEqual([]);
    await expect(assistente.concluir(t, "e", "p", "autor", r.tarefas[0]!.id)).rejects.toThrow("Ficha alterada");
  });
});
