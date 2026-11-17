import { createHash } from "node:crypto";
import { type Banco, comTenant, RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import {
  NOME_SERVICO_CONSENTIMENTOS,
  NOME_SERVICO_IDENTIDADE,
  type ServicoConsentimentos,
  type ServicoIdentidade,
} from "@plataforma/mod-core";
import {
  type ContextoPlataforma,
  type DependenciasModulo,
  definirModulo,
  type EventoDominio,
  type FerramentaAgente,
  podeVerAgendaEquipe,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { and, asc, eq, lte } from "drizzle-orm";
import { z } from "zod";
import {
  type AcaoComercial,
  AcoesComerciais,
  type EntradaAcaoComercial,
  motivoAcaoComercial,
} from "./acoes-comerciais.ts";
import { criarRotasAgenda } from "./agenda-operacional-router.ts";
import { AndamentosCreditoCrm } from "./andamento-credito.ts";
import { criarServicoContatos, entradaContato, NOME_SERVICO_CONTATOS, type ServicoContatos } from "./contatos.ts";
import { fechamentoRouter } from "./fechamento.ts";
import type { InteracaoFicha } from "./ficha-cliente.ts";
import {
  type ConfigFichaCliente,
  criarFerramentaAssistenteFicha,
  criarRotasFichaCliente,
} from "./ficha-cliente-router.ts";
import { CentralNegocios } from "./negocios.ts";
import { type ConfigNegocios, criarRotasNegocios } from "./negocios-router.ts";
import { type ConfigPreCadastro, criarRotasPreCadastro } from "./precadastro-router.ts";
import { exigeConsentimentoGrupo } from "./regras.ts";
import { funis, oportunidades, reservasContato } from "./schema.ts";
import { SelecoesPrivadas } from "./selecoes.ts";
import { type ConfigSelecoes, criarRotasSelecoes } from "./selecoes-router.ts";

export { type AcaoComercial, AcoesComerciais, type EntradaAcaoComercial } from "./acoes-comerciais.ts";
export * from "./andamento-credito.ts";
export * from "./contatos.ts";
export * from "./fechamento.ts";

export type FonteComercial =
  | { origem: EntradaAcaoComercial["origem"]; itens: EntradaAcaoComercial[]; indisponivel?: false }
  | { origem: EntradaAcaoComercial["origem"]; indisponivel: true };

interface ConfigComercial {
  selecoes?: ConfigSelecoes;
  preCadastros?: ConfigPreCadastro;
  fichaCliente?: ConfigFichaCliente;
  negocios?: ConfigNegocios;
  producao?: boolean;
  prepararContato?: (
    ctx: Ctx,
    empresa: string,
    acao: AcaoComercial,
  ) => Promise<{ disponivel: boolean; motivo: string; conversaId?: string }>;

  responsaveisDisponiveis?: (tenant: string, empresa: string) => Promise<{ id: string; nome: string }[]>;
  nomeResponsavel?: (tenant: string, id: string) => Promise<string | null>;
  origens?: (ctx: Ctx) => EntradaAcaoComercial["origem"][];
  repositorio?: RepositorioRegistros;
  agora?: () => Date;
  empresas?: (ctx: Ctx) => Promise<{ id: string; nome: string; origem: EntradaAcaoComercial["origem"] }[]>;
  fontes?: (ctx: Ctx, empresa: string) => Promise<FonteComercial[]>;
}

export * from "./ficha-cliente.ts";
export * from "./ficha-cliente-router.ts";
export * from "./negocios.ts";
export * from "./negocios-router.ts";
export * from "./regras.ts";
export * as schemaCrm from "./schema.ts";

/** Nome do serviço de vínculos do módulo pessoas (evita dependência de pacote só pelo nome). */
const SERVICO_VINCULOS = "pessoas.vinculos";
interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}

type Ctx = ContextoPlataforma & { tenantId: string };

/** Verifica consentimento para oferta cruzada entre empresas do grupo. */
async function validarOfertaCruzada(ctx: Ctx, pessoaId: string, empresaId: string): Promise<void> {
  const vinculos = ctx.servicos.obter<ServicoVinculos>(SERVICO_VINCULOS);
  const empresas = await vinculos.empresasDaPessoa(ctx.tenantId, pessoaId);
  if (!exigeConsentimentoGrupo(empresaId, empresas)) return;
  const consentimentos = ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
  const ok = await consentimentos.possuiBase(ctx.tenantId, pessoaId, "compartilhamento_grupo");
  if (!ok) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "Oferta cruzada bloqueada: a pessoa não consentiu com o compartilhamento de dados entre as empresas do grupo.",
    });
  }
}

