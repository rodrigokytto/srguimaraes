import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const sensivel = /@|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b\d{11}\b|receita\s+oftalm|prontu[aá]rio|\bCPF\b/i;
const documento = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_-]{1,60}$/),
    titulo: z.string().min(2).max(150),
    texto: z.string().min(20).max(3000),
    fonte: z.string().min(2).max(300),
  })
  .strict();
export type DocumentoMicrosoft = z.infer<typeof documento>;
const artefatos = z.record(
  z.enum(["documents", "text_units", "entities", "relationships", "communities", "community_reports"]),
  z.object({ base64: z.string().max(1400000), sha256: z.string().regex(/^[a-f0-9]{64}$/) }),
);
const resultado = z.object({
  motor: z.enum(["Microsoft Agent Framework", "Microsoft GraphRAG"]),
  texto: z.string().max(20000).optional(),
  citacoes: z
    .array(
      z.union([
        z.string(),
        z.object({ id: z.string(), titulo: z.string(), fonte: z.string(), relatorios: z.array(z.number().int()) }),
      ]),
    )
    .max(20)
    .optional(),
  etapas: z.array(z.string()).max(20).optional(),
  efeitosExecutados: z.literal(false),
  artefatos: artefatos.optional(),
  entidades: z.number().int().nonnegative().optional(),
  relacoes: z.number().int().nonnegative().optional(),
  comunidades: z.number().int().nonnegative().optional(),
});
type Resultado = z.infer<typeof resultado>;
type Operacao = "equipe" | "indexar" | "consultar";
export interface Execucao {
  id: string;
  fingerprint: string;
  operacao: Operacao;
  estado: "executando" | "concluida" | "falhou";
  criadaEm: string;
  finalizadaEm?: string;
  ator: string;
  chamadas: number;
  modelos: string[];
  custoCentavos: number | null;
  indiceId?: string;
  resultado?: Omit<Resultado, "artefatos">;
  erro?: string;
}
interface Indice {
  id: string;
  criadoEm: string;
  documentos: DocumentoMicrosoft[];
  artefatos: z.infer<typeof artefatos>;
  entidades: number;
  relacoes: number;
  comunidades: number;
}
export interface RuntimeMicrosoft {
  saude: () => Promise<unknown>;
  iniciar: (dados: unknown) => Promise<{ id: string }>;
  estado: (id: string, escopo: string) => Promise<unknown>;
  responder: (id: string, escopo: string, resposta: { id: string; texto: string }) => Promise<void>;
  cancelar: (id: string, escopo: string) => Promise<void>;
}
export function clienteMicrosoft(url: string | undefined, http: typeof fetch = fetch): RuntimeMicrosoft | undefined {
  if (!url) return undefined;
  if (!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)?\.run\.app$/.test(url))
    throw Error("Endereço do motor Microsoft não autorizado.");
  let token = "",
    validade = 0;
  async function chamar(caminho: string, dados?: unknown, escopo?: string) {
    if (Date.now() > validade) {
      const r = await http(
        `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(url!)}&format=full`,
        { headers: { "Metadata-Flavor": "Google" }, signal: AbortSignal.timeout(5000) },
      );
      if (!r.ok) throw Error("Identidade interna indisponível.");
      token = await r.text();
      validade = Date.now() + 45 * 60000;
    }
    const r = await http(`${url}${caminho}`, {
      method: dados === undefined ? "GET" : "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        ...(escopo ? { "X-Escopo": escopo } : {}),
      },
      body: dados === undefined ? undefined : JSON.stringify(dados),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!r.ok)
      throw Error(
        r.status === 409 ? "O motor está ocupado; aguarde a execução atual." : "Motor Microsoft indisponível.",
      );
    const tamanho = Number(r.headers.get("content-length") ?? 0);
    if (tamanho > 8500000) throw Error("Resposta excedida.");
    const texto = await r.text();
    if (texto.length > 8500000) throw Error("Resposta excedida.");
    return JSON.parse(texto);
  }
  const id = (v: string) => {
    if (!/^[a-f0-9-]{36}$/.test(v)) throw Error("Identificador interno inválido.");
    return v;
  };
  return {
    saude: () => chamar("/saude"),
    iniciar: async (d) => z.object({ id: z.string().uuid() }).parse(await chamar("/trabalhos", d)),
    estado: (i, e) => chamar(`/trabalhos/${id(i)}`, undefined, e),
    responder: async (i, e, r) => {
      await chamar(`/trabalhos/${id(i)}/responder`, r, e);
    },
    cancelar: async (i, e) => {
      await chamar(`/trabalhos/${id(i)}/cancelar`, {}, e);
    },
  };
}
export function criarMicrosoftIA(config: {
  repositorio: RepositorioRegistros;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  fonte: (tenant: string, empresa: string) => Promise<DocumentoMicrosoft[]>;
  modelo?: (
    tenant: string,
    prompt: string,
    empresa: string,
  ) => Promise<{ texto: string; modeloId: string; provedorId: string; custoCentavos?: number }>;
  runtime?: RuntimeMicrosoft;
  esperar?: () => Promise<void>;
}) {
  const repo = config.repositorio,
    esperar = config.esperar ?? (() => new Promise<void>((r) => setTimeout(r, 500)));
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const empresa = async (t: string, s: string) => {
    const e = await config.resolverEmpresa(t, s);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa indisponível." });
    return e.id;
  };
  const permitir = (p: ReadonlySet<string>, nome: string) => {
    if (!p.has("*") && !p.has(nome))
      throw new TRPCError({ code: "FORBIDDEN", message: `Permissão necessária: ${nome}` });
  };
  const rotas = router({
    resumo: procedimentoComPermissao("ia.ler")
      .input(entrada)
      .query(async ({ ctx, input }) => {
        permitir(ctx.permissoes, "integracoes.ler");
        const e = await empresa(ctx.tenantId, input.site);
        return repo.transacao(ctx.tenantId, async (tx) => {
          const i = await tx.obter<Indice>("microsoft_indice", `${e}:atual`, e);
          return {
            configurado: !!config.runtime && !!config.modelo,
            limites: { documentos: 3, chamadas: 12, segundos: 280 },
            verificacao: await tx.obter<{ em: string; versoes: Record<string, string> }>("microsoft_saude", e, e),
            indice: i
              ? {
                  id: i.id,
                  criadoEm: i.criadoEm,
                  documentos: i.documentos.map(({ texto, ...d }) => d),
                  entidades: i.entidades,
                  relacoes: i.relacoes,
                  comunidades: i.comunidades,
                }
              : null,
            execucoes: (await tx.listar<Execucao>("microsoft_execucao", e))
              .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
              .slice(0, 20),
          };
        });
      }),
    verificar: procedimentoComPermissao("ia.configurar")
      .input(entrada)
      .mutation(async ({ ctx, input }) => {
        permitir(ctx.permissoes, "integracoes.ler");
        const e = await empresa(ctx.tenantId, input.site);
        if (!config.runtime)
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Motor Microsoft não configurado." });
        const r = z
          .object({
            ok: z.literal(true),
            versoes: z.object({
              "agent-framework-core": z.literal("1.23.0"),
              graphrag: z.literal("3.3.0+nossaguimaraes.1"),
            }),
          })
          .parse(await config.runtime.saude());
        const v = { em: new Date().toISOString(), versoes: r.versoes };
        await repo.transacao(ctx.tenantId, (tx) => tx.salvar("microsoft_saude", e, e, v));
        return v;
      }),
    executar: procedimentoComPermissao("ia.usar")
      .input(
        entrada.extend({
          operacao: z.enum(["equipe", "indexar", "consultar"]),
          pergunta: z.string().trim().min(5).max(500).optional(),
          chave: z.string().min(8).max(100),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        permitir(ctx.permissoes, "integracoes.ler");
        if (input.operacao === "indexar") permitir(ctx.permissoes, "ia.configurar");
        if (sensivel.test(input.pergunta ?? ""))
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Use perguntas sobre a base pública, sem dados pessoais ou de saúde.",
          });
        if (input.operacao !== "indexar" && !input.pergunta)
          throw new TRPCError({ code: "BAD_REQUEST", message: "Informe a pergunta." });
        if (!config.runtime || !config.modelo)
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Motor Microsoft e modelo ainda não configurados.",
          });
        const e = await empresa(ctx.tenantId, input.site),
          escopo = hash(`${ctx.tenantId}:${e}`),
          id = hash(`${e}:${input.chave}`),
          fingerprint = hash(JSON.stringify(input));
        const reserva = await repo.transacao(ctx.tenantId, async (tx) => {
          const antigo = await tx.obter<Execucao>("microsoft_execucao", id, e);
          if (antigo) {
            if (antigo.fingerprint !== fingerprint)
              throw new TRPCError({ code: "CONFLICT", message: "Chave já usada em outra solicitação." });
            return { novo: false, execucao: antigo };
          }
          const execucao: Execucao = {
            id,
            fingerprint,
            operacao: input.operacao,
            estado: "executando",
            criadaEm: new Date().toISOString(),
            ator: ctx.usuarioId ?? "equipe",
            chamadas: 0,
            modelos: [],
            custoCentavos: 0,
          };
          await tx.salvar("microsoft_execucao", id, e, execucao);
          return { novo: true, execucao };
        });
        if (!reserva.novo) return reserva.execucao;
        const registro = reserva.execucao;
        let trabalho: string | undefined;
        try {
          const indice =
            input.operacao === "consultar"
              ? await repo.transacao(ctx.tenantId, (tx) => tx.obter<Indice>("microsoft_indice", `${e}:atual`, e))
              : null;
          if (input.operacao === "consultar" && !indice)
            throw Error("Indexe a base pública antes de consultar o conhecimento.");
          if (indice) registro.indiceId = indice.id;
          const docs = z
            .array(documento)
            .min(1)
            .max(3)
            .parse(indice?.documentos ?? (await config.fonte(ctx.tenantId, e)));
          if (docs.some((d) => sensivel.test(JSON.stringify(d)))) throw Error("A fonte contém dados não permitidos.");
          trabalho = (
            await config.runtime.iniciar({
              escopo,
              operacao: input.operacao,
              documentos: docs,
              pergunta: input.pergunta,
              artefatos: indice?.artefatos,
            })
          ).id;
          const respondidas = new Set<string>(),
            inicio = Date.now();
          for (;;) {
            if (Date.now() - inicio > 280000) throw Error("Tempo limite da operação atingido.");
            const r = z
              .object({
                estado: z.enum(["executando", "concluida", "falhou", "cancelada"]),
                chamadas: z.array(z.object({ id: z.string().max(100), prompt: z.string().min(1).max(60000) })).max(12),
                resultado: z.unknown().optional(),
                erro: z.string().nullable().optional(),
              })
              .parse(await config.runtime.estado(trabalho, escopo));
            if (r.estado === "concluida") {
              const saida = resultado.parse(r.resultado);
              const motorEsperado = input.operacao === "equipe" ? "Microsoft Agent Framework" : "Microsoft GraphRAG";
              if (saida.motor !== motorEsperado) throw Error("Motor divergente da operação solicitada.");
              if (input.operacao === "indexar") {
                if (!saida.artefatos || !saida.comunidades) throw Error("Índice sem relatórios válidos.");
                for (const a of Object.values(saida.artefatos)) {
                  const conteudo = Buffer.from(a.base64, "base64");
                  if (
                    !conteudo.length ||
                    conteudo.length > 1000000 ||
                    conteudo.toString("base64") !== a.base64 ||
                    createHash("sha256").update(conteudo).digest("hex") !== a.sha256
                  )
                    throw Error("Integridade do índice inválida.");
                }
                const i: Indice = {
                  id,
                  criadoEm: new Date().toISOString(),
                  documentos: docs,
                  artefatos: saida.artefatos,
                  entidades: saida.entidades ?? 0,
                  relacoes: saida.relacoes ?? 0,
                  comunidades: saida.comunidades,
                };
                await repo.transacao(ctx.tenantId, async (tx) => {
                  const anterior = await tx.obter<Indice>("microsoft_indice", `${e}:atual`, e);
                  if (anterior) await tx.salvar("microsoft_indice", `${e}:${anterior.id}`, e, anterior);
                  await tx.salvar("microsoft_indice", `${e}:${id}`, e, i);
                  await tx.salvar("microsoft_indice", `${e}:atual`, e, i);
                });
                registro.indiceId = id;
              } else {
                if (!saida.texto || !saida.citacoes?.length) throw Error("Análise sem fontes verificáveis.");
                const ids = new Set(docs.map((d) => d.id));
                if (saida.citacoes.some((c) => !ids.has(typeof c === "string" ? c : c.id)))
                  throw Error("Citação fora do conjunto autorizado.");
              }
              const { artefatos: _, ...publico } = saida;
              registro.resultado = publico;
              registro.estado = "concluida";
              break;
            }
            if (r.estado !== "executando")
              throw Error(
                "A execução não concluiu com fontes válidas. Confira os limites e o histórico antes de tentar novamente.",
              );
            const pendentes = r.chamadas.filter((c) => !respondidas.has(c.id));
            if (registro.chamadas + pendentes.length > 12) throw Error("Limite de chamadas atingido.");
            for (const c of pendentes) {
              respondidas.add(c.id);
              registro.chamadas++;
              const m = await config.modelo(ctx.tenantId, c.prompt, e);
              if (!m.texto || m.texto.length > 40000) throw Error("Resposta do modelo inválida.");
              registro.modelos = [...new Set([...registro.modelos, `${m.provedorId}/${m.modeloId}`])];
              registro.custoCentavos =
                registro.custoCentavos === null || m.custoCentavos === undefined
                  ? null
                  : registro.custoCentavos + m.custoCentavos;
              await config.runtime.responder(trabalho, escopo, { id: c.id, texto: m.texto });
            }
            await repo.transacao(ctx.tenantId, (tx) => tx.salvar("microsoft_execucao", id, e, registro));
            await esperar();
          }
        } catch (erro) {
          registro.estado = "falhou";
          registro.erro =
            erro instanceof Error &&
            /^(Indexe a base|Tempo limite|Limite de chamadas|Motor Microsoft|O motor está ocupado|A execução não concluiu)/.test(
              erro.message,
            )
              ? erro.message
              : "Operação não concluída. Confira a fonte, o modelo e os limites; nenhuma ação comercial foi executada.";
          if (trabalho) await config.runtime.cancelar(trabalho, escopo).catch(() => {});
        }
        registro.finalizadaEm = new Date().toISOString();
        await repo.transacao(ctx.tenantId, (tx) => tx.salvar("microsoft_execucao", id, e, registro));
        return registro;
      }),
  });
  return { router: rotas };
}
