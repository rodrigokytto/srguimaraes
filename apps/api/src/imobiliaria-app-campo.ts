/**
 * App de campo do tablet da imobiliária (corretor, gestor e vistoria): os registros feitos offline no
 * aparelho (check-in, captação, cliente e vistoria) chegam aqui na sincronização.
 *
 * - Toda rota exige sessão do painel (401) e permissão da imobiliária (403); o perfil vem do login, nunca do app.
 * - Cada registro chega com o SHA-256 do conteúdo canônico; o servidor recalcula e recusa o que não confere.
 * - Reenvio do mesmo registro (mesmo id e hash) não duplica; mesmo id com outro conteúdo é recusado.
 * - Dados pessoais (proprietário, cliente) só entram com o consentimento marcado no aparelho e nunca vão para log.
 * - Fotos vão uma a uma em /anexos (endereçadas pelo SHA-256, reenvio não duplica). O registro só aponta para elas
 *   ("anexo:<sha256>"); se faltar foto, o registro fica "aguardando_fotos" e o app tenta de novo, sem perder nada.
 */
import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

interface LeadAgenda {
  id: string;
  protocolo: string;
  nome: string;
  imovelCodigo: string | null;
  status: string;
  responsavelId: string | null;
  visita: {
    data: string;
    periodo: string;
    agendamento?: { inicio: string; fim: string; responsavelId: string };
  } | null;
}

export interface DepsAppCampoImobiliaria {
  repositorio: RepositorioRegistros;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  empresa: (s: Sessao) => Promise<{ id: string } | null>;
  /** Leads com visita agendada da empresa. */
  visitas: (tenant: string, empresa: string) => Promise<LeadAgenda[]>;
  /** Imóveis da empresa, só o que a rota precisa mostrar (sem endereço privado). */
  imoveis: (tenant: string, empresa: string) => Promise<{ codigo: string; titulo: string; bairro: string }[]>;
  agora?: () => Date;
}

const LER = ["*", "imobiliaria.ler", "imobiliaria.lead.ler"];
const GRAVAR = ["*", "imobiliaria.lead.gravar", "imobiliaria.imovel.gravar"];
const GESTAO = ["*", "acesso.gerenciar"];

const texto = (max: number) => z.string().trim().max(max);
const obrigatorio = (max: number) => z.string().trim().min(1).max(max);
const iso = z.string().datetime({ offset: true });
/** Foto reduzida no aparelho (JPEG até ~1280 px). */
const fotoDados = z
  .string()
  .max(700_000)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/);
/** Referência a uma foto já enviada em /anexos. */
const REF_ANEXO = /^anexo:([0-9a-f]{64})$/;
/** Versões até 5.4 mandavam a foto dentro do registro; a 5.5 manda a referência. As duas valem. */
const foto = z.union([fotoDados, z.string().regex(REF_ANEXO)]);
const posicao = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    precisaoMetros: z.number().min(0).max(100_000),
    capturadaEm: iso,
  })
  .strict();

