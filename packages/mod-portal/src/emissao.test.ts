import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { EmissoesCobranca } from "./emissao.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000011",
  conexaoId = "00000000-0000-4000-8000-000000000022",
  cobrancaId = "00000000-0000-4000-8000-000000000033";
const e = { tenant, empresa, ator: "equipe-ficticia" };
const entrada = {
  cobrancaId,
  conexaoId,
  clienteExterno: "cus_ficticio",
  forma: "BOLETO" as const,
  valorCentavos: 10000,
  vencimento: "2026-12-01",
  descricao: "Cobrança fictícia",
};
const pagamento = {
  id: "pay_ficticio",
  cliente: "cus_ficticio",
  valorCentavos: 10000,
  vencimento: "2026-12-01",
  situacao: "aberta" as const,
  ambiente: "homologacao" as const,
};
async function preparar(repo = new RegistrosMemoria()) {
  await repo.transacao(tenant, (tx) =>
    tx.salvar("cobranca", cobrancaId, empresa, {
      id: cobrancaId,
      empresa,
      natureza: "receber",
      cancelada: false,
      valorCentavos: 10000,
      vencimento: "2026-12-01",
    }),
  );
  return new EmissoesCobranca(repo, false);
}
describe("Emissão persistente", () => {
  it("serializa emissão concorrente e não envia dois pedidos", async () => {
    const s = await preparar();
    let chamadas = 0;
    let emitido = false;
    const a = {
      emitir: async () => {
        chamadas++;
        emitido = true;
        return pagamento;
      },
      recuperar: async () => (emitido ? pagamento : null),
    };
    await Promise.all([s.executar(e, entrada, a), s.executar(e, entrada, a)]);
    expect(chamadas).toBe(1);
    expect((await s.executar(e, entrada, a)).pagamento?.id).toBe(pagamento.id);
  });
  it("recupera resultado incerto por referência sem reenviar", async () => {
    const repo = new RegistrosMemoria(),
      s = await preparar(repo);
    let chamadas = 0;
    const a = {
      emitir: async () => {
        chamadas++;
        throw new Error("token-ficticio-nao-expor");
      },
      recuperar: async () => null,
    };
    const r = await s.executar(e, entrada, a);
    expect(r.situacao).toBe("incerta");
    expect(JSON.stringify(r)).not.toContain("token-ficticio");
    await s.executar(e, entrada, a);
    expect(chamadas).toBe(1);
    const outra = new EmissoesCobranca(repo, false);
    expect((await outra.executar(e, entrada, { ...a, recuperar: async () => pagamento })).situacao).toBe("emitida");
    expect(chamadas).toBe(1);
  });
  it("bloqueia reutilizar referência com dados divergentes ou sem Postgres em produção", async () => {
    const s = await preparar();
    const a = { emitir: async () => pagamento, recuperar: async () => pagamento };
    await s.executar(e, entrada, a);
    await expect(s.executar(e, { ...entrada, valorCentavos: 2 }, a)).rejects.toThrow();
    await expect(new EmissoesCobranca(new RegistrosMemoria(), true).executar(e, entrada, a)).rejects.toThrow();
  });
});
