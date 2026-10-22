import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  ErroOtica,
  ETAPAS_OS,
  type LembreteRecompra,
  lojaEntrada,
  movimentoEntrada,
  osEntrada,
  produtoEntrada,
  reguaRecompra,
  ServicoOtica,
  transferenciaEntrada,
  vendaEntrada,
} from "./dominio.ts";
import { carregarExemplo } from "./exemplo.ts";
import { type RepositorioReceitas, receitaEntrada, ServicoReceitas } from "./receitas.ts";

export * from "./dominio.ts";
export { ReceitasMemoria, ReceitasPostgres, type RepositorioReceitas } from "./receitas.ts";

export const PERMISSOES_OTICA = [
  "otica.ler",
  "otica.vender",
  "otica.estoque",
  "otica.os",
  "otica.receita.ler",
  "otica.receita.gravar",
] as const;

/** Eventos da ótica levam só ids e valores da venda — nunca campos da receita. */
export const EVENTOS_OTICA = [
  "otica.venda.registrada",
  "otica.venda.paga",
  "otica.venda.cancelada",
  "otica.venda.devolvida",
  "otica.os.atualizada",
] as const;

/** Serviço de vínculos do módulo pessoas (pelo nome, como o mod-crm usa). */
const SERVICO_VINCULOS = "pessoas.vinculos";
interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}

/**
 * Empresa ótica padrão do tenant quando a instalação não informa OTICA_EMPRESA_ID:
 * um id estável derivado do tenant, para não misturar a ótica com a imobiliária.
 */
