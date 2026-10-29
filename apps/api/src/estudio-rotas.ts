import { randomUUID } from "node:crypto";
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
} from "./estudio-modelo.ts";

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
    cinemas?: Record<string, ProvedorCinema>;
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
      if (!s.permissoes.includes("*") && !s.permissoes.includes("imobiliaria.imovel.gravar"))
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
    async function projeto(req: FastifyRequest) {
      const ctx = await escopo(req),
        { id } = z.object({ id: z.uuid() }).parse(req.params);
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
    const armazem = () => {
      if (!config.arquivos) throw new ErroEstudio(503, "Armazenamento privado do estúdio ainda não configurado.");
      return config.arquivos;
    };
    rotas.get("/api/estudio/capacidades", async (req) => {
      await escopo(req);
      return {
        armazenamento: !!config.arquivos,
        persistente: config.registros.modo === "postgres",
        higgsfield: !!provedores.higgsfield,
        provedores: [
          { id: "higgsfield", nome: "Higgsfield · Kling 4.0", configurado: !!provedores.higgsfield, cancelavel: true },
          { id: "google_veo", nome: "Google Veo 3.1", configurado: !!provedores.google_veo, cancelavel: false },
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
      return config.registros.transacao(s.tenantId, async (tx) =>
        (await tx.listar<Projeto>(tipoRegistro, alvo.empresaId))
          .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
          .slice(0, 100)
          .map((p) => ({
            id: p.id,
            titulo: p.titulo,
            atualizadoEm: p.atualizadoEm,
            duracao: p.duracao,
            cenas: p.cenas.length,
            revisao: p.revisao,
          })),
      );
    });
    rotas.post("/api/estudio/projetos", { bodyLimit: 50000 }, async (req) => {
      const { s, alvo } = await escopo(req),
        dados = projetoSchema.parse(req.body);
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
    rotas.put("/api/estudio/projetos/:id", { bodyLimit: 120000 }, async (req) => {
      const ctx = await projeto(req),
        dados = projetoSchema.extend({ revisao: z.number().int().positive() }).parse(req.body);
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
          await imagem(
            miniaturaSketchup(bytes),
            " · perspectiva",
            "Miniatura do SketchUp. Não representa uma conversão da geometria 3D; envie perspectivas em alta resolução para o filme final.",
          );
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
        return alterar(ctx, (p) => {
          if (
            p.ativos.length + novos.length > 80 ||
            p.ativos.reduce((n, a) => n + a.tamanho, 0) + novos.reduce((n, v) => n + v.b.length, 0) > 400 * 1024 * 1024
          )
            throw new ErroEstudio(429, "Limite de armazenamento do projeto atingido.");
          p.ativos.push(...novos.map((n) => n.a));
          for (const { a } of novos)
            if (["imagem", "video"].includes(a.tipo) && p.cenas.length < 30)
              p.cenas.push({
                id: randomUUID(),
                ativoId: a.id,
                legenda: "Conheça cada detalhe.",
                movimento: "aproximar",
                enquadramento: p.edicao && p.edicao.padrao !== "livre" ? "preencher" : "inteiro",
                prompt:
                  "Movimento de câmera suave. Preserve a geometria, os materiais, as proporções e a implantação da referência. Não invente cômodos, fachadas, medidas ou características. Sem textos ou logos gerados.",
              });
          p.revisao++;
        });
      });
    });
    rotas.get("/api/estudio/projetos/:id/arquivos/:arquivoId", async (req, reply) => {
      const ctx = await projeto(req),
        { arquivoId } = z.object({ arquivoId: z.uuid() }).parse(req.params);
      const a = ctx.p.ativos.find((a) => a.id === arquivoId);
      const render = ctx.p.render?.estado === "pronto" && ctx.p.render.arquivo === arquivoId;
      if (!a && !render) throw new ErroEstudio(404, "Arquivo não encontrado.");
      reply
        .header("content-type", render ? "video/mp4" : a!.mime)
        .header("content-disposition", `attachment; filename="${render ? "filme.mp4" : "midia"}"`);
      return reply.send(await armazem().ler(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivoId)));
    });
    rotas.get("/api/estudio/projetos/:id/legendas", async (req, reply) => {
      const { p } = await projeto(req);
      return reply
        .type("application/x-subrip; charset=utf-8")
        .header("content-disposition", "attachment; filename=legendas.srt")
        .send(legendasSrt(p));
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
        const todos = await tx.listar<Projeto>(tipoRegistro);
        if (
          todos.some(
            (q) => q.render?.estado === "renderizando" && Date.parse(q.render.iniciadoEm) > Date.now() - 1200000,
          )
        )
          throw new ErroEstudio(409, "Há uma exportação em andamento. Aguarde antes de exportar outra versão.");
        const hoje = (await tx.listar<{ em: number }>("imobiliaria.estudio.render")).filter(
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
        return alterar(ctx, (p) => {
          if (p.render?.id !== renderId) throw new ErroEstudio(409, "Exportação substituída.");
          p.render.estado = "pronto";
          p.render.arquivo = arquivo;
        });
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
            provedor: z.enum(["higgsfield", "google_veo", "google_veo_fast"]).default("higgsfield"),
            confirmoEnvio: z.literal(true),
          })
          .parse(req.body);
      const cinema = provedores[d.provedor];
      if (!cinema) throw new ErroEstudio(503, "Este provedor ainda não foi configurado no servidor.");
      const cena = ctx.p.cenas.find((c) => c.id === d.cenaId),
        a = ctx.p.ativos.find((a) => a.id === cena?.ativoId && a.tipo === "imagem");
      if (!cena || !a) throw new ErroEstudio(400, "Selecione uma cena com imagem.");
      const geracao = {
        id: randomUUID(),
        cenaId: cena.id,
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
          (ctx.p.duracao - 4) / ctx.p.cenas.length,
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
      return alterar(ctx, (p) => {
        const atual = p.geracoes.find((q) => q.id === geracaoId)!;
        if (atual.estado === "completed") return;
        atual.estado = r.estado;
        if (ativo) {
          if (p.ativos.length >= 80 || p.ativos.reduce((n, a) => n + a.tamanho, 0) + ativo.tamanho > 400 * 1024 * 1024)
            throw new ErroEstudio(429, "Projeto sem espaço para esta geração.");
          p.ativos.push(ativo);
          p.revisao++;
        }
      });
    });
  });
}
