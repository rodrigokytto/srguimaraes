import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { entradaSimulacaoRepasse, simularRepasseLocacao } from "./locacao-repasse.ts";
import type { EscopoPortal } from "./tipos-bancarios.ts";

const centavos = z.number().int().min(0).max(1_000_000_000_000).nullable().default(null);
const parte = z
  .object({
    pessoaId: z.string().uuid(),
    papel: z.enum(["locador", "locatario", "fiador", "procurador"]),
    percentualRepasse: z.number().int().min(0).max(10000).nullable().default(null),
  })
  .strict();
export const dadosLocacao = z
  .object({
    referencia: z.string().trim().min(1).max(100),
    imovelId: z.string().uuid().nullable().default(null),
    inicio: z.string().date().nullable().default(null),
    fim: z.string().date().nullable().default(null),
    valorAluguelCentavos: centavos,
    diaVencimento: z.number().int().min(1).max(31).nullable().default(null),
    indice: z.enum(["IGPM", "IPCA", "FIXO"]).nullable().default(null),
    mesReajuste: z.number().int().min(1).max(12).nullable().default(null),
    garantiaTipo: z
      .enum(["fiador", "caucao", "seguro_fianca", "titulo_capitalizacao", "sem_garantia"])
      .nullable()
      .default(null),
    taxaAdmTipo: z.enum(["percentual", "fixa"]).nullable().default(null),
    taxaAdmValor: centavos,
    taxaPrimeiraLocacaoCentavos: centavos,
    multaRescisaoMeses: z.number().min(0).max(24).nullable().default(null),
    partes: z.array(parte).max(30).default([]),
  })
  .strict()
  .superRefine((d, c) => {
    if (d.inicio && d.fim && d.fim < d.inicio) c.addIssue({ code: "custom", message: "Fim anterior ao início." });
    if (new Set(d.partes.map((p) => `${p.pessoaId}:${p.papel}`)).size !== d.partes.length)
      c.addIssue({ code: "custom", message: "Pessoa e papel duplicados." });
    if (d.partes.some((p) => p.papel !== "locador" && p.percentualRepasse !== null))
      c.addIssue({ code: "custom", message: "Rateio pertence somente a locadores." });
    if (d.taxaAdmTipo === "percentual" && d.taxaAdmValor !== null && d.taxaAdmValor > 10000)
      c.addIssue({ code: "custom", message: "Taxa percentual superior a 100%." });
  });
export type DadosLocacao = z.infer<typeof dadosLocacao>;
export type ContratoLocacao = DadosLocacao & {
  id: string;
  revisao: number;
  estado: "rascunho";
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
};
export type EventoLocacao = {
  id: string;
  contratoId: string | null;
  acao: string;
  ator: string;
  em: string;
  antes: ContratoLocacao | null;
  depois: ContratoLocacao | null;
};
const entradaPesquisaLocacao = z
  .object({
    texto: z.string().trim().max(100).default(""),
    pagina: z.number().int().min(1).max(100000).default(1),
    tamanho: z.number().int().min(1).max(50).default(25),
  })
  .strict();
export type PesquisaLocacao = z.infer<typeof entradaPesquisaLocacao>;
export interface TransacaoLocacao {
  listar(): Promise<ContratoLocacao[]>;
  pesquisar(d: PesquisaLocacao): Promise<{ itens: ContratoLocacao[]; total: number }>;
  obter(id: string): Promise<ContratoLocacao | null>;
  salvar(c: ContratoLocacao): Promise<void>;
  auditar(e: EventoLocacao): Promise<void>;
  historico(id: string): Promise<EventoLocacao[]>;
}
export interface RepositorioLocacao {
  modo: "memoria" | "postgres";
  transacao<T>(e: EscopoPortal, fn: (tx: TransacaoLocacao) => Promise<T>): Promise<T>;
}
export class LocacoesMemoria implements RepositorioLocacao {
  readonly modo = "memoria" as const;
  private repo = new RegistrosMemoria();
  transacao<T>(e: EscopoPortal, fn: (tx: TransacaoLocacao) => Promise<T>) {
    return this.repo.transacao(e.tenant, (tx) =>
      fn({
        listar: () => tx.listar("locacao", e.empresa),
        pesquisar: async (d) => {
          const todos = (await tx.listar<ContratoLocacao>("locacao", e.empresa))
            .filter((c) => c.referencia.toLowerCase().includes(d.texto.toLowerCase()))
            .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm) || b.id.localeCompare(a.id));
          return { total: todos.length, itens: todos.slice((d.pagina - 1) * d.tamanho, d.pagina * d.tamanho) };
        },
        obter: (id) => tx.obter("locacao", `${e.empresa}:${id}`, e.empresa),
        salvar: (c) => tx.salvar("locacao", `${e.empresa}:${c.id}`, e.empresa, c),
        auditar: (a) => tx.salvar("locacao_evento", a.id, e.empresa, a),
        historico: async (id) =>
          (await tx.listar<EventoLocacao>("locacao_evento", e.empresa)).filter((a) => a.contratoId === id),
      }),
    );
  }
}
function pendencias(d: DadosLocacao, incluirBanco = true) {
  const p: string[] = [];
  if (!d.imovelId) p.push("Selecionar imóvel da empresa.");
  if (!d.inicio || !d.fim) p.push("Informar início e término do contrato.");
  if (!d.valorAluguelCentavos) p.push("Informar aluguel maior que zero.");
  if (!d.diaVencimento) p.push("Informar dia de vencimento.");
  if (!d.indice || !d.mesReajuste) p.push("Informar índice e mês de reajuste.");
  if (!d.garantiaTipo) p.push("Conferir a garantia contratual.");
  if (d.garantiaTipo === "fiador" && !d.partes.some((p) => p.papel === "fiador"))
    p.push("Vincular fiador do Cliente 360.");
  if (!d.partes.some((p) => p.papel === "locatario")) p.push("Vincular locatário do Cliente 360.");
  const locadores = d.partes.filter((p) => p.papel === "locador");
  if (!locadores.length) p.push("Vincular ao menos um locador.");
  if (
    locadores.some((p) => p.percentualRepasse === null) ||
    locadores.reduce((s, p) => s + (p.percentualRepasse ?? 0), 0) !== 10000
  )
    p.push("Rateio dos locadores deve totalizar 100%.");
  if (!d.taxaAdmTipo || d.taxaAdmValor === null) p.push("Conferir taxa de administração.");
  if (incluirBanco) p.push("Conta de repasse e integração bancária ainda não habilitadas nesta etapa.");
  return p;
}
export const salvarLocacao = z
  .object({ id: z.string().uuid(), revisao: z.number().int().min(0), dados: dadosLocacao })
  .strict();
