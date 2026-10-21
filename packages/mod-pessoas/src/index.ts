import { comTenant, type Banco } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router, type FerramentaAgente } from "@plataforma/modulo-sdk";
import { and, eq, ilike, inArray } from "drizzle-orm";
import { z } from "zod";
import { normalizarDocumento, normalizarEmail, normalizarTelefoneBR } from "./documentos.ts";
import { contatos, pessoas, vinculos } from "./schema.ts";

export * from "./documentos.ts";
export * from "./unificacao.ts";
export * as schemaPessoas from "./schema.ts";

const entradaContato = z.object({
  tipo: z.enum(["whatsapp", "celular", "fixo", "email"]),
  valor: z.string().min(3),
});

const entradaPessoa = z.object({
  nome: z.string().min(2),
  documento: z.string().optional(),
  nascimento: z.string().date().optional(),
  contatos: z.array(entradaContato).default([]),
  vinculo: z
    .object({
      empresaId: z.string().uuid(),
      papel: z.enum([
        "cliente",
        "fornecedor",
        "proprietario",
        "inquilino",
        "fiador",
        "comprador_unidade",
        "corretor_parceiro",
        "empreiteiro",
      ]),
    })
    .optional(),
});

function normalizarContato(c: z.infer<typeof entradaContato>): { tipo: typeof c.tipo; valor: string } | null {
  const valor = c.tipo === "email" ? normalizarEmail(c.valor) : normalizarTelefoneBR(c.valor);
  return valor ? { tipo: c.tipo, valor } : null;
}

/**
 * Cria a pessoa ou reaproveita a existente pelo documento (CPF/CNPJ).
 * Duplicidades sem documento são resolvidas depois pela unificação probabilística.
 */
async function criarOuObter(tx: Banco, tenantId: string, input: z.infer<typeof entradaPessoa>) {
  const doc = input.documento ? normalizarDocumento(input.documento) : null;
  if (input.documento && !doc) throw new Error("CPF/CNPJ inválido.");

  let pessoa = doc
    ? (await tx.select().from(pessoas).where(and(eq(pessoas.tenantId, tenantId), eq(pessoas.documento, doc.documento))))[0]
    : undefined;
  const nova = !pessoa;

  if (!pessoa) {
    [pessoa] = await tx
      .insert(pessoas)
      .values({
        tenantId,
        tipo: doc?.tipo ?? "PF",
        nome: input.nome.trim(),
        documento: doc?.documento ?? null,
        nascimento: input.nascimento ?? null,
      })
      .returning();
  }
  if (!pessoa) throw new Error("Falha ao gravar pessoa.");

  const novosContatos = input.contatos.map(normalizarContato).filter((c) => c !== null);
  if (novosContatos.length > 0) {
    const existentes = await tx
      .select({ valor: contatos.valor })
      .from(contatos)
      .where(and(eq(contatos.pessoaId, pessoa.id), inArray(contatos.valor, novosContatos.map((c) => c.valor))));
    const jaTem = new Set(existentes.map((e) => e.valor));
    const inserir = novosContatos.filter((c) => !jaTem.has(c.valor));
    if (inserir.length > 0) {
      await tx.insert(contatos).values(inserir.map((c) => ({ ...c, tenantId, pessoaId: pessoa.id })));
    }
  }

  if (input.vinculo) {
    await tx
      .insert(vinculos)
      .values({ tenantId, pessoaId: pessoa.id, ...input.vinculo })
      .onConflictDoNothing();
  }
  return { pessoa, nova };
}

