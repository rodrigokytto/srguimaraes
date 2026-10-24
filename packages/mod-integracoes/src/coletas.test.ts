import { RegistrosMemoria } from "@plataforma/db";
import { expect, it, vi } from "vitest";
import { ControleColetas } from "./coletas.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
it("alteração exige confirmação, persiste por empresa e registra auditoria", async () => {
  const r = new RegistrosMemoria(),
    c = new ControleColetas(r, [{ id: "kcf", nome: "KCF", grupo: "mercado" }]);
  await expect(c.alterar(T, E, "kcf", false, "equipe", false)).rejects.toThrow();
  await c.alterar(T, E, "kcf", false, "equipe", true);
  expect(await c.habilitado(T, E, "kcf")).toBe(false);
  expect(await c.habilitado(T, "outra", "kcf")).toBe(true);
  expect((await c.listar(T, E))[0]?.alteradoPor).toBe("equipe");
  expect(await c.historico(T, E)).toHaveLength(1);
  await expect(c.alterar(T, E, "inexistente", true, "equipe", true)).rejects.toThrow();
});
it("agente extra respeita desativação, roda uma vez no dia mesmo com solicitações concorrentes", async () => {
  const executar = vi.fn().mockResolvedValue(142);
  const c = new ControleColetas(new RegistrosMemoria(), [{ id: "ibge", nome: "IBGE", grupo: "publica", executar }]);
  await c.alterar(T, E, "ibge", false, "equipe", true);
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  await c.alterar(T, E, "ibge", true, "equipe", true);
  await Promise.all([c.executarAdicionais(T, E), c.executarAdicionais(T, E)]);
  expect(executar).toHaveBeenCalledTimes(1);
  expect((await c.listar(T, E))[0]?.ultimaExecucao?.estado).toBe("concluida");
});
it("radar de mercado usa o mesmo controle persistido e reabilita sem apagar histórico", async () => {
  const { RadarMercado } = await import("@plataforma/mod-leiloes");
  const repo = new RegistrosMemoria(),
    buscar = vi.fn().mockResolvedValue([]),
    controle = new ControleColetas(repo, [{ id: "kcf", nome: "KCF", grupo: "mercado" }]);
  const radar = new RadarMercado({ repositorio: repo, fontes: [{ id: "kcf", nome: "KCF", coletar: buscar }] });
  await controle.alterar(T, E, "kcf", false, "administrador", true);
  await radar.coletar(T, E);
  expect(buscar).not.toHaveBeenCalled();
  await controle.alterar(T, E, "kcf", true, "administrador", true);
  await radar.coletar(T, E);
  expect(buscar).toHaveBeenCalledTimes(1);
  expect(await controle.historico(T, E)).toHaveLength(2);
});

it("falha permite nova tentativa no mesmo dia e a conclusão impede uma terceira coleta", async () => {
  const executar = vi.fn().mockRejectedValueOnce(Error("falha privada")).mockResolvedValueOnce(142);
  const c = new ControleColetas(new RegistrosMemoria(), [{ id: "ibge", nome: "IBGE", grupo: "publica", executar }]);
  await c.executarAdicionais(T, E);
  const falha = (await c.listar(T, E))[0]?.ultimaExecucao;
  expect(falha?.estado).toBe("falha");
  expect(falha?.detalhe).not.toContain("privada");
  await c.executarAdicionais(T, E);
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledTimes(2);
  expect((await c.listar(T, E))[0]?.ultimaExecucao?.recebidos).toBe(142);
});

it("fonte pendente não pode ser habilitada ou executada, mesmo com callback", async () => {
  const executar = vi.fn();
  const c = new ControleColetas(new RegistrosMemoria(), [
    {
      id: "nota_mt",
      nome: "Nota MT",
      grupo: "publica",
      disponivel: false,
      motivoIndisponivel: "Acesso autorizado pendente",
      executar,
    },
  ]);
  expect(await c.habilitado(T, E, "nota_mt")).toBe(false);
  await expect(c.alterar(T, E, "nota_mt", true, "equipe", true)).rejects.toThrow("pendente");
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  expect((await c.listar(T, E))[0]).toMatchObject({
    habilitado: false,
    disponivel: false,
    motivoIndisponivel: "Acesso autorizado pendente",
  });
});
it("coletor novo pode exigir habilitação explícita sem mudar o padrão dos existentes", async () => {
  const executar = vi.fn().mockResolvedValue(2);
  const c = new ControleColetas(new RegistrosMemoria(), [
    { id: "novo", nome: "Novo", grupo: "publica", habilitadoPorPadrao: false, executar },
  ]);
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  await c.alterar(T, E, "novo", true, "equipe", true);
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledOnce();
});
