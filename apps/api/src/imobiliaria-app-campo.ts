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
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { ServicoAssinaturas } from "@plataforma/mod-documentos";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { gerarFichaCampo } from "./imobiliaria-app-campo-ficha.ts";
import { telefoneWhatsapp } from "./imobiliaria-exclusivas-2.ts";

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
  imoveis: (
    tenant: string,
    empresa: string,
  ) => Promise<{ codigo: string; titulo: string; bairro: string; cidade?: string; status?: string }[]>;
  /** Nome e CRECI da imobiliária da sessão, para o cabeçalho da ficha em PDF. */
  marca?: (s: Sessao) => Promise<{ nome: string; creci?: string | null } | null>;
  /** Nome de quem registrou, para a ficha. */
  nomeUsuario?: (tenant: string, usuarioId: string) => Promise<string | null>;
  /** Segredo para o link temporário da ficha (sem ele, a ficha fica indisponível). */
  segredoFicha?: () => string | undefined;
  assinaturas?: () => ServicoAssinaturas | null;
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
      imovelCodigo: obrigatorio(40).nullable().optional(),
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
      /** v5.7: páginas de documentos fotografadas (matrícula, IPTU…), sem OCR. */
      documentos: z.array(foto).max(10).optional(),
      imovelCodigoSemelhante: texto(40).nullable().optional(),
    })
    .strict(),
  cliente: z
    .object({
      nome: obrigatorio(120),
      telefone: z.string().regex(/^\d{10,13}$/),
      interesse: texto(500),
      consentimentoContato: z.literal(true),
      consentimentoGrupo: z.boolean(),
      documentos: z.array(foto).max(10).optional(),
    })
    .strict(),
  /** v5.7: desfecho da visita (o que aconteceu e o próximo passo). */
  desfecho: z
    .object({
      visitaId: texto(80).nullable(),
      referencia: obrigatorio(160),
      resultado: z.enum(["realizada", "cliente_faltou", "reagendar", "proposta", "sem_interesse"]),
      proximoPasso: texto(500),
      novaData: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable(),
      observacao: texto(1000),
    })
    .strict()
    .refine((d) => d.resultado !== "reagendar" || !!d.novaData, {
      message: "Informe a nova data.",
      path: ["novaData"],
    }),
  vistoria: z
    .object({
      tipo: z.enum(["entrada", "saida", "periodica", "captacao"]),
      imovelReferencia: obrigatorio(160),
      /** v5.7: código do imóvel escolhido na base e visita de origem (fluxo da visita). */
      imovelCodigo: texto(40).nullable().optional(),
      visitaId: texto(80).nullable().optional(),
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

const pedidoDuplicidade = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("captacao"), endereco: obrigatorio(200), bairro: obrigatorio(80) }).strict(),
  z.object({ tipo: z.literal("cliente"), telefone: z.string().regex(/^\d{10,13}$/) }).strict(),
]);

