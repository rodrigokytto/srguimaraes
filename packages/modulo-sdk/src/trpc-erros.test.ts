import { TRPCError } from "@trpc/server";
import { describe, expect, it } from "vitest";
import { BarramentoMemoria } from "./eventos.ts";
import { RegistroServicos } from "./servicos.ts";
import { MENSAGEM_ERRO_INTERNO, procedimentoPublico, router } from "./trpc.ts";

const ctx = {
  tenantId: null,
  usuarioId: null,
  permissoes: new Set<string>(),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
};

describe("erros da API pública", () => {
  const r = router({
    falhaBanco: procedimentoPublico.query(() => {
      throw new Error(
        'Failed query: select "id" from "imobiliaria"."imovel" params: 00000000-0000-4000-8000-000000000001',
      );
    }),
    pedidoInvalido: procedimentoPublico.query(() => {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o site." });
    }),
  });

  it("não mostra a consulta SQL nem o tenant ao visitante", async () => {
    const chamar = r.createCaller(ctx);
    const erro = await chamar.falhaBanco().catch((e) => e);
    const forma = r._def._config.errorFormatter({
      error: erro,
      type: "query",
      path: "falhaBanco",
      input: undefined,
      ctx,
      shape: {
        message: erro.message,
        code: -32603,
        data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500, path: "falhaBanco", stack: "pilha" },
      },
    });
    expect(forma.message).toBe(MENSAGEM_ERRO_INTERNO);
    expect(JSON.stringify(forma)).not.toMatch(/Failed query|imobiliaria|0000-4000|pilha/);
  });

  it("mantém a mensagem dos erros de validação", async () => {
    const erro = await r
      .createCaller(ctx)
      .pedidoInvalido()
      .catch((e) => e);
    const forma = r._def._config.errorFormatter({
      error: erro,
      type: "query",
      path: "pedidoInvalido",
      input: undefined,
      ctx,
      shape: { message: erro.message, code: -32600, data: { code: "BAD_REQUEST", httpStatus: 400, path: "x" } },
    });
    expect(forma.message).toBe("Informe o site.");
  });
});
