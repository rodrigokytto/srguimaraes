import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, type FerramentaAgente, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export type TipoMovimentoEstoque = "entrada" | "venda" | "devolucao" | "ajuste";
export type StatusVendaOtica = "rascunho" | "confirmada" | "cancelada";
export type StatusOrdemOtica = "aberta" | "enviada_laboratorio" | "pronta" | "entregue" | "cancelada";

export interface ProdutoOtica {
  id: string;
  lojaId: string;
  sku: string;
  nome: string;
  categoria: "armacao" | "lente" | "lente_contato" | "acessorio" | "servico";
  marca?: string;
  estoque: number;
  estoqueMinimo: number;
  precoCusto: number;
  precoVenda: number;
  ativo: boolean;
  atualizadoEm: string;
}
export interface ItemVendaOtica {
  produtoId: string;
  quantidade: number;
  precoUnitario: number;
}
export interface VendaOtica {
  id: string;
  lojaId: string;
  pessoaId?: string;
  itens: ItemVendaOtica[];
  total: number;
  status: StatusVendaOtica;
  criadoEm: string;
  confirmadoEm?: string;
}
export interface OrdemOtica {
  id: string;
  lojaId: string;
  pessoaId?: string;
  vendaId?: string;
  descricao: string;
  laboratorio?: string;
  etapa: StatusOrdemOtica;
  prazoPrevisto?: string;
  criadaEm: string;
  atualizadaEm: string;
}
export interface ReceitaOtica {
  id: string;
  lojaId: string;
  pessoaId: string;
  dataReceita: string;
  validade?: string;
  dadosProtegidos: string;
  criadaEm: string;
}

interface Config {
  repositorio: RepositorioRegistros;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  agora?: () => Date;
}

const siteEntrada = z.object({ site: z.string().min(2).max(120) });
const produtoEntrada = z.object({
  id: z.string().optional(),
  lojaId: z.string().min(1).max(80),
  sku: z.string().min(1).max(80),
  nome: z.string().min(2).max(160),
  categoria: z.enum(["armacao", "lente", "lente_contato", "acessorio", "servico"]),
  marca: z.string().max(100).optional(),
  estoqueMinimo: z.number().int().nonnegative().max(1_000_000).default(0),
  precoCusto: z.number().nonnegative().max(1_000_000).default(0),
  precoVenda: z.number().nonnegative().max(1_000_000),
});
const permissao = (p: string) => procedimentoComPermissao(p);

