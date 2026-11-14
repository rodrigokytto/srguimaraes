import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { AgendaOperacional, entradaCompromisso } from "./agenda-operacional.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000002",
  ator = "00000000-0000-4000-8000-000000000003";
const base = {
  id: "00000000-0000-4000-8000-000000000004",
  versao: 0,
  titulo: "Visita técnica",
  tipo: "visita" as const,
  inicio: "2026-11-16T13:00:00.000Z",
  fim: "2026-11-16T14:00:00.000Z",
  responsavelId: ator,
  pessoaId: null,
  status: "agendado" as const,
  local: "",
  observacoes: "",
  motivoCancelamento: "",
};
describe("agenda operacional real", () => {
  it("revalida o responsável sob a transação mesmo com a próxima versão prevista", async () => {
    const agenda = new AgendaOperacional(new RegistrosMemoria());
    const salvo = await agenda.salvar(tenant, empresa, ator, base);
    const outro = "00000000-0000-4000-8000-000000000099";
    const reatribuido = await agenda.salvar(tenant, empresa, ator, { ...salvo, responsavelId: outro }, true);
    await expect(agenda.salvar(tenant, empresa, ator, { ...salvo, versao: reatribuido.versao })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect((await agenda.listar(tenant, empresa))[0]?.responsavelId).toBe(outro);
    expect((await agenda.listar(tenant, empresa))[0]?.historico).toHaveLength(2);
  });
  it("começa vazia, persiste entre instâncias e isola tenant e empresa", async () => {
    const repo = new RegistrosMemoria(),
      agenda = new AgendaOperacional(repo);
    expect(await agenda.listar(tenant, empresa)).toEqual([]);
    await agenda.salvar(tenant, empresa, ator, base);
    expect(await new AgendaOperacional(repo).listar(tenant, empresa)).toHaveLength(1);
    expect(await agenda.listar(empresa, empresa)).toEqual([]);
    expect(await agenda.listar(tenant, ator)).toEqual([]);
  });
  it("recusa versão obsoleta, registra histórico e exige motivo para cancelar", async () => {
    const agenda = new AgendaOperacional(new RegistrosMemoria());
    const salvo = await agenda.salvar(tenant, empresa, ator, base);
    await expect(agenda.salvar(tenant, empresa, ator, base)).rejects.toThrow(/versão/i);
    expect(entradaCompromisso.safeParse({ ...salvo, status: "cancelado" }).success).toBe(false);
    const cancelado = await agenda.salvar(tenant, empresa, ator, {
      ...salvo,
      status: "cancelado",
      motivoCancelamento: "Cliente solicitou reagendamento",
    });
    expect(cancelado.historico).toHaveLength(2);
    expect(cancelado.historico[1]?.ator).toBe(ator);
  });
  it("recusa sobreposição e intervalo invertido, libera horário cancelado", async () => {
    const agenda = new AgendaOperacional(new RegistrosMemoria());
    const salvo = await agenda.salvar(tenant, empresa, ator, base);
    const segundo = { ...base, id: "00000000-0000-4000-8000-000000000005" };
    await expect(agenda.salvar(tenant, empresa, ator, segundo)).rejects.toThrow(/horário/i);
    expect(entradaCompromisso.safeParse({ ...base, fim: base.inicio }).success).toBe(false);
    await agenda.salvar(tenant, empresa, ator, {
      ...salvo,
      status: "cancelado",
      motivoCancelamento: "Reagendamento solicitado",
    });
    expect((await agenda.salvar(tenant, empresa, ator, segundo)).versao).toBe(1);
  });
});
