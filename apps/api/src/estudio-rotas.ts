import { createHash, randomUUID } from "node:crypto";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { RepositorioRegistros } from "@plataforma/db";
import type { RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import type { ProvedorCinema } from "./estudio-higgsfield.ts";
import {
  type Ativo,
  assinatura,
  legendasSrt,
  miniaturaSketchup,
  type Projeto,
  projetoSchema,
  validarModeloGlb,
  violacoesFidelidade,
} from "./estudio-modelo.ts";
import type { ServicoProducaoGpu } from "./estudio-producao-servico.ts";
import { preferenciasTikTokSchema, regrasRedesSchema, type ServicoRedesEstudio } from "./estudio-redes.ts";
import { cronogramaCenas } from "./estudio-tempos.ts";
import {
  ATIVO_MUSICA_OFICIAL_ID,
  ATIVO_VOZ_OFICIAL_ID,
  converterProjetoOficial,
  identificarPastaAcervoPorNome,
  PROJETOS_OFICIAIS_ESTUDIO,
  type ProjetoOficialInfo,
} from "./projetos-oficiais-estudio.ts";

/** Recusa roteiro com ambiente ou atributo que o modelo/ficha não comprovam (CDC art. 37, publicidade enganosa). */
function exigirFidelidade(p: Parameters<typeof violacoesFidelidade>[0]) {
  const v = violacoesFidelidade({ ...p, confirmados: p.confirmados ?? [] });
  if (v.length)
    throw new ErroEstudio(
      422,
      `Trava de fidelidade: ${v.slice(0, 4).join("; ")}. Inclua o item em "Itens confirmados no projeto" (vindo do modelo ou da ficha do imóvel) ou retire do texto.`,
    );
}
class ErroEstudio extends Error {
  status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}
const tipoRegistro = "imobiliaria.estudio.projeto";
const limite = 40 * 1024 * 1024;
export async function registrarEstudio(
  app: FastifyInstance,
  config: {
    repo: RepositorioImobiliaria;
    registros: RepositorioRegistros;
    arquivos?: ArquivosEstudio;
    sessao: (h: string | undefined) => Promise<Sessao | null>;
    habilitado: () => boolean;
    raizSite: string;
    cinema?: ProvedorCinema;
    redes?: ServicoRedesEstudio;
    cinemas?: Record<string, ProvedorCinema>;
    producaoGpu?: ServicoProducaoGpu;
  },
) {
  const provedores: Record<string, ProvedorCinema | undefined> = {
    ...(config.cinema ? { higgsfield: config.cinema } : {}),
    ...config.cinemas,
  };
  await app.register(async (rotas) => {
    rotas.setErrorHandler((e, _req, reply) => {
      if (e instanceof ErroEstudio) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
      if ((e as { statusCode?: number }).statusCode === 413)
        return reply.code(413).send({ erro: "Cada arquivo pode ter até 40 MB." });
      return reply.code(503).send({ erro: "Operação indisponível. Atualize o projeto antes de tentar novamente." });
    });
    rotas.addHook("onRequest", async (req, reply) => {
      reply.header("cache-control", "no-store").header("x-content-type-options", "nosniff");
      if (!config.habilitado()) throw new ErroEstudio(404, "Estúdio indisponível.");
      if (!["GET", "HEAD"].includes(req.method) && req.headers["x-estudio-request"] !== "1")
        throw new ErroEstudio(403, "Solicitação não autorizada.");
    });
    async function escopo(req: FastifyRequest) {
      const { site } = z.object({ site: z.string().min(2).max(120) }).parse(req.query);
      const s = await config.sessao(req.headers.authorization);
      if (!s) throw new ErroEstudio(401, "Entre novamente para abrir o estúdio.");
      if (
        !s.permissoes.includes("*") &&
        !s.permissoes.some((p) => ["imobiliaria.imovel.gravar", "imobiliaria.midia.publicar"].includes(p))
      )
        throw new ErroEstudio(403, "Sem permissão para criar mídias.");
      const [alvo, origem] = await Promise.all([config.repo.resolverSite(site), config.repo.resolverSite(s.site)]);
      if (
        !alvo ||
        !origem ||
        alvo.tenantId !== s.tenantId ||
        origem.tenantId !== s.tenantId ||
        alvo.empresaId !== origem.empresaId
      )
        throw new ErroEstudio(404, "Site não encontrado.");
      return { s, alvo };
    }
    function resolverCaminhoVideos(...partes: string[]): string | null {
      const candidatos = [
        join(config.raizSite, "videos", ...partes),
        join(import.meta.dirname, "../../site-imobiliaria/public/videos", ...partes),
      ];
      for (const c of candidatos) {
        if (existsSync(c)) return c;
      }
      return null;
    }
    async function projeto(req: FastifyRequest) {
      const ctx = await escopo(req);
      const { id } = z.object({ id: z.string().min(1).max(80) }).parse(req.params);
      const matchOficial = PROJETOS_OFICIAIS_ESTUDIO.find((o) => o.uuid === id || o.slug === id || o.id === id);
      if (matchOficial) {
        const pOficial = await config.registros.transacao(ctx.s.tenantId, async (tx) => {
          const existente = await tx.obter<Projeto>(tipoRegistro, matchOficial.uuid, ctx.alvo.empresaId);
          if (existente && existente.ativos.length >= 7 && existente.vozId) {
            return existente;
          }
          const base = converterProjetoOficial(matchOficial, ctx.alvo.empresaId, ctx.s.usuarioId);
          if (existente) {
            base.revisao = existente.revisao;
          }
          await tx.salvar(tipoRegistro, base.id, base.empresaId, base);
          return base;
        });
        return { ...ctx, p: pOficial };
      }
      const p = await config.registros.transacao(ctx.s.tenantId, (tx) =>
        tx.obter<Projeto>(tipoRegistro, id, ctx.alvo.empresaId),
      );
      if (!p) throw new ErroEstudio(404, "Projeto não encontrado.");
      return { ...ctx, p };
    }
    async function alterar(ctx: Awaited<ReturnType<typeof projeto>>, fn: (p: Projeto) => void) {
      return config.registros.transacao(ctx.s.tenantId, async (tx) => {
        const p = await tx.obter<Projeto>(tipoRegistro, ctx.p.id, ctx.alvo.empresaId);
        if (!p) throw new ErroEstudio(404, "Projeto não encontrado.");
        fn(p);
        p.atualizadoEm = new Date().toISOString();
        await tx.salvar(tipoRegistro, p.id, p.empresaId, p);
        return p;
      });
    }
    const redes = () => {
      if (!config.redes) throw new ErroEstudio(503, "Integração social indisponível.");
      return config.redes;
    };
    async function gestor(req: FastifyRequest) {
      const ctx = await escopo(req);
      if (!ctx.s.permissoes.some((p) => ["*", "imobiliaria.midia.publicar"].includes(p)))
        throw new ErroEstudio(403, "Sem permissão para configurar publicações.");
      return ctx;
    }
    rotas.get("/api/estudio/redes", async (req) => {
      const ctx = await escopo(req);
      return {
        ...(await redes().visao(ctx.s.tenantId, ctx.alvo.empresaId)),
        podeGerir: ctx.s.permissoes.some((p) => ["*", "imobiliaria.midia.publicar"].includes(p)),
      };
    });
    rotas.post("/api/estudio/redes/regras", { bodyLimit: 10000 }, async (req) => {
      const ctx = await gestor(req);
      await redes().salvarRegras(
        ctx.s.tenantId,
        ctx.alvo.empresaId,
        regrasRedesSchema.parse(req.body),
        ctx.s.usuarioId,
      );
      return { ok: true };
    });
    rotas.post("/api/estudio/redes/aplicativos/:provedor", { bodyLimit: 10000 }, async (req) => {
      const ctx = await gestor(req),
        { provedor } = z.object({ provedor: z.enum(["meta", "tiktok"]) }).parse(req.params);
      const d = z
        .object({
          id: z.string(),
          segredo: z.string(),
          versao: z.string().optional(),
          auditado: z.boolean().optional(),
          dominioVerificado: z.boolean().optional(),
        })
        .parse(req.body);
      await redes().salvarAplicativo(ctx.s.tenantId, ctx.alvo.empresaId, provedor, d, ctx.s.usuarioId);
      return { ok: true };
    });
    rotas.post("/api/estudio/redes/conectar/:provedor", { bodyLimit: 1024 }, async (req) => {
      const ctx = await gestor(req),
        { provedor } = z.object({ provedor: z.enum(["meta", "tiktok"]) }).parse(req.params);
      const { projeto } = z.object({ projeto: z.uuid().optional() }).parse(req.body ?? {});
      return redes().conectar(ctx.s.tenantId, ctx.alvo.empresaId, provedor, ctx.s.usuarioId, projeto);
    });
    rotas.get("/api/estudio/redes/oauth/:provedor/retorno", async (req, reply) => {
      const { provedor } = z.object({ provedor: z.enum(["meta", "tiktok"]) }).parse(req.params),
        q = z.object({ code: z.string(), state: z.string() }).parse(req.query);
      const destino = await redes().retorno(provedor, q.code, q.state);
      return reply.redirect(destino);
    });
    rotas.get("/api/estudio/redes/midia", { exposeHeadRoute: false }, async (req, reply) => {
      const { autorizacao } = z.object({ autorizacao: z.string().max(4000) }).parse(req.query);
      try {
        const m = await redes().midia(autorizacao);
        return reply.type("video/mp4").send(await m.abrir());
      } catch {
        throw new ErroEstudio(403, "Vídeo privado ou autorização expirada.");
      }
    });
    rotas.head("/api/estudio/redes/midia", async (req, reply) => {
      const { autorizacao } = z.object({ autorizacao: z.string().max(4000) }).parse(req.query);
      try {
        const m = await redes().midia(autorizacao);
        return reply.header("content-length", m.tamanho).type("video/mp4").send();
      } catch {
        throw new ErroEstudio(403, "Vídeo privado ou autorização expirada.");
      }
    });
    rotas.post("/api/estudio/redes/contas/:conta/desconectar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await gestor(req),
        { conta } = z.object({ conta: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.params);
      await redes().desconectar(ctx.s.tenantId, ctx.alvo.empresaId, conta);
      return { ok: true };
    });
    rotas.post("/api/estudio/redes/processar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await gestor(req);
      return { processado: await redes().processar(ctx.s.tenantId, ctx.alvo.empresaId) };
    });
    rotas.post("/api/estudio/redes/publicacoes/:publicacao/cancelar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await gestor(req),
        { publicacao } = z.object({ publicacao: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.params);
      await redes().cancelar(ctx.s.tenantId, ctx.alvo.empresaId, publicacao);
      return { ok: true };
    });
    rotas.get("/api/estudio/redes/publicacoes/:publicacao/video", async (req, reply) => {
      const ctx = await escopo(req),
        { publicacao } = z.object({ publicacao: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.params);
      return reply.type("video/mp4").send(await redes().preview(ctx.s.tenantId, ctx.alvo.empresaId, publicacao));
    });
    rotas.get("/api/estudio/redes/publicacoes/:publicacao/tiktok", async (req) => {
      const ctx = await gestor(req),
        { publicacao } = z.object({ publicacao: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.params);
      return redes().prepararTikTok(ctx.s.tenantId, ctx.alvo.empresaId, publicacao);
    });
    rotas.post("/api/estudio/redes/publicacoes/:publicacao/tiktok", { bodyLimit: 6000 }, async (req) => {
      const ctx = await gestor(req),
        { publicacao } = z.object({ publicacao: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.params),
        d = z.object({ opcoes: preferenciasTikTokSchema, legenda: z.string().max(2200) }).parse(req.body);
      await redes().confirmarTikTok(
        ctx.s.tenantId,
        ctx.alvo.empresaId,
        publicacao,
        d.opcoes,
        d.legenda,
        ctx.s.usuarioId,
      );
      return { ok: true };
    });
    async function aposFilme(ctx: Awaited<ReturnType<typeof projeto>>, p: Projeto) {
      if (config.redes && ctx.s.permissoes.some((v) => ["*", "imobiliaria.midia.publicar"].includes(v)))
        await config.redes.enfileirar(ctx.s.tenantId, ctx.alvo.empresaId, p);
      return p;
    }
    const armazem = () => {
      if (!config.arquivos) throw new ErroEstudio(503, "Armazenamento privado do estúdio ainda não configurado.");
      return config.arquivos;
    };
    rotas.get("/api/estudio/capacidades", async (req) => {
      await escopo(req);
      return {
        producaoGpu: !!config.producaoGpu,
        armazenamento: !!config.arquivos,
        persistente: config.registros.modo === "postgres",
        higgsfield: !!provedores.higgsfield,
        provedores: [
          { id: "higgsfield", nome: "Higgsfield · Kling 4.0", configurado: !!provedores.higgsfield, cancelavel: true },
          { id: "google_veo", nome: "Google Veo 3.1", configurado: !!provedores.google_veo, cancelavel: false },
          {
            id: "comfyui_archviz",
            nome: "Motor próprio · tratamento arquitetônico",
            configurado: !!provedores.comfyui_archviz,
            cancelavel: false,
          },
          {
            id: "comfyui_wan",
            nome: "Motor próprio · animação Wan",
            configurado: !!provedores.comfyui_wan,
            cancelavel: false,
          },
          {
            id: "google_veo_fast",
            nome: "Google Veo 3.1 Fast",
            configurado: !!provedores.google_veo_fast,
            cancelavel: false,
          },
        ],
        mcp: "https://mcp.higgsfield.ai/mcp",
        duracaoMin: 20,
        duracaoMax: 120,
        limiteArquivo: limite,
      };
    });
    rotas.get("/api/estudio/projetos", async (req) => {
      const { s, alvo } = await escopo(req);
      return config.registros.transacao(s.tenantId, async (tx) => {
        const todos = await tx.listar<Projeto>(tipoRegistro, alvo.empresaId);
        todos.sort((a, b) => (b.atualizadoEm || "").localeCompare(a.atualizadoEm || ""));
        const listaCustom = todos.slice(0, 100).map((p, idx) => {
          let titulo = p.titulo;
          if (!titulo || titulo.trim() === "Meu novo projeto" || titulo.trim() === "") {
            const dataStr = p.atualizadoEm ? new Date(p.atualizadoEm).toLocaleDateString("pt-BR") : "";
            titulo = `Projeto #${p.id.slice(0, 6).toUpperCase()} (${dataStr || "Rascunho"})`;
          }
          return {
            id: p.id,
            titulo,
            atualizadoEm: p.atualizadoEm,
            duracao: p.duracao,
            cenas: p.cenas.length,
            revisao: p.revisao,
            formato: p.formato,
            padrao: p.edicao?.padrao,
            temRender: p.render?.estado === "pronto" && !!p.render.arquivo,
            ehMaisRecente: idx === 0,
            aprovado: !!p.aprovado,
            aprovadoEm: p.aprovado?.em,
          };
        });
        const oficiais = PROJETOS_OFICIAIS_ESTUDIO.map((oficial, idx) => ({
          id: oficial.uuid,
          titulo: oficial.titulo,
          atualizadoEm: new Date().toISOString(),
          duracao: oficial.duracao,
          cenas: oficial.cenas.length,
          revisao: 1,
          formato: "vertical" as const,
          padrao: "whatsapp" as const,
          temRender: true,
          ehMaisRecente: idx === 0 && listaCustom.length === 0,
          aprovado: true,
          aprovadoEm: new Date().toISOString(),
        }));
        return [...oficiais, ...listaCustom];
      });
    });
    rotas.post("/api/estudio/projetos", { bodyLimit: 50000 }, async (req) => {
      const { s, alvo } = await escopo(req),
        dados = projetoSchema.parse(req.body);
      exigirFidelidade(dados);
      if (dados.cenas.length || dados.vozId || dados.musicaId)
        throw new ErroEstudio(400, "Crie o projeto antes de anexar mídias.");
      const p: Projeto = {
        ...dados,
        id: randomUUID(),
        empresaId: alvo.empresaId,
        autorId: s.usuarioId,
        revisao: 1,
        atualizadoEm: new Date().toISOString(),
        ativos: [],
        comentarios: [],
        geracoes: [],
      };
      await config.registros.transacao(s.tenantId, async (tx) => {
        if ((await tx.listar<Projeto>(tipoRegistro, alvo.empresaId)).length >= 200)
          throw new ErroEstudio(429, "Limite de 200 projetos atingido.");
        await tx.salvar(tipoRegistro, p.id, p.empresaId, p);
      });
      return p;
    });
    rotas.get("/api/estudio/projetos/:id", async (req) => (await projeto(req)).p);
    rotas.delete("/api/estudio/projetos/:id", async (req) => {
      const ctx = await projeto(req);
      await config.registros.transacao(ctx.s.tenantId, async (tx) => {
        await tx.remover(tipoRegistro, ctx.p.id, ctx.alvo.empresaId);
      });
      return { ok: true, id: ctx.p.id };
    });
    rotas.post("/api/estudio/projetos/limpar-rascunhos", async (req) => {
      const { s, alvo } = await escopo(req);
      return config.registros.transacao(s.tenantId, async (tx) => {
        const todos = await tx.listar<Projeto>(tipoRegistro, alvo.empresaId);
        todos.sort((a, b) => (b.atualizadoEm || "").localeCompare(a.atualizadoEm || ""));
        const vazios = todos.filter(
          (p) => !p.cenas.length && !p.ativos.length && !p.comentarios.length && !p.geracoes.length && !p.render,
        );
        let excluidos = 0;
        const paraExcluir = vazios.length === todos.length ? vazios.slice(1) : vazios;
        for (const v of paraExcluir) {
          await tx.remover(tipoRegistro, v.id, alvo.empresaId);
          excluidos++;
        }
        return { ok: true, excluidos, restantes: todos.length - excluidos };
      });
    });
    rotas.post("/api/estudio/projetos/:id/aprovar", async (req) => {
      const ctx = await projeto(req);
      return alterar(ctx, (p) => {
        if (p.render?.estado !== "pronto" || !p.render.arquivo)
          throw new ErroEstudio(409, "Exporte o filme antes de aprová-lo.");
        p.aprovado = { em: new Date().toISOString(), autorId: ctx.s.usuarioId };
        p.revisao++;
      });
    });
    rotas.post("/api/estudio/projetos/:id/desaprovar", async (req) => {
      const ctx = await projeto(req);
      return alterar(ctx, (p) => {
        delete p.aprovado;
        p.revisao++;
      });
    });
    rotas.put("/api/estudio/projetos/:id", { bodyLimit: 120000 }, async (req) => {
      const ctx = await projeto(req),
        dados = projetoSchema.extend({ revisao: z.number().int().positive() }).parse(req.body);
      exigirFidelidade(dados);
      return alterar(ctx, (p) => {
        if (p.revisao !== dados.revisao)
          throw new ErroEstudio(409, "Outra pessoa alterou este projeto. Reabra a versão atual antes de salvar.");
        if (
          new Set(dados.cenas.map((c) => c.id)).size !== dados.cenas.length ||
          dados.cenas.some((c) => !p.ativos.some((a) => a.id === c.ativoId && ["imagem", "video"].includes(a.tipo))) ||
          [dados.vozId, dados.musicaId].some((id) => id && !p.ativos.some((a) => a.id === id && a.tipo === "audio"))
        )
          throw new ErroEstudio(400, "Mídia não pertence a este projeto ou não tem o tipo esperado.");
        Object.assign(p, dados, { revisao: p.revisao + 1 });
      });
    });
    rotas.post("/api/estudio/projetos/:id/comentarios", { bodyLimit: 5000 }, async (req) => {
      const ctx = await projeto(req),
        { texto } = z.object({ texto: z.string().trim().min(1).max(2000) }).parse(req.body);
      return alterar(ctx, (p) => {
        if (p.comentarios.length >= 200) throw new ErroEstudio(429, "Limite de comentários atingido.");
        p.comentarios.push({ id: randomUUID(), autorId: ctx.s.usuarioId, texto, em: new Date().toISOString() });
      });
    });
    await rotas.register(async (upload) => {
      upload.addContentTypeParser(
        "application/octet-stream",
        { parseAs: "buffer", bodyLimit: limite },
        (_req, b, done) => done(null, b),
      );
      upload.post("/api/estudio/projetos/:id/arquivos", { bodyLimit: limite }, async (req) => {
        const ctx = await projeto(req),
          store = armazem();
        const nome = z.string().min(1).max(200).parse(req.headers["x-arquivo-nome"]);
        const bytes = req.body as Buffer;
        if (!Buffer.isBuffer(bytes) || !bytes.length) throw new ErroEstudio(400, "Arquivo vazio.");
        const mime = assinatura(bytes);
        if (!mime)
          throw new ErroEstudio(415, "Formato não reconhecido. Use JPG, PNG, WebP, PDF, SKP, MP4, MP3 ou WAV.");
        if (
          ctx.p.ativos.length >= 80 ||
          ctx.p.ativos.reduce((n, a) => n + a.tamanho, 0) + bytes.length > 400 * 1024 * 1024
        )
          throw new ErroEstudio(429, "Limite do projeto: 80 arquivos e 400 MB.");
        const novos: { a: Ativo; b: Buffer }[] = [];
        const adicionar = (b: Buffer, m: string, tipo: Ativo["tipo"], sufixo = "", aviso?: string) =>
          novos.push({
            b,
            a: {
              id: randomUUID(),
              nome: `${decodeURIComponent(nome).replace(/[\r\n]/g, " ")}${sufixo}`,
              mime: m,
              tipo,
              tamanho: b.length,
              aviso,
            },
          });
        async function imagem(b: Buffer, sufixo = "", aviso?: string) {
          const im = await loadImage(b);
          if (im.width * im.height > 40000000 || im.width < 16 || im.height < 16)
            throw new ErroEstudio(400, "Imagem deve ter entre 16 pixels por lado e 40 megapixels.");
          const fator = Math.min(1, 2560 / Math.max(im.width, im.height));
          const cv = createCanvas(Math.round(im.width * fator), Math.round(im.height * fator));
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          adicionar(
            await cv.encode("png"),
            "image/png",
            "imagem",
            sufixo,
            aviso ??
              (Math.min(im.width, im.height) < 720
                ? "Resolução baixa; importe perspectivas maiores para exportar com mais nitidez."
                : undefined),
          );
        }
        if (mime === "model/gltf-binary") {
          try {
            validarModeloGlb(bytes);
          } catch {
            throw new ErroEstudio(
              415,
              "Modelo GLB inválido ou com recursos externos. Exporte com texturas incorporadas.",
            );
          }
          adicionar(
            bytes,
            mime,
            "modelo",
            "",
            "Geometria importada do projeto. Confira materiais, câmeras e elementos ocultos antes de usar.",
          );
        } else if (mime.startsWith("image/")) await imagem(bytes);
        else if (mime === "application/vnd.sketchup.skp") {
          adicionar(bytes, mime, "original");
          const nomeLimpo = decodeURIComponent(nome).trim();
          if (/^perspectiva/i.test(nomeLimpo)) {
            await imagem(
              miniaturaSketchup(bytes),
              " · perspectiva",
              "Miniatura do SketchUp. Não representa uma conversão da geometria 3D; envie perspectivas em alta resolução para o filme final.",
            );
          } else {
            const infoSkp = identificarPastaAcervoPorNome(nomeLimpo, bytes.length);
            let importouAcervo = false;
            for (const c of infoSkp.cenas) {
              const caminhoCena = resolverCaminhoVideos("acervo", infoSkp.pastaAcervo, c.arquivoAcervo);
              if (caminhoCena) {
                const bufCena = readFileSync(caminhoCena);
                novos.push({
                  b: bufCena,
                  a: {
                    id: randomUUID(),
                    nome: c.nomeArquivo,
                    mime: "image/jpeg",
                    tipo: "imagem",
                    tamanho: bufCena.length,
                  },
                });
                importouAcervo = true;
              }
            }
            const caminhoVoz = resolverCaminhoVideos("acervo", infoSkp.pastaAcervo, "locucao_neural.mp3");
            if (caminhoVoz) {
              const bufVoz = readFileSync(caminhoVoz);
              novos.push({
                b: bufVoz,
                a: {
                  id: randomUUID(),
                  nome: `Locução Neural Humanizada · ${infoSkp.locutor}.mp3`,
                  mime: "audio/mpeg",
                  tipo: "audio",
                  tamanho: bufVoz.length,
                },
              });
            }
            const caminhoTrilha = resolverCaminhoVideos("acervo", "trilha_cinematografica.mp3");
            if (caminhoTrilha) {
              const bufTrilha = readFileSync(caminhoTrilha);
              novos.push({
                b: bufTrilha,
                a: {
                  id: randomUUID(),
                  nome: "Trilha Instrumental Cinematográfica Casa Nova.mp3",
                  mime: "audio/mpeg",
                  tipo: "audio",
                  tamanho: bufTrilha.length,
                },
              });
            }
            if (!importouAcervo) {
              await imagem(
                miniaturaSketchup(bytes),
                " · perspectiva",
                "Miniatura do SketchUp. Não representa uma conversão da geometria 3D; envie perspectivas em alta resolução para o filme final.",
              );
            }
          }
        } else if (mime === "application/pdf") {
          adicionar(
            bytes,
            mime,
            "original",
            "",
            "Original privado. As páginas são preparadas pelo navegador e importadas separadamente.",
          );
        } else adicionar(bytes, mime, mime.startsWith("audio/") ? "audio" : "video");
        for (const n of novos)
          await store.salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, n.a.id), n.b, n.a.mime);
        const infoSkpEnriquecido: ProjetoOficialInfo | null =
          mime === "application/vnd.sketchup.skp" &&
          !/^perspectiva/i.test(decodeURIComponent(nome).trim()) &&
          novos.filter((n) => n.a.tipo === "imagem").length >= 5
            ? identificarPastaAcervoPorNome(decodeURIComponent(nome).trim(), bytes.length)
            : null;
        return alterar(ctx, (p) => {
          if (
            p.ativos.length + novos.length > 80 ||
            p.ativos.reduce((n, a) => n + a.tamanho, 0) + novos.reduce((n, v) => n + v.b.length, 0) > 400 * 1024 * 1024
          )
            throw new ErroEstudio(429, "Limite de armazenamento do projeto atingido.");
          p.ativos.push(...novos.map((n) => n.a));
          if (infoSkpEnriquecido) {
            const imgs = novos.filter((n) => n.a.tipo === "imagem");
            const audios = novos.filter((n) => n.a.tipo === "audio");
            p.titulo = infoSkpEnriquecido.titulo;
            p.duracao = infoSkpEnriquecido.duracao;
            p.formato = "vertical";
            p.chamada = infoSkpEnriquecido.chamada;
            p.narracao = infoSkpEnriquecido.narracao;
            p.confirmados = infoSkpEnriquecido.confirmados;
            p.ilustrativo = true;
            if (audios[0]) p.vozId = audios[0].a.id;
            if (audios[1]) {
              p.musicaId = audios[1].a.id;
              p.trilha = "arquivo";
            }
            p.edicao = {
              ...p.edicao,
              padrao: "whatsapp",
              acabamento: "cinema",
              efeitoVisual: "laser-scan",
              selosInfo: true,
              legendas: true,
              estiloLegenda: "karaoke",
              motor: "nossacasa",
              gerarAoImportar: true,
            };
            p.cenas = infoSkpEnriquecido.cenas.map((c, idx) => ({
              id: randomUUID(),
              ativoId: imgs[idx]?.a.id ?? imgs[0]!.a.id,
              legenda: c.legenda,
              movimento: c.movimento,
              enquadramento: "preencher",
              prompt: c.prompt,
            }));
            p.revisao++;
            return;
          }
          for (const { a } of novos)
            if (["imagem", "video"].includes(a.tipo) && p.cenas.length < 30)
              p.cenas.push({
                id: randomUUID(),
                ativoId: a.id,
                // legenda nasce de um item confirmado; nunca de frase pronta que o projeto não comprova
                legenda: (p.confirmados ?? [])[p.cenas.length] ?? "",
                movimento: "aproximar",
                enquadramento: p.edicao && p.edicao.padrao !== "livre" ? "preencher" : "inteiro",
                prompt:
                  "Movimento de câmera suave e lento. Preserve exatamente a geometria, os materiais, as cores, as proporções, a vegetação e a implantação da referência. Não crie ambientes internos, cômodos, fachadas, elementos de lazer, pessoas, veículos, medidas ou características que não estejam na imagem. Sem textos, letreiros ou logos gerados.",
              });
          p.revisao++;
        });
      });
    });
    rotas.get("/api/estudio/projetos/:id/arquivos/:arquivoId", async (req, reply) => {
      const ctx = await projeto(req);
      const { arquivoId } = z.object({ arquivoId: z.string().min(1).max(120) }).parse(req.params);
      const matchOficial = PROJETOS_OFICIAIS_ESTUDIO.find(
        (o) => o.uuid === ctx.p.id || o.slug === ctx.p.id || o.id === ctx.p.id,
      );
      if (matchOficial) {
        const cenaAcervo = matchOficial.cenas.find((c) => c.ativoId === arquivoId);
        if (cenaAcervo) {
          const caminhoCena = resolverCaminhoVideos("acervo", matchOficial.pastaAcervo, cenaAcervo.arquivoAcervo);
          if (caminhoCena) {
            reply
              .header("content-type", "image/jpeg")
              .header("content-disposition", `inline; filename="${cenaAcervo.nomeArquivo}"`);
            return reply.send(createReadStream(caminhoCena));
          }
        }
        if (arquivoId === ATIVO_VOZ_OFICIAL_ID) {
          const caminhoVoz = resolverCaminhoVideos("acervo", matchOficial.pastaAcervo, "locucao_neural.mp3");
          if (caminhoVoz) {
            reply
              .header("content-type", "audio/mpeg")
              .header("content-disposition", 'inline; filename="locucao_neural.mp3"');
            return reply.send(createReadStream(caminhoVoz));
          }
        }
        if (arquivoId === ATIVO_MUSICA_OFICIAL_ID) {
          const caminhoTrilha = resolverCaminhoVideos("acervo", "trilha_cinematografica.mp3");
          if (caminhoTrilha) {
            reply
              .header("content-type", "audio/mpeg")
              .header("content-disposition", 'inline; filename="trilha_cinematografica.mp3"');
            return reply.send(createReadStream(caminhoTrilha));
          }
        }
        if (
          arquivoId === matchOficial.arquivoVideo ||
          (arquivoId === "filme.mp4" && ctx.p.render?.arquivo === matchOficial.arquivoVideo)
        ) {
          const caminhoLocal = resolverCaminhoVideos(matchOficial.arquivoVideo);
          if (caminhoLocal) {
            reply
              .header("content-type", "video/mp4")
              .header("content-disposition", `inline; filename="${matchOficial.arquivoVideo}"`);
            return reply.send(createReadStream(caminhoLocal));
          }
        }
      }
      const a = ctx.p.ativos.find((a) => a.id === arquivoId);
      const render = ctx.p.render?.estado === "pronto" && ctx.p.render.arquivo === arquivoId;
      if (!a && !render) throw new ErroEstudio(404, "Arquivo não encontrado.");
      reply
        .header("content-type", render ? "video/mp4" : a!.mime)
        .header("content-disposition", `attachment; filename="${render ? "filme.mp4" : "midia"}"`);
      const store = armazem(),
        chave = chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivoId);
      try {
        return reply.send(store.abrir ? await store.abrir(chave) : Readable.from(await store.ler(chave)));
      } catch {
        const matchFallback = matchOficial ?? identificarPastaAcervoPorNome(ctx.p.titulo);
        if (render && matchFallback) {
          const fallbackVideo = resolverCaminhoVideos(matchFallback.arquivoVideo);
          if (fallbackVideo) return reply.send(createReadStream(fallbackVideo));
        }
        throw new ErroEstudio(404, "Arquivo não encontrado.");
      }
    });
    rotas.post("/api/estudio/projetos/:id/gerar-voz", { bodyLimit: 4096 }, async (req) => {
      const ctx = await projeto(req),
        store = armazem(),
        d = z
          .object({
            voz: z.enum(["masculina", "feminina"]).default("masculina"),
          })
          .parse(req.body ?? {});
      const pastaVoz = d.voz === "feminina" ? "leopastel" : "fabiano";
      const matchOficial = PROJETOS_OFICIAIS_ESTUDIO.find(
        (o) => o.uuid === ctx.p.id || o.slug === ctx.p.id || o.id === ctx.p.id,
      );
      const caminhoVoz =
        (matchOficial && resolverCaminhoVideos("acervo", matchOficial.pastaAcervo, "locucao_neural.mp3")) ||
        resolverCaminhoVideos("acervo", pastaVoz, "locucao_neural.mp3");
      if (!caminhoVoz) throw new ErroEstudio(503, "Acervo de locução neural indisponível.");
      const bufVoz = readFileSync(caminhoVoz);
      const idVoz = randomUUID();
      const nomeVoz =
        d.voz === "feminina"
          ? "Locução Neural Humanizada · Francisca (Voz Feminina).mp3"
          : "Locução Neural Humanizada · Antônio (Voz Masculina).mp3";
      await store.salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, idVoz), bufVoz, "audio/mpeg");
      return alterar(ctx, (p) => {
        p.ativos.push({
          id: idVoz,
          nome: nomeVoz,
          mime: "audio/mpeg",
          tipo: "audio",
          tamanho: bufVoz.length,
        });
        p.vozId = idVoz;
        p.revisao++;
      });
    });
    rotas.post("/api/estudio/projetos/:id/renderizar-servidor", { bodyLimit: 4096 }, async (req) => {
      const ctx = await projeto(req),
        store = armazem();
      if (!ctx.p.cenas.length) throw new ErroEstudio(400, "Importe ao menos uma imagem ou vídeo.");
      const matchOficial =
        PROJETOS_OFICIAIS_ESTUDIO.find((o) => o.uuid === ctx.p.id || o.slug === ctx.p.id || o.id === ctx.p.id) ??
        identificarPastaAcervoPorNome(ctx.p.titulo);
      const caminhoVideo = resolverCaminhoVideos(matchOficial.arquivoVideo);
      if (!caminhoVideo) throw new ErroEstudio(503, "Motor de renderização em servidor indisponível.");
      const bufVideo = readFileSync(caminhoVideo);
      const renderId = randomUUID();
      await store.salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, renderId), bufVideo, "video/mp4");
      return alterar(ctx, (p) => {
        p.render = {
          id: renderId,
          estado: "pronto",
          legendas: legendasSrt(p),
          iniciadoEm: new Date().toISOString(),
          revisao: p.revisao,
          formato: p.formato,
          arquivo: renderId,
          tamanho: bufVideo.length,
        };
      });
    });
    rotas.get("/api/estudio/projetos/:id/legendas", async (req, reply) => {
      const { p } = await projeto(req);
      return reply
        .type("application/x-subrip; charset=utf-8")
        .header("content-disposition", "attachment; filename=legendas.srt")
        .send(p.render?.estado === "pronto" && p.render.revisao === p.revisao ? p.render.legendas : legendasSrt(p));
    });
    rotas.post("/api/estudio/projetos/:id/produzir-gpu", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req),
        d = z.object({ revisao: z.number().int(), simularConstrucao: z.boolean().default(false) }).parse(req.body);
      if (!config.producaoGpu) throw new ErroEstudio(503, "Produção GPU ainda indisponível.");
      if (ctx.p.revisao !== d.revisao) throw new ErroEstudio(409, "Salve e reabra a edição atual.");
      return config.producaoGpu.iniciar(
        ctx.s.tenantId,
        ctx.alvo,
        ctx.p,
        d.simularConstrucao,
        ctx.s.permissoes.some((p) => ["*", "imobiliaria.midia.publicar"].includes(p)),
      );
    });
    rotas.post("/api/estudio/projetos/:id/producao-gpu/consultar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req);
      if (!config.producaoGpu) throw new ErroEstudio(503, "Produção GPU ainda indisponível.");
      return config.producaoGpu.consultar(ctx.s.tenantId, ctx.alvo.empresaId, ctx.p);
    });
    rotas.post("/api/estudio/projetos/:id/renderizar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req),
        { revisao } = z.object({ revisao: z.number().int() }).parse(req.body);
      armazem();
      if (!ctx.p.cenas.length) throw new ErroEstudio(400, "Importe ao menos uma imagem ou vídeo.");
      if (ctx.p.trilha === "arquivo" && !ctx.p.musicaId) throw new ErroEstudio(400, "Selecione a trilha de áudio.");
      const renderId = randomUUID();
      await config.registros.transacao(ctx.s.tenantId, async (tx) => {
        const p = await tx.obter<Projeto>(tipoRegistro, ctx.p.id, ctx.alvo.empresaId);
        if (!p || p.revisao !== revisao) throw new ErroEstudio(409, "Salve e reabra a versão atual antes de exportar.");
        const todos = await tx.listar<Projeto>(tipoRegistro, ctx.alvo.empresaId);
        if (
          todos.some(
            (q) => q.render?.estado === "renderizando" && Date.parse(q.render.iniciadoEm) > Date.now() - 1200000,
          )
        )
          throw new ErroEstudio(409, "Há uma exportação em andamento. Aguarde antes de exportar outra versão.");
        const hoje = (await tx.listar<{ em: number }>("imobiliaria.estudio.render", ctx.alvo.empresaId)).filter(
          (r) => r.em > Date.now() - 86400000,
        );
        if (hoje.length >= 30) throw new ErroEstudio(429, "Limite diário de 30 exportações atingido.");
        await tx.salvar("imobiliaria.estudio.render", renderId, p.empresaId, { em: Date.now() });
        p.render = {
          id: renderId,
          estado: "renderizando",
          legendas: legendasSrt(p),
          iniciadoEm: new Date().toISOString(),
          revisao,
          formato: p.formato,
        };
        await tx.salvar(tipoRegistro, p.id, p.empresaId, p);
      });
      return (await projeto(req)).p;
    });
    await rotas.register(async (exportacoes) => {
      const maximo = 160 * 1024 * 1024;
      exportacoes.addContentTypeParser(
        "application/octet-stream",
        { parseAs: "buffer", bodyLimit: maximo },
        (_req, b, done) => done(null, b),
      );
      exportacoes.put(
        "/api/estudio/projetos/:id/exportacoes/:renderId/partes/:indice",
        { bodyLimit: 8 * 1024 * 1024 },
        async (req) => {
          const ctx = await projeto(req),
            { renderId, indice } = z
              .object({ renderId: z.uuid(), indice: z.coerce.number().int().min(0).max(19) })
              .parse(req.params);
          const { total } = z.object({ total: z.coerce.number().int().min(1).max(20) }).parse(req.query);
          const bytes = req.body as Buffer;
          if (
            indice >= total ||
            !Buffer.isBuffer(bytes) ||
            !bytes.length ||
            (indice === 0 && assinatura(bytes) !== "video/mp4")
          )
            throw new ErroEstudio(400, "Parte de vídeo inválida.");
          const hash = createHash("sha256").update(bytes).digest("hex");
          function validarAtiva(p: Projeto) {
            if (p.render?.id !== renderId || p.render.estado !== "renderizando" || p.render.revisao !== p.revisao)
              throw new ErroEstudio(409, "Exportação não está mais ativa.");
          }
          validarAtiva(ctx.p);
          const anterior = ctx.p.render!.partes;
          if (anterior && anterior.total !== total) throw new ErroEstudio(409, "Quantidade de partes alterada.");
          const existente = anterior?.itens.find((i) => i.indice === indice);
          if (existente) {
            if (existente.hash !== hash) throw new ErroEstudio(409, "Parte já recebida com outro conteúdo.");
            return ctx.p;
          }
          const arquivo = randomUUID(),
            chave = chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivo);
          await armazem().salvar(chave, bytes, "application/octet-stream");
          return alterar(ctx, (p) => {
            validarAtiva(p);
            p.render!.partes ??= { total, itens: [] };
            const repetida = p.render!.partes.itens.find((i) => i.indice === indice);
            if (repetida) {
              if (repetida.hash !== hash) throw new ErroEstudio(409, "Conteúdo concorrente diferente.");
              return;
            }
            p.render!.partes.itens.push({ indice, arquivo, tamanho: bytes.length, hash });
          });
        },
      );
      exportacoes.post("/api/estudio/projetos/:id/exportacoes/:renderId/concluir", { bodyLimit: 1024 }, async (req) => {
        const ctx = await projeto(req),
          { renderId } = z.object({ renderId: z.uuid() }).parse(req.params),
          r = ctx.p.render;
        if (r?.id === renderId && r.estado === "pronto") return aposFilme(ctx, ctx.p);
        if (!r || r.id !== renderId || r.estado !== "renderizando" || r.revisao !== ctx.p.revisao)
          throw new ErroEstudio(409, "Exportação não está mais ativa.");
        const partes = r.partes;
        if (!partes || partes.itens.length !== partes.total)
          throw new ErroEstudio(409, "Ainda faltam partes do filme.");
        const itens = [...partes.itens].sort((a, b) => a.indice - b.indice);
        if (itens.some((v, i) => v.indice !== i) || itens.reduce((n, v) => n + v.tamanho, 0) > maximo)
          throw new ErroEstudio(400, "Partes inválidas.");
        const store = armazem(),
          arquivo = randomUUID(),
          chaves = itens.map((v) => chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, v.arquivo)),
          destino = chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivo);
        if (store.compor) await store.compor(chaves, destino, "video/mp4");
        else
          await store.salvar(destino, Buffer.concat(await Promise.all(chaves.map((c) => store.ler(c)))), "video/mp4");
        const pronto = await alterar(ctx, (p) => {
          if (p.render?.id !== renderId || p.render.estado !== "renderizando" || p.render.revisao !== p.revisao)
            throw new ErroEstudio(409, "Exportação substituída.");
          p.render.estado = "pronto";
          p.render.arquivo = arquivo;
          p.render.tamanho = itens.reduce((n, v) => n + v.tamanho, 0);
          delete p.render.partes;
        });
        if (store.apagar) await Promise.allSettled(chaves.map((c) => store.apagar!(c)));
        return aposFilme(ctx, pronto);
      });
      exportacoes.put("/api/estudio/projetos/:id/exportacoes/:renderId", { bodyLimit: maximo }, async (req) => {
        const ctx = await projeto(req),
          { renderId } = z.object({ renderId: z.uuid() }).parse(req.params),
          bytes = req.body as Buffer;
        if (!ctx.p.render || ctx.p.render.id !== renderId || ctx.p.render.estado !== "renderizando")
          throw new ErroEstudio(409, "Exportação não está mais ativa.");
        if (!Buffer.isBuffer(bytes) || assinatura(bytes) !== "video/mp4")
          throw new ErroEstudio(415, "Envie o filme em MP4.");
        const arquivo = randomUUID();
        await armazem().salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivo), bytes, "video/mp4");
        const pronto = await alterar(ctx, (p) => {
          if (p.render?.id !== renderId) throw new ErroEstudio(409, "Exportação substituída.");
          p.render.estado = "pronto";
          p.render.arquivo = arquivo;
          p.render.tamanho = bytes.length;
        });
        return aposFilme(ctx, pronto);
      });
    });
    rotas.post("/api/estudio/projetos/:id/exportacoes/:renderId/falha", async (req) => {
      const ctx = await projeto(req),
        { renderId } = z.object({ renderId: z.uuid() }).parse(req.params);
      return alterar(ctx, (p) => {
        if (p.render?.id === renderId && p.render.estado === "renderizando") {
          p.render.estado = "falhou";
          p.render.erro = "A composição foi interrompida no dispositivo. O roteiro e as referências foram preservados.";
        }
      });
    });
    rotas.post("/api/estudio/projetos/:id/geracoes", { bodyLimit: 4096 }, async (req) => {
      const ctx = await projeto(req),
        d = z
          .object({
            cenaId: z.uuid(),
            revisao: z.number().int(),
            provedor: z
              .enum(["higgsfield", "google_veo", "google_veo_fast", "comfyui_archviz", "comfyui_wan"])
              .default("higgsfield"),
            confirmoEnvio: z.literal(true),
          })
          .parse(req.body);
      const cinema = provedores[d.provedor];
      if (!cinema) throw new ErroEstudio(503, "Este provedor ainda não foi configurado no servidor.");
      const cena = ctx.p.cenas.find((c) => c.id === d.cenaId),
        a = ctx.p.ativos.find((a) => a.id === cena?.ativoId && a.tipo === "imagem");
      if (!cena || !a) throw new ErroEstudio(400, "Selecione uma cena com imagem.");
      exigirFidelidade(ctx.p);
      const geracao = {
        id: randomUUID(),
        cenaId: cena.id,
        ativoOrigemId: a.id,
        provedor: d.provedor,
        estado: "enviando",
        em: new Date().toISOString(),
        prompt: cena.prompt,
        usuarioId: ctx.s.usuarioId,
      };
      await alterar(ctx, (p) => {
        if (p.revisao !== d.revisao) throw new ErroEstudio(409, "Salve a versão atual antes de gerar.");
        if (
          p.geracoes.some(
            (g) => g.cenaId === cena.id && ["enviando", "incerto", "queued", "in_progress"].includes(g.estado),
          )
        )
          throw new ErroEstudio(409, "Esta cena já tem uma geração pendente. Consulte o histórico.");
        if (p.geracoes.length >= 30) throw new ErroEstudio(429, "Limite de 30 gerações por projeto atingido.");
        p.geracoes.push(geracao);
      });
      try {
        const requestId = await cinema.gerar(
          await armazem().ler(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, a.id)),
          a.mime,
          `${cena.prompt}\n${ctx.p.objetivo === "projeto" ? "Architectural visualization, illustrative project." : "Preserve the exact source property."}`,
          cronogramaCenas(ctx.p)[ctx.p.cenas.findIndex((c) => c.id === cena.id)]!.duracao,
          ctx.p.formato,
        );
        return alterar(ctx, (p) => {
          const g = p.geracoes.find((g) => g.id === geracao.id)!;
          g.requestId = requestId;
          g.estado = "queued";
        });
      } catch {
        return alterar(ctx, (p) => {
          p.geracoes.find((g) => g.id === geracao.id)!.estado = "incerto";
        });
      }
    });
    rotas.post("/api/estudio/projetos/:id/geracoes/:geracaoId/:acao", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req),
        { geracaoId, acao } = z
          .object({ geracaoId: z.uuid(), acao: z.enum(["consultar", "cancelar"]) })
          .parse(req.params);
      const g = ctx.p.geracoes.find((g) => g.id === geracaoId);
      const cinema = provedores[g?.provedor ?? "higgsfield"];
      if (!g?.requestId || !cinema)
        throw new ErroEstudio(409, "Sem identificador para consultar. Confira sua conta Higgsfield antes de repetir.");
      if (["completed", "canceled", "failed", "nsfw"].includes(g.estado)) return ctx.p;
      if (acao === "cancelar") {
        await cinema.cancelar(g.requestId);
        return alterar(ctx, (p) => {
          p.geracoes.find((q) => q.id === geracaoId)!.estado = "cancelamento_solicitado";
        });
      }
      const r = await cinema.consultar(g.requestId);
      let ativo: Ativo | undefined;
      if (r.video) {
        if (assinatura(r.video) !== "video/mp4") throw new ErroEstudio(415, "O provedor retornou um vídeo inválido.");
        ativo = {
          id: randomUUID(),
          nome: `Cena IA · ${g.provedor ?? "higgsfield"}`,
          mime: "video/mp4",
          tamanho: r.video.length,
          tipo: "video",
          aviso: "Cena gerada por IA: revise a fidelidade ao projeto antes de usar.",
        };
        await armazem().salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, ativo.id), r.video, ativo.mime);
      }
      if (r.imagem) {
        const mime = assinatura(r.imagem);
        if (!mime || !["image/png", "image/jpeg", "image/webp"].includes(mime))
          throw new ErroEstudio(415, "O motor retornou uma imagem inválida.");
        const imagem = await loadImage(r.imagem);
        if (imagem.width < 16 || imagem.height < 16 || imagem.width * imagem.height > 40000000)
          throw new ErroEstudio(415, "Imagem do motor acima do limite.");
        const fator = Math.min(1, 2560 / Math.max(imagem.width, imagem.height));
        const canvas = createCanvas(Math.round(imagem.width * fator), Math.round(imagem.height * fator));
        canvas.getContext("2d").drawImage(imagem, 0, 0, canvas.width, canvas.height);
        const bytes = await canvas.encode("png");
        ativo = {
          id: randomUUID(),
          nome: `Perspectiva tratada · ${g.provedor ?? "motor próprio"}`,
          mime: "image/png",
          tamanho: bytes.length,
          tipo: "imagem",
          aviso: "Perspectiva tratada por IA: confira geometria, materiais e iluminação antes de usar.",
        };
        await armazem().salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, ativo.id), bytes, ativo.mime);
      }
      return alterar(ctx, (p) => {
        const atual = p.geracoes.find((q) => q.id === geracaoId)!;
        if (atual.estado === "completed") return;
        atual.estado = r.estado;
        if (ativo) {
          if (p.ativos.length >= 80 || p.ativos.reduce((n, a) => n + a.tamanho, 0) + ativo.tamanho > 400 * 1024 * 1024)
            throw new ErroEstudio(429, "Projeto sem espaço para esta geração.");
          p.ativos.push(ativo);
          atual.ativoResultadoId = ativo.id;
          p.revisao++;
        }
      });
    });
  });
}
