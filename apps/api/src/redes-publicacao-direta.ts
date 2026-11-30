/**
 * Publicação direta nas redes (Instagram profissional e Página do Facebook), sempre com aprovação humana.
 *
 * - Cada pedido vira um item `publicacao_rede` na caixa de aprovação do módulo de IA. Nada sai para a rede antes
 *   de uma pessoa aprovar (ou editar a legenda) ali; agente não aprova. O processamento confere de novo a decisão
 *   na caixa antes de chamar a Graph API.
 * - Token por empresa (conta do Instagram e Página), cifrado com o cofre de avisos-equipe.ts; nunca volta para
 *   a tela e vai só no cabeçalho Authorization.
 * - Fila: o registro da publicação é o outbox (estado, próxima tentativa e lease), processado pelo mesmo
 *   agendador das redes do estúdio (/api/estudio/redes/agendar) ou pela rota de processar.
 * - Instagram (Graph API): contêiner + media_publish para imagem, carrossel (itens + CAROUSEL) e reels (aguarda o
 *   status FINISHED pela fila). Página: /photos (imagem), /feed (texto/link) e várias fotos (published=false +
 *   attached_media). Reels da Página continuam pelo estúdio (estudio-redes.ts).
 * - Status, id externo e link gravados; erro da Meta guardado e mostrado como veio (HTTP, código, mensagem).
 * - LinkedIn: não há provedor modelado na plataforma; fica de fora.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { CaixaAprovacao } from "@plataforma/mod-ia";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { criarCofre } from "./avisos-equipe.ts";
import { enderecoHttpsPublico } from "./https-publico.ts";

const TIPO_CONFIG = "imobiliaria.redes.direta.config";
const TIPO_PUBLICACAO = "imobiliaria.redes.direta.publicacao";
const TIPO_AUDITORIA = "imobiliaria.redes.direta.auditoria";
const PERMISSAO = "imobiliaria.midia.publicar";

export type RedeDireta = "instagram" | "facebook";
export type FormatoPublicacao = "imagem" | "carrossel" | "reels" | "texto";
export interface MidiaPublicacao {
  url: string;
  tipo: "imagem" | "video";
}
interface ContaGuardada {
  externo: string;
  nome: string | null;
  tokenCifrado: string;
}
interface ConfigGuardada {
  versaoGraph: string;
  instagram: ContaGuardada | null;
  facebook: ContaGuardada | null;
  autor: string;
  atualizadoEm: string;
}
export interface ErroProvedor {
  status: number | null;
  codigo: number | string | null;
  subcodigo: number | string | null;
  tipo: string | null;
  mensagem: string;
}
export interface PublicacaoDireta {
  id: string;
  empresaId: string;
  rede: RedeDireta;
  formato: FormatoPublicacao;
  legenda: string;
  midias: MidiaPublicacao[];
  link: string | null;
  agendadoPara: string;
  estado:
    | "aguardando_aprovacao"
    | "aprovado"
    | "publicando"
    | "processando"
    | "publicado"
    | "falhou"
    | "incerto"
    | "rejeitado";
  caixaItemId: string;
  solicitante: string;
  aprovadoPor?: string;
  fase: "novo" | "conteiner";
  conteiner?: string;
  idExterno?: string;
  url?: string;
  erro?: string;
  erroProvedor?: ErroProvedor;
  proximoEm: number;
  leaseAte?: number;
  criadoEm: string;
  atualizadoEm: string;
}

const idMeta = z.string().regex(/^\d{3,40}(_\d{3,40})?$/);
const urlMidia = z
  .string()
  .max(2000)
  .refine((u) => enderecoHttpsPublico(u), "A mídia precisa estar em endereço HTTPS público (a rede baixa o arquivo).");

export const configEntrada = z
  .object({
    versaoGraph: z.string().regex(/^v\d{1,3}\.0$/, "Versão da Graph API no formato v23.0."),
    instagram: z
      .object({ contaId: idMeta, nome: z.string().trim().max(120).optional(), token: z.string().max(1000).optional() })
      .strict()
      .nullable()
      .optional(),
    facebook: z
      .object({ paginaId: idMeta, nome: z.string().trim().max(120).optional(), token: z.string().max(1000).optional() })
      .strict()
      .nullable()
      .optional(),
  })
  .strict();

export const pedidoEntrada = z
  .object({
    rede: z.enum(["instagram", "facebook"]),
    formato: z.enum(["imagem", "carrossel", "reels", "texto"]),
    legenda: z.string().max(2200),
    midias: z
      .array(z.object({ url: urlMidia, tipo: z.enum(["imagem", "video"]) }).strict())
      .max(10)
      .default([]),
    link: urlMidia.optional(),
    agendadoPara: z.iso.datetime({ offset: true }).optional(),
  })
  .strict()
  .superRefine((p, ctx) => {
    const erro = (message: string) => ctx.addIssue({ code: "custom", message, path: ["formato"] });
    const imagens = p.midias.filter((m) => m.tipo === "imagem").length;
    const videos = p.midias.length - imagens;
    if (p.rede === "instagram") {
      if (p.formato === "texto") erro("O Instagram não publica só texto: use imagem, carrossel ou reels.");
      if (p.formato === "imagem" && (imagens !== 1 || videos)) erro("Imagem no Instagram: envie exatamente 1 imagem.");
      if (p.formato === "carrossel" && (p.midias.length < 2 || p.midias.length > 10))
        erro("Carrossel no Instagram: de 2 a 10 mídias.");
      if (p.formato === "reels" && (videos !== 1 || imagens)) erro("Reels: envie exatamente 1 vídeo.");
      if (p.link) erro("O Instagram não aceita link no post; coloque o endereço na legenda.");
    } else {
      if (p.formato === "reels") erro("Reels da Página: publique pelo estúdio de vídeos.");
      if (p.formato === "texto" && p.midias.length) erro("Texto na Página: sem mídias (use imagem ou carrossel).");
      if (p.formato === "imagem" && (imagens !== 1 || videos)) erro("Imagem na Página: envie exatamente 1 imagem.");
      if (p.formato === "carrossel" && (imagens < 2 || videos)) erro("Várias fotos na Página: de 2 a 10 imagens.");
      if (p.link && p.formato !== "texto") erro("Link só em publicação de texto na Página.");
    }
    if (p.formato === "texto" && !p.legenda.trim()) erro("Escreva o texto da publicação.");
  });

// ---------- Cliente da Graph API ----------

export class ErroPublicacaoDireta extends Error {
  readonly provedor?: ErroProvedor;
  readonly incerto: boolean;
  readonly retomarEm?: number;
  constructor(m: string, o: { provedor?: ErroProvedor; incerto?: boolean; retomarEm?: number } = {}) {
    super(m);
    this.provedor = o.provedor;
    this.incerto = o.incerto ?? false;
    this.retomarEm = o.retomarEm;
  }
}

const respostaGraph = z
  .object({
    id: z.string().optional(),
    post_id: z.string().optional(),
    status_code: z.string().optional(),
    permalink: z.string().optional(),
    error: z
      .object({
        message: z.string().optional(),
        type: z.string().optional(),
        code: z.union([z.number(), z.string()]).optional(),
        error_subcode: z.union([z.number(), z.string()]).optional(),
      })
      .optional(),
  })
  .passthrough();

export function criarGraphMeta(buscar: typeof fetch, agora: () => number) {
  async function chamar(
    versao: string,
    token: string,
    caminho: string,
    o: { corpo?: Record<string, string>; campos?: string } = {},
  ) {
    if (!/^v\d{1,3}\.0$/.test(versao) || !/^\d{3,40}(_\d{3,40})?(\/(media|media_publish|photos|feed))?$/.test(caminho))
      throw new ErroPublicacaoDireta("Referência da Graph API inválida.");
    const url = new URL(`https://graph.facebook.com/${versao}/${caminho}`);
    if (o.campos) url.searchParams.set("fields", o.campos);
    const post = !!o.corpo;
    let r: Response;
    try {
      r = await buscar(url.toString(), {
        method: post ? "POST" : "GET",
        headers: {
          authorization: `Bearer ${token}`,
          ...(post ? { "content-type": "application/x-www-form-urlencoded" } : {}),
        },
        body: post ? new URLSearchParams(o.corpo).toString() : undefined,
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      // POST sem resposta pode ter sido aceito: não repete às cegas (evita post duplicado).
      throw new ErroPublicacaoDireta(
        post
          ? "A Meta não confirmou a operação. Confira a conta antes de repetir."
          : "A Meta não respondeu à consulta; nova tentativa em instantes.",
        post ? { incerto: true } : { retomarEm: agora() + 60_000 },
      );
    }
    const texto = (await r.text()).slice(0, 1024 * 1024);
    let j: z.infer<typeof respostaGraph> = {};
    try {
      j = respostaGraph.parse(JSON.parse(texto || "{}"));
    } catch {
      j = {};
    }
    if (!r.ok || j.error) {
      const provedor: ErroProvedor = {
        status: r.status,
        codigo: j.error?.code ?? null,
        subcodigo: j.error?.error_subcode ?? null,
        tipo: j.error?.type ?? null,
        mensagem: (j.error?.message ?? (texto.slice(0, 300) || `HTTP ${r.status}`)).slice(0, 1000),
      };
      const msg = `Meta respondeu HTTP ${r.status}${provedor.codigo != null ? ` (código ${provedor.codigo}${provedor.subcodigo != null ? `/${provedor.subcodigo}` : ""})` : ""}: ${provedor.mensagem}`;
      if (r.status === 429 || provedor.codigo === 4 || provedor.codigo === 32 || provedor.codigo === 613) {
        const seg = Number(r.headers.get("retry-after"));
        throw new ErroPublicacaoDireta(msg, {
          provedor,
          retomarEm: agora() + (Number.isFinite(seg) && seg > 0 ? seg : 900) * 1000,
        });
      }
      if (r.status >= 500)
        throw new ErroPublicacaoDireta(
          msg,
          post ? { provedor, incerto: true } : { provedor, retomarEm: agora() + 60_000 },
        );
      throw new ErroPublicacaoDireta(msg, { provedor });
    }
    return j;
  }
  const exigirId = (v: string | undefined, o: string) => {
    if (!v || !idMeta.safeParse(v).success)
      throw new ErroPublicacaoDireta(`A Meta não devolveu o identificador ${o}.`, { incerto: true });
    return v;
  };

  type Passo = { fase: "conteiner"; conteiner: string } | { fase: "publicado"; idExterno: string; url?: string };

  async function instagram(versao: string, token: string, conta: string, p: PublicacaoDireta): Promise<Passo> {
    let conteiner = p.conteiner;
    if (p.fase === "novo" || !conteiner) {
      if (p.formato === "carrossel") {
        const filhos: string[] = [];
        for (const m of p.midias) {
          const r = await chamar(versao, token, `${conta}/media`, {
            corpo:
              m.tipo === "imagem"
                ? { image_url: m.url, is_carousel_item: "true" }
                : { media_type: "VIDEO", video_url: m.url, is_carousel_item: "true" },
          });
          filhos.push(exigirId(r.id, "do item do carrossel"));
        }
        const r = await chamar(versao, token, `${conta}/media`, {
          corpo: { media_type: "CAROUSEL", children: filhos.join(","), caption: p.legenda },
        });
        conteiner = exigirId(r.id, "do contêiner");
      } else if (p.formato === "reels") {
        const r = await chamar(versao, token, `${conta}/media`, {
          corpo: { media_type: "REELS", video_url: p.midias[0]!.url, caption: p.legenda, share_to_feed: "true" },
        });
        conteiner = exigirId(r.id, "do contêiner");
      } else {
        const r = await chamar(versao, token, `${conta}/media`, {
          corpo: { image_url: p.midias[0]!.url, caption: p.legenda },
        });
        conteiner = exigirId(r.id, "do contêiner");
      }
    }
    const s = await chamar(versao, token, conteiner, { campos: "status_code" });
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED")
      throw new ErroPublicacaoDireta(`O Instagram recusou o processamento da mídia (status ${s.status_code}).`, {
        provedor: {
          status: 200,
          codigo: s.status_code,
          subcodigo: null,
          tipo: null,
          mensagem: `status_code ${s.status_code}`,
        },
      });
    if (s.status_code && s.status_code !== "FINISHED") return { fase: "conteiner", conteiner };
    const pub = await chamar(versao, token, `${conta}/media_publish`, { corpo: { creation_id: conteiner } });
    const idExterno = exigirId(pub.id, "da publicação");
    const m = await chamar(versao, token, idExterno, { campos: "permalink" }).catch(() => null);
    const url = m?.permalink && /^https:\/\/(www\.)?instagram\.com\//.test(m.permalink) ? m.permalink : undefined;
    return { fase: "publicado", idExterno, url };
  }

  async function pagina(versao: string, token: string, paginaId: string, p: PublicacaoDireta): Promise<Passo> {
    let id: string;
    if (p.formato === "imagem") {
      const r = await chamar(versao, token, `${paginaId}/photos`, {
        corpo: { url: p.midias[0]!.url, caption: p.legenda },
      });
      id = exigirId(r.post_id ?? r.id, "da publicação");
    } else if (p.formato === "carrossel") {
      const fotos: string[] = [];
      for (const m of p.midias) {
        const r = await chamar(versao, token, `${paginaId}/photos`, { corpo: { url: m.url, published: "false" } });
        fotos.push(exigirId(r.id, "da foto"));
      }
      const corpo: Record<string, string> = { message: p.legenda };
      fotos.forEach((f, i) => {
        corpo[`attached_media[${i}]`] = JSON.stringify({ media_fbid: f });
      });
      const r = await chamar(versao, token, `${paginaId}/feed`, { corpo });
      id = exigirId(r.id, "da publicação");
    } else {
      const r = await chamar(versao, token, `${paginaId}/feed`, {
        corpo: { message: p.legenda, ...(p.link ? { link: p.link } : {}) },
      });
      id = exigirId(r.id, "da publicação");
    }
    return { fase: "publicado", idExterno: id, url: `https://www.facebook.com/${id}` };
  }

  return { instagram, pagina };
}

// ---------- Serviço ----------

type Caixa = Pick<CaixaAprovacao, "solicitar" | "obter" | "aoDecidir">;
export class ErroServicoRedes extends Error {
  readonly status: number;
  constructor(status: number, m: string) {
    super(m);
    this.status = status;
  }
}

export function criarPublicacaoDireta(c: {
  repo: RepositorioRegistros;
  caixa: Caixa;
  segredo?: string;
  buscar?: typeof fetch;
  agora?: () => number;
}) {
  const cofre = criarCofre(c.segredo, "redes-publicacao-direta");
  const agora = c.agora ?? Date.now;
  const graph = criarGraphMeta(c.buscar ?? fetch, agora);
  const iso = () => new Date(agora()).toISOString();
  const lerConfig = (t: string, e: string) => c.repo.transacao(t, (tx) => tx.obter<ConfigGuardada>(TIPO_CONFIG, e, e));
  const lerPub = (t: string, e: string, id: string) =>
    c.repo.transacao(t, (tx) => tx.obter<PublicacaoDireta>(TIPO_PUBLICACAO, id, e));
  const gravarPub = (t: string, p: PublicacaoDireta) =>
    c.repo.transacao(t, (tx) => tx.salvar(TIPO_PUBLICACAO, p.id, p.empresaId, p));

  // A decisão humana na caixa libera (ou encerra) a publicação. Agente não aprova.
  c.caixa.aoDecidir("publicacao_rede", async (tenant, item, decisao, por, texto) => {
    const { publicacaoId, empresaId } = item.ref;
    if (!publicacaoId || !empresaId) return;
    if (decisao !== "rejeitar" && (por.startsWith("agente:") || por === "moderacao"))
      throw new Error("Publicação nas redes precisa ser aprovada por uma pessoa.");
    const p = await lerPub(tenant, empresaId, publicacaoId);
    if (!p || p.estado !== "aguardando_aprovacao") return;
    Object.assign(p, {
      estado: decisao === "rejeitar" ? "rejeitado" : "aprovado",
      aprovadoPor: decisao === "rejeitar" ? undefined : por,
      legenda: decisao === "editar" && texto ? texto.slice(0, 2200) : p.legenda,
      proximoEm: Date.parse(p.agendadoPara),
      atualizadoEm: iso(),
    });
    await gravarPub(tenant, p);
  });

  const publica = (cfg: ConfigGuardada | null) => ({
    cofre: cofre.disponivel,
    versaoGraph: cfg?.versaoGraph ?? null,
    instagram: cfg?.instagram
      ? { contaId: cfg.instagram.externo, nome: cfg.instagram.nome, tokenGuardado: !!cfg.instagram.tokenCifrado }
      : null,
    facebook: cfg?.facebook
      ? { paginaId: cfg.facebook.externo, nome: cfg.facebook.nome, tokenGuardado: !!cfg.facebook.tokenCifrado }
      : null,
    atualizadoEm: cfg?.atualizadoEm ?? null,
  });

  return {
    async config(t: string, e: string) {
      return publica(await lerConfig(t, e));
    },
    async salvarConfig(t: string, e: string, dados: z.infer<typeof configEntrada>, ator: string) {
      if ((dados.instagram?.token || dados.facebook?.token) && !cofre.disponivel)
        throw new ErroServicoRedes(503, "Cofre indisponível: o serviço está sem o segredo do painel.");
      const salvo = await c.repo.transacao(t, async (tx) => {
        const ant = await tx.obter<ConfigGuardada>(TIPO_CONFIG, e, e);
        const conta = (
          novo: { contaId?: string; paginaId?: string; nome?: string; token?: string } | null | undefined,
          anterior: ContaGuardada | null | undefined,
        ): ContaGuardada | null => {
          if (novo === null) return null;
          if (!novo) return anterior ?? null;
          const externo = (novo.contaId ?? novo.paginaId)!;
          return {
            externo,
            nome: novo.nome || null,
            // Token vazio mantém o guardado, desde que a conta seja a mesma.
            tokenCifrado: novo.token
              ? cofre.cifrar(novo.token)
              : anterior?.externo === externo
                ? anterior.tokenCifrado
                : "",
          };
        };
        const cfg: ConfigGuardada = {
          versaoGraph: dados.versaoGraph,
          instagram: conta(dados.instagram, ant?.instagram),
          facebook: conta(dados.facebook, ant?.facebook),
          autor: ator,
          atualizadoEm: iso(),
        };
        await tx.salvar(TIPO_CONFIG, e, e, cfg);
        await tx.salvar(TIPO_AUDITORIA, randomUUID(), e, { ator, acao: "configurou_contas", em: cfg.atualizadoEm });
        return cfg;
      });
      return publica(salvo);
    },
    async solicitar(t: string, e: string, pedido: z.infer<typeof pedidoEntrada>, ator: string) {
      const cfg = await lerConfig(t, e);
      const conta = cfg?.[pedido.rede];
      if (!cfg || !conta?.tokenCifrado)
        throw new ErroServicoRedes(
          503,
          `Sem token da ${pedido.rede === "instagram" ? "conta do Instagram" : "Página do Facebook"} desta empresa: configure em Integrações antes de publicar.`,
        );
      if (!cofre.disponivel)
        throw new ErroServicoRedes(503, "Cofre indisponível: o serviço está sem o segredo do painel.");
      const agendado = pedido.agendadoPara ? new Date(pedido.agendadoPara) : new Date(agora());
      const p: PublicacaoDireta = {
        id: randomUUID(),
        empresaId: e,
        rede: pedido.rede,
        formato: pedido.formato,
        legenda: pedido.legenda,
        midias: pedido.midias,
        link: pedido.link ?? null,
        agendadoPara: agendado.toISOString(),
        estado: "aguardando_aprovacao",
        caixaItemId: "",
        solicitante: ator,
        fase: "novo",
        proximoEm: agendado.getTime(),
        criadoEm: iso(),
        atualizadoEm: iso(),
      };
      const rotulo = pedido.rede === "instagram" ? "Instagram" : "Página do Facebook";
      const item = await c.caixa.solicitar(t, {
        tipo: "publicacao_rede",
        titulo: `Publicar ${pedido.formato} no ${rotulo}${conta.nome ? ` (${conta.nome})` : ""}`,
        tarefa: "redes.publicacao",
        evidencia: `Pedido de ${ator}; agendado para ${p.agendadoPara}; mídias: ${p.midias.map((m) => m.url).join(", ") || "nenhuma"}${p.link ? `; link: ${p.link}` : ""}`,
        proposta: pedido.legenda,
        solicitante: ator,
        exigeOutraPessoa: false,
        prazoHoras: 72,
        ref: { publicacaoId: p.id, empresaId: e },
      });
      p.caixaItemId = item.id;
      await gravarPub(t, p);
      return p;
    },
    async listar(t: string, e: string) {
      const lista = await c.repo.transacao(t, (tx) => tx.listar<PublicacaoDireta>(TIPO_PUBLICACAO, e));
      return lista
        .filter((p) => p.empresaId === e)
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
        .slice(0, 100);
    },
    /** Processa uma publicação vencida da empresa. Devolve true quando tratou alguma. */
    async processar(t: string, e: string) {
      const p = await c.repo.transacao(t, async (tx) => {
        const lista = await tx.listar<PublicacaoDireta>(TIPO_PUBLICACAO, e);
        for (const x of lista)
          if (x.estado === "publicando" && (x.leaseAte ?? 0) < agora()) {
            Object.assign(x, {
              estado: "incerto",
              erro: "Envio interrompido. Confira a rede antes de pedir outra publicação.",
              leaseAte: undefined,
              atualizadoEm: iso(),
            });
            await tx.salvar(TIPO_PUBLICACAO, x.id, e, x);
          }
        const x = lista
          .filter((x) => x.empresaId === e && ["aprovado", "processando"].includes(x.estado) && x.proximoEm <= agora())
          .sort((a, b) => a.proximoEm - b.proximoEm)[0];
        if (!x) return null;
        Object.assign(x, { estado: "publicando", leaseAte: agora() + 120_000, atualizadoEm: iso() });
        await tx.salvar(TIPO_PUBLICACAO, x.id, e, x);
        return x;
      });
      if (!p) return false;
      const falhar = async (erro: string, extra: Partial<PublicacaoDireta> = {}) => {
        Object.assign(p, { estado: "falhou", erro, leaseAte: undefined, atualizadoEm: iso(), ...extra });
        await gravarPub(t, p);
        return true;
      };
      // Defesa em profundidade: só publica com a decisão humana registrada na caixa, para esta empresa.
      const item = await c.caixa.obter(t, p.caixaItemId);
      if (
        !item ||
        item.tipo !== "publicacao_rede" ||
        !["aprovado", "editado"].includes(item.estado) ||
        item.ref.publicacaoId !== p.id ||
        item.ref.empresaId !== e ||
        !item.decisao?.por ||
        item.decisao.por.startsWith("agente:")
      )
        return falhar("Sem aprovação humana registrada na caixa: nada foi publicado.");
      const cfg = await lerConfig(t, e);
      const conta = cfg?.[p.rede];
      if (!cfg || !conta?.tokenCifrado || !cofre.disponivel)
        return falhar("Sem token da conta desta empresa (ou cofre indisponível): nada foi publicado.");
      try {
        const token = cofre.decifrar(conta.tokenCifrado);
        const passo =
          p.rede === "instagram"
            ? await graph.instagram(cfg.versaoGraph, token, conta.externo, p)
            : await graph.pagina(cfg.versaoGraph, token, conta.externo, p);
        if (passo.fase === "conteiner")
          Object.assign(p, {
            estado: "processando",
            fase: "conteiner",
            conteiner: passo.conteiner,
            proximoEm: agora() + 60_000,
          });
        else
          Object.assign(p, {
            estado: "publicado",
            idExterno: passo.idExterno,
            url: passo.url,
            erro: undefined,
            erroProvedor: undefined,
          });
        Object.assign(p, { leaseAte: undefined, atualizadoEm: iso() });
        await gravarPub(t, p);
      } catch (x) {
        const erro =
          x instanceof ErroPublicacaoDireta
            ? x
            : new ErroPublicacaoDireta("A operação não pôde ser confirmada. Confira a conta antes de repetir.", {
                incerto: true,
              });
        Object.assign(p, {
          estado: erro.retomarEm ? "processando" : erro.incerto ? "incerto" : "falhou",
          proximoEm: erro.retomarEm ?? p.proximoEm,
          erro: erro.message,
          erroProvedor: erro.provedor,
          leaseAte: undefined,
          atualizadoEm: iso(),
        });
        await gravarPub(t, p);
      }
      return true;
    },
  };
}
export type ServicoPublicacaoDireta = ReturnType<typeof criarPublicacaoDireta>;

