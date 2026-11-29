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
import { aberturaCaixa, CaixasOtica, fechamentoCaixa } from "./caixa.ts";
import {
  decidirCrediario,
  historicoCrediario,
  type PagamentoParcela,
  pagamentoParcelaEntrada,
  pedidoAnaliseCrediario,
  type ResumoBiroOtica,
} from "./crediario.ts";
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
import {
  type ArmacaoCatalogo,
  armacoesParecidas,
  CONDICOES_PADRAO,
  type CondicoesCrediario,
  calcularMetricas,
  ESTILOS_ARMACAO,
  FORMATOS_ARMACAO,
  FORMATOS_ROSTO,
  inteligenciaEstoque,
  MATERIAIS_ARMACAO,
  modeloDeRecompra,
  PUBLICOS_ARMACAO,
  pedidoRecomendacao,
  pedidoSimulacao,
  preverRecompra,
  recomendarArmacoes,
  simularCrediario,
} from "./inteligencia.ts";
import {
  arquivoOma,
  laboratorioEntrada,
  MOTIVOS_REMONTAGEM,
  NOME_MOTIVO_REMONTAGEM,
  remontagemEntrada,
} from "./laboratorio.ts";
import { conferirArquivo, type LeitorReceita, normalizarLeitura } from "./leitura-receita.ts";
import { entradaLivro, LivroReceitas } from "./livro-receitas.ts";
import {
  centragem,
  compararMateriais,
  conferirReceita,
  equivalenteEsferico,
  formaNegativa,
  potenciaNoMeridiano,
  prismaPrentice,
  tipoDeLente,
} from "./optica.ts";
import { olhoSchema, type RepositorioReceitas, receitaEntrada, receitaPendente, ServicoReceitas } from "./receitas.ts";

export * from "./caixa.ts";
export * from "./crediario.ts";
export * from "./dominio.ts";
export * from "./inteligencia.ts";
export * from "./laboratorio.ts";
export { extrairJson, INSTRUCAO_LEITURA_RECEITA, type LeitorReceita, normalizarLeitura } from "./leitura-receita.ts";
export * from "./optica.ts";
export { ReceitasMemoria, ReceitasPostgres, type RepositorioReceitas, receitaPendente } from "./receitas.ts";

export const PERMISSOES_OTICA = [
  "otica.ler",
  "otica.vender",
  "otica.estoque",
  "otica.os",
  "otica.receita.ler",
  "otica.receita.gravar",
  /** Conferência da receita lida pela foto: só o optometrista. Sem ela a receita não vale. */
  "otica.receita.conferir",
] as const;

/** Eventos da ótica levam só ids e valores da venda — nunca campos da receita. */
export const EVENTOS_OTICA = [
  "otica.venda.registrada",
  "otica.produto.salvo",
  "otica.venda.paga",
  "otica.venda.cancelada",
  "otica.venda.devolvida",
  "otica.os.atualizada",
  /** OS conferida na loja: pronta para retirada. Só ids e protocolo. */
  "otica.os.pronta",
] as const;

/** Serviço de avisos do módulo de canais (WhatsApp oficial), pelo nome. */
export const NOME_SERVICO_AVISOS = "canais.avisos";
export interface ServicoAvisos {
  avisar(
    tenantId: string,
    p: { pessoaId: string; empresaId: string; modelo: string; variaveis: string[]; referencia: string },
  ): Promise<{ enviado: boolean; motivo: string }>;
}
/** Template de utilidade que a ótica usa para "seus óculos estão prontos" (sem grau nem receita). */
export const MODELO_AVISO_PRONTO = "otica_oculos_prontos";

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
  /** Leitor de foto de receita (modelo de visão aberto). Sem ele, a receita é digitada. */
  leitorReceita?: LeitorReceita;
  /** Condições do crediário da ótica para a simulação no balcão. */
  crediario?: CondicoesCrediario;
  /** Prazo médio de reposição dos fornecedores, em dias corridos. */
  prazoReposicaoDias?: number;
  /**
   * Birô de crédito já integrado na Consulta CPF (Direct Data: Quod ou Boa Vista). Só é chamado com consentimento
   * `analise_credito` da pessoa. Sem ele, o crediário é analisado só pelo histórico gravado na ótica.
   */
  consultarBiro?: (tenant: string, pessoaId: string) => Promise<ResumoBiroOtica>;
}