const conteudos = {
  checkin: z
    .object({
      visitaId: texto(80).nullable(),
      referencia: obrigatorio(160),
      posicao,
      observacao: texto(500),
    })
    .strict(),
  captacao: z
    .object({
      proprietarioNome: obrigatorio(120),
      proprietarioTelefone: z.string().regex(/^\d{10,13}$/),
      autorizacaoProprietario: z.literal(true),
      endereco: obrigatorio(200),
      bairro: obrigatorio(80),
      tipo: z.enum(["casa", "apartamento", "terreno", "comercial", "rural", "outro"]),
      finalidade: z.enum(["venda", "aluguel", "venda_aluguel"]),
      valorPretendido: z.number().min(0).max(1_000_000_000).nullable(),
      quartos: z.number().int().min(0).max(50).nullable(),
      areaM2: z.number().min(0).max(10_000_000).nullable(),
      observacoes: texto(2000),
      posicao: posicao.nullable(),
      fotos: z.array(foto).max(6),
    })
    .strict(),
  cliente: z
    .object({
      nome: obrigatorio(120),
      telefone: z.string().regex(/^\d{10,13}$/),
      interesse: texto(500),
      consentimentoContato: z.literal(true),
      consentimentoGrupo: z.boolean(),
    })
    .strict(),
  vistoria: z
    .object({
      tipo: z.enum(["entrada", "saida", "periodica", "captacao"]),
      imovelReferencia: obrigatorio(160),
      ambientes: z
        .array(
          z
            .object({
              nome: obrigatorio(80),
              estado: z.enum(["bom", "regular", "ruim"]),
              observacao: texto(1000),
              fotos: z.array(foto).max(6),
            })
            .strict(),
        )
        .min(1)
        .max(30),
      acompanhanteNome: texto(120),
      assinaturaAcompanhante: z
        .string()
        .max(300_000)
        .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
        .nullable(),
      posicao: posicao.nullable(),
    })
    .strict(),
} as const;
export type TipoRegistroCampo = keyof typeof conteudos;
const TIPOS = Object.keys(conteudos) as TipoRegistroCampo[];

const registroSchema = z
  .object({
    id: z.string().uuid(),
    tipo: z.enum(TIPOS as [TipoRegistroCampo, ...TipoRegistroCampo[]]),
    criadoEm: iso,
    conteudo: z.record(z.string(), z.unknown()),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
  })
  .strict();

const pedidoAnexo = z
  .object({
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    dados: fotoDados,
  })
  .strict();

/** Referências de foto (sha256) citadas no conteúdo do registro. */
export function referenciasAnexo(conteudo: unknown): string[] {
  const achadas = new Set<string>();
  const visitar = (v: unknown) => {
    if (typeof v === "string") {
      const m = REF_ANEXO.exec(v);
      if (m?.[1]) achadas.add(m[1]);
    } else if (Array.isArray(v)) v.forEach(visitar);
    else if (v && typeof v === "object") Object.values(v).forEach(visitar);
  };
  visitar(conteudo);
  return [...achadas];
}

const pacote = z.object({
  dispositivoId: z.string().trim().min(4).max(80),
  registros: z.array(z.unknown()).min(1).max(50),
});

