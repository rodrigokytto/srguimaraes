import { describe, expect, it } from "vitest";
import { consultarEnderecoPorCep } from "./consultaCep";

describe("Serviço de Consulta de CEP", () => {
  it("deve retornar dados completos para CEP de Tangará da Serra (78300-060)", async () => {
    const res = await consultarEnderecoPorCep("78300-060");
    expect(res).not.toBeNull();
    if (res) {
      expect(res.cep).toBe("78300060");
      expect(res.cidade).toBe("Tangará da Serra");
      expect(res.uf).toBe("MT");
      expect(res.atendidoTangara).toBe(true);
      expect(res.bairro).toBeTruthy();
    }
  });

  it("deve retornar null para CEP inválido ou incompleto", async () => {
    const res = await consultarEnderecoPorCep("123");
    expect(res).toBeNull();
  });
});
