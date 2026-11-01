import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ImplantacaoFiscal } from "./implantacao.ts";

it("isola estabelecimento e rejeita revisão antiga sem transformar declaração em autorização", async () => {
  const s = new ImplantacaoFiscal(new RegistrosMemoria());
  const dados = {
    regime: "nao_informado" as const,
    uf: "MT" as const,
    municipioIbge: "5107958",
    inscricaoEstadual: "",
    inscricaoMunicipal: "",
    certificado: "nao_verificado" as const,
    credenciamento: "nao_verificado" as const,
    csc: "nao_verificado" as const,
  };
  const a = await s.salvar("00000000-0000-4000-8000-000000000001", "e", "equipe", { revisao: 0, dados });
  expect(a.revisao).toBe(1);
  expect(await s.obter("00000000-0000-4000-8000-000000000002", "e")).toBeNull();
  expect(await s.obter("00000000-0000-4000-8000-000000000001", "outra")).toBeNull();
  await expect(s.salvar("00000000-0000-4000-8000-000000000001", "e", "equipe", { revisao: 0, dados })).rejects.toThrow(
    /atualizado/,
  );
  const concorrentes = await Promise.allSettled([
    s.salvar("00000000-0000-4000-8000-000000000001", "e", "equipe", { revisao: 1, dados }),
    s.salvar("00000000-0000-4000-8000-000000000001", "e", "equipe", { revisao: 1, dados }),
  ]);
  expect(concorrentes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(concorrentes.filter((r) => r.status === "rejected")).toHaveLength(1);
  expect(JSON.stringify(a)).not.toContain("autorizada");
});
it("não aceita segredo ou campos desconhecidos no cadastro de implantação", async () => {
  const s = new ImplantacaoFiscal(new RegistrosMemoria());
  await expect(
    s.salvar("00000000-0000-4000-8000-000000000001", "e", "equipe", {
      revisao: 0,
      dados: { senha: "segredo" },
    } as never),
  ).rejects.toThrow();
});