/** JSON com chaves em ordem: o mesmo texto no aparelho e no servidor. */
export function canonico(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map(canonico).join(",")}]`;
  if (valor && typeof valor === "object")
    return `{${Object.keys(valor)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico((valor as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(valor ?? null);
}

export function hashRegistroCampoImobiliaria(r: {
  id: string;
  tipo: string;
  criadoEm: string;
  conteudo: unknown;
}): string {
  return createHash("sha256")
    .update(canonico({ id: r.id, tipo: r.tipo, criadoEm: r.criadoEm, conteudo: r.conteudo }))
    .digest("hex");
}

type Gravado = {
  id: string;
  tipo: TipoRegistroCampo;
  criadoEm: string;
  conteudo: unknown;
  sha256: string;
  empresaId: string;
  dispositivoId: string;
  autorId: string;
  recebidoEm: string;
};

const tipoRegistro = (t: TipoRegistroCampo) => `campo_imob_${t}`;
const TIPO_ANEXO = "campo_imob_anexo";
type AnexoGravado = { sha256: string; dados: string; empresaId: string; autorId: string; recebidoEm: string };

export async function registrarAppCampoImobiliaria(app: FastifyInstance, deps: DepsAppCampoImobiliaria) {
  const agora = deps.agora ?? (() => new Date());
  type Ctx = { tenant: string; empresa: string; autor: string; gestor: boolean };
  const contexto = async (req: FastifyRequest, reply: FastifyReply, exige: readonly string[]): Promise<Ctx | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Entre com seu usuário da plataforma para continuar." });
      return null;
    }
    if (!s.permissoes.some((p) => exige.includes(p))) {
      reply.code(403).send({ ok: false, erro: "Seu perfil não tem acesso a esta função do app de campo." });
      return null;
    }
    const e = await deps.empresa(s);
    if (!e) {
      reply.code(404).send({ ok: false, erro: "Imobiliária não configurada para esta sessão." });
      return null;
    }
    return {
      tenant: s.tenantId,
      empresa: e.id,
      autor: s.usuarioId,
      gestor: s.permissoes.some((p) => GESTAO.includes(p)),
    };
  };

  /** Visitas agendadas: o corretor vê as dele; o gestor vê as da equipe. Só o primeiro nome do cliente. */
  app.get("/api/imobiliaria/app-campo/agenda", async (req, reply) => {
    const c = await contexto(req, reply, LER);
    if (!c) return;
    const [leads, imoveis] = await Promise.all([deps.visitas(c.tenant, c.empresa), deps.imoveis(c.tenant, c.empresa)]);
    const porCodigo = new Map(imoveis.map((i) => [i.codigo.toUpperCase(), i]));
    const hoje = agora().toISOString().slice(0, 10);
    const visitas = leads
      .filter((l) => l.status === "visita_agendada" && l.visita)
      .filter((l) => {
        const resp = l.visita?.agendamento?.responsavelId ?? l.responsavelId;
        return c.gestor || resp === c.autor;
      })
      .map((l) => {
        const im = l.imovelCodigo ? porCodigo.get(l.imovelCodigo.toUpperCase()) : undefined;
        return {
          id: l.id,
          protocolo: l.protocolo,
          clientePrimeiroNome: l.nome.trim().split(/\s+/)[0] ?? "",
          imovelCodigo: l.imovelCodigo,
          imovelTitulo: im?.titulo ?? null,
          bairro: im?.bairro ?? null,
          inicio: l.visita?.agendamento?.inicio ?? null,
          fim: l.visita?.agendamento?.fim ?? null,
          data: l.visita?.agendamento?.inicio?.slice(0, 10) ?? l.visita?.data ?? null,
          periodo: l.visita?.periodo ?? null,
        };
      })
      .filter((v) => !v.data || v.data >= hoje)
      .sort((a, b) => `${a.data}${a.inicio ?? ""}`.localeCompare(`${b.data}${b.inicio ?? ""}`))
      .slice(0, 100);
    return { ok: true, visitas };
  });

  /** Uma foto por vez: pedido pequeno, que cabe em rede fraca e pode ser retomado foto a foto. */
  app.post("/api/imobiliaria/app-campo/anexos", { bodyLimit: 1024 * 1024 }, async (req, reply) => {
    const c = await contexto(req, reply, GRAVAR);
    if (!c) return;
    const p = pedidoAnexo.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Foto inválida." });
    const sha = createHash("sha256").update(p.data.dados).digest("hex");
    if (sha !== p.data.sha256) return reply.code(400).send({ ok: false, erro: "SHA-256 da foto não confere." });
    const chave = `${c.empresa}:${sha}`;
    const situacao = await deps.repositorio.transacao(c.tenant, async (tx) => {
      if (await tx.obterRegistro<AnexoGravado>(TIPO_ANEXO, chave)) return "ja_recebido";
      const gravado: AnexoGravado = {
        sha256: sha,
        dados: p.data.dados,
        empresaId: c.empresa,
        autorId: c.autor,
        recebidoEm: agora().toISOString(),
      };
      await tx.salvar(TIPO_ANEXO, chave, c.empresa, gravado);
      return "gravado";
    });
    return { ok: true, sha256: sha, situacao };
  });

  app.post("/api/imobiliaria/app-campo/sincronizar", { bodyLimit: 8 * 1024 * 1024 }, async (req, reply) => {
    const c = await contexto(req, reply, GRAVAR);
    if (!c) return;
    const p = pacote.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Pacote de sincronização inválido." });
    const recebidoEm = agora().toISOString();
    const resultados: { id: string | null; tipo: string | null; situacao: string; motivo?: string }[] = [];
    await deps.repositorio.transacao(c.tenant, async (tx) => {
      for (const bruto of p.data.registros) {
        const r = registroSchema.safeParse(bruto);
        if (!r.success) {
          resultados.push({ id: null, tipo: null, situacao: "rejeitado", motivo: "Registro inválido." });
          continue;
        }
        const reg = r.data;
        const base = { id: reg.id, tipo: reg.tipo };
        const conteudo = conteudos[reg.tipo].safeParse(reg.conteudo);
        if (!conteudo.success) {
          const campo = conteudo.error.issues[0]?.path.join(".") || "conteúdo";
          resultados.push({ ...base, situacao: "rejeitado", motivo: `Campo inválido: ${campo}.` });
          continue;
        }
        const sha = hashRegistroCampoImobiliaria(reg);
        if (sha !== reg.sha256) {
          resultados.push({ ...base, situacao: "rejeitado", motivo: "SHA-256 não confere com o conteúdo." });
          continue;
        }
        // Fotos citadas precisam ter chegado antes; senão o registro espera (não é recusa).
        const faltando: string[] = [];
        for (const ref of referenciasAnexo(conteudo.data))
          if (!(await tx.obterRegistro<AnexoGravado>(TIPO_ANEXO, `${c.empresa}:${ref}`))) faltando.push(ref);
        if (faltando.length) {
          resultados.push({
            ...base,
            situacao: "aguardando_fotos",
            motivo: `Faltam ${faltando.length} foto(s) na plataforma; o app envia de novo.`,
          });
          continue;
        }
        const chave = `${c.empresa}:${reg.id}`;
        const existente = await tx.obterRegistro<Gravado>(tipoRegistro(reg.tipo), chave);
        if (existente) {
          const mesmo = existente.empresaId === c.empresa && existente.valor.sha256 === sha;
          resultados.push(
            mesmo
              ? { ...base, situacao: "ja_sincronizado" }
              : { ...base, situacao: "rejeitado", motivo: "Já existe registro com este id e outro conteúdo." },
          );
          continue;
        }
        const gravado: Gravado = {
          id: reg.id,
          tipo: reg.tipo,
          criadoEm: reg.criadoEm,
          conteudo: reg.conteudo,
          sha256: sha,
          empresaId: c.empresa,
          dispositivoId: p.data.dispositivoId,
          autorId: c.autor,
          recebidoEm,
        };
        await tx.salvar(tipoRegistro(reg.tipo), chave, c.empresa, gravado);
        resultados.push({ ...base, situacao: "gravado" });
      }
    });
    return {
      ok: true,
      gravados: resultados.filter((r) => r.situacao === "gravado").length,
      jaSincronizados: resultados.filter((r) => r.situacao === "ja_sincronizado").length,
      rejeitados: resultados.filter((r) => r.situacao === "rejeitado").length,
      aguardandoFotos: resultados.filter((r) => r.situacao === "aguardando_fotos").length,
      resultados,
    };
  });

  /** Painel do gestor: contagem por tipo e por autor nos últimos dias, sem dado pessoal. */
  app.get("/api/imobiliaria/app-campo/resumo", async (req, reply) => {
    const c = await contexto(req, reply, GESTAO);
    if (!c) return;
    const dias = Math.min(90, Math.max(1, Number((req.query as { dias?: string }).dias ?? 7) || 7));
    const desde = new Date(agora().getTime() - dias * 86_400_000).toISOString();
    const porTipo: Record<string, number> = {};
    const porAutor: Record<string, Record<string, number>> = {};
    let fotos = 0;
    await deps.repositorio.transacao(c.tenant, async (tx) => {
      fotos = (await tx.listar<AnexoGravado>(TIPO_ANEXO, c.empresa)).filter((a) => a.recebidoEm >= desde).length;
      for (const t of TIPOS) {
        const lista = (await tx.listar<Gravado>(tipoRegistro(t), c.empresa)).filter((g) => g.recebidoEm >= desde);
        porTipo[t] = lista.length;
        for (const g of lista) {
          porAutor[g.autorId] ??= {};
          porAutor[g.autorId]![t] = (porAutor[g.autorId]![t] ?? 0) + 1;
        }
      }
    });
    return { ok: true, dias, porTipo, porAutor, fotos };
  });
}