const pessoasRouter = router({
  criar: procedimentoComPermissao("pessoas.gravar")
    .input(entradaPessoa)
    .mutation(async ({ ctx, input }) => {
      const resultado = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) => criarOuObter(tx, ctx.tenantId, input));
      if (resultado.nova) {
        await ctx.eventos.publicar("pessoas.pessoa.criada", ctx.tenantId, { pessoaId: resultado.pessoa.id });
      }
      if (input.vinculo) {
        await ctx.eventos.publicar("pessoas.vinculo.criado", ctx.tenantId, {
          pessoaId: resultado.pessoa.id,
          ...input.vinculo,
        });
      }
      return resultado.pessoa;
    }),

  buscar: procedimentoComPermissao("pessoas.ler")
    .input(z.object({ termo: z.string().min(2) }))
    .query(({ ctx, input }) =>
      comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
        const doc = normalizarDocumento(input.termo);
        const tel = normalizarTelefoneBR(input.termo);
        if (doc) return tx.select().from(pessoas).where(eq(pessoas.documento, doc.documento));
        if (tel) {
          const ids = tx.select({ id: contatos.pessoaId }).from(contatos).where(eq(contatos.valor, tel));
          return tx.select().from(pessoas).where(inArray(pessoas.id, ids));
        }
        return tx.select().from(pessoas).where(ilike(pessoas.nome, `%${input.termo}%`)).limit(20);
      }),
    ),

  /** Visão 360 cadastral: contatos e vínculos com todas as empresas do grupo. */
  perfil: procedimentoComPermissao("pessoas.ler")
    .input(z.object({ pessoaId: z.string().uuid() }))
    .query(({ ctx, input }) =>
      comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
        const [pessoa] = await tx.select().from(pessoas).where(eq(pessoas.id, input.pessoaId));
        if (!pessoa) return null;
        const [listaContatos, listaVinculos] = await Promise.all([
          tx.select().from(contatos).where(eq(contatos.pessoaId, pessoa.id)),
          tx.select().from(vinculos).where(eq(vinculos.pessoaId, pessoa.id)),
        ]);
        return { pessoa, contatos: listaContatos, vinculos: listaVinculos };
      }),
    ),
});

const ferramentaBuscarCliente: FerramentaAgente = {
  nome: "pessoas_identificar_cliente",
  descricao:
    "Identifica o cliente pelo telefone de WhatsApp, CPF/CNPJ ou nome e devolve os vínculos com as empresas do grupo. Use no início de toda conversa.",
  entrada: z.object({ termo: z.string().min(2) }),
  permissao: "pessoas.ler",
  efeitoColateral: false,
  async executar(ctx, entrada) {
    const { termo } = entrada as { termo: string };
    return comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
      const tel = normalizarTelefoneBR(termo);
      const doc = normalizarDocumento(termo);
      const filtro = doc
        ? eq(pessoas.documento, doc.documento)
        : tel
          ? inArray(pessoas.id, tx.select({ id: contatos.pessoaId }).from(contatos).where(eq(contatos.valor, tel)))
          : ilike(pessoas.nome, `%${termo}%`);
      const encontradas = await tx
        .select({ id: pessoas.id, nome: pessoas.nome, tipo: pessoas.tipo })
        .from(pessoas)
        .where(filtro)
        .limit(5);
      const ids = encontradas.map((p) => p.id);
      const listaVinculos = ids.length
        ? await tx
            .select({ pessoaId: vinculos.pessoaId, empresaId: vinculos.empresaId, papel: vinculos.papel })
            .from(vinculos)
            .where(inArray(vinculos.pessoaId, ids))
        : [];
      // O agente recebe só o necessário: sem documento, sem data de nascimento.
      return encontradas.map((p) => ({ ...p, vinculos: listaVinculos.filter((v) => v.pessoaId === p.id) }));
    });
  },
};

export const moduloPessoas = definirModulo({
  nome: "pessoas",
  versao: "0.1.0",
  descricao: "Cadastro único de clientes, fornecedores e parceiros do grupo (Cliente 360)",
  dependeDe: ["core"],
  permissoes: ["pessoas.ler", "pessoas.gravar"],
  eventosPublicados: ["pessoas.pessoa.criada", "pessoas.vinculo.criado"],
  router: pessoasRouter,
  ferramentas: [ferramentaBuscarCliente],
  iniciar({ db, servicos }) {
    const servico: ServicoVinculos = {
      async empresasDaPessoa(tenantId, pessoaId) {
        const linhas = await comTenant(db as Banco, tenantId, (tx) =>
          tx.selectDistinct({ empresaId: vinculos.empresaId }).from(vinculos).where(eq(vinculos.pessoaId, pessoaId)),
        );
        return linhas.map((l) => l.empresaId);
      },
    };
    servicos.registrar(NOME_SERVICO_VINCULOS, servico);
  },
});

/** Serviço exposto aos outros módulos como "pessoas.vinculos". */
export interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}
export const NOME_SERVICO_VINCULOS = "pessoas.vinculos";