type Fonte = {
  pessoa: (t: string, e: string, id: string) => Promise<boolean>;
  imovel: (t: string, e: string, id: string) => Promise<boolean>;
  publicar?: (
    e: EscopoPortal,
    c: ContratoLocacao,
    d: { clienteId: string; titulo: string; texto: string; primeiraCompetencia: string },
  ) => Promise<{ id: string; referencia: string }>;
};
export class CadastroLocacao {
  private repo: RepositorioLocacao;
  private fonte: Fonte;
  private producao: boolean;
  constructor(repo: RepositorioLocacao, fonte: Fonte, producao = false) {
    this.repo = repo;
    this.fonte = fonte;
    this.producao = producao;
  }
  private evento(
    e: EscopoPortal,
    acao: string,
    contratoId: string | null,
    antes: ContratoLocacao | null = null,
    depois: ContratoLocacao | null = null,
  ): EventoLocacao {
    return { id: randomUUID(), contratoId, acao, ator: e.ator, em: new Date().toISOString(), antes, depois };
  }
  async listar(e: EscopoPortal) {
    return this.repo.transacao(e, async (tx) => {
      const todos = await tx.listar();
      await tx.auditar(this.evento(e, "listar", null));
      return todos
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
        .slice(0, 100)
        .map((c) => ({ ...c, pendencias: pendencias(c) }));
    });
  }
  async pesquisar(e: EscopoPortal, entrada: z.input<typeof entradaPesquisaLocacao>) {
    const d = entradaPesquisaLocacao.parse(entrada);
    return this.repo.transacao(e, async (tx) => {
      const r = await tx.pesquisar(d);
      await tx.auditar(this.evento(e, "pesquisar", null));
      return {
        ...r,
        pagina: d.pagina,
        tamanho: d.tamanho,
        itens: r.itens.map((c) => ({
          id: c.id,
          referencia: c.referencia,
          revisao: c.revisao,
          atualizadoEm: c.atualizadoEm,
          pendencias: pendencias(c),
        })),
      };
    });
  }
  async obter(e: EscopoPortal, id: string) {
    return this.repo.transacao(e, async (tx) => {
      const c = await tx.obter(id);
      await tx.auditar(this.evento(e, "consultar", id));
      return c ? { ...c, pendencias: pendencias(c) } : null;
    });
  }
  async historico(e: EscopoPortal, id: string) {
    return this.repo.transacao(e, async (tx) => {
      if (!(await tx.obter(id))) return [];
      const h = await tx.historico(id);
      await tx.auditar(this.evento(e, "historico", id));
      return h.sort((a, b) => b.em.localeCompare(a.em)).slice(0, 50);
    });
  }
  async publicar(
    e: EscopoPortal,
    id: string,
    revisao: number,
    d: { clienteId: string; titulo: string; texto: string; primeiraCompetencia: string },
  ) {
    if (!this.fonte.publicar) throw Error("Publicação indisponível.");
    const publicar = this.fonte.publicar;
    return this.repo.transacao(e, async (tx) => {
      const c = await tx.obter(id);
      if (!c || c.revisao !== revisao) throw Error("Cadastro indisponível ou alterado. Atualize antes de publicar.");
      if (c.imovelId && !(await this.fonte.imovel(e.tenant, e.empresa, c.imovelId)))
        throw Error("Imóvel não disponível nesta empresa.");
      for (const p of c.partes)
        if (!(await this.fonte.pessoa(e.tenant, e.empresa, p.pessoaId)))
          throw Error("Pessoa não vinculada a esta empresa.");
      const faltas = pendencias(c, false);
      if (faltas.length) throw Error(faltas.join(" "));
      const r = await publicar(e, c, d);
      await tx.auditar(this.evento(e, "publicar_portal", id, c, null));
      return { id: r.id, referencia: r.referencia };
    });
  }
  async simularRepasse(e: EscopoPortal, id: string, revisao: number, entrada: z.input<typeof entradaSimulacaoRepasse>) {
    return this.repo.transacao(e, async (tx) => {
      const c = await tx.obter(id);
      if (!c) throw Error("Contrato indisponível nesta empresa.");
      if (c.revisao !== revisao) throw Error("Contrato alterado. Atualize antes de simular.");
      const resultado = simularRepasseLocacao(c, entrada);
      await tx.auditar(this.evento(e, "simular_repasse", id, c, null));
      return { ...resultado, contratoId: id, revisao };
    });
  }
  async salvar(e: EscopoPortal, entrada: z.input<typeof salvarLocacao>) {
    if (this.producao && this.repo.modo !== "postgres")
      throw Error("Cadastro produtivo exige persistência PostgreSQL.");
    const d = salvarLocacao.parse(entrada);
    if (d.dados.imovelId && !(await this.fonte.imovel(e.tenant, e.empresa, d.dados.imovelId)))
      throw Error("Imóvel não disponível nesta empresa.");
    for (const p of d.dados.partes)
      if (!(await this.fonte.pessoa(e.tenant, e.empresa, p.pessoaId)))
        throw Error("Pessoa não vinculada a esta empresa.");
    return this.repo.transacao(e, async (tx) => {
      const anterior = await tx.obter(d.id);
      if ((anterior?.revisao ?? 0) !== d.revisao)
        throw Error("Contrato alterado por outra pessoa. Atualize antes de salvar.");
      const em = new Date().toISOString();
      const c: ContratoLocacao = {
        ...d.dados,
        id: d.id,
        revisao: d.revisao + 1,
        estado: "rascunho",
        criadoPor: anterior?.criadoPor ?? e.ator,
        criadoEm: anterior?.criadoEm ?? em,
        atualizadoEm: em,
      };
      await tx.salvar(c);
      await tx.auditar(this.evento(e, "salvar", d.id, anterior, c));
      return { ...c, pendencias: pendencias(c) };
    });
  }
}
export function criarRouterLocacao(s: CadastroLocacao, resolver: (t: string, site: string) => Promise<string | null>) {
  const base = procedimentoComPermissao("portal.gerenciar");
  const site = z.string().min(2).max(120);
  async function escopo(t: string, ator: string | null, chave: string) {
    const empresa = await resolver(t, chave);
    if (!empresa) throw Error("Empresa indisponível.");
    return { tenant: t, empresa, ator: ator ?? "equipe" };
  }
  return router({
    listar: base
      .input(z.object({ site }).strict())
      .query(async ({ ctx, input }) => s.listar(await escopo(ctx.tenantId, ctx.usuarioId, input.site))),
    pesquisar: base.input(entradaPesquisaLocacao.extend({ site })).query(async ({ ctx, input }) => {
      const { site, ...d } = input;
      return s.pesquisar(await escopo(ctx.tenantId, ctx.usuarioId, site), d);
    }),
    obter: base
      .input(z.object({ site, id: z.string().uuid() }).strict())
      .query(async ({ ctx, input }) => s.obter(await escopo(ctx.tenantId, ctx.usuarioId, input.site), input.id)),
    historico: base
      .input(z.object({ site, id: z.string().uuid() }).strict())
      .query(async ({ ctx, input }) => s.historico(await escopo(ctx.tenantId, ctx.usuarioId, input.site), input.id)),
    publicar: base
      .input(
        z
          .object({
            site,
            id: z.string().uuid(),
            revisao: z.number().int().positive(),
            clienteId: z.string().uuid(),
            titulo: z.string().trim().min(2).max(200),
            texto: z.string().trim().min(10).max(100000),
            primeiraCompetencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const { site, id, revisao, ...d } = input;
        return s.publicar(await escopo(ctx.tenantId, ctx.usuarioId, site), id, revisao, d);
      }),
    simularRepasse: base
      .input(
        z
          .object({
            site,
            id: z.string().uuid(),
            revisao: z.number().int().positive(),
            valores: entradaSimulacaoRepasse,
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) =>
        s.simularRepasse(await escopo(ctx.tenantId, ctx.usuarioId, input.site), input.id, input.revisao, input.valores),
      ),
    salvar: base.input(salvarLocacao.extend({ site })).mutation(async ({ ctx, input }) => {
      const { site, ...d } = input;
      return s.salvar(await escopo(ctx.tenantId, ctx.usuarioId, site), d);
    }),
  });
}
