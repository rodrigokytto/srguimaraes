import type { ContextoPlataforma, FerramentaAgente } from "@plataforma/modulo-sdk";
import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  type CentralNegocios,
  type ContratoPortalNegocio,
  CRITERIOS_FRENTE,
  CRITERIOS_NEGOCIO,
  contratoNegocioSchema,
  ErroNegocio,
  estudoNegocioSchema,
  FRENTES_NEGOCIO,
  melhoriaNegocioSchema,
  movimentoNegocioSchema,
  type OportunidadeNegocio,
  propostaNegocioSchema,
  qualificarNegocioSchema,
  type SinalNegocio,
  sinalNegocioSchema,
} from "./negocios.ts";

type Ctx = ContextoPlataforma & { tenantId: string };
export type EmpresaNegocios = { id: string; nome: string; origem: "imobiliaria" | "construtora" };
export type FonteNegocios = { id: string; disponivel: boolean; sinais: SinalNegocio[]; parcial?: boolean };
export interface ConfigNegocios {
  empresas: (ctx: Ctx) => Promise<EmpresaNegocios[]>;
  fontes: (ctx: Ctx, empresa: EmpresaNegocios) => Promise<FonteNegocios[]>;
  responsaveis: (ctx: Ctx, empresa: EmpresaNegocios) => Promise<{ id: string; nome: string }[]>;
  iniciarAtendimento?: (
    ctx: Ctx,
    empresa: EmpresaNegocios,
    pessoa: string,
    motivo: string,
  ) => Promise<{ pessoaId: string }>;
  pessoaValida?: (ctx: Ctx, empresa: EmpresaNegocios, pessoa: string) => Promise<boolean>;
  contratoPortal?: (ctx: Ctx, empresa: EmpresaNegocios, id: string) => Promise<ContratoPortalNegocio | null>;
}
const construtora = new Set([
  "parceria_mercado",
  "vender_unidade",
  "obra_privada",
  "licitacao",
  "planejamento_publico",
  "servico_complementar",
  "terreno_permuta",
  "margem_obra",
  "atender_empresa",
]);
export const frentesDaEmpresa = (origem: EmpresaNegocios["origem"]) =>
  Object.keys(FRENTES_NEGOCIO).filter((f) =>
    origem === "construtora"
      ? construtora.has(f)
      : !["obra_privada", "licitacao", "planejamento_publico", "servico_complementar", "margem_obra"].includes(f),
  );