// ---------- Rotas ----------

export async function registrarPublicacaoDiretaRotas(
  app: FastifyInstance,
  deps: {
    servico: ServicoPublicacaoDireta;
    sessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>;
    /** Empresa da sessão (tenant já fixado na sessão). */
    empresa: (s: Sessao) => Promise<string | null>;
  },
) {
  const base = "/api/redes/publicacao-direta";
  const exigir = async (req: FastifyRequest, reply: FastifyReply) => {
    reply.header("cache-control", "no-store");
    const s = await deps.sessao(req);
    if (!s) {
      reply.status(401).send({ ok: false, erro: "Entre novamente." });
      return null;
    }
    if (!s.permissoes.includes("*") && !s.permissoes.includes(PERMISSAO)) {
      reply.status(403).send({ ok: false, erro: `Permissão necessária: ${PERMISSAO}` });
      return null;
    }
    const empresa = await deps.empresa(s);
    if (!empresa) {
      reply.status(404).send({ ok: false, erro: "Empresa não encontrada." });
      return null;
    }
    return { s, empresa };
  };
  const tratar = (reply: FastifyReply, e: unknown) => {
    if (e instanceof ErroServicoRedes) return reply.status(e.status).send({ ok: false, erro: e.message });
    throw e;
  };

  app.get(`${base}/config`, async (req, reply) => {
    const a = await exigir(req, reply);
    if (!a) return;
    return reply.send({ ok: true, configuracao: await deps.servico.config(a.s.tenantId, a.empresa) });
  });

  app.put(`${base}/config`, { bodyLimit: 16_000 }, async (req, reply) => {
    const a = await exigir(req, reply);
    if (!a) return;
    const corpo = configEntrada.safeParse(req.body);
    if (!corpo.success) return reply.status(400).send({ ok: false, erro: corpo.error.issues[0]?.message });
    try {
      const configuracao = await deps.servico.salvarConfig(a.s.tenantId, a.empresa, corpo.data, a.s.usuarioId);
      return reply.send({ ok: true, configuracao });
    } catch (e) {
      return tratar(reply, e);
    }
  });

  app.get(`${base}/publicacoes`, async (req, reply) => {
    const a = await exigir(req, reply);
    if (!a) return;
    return reply.send({ ok: true, publicacoes: await deps.servico.listar(a.s.tenantId, a.empresa) });
  });

  /** Cria o pedido e o item na caixa de aprovação. Nada vai para a rede aqui. */
  app.post(`${base}/publicacoes`, { bodyLimit: 32_000 }, async (req, reply) => {
    const a = await exigir(req, reply);
    if (!a) return;
    const corpo = pedidoEntrada.safeParse(req.body);
    if (!corpo.success) return reply.status(400).send({ ok: false, erro: corpo.error.issues[0]?.message });
    try {
      const publicacao = await deps.servico.solicitar(a.s.tenantId, a.empresa, corpo.data, a.s.usuarioId);
      return reply.status(202).send({
        ok: true,
        publicacao,
        caixaItemId: publicacao.caixaItemId,
        mensagem: "Pedido enviado para aprovação na caixa do Cérebro e IA. Só é publicado depois de aprovado.",
      });
    } catch (e) {
      return tratar(reply, e);
    }
  });

  /** Processa a próxima publicação aprovada e vencida da empresa (o agendador faz o mesmo sozinho). */
  app.post(`${base}/processar`, async (req, reply) => {
    const a = await exigir(req, reply);
    if (!a) return;
    return reply.send({ ok: true, processado: await deps.servico.processar(a.s.tenantId, a.empresa) });
  });
}