export function criarModuloOtica(config: Config) {
  const agora = config.agora ?? (() => new Date());
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  const listarProdutos = (tenant: string, empresaId: string) =>
    config.repositorio.transacao(tenant, (tx) => tx.listar<ProdutoOtica>("produto", empresaId));
  const listarOrdens = (tenant: string, empresaId: string) =>
    config.repositorio.transacao(tenant, (tx) => tx.listar<OrdemOtica>("ordem", empresaId));

  const oticaRouter = router({
    resumo: permissao("otica.ler")
      .input(siteEntrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const [produtos, vendas, ordens] = await Promise.all([
          listarProdutos(ctx.tenantId, e.id),
          config.repositorio.transacao(ctx.tenantId, (tx) => tx.listar<VendaOtica>("venda", e.id)),
          listarOrdens(ctx.tenantId, e.id),
        ]);
        return {
          empresa: e,
          modo: config.repositorio.modo,
          produtos,
          vendas,
          ordens,
          estoqueBaixo: produtos.filter((p) => p.ativo && p.estoque <= p.estoqueMinimo),
          vendasConfirmadas: vendas.filter((v) => v.status === "confirmada").length,
          ordensAbertas: ordens.filter((o) => !["entregue", "cancelada"].includes(o.etapa)).length,
        };
      }),
    catalogo: router({
      listar: permissao("otica.ler")
        .input(siteEntrada)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return listarProdutos(ctx.tenantId, e.id);
        }),
      salvar: permissao("otica.catalogo.gravar")
        .input(siteEntrada.extend({ dados: produtoEntrada }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const em = agora().toISOString();
          const anterior = input.dados.id
            ? await config.repositorio.transacao(ctx.tenantId, async (tx) => {
                const registro = await tx.obterRegistro<ProdutoOtica>("produto", input.dados.id!);
                if (registro && registro.empresaId !== e.id)
                  throw new TRPCError({ code: "FORBIDDEN", message: "Produto pertence a outra empresa." });
                return registro?.valor ?? null;
              })
            : null;
          const produto: ProdutoOtica = {
            ...input.dados,
            id: input.dados.id ?? randomUUID(),
            ativo: anterior?.ativo ?? true,
            estoque: anterior?.estoque ?? 0,
            atualizadoEm: em,
          };
          await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("produto", produto.id, e.id, produto));
          await ctx.eventos.publicar("otica.produto.salvo", ctx.tenantId, {
            empresaId: e.id,
            produtoId: produto.id,
            lojaId: produto.lojaId,
            sku: produto.sku,
            nome: produto.nome,
            categoria: produto.categoria,
            ocorridoEm: em,
          });
          return produto;
        }),
    }),
    estoque: router({
      movimentar: permissao("otica.estoque.gravar")
        .input(
          siteEntrada.extend({
            produtoId: z.string().min(1),
            lojaId: z.string().min(1).max(80),
            tipo: z.enum(["entrada", "venda", "devolucao", "ajuste"]),
            quantidade: z
              .number()
              .int()
              .refine((v) => v !== 0 && Math.abs(v) <= 1_000_000),
            referencia: z.string().min(1).max(160),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const em = agora().toISOString();
          const id = `${input.produtoId}:${input.tipo}:${input.referencia}`;
          const resultado = await config.repositorio.transacao(ctx.tenantId, async (tx) => {
            const atual = await tx.obter<ProdutoOtica>("produto", input.produtoId, e.id);
            if (!atual) throw new TRPCError({ code: "NOT_FOUND", message: "Produto não encontrado." });
            if (atual.lojaId !== input.lojaId)
              throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Produto não pertence à loja informada." });
            if (await tx.obter("movimento", id, e.id))
              return { produtoId: atual.id, estoque: atual.estoque, movimentado: false };
            const novaQuantidade = atual.estoque + input.quantidade;
            if (novaQuantidade < 0)
              throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Estoque insuficiente." });
            const movimento = {
              id,
              produtoId: atual.id,
              lojaId: input.lojaId,
              tipo: input.tipo,
              quantidade: input.quantidade,
              referencia: input.referencia,
              ocorridoEm: em,
            };
            await tx.salvar("movimento", id, e.id, movimento);
            await tx.salvar("produto", atual.id, e.id, {
              ...atual,
              estoque: novaQuantidade,
              atualizadoEm: em,
            });
            return { produtoId: atual.id, estoque: novaQuantidade, movimentado: true };
          });
          await ctx.eventos.publicar(
            "otica.estoque.movimentado",
            ctx.tenantId,
            {
              empresaId: e.id,
              produtoId: resultado.produtoId,
              lojaId: input.lojaId,
              tipo: input.tipo,
              quantidade: input.quantidade,
              ocorridoEm: em,
            },
            { id: `otica:estoque:${id}`, aggregateId: resultado.produtoId },
          );
          return { produtoId: resultado.produtoId, estoque: resultado.estoque };
        }),
    }),
    vendas: router({
      criar: permissao("otica.venda.gravar")
        .input(
          siteEntrada.extend({
            lojaId: z.string().min(1).max(80),
            pessoaId: z.string().optional(),
            itens: z
              .array(
                z.object({
                  produtoId: z.string().min(1),
                  quantidade: z.number().int().positive().max(1000),
                  precoUnitario: z.number().nonnegative(),
                }),
              )
              .min(1)
              .max(100),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const venda: VendaOtica = {
            id: randomUUID(),
            lojaId: input.lojaId,
            pessoaId: input.pessoaId,
            itens: input.itens,
            total: input.itens.reduce((s, i) => s + i.quantidade * i.precoUnitario, 0),
            status: "rascunho",
            criadoEm: agora().toISOString(),
          };
          await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("venda", venda.id, e.id, venda));
          await ctx.eventos.publicar("otica.venda.criada", ctx.tenantId, {
            empresaId: e.id,
            vendaId: venda.id,
            total: venda.total,
            ocorridoEm: venda.criadoEm,
          });
          return venda;
        }),
      confirmar: permissao("otica.venda.confirmar")
        .input(siteEntrada.extend({ vendaId: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const resultado = await config.repositorio.transacao(ctx.tenantId, async (tx) => {
            const venda = await tx.obter<VendaOtica>("venda", input.vendaId, e.id);
            if (!venda) throw new TRPCError({ code: "NOT_FOUND", message: "Venda não encontrada." });
            if (venda.status === "confirmada") return { venda, confirmou: false };
            if (venda.status === "cancelada")
              throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Venda cancelada." });
            const produtos = new Map<string, ProdutoOtica>();
            for (const item of venda.itens) {
              const p = await tx.obter<ProdutoOtica>("produto", item.produtoId, e.id);
              if (!p || p.lojaId !== venda.lojaId)
                throw new TRPCError({ code: "NOT_FOUND", message: "Produto da venda não encontrado na loja." });
              if (p.estoque < item.quantidade)
                throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Estoque insuficiente para ${p.nome}.` });
              produtos.set(p.id, p);
            }
            for (const item of venda.itens) {
              const p = produtos.get(item.produtoId)!;
              const movimentoId = `venda:${venda.id}:${p.id}`;
              if (!(await tx.obter("movimento", movimentoId, e.id))) {
                await tx.salvar("movimento", movimentoId, e.id, {
                  id: movimentoId,
                  produtoId: p.id,
                  lojaId: venda.lojaId,
                  tipo: "venda",
                  quantidade: -item.quantidade,
                  referencia: venda.id,
                  ocorridoEm: agora().toISOString(),
                });
                await tx.salvar("produto", p.id, e.id, {
                  ...p,
                  estoque: p.estoque - item.quantidade,
                  atualizadoEm: agora().toISOString(),
                });
              }
            }
            const confirmada: VendaOtica = {
              ...venda,
              status: "confirmada",
              confirmadoEm: venda.confirmadoEm ?? agora().toISOString(),
            };
            await tx.salvar("venda", venda.id, e.id, confirmada);
            return { venda: confirmada, confirmou: true };
          });
          await ctx.eventos.publicar(
            "otica.venda.confirmada",
            ctx.tenantId,
            {
              empresaId: e.id,
              vendaId: resultado.venda.id,
              lojaId: resultado.venda.lojaId,
              pessoaId: resultado.venda.pessoaId,
              total: resultado.venda.total,
              itens: resultado.venda.itens,
              ocorridoEm: resultado.venda.confirmadoEm ?? agora().toISOString(),
            },
            { id: `otica:venda:confirmada:${resultado.venda.id}`, aggregateId: resultado.venda.id },
          );
          return resultado.venda;
        }),
    }),
    ordens: router({
      listar: permissao("otica.ler")
        .input(siteEntrada)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return listarOrdens(ctx.tenantId, e.id);
        }),
      criar: permissao("otica.ordem.gravar")
        .input(
          siteEntrada.extend({
            lojaId: z.string().min(1).max(80),
            pessoaId: z.string().optional(),
            vendaId: z.string().optional(),
            descricao: z.string().min(5).max(500),
            laboratorio: z.string().max(120).optional(),
            prazoPrevisto: z.string().date().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const em = agora().toISOString();
          const ordem: OrdemOtica = {
            id: randomUUID(),
            lojaId: input.lojaId,
            pessoaId: input.pessoaId,
            vendaId: input.vendaId,
            descricao: input.descricao,
            laboratorio: input.laboratorio,
            prazoPrevisto: input.prazoPrevisto,
            etapa: "aberta",
            criadaEm: em,
            atualizadaEm: em,
          };
          await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("ordem", ordem.id, e.id, ordem));
          await ctx.eventos.publicar("otica.ordem.criada", ctx.tenantId, {
            empresaId: e.id,
            ordemId: ordem.id,
            lojaId: ordem.lojaId,
            pessoaId: ordem.pessoaId,
            laboratorio: ordem.laboratorio,
            etapa: ordem.etapa,
            ocorridoEm: em,
          });
          return ordem;
        }),
      mover: permissao("otica.ordem.gravar")
        .input(
          siteEntrada.extend({
            ordemId: z.string().min(1),
            etapa: z.enum(["aberta", "enviada_laboratorio", "pronta", "entregue", "cancelada"]),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return config.repositorio.transacao(ctx.tenantId, async (tx) => {
            const atual = await tx.obter<OrdemOtica>("ordem", input.ordemId, e.id);
            if (!atual) throw new TRPCError({ code: "NOT_FOUND", message: "Ordem não encontrada." });
            const nova = { ...atual, etapa: input.etapa, atualizadaEm: agora().toISOString() };
            await tx.salvar("ordem", atual.id, e.id, nova);
            return nova;
          });
        }),
    }),
    receitas: router({
      resumo: permissao("otica.ler")
        .input(siteEntrada)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const receitas = await config.repositorio.transacao(ctx.tenantId, (tx) =>
            tx.listar<ReceitaOtica>("receita", e.id),
          );
          return receitas.map(({ id, lojaId, pessoaId, dataReceita, validade, criadaEm }) => ({
            id,
            lojaId,
            pessoaId,
            dataReceita,
            validade,
            criadaEm,
          }));
        }),
      registrar: permissao("otica.receita.gravar")
        .input(
          siteEntrada.extend({
            lojaId: z.string().min(1).max(80),
            pessoaId: z.string().min(1),
            dataReceita: z.string().date(),
            validade: z.string().date().optional(),
            dadosProtegidos: z.string().min(1).max(200_000),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const receita: ReceitaOtica = {
            id: randomUUID(),
            lojaId: input.lojaId,
            pessoaId: input.pessoaId,
            dataReceita: input.dataReceita,
            validade: input.validade,
            dadosProtegidos: input.dadosProtegidos,
            criadaEm: agora().toISOString(),
          };
          await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("receita", receita.id, e.id, receita));
          return {
            id: receita.id,
            pessoaId: receita.pessoaId,
            dataReceita: receita.dataReceita,
            validade: receita.validade,
          };
        }),
      detalhe: permissao("otica.receita.ler")
        .input(siteEntrada.extend({ receitaId: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const receita = await config.repositorio.transacao(ctx.tenantId, (tx) =>
            tx.obter<ReceitaOtica>("receita", input.receitaId, e.id),
          );
          if (!receita) throw new TRPCError({ code: "NOT_FOUND", message: "Receita não encontrada." });
          await ctx.eventos.publicar("otica.receita.acessada", ctx.tenantId, {
            empresaId: e.id,
            receitaId: receita.id,
            usuarioId: ctx.usuarioId,
            ocorridoEm: agora().toISOString(),
          });
          return receita;
        }),
    }),
  });

  const ferramentaBuscarCatalogoEntrada = z.object({
    site: z.string().min(2).max(120),
    lojaId: z.string().max(80).optional(),
    texto: z.string().max(160).optional(),
    categoria: z.enum(["armacao", "lente", "lente_contato", "acessorio", "servico"]).optional(),
    estoqueBaixo: z.boolean().default(false),
  });
  const ferramentaBuscarCatalogo: FerramentaAgente<typeof ferramentaBuscarCatalogoEntrada> = {
    nome: "otica_buscar_catalogo",
    descricao:
      "Busca produtos ativos da própria ótica por loja, SKU, nome, categoria ou estoque baixo. Não devolve receita nem dados de cliente.",
    entrada: ferramentaBuscarCatalogoEntrada,
    permissao: "otica.ler",
    efeitoColateral: false,
    executar: async (ctx, entrada) => {
      const e = await empresa(ctx.tenantId, entrada.site);
      const produtos = await listarProdutos(ctx.tenantId, e.id);
      const texto = entrada.texto?.trim().toLocaleLowerCase("pt-BR");
      return produtos
        .filter((p) => p.ativo)
        .filter((p) => !entrada.lojaId || p.lojaId === entrada.lojaId)
        .filter((p) => !entrada.categoria || p.categoria === entrada.categoria)
        .filter((p) => !entrada.estoqueBaixo || p.estoque <= p.estoqueMinimo)
        .filter((p) => !texto || `${p.sku} ${p.nome} ${p.marca ?? ""}`.toLocaleLowerCase("pt-BR").includes(texto))
        .map(({ id, lojaId, sku, nome, categoria, marca, estoque, estoqueMinimo, precoVenda }) => ({
          id,
          lojaId,
          sku,
          nome,
          categoria,
          marca,
          estoque,
          estoqueMinimo,
          precoVenda,
        }));
    },
  };

  const ferramentaStatusOsEntrada = z.object({ site: z.string().min(2).max(120), ordemId: z.string().min(1).max(160) });
  const ferramentaStatusOs: FerramentaAgente<typeof ferramentaStatusOsEntrada> = {
    nome: "otica_status_os",
    descricao:
      "Consulta o andamento de uma ordem de laboratório da ótica por identificador, prazo e etapa. Não revela receita, grau ou dados do cliente.",
    entrada: ferramentaStatusOsEntrada,
    permissao: "otica.ler",
    efeitoColateral: false,
    executar: async (ctx, entrada) => {
      const e = await empresa(ctx.tenantId, entrada.site);
      const ordem = (await listarOrdens(ctx.tenantId, e.id)).find((item) => item.id === entrada.ordemId);
      if (!ordem) throw new TRPCError({ code: "NOT_FOUND", message: "Ordem de serviço não encontrada." });
      return {
        protocolo: ordem.id,
        lojaId: ordem.lojaId,
        etapa: ordem.etapa,
        prazoPrevisto: ordem.prazoPrevisto ?? null,
        descricao: ordem.descricao,
        atualizadaEm: ordem.atualizadaEm,
      };
    },
  };

  const modulo = definirModulo({
    nome: "otica",
    versao: "0.1.0",
    descricao: "Catálogo, estoque, venda, ordens de laboratório e receita oftalmológica isolada",
    dependeDe: ["core"],
    permissoes: [
      "otica.ler",
      "otica.catalogo.gravar",
      "otica.estoque.gravar",
      "otica.venda.gravar",
      "otica.venda.confirmar",
      "otica.ordem.gravar",
      "otica.receita.gravar",
      "otica.receita.ler",
    ],
    eventosPublicados: [
      "otica.produto.salvo",
      "otica.venda.criada",
      "otica.estoque.movimentado",
      "otica.venda.confirmada",
      "otica.ordem.criada",
      "otica.receita.acessada",
    ],
    router: oticaRouter,
    ferramentas: [ferramentaBuscarCatalogo, ferramentaStatusOs],
  });
  return { modulo, router: oticaRouter };
}