const entradaOportunidade = z.object({
  empresaId: z.string().uuid(),
  funilId: z.string().uuid(),
  etapa: z.string().min(1),
  pessoaId: z.string().uuid(),
  titulo: z.string().min(3),
  origem: z.enum(["whatsapp", "portal", "site", "indicacao", "loja", "cross_sell", "agente", "carteira"]),
  itemRef: z.string().optional(),
  valorEstimado: z.number().nonnegative().optional(),
});

async function criarOportunidade(ctx: Ctx, input: z.infer<typeof entradaOportunidade>) {
  await validarOfertaCruzada(ctx, input.pessoaId, input.empresaId);
  const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
    const [funil] = await tx
      .select()
      .from(funis)
      .where(and(eq(funis.id, input.funilId), eq(funis.empresaId, input.empresaId)));
    if (
      !funil ||
      !z
        .array(z.object({ chave: z.string() }))
        .parse(funil.etapas)
        .some((e) => e.chave === input.etapa)
    )
      throw new TRPCError({ code: "BAD_REQUEST", message: "Etapa ou funil inválido para a empresa." });
    return tx
      .insert(oportunidades)
      .values({
        ...input,
        tenantId: ctx.tenantId,
        valorEstimado: input.valorEstimado?.toFixed(2) ?? null,
        itemRef: input.itemRef ?? null,
      })
      .returning();
  });
  if (!registro) throw new Error("Falha ao gravar oportunidade.");
  await ctx.eventos.publicar("crm.oportunidade.criada", ctx.tenantId, {
    oportunidadeId: registro.id,
    pessoaId: registro.pessoaId,
    empresaId: registro.empresaId,
    origem: registro.origem,
  });
  return registro;
}

