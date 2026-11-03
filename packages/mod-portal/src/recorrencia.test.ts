import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

const e = {
  tenant: "00000000-0000-4000-8000-000000000001",
  empresa: "00000000-0000-4000-8000-000000000011",
  ator: "equipe-ficticia",
};
async function preparar(papel: "locatario" | "comprador" = "locatario") {
  const s = new ServicoPortal(new RegistrosMemoria(), false, () => new Date("2026-11-02T12:00:00Z"));
  const { cliente } = await s.convidar(e, { nome: "Cliente fictício", login: "locacao-ficticia", papel });
  const contrato = await s.contrato(e, {
    clienteId: cliente.id,
    referencia: "LOC-TESTE",
    titulo: "Locação fictícia",
    inicio: "2026-01-01",
    fim: "2027-12-31",
    texto: "Condições fictícias para teste de recorrência.",
  });
  await s.confirmarContrato(e, contrato.id, {
    revisao: 1,
    data: "2026-01-01",
    evidencia: "Conferência fictícia do contrato.",
  });
  const d = {
    contratoId: contrato.id,
    revisaoContrato: 1,
    competenciaInicial: "2026-01",
    quantidade: 3,
    diaVencimento: 31,
    valorCentavos: 100000,
  };
  return { s, d };
}
it("prevê fim do mês sem gravar e gera competências uma vez mesmo com concorrência", async () => {
  const { s, d } = await preparar();
  const previa = await s.preverMensalidades(e, d);
  expect(previa.parcelas.map((p) => p.vencimento)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
  expect(previa.totalCentavos).toBe(300000);
  expect((await s.resumo(e)).cobrancas).toHaveLength(0);
  const [a, b] = await Promise.all([s.gerarMensalidades(e, d), s.gerarMensalidades(e, d)]);
  expect(a.map((c) => c.id)).toEqual(b.map((c) => c.id));
  const r = await s.resumo(e);
  expect(r.cobrancas).toHaveLength(3);
  expect(r.cobrancas.every((c) => c.natureza === "receber" && !c.externa)).toBe(true);
});
it("recusa conflito sem criar parcela anterior do lote e não recria cancelada", async () => {
  const { s, d } = await preparar();
  const [c] = await s.gerarMensalidades(e, { ...d, competenciaInicial: "2026-02", quantidade: 1 });
  await expect(s.gerarMensalidades(e, { ...d, valorCentavos: 200000 })).rejects.toMatchObject({ status: 409 });
  expect((await s.resumo(e)).cobrancas).toHaveLength(1);
  await s.cancelarCobranca(e, c!.id, "Cancelamento fictício de teste.");
  await expect(s.gerarMensalidades(e, d)).rejects.toMatchObject({ status: 409 });
});
it("recusa empresa/tenant alheios, revisão antiga, datas fora do contrato e campos indevidos", async () => {
  const { s, d } = await preparar();
  await expect(s.gerarMensalidades({ ...e, empresa: "00000000-0000-4000-8000-000000000012" }, d)).rejects.toMatchObject(
    { status: 404 },
  );
  await expect(s.gerarMensalidades({ ...e, tenant: "00000000-0000-4000-8000-000000000002" }, d)).rejects.toMatchObject({
    status: 404,
  });
  await expect(s.gerarMensalidades(e, { ...d, revisaoContrato: 2 })).rejects.toMatchObject({ status: 409 });
  await expect(s.gerarMensalidades(e, { ...d, competenciaInicial: "2025-12" })).rejects.toThrow();
  await expect(s.gerarMensalidades(e, { ...d, quantidade: 25 })).rejects.toThrow();
  await expect(s.gerarMensalidades(e, { ...d, competenciaInicial: "2026-13" })).rejects.toThrow();
  await expect(s.gerarMensalidades(e, { ...d, emitir: true } as typeof d)).rejects.toThrow();
  expect((await s.resumo(e)).cobrancas).toHaveLength(0);
});
it("não gera aluguel para contrato de comprador", async () => {
  const { s, d } = await preparar("comprador");
  await expect(s.gerarMensalidades(e, d)).rejects.toThrow(/locatário/);
});
