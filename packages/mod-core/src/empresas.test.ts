import type { Banco } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { servicoEmpresas } from "./empresas.ts";

describe("pertencimento de empresa operacional", () => {
  it("aceita identidade confirmada pelo adaptador confiável sem exigir cópia no Core", async () => {
    const transaction = vi.fn().mockRejectedValue(new Error("Banco de teste indisponível"));
    const banco = { transaction } as unknown as Banco;
    const fonte = {
      pertenceAoTenant: vi.fn(async (t: string, e: string) => t === "tenant-ficticio" && e === "empresa-ficticia"),
    };
    const servico = servicoEmpresas(banco, () => fonte);
    await expect(servico.pertenceAoTenant("tenant-ficticio", "empresa-ficticia")).resolves.toBe(true);
    expect(fonte.pertenceAoTenant).toHaveBeenCalledWith("tenant-ficticio", "empresa-ficticia");
    expect(transaction).not.toHaveBeenCalled();
  });
  it("não aceita identidade recusada pela fonte quando o Core está indisponível", async () => {
    const transaction = vi.fn().mockRejectedValue(new Error("Banco de teste indisponível"));
    const banco = { transaction } as unknown as Banco;
    const servico = servicoEmpresas(banco, () => ({ pertenceAoTenant: async () => false }));
    await expect(servico.pertenceAoTenant("outro-tenant-ficticio", "empresa-ficticia")).rejects.toThrow(
      "Banco de teste indisponível",
    );
  });
});