/** Endereço comparável: sem acento, caixa, pontuação e abreviações comuns. */
export function normalizarEndereco(t: string): string {
  return t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(rua|r|avenida|av|travessa|tv|alameda|al|estrada|rodovia|rod)\b\.?/g, "")
    .replace(/\b(n|no|numero|nº)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const situacaoAparelho = z
  .object({
    dispositivoId: z.string().trim().min(4).max(80),
    versao: z.string().trim().max(20),
    pendentes: z.number().int().min(0).max(100_000),
    recusados: z.number().int().min(0).max(100_000),
    ultimoEnvio: iso.nullable(),
  })
  .strict();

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
type Aparelho = {
  dispositivoId: string;
  autorId: string;
  versao: string;
  pendentes: number;
  recusados: number;
  ultimoEnvio: string | null;
  contatoEm: string;
};
const TIPO_APARELHO = "campo_imob_aparelho";
/** Prazo do link da ficha em PDF. */
const FICHA_VALIDADE_MS = 10 * 60_000;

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
          cidade: im?.cidade ?? null,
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

  /** Base para o app trabalhar sem digitar referência solta: imóveis da empresa (código, título, bairro). */
  app.get("/api/imobiliaria/app-campo/base", async (req, reply) => {
    const c = await contexto(req, reply, LER);
    if (!c) return;
    const imoveis = (await deps.imoveis(c.tenant, c.empresa))
      .filter((i) => !i.status || !["arquivado", "excluido", "inativo"].includes(i.status))
      .map((i) => ({ codigo: i.codigo, titulo: i.titulo, bairro: i.bairro, cidade: i.cidade ?? null }))
      .slice(0, 5000);
    return { ok: true, atualizadoEm: agora().toISOString(), imoveis };
  });

  /**
   * Antes de criar, o app pergunta se já existe captação no mesmo endereço (e bairro) ou cliente com o mesmo
   * telefone vindos do app de campo. Devolve só a contagem e a data mais recente: nenhum dado da outra ficha.
   */
  app.post("/api/imobiliaria/app-campo/duplicidade", async (req, reply) => {
    const c = await contexto(req, reply, LER);
    if (!c) return;
    const p = pedidoDuplicidade.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Consulta inválida." });
    const pedido = p.data;
    const lista = await deps.repositorio.transacao(c.tenant, (tx) =>
      tx.listar<Gravado>(tipoRegistro(pedido.tipo), c.empresa),
    );
    const iguais = lista.filter((g) => {
      const x = g.conteudo as Record<string, string>;
      if (pedido.tipo === "cliente") return x.telefone === pedido.telefone;
      return (
        normalizarEndereco(x.endereco ?? "") === normalizarEndereco(pedido.endereco) &&
        normalizarEndereco(x.bairro ?? "") === normalizarEndereco(pedido.bairro)
      );
    });
    const ultimoEm =
      iguais
        .map((g) => g.recebidoEm)
        .sort()
        .at(-1) ?? null;
    return { ok: true, iguais: iguais.length, ultimoEm };
  });

  /** O aparelho conta quantos registros tem na fila (sem conteúdo): o gestor vê o que está preso em campo. */
  app.post("/api/imobiliaria/app-campo/aparelho", async (req, reply) => {
    const c = await contexto(req, reply, LER);
    if (!c) return;
    const p = situacaoAparelho.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Situação do aparelho inválida." });
    const registro: Aparelho = { ...p.data, autorId: c.autor, contatoEm: agora().toISOString() };
    await deps.repositorio.transacao(c.tenant, (tx) =>
      tx.salvar(TIPO_APARELHO, `${c.empresa}:${c.autor}:${p.data.dispositivoId}`, c.empresa, registro),
    );
    return { ok: true };
  });

  const fichaNoRepositorio = async (tx: TransacaoRegistros, empresa: string, id: string) => {
    for (const tipo of ["vistoria", "captacao"] as const) {
      const r = await tx.obterRegistro<Gravado>(tipoRegistro(tipo), `${empresa}:${id}`);
      if (r?.valor.empresaId === empresa) return r.valor;
    }
    return null;
  };
  const fichaDaSessao = async (c: Ctx, id: string, reply: FastifyReply) => {
    if (!z.string().uuid().safeParse(id).success) {
      reply.code(400).send({ ok: false, erro: "Registro inválido." });
      return null;
    }
    const ficha = await deps.repositorio.transacao(c.tenant, (tx) => fichaNoRepositorio(tx, c.empresa, id));
    if (!ficha) {
      reply.code(404).send({ ok: false, erro: "Ficha disponível só para vistoria e captação já confirmadas." });
      return null;
    }
    if (ficha.autorId !== c.autor && !c.gestor) {
      reply.code(403).send({ ok: false, erro: "Sem acesso a esta ficha." });
      return null;
    }
    return ficha;
  };
  const pdfDaFicha = async (tenant: string, empresa: string, g: Gravado) => {
    const fotos = await deps.repositorio.transacao(tenant, async (tx) => {
      const anexos = new Map<string, string>();
      for (const sha of referenciasAnexo(g.conteudo)) {
        const anexo = await tx.obterRegistro<AnexoGravado>(TIPO_ANEXO, `${empresa}:${sha}`);
        if (anexo?.valor.empresaId === empresa) anexos.set(sha, anexo.valor.dados);
      }
      return anexos;
    });
    const marca = (await deps.marca?.({
      tenantId: tenant,
      usuarioId: g.autorId,
      permissoes: [],
      site: "",
      expiraEm: 0,
    })) ?? { nome: "Imobiliária" };
    const responsavel = (await deps.nomeUsuario?.(tenant, g.autorId)) ?? `usuário ${g.autorId.slice(0, 8)}`;
    return gerarFichaCampo({
      marca,
      id: g.id,
      tipo: g.tipo as "vistoria" | "captacao",
      criadoEm: g.criadoEm,
      recebidoEm: g.recebidoEm,
      responsavel,
      sha256: g.sha256,
      conteudo: g.conteudo as Record<string, unknown>,
      fotos,
    });
  };

  const assinarFicha = (segredo: string, tenant: string, empresa: string, arquivo: string, expira: number) =>
    createHmac("sha256", segredo).update(`ficha:${tenant}:${empresa}:${arquivo}:${expira}`).digest("hex");
  const linkFicha = (segredo: string, c: Ctx, id: string, final: boolean) => {
    const arquivo = final ? `${id}-assinado` : id;
    const expira = agora().getTime() + FICHA_VALIDADE_MS;
    const t = `${c.tenant}.${c.empresa}.${expira}.${assinarFicha(segredo, c.tenant, c.empresa, arquivo, expira)}`;
    return {
      ok: true,
      url: `/api/imobiliaria/app-campo/ficha/${arquivo}.pdf?t=${encodeURIComponent(t)}`,
      expiraEm: new Date(expira).toISOString(),
    };
  };

  app.post("/api/imobiliaria/app-campo/ficha/:id", async (req, reply) => {
    const c = await contexto(req, reply, LER);
    if (!c) return;
    const segredo = deps.segredoFicha?.();
    if (!segredo) return reply.code(503).send({ ok: false, erro: "Ficha em PDF não configurada." });
    const { id } = req.params as { id: string };
    if (!(await fichaDaSessao(c, id, reply))) return;
    const final = (req.query as { versao?: string }).versao === "assinada";
    if (final) {
      const envelope = await deps.assinaturas?.()?.porFichaCampo(c.tenant, c.empresa, id);
      if (!envelope?.pdfPronto || envelope.estado !== "concluido")
        return reply.code(404).send({ ok: false, erro: "A ficha assinada ainda não está disponível." });
    }
    return linkFicha(segredo, c, id, final);
  });

  app.get("/api/imobiliaria/app-campo/ficha/:arquivo", async (req, reply) => {
    const segredo = deps.segredoFicha?.();
    const { arquivo } = req.params as { arquivo: string };
    const [, id, final] = /^([0-9a-f-]{36})(-assinado)?\.pdf$/.exec(arquivo) ?? [];
    const [tenant, empresa, expiraTxt, assinatura] = String((req.query as { t?: string }).t ?? "").split(".");
    const expira = Number(expiraTxt);
    const esperado =
      segredo && id && tenant && empresa ? assinarFicha(segredo, tenant, empresa, `${id}${final ?? ""}`, expira) : "";
    const valido =
      !!esperado &&
      !!assinatura &&
      /^[0-9a-f]{64}$/.test(assinatura) &&
      timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperado)) &&
      expira > agora().getTime();
    if (!valido || !tenant || !empresa || !id)
      return reply
        .code(403)
        .type("text/plain; charset=utf-8")
        .send("Link da ficha vencido ou inválido. Peça a ficha de novo no app.");
    const g = await deps.repositorio.transacao(tenant, (tx) => fichaNoRepositorio(tx, empresa, id));
    if (!g) return reply.code(404).type("text/plain; charset=utf-8").send("Registro não encontrado.");
    let pdf: Uint8Array;
    if (final) {
      const assinatura = deps.assinaturas?.();
      const e = await assinatura?.porFichaCampo(tenant, empresa, id);
      if (!assinatura || !e?.pdfPronto || e.estado !== "concluido")
        return reply.code(404).type("text/plain; charset=utf-8").send("Ficha assinada indisponível.");
      pdf = (await assinatura.arquivoInterno(tenant, e.id, "final")).bytes;
    } else {
      pdf = await pdfDaFicha(tenant, empresa, g);
    }
    return reply
      .type("application/pdf")
      .header("content-disposition", `inline; filename="ficha-${id.slice(0, 8)}${final ?? ""}.pdf"`)
      .header("cache-control", "no-store")
      .header("referrer-policy", "no-referrer")
      .send(Buffer.from(pdf));
  });

  const signatario = z.discriminatedUnion("canal", [
    z.object({
      canal: z.literal("email"),
      nome: obrigatorio(120),
      cpf: obrigatorio(20),
      email: z.string().trim().email().max(254),
    }),
    z.object({ canal: z.literal("whatsapp"), nome: obrigatorio(120), cpf: obrigatorio(20), telefone: obrigatorio(24) }),
    z.object({ canal: z.literal("renovar") }),
  ]);
  const rotaAssinatura = "/api/imobiliaria/app-campo/assinatura/:id";
  const resumoAssinatura = (e: Awaited<ReturnType<ServicoAssinaturas["porFichaCampo"]>>) =>
    e
      ? { estado: e.estado, codigo: e.codigo, expiraEm: e.expiraEm, pdfPronto: e.pdfPronto, sha256Final: e.sha256Final }
      : null;
  app.get(rotaAssinatura, async (req, reply) => {
    const c = await contexto(req, reply, GRAVAR);
    if (!c) return;
    const { id } = req.params as { id: string };
    if (!(await fichaDaSessao(c, id, reply))) return;
    const assinatura = deps.assinaturas?.();
    if (!assinatura) return reply.code(503).send({ ok: false, erro: "Serviço de assinatura indisponível." });
    reply.header("cache-control", "no-store");
    const [email, whatsapp, envelope] = await Promise.all([
      assinatura.envioPorEmail(c.tenant, c.empresa),
      assinatura.envioPorWhatsapp(c.tenant, c.empresa),
      assinatura.porFichaCampo(c.tenant, c.empresa, id),
    ]);
    return {
      ok: true,
      canais: { email, whatsapp },
      novosEnvelopes: assinatura.novosEnvelopesHabilitados,
      envelope: resumoAssinatura(envelope),
    };
  });
  app.post(rotaAssinatura, { bodyLimit: 4096 }, async (req, reply) => {
    const c = await contexto(req, reply, GRAVAR);
    if (!c) return;
    const { id } = req.params as { id: string };
    const ficha = await fichaDaSessao(c, id, reply);
    if (!ficha) return;
    const assinatura = deps.assinaturas?.();
    if (!assinatura) return reply.code(503).send({ ok: false, erro: "Serviço de assinatura indisponível." });
    reply.header("cache-control", "no-store");
    const p = signatario.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ ok: false, erro: "Revise nome, CPF e o contato do signatário." });
    const anterior = await assinatura.porFichaCampo(c.tenant, c.empresa, id);
    const entrada = p.data;
    try {
      if (entrada.canal === "renovar") {
        const s = anterior?.signatarios[0];
        if (anterior?.estado !== "enviado" || !s)
          return reply.code(409).send({ ok: false, erro: "Só é possível renovar um link de assinatura em andamento." });
        const { link } = await assinatura.novoLink(c.tenant, c.autor, anterior.id, s.id);
        return { ok: true, link, envelope: resumoAssinatura(anterior) };
      }
      if (anterior?.estado === "enviado" || anterior?.estado === "concluido")
        return reply.code(409).send({ ok: false, erro: "Já existe um pedido de assinatura para esta ficha." });
      const titulo = `Ficha de ${ficha.tipo === "captacao" ? "captação" : "vistoria"} · ${id.slice(0, 8).toUpperCase()}`;
      const criado = await assinatura.criar(
        c.tenant,
        c.autor,
        {
          titulo,
          fichaCampo: { id, pdf: await pdfDaFicha(c.tenant, c.empresa, ficha) },
          signatarios: [
            {
              nome: entrada.nome,
              cpf: entrada.cpf,
              papel: ficha.tipo === "captacao" ? "Proprietário" : "Acompanhante da vistoria",
              canal: entrada.canal,
              email: entrada.canal === "email" ? entrada.email : null,
              telefoneWhatsapp: entrada.canal === "whatsapp" ? telefoneWhatsapp(entrada.telefone) : null,
            },
          ],
        },
        c.empresa,
      );
      return reply
        .code(201)
        .send({ ok: true, link: criado.links[0]?.link, envelope: resumoAssinatura(criado.envelope) });
    } catch (e) {
      if (e instanceof Error && ["ErroAssinatura", "ErroDocumentos"].includes(e.name))
        return reply.code(400).send({ ok: false, erro: e.message });
      throw e;
    }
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
    let aparelhos: Aparelho[] = [];
    await deps.repositorio.transacao(c.tenant, async (tx) => {
      fotos = (await tx.listar<AnexoGravado>(TIPO_ANEXO, c.empresa)).filter((a) => a.recebidoEm >= desde).length;
      aparelhos = (await tx.listar<Aparelho>(TIPO_APARELHO, c.empresa))
        .filter((a) => a.pendentes > 0 || a.recusados > 0)
        .sort((a, b) => b.pendentes + b.recusados - (a.pendentes + a.recusados));
      for (const t of TIPOS) {
        const lista = (await tx.listar<Gravado>(tipoRegistro(t), c.empresa)).filter((g) => g.recebidoEm >= desde);
        porTipo[t] = lista.length;
        for (const g of lista) {
          porAutor[g.autorId] ??= {};
          porAutor[g.autorId]![t] = (porAutor[g.autorId]![t] ?? 0) + 1;
        }
      }
    });
    const nomes: Record<string, string> = {};
    for (const a of aparelhos)
      nomes[a.autorId] ??= (await deps.nomeUsuario?.(c.tenant, a.autorId)) ?? a.autorId.slice(0, 8);
    return {
      ok: true,
      dias,
      porTipo,
      porAutor,
      fotos,
      // Aparelhos com registros parados na fila ou recusados (contagem enviada pelo próprio app).
      aparelhos: aparelhos.map((a) => ({ ...a, autorNome: nomes[a.autorId] })),
    };
  });
}
