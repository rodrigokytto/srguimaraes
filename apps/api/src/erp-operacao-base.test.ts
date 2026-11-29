import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { proximoNumero } from "./erp-operacao-base.ts";

const TENANT = "66666666-6666-4666-8666-666666666666";

describe("numeração sequencial do ERP", () => {
  it("chamadas paralelas na mesma série recebem números distintos e sem buraco; empresas e séries não se misturam", async () => {
    const repo = new RegistrosMemoria();
    const numerar = (empresa: string, serie: string) =>
      repo.transacao(TENANT, (tx) => proximoNumero(tx, empresa, serie));
    const numeros = await Promise.all(Array.from({ length: 20 }, () => numerar("emp-a", "pdv_venda")));
    expect([...numeros].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(await numerar("emp-b", "pdv_venda")).toBe(1);
    expect(await numerar("emp-a", "compra_pedido")).toBe(1);
  });
});
