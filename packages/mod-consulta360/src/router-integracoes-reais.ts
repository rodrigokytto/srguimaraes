import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CATALOGO_BUREAUS } from "./catalogo-bureaus.ts";
import { ErroFonteAberta, FontesAbertasConsulta360 } from "./fontes-abertas.ts";

/** Rotas tRPC reais, separadas do roteador compatível do servidor legado. */
export function criarRouterIntegracoesConsulta360() {
  const fontes = new FontesAbertasConsulta360();
  return router({
    integracoesBureaus: procedimentoComPermissao("consulta360.administrar")
      .query(() => CATALOGO_BUREAUS),
    consultarFonteAberta: procedimentoComPermissao("consulta360.consultar")
      .input(z.object({ tipo: z.enum(["cnpj", "cep"]), identificador: z.string().trim().min(8).max(20) }))
      .mutation(async ({ ctx, input }) => {
        try { return await fontes.consultar(ctx.tenantId, input.tipo, input.identificador); }
        catch (erro) {
          if (erro instanceof ErroFonteAberta) throw new TRPCError({
            code: erro.codigo === "INVALIDO" ? "BAD_REQUEST" : erro.codigo === "LIMITE" ? "TOO_MANY_REQUESTS" : erro.codigo === "NAO_ENCONTRADO" ? "NOT_FOUND" : "BAD_GATEWAY",
            message: erro.message,
          });
          throw erro;
        }
      }),
  });
}