export function empresaOticaPadrao(tenant: string): string {
  const h = createHash("sha256").update(`otica:${tenant}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

type Ctx = ContextoPlataforma & { tenantId: string };
const tem = (ctx: ContextoPlataforma, permissao: string) => ctx.permissoes.has(permissao) || ctx.permissoes.has("*");
function exigir(ctx: ContextoPlataforma, permissao: string) {
  if (!tem(ctx, permissao)) throw new TRPCError({ code: "FORBIDDEN", message: `Permissão necessária: ${permissao}` });
}
async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroOtica) throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    throw e;
  }
}

/**
 * Oferta de outra empresa do grupo só para quem já tem vínculo com ela ou consentiu com
 * `compartilhamento_grupo` (core.consentimentos). Na falta do serviço ou em erro, bloqueia.
 */
async function filtrarPorConsentimento(ctx: Ctx, lembretes: LembreteRecompra[], empresaOferta: string) {
  const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
    ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
    : null;
  const vinculos = ctx.servicos.existe(SERVICO_VINCULOS) ? ctx.servicos.obter<ServicoVinculos>(SERVICO_VINCULOS) : null;
  const decisoes = new Map<string, boolean>();
  const pode = async (pessoaId: string) => {
    const cache = decisoes.get(pessoaId);
    if (cache !== undefined) return cache;
    let ok = false;
    try {
      if (vinculos && (await vinculos.empresasDaPessoa(ctx.tenantId, pessoaId)).includes(empresaOferta)) ok = true;
      else if (consentimentos) ok = await consentimentos.possuiBase(ctx.tenantId, pessoaId, "compartilhamento_grupo");
    } catch {
      ok = false;
    }
    decisoes.set(pessoaId, ok);
    return ok;
  };
  const itens: LembreteRecompra[] = [];
  for (const l of lembretes) if (await pode(l.pessoaId)) itens.push(l);
  return { itens, bloqueadosSemConsentimento: lembretes.length - itens.length };
}

export interface ConfigOtica {
  repositorio: RepositorioRegistros;
  receitas: RepositorioReceitas;
  /** Empresa ótica do tenant da sessão (as lojas são unidades dela). */
  resolverEmpresa: (tenant: string) => Promise<{ id: string; nome: string } | null>;
  /** Carrega dados de exemplo identificados no primeiro acesso (só no modo em memória). */
  exemplo?: boolean;
  agora?: () => Date;
}

export function criarModuloOtica(config: ConfigOtica) {
  const agora = config.agora ?? (() => new Date());
  const otica = new ServicoOtica(config.repositorio, agora);
  const receitas = new ServicoReceitas(
    config.receitas,
    async (t, e, lojaId) => (await otica.listarLojas(t, e)).some((l) => l.id === lojaId && l.ativa),
    agora,
  );
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria";
  const carregando = new Map<string, Promise<void>>();
  const empresa = async (tenant: string) => {
    const e = await config.resolverEmpresa(tenant);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa ótica não configurada para esta sessão." });
    if (exemplo) {
      let p = carregando.get(tenant);
      if (!p) {
        p = otica
          .listarLojas(tenant, e.id)
          .then((lojas) => (lojas.length ? undefined : carregarExemplo(otica, tenant, e.id, agora())));
        carregando.set(tenant, p);
      }
      await p;
    }
    return e;
  };
  const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
  const id = z.object({ id: z.string().uuid() });
  const filtroLoja = z.object({ lojaId: z.string().uuid().optional() }).optional();
  const lembretes = async (
    ctx: Ctx,
    entrada: { lojaId?: string; mesesSemCompra: number; diasAntecedencia: number },
  ) => {
    const e = await empresa(ctx.tenantId);
    return reguaRecompra({
      hoje: otica.hoje(),
      mesesSemCompra: entrada.mesesSemCompra,
      diasAntecedencia: entrada.diasAntecedencia,
      lojaId: entrada.lojaId,
      vendas: await otica.vendasParaRecompra(ctx.tenantId, e.id),
      vencimentos: await config.receitas.vencimentos(ctx.tenantId, e.id),
    });
  };
  const entradaRecompra = z.object({
    lojaId: z.string().uuid().optional(),
    mesesSemCompra: z.number().int().min(1).max(60).default(12),
    diasAntecedencia: z.number().int().min(0).max(365).default(30),
  });

  const oticaRouter = router({
    resumo: procedimentoComPermissao("otica.ler").query(async ({ ctx }) => {
      const e = await empresa(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        exemplo,
        empresa: e,
        lojas: await otica.listarLojas(ctx.tenantId, e.id),
        produtos: await otica.listarProdutos(ctx.tenantId, e.id),
        hoje: otica.hoje(),
        etapasOs: ETAPAS_OS,
        permissoes: {
          vender: tem(ctx, "otica.vender"),
          estoque: tem(ctx, "otica.estoque"),
          os: tem(ctx, "otica.os"),
          receitaLer: tem(ctx, "otica.receita.ler"),
          receitaGravar: tem(ctx, "otica.receita.gravar"),
        },
      };
    }),
    lojas: router({
      salvar: procedimentoComPermissao("otica.estoque")
        .input(lojaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.salvarLoja(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
    produtos: router({
      salvar: procedimentoComPermissao("otica.estoque")
        .input(produtoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.salvarProduto(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
    estoque: router({
      saldos: procedimentoComPermissao("otica.ler")
        .input(filtroLoja)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return otica.saldos(ctx.tenantId, e.id, input?.lojaId);
        }),
      movimentos: procedimentoComPermissao("otica.ler")
        .input(filtroLoja)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return otica.movimentos(ctx.tenantId, e.id, { lojaId: input?.lojaId, limite: 50 });
        }),
      movimentar: procedimentoComPermissao("otica.estoque")
        .input(movimentoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.movimentar(ctx.tenantId, e.id, autor(ctx), input));
        }),
      transferir: procedimentoComPermissao("otica.estoque")
        .input(transferenciaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.transferir(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
    vendas: router({
      listar: procedimentoComPermissao("otica.ler")
        .input(filtroLoja)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return otica.listarVendas(ctx.tenantId, e.id, input?.lojaId);
        }),
      registrar: procedimentoComPermissao("otica.vender")
        .input(vendaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() => otica.registrarVenda(ctx.tenantId, e.id, autor(ctx), input));
          if (r.nova)
            await ctx.eventos.publicar("otica.venda.registrada", ctx.tenantId, {
              vendaId: r.venda.id,
              lojaId: r.venda.lojaId,
              pessoaId: r.venda.pessoaId,
              totalCentavos: r.venda.totalCentavos,
            });
          return r.venda;
        }),
      pagar: procedimentoComPermissao("otica.vender")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() => otica.pagar(ctx.tenantId, e.id, autor(ctx), input.id));
          if (r.mudou) await ctx.eventos.publicar("otica.venda.paga", ctx.tenantId, { vendaId: r.venda.id });
          return r.venda;
        }),
      cancelar: procedimentoComPermissao("otica.vender")
        .input(id.extend({ motivo: z.string().trim().min(5).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() =>
            otica.estornar(ctx.tenantId, e.id, autor(ctx), input.id, "cancelar", input.motivo),
          );
          if (r.mudou) await ctx.eventos.publicar("otica.venda.cancelada", ctx.tenantId, { vendaId: r.venda.id });
          return r.venda;
        }),
      devolver: procedimentoComPermissao("otica.vender")
        .input(id.extend({ motivo: z.string().trim().min(5).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() =>
            otica.estornar(ctx.tenantId, e.id, autor(ctx), input.id, "devolver", input.motivo),
          );
          if (r.mudou) await ctx.eventos.publicar("otica.venda.devolvida", ctx.tenantId, { vendaId: r.venda.id });
          return r.venda;
        }),
    }),
    os: router({
      listar: procedimentoComPermissao("otica.ler")
        .input(filtroLoja)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return otica.listarOs(ctx.tenantId, e.id, input?.lojaId);
        }),
      abrir: procedimentoComPermissao("otica.os")
        .input(osEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() =>
            otica.abrirOs(ctx.tenantId, e.id, autor(ctx), input, (receitaId, pessoaId) =>
              config.receitas.existe(ctx.tenantId, e.id, receitaId, pessoaId),
            ),
          );
          if (r.nova)
            await ctx.eventos.publicar("otica.os.atualizada", ctx.tenantId, {
              osId: r.os.id,
              protocolo: r.os.protocolo,
              status: r.os.status,
            });
          return r.os;
        }),
      avancar: procedimentoComPermissao("otica.os")
        .input(id.extend({ para: z.enum(ETAPAS_OS) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() => otica.avancarOs(ctx.tenantId, e.id, autor(ctx), input.id, input.para));
          if (r.mudou)
            await ctx.eventos.publicar("otica.os.atualizada", ctx.tenantId, {
              osId: r.os.id,
              protocolo: r.os.protocolo,
              status: r.os.status,
            });
          return r.os;
        }),
    }),
    recompra: router({
      listar: procedimentoComPermissao("otica.ler")
        .input(entradaRecompra.extend({ empresaOfertaId: z.string().uuid().optional() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const lista = await lembretes(ctx, input);
          if (!input.empresaOfertaId || input.empresaOfertaId === e.id)
            return { itens: lista, bloqueadosSemConsentimento: 0, ofertaDoGrupo: false };
          return { ...(await filtrarPorConsentimento(ctx, lista, input.empresaOfertaId)), ofertaDoGrupo: true };
        }),
    }),
    receitas: router({
      daPessoa: procedimentoComPermissao("otica.receita.ler")
        .input(z.object({ pessoaId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return receitas.daPessoa(ctx.tenantId, e.id, autor(ctx), input.pessoaId);
        }),
      gravar: procedimentoComPermissao("otica.receita.gravar")
        .input(receitaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          // Sem evento: a existência de receita não sai do módulo.
          return regra(() => receitas.gravar(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
  });

  const ferramentaStatusOs: FerramentaAgente = {
    nome: "otica_status_os",
    descricao:
      "Consulta o andamento de uma ordem de serviço de laboratório da ótica pelo protocolo (OS-AAAA-NNNNNN): etapa, prazo prometido e atraso. Não revela receita, medidas nem dados do cliente.",
    entrada: z.object({ protocolo: z.string().regex(/^OS-\d{4}-\d{6}$/) }),
    permissao: "otica.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "otica.ler");
      const { protocolo } = entrada as { protocolo: string };
      const e = await empresa(ctx.tenantId);
      return (await otica.statusPorProtocolo(ctx.tenantId, e.id, protocolo)) ?? { encontrada: false };
    },
  };
  const ferramentaRecompra: FerramentaAgente = {
    nome: "otica_lembretes_recompra",
    descricao:
      "Lista clientes de uma loja da ótica com receita vencendo/vencida ou sem compra há N meses, para lembrete da própria ótica. Devolve só pessoaId, loja, data e motivo — nenhum valor de receita. Antes de contatar, confira o limite de contatos do grupo (crm_pode_contatar).",
    entrada: entradaRecompra.extend({ lojaId: z.string().uuid() }),
    permissao: "otica.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "otica.ler");
      return lembretes(ctx, entradaRecompra.extend({ lojaId: z.string().uuid() }).parse(entrada));
    },
  };

  return {
    otica,
    receitas,
    router: oticaRouter,
    modulo: definirModulo({
      nome: "otica",
      versao: "0.1.0",
      descricao:
        "Óticas do grupo: lojas, catálogo, estoque por loja, vendas, OS de laboratório, receita isolada e régua de recompra",
      dependeDe: ["core", "pessoas"],
      permissoes: [...PERMISSOES_OTICA],
      eventosPublicados: [...EVENTOS_OTICA],
      router: oticaRouter,
      ferramentas: [ferramentaStatusOs, ferramentaRecompra],
    }),
  };
}
