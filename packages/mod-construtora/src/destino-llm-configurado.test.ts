import { afterEach, expect, it, vi } from "vitest";
import { entradaViabilidadeFinanceira, MotorViabilidadeFinanceira } from "./motor-viabilidade-financeira.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("não transmite chave ou dados para destino implícito", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("OPENAI_API_KEY", "chave-ficticia-de-teste");
  vi.stubEnv("OPENAI_API_BASE", "");
  vi.stubEnv("OPENAI_BASE_URL", "");
  const enviar = vi.fn();
  vi.stubGlobal("fetch", enviar);
  const resultado = await MotorViabilidadeFinanceira.calcularComLlm(
    entradaViabilidadeFinanceira.parse({ investimentoInicialCentavos: 10000, economiaMensalCentavos: 1000 }),
  );
  expect(resultado.fluxoMensalDetalhado.length).toBeGreaterThan(0);
  expect(enviar).not.toHaveBeenCalled();
});