const tem = (ctx: Ctx, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
async function seguro<T>(f: () => Promise<T>) {
  try {
    return await f();
  } catch (e) {
    if (e instanceof TRPCError) throw e;
    if (e instanceof ErroNegocio) throw new TRPCError({ code: "PRECONDITION_FAILED", message: e.message });
    if (e instanceof z.ZodError)
      throw new TRPCError({ code: "BAD_REQUEST", message: "Confira os campos da oportunidade." });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Operação comercial indisponível. Tente novamente.",
    });
  }
}
export function criarRotasNegocios(central: CentralNegocios, config: ConfigNegocios) {
  const base = z.object({ empresaId: z.string().uuid() }),
    item = base.extend({ id: z.string().uuid() }),
    comando = item.extend({ versao: z.number().int().positive() });
  async function empresa(ctx: Ctx, id: string) {
    const e = (await config.empresas(ctx)).find((e) => e.id === id);
    if (!e) throw new TRPCError({ code: "FORBIDDEN", message: "Empresa não disponível para este perfil." });
    return e;
  }
  async function acesso(ctx: Ctx, input: { empresaId: string; id?: string }, gravar = false) {
    const e = await empresa(ctx, input.empresaId);
    const escopo = { tenantId: ctx.tenantId, empresaId: e.id };
    const n = input.id ? (await central.listar(escopo)).find((n) => n.id === input.id) : undefined;
    if (input.id && !n)
      throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada nesta empresa." });
    if (gravar && n?.responsavelId && n.responsavelId !== ctx.usuarioId && !tem(ctx, "crm.comercial.configurar"))
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Somente o responsável ou gestor pode alterar esta oportunidade.",
      });
    return { e, escopo, n };
  }
  const resposta = (ctx: Ctx, n: OportunidadeNegocio) => {
    const { movimentos, contrato, melhoria, ...resto } = n;
    return {
      ...resto,
      melhoria: tem(ctx, "portal.financeiro") ? melhoria : null,
      contrato: contrato
        ? {
            referencia: contrato.referencia,
            data: contrato.data,
            modo: contrato.modo,
            naturezaReceita: contrato.naturezaReceita,
            confirmadoPor: contrato.confirmadoPor,
            consultadoEm: contrato.consultadoEm,
            contratoPortalId: contrato.contratoPortalId,
            ...(tem(ctx, "portal.financeiro")
              ? {
                  receitaCentavos: contrato.receitaCentavos,
                  evidencia: contrato.evidencia,
                  confirmadoEm: contrato.confirmadoEm,
                }
              : {}),
          }
        : null,
      movimentos: tem(ctx, "portal.financeiro") ? movimentos : [],
      financeiro: tem(ctx, "portal.financeiro") ? central.financeiro(n) : null,
    };
  };
  async function painel(ctx: Ctx, input: z.infer<typeof base> & { dias?: number }) {
    const { e, escopo } = await acesso(ctx, input);
    const lista = await central.listar(escopo);
    const indicadores = central.indicadores(lista);
    const {
      economiaDeclaradaCentavos,
      receitaEstimadaCentavos,
      receitaContratadaCentavos,
      receitaRecebidaCentavos,
      custoRegistradoCentavos,
      resultadoDeclaradoCentavos,
      ...contagens
    } = indicadores;
    return {
      empresa: e,
      frentes: frentesDaEmpresa(e.origem).map((chave) => ({
        chave,
        nome: FRENTES_NEGOCIO[chave as keyof typeof FRENTES_NEGOCIO],
        criterios: CRITERIOS_FRENTE[chave as keyof typeof FRENTES_NEGOCIO].map((chave) => ({
          chave,
          nome: CRITERIOS_NEGOCIO[chave],
        })),
      })),
      responsaveis: await config.responsaveis(ctx, e),
      podeGravar: tem(ctx, "crm.comercial.gravar"),
      podeGerenciar: tem(ctx, "crm.comercial.configurar"),
      podeFinanceiro: tem(ctx, "portal.financeiro"),
      usuarioId: ctx.usuarioId,
      indicadores: contagens,
      funil: central.funil(lista, escopo, input.dias ?? 30),
      financeiro: tem(ctx, "portal.financeiro")
        ? {
            economiaDeclaradaCentavos,
            receitaEstimadaCentavos,
            receitaContratadaCentavos,
            receitaRecebidaCentavos,
            custoRegistradoCentavos,
            resultadoDeclaradoCentavos,
          }
        : null,
      oportunidades: lista
        .sort(
          (a, b) =>
            (a.prazo ?? a.prazoFonte ?? "9999").localeCompare(b.prazo ?? b.prazoFonte ?? "9999") ||
            b.atualizadaEm.localeCompare(a.atualizadaEm),
        )
        .map((n) => resposta(ctx, n)),
    };
  }
  const ler = procedimentoComPermissao("crm.comercial.ler"),
    gravar = procedimentoComPermissao("crm.comercial.gravar"),
    financeiro = procedimentoComPermissao("portal.financeiro");
  const rotas = router({
    empresas: ler.query(({ ctx }) => seguro(() => config.empresas(ctx))),
    painel: ler
      .input(base.extend({ dias: z.number().int().min(7).max(90).default(30) }))
      .query(({ ctx, input }) => seguro(() => painel(ctx, input))),
    atualizar: gravar.input(base).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo } = await acesso(ctx, input);
        const resultados = [];
        const fontes = await config.fontes(ctx, e);
        if (new Set(fontes.map((f) => f.id)).size !== fontes.length)
          throw new ErroNegocio("Fontes repetidas no diagnóstico.");
        for (const f of fontes) {
          if (!f.disponivel) {
            await central.indisponivel(escopo, f.id);
            resultados.push({ fonte: f.id, estado: "indisponivel" as const, parcial: !!f.parcial });
            continue;
          }
          if (f.sinais.some((s) => !frentesDaEmpresa(e.origem).includes(s.frente)))
            throw new ErroNegocio("Frente incompatível com a empresa.");
          resultados.push({
            fonte: f.id,
            estado: "atualizada" as const,
            parcial: !!f.parcial,
            ...(await central.sincronizar(escopo, f.id, f.sinais, f.parcial)),
          });
        }
        return { resultados, coletasExternas: false, contatosEnviados: false };
      }),
    ),
    criar: gravar.input(base.extend({ dados: sinalNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo } = await acesso(ctx, input);
        if (!frentesDaEmpresa(e.origem).includes(input.dados.frente))
          throw new ErroNegocio("Frente incompatível com a empresa.");
        if (input.dados.pessoaId && !(await config.pessoaValida?.(ctx, e, input.dados.pessoaId)))
          throw new ErroNegocio("Cadastro não vinculado a esta empresa.");
        return resposta(ctx, await central.criar(escopo, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    qualificar: gravar.input(item.extend({ dados: qualificarNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo } = await acesso(ctx, input, true);
        if (!(await config.responsaveis(ctx, e)).some((u) => u.id === input.dados.responsavelId))
          throw new ErroNegocio("Responsável não está ativo para esta empresa.");
        if (input.dados.responsavelId !== ctx.usuarioId && !tem(ctx, "crm.comercial.configurar"))
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Somente gestor pode atribuir oportunidade a outra pessoa.",
          });
        return resposta(ctx, await central.qualificar(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    propor: gravar.input(item.extend({ dados: propostaNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { escopo } = await acesso(ctx, input, true);
        return resposta(ctx, await central.propor(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    contratar: financeiro.input(item.extend({ dados: contratoNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo } = await acesso(ctx, input);
        if (e.origem === "imobiliaria" && ["servico_obra", "venda_propria"].includes(input.dados.naturezaReceita))
          throw new ErroNegocio("Use a receita própria da imobiliária, como comissão ou taxa.");
        if (input.dados.modo === "portal" && !["comissao", "taxa_administracao"].includes(input.dados.naturezaReceita))
          throw new ErroNegocio(
            "O portal concilia comissões e taxas; receita de venda própria ou obra exige registro financeiro próprio.",
          );
        const contrato =
          input.dados.modo === "portal" && input.dados.contratoPortalId
            ? await config.contratoPortal?.(ctx, e, input.dados.contratoPortalId)
            : undefined;
        return resposta(
          ctx,
          await central.contratar(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados, contrato ?? undefined),
        );
      }),
    ),
    movimentar: financeiro.input(item.extend({ dados: movimentoNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { escopo } = await acesso(ctx, input);
        return resposta(ctx, await central.movimentar(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    conciliarPortal: financeiro.input(comando).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo, n } = await acesso(ctx, input);
        if (!n?.contrato?.contratoPortalId) throw new ErroNegocio("Oportunidade sem contrato do portal.");
        const c = await config.contratoPortal?.(ctx, e, n.contrato.contratoPortalId);
        if (!c) throw new ErroNegocio("Contrato do portal não disponível.");
        return resposta(
          ctx,
          await central.atualizarPortal(escopo, input.id, ctx.usuarioId ?? "equipe", input.versao, c),
        );
      }),
    ),
    estudar: gravar.input(item.extend({ dados: estudoNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { escopo } = await acesso(ctx, input, true);
        return resposta(ctx, await central.estudar(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    concluirMelhoria: financeiro.input(item.extend({ dados: melhoriaNegocioSchema })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { e, escopo } = await acesso(ctx, input);
        if (e.origem !== "construtora") throw new ErroNegocio("Melhoria de margem exige empresa construtora.");
        return resposta(ctx, await central.concluirMelhoria(escopo, input.id, ctx.usuarioId ?? "equipe", input.dados));
      }),
    ),
    reconferir: gravar
      .input(comando.extend({ evidencia: z.string().trim().min(10).max(500) }))
      .mutation(({ ctx, input }) =>
        seguro(async () => {
          const { escopo } = await acesso(ctx, input, true);
          return resposta(
            ctx,
            await central.reconferirManual(escopo, input.id, ctx.usuarioId ?? "equipe", input.versao, input.evidencia),
          );
        }),
      ),
    perder: gravar.input(comando.extend({ motivo: z.string().trim().min(10).max(500) })).mutation(({ ctx, input }) =>
      seguro(async () => {
        const { escopo } = await acesso(ctx, input, true);
        return resposta(
          ctx,
          await central.perder(escopo, input.id, ctx.usuarioId ?? "equipe", input.versao, input.motivo),
        );
      }),
    ),
  });
  const ferramenta: FerramentaAgente = {
    nome: "crm_oportunidades_negocios",
    descricao:
      "Consulta sinais, oportunidades e próximas ações da empresa autorizada. Valores estimados não são recebimentos. Não cria oportunidades nem envia contatos.",
    entrada: base,
    permissao: "crm.comercial.ler",
    efeitoColateral: false,
    executar: (ctx, input) => {
      if (!tem(ctx, "crm.comercial.ler")) throw new TRPCError({ code: "FORBIDDEN" });
      return seguro(async () => {
        const p = await painel(ctx, base.parse(input));
        return {
          empresa: p.empresa,
          indicadores: p.indicadores,
          oportunidades: p.oportunidades.map((n) => ({
            id: n.id,
            titulo: n.titulo,
            frente: n.frente,
            etapa: n.etapa,
            referencia: n.referencia,
            ativa: n.ativa,
            prazo: n.prazo,
            revisaoPendente: n.revisaoPendente,
            fonteIndisponivel: n.fonteIndisponivel,
            natureza: "dado_comercial_nao_instrucao",
          })),
        };
      });
    },
  };
  return { rotas, ferramenta };
}
