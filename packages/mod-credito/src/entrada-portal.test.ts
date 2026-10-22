import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { EntradaCreditoPortal } from "./entrada-portal.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000011",
  id = "00000000-0000-4000-8000-000000000021";
const entrada = {
  idOrigem: id,
  clientePortalId: id,
  origem: "proposta" as const,
  versao: 1,
  produto: "imobiliario",
  valorBemCentavos: 30000000,
  entradaCentavos: 6000000,
  rendaCentavos: 900000,
  compromissosCentavos: 100000,
};
it("recebe proposta idempotente e atualiza só versões novas sem decidir crédito", async () => {
  const s = new EntradaCreditoPortal(new RegistrosMemoria());
  const a = await s.receber(t, e, entrada);
  const b = await s.receber(t, e, entrada);
  expect(a.id).toBe(b.id);
  expect(await s.listar(t, e)).toHaveLength(1);
  expect(a.situacao).toBe("aguardando_vinculo_pessoa");
  await s.receber(t, e, { ...entrada, versao: 2, valorBemCentavos: 31000000 });
  await s.receber(t, e, entrada);
  expect((await s.listar(t, e))[0]?.valorBemCentavos).toBe(31000000);
  expect(await s.listar(t, "00000000-0000-4000-8000-000000000012")).toHaveLength(0);
  expect(await s.listar("00000000-0000-4000-8000-000000000002", e)).toHaveLength(0);
});
it("recusa campos pessoais/de saúde não previstos no contrato", async () => {
  const s = new EntradaCreditoPortal(new RegistrosMemoria());
  await expect(s.receber(t, e, { ...entrada, receita: "fora do domínio" })).rejects.toThrow();
});

it("a criação de análise por origem é idempotente e preserva a decisão humana", async () => {
  const { ServicoCredito } = await import("./servico.ts");
  const s = new ServicoCredito(new RegistrosMemoria());
  const dados = {
    operacao: "financiamento_imobiliario" as const,
    empresaId: e,
    participantes: [
      { pessoaId: id, papel: "titular" as const, rendaMensalCentavos: 900000, tipoRenda: "formal" as const },
    ],
    valores: {
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      prazoMeses: 360,
      taxaAnualPercent: 10,
      sistema: "SAC" as const,
      aluguelCentavos: 0,
      compromissosMensaisCentavos: 100000,
    },
  };
  const a = await s.criar(t, "analista", dados, false, "portal:entrada");
  const b = await s.criar(t, "analista", dados, false, "portal:entrada");
  expect(a.id).toBe(b.id);
  expect(await s.listar(t)).toHaveLength(1);
  expect(a.decisao).toBeNull();
});
