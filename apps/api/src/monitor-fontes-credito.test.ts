import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { consultarCatalogosPublicos } from "./catalogos-publicos-credito.ts";
import { listarMonitorFontes, registrarLeituraFonte, salvarLeituraFonte } from "./monitor-fontes-credito.ts";

it("preserva o último sucesso, não duplica cache e ignora resultados atrasados", async () => {
  const ok = await consultarCatalogosPublicos("bb", async () =>
    Response.json({ data: [], meta: { totalRecords: 0, totalPages: 0 } }),
  );
  const negada = await consultarCatalogosPublicos("bb", async () => new Response(null, { status: 403 }));
  ok.consultadoEm = "2026-11-11T10:00:00.000Z";
  negada.consultadoEm = "2026-11-11T11:00:00.000Z";
  const anterior = registrarLeituraFonte(null, ok);
  const falha = registrarLeituraFonte(anterior, negada);
  expect(falha).toMatchObject({ ultimaCompletaEm: ok.consultadoEm, pendenciasConsecutivas: 1 });
  expect(registrarLeituraFonte(falha, negada)).toBe(falha);
  expect(registrarLeituraFonte(falha, ok)).toBe(falha);
  const volta = registrarLeituraFonte(falha, { ...ok, consultadoEm: "2026-11-11T12:00:00.000Z" });
  expect(volta).toMatchObject({ ultimaCompletaEm: "2026-11-11T12:00:00.000Z", pendenciasConsecutivas: 0 });
});

it("isola as leituras por empresa e registra um resultado compartilhado do cache só uma vez", async () => {
  const repo = new RegistrosMemoria();
  const tenant = "00000000-0000-4000-8000-000000000001";
  const empresa = "00000000-0000-4000-8000-000000000011";
  const outraEmpresa = "00000000-0000-4000-8000-000000000012";
  const leitura = await consultarCatalogosPublicos("unicred", async () => new Response(null, { status: 403 }));
  await Promise.all([
    salvarLeituraFonte(repo, tenant, empresa, leitura),
    salvarLeituraFonte(repo, tenant, empresa, leitura),
  ]);
  expect(await listarMonitorFontes(repo, tenant, empresa)).toMatchObject([
    { banco: "unicred", pendenciasConsecutivas: 1, financiamentos: "recusada", emprestimos: "recusada" },
  ]);
  expect(await listarMonitorFontes(repo, tenant, outraEmpresa)).toEqual([]);
});