/** Consentimentos que liberam o contato: marketing próprio e, para usar a receita, lembrete de saúde visual. */
async function comConsentimento<T extends { pessoaId: string }>(
  ctx: Ctx,
  itens: T[],
  finalidade: "marketing_proprio" | "lembrete_saude_visual" | "analise_credito",
  empresaId?: string,
) {
  const servico = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
    ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
    : null;
  const ok: T[] = [];
  let bloqueados = 0;
  const cache = new Map<string, boolean>();
  for (const i of itens) {
    let pode = cache.get(i.pessoaId);
    if (pode === undefined) {
      try {
        pode = servico ? await servico.possuiBase(ctx.tenantId, i.pessoaId, finalidade as never, empresaId) : false;
      } catch {
        pode = false;
      }
      cache.set(i.pessoaId, pode);
    }
    if (pode) ok.push(i);
    else bloqueados++;
  }
  return { itens: ok, bloqueados };
}

export function criarModuloOtica(config: ConfigOtica) {
  const agora = config.agora ?? (() => new Date());
  const otica = new ServicoOtica(config.repositorio, agora);
  const receitas = new ServicoReceitas(
    config.receitas,
    async (t, e, lojaId) => (await otica.listarLojas(t, e)).some((l) => l.id === lojaId && l.ativa),
    agora,
  );
  const livro = new LivroReceitas(config.repositorio, receitas, agora);
  const caixas = new CaixasOtica(
    config.repositorio,
    (t, e) => otica.listarVendas(t, e),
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
    const lista = reguaRecompra({
      hoje: otica.hoje(),
      mesesSemCompra: entrada.mesesSemCompra,
      diasAntecedencia: entrada.diasAntecedencia,
      lojaId: entrada.lojaId,
      vendas: await otica.vendasParaRecompra(ctx.tenantId, e.id),
      vencimentos: await config.receitas.vencimentos(ctx.tenantId, e.id),
    });
    // Lembrete pela receita usa dado de saúde: só com consentimento específico. Sem compra recente: marketing próprio.
    const porReceita = await comConsentimento(
      ctx,
      lista.filter((l) => l.motivo !== "sem_compra_recente"),
      "lembrete_saude_visual",
      e.id,
    );
    const porCompra = await comConsentimento(
      ctx,
      lista.filter((l) => l.motivo === "sem_compra_recente"),
      "marketing_proprio",
      e.id,
    );
    return {
      itens: [...porReceita.itens, ...porCompra.itens].sort(
        (a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.pessoaId.localeCompare(b.pessoaId),
      ),
      bloqueadosSemConsentimento: porReceita.bloqueados + porCompra.bloqueados,
    };
  };
  // O contrato usado por agentes não consulta receitas nem retorna datas ou motivos clínicos.
  const lembretesComerciais = async (
    ctx: Ctx,
    entrada: { lojaId?: string; mesesSemCompra: number; diasAntecedencia: number },
  ) => {
    const e = await empresa(ctx.tenantId);
    const lista = reguaRecompra({
      hoje: otica.hoje(),
      mesesSemCompra: entrada.mesesSemCompra,
      diasAntecedencia: 0,
      lojaId: entrada.lojaId,
      vendas: await otica.vendasParaRecompra(ctx.tenantId, e.id),
      vencimentos: [],
    });
    const permitidos = await comConsentimento(ctx, lista, "marketing_proprio", e.id);
    return {
      itens: permitidos.itens.map(({ pessoaId, lojaId }) => ({ pessoaId, lojaId, elegivel: true as const })),
      bloqueadosSemConsentimento: permitidos.bloqueados,
    };
  };
  const comercial = {
    empresa,
    async acoes(ctx: Ctx) {
      exigir(ctx, "otica.ler");
      const e = await empresa(ctx.tenantId);
      const vendas = await otica.listarVendas(ctx.tenantId, e.id);
      const ultimas = new Map<string, (typeof vendas)[number]>();
      for (const venda of vendas) {
        if (venda.status === "cancelada" || venda.status === "devolvida") continue;
        const anterior = ultimas.get(venda.pessoaId);
        if (!anterior || Date.parse(venda.criadaEm) > Date.parse(anterior.criadaEm)) ultimas.set(venda.pessoaId, venda);
      }
      // Uma janela por ciclo de compra: ao alcançar 18/24 meses a anterior perde elegibilidade.
      const janelas = new Map<string, { meses: number; inicio: string }>();
      for (const meses of [12, 18, 24])
        for (const item of reguaRecompra({
          hoje: otica.hoje(),
          mesesSemCompra: meses,
          diasAntecedencia: 0,
          vendas: [...ultimas.values()],
          vencimentos: [],
        }))
          janelas.set(item.pessoaId, { meses, inicio: item.dataVencimento });
      const candidatas = [...janelas].map(([pessoaId, janela]) => ({
        pessoaId,
        janela,
        venda: ultimas.get(pessoaId)!,
      }));
      const permitidas = await comConsentimento(ctx, candidatas, "marketing_proprio", e.id);
      return permitidas.itens.map(({ pessoaId, janela, venda }) => ({
        origem: "otica" as const,
        referenciaId: `${venda.id}:${janela.meses}`,
        classe: "recompra" as const,
        responsavelId: null,
        pessoaId,
        criadaEm: `${janela.inicio}T04:00:00.000Z`,
        versaoOrigem: venda.id,
      }));
    },
  };
  const infoReceita = (ctx: Ctx, empresaId: string) => (receitaId: string, pessoaId: string) =>
    receitas.infoParaOs(ctx.tenantId, empresaId, autor(ctx), receitaId, pessoaId);
  const avisarPronta = async (
    ctx: Ctx,
    empresaId: string,
    os: { id: string; protocolo: string; lojaId: string; pessoaId: string },
  ) => {
    const loja = (await otica.listarLojas(ctx.tenantId, empresaId)).find((l) => l.id === os.lojaId);
    let resultado = { enviado: false, motivo: "Atendimento WhatsApp não está ligado: avise o cliente por telefone." };
    if (ctx.servicos.existe(NOME_SERVICO_AVISOS))
      try {
        resultado = await ctx.servicos.obter<ServicoAvisos>(NOME_SERVICO_AVISOS).avisar(ctx.tenantId, {
          pessoaId: os.pessoaId,
          empresaId,
          modelo: MODELO_AVISO_PRONTO,
          variaveis: [os.protocolo, loja?.nome ?? "nossa loja"],
          referencia: `otica:os:${os.id}`,
        });
      } catch {
        resultado = { enviado: false, motivo: "O envio pelo WhatsApp falhou: avise o cliente por telefone." };
      }
    await otica.registrarAviso(ctx.tenantId, empresaId, os.id, resultado);
    return resultado;
  };
  const catalogoArmacoes = async (ctx: Ctx, empresaId: string, lojaId: string): Promise<ArmacaoCatalogo[]> => {
    const saldos = await otica.saldosCrus(ctx.tenantId, empresaId);
    return (await otica.listarProdutos(ctx.tenantId, empresaId))
      .filter((p) => p.tipo === "armacao" && p.ativo && p.atributos)
      .map((p) => ({
        id: p.id,
        codigo: p.codigo,
        descricao: p.descricao,
        marca: p.marca,
        precoVendaCentavos: p.precoVendaCentavos,
        atributos: p.atributos!,
        saldoNaLoja: saldos.find((s) => s.lojaId === lojaId && s.produtoId === p.id)?.quantidade ?? 0,
      }));
  };
  const estoqueInteligente = async (ctx: Ctx, empresaId: string) =>
    inteligenciaEstoque({
      hoje: otica.hoje(),
      produtos: await otica.listarProdutos(ctx.tenantId, empresaId),
      saldos: await otica.saldosCrus(ctx.tenantId, empresaId),
      movimentos: await otica.todosMovimentos(ctx.tenantId, empresaId),
      prazoReposicaoDias: config.prazoReposicaoDias,
    });
  const olhoCalculo = olhoSchema.partial({ adicao: true, dnp: true, altura: true });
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
        laboratorios: await otica.listarLaboratorios(ctx.tenantId, e.id),
        leitorReceita: config.leitorReceita
          ? { disponivel: true, descricao: config.leitorReceita.descricao }
          : { disponivel: false, descricao: null },
        crediario: config.crediario ?? CONDICOES_PADRAO,
        listas: {
          formatosArmacao: FORMATOS_ARMACAO,
          materiais: MATERIAIS_ARMACAO,
          estilos: ESTILOS_ARMACAO,
          publicos: PUBLICOS_ARMACAO,
          formatosRosto: FORMATOS_ROSTO,
          motivosRemontagem: MOTIVOS_REMONTAGEM.map((m) => ({ valor: m, nome: NOME_MOTIVO_REMONTAGEM[m] })),
        },
        permissoes: {
          vender: tem(ctx, "otica.vender"),
          estoque: tem(ctx, "otica.estoque"),
          os: tem(ctx, "otica.os"),
          receitaLer: tem(ctx, "otica.receita.ler"),
          receitaGravar: tem(ctx, "otica.receita.gravar"),
          receitaConferir: tem(ctx, "otica.receita.conferir"),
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
    laboratorios: router({
      salvar: procedimentoComPermissao("otica.os")
        .input(laboratorioEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.salvarLaboratorio(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
    produtos: router({
      salvar: procedimentoComPermissao("otica.estoque")
        .input(produtoEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await regra(() => otica.salvarProduto(ctx.tenantId, e.id, autor(ctx), input));
          await ctx.eventos.publicar("otica.produto.salvo", ctx.tenantId, { empresaId: e.id, produtoId: p.id });
          return p;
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
              empresaId: e.id,
              status: r.venda.status,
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
          if (r.mudou)
            await ctx.eventos.publicar("otica.venda.paga", ctx.tenantId, {
              empresaId: e.id,
              vendaId: r.venda.id,
              totalCentavos: r.venda.totalCentavos,
              status: r.venda.status,
            });
          return r.venda;
        }),
      cancelar: procedimentoComPermissao("otica.vender")
        .input(id.extend({ motivo: z.string().trim().min(5).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() =>
            otica.estornar(ctx.tenantId, e.id, autor(ctx), input.id, "cancelar", input.motivo),
          );
          if (r.mudou)
            await ctx.eventos.publicar("otica.venda.cancelada", ctx.tenantId, {
              empresaId: e.id,
              vendaId: r.venda.id,
              totalCentavos: r.venda.totalCentavos,
              status: r.venda.status,
            });
          return r.venda;
        }),
      devolver: procedimentoComPermissao("otica.vender")
        .input(id.extend({ motivo: z.string().trim().min(5).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() =>
            otica.estornar(ctx.tenantId, e.id, autor(ctx), input.id, "devolver", input.motivo),
          );
          if (r.mudou)
            await ctx.eventos.publicar("otica.venda.devolvida", ctx.tenantId, {
              empresaId: e.id,
              vendaId: r.venda.id,
              totalCentavos: r.venda.totalCentavos,
              status: r.venda.status,
            });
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
      sugerirPrazo: procedimentoComPermissao("otica.os")
        .input(z.object({ vendaId: z.string().uuid(), laboratorioId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => otica.sugerirPrazo(ctx.tenantId, e.id, input.vendaId, input.laboratorioId));
        }),
      abrir: procedimentoComPermissao("otica.os")
        .input(osEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() => otica.abrirOs(ctx.tenantId, e.id, autor(ctx), input, infoReceita(ctx, e.id)));
          if (r.nova)
            await ctx.eventos.publicar("otica.os.atualizada", ctx.tenantId, {
              empresaId: e.id,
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
          if (r.mudou) {
            await ctx.eventos.publicar("otica.os.atualizada", ctx.tenantId, {
              empresaId: e.id,
              osId: r.os.id,
              protocolo: r.os.protocolo,
              status: r.os.status,
            });
            if (r.os.status === "conferida") {
              await ctx.eventos.publicar("otica.os.pronta", ctx.tenantId, {
                empresaId: e.id,
                osId: r.os.id,
                protocolo: r.os.protocolo,
                lojaId: r.os.lojaId,
                pessoaId: r.os.pessoaId,
              });
              const aviso = await avisarPronta(ctx, e.id, r.os);
              return { ...r.os, aviso: { em: new Date().toISOString(), ...aviso } };
            }
          }
          return r.os;
        }),
      avisarCliente: procedimentoComPermissao("otica.os")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const os = await regra(() => otica.obterOs(ctx.tenantId, e.id, input.id));
          if (os.status !== "conferida")
            throw new TRPCError({ code: "BAD_REQUEST", message: "Só OS pronta para retirada gera aviso." });
          return avisarPronta(ctx, e.id, os);
        }),
      remontar: procedimentoComPermissao("otica.os")
        .input(remontagemEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const r = await regra(() => otica.remontar(ctx.tenantId, e.id, autor(ctx), input, infoReceita(ctx, e.id)));
          if (r.nova)
            await ctx.eventos.publicar("otica.os.atualizada", ctx.tenantId, {
              empresaId: e.id,
              osId: r.os.id,
              protocolo: r.os.protocolo,
              status: r.os.status,
            });
          return r.os;
        }),
      /** Pedido ao laboratório no padrão OMA/DCS. Leva grau e medidas: exige permissão de receita e deixa trilha. */
      arquivoOma: procedimentoComPermissao("otica.os")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          exigir(ctx, "otica.receita.ler");
          const e = await empresa(ctx.tenantId);
          const os = await regra(() => otica.obterOs(ctx.tenantId, e.id, input.id));
          if (!os.receitaId)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Vincule a receita à OS para gerar o pedido." });
          const r = await receitas.obter(ctx.tenantId, e.id, autor(ctx), os.receitaId, os.pessoaId);
          if (!r) throw new TRPCError({ code: "NOT_FOUND", message: "Receita da OS não encontrada." });
          if (receitaPendente(r))
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Receita lida pela foto aguarda a conferência do optometrista antes do pedido.",
            });
          if (!r.olhoDireito.dnp || !r.olhoEsquerdo.dnp)
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "A receita precisa da DNP de cada olho para o pedido.",
            });
          const olho = (o: typeof r.olhoDireito) => ({
            ...formaNegativa(o),
            adicao: o.adicao ?? null,
            dnp: o.dnp,
            altura: o.altura ?? null,
          });
          return {
            nome: `${os.protocolo}.oma`,
            conteudo: arquivoOma({
              protocolo: os.protocolo,
              od: olho(r.olhoDireito),
              oe: olho(r.olhoEsquerdo),
              medidas: os.medidas,
              lentes: os.lentes,
            }),
          };
        }),
    }),
    estoqueInteligente: procedimentoComPermissao("otica.ler")
      .input(filtroLoja)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId);
        const r = await estoqueInteligente(ctx, e.id);
        if (!input?.lojaId) return r;
        return {
          itens: r.itens.filter((i) => i.lojaId === input.lojaId),
          transferencias: r.transferencias.filter((t) => t.origemId === input.lojaId || t.destinoId === input.lojaId),
        };
      }),
    recomendacao: router({
      armacoes: procedimentoComPermissao("otica.ler")
        .input(pedidoRecomendacao)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return recomendarArmacoes(input, await catalogoArmacoes(ctx, e.id, input.lojaId));
        }),
      parecidas: procedimentoComPermissao("otica.ler")
        .input(z.object({ lojaId: z.string().uuid(), produtoId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const catalogo = await catalogoArmacoes(ctx, e.id, input.lojaId);
          const base = catalogo.find((a) => a.id === input.produtoId);
          if (!base) throw new TRPCError({ code: "NOT_FOUND", message: "Armação sem atributos cadastrados." });
          return armacoesParecidas(base, catalogo);
        }),
    }),
    /** Livro de registro de receitas: referência à receita isolada + SHA-256 encadeado. */
    livro: router({
      registrar: procedimentoComPermissao("otica.receita.gravar")
        .input(entradaLivro)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => livro.registrar(ctx.tenantId, e.id, autor(ctx), input));
        }),
      listar: procedimentoComPermissao("otica.receita.ler").query(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return livro.listar(ctx.tenantId, e.id);
      }),
      verificar: procedimentoComPermissao("otica.receita.ler").query(async ({ ctx }) => {
        const e = await empresa(ctx.tenantId);
        return livro.verificar(ctx.tenantId, e.id, autor(ctx));
      }),
    }),
    /** Caixa da loja com fechamento cego: o esperado sai das vendas gravadas, nunca de quem fecha. */
    caixa: router({
      listar: procedimentoComPermissao("otica.vender")
        .input(filtroLoja)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return caixas.listar(ctx.tenantId, e.id, input?.lojaId);
        }),
      abrir: procedimentoComPermissao("otica.vender")
        .input(aberturaCaixa)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => caixas.abrir(ctx.tenantId, e.id, autor(ctx), input));
        }),
      fechar: procedimentoComPermissao("otica.vender")
        .input(fechamentoCaixa)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => caixas.fechar(ctx.tenantId, e.id, autor(ctx), input));
        }),
    }),
    crediario: router({
      /** Baixa de uma parcela do crediário (data em que o cliente pagou): é o histórico que a análise usa. */
      registrarPagamento: procedimentoComPermissao("otica.vender")
        .input(pagamentoParcelaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const venda = (await otica.listarVendas(ctx.tenantId, e.id)).find((v) => v.id === input.vendaId);
          if (!venda) throw new TRPCError({ code: "NOT_FOUND", message: "Venda não encontrada." });
          if (venda.formaPagamento !== "crediario")
            throw new TRPCError({ code: "BAD_REQUEST", message: "Esta venda não foi no crediário." });
          if (venda.status === "cancelada" || venda.status === "devolvida")
            throw new TRPCError({ code: "BAD_REQUEST", message: "Venda cancelada ou devolvida." });
          if (input.parcela > venda.parcelas)
            throw new TRPCError({ code: "BAD_REQUEST", message: `A venda tem ${venda.parcelas} parcela(s).` });
          if (input.pagoEm > otica.hoje())
            throw new TRPCError({ code: "BAD_REQUEST", message: "A data do pagamento não pode estar no futuro." });
          const registro: PagamentoParcela = {
            id: `${venda.id}:${input.parcela}`,
            empresaId: e.id,
            vendaId: venda.id,
            pessoaId: venda.pessoaId,
            parcela: input.parcela,
            pagoEm: input.pagoEm,
            autor: autor(ctx),
            registradoEm: agora().toISOString(),
          };
          return config.repositorio.transacao(ctx.tenantId, async (tx) => {
            const ja = await tx.obter<PagamentoParcela>("crediario_pagamento", registro.id, e.id);
            if (ja) throw new TRPCError({ code: "CONFLICT", message: "Parcela já baixada." });
            await tx.salvar("crediario_pagamento", registro.id, e.id, registro);
            return registro;
          });
        }),
      /**
       * Análise pelo histórico gravado (compras, parcelas pagas, atrasos e vencidas) e, com birô ligado e
       * consentimento `analise_credito`, pelo resumo do birô. Nenhum score vem do chamador.
       */
      analisar: procedimentoComPermissao("otica.vender")
        .input(pedidoAnaliseCrediario)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const vendas = (await otica.listarVendas(ctx.tenantId, e.id)).filter((v) => v.pessoaId === input.pessoaId);
          const pagamentos = (
            await config.repositorio.transacao(ctx.tenantId, (tx) =>
              tx.listar<PagamentoParcela>("crediario_pagamento", e.id),
            )
          ).filter((p) => p.pessoaId === input.pessoaId);
          const historico = historicoCrediario({ hoje: otica.hoje(), vendas, pagamentos });
          let simulacao: ReturnType<typeof simularCrediario>;
          try {
            const { valorCentavos, entradaCentavos, parcelas } = input;
            simulacao = simularCrediario(
              { valorCentavos, entradaCentavos, parcelas },
              config.crediario ?? CONDICOES_PADRAO,
            );
          } catch (erro) {
            throw new TRPCError({ code: "BAD_REQUEST", message: (erro as Error).message });
          }
          let biro: ResumoBiroOtica | null = null;
          let biroMotivo = "Sem birô de crédito ligado nesta instalação: análise só pelo histórico gravado na ótica.";
          if (config.consultarBiro) {
            const consentiu = (await comConsentimento(ctx, [{ pessoaId: input.pessoaId }], "analise_credito")).itens
              .length;
            if (!consentiu)
              biroMotivo =
                "Birô não consultado: falta o consentimento de análise de crédito da pessoa. Análise só pelo histórico.";
            else
              try {
                biro = await config.consultarBiro(ctx.tenantId, input.pessoaId);
              } catch {
                biroMotivo = "Birô indisponível agora: análise só pelo histórico gravado na ótica.";
              }
          }
          const decisao = decidirCrediario({
            historico,
            biro,
            biroMotivo,
            valorCentavos: input.valorCentavos,
            entradaCentavos: input.entradaCentavos,
            parcelaCentavos: simulacao.parcelaCentavos,
            rendaMensalCentavos: input.rendaMensalCentavos,
          });
          return {
            origem: biro ? ("historico_e_biro" as const) : ("historico" as const),
            regra: "regra" as const,
            ...decisao,
            historico,
            biro,
            simulacao,
          };
        }),
      simular: procedimentoComPermissao("otica.vender")
        .input(pedidoSimulacao)
        .query(({ input }) => {
          try {
            return simularCrediario(input, config.crediario ?? CONDICOES_PADRAO);
          } catch (e) {
            throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message });
          }
        }),
    }),
    metricas: procedimentoComPermissao("otica.ler")
      .input(z.object({ periodoDias: z.number().int().min(7).max(730).default(90) }).optional())
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId);
        const hoje = otica.hoje();
        const vendas = await otica.listarVendas(ctx.tenantId, e.id);
        const produtos = new Map((await otica.listarProdutos(ctx.tenantId, e.id)).map((p) => [p.id, p]));
        const movimentos = await otica.todosMovimentos(ctx.tenantId, e.id);
        const umAno = new Date(Date.parse(`${hoje}T12:00:00Z`) - 365 * 86_400_000).toISOString();
        const custoVendido = movimentos
          .filter((m) => m.tipo === "venda" && m.em >= umAno && produtos.get(m.produtoId)?.tipo === "armacao")
          .reduce((s, m) => s + -m.quantidade * (produtos.get(m.produtoId)?.custoCentavos ?? 0), 0);
        const valorEstoque = (await otica.saldosCrus(ctx.tenantId, e.id))
          .filter((x) => produtos.get(x.produtoId)?.tipo === "armacao" && x.quantidade > 0)
          .reduce((s, x) => s + x.quantidade * (produtos.get(x.produtoId)?.custoCentavos ?? 0), 0);
        const gravadas = (await config.receitas.acessos(ctx.tenantId, e.id))
          .filter((a) => a.acao === "gravar")
          .map((a) => ({ pessoaId: a.pessoaId, em: a.em }));
        return {
          periodoDias: input?.periodoDias ?? 90,
          metricas: calcularMetricas({
            hoje,
            periodoDias: input?.periodoDias ?? 90,
            vendas,
            vendasComLente: vendas.filter(
              (v) => v.status !== "cancelada" && v.status !== "devolvida" && v.itens.some((i) => i.tipo === "lente"),
            ),
            receitasGravadas: gravadas,
            os: await otica.listarOs(ctx.tenantId, e.id),
            estoque: (await estoqueInteligente(ctx, e.id)).itens,
            custoVendido12mArmacoesCentavos: custoVendido,
            valorEstoqueArmacoesCentavos: valorEstoque,
          }),
        };
      }),
    calculos: router({
      /** Conferência e cálculos de uma receita digitada ou lida (nada é gravado). */
      receita: procedimentoComPermissao("otica.receita.ler")
        .input(
          z.object({
            olhoDireito: olhoCalculo,
            olhoEsquerdo: olhoCalculo,
            medidas: z
              .object({
                aroHorizontalMm: z.number().min(30).max(80),
                ponteMm: z.number().min(10).max(30),
                diagonalMaiorMm: z.number().min(30).max(90),
              })
              .optional(),
          }),
        )
        .query(({ input }) => {
          const olho = (o: z.infer<typeof olhoCalculo>) => {
            const neg = formaNegativa(o);
            const c = input.medidas && o.dnp ? centragem({ ...input.medidas, dnpMm: o.dnp }) : null;
            return {
              formaNegativa: neg,
              equivalenteEsferico: equivalenteEsferico(o),
              centragem: c,
              prismaHorizontal: c ? prismaPrentice(potenciaNoMeridiano(o, 180), c.descentracaoMm) : null,
              materiais: input.medidas
                ? compararMateriais(o, input.medidas.diagonalMaiorMm, c?.descentracaoMm ?? 0)
                : null,
            };
          };
          return {
            tipoLente: tipoDeLente(input.olhoDireito, input.olhoEsquerdo),
            olhoDireito: olho(input.olhoDireito),
            olhoEsquerdo: olho(input.olhoEsquerdo),
            alertas: conferirReceita({ olhoDireito: input.olhoDireito, olhoEsquerdo: input.olhoEsquerdo }),
          };
        }),
    }),
    recompra: router({
      /** Previsão de recompra pelo ritmo de cada cliente. Só entra quem tem base para marketing próprio. */
      previsao: procedimentoComPermissao("otica.ler")
        .input(z.object({ lojaId: z.string().uuid().optional() }).optional())
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const compras = await otica.listarVendas(ctx.tenantId, e.id);
          // Forma e escala ajustadas aos intervalos gravados de toda a empresa (sem consentimento não há contato,
          // mas o ajuste usa só datas de compra, sem dado pessoal nem de saúde).
          const modelo = modeloDeRecompra(compras);
          const previsao = preverRecompra({ hoje: otica.hoje(), compras, lojaId: input?.lojaId, modelo });
          const r = await comConsentimento(ctx, previsao, "marketing_proprio", e.id);
          return { itens: r.itens, bloqueadosSemConsentimento: r.bloqueados, modelo };
        }),
      listar: procedimentoComPermissao("otica.ler")
        .input(entradaRecompra.extend({ empresaOfertaId: z.string().uuid().optional() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const lista = await lembretes(ctx, input);
          if (!input.empresaOfertaId || input.empresaOfertaId === e.id) return { ...lista, ofertaDoGrupo: false };
          const r = await filtrarPorConsentimento(ctx, lista.itens, input.empresaOfertaId);
          return {
            ...r,
            bloqueadosSemConsentimento: r.bloqueadosSemConsentimento + lista.bloqueadosSemConsentimento,
            ofertaDoGrupo: true,
          };
        }),
    }),
    receitas: router({
      daPessoa: procedimentoComPermissao("otica.receita.ler")
        .input(z.object({ pessoaId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return receitas.daPessoa(ctx.tenantId, e.id, autor(ctx), input.pessoaId);
        }),
      /** Foto da receita → rascunho para conferir. Não grava a receita nem guarda a imagem. */
      ler: procedimentoComPermissao("otica.receita.gravar")
        .input(
          z.object({
            pessoaId: z.string().uuid(),
            mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
            arquivoBase64: z.string().min(100).max(12_000_000),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          if (!config.leitorReceita)
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "A leitura automática de receita não está ligada nesta instalação. Digite a receita.",
            });
          let arquivo: ReturnType<typeof conferirArquivo>;
          try {
            arquivo = conferirArquivo(new Uint8Array(Buffer.from(input.arquivoBase64, "base64")), input.mime);
          } catch (erro) {
            throw new TRPCError({ code: "BAD_REQUEST", message: (erro as Error).message });
          }
          await receitas.registrarLeitura(ctx.tenantId, e.id, autor(ctx), input.pessoaId);
          try {
            const rascunho = normalizarLeitura(await config.leitorReceita.ler(arquivo), otica.hoje());
            return { ...rascunho, leitor: config.leitorReceita.descricao };
          } catch {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                "Não consegui ler esta foto. Tente outra mais nítida, de frente e com boa luz, ou digite a receita.",
            });
          }
        }),
      gravar: procedimentoComPermissao("otica.receita.gravar")
        .input(receitaEntrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          // Sem evento: a existência de receita não sai do módulo.
          return regra(() => receitas.gravar(ctx.tenantId, e.id, autor(ctx), input));
        }),
      /** Optometrista confere a receita lida pela foto: só então ela vale para OS e laboratório. */
      conferir: procedimentoComPermissao("otica.receita.conferir")
        .input(id)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          return regra(() => receitas.conferir(ctx.tenantId, e.id, autor(ctx), input.id));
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
      "Lista identificadores de clientes elegíveis à recompra por tempo desde a compra, com base de marketing próprio. Não consulta receitas nem dados de saúde. Antes de contatar, confira consentimento vigente e limite de contatos do grupo (crm_pode_contatar). Elegibilidade não comprova mensagem enviada.",
    entrada: entradaRecompra.extend({ lojaId: z.string().uuid() }),
    permissao: "otica.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      exigir(ctx, "otica.ler");
      return lembretesComerciais(ctx, entradaRecompra.extend({ lojaId: z.string().uuid() }).parse(entrada));
    },
  };

  return {
    otica,
    receitas,
    livro,
    caixas,
    comercial,
    /** Há modelo de visão ligado (OTICA_LEITOR_RECEITA)? Sem ele a leitura pela foto responde 503. */
    leitorReceitaDisponivel: !!config.leitorReceita,
    router: oticaRouter,
    modulo: definirModulo({
      nome: "otica",
      versao: "0.2.0",
      descricao:
        "Óticas do grupo: balcão com leitura de receita por IA, recomendação e crediário; OS com laboratórios, prazos e aviso ao cliente; estoque inteligente entre lojas; recompra preditiva com consentimento; métricas",
      dependeDe: ["core", "pessoas"],
      permissoes: [...PERMISSOES_OTICA],
      eventosPublicados: [...EVENTOS_OTICA],
      router: oticaRouter,
      ferramentas: [ferramentaStatusOs, ferramentaRecompra],
      iniciar(deps) {
        deps.servicos.registrar("otica.comercial", comercial);
      },
    }),
  };
}

export * from "./livro-receitas.ts";
export * from "./operacao-real.ts";

export * from "./otica-avancada.ts";
