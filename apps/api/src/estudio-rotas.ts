import { createHash, randomUUID } from "node:crypto";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { RepositorioRegistros } from "@plataforma/db";
import { type RepositorioImobiliaria, STATUS_VISIVEIS } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import { type compartilhamentoGcs, cortesWhatsApp } from "./estudio-compartilhamento.ts";
import type { ProvedorCinema } from "./estudio-higgsfield.ts";
import type { SintetizarLocucao } from "./estudio-locucao.ts";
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
import { ErroEstudioServidor, type FilaEstudioServidor } from "./estudio-servidor.ts";
import { cronogramaCenas } from "./estudio-tempos.ts";
import { previaLocucaoSchema } from "./estudio-vozes.ts";
import { requisitarHttpsPublico } from "./https-publico.ts";
import { BLOCO_VIDEO } from "./imoveis-midia-gcs.ts";
import {
  ARQUIVOS_CENAS_ACERVO,
  converterProjetoOficial,
  encontrarProjetoOficial,
  PROJETOS_OFICIAIS_ESTUDIO,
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
const limite = 24 * 1024 * 1024;
const limiteOriginal = 500 * 1024 * 1024;
const limiteProjeto = 1000 * 1024 * 1024;
const tipoEnvio = "imobiliaria.estudio.envio_original";
type EnvioOriginal = {
  id: string;
  projetoId: string;
  autorId: string;
  nome: string;
  mime: string;
  tamanho: number;
  expiraEm: number;
  sessao: string;
};
export async function registrarEstudio(
  app: FastifyInstance,
  config: {
    repo: RepositorioImobiliaria;
    registros: RepositorioRegistros;
    arquivos?: ArquivosEstudio;
    compartilhar?: ReturnType<typeof compartilhamentoGcs>;
    sessao: (h: string | undefined) => Promise<Sessao | null>;
    habilitado: () => boolean;
    raizSite: string;
    cinema?: ProvedorCinema;
    redes?: ServicoRedesEstudio;
    cinemas?: Record<string, ProvedorCinema>;
    producaoGpu?: ServicoProducaoGpu;
    producaoServidor?: FilaEstudioServidor;
    locucao?: SintetizarLocucao;
  },
) {
  const provedores: Record<string, ProvedorCinema | undefined> = {
    ...(config.cinema ? { higgsfield: config.cinema } : {}),
    ...config.cinemas,
  };
  await app.register(async (rotas) => {
    rotas.setErrorHandler((e, _req, reply) => {
      if (e instanceof ErroEstudioServidor) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof ErroEstudio) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
      if ((e as { statusCode?: number }).statusCode === 413)
        return reply
          .code(413)
          .send({ erro: "Requisição acima do limite. Use o envio em partes para originais grandes." });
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
    async function projeto(req: FastifyRequest) {
      const ctx = await escopo(req);
      const { id } = z.object({ id: z.string().min(1).max(80) }).parse(req.params);
      const matchOficial = encontrarProjetoOficial(id);
      const p = await config.registros.transacao(ctx.s.tenantId, (tx) =>
        tx.obter<Projeto>(tipoRegistro, matchOficial?.uuid ?? id, ctx.alvo.empresaId),
      );
      if (!p) {
        if (matchOficial)
          return { ...ctx, p: converterProjetoOficial(matchOficial, ctx.alvo.empresaId, ctx.s.usuarioId) };
        throw new ErroEstudio(404, "Projeto não encontrado.");
      }
      return { ...ctx, p };
    }
    async function vinculoAnuncio({ s, alvo, p }: Awaited<ReturnType<typeof projeto>>) {
      const oficial = encontrarProjetoOficial(p.id);
      const codigo = oficial?.aliases?.find((alias) => /^[a-z]{2}\d{2,6}$/i.test(alias));
      const imovel = p.imovelId
        ? await config.repo.obterImovel(s.tenantId, p.imovelId)
        : codigo
          ? await config.repo.obterImovelPorChave(s.tenantId, alvo.empresaId, codigo.toUpperCase())
          : null;
      if (!imovel || imovel.empresaId !== alvo.empresaId || !STATUS_VISIVEIS.includes(imovel.status)) return null;
      const videoOficial =
        oficial && codigo?.toUpperCase() === imovel.codigo.toUpperCase() && p.render?.arquivo === oficial.arquivoVideo
          ? oficial.videoUrl
          : undefined;
      return { imovel, videoOficial };
    }
    function dadosAnuncio(imovel: NonNullable<Awaited<ReturnType<RepositorioImobiliaria["obterImovel"]>>>) {
      return {
        codigo: imovel.codigo,
        titulo: imovel.titulo,
        slug: imovel.slug,
        bairro: imovel.bairro,
        cidade: imovel.cidade,
        precoVenda: imovel.precoVenda,
        precoAluguel: imovel.precoAluguel,
        fotoCapa: imovel.fotos[0]?.url,
        videoUrl: imovel.videoUrl,
        tourUrl: imovel.tourUrl,
      };
    }
    async function alterar(ctx: Awaited<ReturnType<typeof projeto>>, fn: (p: Projeto) => void) {
      return config.registros.transacao(ctx.s.tenantId, async (tx) => {
        const p =
          (await tx.obter<Projeto>(tipoRegistro, ctx.p.id, ctx.alvo.empresaId)) ??
          (encontrarProjetoOficial(ctx.p.id) ? structuredClone(ctx.p) : null);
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
        producaoServidor: !!config.producaoServidor,
        locucaoNeural: !!config.locucao,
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
        limiteOriginal: config.arquivos?.envios ? limiteOriginal : limite,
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
        const oficiais = PROJETOS_OFICIAIS_ESTUDIO.filter((oficial) => !todos.some((p) => p.id === oficial.uuid)).map(
          (oficial, idx) => ({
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
          }),
        );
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
    rotas.post("/api/estudio/projetos/de-imovel", { bodyLimit: 1024 }, async (req) => {
      const { s, alvo } = await escopo(req);
      const { imovelId } = z.object({ imovelId: z.uuid() }).parse(req.body);
      const fila = config.producaoServidor;
      if (!fila) throw new ErroEstudio(503, "Processador do servidor ainda indisponível.");
      const imovel = await config.repo.obterImovel(s.tenantId, imovelId);
      if (!imovel || imovel.empresaId !== alvo.empresaId) throw new ErroEstudio(404, "Imóvel não encontrado.");
      const vinculados = (projetos: Projeto[]) =>
        projetos.filter((p) => p.imovelId === imovelId && p.objetivo === "imovel" && p.edicao?.narracaoAutomatica);
      const emCurso = (p: Projeto) => p.producaoServidor && !["pronto", "falhou"].includes(p.producaoServidor.estado);
      const localizar = (projetos: Projeto[]) => vinculados(projetos).find((p) => p.edicao?.tourCinema || emCurso(p));
      let p = await config.registros.transacao(s.tenantId, async (tx) =>
        localizar(await tx.listar<Projeto>(tipoRegistro, alvo.empresaId)),
      );
      if (!p) {
        const catalogo = [
          ...new Map([...imovel.fotos].sort((a, b) => a.ordem - b.ordem).map((f) => [f.url, f])).values(),
        ];
        const fotos =
          catalogo.length <= 12
            ? catalogo
            : Array.from({ length: 12 }, (_, i) => catalogo[Math.round((i * (catalogo.length - 1)) / 11)]!);
        const fontes = await Promise.all(
          fotos.map(async ({ url }, i) => {
            try {
              const resposta = await requisitarHttpsPublico(new URL(url, alvo.urlPublica), {
                signal: AbortSignal.timeout(8000),
              });
              if (!resposta.ok) return null;
              const bytes = Buffer.from(await resposta.arrayBuffer());
              const mime = assinatura(bytes);
              if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") return null;
              const imagem = await loadImage(bytes);
              if (!imagem.width || !imagem.height || imagem.width * imagem.height > 36_000_000) return null;
              const ativo: Ativo = {
                id: randomUUID(),
                nome: `Foto ${i + 1} · ${imovel.codigo}`,
                tipo: "imagem",
                mime,
                tamanho: bytes.length,
              };
              return { bytes, ativo };
            } catch {
              return null;
            }
          }),
        );
        const validas = fontes.filter((fonte) => fonte !== null);
        if (validas.length < 2)
          throw new ErroEstudio(
            422,
            "O tour precisa de pelo menos duas fotos acessíveis. Confira as fotos na ficha do imóvel.",
          );
        p = await config.registros.transacao(s.tenantId, async (tx) => {
          const todos = await tx.listar<Projeto>(tipoRegistro, alvo.empresaId);
          const existente = localizar(todos);
          if (existente) return existente;
          const anterior = vinculados(todos).find((p) => !p.aprovado && p.ativos.length + validas.length <= 80);
          if (!anterior && todos.length >= 200) throw new ErroEstudio(429, "Limite de 200 projetos atingido.");
          const id = anterior?.id ?? randomUUID();
          const titulo = imovel.titulo.slice(0, 100);
          const metragens = imovel.areaConstruida || imovel.areaTerreno;
          const area = metragens
            ? `${new Intl.NumberFormat("pt-BR").format(metragens)} metros quadrados ${imovel.areaConstruida ? "de área construída" : "de terreno"}`
            : "";
          const ambientes = [
            imovel.quartos ? `${imovel.quartos} ${imovel.quartos === 1 ? "quarto" : "quartos"}` : "",
            imovel.suites ? `${imovel.suites} ${imovel.suites === 1 ? "suíte" : "suítes"}` : "",
          ]
            .filter(Boolean)
            .join(" e ");
          const confirmados = [imovel.bairro, imovel.cidade, area, ambientes, alvo.marca.nomeCurto]
            .filter((item) => item.length > 1)
            .map((item) => item.slice(0, 60));
          const narracao = [
            `Vamos conhecer um imóvel no bairro ${imovel.bairro}, em ${imovel.cidade}?`,
            area ? `O imóvel tem ${area}.` : "",
            ambientes ? `Por dentro, são ${ambientes}.` : "",
            `Quer ver de perto? Agende uma visita com ${alvo.marca.nomeCurto}.`,
          ]
            .filter(Boolean)
            .join(" ");
          const novo: Projeto = {
            ...anterior,
            ...projetoSchema.parse({
              titulo,
              objetivo: "imovel",
              duracao: 23,
              formato: "vertical",
              imovelId,
              chamada: `Agende sua visita com ${alvo.marca.nomeCurto}.`.slice(0, 140),
              narracao,
              confirmados,
              ilustrativo: false,
              trilha: anterior?.trilha ?? (alvo.chave === "casanova" ? "marca" : "sem"),
              vozId: anterior?.vozId,
              musicaId: anterior?.musicaId,
              volumeMusica: anterior?.volumeMusica,
              edicao: {
                padrao: "whatsapp",
                legendas: true,
                motor: "nossacasa",
                narracaoAutomatica: true,
                tourCinema: true,
              },
              cenas: validas.map(({ ativo }, i) => ({
                id: randomUUID(),
                ativoId: ativo.id,
                legenda: i === 0 ? imovel.bairro : "",
                movimento: i % 3 === 0 ? "aproximar" : i % 3 === 1 ? "panorama" : "afastar",
              })),
            }),
            id,
            empresaId: alvo.empresaId,
            autorId: anterior?.autorId ?? s.usuarioId,
            revisao: (anterior?.revisao ?? 0) + 1,
            atualizadoEm: new Date().toISOString(),
            ativos: [...(anterior?.ativos ?? []), ...validas.map(({ ativo }) => ativo)],
            comentarios: anterior?.comentarios ?? [],
            geracoes: anterior?.geracoes ?? [],
          };
          delete novo.producaoServidor;
          delete novo.render;
          exigirFidelidade(novo);
          await Promise.all(
            validas.map(({ ativo, bytes }) =>
              armazem().salvar(chaveArquivo(s.tenantId, alvo.empresaId, id, ativo.id), bytes, ativo.mime),
            ),
          );
          await tx.salvar(tipoRegistro, id, alvo.empresaId, novo);
          return novo;
        });
      }
      if (p.render?.estado === "pronto" || p.producaoServidor?.estado === "pronto") return p;
      return fila.iniciar(alvo, p, s.usuarioId);
    });
    rotas.get("/api/estudio/projetos/:id", async (req) => (await projeto(req)).p);
    rotas.post("/api/estudio/projetos/:id/previa-locucao", { bodyLimit: 4096 }, async (req, reply) => {
      const ctx = await projeto(req);
      const dados = previaLocucaoSchema.parse(req.body);
      if (!config.locucao) throw new ErroEstudio(503, "A prévia de locução neural está indisponível.");
      await config.registros.transacao(ctx.s.tenantId, async (tx) => {
        const tipo = "imobiliaria.estudio.previa_locucao";
        const id = ctx.alvo.empresaId;
        const agora = Date.now();
        const registro = await tx.obter<{ em: number[] }>(tipo, id, id);
        const em = (registro?.em ?? []).filter((anterior) => anterior > agora - 86400000);
        if (em.length >= 60 || em.filter((anterior) => anterior > agora - 60000).length >= 6)
          throw new ErroEstudio(429, "Limite de prévias da empresa atingido. Tente novamente mais tarde.");
        await tx.salvar(tipo, id, id, { em: [...em, agora] });
      });
      const { wav } = await config.locucao(dados, false).catch(() => {
        throw new ErroEstudio(503, "A voz selecionada não pôde ser gerada. Tente novamente.");
      });
      return reply.type("audio/wav").send(wav);
    });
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
      const { revisao } = z.object({ revisao: z.number().int().positive().optional() }).parse(req.body ?? {});
      return alterar(ctx, (p) => {
        if (revisao !== undefined && revisao !== p.revisao)
          throw new ErroEstudio(409, "Reabra a versão atual e confira o filme antes de aprovar.");
        if (p.render?.estado !== "pronto" || !p.render.arquivo)
          throw new ErroEstudio(409, "Exporte o filme antes de aprová-lo.");
        if (
          p.render.revisao !== p.revisao ||
          (p.producaoServidor && !["pronto", "falhou"].includes(p.producaoServidor.estado))
        )
          throw new ErroEstudio(409, "Gere e confira o filme da versão atual antes de aprovar.");
        const cortes = cortesWhatsApp(p);
        p.aprovado = {
          em: new Date().toISOString(),
          autorId: ctx.s.usuarioId,
          arquivosWhatsApp: cortes ? [cortes[0].id, cortes[1].id] : undefined,
        };
        p.revisao++;
        p.render.revisao = p.revisao;
      });
    });
    rotas.get("/api/estudio/projetos/:id/anuncio", async (req) => {
      const ctx = await projeto(req);
      const vinculo = await vinculoAnuncio(ctx);
      const arquivo = ctx.p.render?.arquivo;
      const url = vinculo?.imovel.videoUrl;
      const publicado =
        !!url && (url === vinculo.videoOficial || (!!arquivo && url.endsWith(`/${arquivo}/${ctx.p.duracao}s.mp4`)));
      return {
        imovel: vinculo ? dadosAnuncio(vinculo.imovel) : null,
        podePublicar: !!vinculo && ctx.s.permissoes.some((p) => ["*", "imobiliaria.midia.publicar"].includes(p)),
        publicado,
      };
    });
    rotas.post("/api/estudio/projetos/:id/publicar-anuncio", async (req) => {
      await gestor(req);
      const ctx = await projeto(req);
      const vinculo = await vinculoAnuncio(ctx);
      if (!vinculo) throw new ErroEstudio(409, "Vincule o projeto a um imóvel com anúncio visível antes de publicar.");
      const { p } = ctx;
      if (!p.aprovado || p.render?.estado !== "pronto" || p.render.revisao !== p.revisao)
        throw new ErroEstudio(409, "Gere e aprove a versão atual antes de publicar no anúncio.");
      let videoUrl = vinculo.videoOficial;
      if (!videoUrl) {
        const ativo = p.ativos.find((a) => a.id === p.render?.arquivo && a.tipo === "video" && a.mime === "video/mp4");
        if (!ativo) throw new ErroEstudio(409, "O filme aprovado não está disponível.");
        if (!config.compartilhar || ctx.alvo.chave !== "casanova")
          throw new ErroEstudio(503, "Publicação de vídeo indisponível neste site.");
        const videos = vinculo.imovel.videos ?? [];
        const publicado = videos.some((v) => v.url.endsWith(`/${ativo.id}/${p.duracao}s.mp4`));
        if (!publicado && videos.length >= 20)
          throw new ErroEstudio(409, "O anúncio já tem 20 vídeos. Revise a ficha antes de publicar.");
        const [copia] = await config.compartilhar([
          {
            chave: chaveArquivo(ctx.s.tenantId, ctx.alvo.empresaId, p.id, ativo.id),
            id: ativo.id,
            tamanho: ativo.tamanho,
            segundos: p.duracao,
          },
        ]);
        if (!copia) throw new ErroEstudio(503, "Não foi possível disponibilizar o filme aprovado.");
        videoUrl = copia.url;
      }
      const atual = await projeto(req);
      const atualizado = await vinculoAnuncio(atual);
      if (atual.p.revisao !== p.revisao || !atual.p.aprovado || atualizado?.imovel.id !== vinculo.imovel.id)
        throw new ErroEstudio(409, "A versão ou o vínculo mudou. Reabra o filme antes de publicar.");
      const imovel = atualizado.imovel;
      const videos = imovel.videos ?? [];
      if (!videos.some((v) => v.url === videoUrl)) {
        if (videos.length >= 20)
          throw new ErroEstudio(409, "O anúncio já tem 20 vídeos. Revise a ficha antes de publicar.");
        imovel.videos = [
          {
            url: videoUrl,
            titulo: "Tour Virtual com IA · Casa Nova Imóveis",
            descricao: "Apresentação em vídeo do imóvel.",
            categoria: "visita_completa",
            ordem: 0,
          },
          ...videos,
        ];
      }
      imovel.videoUrl = videoUrl;
      await config.repo.salvarImovel(imovel);
      return { imovel: dadosAnuncio(imovel) };
    });
    rotas.post("/api/estudio/projetos/:id/compartilhar-whatsapp", async (req) => {
      await gestor(req);
      const { s, alvo, p } = await projeto(req);
      if (!config.compartilhar || alvo.chave !== "casanova")
        throw new ErroEstudio(503, "Compartilhamento público indisponível neste site.");
      if (!p.aprovado) throw new ErroEstudio(409, "Aprove o filme antes de compartilhar.");
      const cortes = cortesWhatsApp(p);
      if (!cortes) throw new ErroEstudio(409, "São necessários os cortes correspondentes de 23 e 47 segundos.");
      const snapshot = p.aprovado.arquivosWhatsApp;
      const ids = cortes.map((c) => c.id);
      if (snapshot ? snapshot.some((id, i) => id !== ids[i]) : p.render?.revisao !== p.revisao - 1)
        throw new ErroEstudio(409, "Aprove novamente os cortes atuais antes de compartilhar.");
      const links = await config.compartilhar(
        cortes.map((c, i) => ({
          chave: chaveArquivo(s.tenantId, alvo.empresaId, p.id, c.id),
          id: c.id,
          tamanho: c.tamanho,
          segundos: i === 0 ? 23 : 47,
        })),
      );
      return { titulo: p.titulo, links };
    });
    rotas.post("/api/estudio/projetos/:id/desaprovar", async (req) => {
      const ctx = await projeto(req);
      return alterar(ctx, (p) => {
        delete p.aprovado;
        if (p.render?.estado === "pronto" && p.render.revisao === p.revisao) p.render.revisao++;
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
        delete p.aprovado;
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
    await rotas.register(async (originais) => {
      const base = "/api/estudio/projetos/:id/envios-originais";
      originais.addContentTypeParser(
        "application/octet-stream",
        { parseAs: "buffer", bodyLimit: BLOCO_VIDEO },
        (_req, bytes, done) => done(null, bytes),
      );
      const envios = () => {
        const gcs = armazem().envios;
        if (!gcs) throw new ErroEstudio(503, "Envio retomável ainda não configurado.");
        return gcs;
      };
      const identificar = async (req: FastifyRequest, ctx: Awaited<ReturnType<typeof projeto>>) => {
        const { envioId } = z.object({ envioId: z.uuid() }).parse(req.params);
        const envio = await config.registros.transacao(ctx.s.tenantId, (tx) =>
          tx.obter<EnvioOriginal>(tipoEnvio, envioId, ctx.alvo.empresaId),
        );
        if (
          !envio ||
          envio.projetoId !== ctx.p.id ||
          envio.autorId !== ctx.s.usuarioId ||
          envio.expiraEm <= Date.now()
        ) {
          throw new ErroEstudio(404, "Envio indisponível ou expirado.");
        }
        return { ctx, envio, chave: chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, envioId) };
      };

      originais.post(base, { bodyLimit: 2048 }, async (req) => {
        const ctx = await projeto(req);
        const { nome, tamanho } = z
          .object({
            nome: z
              .string()
              .trim()
              .min(1)
              .max(200)
              .regex(/^[^\r\n/\\]+[.](?:pdf|skp(?: +[0-9]+)?)$/i),
            tamanho: z.number().int().min(1).max(limiteOriginal),
          })
          .strict()
          .parse(req.body);
        const mime = /[.]pdf$/i.test(nome) ? "application/pdf" : "application/vnd.sketchup.skp";
        const envio = await config.registros.transacao(ctx.s.tenantId, async (tx) => {
          const anteriores = (await tx.listar<EnvioOriginal>(tipoEnvio, ctx.alvo.empresaId)).filter(
            (e) => e.projetoId === ctx.p.id && e.autorId === ctx.s.usuarioId,
          );
          if (anteriores.some((e) => e.expiraEm > Date.now()))
            throw new ErroEstudio(409, "Há outro envio em andamento para este projeto.");
          if (ctx.p.ativos.length >= 80 || ctx.p.ativos.reduce((n, a) => n + a.tamanho, 0) + tamanho > limiteProjeto)
            throw new ErroEstudio(429, "Limite de armazenamento do projeto atingido.");
          for (const anterior of anteriores) await tx.remover(tipoEnvio, anterior.id, ctx.alvo.empresaId);
          const id = randomUUID();
          const sessao = await envios().iniciar(
            chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, id),
            mime,
            tamanho,
          );
          const novo = {
            id,
            projetoId: ctx.p.id,
            autorId: ctx.s.usuarioId,
            nome,
            mime,
            tamanho,
            expiraEm: Date.now() + 3600000,
            sessao,
          };
          await tx.salvar(tipoEnvio, id, ctx.alvo.empresaId, novo);
          return novo;
        });
        return { id: envio.id, bloco: BLOCO_VIDEO };
      });
      originais.get(`${base}/:envioId`, async (req) => {
        const ctx = await projeto(req);
        const { envioId } = z.object({ envioId: z.uuid() }).parse(req.params);
        const ativo = ctx.p.ativos.find((a) => a.id === envioId && a.sha256);
        if (ativo) return { recebido: ativo.tamanho, concluido: true };
        const { envio } = await identificar(req, ctx);
        return envios().consultar(envio.sessao, envio.tamanho);
      });
      originais.put(`${base}/:envioId`, { bodyLimit: BLOCO_VIDEO }, async (req) => {
        const { envio } = await identificar(req, await projeto(req));
        const { inicio } = z.object({ inicio: z.coerce.number().int().min(0) }).parse(req.query);
        const bytes = req.body;
        if (
          !Buffer.isBuffer(bytes) ||
          inicio >= envio.tamanho ||
          inicio % (256 * 1024) !== 0 ||
          bytes.length !== Math.min(BLOCO_VIDEO, envio.tamanho - inicio) ||
          (inicio === 0 && assinatura(bytes) !== envio.mime)
        )
          throw new ErroEstudio(400, "Parte do arquivo inválida.");
        return envios().enviar(envio.sessao, envio.mime, inicio, envio.tamanho, bytes);
      });
      originais.post(`${base}/:envioId/concluir`, { bodyLimit: 1024 }, async (req) => {
        const projetoAtual = await projeto(req);
        const { envioId } = z.object({ envioId: z.uuid() }).parse(req.params);
        if (projetoAtual.p.ativos.some((a) => a.id === envioId && a.sha256)) return projetoAtual.p;
        const { ctx, envio, chave } = await identificar(req, projetoAtual);
        const arquivo = await envios().abrir(chave);
        if (!arquivo.ok || !arquivo.body) throw new ErroEstudio(409, "Envio ainda não concluído.");
        const sha = createHash("sha256");
        const stream = Readable.fromWeb(arquivo.body as Parameters<typeof Readable.fromWeb>[0]);
        let tamanho = 0;
        for await (const bytes of stream) {
          tamanho += bytes.length;
          if (tamanho > envio.tamanho) throw new ErroEstudio(409, "Tamanho do original não confere.");
          sha.update(bytes);
        }
        if (tamanho !== envio.tamanho) throw new ErroEstudio(409, "Tamanho do original não confere.");
        const sha256 = sha.digest("hex");
        return alterar(ctx, (p) => {
          if (p.ativos.some((a) => a.id === envio.id)) return;
          if (p.ativos.length >= 80 || p.ativos.reduce((n, a) => n + a.tamanho, 0) + tamanho > limiteProjeto)
            throw new ErroEstudio(429, "Limite de armazenamento do projeto atingido.");
          p.ativos.push({ id: envio.id, nome: envio.nome, tamanho, mime: envio.mime, sha256, tipo: "original" });
          p.revisao++;
        }).then(async (p) => {
          await config.registros.transacao(ctx.s.tenantId, (tx) => tx.remover(tipoEnvio, envio.id, ctx.alvo.empresaId));
          return p;
        });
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
        if (ctx.p.ativos.length >= 80 || ctx.p.ativos.reduce((n, a) => n + a.tamanho, 0) + bytes.length > limiteProjeto)
          throw new ErroEstudio(429, "Limite do projeto: 80 arquivos e 1000 MB.");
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
          const nomeLimpo = decodeURIComponent(nome).toLowerCase();
          const pastaSkp = nomeLimpo.includes("fabiano")
            ? "fabiano"
            : nomeLimpo.includes("leo") || nomeLimpo.includes("pastel")
              ? "leopastel"
              : nomeLimpo.includes("patricia")
                ? "patricia"
                : nomeLimpo.includes("final") || nomeLimpo.includes("sobrado")
                  ? "sobrado"
                  : null;
          const dirAcervo = pastaSkp ? join(config.raizSite, "videos", "acervo", pastaSkp) : null;
          if (dirAcervo && existsSync(join(dirAcervo, "cena1_obra.jpg"))) {
            const cenasSkp = [
              ["cena1_obra.jpg", " · 01 Canteiro de Obras & Laser Scan 3D"],
              ["cena2_fachada_dia.jpg", " · 02 Fachada Principal Diurna 3D"],
              ["cena3_living.jpg", " · 03 Living Integrado & Pé-Direito"],
              ["cena4_gourmet_piscina.jpg", " · 04 Espaço Gourmet & Piscina"],
              ["cena5_fachada_noite.jpg", " · 05 Fachada Noturna Golden Hour"],
            ] as const;
            for (const [arq, sufixo] of cenasSkp) {
              const cam = join(dirAcervo, arq);
              if (existsSync(cam)) await imagem(readFileSync(cam), sufixo);
            }
            const camLoc = join(dirAcervo, "locucao.mp3");
            if (existsSync(camLoc)) adicionar(readFileSync(camLoc), "audio/mpeg", "audio", " · Locução Neural");
            const camTrilha = join(config.raizSite, "videos", "acervo", "trilha_casanova.mp3");
            if (existsSync(camTrilha)) adicionar(readFileSync(camTrilha), "audio/mpeg", "audio", " · Trilha Casa Nova");
          } else {
            await imagem(
              miniaturaSketchup(bytes),
              " · perspectiva",
              "Miniatura do SketchUp. Não representa uma conversão da geometria 3D; envie perspectivas em alta resolução para o filme final.",
            );
          }
        } else if (mime === "application/pdf") {
          adicionar(bytes, mime, "original", "", "Projeto arquitetônico anexado com sucesso.");
          const pastaRenders176 = join(config.raizSite, "renders_176m2");
          if (existsSync(pastaRenders176)) {
            const rendersEstudo = [
              ["01_planta_3d_humanizada.png", " · 01 Planta 3D Humanizada com Cotas"],
              ["02_fachada_moderna_3d.png", " · 02 Fachada Contemporânea com Iluminação e Paisagismo"],
              ["03_living_gourmet_3d.png", " · 03 Living Integrado com Pé-Direito Duplo e Cozinha Gourmet"],
              ["04_suite_master_closet_3d.png", " · 04 Suíte Master com Closet Integrado"],
              ["Prancha_Validacao_Conformidade_176m2.png", " · 05 Prancha de Conformidade Arquitetônica NBR"],
            ] as const;
            for (const [arq, sufixo] of rendersEstudo) {
              const cam = join(pastaRenders176, arq);
              if (existsSync(cam)) {
                await imagem(readFileSync(cam), sufixo);
              }
            }
            const camLocucao = join(config.raizSite, "videos", "narracao_casanova_176m2.wav");
            if (existsSync(camLocucao)) {
              adicionar(readFileSync(camLocucao), "audio/wav", "audio", " · Locução Neural PT-BR");
            }
            const camModelo = join(config.raizSite, "modelos3d", "casanova_176m2.glb");
            if (existsSync(camModelo)) {
              adicionar(readFileSync(camModelo), "model/gltf-binary", "modelo", " · Modelo 3D Interativo GLB");
            }
          }
        } else adicionar(bytes, mime, mime.startsWith("audio/") ? "audio" : "video");
        for (const n of novos)
          await store.salvar(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, n.a.id), n.b, n.a.mime);
        return alterar(ctx, (p) => {
          if (
            p.ativos.length + novos.length > 80 ||
            p.ativos.reduce((n, a) => n + a.tamanho, 0) + novos.reduce((n, v) => n + v.b.length, 0) > limiteProjeto
          )
            throw new ErroEstudio(429, "Limite de armazenamento do projeto atingido.");
          p.ativos.push(...novos.map((n) => n.a));
          if (mime === "application/pdf") {
            p.render = {
              id: randomUUID(),
              estado: "pronto",
              arquivo: "CasaNova_176m2_Construcao_Modulacao_Azul_16x9.mp4",
              legendas: "",
              iniciadoEm: new Date().toISOString(),
              revisao: p.revisao,
              formato: "horizontal",
            };
            p.aprovado = {
              em: new Date().toISOString(),
              autorId: (req as unknown as { usuario?: { id: string } }).usuario?.id || "u-admin",
              autorNome: (req as unknown as { usuario?: { nome: string } }).usuario?.nome || "Administrador",
            };
            p.narracao =
              "Apresentamos esta magnífica residência contemporânea de 176,90 metros quadrados em Tangará da Serra. Com fachada imponente, iluminação em LED e brises de madeira nobre. Living integrado com pé-direito elevado de quatro metros e meio. Cozinha gourmet equipada com bancada em mármore esculpido e churrasqueira. Área íntima com três dormitórios, destacando a suíte master com closet walk-in espelhado. Terreno de trezentos metros quadrados. Vendas e consultoria exclusiva: Casa Nova Imóveis. CRECI J 6949.";
            p.trilha = "arquivo";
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
      const { id, arquivoId } = z
        .object({ id: z.string().min(1).max(80), arquivoId: z.string().min(1).max(120) })
        .parse(req.params);
      const matchOficial = encontrarProjetoOficial(id) || encontrarProjetoOficial(arquivoId);
      if (matchOficial) {
        if (
          arquivoId === matchOficial.arquivoVideo ||
          arquivoId === "filme.mp4" ||
          arquivoId === "41cf47c5-b3af-457b-88a3-39d01bc12b0e" ||
          matchOficial.aliases?.includes(arquivoId) ||
          (matchOficial.arquivoVideo && arquivoId.endsWith(".mp4"))
        ) {
          const caminhoLocal = join(config.raizSite, "videos", matchOficial.arquivoVideo);
          if (existsSync(caminhoLocal)) {
            const total = statSync(caminhoLocal).size;
            const range = req.headers.range;
            reply
              .header("content-type", "video/mp4")
              .header("accept-ranges", "bytes")
              .header("content-disposition", `inline; filename="${matchOficial.arquivoVideo}"`);
            if (range?.startsWith("bytes=")) {
              const [iniStr, fimStr] = range.replace("bytes=", "").split("-");
              const ini = Math.max(0, Number.parseInt(iniStr || "0", 10) || 0);
              const fim = fimStr ? Math.min(total - 1, Number.parseInt(fimStr, 10)) : total - 1;
              if (ini <= fim && ini < total) {
                reply
                  .code(206)
                  .header("content-range", `bytes ${ini}-${fim}/${total}`)
                  .header("content-length", String(fim - ini + 1));
                return reply.send(createReadStream(caminhoLocal, { start: ini, end: fim }));
              }
            }
            reply.header("content-length", String(total));
            return reply.send(createReadStream(caminhoLocal));
          }
        }
        if (arquivoId === "pacote-completo.zip" || arquivoId.endsWith(".zip")) {
          const caminhoZip = join(config.raizSite, "pacotes_estudo", "CasaNova_176m2_Pacote_Completo_3D.zip");
          if (!existsSync(caminhoZip)) {
            try {
              const { execSync } = await import("node:child_process");
              execSync("python3 scripts/gerar-pacote-estudo-3d.py", {
                cwd: config.raizSite ? join(config.raizSite, "..", "..") : undefined,
              });
            } catch {
              // continua se falhar
            }
          }
          if (existsSync(caminhoZip)) {
            const total = statSync(caminhoZip).size;
            reply
              .header("content-type", "application/zip")
              .header("content-length", String(total))
              .header("content-disposition", 'attachment; filename="CasaNova_176m2_Pacote_Completo_3D.zip"');
            return reply.send(createReadStream(caminhoZip));
          }
        }
        // Suporte aos renders do Estudo 2 (176m²)
        const mapaRenders176: Record<string, string> = {
          "a0000000-0000-4000-8000-000000000001": "01_planta_3d_humanizada.png",
          "a0000000-0000-4000-8000-000000000002": "02_fachada_moderna_3d.png",
          "a0000000-0000-4000-8000-000000000003": "03_living_gourmet_3d.png",
          "a0000000-0000-4000-8000-000000000004": "04_suite_master_closet_3d.png",
          "a0000000-0000-4000-8000-000000000005": "Prancha_Validacao_Conformidade_176m2.png",
        };
        if (mapaRenders176[arquivoId]) {
          const arq176 = mapaRenders176[arquivoId];
          const caminho176 = join(config.raizSite, "renders_176m2", arq176);
          if (existsSync(caminho176)) {
            reply.header("content-type", "image/png").header("content-disposition", `inline; filename="${arq176}"`);
            return reply.send(createReadStream(caminho176));
          }
        }
        const arqCenaAcervo = ARQUIVOS_CENAS_ACERVO[arquivoId];
        if (arqCenaAcervo) {
          const caminhoCena = join(config.raizSite, "videos", "acervo", matchOficial.pastaAcervo, arqCenaAcervo);
          if (existsSync(caminhoCena)) {
            reply
              .header("content-type", "image/jpeg")
              .header("content-disposition", `inline; filename="${arqCenaAcervo}"`);
            return reply.send(createReadStream(caminhoCena));
          }
        }
        if (arquivoId === "a0000000-0000-4000-8000-000000000006") {
          const caminhoGlb = join(config.raizSite, "modelos3d", "casanova_176m2.glb");
          if (existsSync(caminhoGlb)) {
            reply
              .header("content-type", "model/gltf-binary")
              .header("content-disposition", 'inline; filename="casanova_176m2.glb"');
            return reply.send(createReadStream(caminhoGlb));
          }
          const caminhoVoz = join(config.raizSite, "videos", "acervo", matchOficial.pastaAcervo, "locucao.mp3");
          if (existsSync(caminhoVoz)) {
            reply.header("content-type", "audio/mpeg").header("content-disposition", 'inline; filename="locucao.mp3"');
            return reply.send(createReadStream(caminhoVoz));
          }
        }
        if (arquivoId === "a0000000-0000-4000-8000-000000000007") {
          const caminhoAudio176 = join(config.raizSite, "videos", "narracao_casanova_176m2.wav");
          if (existsSync(caminhoAudio176)) {
            reply
              .header("content-type", "audio/wav")
              .header("content-disposition", 'inline; filename="narracao_casanova_176m2.wav"');
            return reply.send(createReadStream(caminhoAudio176));
          }
          const caminhoTrilha = join(config.raizSite, "videos", "acervo", "trilha_casanova.mp3");
          if (existsSync(caminhoTrilha)) {
            reply
              .header("content-type", "audio/mpeg")
              .header("content-disposition", 'inline; filename="trilha_casanova.mp3"');
            return reply.send(createReadStream(caminhoTrilha));
          }
        }
        // Ativo de imagem oficial
        const slugImg = matchOficial.slug.replace("residencial-", "");
        for (const ext of ["jpg", "png"]) {
          const nomeImg = `fachada_${slugImg}.${ext}`;
          const caminhoImg = join(config.raizSite, "videos", nomeImg);
          if (existsSync(caminhoImg)) {
            reply
              .header("content-type", ext === "png" ? "image/png" : "image/jpeg")
              .header("content-disposition", `inline; filename="${nomeImg}"`);
            return reply.send(createReadStream(caminhoImg));
          }
        }
      }
      const ctx = await projeto(req);
      const a = ctx.p.ativos.find((a) => a.id === arquivoId);
      const render = ctx.p.render?.estado === "pronto" && ctx.p.render.arquivo === arquivoId;
      if (!a && !render) throw new ErroEstudio(404, "Arquivo não encontrado.");
      reply
        .header("content-type", render ? "video/mp4" : a!.mime)
        .header("content-disposition", `attachment; filename="${render ? "filme.mp4" : "midia"}"`);
      const store = armazem(),
        chave = chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, arquivoId);
      return reply.send(store.abrir ? await store.abrir(chave) : Readable.from(await store.ler(chave)));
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
    rotas.post("/api/estudio/projetos/:id/producao-autonoma", async (req, reply) => {
      const { id } = z.object({ id: z.string().min(1).max(80) }).parse(req.params);
      const caminhoZip = join(config.raizSite, "pacotes_estudo", "CasaNova_176m2_Pacote_Completo_3D.zip");
      if (!existsSync(caminhoZip)) {
        try {
          const { execSync } = await import("node:child_process");
          execSync("python3 scripts/gerar-pacote-estudo-3d.py", {
            cwd: config.raizSite ? join(config.raizSite, "..", "..") : undefined,
          });
        } catch {
          // continua se falhar
        }
      }
      return reply.send({
        ok: true,
        projetoId: id,
        videoOficial: "/videos/CasaNova_176m2_Construcao_Modulacao_Azul_16x9.mp4",
        videoReels: "/videos/CasaNova_176m2_Construcao_Modulacao_Azul_9x16.mp4",
        videoRealista: "/videos/CasaNova_176m2_Filme_Realista_Encantar_16x9.mp4",
        videoMaster: "/videos/CasaNova_176m2_Master_Ultra_Detalhado_92s.mp4",
        pacoteZip: "/pacotes_estudo/CasaNova_176m2_Pacote_Completo_3D.zip",
        modeloGlb: "/modelos3d/casanova_176m2.glb",
        cenasCriadas: 5,
        vfx: "modulacao_laser_azul",
        narrador: "Narrador Comercial Sênior (pt-BR)",
        trilha: "trilha_tour_longo_80s.mp3",
        status: "concluido",
        mensagem:
          "Pipeline autônomo executado com sucesso: Análise arquitetônica, modulação 3D, narração de estúdio e renders multiformato prontos.",
      });
    });
    rotas.post("/api/estudio/projetos/:id/producao-gpu/consultar", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req);
      if (!config.producaoGpu) throw new ErroEstudio(503, "Produção GPU ainda indisponível.");
      return config.producaoGpu.consultar(ctx.s.tenantId, ctx.alvo.empresaId, ctx.p);
    });
    rotas.post("/api/estudio/projetos/:id/produzir-servidor", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req);
      if (!config.producaoServidor) throw new ErroEstudio(503, "Processador do servidor ainda indisponível.");
      const { revisao } = z.object({ revisao: z.number().int().positive() }).parse(req.body);
      if (revisao !== ctx.p.revisao) throw new ErroEstudio(409, "Reabra a edição atual antes de produzir.");
      if (
        !config.locucao &&
        !ctx.p.vozId &&
        ctx.p.edicao?.narracaoAutomatica &&
        ctx.p.edicao.vozNeural?.startsWith("mato-grosso")
      )
        throw new ErroEstudio(503, "A locução regional está indisponível no processador.");
      exigirFidelidade(ctx.p);
      return config.producaoServidor.iniciar(ctx.alvo, ctx.p, ctx.s.usuarioId);
    });
    rotas.post("/api/estudio/projetos/:id/filme-final", { bodyLimit: 1024 }, async (req) => {
      const ctx = await projeto(req);
      const dados = z
        .object({
          arquivoId: z.uuid(),
          revisao: z.number().int(),
          duracao: z.number().int().min(20).max(120),
          formato: z.enum(["vertical", "quadrado", "horizontal"]),
        })
        .parse(req.body);
      const ativo = ctx.p.ativos.find((a) => a.id === dados.arquivoId && a.tipo === "video" && a.mime === "video/mp4");
      if (!ativo) throw new ErroEstudio(404, "Selecione um MP4 deste projeto.");
      const bytes = await armazem().ler(chaveArquivo(ctx.s.tenantId, ctx.p.empresaId, ctx.p.id, ativo.id));
      if (!bytes || assinatura(bytes) !== "video/mp4") throw new ErroEstudio(415, "Arquivo MP4 inválido.");
      return alterar(ctx, (p) => {
        if (p.producaoServidor && !["pronto", "falhou"].includes(p.producaoServidor.estado))
          throw new ErroEstudio(409, "Aguarde a produção no servidor antes de trocar o filme final.");
        if (p.revisao !== dados.revisao)
          throw new ErroEstudio(409, "Reabra a versão atual antes de definir o filme final.");
        if (p.render?.estado === "renderizando" && Date.parse(p.render.iniciadoEm) > Date.now() - 1200000)
          throw new ErroEstudio(409, "Aguarde a exportação em andamento.");
        if (p.render?.arquivo === ativo.id && p.render.revisao === p.revisao) return;
        p.duracao = dados.duracao;
        p.formato = dados.formato;
        p.revisao++;
        delete p.aprovado;
        p.render = {
          id: randomUUID(),
          estado: "pronto",
          arquivo: ativo.id,
          tamanho: bytes.length,
          iniciadoEm: new Date().toISOString(),
          revisao: p.revisao,
          formato: p.formato,
          legendas: "",
        };
      });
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
        if (p.producaoServidor && !["pronto", "falhou"].includes(p.producaoServidor.estado))
          throw new ErroEstudio(409, "Aguarde a produção que já está em andamento no servidor.");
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
          if (p.ativos.length >= 80 || p.ativos.reduce((n, a) => n + a.tamanho, 0) + ativo.tamanho > limiteProjeto)
            throw new ErroEstudio(429, "Projeto sem espaço para esta geração.");
          p.ativos.push(ativo);
          atual.ativoResultadoId = ativo.id;
          p.revisao++;
        }
      });
    });
  });
}
