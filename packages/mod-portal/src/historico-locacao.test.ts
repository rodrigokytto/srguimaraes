import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

it("histórico de aluguel conta só locação vencida da pessoa, com atraso pela data de quitação", async () => {
  const s = new ServicoPortal(new RegistrosMemoria(), false, () => new Date("2026-11-14T15:00:00Z"));
  const tenant = randomUUID(),
    empresa = randomUUID(),
    pessoaId = randomUUID();
  const e = { tenant, empresa, ator: "teste" };
  const { cliente } = await s.convidar(e, {
    nome: "Locatário fictício",
    login: "locatario-ficticio",
    papel: "locatario",
    pessoaId,
  });
  const contrato = await s.contrato(e, {
    clienteId: cliente.id,
    referencia: "LOC-FIC",
    titulo: "Locação fictícia",
    inicio: "2026-01-01",
    texto: "Condições inteiramente fictícias.",
  });
  const cobrar = (competencia: string, vencimento: string) =>
    s.cobrar(e, {
      clienteId: cliente.id,
      contratoId: contrato.id,
      descricao: `Aluguel · ${competencia}`,
      valorCentavos: 200000,
      vencimento,
      natureza: "receber",
      chave: `locacao:${contrato.id}:${competencia}`,
    });
  const pagar = (id: string, data: string, valorCentavos = 200000) =>
    s.conciliar(e, id, {
      referencia: `ref-${id}-${data}`,
      valorCentavos,
      data,
      evidencia: "Extrato fictício de teste.",
      tipo: "liquidacao",
    });

  const ago = await cobrar("2026-08", "2026-08-10");
  const set = await cobrar("2026-09", "2026-09-10");
  const out = await cobrar("2026-10", "2026-10-10");
  await cobrar("2026-11", "2026-11-10"); // vencida e em aberto
  await cobrar("2026-12", "2026-12-10"); // ainda não venceu: fora
  await pagar(ago.id, "2026-08-10");
  await pagar(set.id, "2026-09-12", 100000);
  await pagar(set.id, "2026-09-20", 100000); // quitada com 10 dias
  await pagar(out.id, "2026-11-13"); // 34 dias
  // Cobrança avulsa (não é aluguel) fica fora.
  await s.cobrar(e, {
    clienteId: cliente.id,
    descricao: "Taxa avulsa",
    valorCentavos: 5000,
    vencimento: "2026-09-01",
    natureza: "receber",
  });

  const h = await s.historicoPagamentosLocacao(tenant, pessoaId);
  expect(h).toMatchObject({
    contratos: 1,
    competencias: 4,
    emDia: 1,
    atraso1a30: 1,
    atrasoMais30: 1,
    emAberto: 1,
    aluguelMedioCentavos: 200000,
    desde: "2026-08",
    ate: "2026-11",
  });
  expect(h.mediaDiasAtraso).toBeCloseTo(14.7, 1);
  expect(JSON.stringify(h)).not.toContain("fictício");
  expect((await s.historicoPagamentosLocacao(tenant, randomUUID())).competencias).toBe(0);
});