function criarRouterCrm(
  comercial: AcoesComerciais,
  andamentosCredito: AndamentosCreditoCrm,
  selecoes: SelecoesPrivadas,
  config: ConfigComercial,
  negocios: ReturnType<typeof criarRotasNegocios>["rotas"],
) {
  const empresas = (ctx: Ctx) => config.empresas?.(ctx) ?? Promise.resolve([]);
  const autorizar = async (ctx: Ctx, empresa: string) => {
    if (!(await empresas(ctx)).some((e) => e.id === empresa))
      throw new TRPCError({ code: "FORBIDDEN", message: "Empresa não disponível para este perfil." });
  };
  const atualizar = async (ctx: Ctx, empresa: string) => {
    await autorizar(ctx, empresa);
    if (!config.fontes)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Fontes comerciais não configuradas." });
    const resultados: {
      origem: EntradaAcaoComercial["origem"];
      estado: "atualizada" | "indisponivel";
      novas?: number;
      recebidas?: number;
    }[] = [];
    for (const fonte of await config.fontes(ctx, empresa)) {
      if (fonte.indisponivel) {
        resultados.push({ origem: fonte.origem, estado: "indisponivel" });
        continue;
      }
      resultados.push({
        origem: fonte.origem,
        estado: "atualizada",
        ...(await comercial.sincronizar(ctx.tenantId, empresa, fonte.origem, fonte.itens)),
      });
    }
    const disponiveis = (await config.responsaveisDisponiveis?.(ctx.tenantId, empresa)) ?? [];
    const distribuicao = await comercial.distribuir(
      ctx.tenantId,
      empresa,
      disponiveis.map((u) => u.id),
      config.origens?.(ctx) ?? [],
    );
    return { resultados, distribuicao, enviosExecutados: false };
  };
  const entradaEmpresa = z.object({ empresaId: z.string().uuid() });
  /** Contato manual só pela empresa disponível ao perfil (quando o catálogo informa as empresas). */
  const autorizarEmpresaContato = async (ctx: Ctx, empresa: string) => {
    if (config.empresas) await autorizar(ctx, empresa);
  };
  const entradaConclusaoContato = z.object({ chave: z.string().min(8).max(170), empresaId: z.string().uuid() });
  /** Uma empresa não confirma nem cancela a reserva manual de outra. */
  const conferirReservaManual = async (ctx: Ctx, input: z.infer<typeof entradaConclusaoContato>) => {
    await autorizarEmpresaContato(ctx, input.empresaId);
    const [reserva] = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
      tx
        .select({ empresaId: reservasContato.empresaId })
        .from(reservasContato)
        .where(eq(reservasContato.chave, `manual:${input.chave}`)),
    );
    if (!reserva) throw new TRPCError({ code: "NOT_FOUND", message: "Reserva de contato não encontrada." });
    if (reserva.empresaId !== input.empresaId)
      throw new TRPCError({ code: "FORBIDDEN", message: "Reserva de contato de outra empresa." });
  };
  const comercialRouter = router({
    empresas: procedimentoComPermissao("crm.comercial.ler").query(({ ctx }) => empresas(ctx)),
    painel: procedimentoComPermissao("crm.comercial.ler")
      .input(
        entradaEmpresa.extend({ responsavelId: z.string().uuid().optional(), semResponsavel: z.boolean().optional() }),
      )
      .query(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        const resultado = await comercial.painel(ctx.tenantId, input.empresaId, {
          ...input,
          origens: config.origens?.(ctx),
        });
        return {
          ...resultado,
          usuarioId: ctx.usuarioId,
          responsaveis: await Promise.all(
            resultado.responsaveis.map(async (id) => ({
              id,
              nome: (await config.nomeResponsavel?.(ctx.tenantId, id)) ?? "Responsável cadastrado",
            })),
          ),
        };
      }),
    prepararContato: procedimentoComPermissao("crm.comercial.gravar")
      .input(entradaEmpresa.extend({ id: z.string().regex(/^[a-f0-9]{64}$/), versao: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        const atualizacao = await atualizar(ctx, input.empresaId);
        if (!(await comercial.painel(ctx.tenantId, input.empresaId)).ativa)
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Automação comercial pausada para esta empresa.",
          });
        const acao = await comercial.obter(ctx.tenantId, input.empresaId, input.id);
        if (!acao?.elegivel || acao.estado === "concluida" || acao.estado === "descartada")
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Ação não está mais elegível. Recarregue a fila.",
          });
        if (atualizacao.resultados.some((r) => r.origem === acao.origem && r.estado === "indisponivel"))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Fonte indisponível. Revalide a oferta antes de preparar contato.",
          });
        if (acao.versao !== input.versao)
          throw new TRPCError({
            code: "CONFLICT",
            message: "O registro foi atualizado. Recarregue antes de preparar contato.",
          });
        if (config.origens && !config.origens(ctx).includes(acao.origem))
          throw new TRPCError({ code: "FORBIDDEN", message: "Origem não disponível para este perfil." });
        if (
          acao.responsavelId &&
          acao.responsavelId !== ctx.usuarioId &&
          !ctx.permissoes.has("crm.comercial.configurar") &&
          !ctx.permissoes.has("*")
        )
          throw new TRPCError({ code: "FORBIDDEN", message: "A ação pertence a outro responsável." });
        if (!config.prepararContato)
          return {
            disponivel: false,
            motivo: "Atendimento oficial ainda não ligado à fila. Nenhuma mensagem foi enviada.",
            conversaId: undefined,
          };
        return config.prepararContato(ctx, input.empresaId, acao);
      }),
    atribuir: procedimentoComPermissao("crm.comercial.configurar")
      .input(
        entradaEmpresa.extend({
          id: z.string().regex(/^[a-f0-9]{64}$/),
          versao: z.number().int().positive(),
          responsavelId: z.string().uuid(),
          chave: z.string().uuid(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        if (!ctx.usuarioId) throw new TRPCError({ code: "FORBIDDEN" });
        const disponiveis = (await config.responsaveisDisponiveis?.(ctx.tenantId, input.empresaId)) ?? [];
        if (!disponiveis.some((u) => u.id === input.responsavelId))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Responsável indisponível nesta empresa." });
        const a = await comercial.obter(ctx.tenantId, input.empresaId, input.id);
        if (!a || (config.origens && !config.origens(ctx).includes(a.origem)))
          throw new TRPCError({ code: "FORBIDDEN" });
        return comercial.atribuir(
          ctx.tenantId,
          input.empresaId,
          ctx.usuarioId,
          input.id,
          input.versao,
          input.responsavelId,
          input.chave,
        );
      }),
    distribuicao: procedimentoComPermissao("crm.comercial.ler")
      .input(entradaEmpresa)
      .query(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        return {
          config: await comercial.distribuicao(ctx.tenantId, input.empresaId),
          participantes: (await config.responsaveisDisponiveis?.(ctx.tenantId, input.empresaId)) ?? [],
          podeConfigurar: ctx.permissoes.has("*") || ctx.permissoes.has("crm.comercial.configurar"),
        };
      }),
    configurarDistribuicao: procedimentoComPermissao("crm.comercial.configurar")
      .input(
        entradaEmpresa.extend({
          ativa: z.boolean(),
          participantes: z.array(z.string().uuid()).max(50),
          minutos: z.number().int().min(5).max(1440),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        if (!ctx.usuarioId) throw new TRPCError({ code: "FORBIDDEN", message: "Entre com usuário individual." });
        const disponiveis = (await config.responsaveisDisponiveis?.(ctx.tenantId, input.empresaId)) ?? [];
        if (input.participantes.some((id) => !disponiveis.some((u) => u.id === id)))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Há participante indisponível nesta empresa." });
        return comercial.configurarDistribuicao(ctx.tenantId, input.empresaId, ctx.usuarioId, input);
      }),
    configurar: procedimentoComPermissao("crm.comercial.configurar")
      .input(entradaEmpresa.extend({ ativa: z.boolean(), confirmado: z.literal(true) }))
      .mutation(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        if (!ctx.usuarioId) throw new TRPCError({ code: "FORBIDDEN", message: "Entre com usuário individual." });
        return comercial.configurar(ctx.tenantId, input.empresaId, ctx.usuarioId, input.ativa);
      }),
    atualizar: procedimentoComPermissao("crm.comercial.gravar")
      .input(entradaEmpresa)
      .mutation(({ ctx, input }) => atualizar(ctx, input.empresaId)),
    comandar: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        entradaEmpresa.extend({
          id: z.string().regex(/^[a-f0-9]{64}$/),
          versao: z.number().int().positive(),
          chave: z.string().uuid(),
          acao: z.enum(["concluir", "adiar", "descartar"]),
          motivo: motivoAcaoComercial,
          ate: z.string().optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        if (!ctx.usuarioId)
          throw new TRPCError({ code: "FORBIDDEN", message: "Entre com usuário individual para registrar a decisão." });
        const estado = await atualizar(ctx, input.empresaId);
        const atual = await comercial.obter(ctx.tenantId, input.empresaId, input.id);
        if (atual && estado.resultados.some((r) => r.origem === atual.origem && r.estado === "indisponivel"))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Fonte indisponível. Atualize antes de decidir.",
          });
        const { empresaId, ...cmd } = input;
        return comercial.comandar(ctx.tenantId, empresaId, ctx.usuarioId, cmd, {
          gerenciarEquipe: ctx.permissoes.has("crm.comercial.configurar") || ctx.permissoes.has("*"),
          origens: config.origens?.(ctx),
        });
      }),
  });
  const roteador = router({
    negocios,
    andamentosCredito: procedimentoComPermissao("crm.ler")
      .input(z.strictObject({ empresaId: z.string().uuid(), pessoaId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        await autorizar(ctx, input.empresaId);
        const vinculos = ctx.servicos.obter<ServicoVinculos>(SERVICO_VINCULOS);
        if (!(await vinculos.empresasDaPessoa(ctx.tenantId, input.pessoaId)).includes(input.empresaId))
          throw new TRPCError({ code: "NOT_FOUND", message: "Pessoa não disponível nesta empresa." });
        const identidade = await ctx.servicos
          .obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE)
          .resolver(ctx.tenantId, input.pessoaId);
        if (!identidade) throw new TRPCError({ code: "NOT_FOUND", message: "Pessoa indisponível." });
        return andamentosCredito.listar(ctx.tenantId, input.empresaId, identidade.aliases);
      }),
    preCadastros: criarRotasPreCadastro(
      config.repositorio ?? new RegistrosMemoria(),
      config.preCadastros,
      config.negocios,
    ),
    fichas: criarRotasFichaCliente(config.repositorio ?? new RegistrosMemoria(), config.fichaCliente, config.agora),
    agendaOperacional: criarRotasAgenda({
      pedidoValido: async (ctx, empresa, id) => !!(await config.selecoes?.validarPedido(ctx.tenantId, empresa, id)),
      imovelValido: async (ctx, empresa, id) =>
        !!(await config.selecoes?.itens(ctx.tenantId, empresa, [id]))?.some((i) => i.id === id),
      repo: config.repositorio,
      producao: config.producao,
      empresas,
      responsaveis: config.responsaveisDisponiveis,
      pessoaValida: async (ctx, empresa, pessoa) =>
        (await ctx.servicos.obter<ServicoVinculos>(SERVICO_VINCULOS).empresasDaPessoa(ctx.tenantId, pessoa)).includes(
          empresa,
        ),
    }),
    comercial: comercialRouter,
    selecoes: criarRotasSelecoes(selecoes, config.selecoes, autorizar),
    fechamento: fechamentoRouter,
    funis: router({
      listar: procedimentoComPermissao("crm.ler").query(({ ctx }) =>
        config.repositorio?.modo === "memoria"
          ? config.repositorio.transacao(ctx.tenantId, (tx) => tx.listar<typeof funis.$inferSelect>("funil_crm"))
          : comTenant(ctx.db as Banco, ctx.tenantId, (tx) => tx.select().from(funis)),
      ),
      criar: procedimentoComPermissao("crm.configurar")
        .input(
          z.object({
            empresaId: z.string().uuid(),
            nome: z.string().min(2),
            etapas: z
              .array(z.object({ chave: z.string(), nome: z.string(), tipo: z.enum(["aberta", "ganha", "perdida"]) }))
              .min(2),
          }),
        )
        .mutation(({ ctx, input }) =>
          comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
            tx
              .insert(funis)
              .values({ ...input, tenantId: ctx.tenantId })
              .returning(),
          ),
        ),
    }),

    oportunidades: router({
      criar: procedimentoComPermissao("crm.oportunidade.gravar")
        .input(entradaOportunidade)
        .mutation(({ ctx, input }) => criarOportunidade(ctx, input)),

      mover: procedimentoComPermissao("crm.oportunidade.gravar")
        .input(z.object({ oportunidadeId: z.string().uuid(), etapa: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
          const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
            const [atual] = await tx.select().from(oportunidades).where(eq(oportunidades.id, input.oportunidadeId));
            if (!atual) return [];
            const [funil] = await tx
              .select()
              .from(funis)
              .where(and(eq(funis.id, atual.funilId), eq(funis.empresaId, atual.empresaId)));
            // Etapa precisa existir no funil da própria empresa.
            if (
              !funil ||
              !z
                .array(z.object({ chave: z.string() }))
                .parse(funil.etapas)
                .some((e) => e.chave === input.etapa)
            )
              throw new TRPCError({ code: "BAD_REQUEST", message: "Etapa inválida para o funil." });
            return tx
              .update(oportunidades)
              .set({ etapa: input.etapa, atualizadoEm: new Date() })
              .where(eq(oportunidades.id, input.oportunidadeId))
              .returning();
          });
          if (registro) {
            await ctx.eventos.publicar("crm.oportunidade.movida", ctx.tenantId, {
              oportunidadeId: registro.id,
              etapa: registro.etapa,
            });
          }
          return registro ?? null;
        }),

      /** Fila do dia: oportunidades cuja próxima ação venceu, ordenadas pelo motor de próxima melhor ação. */
      agenda: procedimentoComPermissao("crm.ler")
        .input(z.object({ ate: z.string().datetime().optional() }))
        .query(({ ctx, input }) => {
          const equipe = podeVerAgendaEquipe(ctx.permissoes);
          const usuario = ctx.usuarioId;
          if (!equipe && !usuario) return [];
          const ate = input.ate ? new Date(input.ate) : new Date();
          return config.repositorio?.modo === "memoria"
            ? config.repositorio.transacao(ctx.tenantId, async (tx) =>
                (await tx.listar<typeof oportunidades.$inferSelect>("oportunidade_crm"))
                  .filter(
                    (o) =>
                      (equipe || o.responsavelId === usuario) && o.proximaAcaoEm && new Date(o.proximaAcaoEm) <= ate,
                  )
                  .sort((a, b) => new Date(a.proximaAcaoEm!).getTime() - new Date(b.proximaAcaoEm!).getTime())
                  .slice(0, 200),
              )
            : comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
                tx
                  .select()
                  .from(oportunidades)
                  .where(
                    and(
                      lte(oportunidades.proximaAcaoEm, ate),
                      equipe ? undefined : eq(oportunidades.responsavelId, usuario!),
                    ),
                  )
                  .orderBy(asc(oportunidades.proximaAcaoEm))
                  .limit(200),
              );
        }),
    }),

    contato: router({
      podeContatar: procedimentoComPermissao("crm.ler")
        .input(z.object({ pessoaId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          return ctx.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(ctx.tenantId, input.pessoaId);
        }),
      reservar: procedimentoComPermissao("crm.contato.gravar")
        // "manual:" entra antes da chave no diário; o limite de 180 vale para a chave completa.
        .input(entradaContato.extend({ chave: z.string().min(8).max(170) }))
        .mutation(async ({ ctx, input }) => {
          await autorizarEmpresaContato(ctx, input.empresaId);
          const empresas = await ctx.servicos
            .obter<ServicoVinculos>(SERVICO_VINCULOS)
            .empresasDaPessoa(ctx.tenantId, input.pessoaId);
          const finalidade = empresas.includes(input.empresaId) ? "marketing_proprio" : "compartilhamento_grupo";
          if (
            !(await ctx.servicos
              .obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
              .possuiBase(ctx.tenantId, input.pessoaId, finalidade, input.empresaId))
          )
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Contato ativo sem consentimento vigente." });
          return ctx.servicos
            .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
            .reservar(ctx.tenantId, { ...input, chave: `manual:${input.chave}` });
        }),
      confirmar: procedimentoComPermissao("crm.contato.gravar")
        .input(entradaConclusaoContato)
        .mutation(async ({ ctx, input }) => {
          await conferirReservaManual(ctx, input);
          await ctx.servicos
            .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
            .confirmar(ctx.tenantId, `manual:${input.chave}`);
          return { ok: true };
        }),
      cancelar: procedimentoComPermissao("crm.contato.gravar")
        .input(entradaConclusaoContato)
        .mutation(async ({ ctx, input }) => {
          await conferirReservaManual(ctx, input);
          await ctx.servicos
            .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
            .cancelar(ctx.tenantId, `manual:${input.chave}`);
          return { ok: true };
        }),
    }),
  });

  return { roteador, atualizar, empresas };
}

