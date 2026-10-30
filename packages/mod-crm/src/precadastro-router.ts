import type { RepositorioRegistros } from "@plataforma/db";
import { NOME_SERVICO_IDENTIDADE, type ServicoIdentidade } from "@plataforma/mod-core";
import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { FichasCliente } from "./ficha-cliente.ts";
import type { ConfigNegocios } from "./negocios-router.ts";

export interface ConfigPreCadastro {
  fonte: (
    tenant: string,
    empresa: string,
    cursor?: string,
    limite?: number,
  ) => Promise<{
    itens: {
      pessoaId: string;
      nome: string;
      fontes: string[];
      atualizadoEm: string;
      contatos: { emails: string[]; telefones: string[] };
      atendimentoAutorizado: boolean;
    }[];
    proximoCursor: string | null;
  }>;
}

export function criarRotasPreCadastro(repo: RepositorioRegistros, config?: ConfigPreCadastro, acesso?: ConfigNegocios) {
  const fichas = new FichasCliente(repo);
  return router({
    listar: procedimentoComPermissao("crm.comercial.ler")
      .input(
        z.object({
          empresaId: z.string().uuid(),
          cursor: z.string().uuid().optional(),
          limite: z.number().int().min(1).max(100).default(50),
        }),
      )
      .query(async ({ ctx, input }) => {
        const tem = (p: string) => ctx.permissoes.has("*") || ctx.permissoes.has(p);
        if (!tem("pessoas.ler") || !tem("pessoas.ver_dados_completos"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso ao pré-cadastro." });
        if (!config || !acesso)
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Pré-cadastro não configurado." });
        if (!(await acesso.empresas(ctx)).some((e) => e.id === input.empresaId))
          throw new TRPCError({ code: "FORBIDDEN", message: "Empresa indisponível." });
        const pagina = await config.fonte(ctx.tenantId, input.empresaId, input.cursor, input.limite);
        const lista = await fichas.listarEmpresa(ctx.tenantId, input.empresaId);
        const itens = await Promise.all(
          pagina.itens.map(async (item) => {
            const identidade = ctx.servicos.existe(NOME_SERVICO_IDENTIDADE)
              ? await ctx.servicos
                  .obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE)
                  .resolver(ctx.tenantId, item.pessoaId)
              : null;
            const ids = new Set(identidade?.aliases ?? [item.pessoaId]);
            const interesses = lista
              .filter((f) => ids.has(f.pessoaId))
              .map((f) => ({
                id: f.id,
                objetivo: f.dados.objetivo,
                etapa: f.dados.etapa,
                cidade: f.dados.cidade,
                bairros: f.dados.bairros,
                tipos: f.dados.tipos,
                orcamentoMin: f.dados.orcamentoMin,
                orcamentoMax: f.dados.orcamentoMax,
                prazoPretendido: f.dados.prazoPretendido,
              }));
            return { ...item, interesses };
          }),
        );
        return { itens, proximoCursor: pagina.proximoCursor };
      }),
  });
}
