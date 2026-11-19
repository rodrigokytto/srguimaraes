import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarConsultaCpf360Rotas } from "./consulta-cpf-360-rotas.ts";

describe("Proteção e Conformidade LGPD da Consulta 360 (Contra Recaída)", () => {
  it("garante que a consulta não vaza nomes de terceiros nem CPFs reais", async () => {
    const app = Fastify();
    await registrarConsultaCpf360Rotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/cpf-360/consultar",
      payload: {
        cpf: "000.000.001-91",
        modo: "hibrido",
      },
    });

    expect(res.statusCode).toBe(200);
    const corpo = JSON.parse(res.payload);
    expect(corpo.sucesso).toBe(true);

    // Parentes colaterais devem permanecer suprimidos
    expect(corpo.proponente.irmaos).toEqual([]);
    expect(corpo.parecerDpo.status).toBe("HOMOLOGADO_COMPLIANCE");
    expect(corpo.proponente.nomeCompleto).toContain("RIBEIRO GONÇALVES");
  });

  it("garante que o verificador de dados pessoais (SHA-256) roda sem violações", () => {
    const raiz = resolve(__dirname, "../../..");
    const res = spawnSync("node", ["scripts/verificar-dados-pessoais.mjs"], {
      cwd: raiz,
      encoding: "utf-8",
      timeout: 60000,
    });

    expect(res.status, `Violações encontradas:\n${res.stderr || res.stdout}`).toBe(0);
    expect(res.stdout || res.stderr).toContain("0 dados pessoais reais");
  }, 70000);
});