const ferramentaPodeContatar: FerramentaAgente = {
  nome: "crm_pode_contatar",
  descricao:
    "Antes de iniciar qualquer contato ativo (mensagem que o cliente não pediu), verifica se o limite de contatos do grupo permite e quando fica liberado.",
  entrada: z.object({ pessoaId: z.string().uuid() }),
  permissao: "crm.ler",
  efeitoColateral: false,
  async executar(ctx, entrada) {
    const { pessoaId } = entrada as { pessoaId: string };
    return ctx.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(ctx.tenantId, pessoaId);
  },
};

const ferramentaRegistrarInteresse: FerramentaAgente = {
  nome: "crm_registrar_interesse",
  descricao:
    "Cria uma oportunidade quando o cliente demonstra interesse num imóvel, unidade, obra ou produto. Ofertas para empresa do grupo com a qual o cliente não tem vínculo exigem consentimento e podem ser recusadas.",
  entrada: entradaOportunidade,
  permissao: "crm.oportunidade.gravar",
  efeitoColateral: true,
  async executar(ctx, entrada) {
    const registro = await criarOportunidade(ctx, entrada as z.infer<typeof entradaOportunidade>);
    await ctx.eventos.publicar("agente.acao.executada", ctx.tenantId, {
      ator: ctx.usuarioId ?? "agente",
      acao: "crm_registrar_interesse",
      alvo: registro.id,
    });
    return { oportunidadeId: registro.id };
  },
};

