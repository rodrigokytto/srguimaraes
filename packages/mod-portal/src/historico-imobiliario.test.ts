import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

it("histórico imobiliário exige vínculo explícito e confirmação e audita comprador da própria empresa", async () => {
  const s = new ServicoPortal(new RegistrosMemoria(), false),
    tenant = randomUUID(),
    empresa = randomUUID();
  const e = { tenant, empresa, ator: "teste" };
  const c = await s.convidar(e, {
    nome: "Comprador inteiramente fictício",
    login: "comprador-ficticio",
    papel: "comprador",
  });
  const contrato = await s.contrato(e, {
    clienteId: c.cliente.id,
    referencia: "FIC-01",
    titulo: "Contrato fictício",
    inicio: "2026-10-01",
    texto: "Condições inteiramente fictícias.",
    negocioImobiliario: { imovelId: randomUUID(), valorNegocioCentavos: 28000000 },
  });
  expect((await s.historicoImobiliario(tenant, empresa)).itens).toEqual([]);
  await expect(s.compradorContrato(e, contrato.id)).rejects.toThrow();
  await s.confirmarContrato(e, contrato.id, { data: "2026-10-01", evidencia: "Evidência de homologação fictícia." });
  const h = await s.historicoImobiliario(tenant, empresa);
  expect(h.itens).toHaveLength(1);
  expect(JSON.stringify(h)).not.toContain(c.cliente.nome);
  expect(await s.compradorContrato(e, contrato.id)).toMatchObject({ nome: c.cliente.nome, contratoId: contrato.id });
  expect((await s.historicoImobiliario(randomUUID(), empresa)).itens).toEqual([]);
  await expect(s.compradorContrato({ ...e, empresa: randomUUID() }, contrato.id)).rejects.toThrow();
  const outro = await s.convidar(e, { nome: "Locatário fictício", login: "locatario-ficticio", papel: "locatario" });
  await expect(
    s.contrato(e, {
      clienteId: outro.cliente.id,
      referencia: "LOC-01",
      titulo: "Contrato fictício",
      inicio: "2026-10-01",
      texto: "Condições inteiramente fictícias.",
      negocioImobiliario: { imovelId: randomUUID(), valorNegocioCentavos: 100000 },
    }),
  ).rejects.toThrow("comprador");
});
