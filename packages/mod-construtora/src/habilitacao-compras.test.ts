import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { criarHabilitacaoCompras } from "./habilitacao-compras.ts";

it("andamento da equipe não habilita provedor, exige versão e permanece isolado", async () => {
  const t = "00000000-0000-4000-8000-000000000001",
    o = "00000000-0000-4000-8000-000000000002";
  const s = criarHabilitacaoCompras(new RegistrosMemoria(), async (t) => ({ id: t }));
  const r = await s.salvar(
    t,
    {
      provedor: "magalu",
      etapa: "solicitado",
      versao: 0,
      evidencia: "Solicitação fictícia de campanha",
      confirmado: true,
    },
    "equipe",
  );
  expect(r).not.toHaveProperty("ativo");
  expect(await s.listar(o)).toEqual([]);
  await expect(
    s.salvar(
      t,
      {
        provedor: "magalu",
        etapa: "homologacao",
        versao: 0,
        evidencia: "Revisão concorrente fictícia",
        confirmado: true,
      },
      "equipe",
    ),
  ).rejects.toThrow(/versão/);
  await expect(
    s.salvar(
      t,
      { provedor: "magalu", etapa: "ativo", versao: 1, evidencia: "Sem homologação", confirmado: true } as never,
      "equipe",
    ),
  ).rejects.toThrow();
});