export function criarModuloCrm(config: ConfigComercial = {}) {
  const comercialRepositorio = config.repositorio ?? new RegistrosMemoria();
  const comercial = new AcoesComerciais(comercialRepositorio, config.agora);
  const andamentosCredito = new AndamentosCreditoCrm(comercialRepositorio);
  const centralNegocios = new CentralNegocios(comercialRepositorio, config.agora, config.producao);
  const negocios = criarRotasNegocios(
    centralNegocios,
    config.negocios ?? { empresas: async () => [], fontes: async () => [], responsaveis: async () => [] },
  );
  const { roteador, atualizar, empresas } = criarRouterCrm(
    comercial,
    andamentosCredito,
    new SelecoesPrivadas(comercialRepositorio, config.agora),
    config,
    negocios.rotas,
  );
  let deps: DependenciasModulo | undefined;
  const identidade = (valor: string) => {
    const h = createHash("sha256").update(valor).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
  };
  const reconciliarEvento = async (evento: EventoDominio) => {
    if (!deps || !config.fontes) return;
    const ctx: Ctx = {
      ...deps,
      tenantId: evento.tenantId,
      usuarioId: null,
      permissoes: new Set([
        "crm.ler",
        "crm.oportunidade.gravar",
        "imobiliaria.lead.ler",
        "otica.ler",
        "construtora.ler",
        "leiloes.ler",
      ]),
    };
    for (const empresa of await empresas(ctx)) await atualizar(ctx, empresa.id);
  };
  const modulo = definirModulo({
    nome: "crm",
    versao: "0.1.0",
    descricao: "Funis, oportunidades e histórico de contatos do grupo, com limite de contato e regra de oferta cruzada",
    dependeDe: ["core", "pessoas"],
    permissoes: [
      "crm.ler",
      "crm.configurar",
      "crm.oportunidade.gravar",
      "crm.comercial.ler",
      "crm.comercial.gravar",
      "crm.ficha.captar",
      "crm.comercial.configurar",
      "crm.contato.gravar",
    ],
    eventosPublicados: [
      "crm.oportunidade.criada",
      "crm.oportunidade.movida",
      "crm.ficha.atualizada",
      "crm.ficha.interacao",
      "crm.ficha.organizada",
      "crm.ficha.autorizacao_preparada",
    ],
    router: roteador,
    ferramentas: [
      negocios.ferramenta,
      ferramentaPodeContatar,
      ferramentaRegistrarInteresse,
      criarFerramentaAssistenteFicha(comercialRepositorio, config.fichaCliente, config.agora),
    ],
    iniciar(d) {
      deps = d;
      d.servicos.registrar("crm.acoes.comerciais", { atualizar, empresas });
      d.servicos.registrar("crm.fichas.contatos", {
        listar: (tenantId: string, pessoas: string[]) =>
          comercialRepositorio.transacao(tenantId, async (tx) =>
            (await tx.listar<InteracaoFicha>("ficha_cliente_interacao"))
              .filter((i) => pessoas.includes(i.pessoaId) && i.direcao === "realizado" && i.tipo !== "anotacao")
              .map((i) => ({
                chave: `ficha:${i.chave}`,
                pessoaId: i.pessoaId,
                empresaId: i.empresaId,
                ocorridaEm: new Date(i.ocorridoEm),
              })),
          ),
      });
      // Diário único de contatos do grupo: Canais e CRM reservam aqui (4 em 30 dias, 48 h).
      d.servicos.registrar(NOME_SERVICO_CONTATOS, criarServicoContatos(d.db as Banco, d.servicos));
    },
    eventosConsumidos: {
      ...(config.fontes
        ? Object.fromEntries(
            [
              "imobiliaria.lead.recebido",
              "imobiliaria.lead.atualizado",
              "imobiliaria.imovel.publicado",
              "imobiliaria.imovel.status_alterado",
              "construtora.unidade.salva",
              "construtora.obra.status_alterado",
              "otica.venda.registrada",
              "otica.venda.cancelada",
              "otica.venda.devolvida",
              "core.consentimento.registrado",
              "core.consentimento.revogado",
            ].map((tipo) => [tipo, reconciliarEvento]),
          )
        : {}),
      "imobiliaria.lead.qualificado": async (evento) => {
        if (!deps) throw Error("CRM não inicializado.");
        const dado = z
          .strictObject({
            leadId: z.string().uuid(),
            empresaId: z.string().uuid(),
            faixaCompraMinCentavos: z.number().int().nonnegative().max(1000000000000),
            faixaCompraMaxCentavos: z.number().int().positive().max(1000000000000),
          })
          .refine((d) => d.faixaCompraMaxCentavos >= d.faixaCompraMinCentavos)
          .parse(evento.dados);
        const formatar = (valor: number) =>
          new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor / 100);
        const proximaAcao = `Validar cenário e faixa de compra de ${formatar(dado.faixaCompraMinCentavos)} a ${formatar(dado.faixaCompraMaxCentavos)}; simulação não aprova crédito.`;
        await comercialRepositorio.transacao(evento.tenantId, (tx) =>
          tx.salvar("qualificacao_lead", dado.leadId, dado.empresaId, { ...dado, proximaAcao }),
        );
        if (config.repositorio?.modo === "memoria") {
          await comercialRepositorio.transacao(evento.tenantId, async (tx) => {
            const id = identidade(`${evento.tenantId}:${dado.empresaId}:lead:${dado.leadId}`);
            const anterior = await tx.obter<typeof oportunidades.$inferSelect>("oportunidade_crm", id, dado.empresaId);
            if (anterior) await tx.salvar("oportunidade_crm", id, dado.empresaId, { ...anterior, proximaAcao });
          });
          return;
        }
        await comTenant(deps.db as Banco, evento.tenantId, (tx) =>
          tx
            .update(oportunidades)
            .set({ proximaAcao })
            .where(
              and(
                eq(oportunidades.id, identidade(`${evento.tenantId}:${dado.empresaId}:lead:${dado.leadId}`)),
                eq(oportunidades.empresaId, dado.empresaId),
              ),
            ),
        );
      },
      "pessoas.lead.vinculado": async (evento) => {
        if (!deps) throw Error("CRM não inicializado.");
        const d = z
          .object({
            leadId: z.string().uuid(),
            pessoaId: z.string().uuid(),
            empresaId: z.string().uuid(),
            tipo: z.string().max(40),
            imovelId: z.string().uuid().nullable(),
            origem: z.string().max(40),
            negocio: z.enum(["imobiliaria", "otica", "construtora", "outra"]).default("imobiliaria"),
          })
          .parse(evento.dados);
        const qualificacao = await comercialRepositorio.transacao(evento.tenantId, (tx) =>
          tx.obter<{ proximaAcao: string }>("qualificacao_lead", d.leadId, d.empresaId),
        );
        let pessoaDaOportunidade = d.pessoaId;
        const nomeFunil = {
          imobiliaria: "Atendimento imobiliário",
          otica: "Atendimento da ótica",
          construtora: "Atendimento da construtora",
          outra: "Atendimento comercial",
        }[d.negocio];
        const funilId = identidade(`${evento.tenantId}:${d.empresaId}:${d.negocio}:entrada`),
          oportunidadeId = identidade(`${evento.tenantId}:${d.empresaId}:lead:${d.leadId}`);
        if (config.repositorio?.modo === "memoria") {
          const nova = await comercialRepositorio.transacao(evento.tenantId, async (tx) => {
            if (await tx.obter("oportunidade_crm", oportunidadeId, d.empresaId)) return false;
            if (!(await tx.obter("funil_crm", funilId, d.empresaId)))
              await tx.salvar("funil_crm", funilId, d.empresaId, {
                id: funilId,
                tenantId: evento.tenantId,
                empresaId: d.empresaId,
                nome: nomeFunil,
                etapas: [{ chave: "novo", nome: "Novo interesse", tipo: "aberta" }],
                criadoEm: new Date(),
              } satisfies typeof funis.$inferSelect);
            await tx.salvar("oportunidade_crm", oportunidadeId, d.empresaId, {
              id: oportunidadeId,
              tenantId: evento.tenantId,
              empresaId: d.empresaId,
              funilId,
              pessoaId: d.pessoaId,
              etapa: "novo",
              titulo: `Pedido de ${d.tipo}`,
              origem: d.origem === "site" ? "site" : "carteira",
              itemRef: d.imovelId ?? `lead:${d.leadId}`,
              valorEstimado: null,
              scorePropensao: null,
              momentoIdealEm: null,
              proximaAcao: qualificacao?.proximaAcao ?? "Responder ao pedido recebido",
              proximaAcaoEm: new Date(),
              responsavelId: null,
              criadoEm: new Date(),
              atualizadoEm: new Date(),
            } satisfies typeof oportunidades.$inferSelect);
            return true;
          });
          if (!nova) return;
        } else {
          pessoaDaOportunidade = await comTenant(deps.db as Banco, evento.tenantId, async (tx) => {
            await tx
              .insert(funis)
              .values({
                id: funilId,
                tenantId: evento.tenantId,
                empresaId: d.empresaId,
                nome: nomeFunil,
                etapas: [
                  { chave: "novo", nome: "Novo interesse", tipo: "aberta" },
                  { chave: "atendimento", nome: "Em atendimento", tipo: "aberta" },
                  { chave: "ganho", nome: "Concluído", tipo: "ganha" },
                  { chave: "perdido", nome: "Encerrado", tipo: "perdida" },
                ],
              })
              .onConflictDoNothing();
            await tx
              .insert(oportunidades)
              .values({
                id: oportunidadeId,
                tenantId: evento.tenantId,
                empresaId: d.empresaId,
                funilId,
                pessoaId: d.pessoaId,
                etapa: "novo",
                titulo: `Pedido de ${d.tipo}`,
                origem: d.origem === "site" ? "site" : "carteira",
                itemRef: d.imovelId ?? `lead:${d.leadId}`,
                proximaAcao: qualificacao?.proximaAcao ?? "Responder ao pedido recebido",
                proximaAcaoEm: new Date(),
              })
              .onConflictDoNothing();
            const [existente] = await tx
              .select({ pessoaId: oportunidades.pessoaId })
              .from(oportunidades)
              .where(eq(oportunidades.id, oportunidadeId));
            return existente?.pessoaId ?? d.pessoaId;
          });
        }
        // Id estável e conteúdo da oportunidade gravada: replay (inclusive após unificar cadastros)
        // não anuncia a mesma oportunidade de novo, e uma publicação que falhou é refeita.
        await deps.eventos.publicar(
          "crm.oportunidade.criada",
          evento.tenantId,
          { oportunidadeId, pessoaId: pessoaDaOportunidade, empresaId: d.empresaId, origem: d.origem },
          { id: `crm:lead:${d.empresaId}:${d.leadId}`, aggregateId: oportunidadeId, causationId: evento.id },
        );
      },
    },
  });
  return {
    ...modulo,
    router: roteador,
    comercial,
    andamentosCredito,
    centralNegocios,
    atualizarComercial: atualizar,
    empresasComerciais: empresas,
  };
}
export const moduloCrm = criarModuloCrm();

export * from "./gerador-documentos.ts";
export * from "./telefonia-ligacoes.ts";
