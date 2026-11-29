/**
 * Funções exclusivas da Imobiliária (terceira leva), gravadas no servidor por tenant e empresa:
 * - E3 tour 360° com planta: fotos equirretangulares no armazenamento privado (mesmo padrão do dossiê E1, tipo
 *   conferido pela assinatura do arquivo e proporção 2:1 lida do cabeçalho), planta com a posição de cada
 *   cômodo, pontos de navegação entre cômodos (visualizador Pannellum no site) e contador de visualizações
 *   que entra no funil do imóvel.
 * - E9 relatório de investimento: yield pelo aluguel do acervo da empresa, valorização pelo histórico do próprio
 *   acervo (com n) e comparação com o CDI da série SGS 4389 do BCB (fonte e data, último valor guardado como
 *   cache); relatório versionado com SHA-256, em tela e HTML para imprimir em PDF.
 * - E10 gêmeo digital do bairro: equipamentos públicos do OpenStreetMap (Overpass API) em volta da coordenada do
 *   imóvel, com distâncias calculadas e a consulta gravada com data; categoria sem dado aparece "sem registro".
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { ArmazenamentoDocumentos } from "@plataforma/mod-documentos";
import {
  type Imovel,
  type RepositorioImobiliaria,
  type SiteImobiliaria,
  STATUS_VISIVEIS,
} from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import {
  aluguelReferencia,
  assinaturaConfere,
  type Cdi,
  type ComodoTour,
  consultaOverpass,
  dimensoesImagem,
  type EquipamentoBairro,
  ehEquirretangular,
  FONTE_OSM,
  htmlRelatorioInvestimento,
  type ImovelInvestimento,
  jsonCanonico,
  lerOverpass,
  lerSgs4389,
  type MimeImagem,
  montarRelatorioInvestimento,
  type PontoNavegacao,
  problemasRoteiro,
  type RelatorioInvestimento,
  resumoBairro,
  sha256,
  URL_SGS_4389,
  valorizacaoAcervo,
} from "./imobiliaria-exclusivas-3-regras.ts";

const TIPO = {
  tour: "imob_tour360",
  visualizacoes: "imob_tour360_visualizacoes",
  cdi: "imob_cdi_sgs4389",
  relatorioInvestimento: "imob_investimento_relatorio",
  bairro: "imob_bairro_osm",
};
const LER = "imobiliaria.lead.ler";
const GRAVAR = "imobiliaria.lead.gravar";
const MIMES_IMAGEM = ["image/jpeg", "image/png"] as const;
const LIMITE_FOTO = 12 * 1024 * 1024;
const LIMITE_PLANTA = 5 * 1024 * 1024;
const DIA = 86_400_000;

class ErroHttp extends Error {
  status: number;
  constructor(status: number, m: string) {
    super(m);
    this.status = status;
  }
  get statusCode() {
    return this.status;
  }
}

type Escopo = { tenantId: string; empresaId: string; usuarioId: string; site: string };

interface ArquivoTour {
  id: string;
  nomeArquivo: string;
  mime: MimeImagem;
  bytes: number;
  sha256: string;
  largura: number;
  altura: number;
  chaveArquivo: string;
  enviadoEm: string;
  enviadoPor: string;
}
interface Tour {
  codigo: string;
  planta: ArquivoTour | null;
  fotos: ArquivoTour[];
  comodos: ComodoTour[];
  pontos: PontoNavegacao[];
  comodoInicial: string | null;
  atualizadoEm: string | null;
}
interface VisualizacoesDia {
  codigo: string;
  dia: string;
  total: number;
}

export interface DepsExclusivas3 {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  imobiliaria: RepositorioImobiliaria;
  registros: RepositorioRegistros;
  /** Armazenamento privado (DOCUMENTOS_GCS). Sem ele, o tour responde 503: foto 360° sem arquivo não serve. */
  armazenamento?: ArmazenamentoDocumentos;
  /** HTTP para fontes públicas (BCB SGS e Overpass). Padrão: fetch; nos testes, mockado. */
  requisitar?: typeof fetch;
  /** Endereço do Overpass (OVERPASS_URL); padrão: a instância pública principal. */
  urlOverpass?: string;
  agora?: () => Date;
}

export async function registrarExclusivasImobiliaria3(app: FastifyInstance, deps: DepsExclusivas3) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;

  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, site: s.site };
  };
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message });
      if (e instanceof z.ZodError)
        return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    (req: FastifyRequest, reply: FastifyReply) =>
      tratar(reply, async () => fn(await escopo(req, permissao), req, reply));
  const param = (req: FastifyRequest, nome: string) => String((req.params as Record<string, string>)[nome] ?? "");
  const imovel = async (e: { tenantId: string; empresaId: string }, codigo: string): Promise<Imovel> => {
    const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, codigo);
    if (!i || i.empresaId !== e.empresaId) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
    return i;
  };
  /** Imóvel visível no site da chave (sem sessão): só o que o site já mostra. */
  const imovelPublico = async (chaveSite: string, codigo: string) => {
    const site = await deps.site(chaveSite);
    if (!site) throw new ErroHttp(404, "Tour não encontrado.");
    const i = await deps.imobiliaria.obterImovelPorChave(site.tenantId, site.empresaId, codigo);
    if (!i || i.empresaId !== site.empresaId || !STATUS_VISIVEIS.includes(i.status))
      throw new ErroHttp(404, "Tour não encontrado.");
    return { site, i };
  };
  const exigirArmazenamento = () => {
    if (!deps.armazenamento)
      throw new ErroHttp(
        503,
        "Armazenamento privado não configurado (DOCUMENTOS_GCS): o tour 360° precisa guardar as fotos.",
      );
    return deps.armazenamento;
  };
  const decodificar = (base64: string, limite: number) => {
    const bytes = new Uint8Array(Buffer.from(base64, "base64"));
    if (bytes.length === 0 || bytes.length > limite)
      throw new ErroHttp(413, `Arquivo vazio ou acima de ${Math.round(limite / 1024 / 1024)} MB.`);
    return bytes;
  };
  const nomeArquivo = z
    .string()
    .trim()
    .min(1)
    .max(120)
    .transform((n) => n.replace(/[^\p{L}\p{N} ._-]/gu, "_"));

  // ======================================================================== E3 — tour 360° com planta
  const chaveTour = (empresaId: string, codigo: string) => `${empresaId}:${codigo}`;
  const lerTour = async (e: { tenantId: string; empresaId: string }, codigo: string): Promise<Tour> =>
    (await repo.transacao(e.tenantId, (tx) => tx.obter<Tour>(TIPO.tour, chaveTour(e.empresaId, codigo)))) ?? {
      codigo,
      planta: null,
      fotos: [],
      comodos: [],
      pontos: [],
      comodoInicial: null,
      atualizadoEm: null,
    };
  const salvarTour = (e: Escopo, t: Tour) =>
    repo.transacao(e.tenantId, (tx) =>
      tx.salvar(TIPO.tour, chaveTour(e.empresaId, t.codigo), e.empresaId, {
        ...t,
        atualizadoEm: agora().toISOString(),
      }),
    );
  const semChave = ({ chaveArquivo: _c, ...a }: ArquivoTour) => a;
  const visaoTour = (t: Tour) => ({
    codigo: t.codigo,
    planta: t.planta ? semChave(t.planta) : null,
    fotos: t.fotos.map(semChave),
    comodos: t.comodos,
    pontos: t.pontos,
    comodoInicial: t.comodoInicial,
    atualizadoEm: t.atualizadoEm,
  });
  const lerVisualizacoes = async (tenantId: string, empresaId: string) =>
    repo.transacao(tenantId, (tx) => tx.listar<VisualizacoesDia>(TIPO.visualizacoes, empresaId));
  const somarVisualizacoes = (lista: VisualizacoesDia[], codigo: string, desde?: string) =>
    lista.filter((v) => v.codigo === codigo && (!desde || v.dia >= desde)).reduce((s, v) => s + v.total, 0);

  app.get(
    "/api/imobiliaria/tour360",
    rota(LER, async (e) => {
      const [imoveis, tours, visualizacoes, leads] = await Promise.all([
        deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId),
        repo.transacao(e.tenantId, (tx) => tx.listar<Tour>(TIPO.tour, e.empresaId)),
        lerVisualizacoes(e.tenantId, e.empresaId),
        deps.imobiliaria.listarLeads(e.tenantId, e.empresaId),
      ]);
      const porCodigo = new Map(tours.map((t) => [t.codigo, t]));
      const desde = new Date(agora().getTime() - 30 * DIA).toISOString().slice(0, 10);
      return {
        ok: true,
        armazenamento: deps.armazenamento?.tipo ?? null,
        imoveis: imoveis
          .filter((i) => i.empresaId === e.empresaId)
          .map((i) => {
            const t = porCodigo.get(i.codigo);
            const doImovel = leads.filter((l) => l.imovelCodigo === i.codigo);
            return {
              codigo: i.codigo,
              titulo: i.titulo,
              status: i.status,
              fotos360: t?.fotos.length ?? 0,
              comodos: t?.comodos.length ?? 0,
              temPlanta: !!t?.planta,
              // Funil do imóvel: visualizações do tour no site e o que veio depois (pedidos gravados).
              funil: {
                visualizacoesTour: somarVisualizacoes(visualizacoes, i.codigo),
                visualizacoesTour30d: somarVisualizacoes(visualizacoes, i.codigo, desde),
                pedidos: doImovel.length,
                visitas: doImovel.filter((l) => l.tipo === "visita" || l.visita).length,
                propostas: doImovel.filter((l) => l.tipo === "proposta" || l.proposta).length,
              },
            };
          }),
      };
    }),
  );

  app.get(
    "/api/imobiliaria/tour360/:codigo",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      const t = await lerTour(e, i.codigo);
      const vis = await lerVisualizacoes(e.tenantId, e.empresaId);
      return {
        ok: true,
        armazenamento: deps.armazenamento?.tipo ?? null,
        tour: visaoTour(t),
        visualizacoes: vis
          .filter((v) => v.codigo === i.codigo)
          .sort((a, b) => a.dia.localeCompare(b.dia))
          .map(({ dia, total }) => ({ dia, total })),
      };
    }),
  );

  const corpoArquivo = (limite: number) =>
    z.object({
      nomeArquivo,
      mime: z.enum(MIMES_IMAGEM),
      arquivoBase64: z
        .string()
        .min(8)
        .max(Math.ceil((limite * 4) / 3) + 8),
    });

  /** Recebe a imagem, confere assinatura e dimensões e grava no armazenamento privado. */
  const receberImagem = async (
    e: Escopo,
    b: { nomeArquivo: string; mime: MimeImagem; arquivoBase64: string },
    limite: number,
    exigirEquirretangular: boolean,
  ): Promise<ArquivoTour> => {
    const armazenamento = exigirArmazenamento();
    const bytes = decodificar(b.arquivoBase64, limite);
    if (!assinaturaConfere(bytes, b.mime))
      throw new ErroHttp(415, "O conteúdo do arquivo não corresponde ao tipo informado.");
    const d = dimensoesImagem(bytes, b.mime);
    if (!d) throw new ErroHttp(415, "Não foi possível ler as dimensões da imagem.");
    if (exigirEquirretangular && !ehEquirretangular(d))
      throw new ErroHttp(
        422,
        `A foto não é equirretangular (360° x 180°): precisa ter largura igual a 2 vezes a altura e pelo menos 2000 px de largura (recebida ${d.largura} x ${d.altura}).`,
      );
    const id = randomUUID();
    const chaveArquivo = `${e.empresaId}/tour360-${id}`;
    await armazenamento.gravar(chaveArquivo, bytes, b.mime);
    return {
      id,
      nomeArquivo: b.nomeArquivo,
      mime: b.mime,
      bytes: bytes.length,
      sha256: sha256(bytes),
      largura: d.largura,
      altura: d.altura,
      chaveArquivo,
      enviadoEm: agora().toISOString(),
      enviadoPor: e.usuarioId,
    };
  };

  app.post(
    "/api/imobiliaria/tour360/:codigo/fotos",
    rota(GRAVAR, async (e, req, reply) => {
      const b = corpoArquivo(LIMITE_FOTO)
        .extend({ comodo: z.string().trim().min(2).max(60).optional() })
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const t = await lerTour(e, i.codigo);
      if (t.fotos.length >= 40) throw new ErroHttp(409, "Limite de 40 fotos 360° por imóvel.");
      const foto = await receberImagem(e, b, LIMITE_FOTO, true);
      t.fotos.push(foto);
      if (b.comodo) {
        const comodo: ComodoTour = { id: randomUUID(), nome: b.comodo, fotoId: foto.id, x: null, y: null };
        t.comodos.push(comodo);
        t.comodoInicial ??= comodo.id;
      }
      await salvarTour(e, t);
      return reply.code(201).send({ ok: true, foto: semChave(foto), tour: visaoTour(await lerTour(e, i.codigo)) });
    }),
  );

  app.post(
    "/api/imobiliaria/tour360/:codigo/planta",
    rota(GRAVAR, async (e, req, reply) => {
      const b = corpoArquivo(LIMITE_PLANTA).parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const t = await lerTour(e, i.codigo);
      t.planta = await receberImagem(e, b, LIMITE_PLANTA, false);
      await salvarTour(e, t);
      return reply.code(201).send({ ok: true, tour: visaoTour(await lerTour(e, i.codigo)) });
    }),
  );

  app.put(
    "/api/imobiliaria/tour360/:codigo/roteiro",
    rota(GRAVAR, async (e, req) => {
      const fracao = z.number().min(0).max(1).nullable();
      const b = z
        .object({
          comodos: z
            .array(
              z.object({
                id: z.string().trim().min(1).max(60),
                nome: z.string().trim().min(2).max(60),
                fotoId: z.string().max(60).nullable(),
                x: fracao,
                y: fracao,
              }),
            )
            .max(40),
          pontos: z
            .array(
              z.object({
                de: z.string().max(60),
                para: z.string().max(60),
                yaw: z.number().min(-180).max(180),
                pitch: z.number().min(-90).max(90),
              }),
            )
            .max(200),
          comodoInicial: z.string().max(60).nullable(),
        })
        .strict()
        .parse(req.body);
      const i = await imovel(e, param(req, "codigo"));
      const t = await lerTour(e, i.codigo);
      const problemas = problemasRoteiro(b.comodos, b.pontos, new Set(t.fotos.map((f) => f.id)), b.comodoInicial);
      if (problemas.length) throw new ErroHttp(400, problemas.join(" "));
      if (b.comodos.some((c) => c.x !== null) && !t.planta)
        throw new ErroHttp(409, "Envie a planta antes de posicionar os cômodos sobre ela.");
      t.comodos = b.comodos;
      t.pontos = b.pontos;
      t.comodoInicial = b.comodoInicial ?? b.comodos[0]?.id ?? null;
      await salvarTour(e, t);
      return { ok: true, tour: visaoTour(await lerTour(e, i.codigo)) };
    }),
  );

  const enviarArquivo = async (reply: FastifyReply, a: ArquivoTour, cache: string) => {
    const conteudo = await exigirArmazenamento().ler(a.chaveArquivo);
    if (!conteudo) throw new ErroHttp(404, "Arquivo não encontrado no armazenamento.");
    return reply
      .header("content-type", a.mime)
      .header("x-content-type-options", "nosniff")
      .header("cache-control", cache)
      .send(Buffer.from(conteudo));
  };
  const arquivoDoTour = (t: Tour, id: string) => {
    const a = t.planta?.id === id ? t.planta : t.fotos.find((f) => f.id === id);
    if (!a) throw new ErroHttp(404, "Arquivo não encontrado.");
    return a;
  };

  app.get(
    "/api/imobiliaria/tour360/:codigo/arquivos/:id",
    rota(LER, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      return enviarArquivo(reply, arquivoDoTour(await lerTour(e, i.codigo), param(req, "id")), "private, no-store");
    }),
  );

  // Público: o site mostra o tour de imóvel visível; o arquivo sai pela API (o bucket continua privado).
  const chaveSite = (req: FastifyRequest) => String((req.query as { site?: string }).site ?? "casanova");
  app.get("/api/publico/tour360/:codigo", (req, reply) =>
    tratar(reply, async () => {
      const { site, i } = await imovelPublico(chaveSite(req), param(req, "codigo"));
      const t = await lerTour(site, i.codigo);
      const comFoto = t.comodos.filter((c) => c.fotoId);
      if (!comFoto.length) throw new ErroHttp(404, "Este imóvel ainda não tem tour 360°.");
      const ids = new Set(comFoto.map((c) => c.id));
      return {
        ok: true,
        tour: {
          codigo: i.codigo,
          titulo: i.titulo,
          planta: t.planta ? { id: t.planta.id, largura: t.planta.largura, altura: t.planta.altura } : null,
          comodos: comFoto,
          pontos: t.pontos.filter((p) => ids.has(p.de) && ids.has(p.para)),
          comodoInicial: t.comodoInicial && ids.has(t.comodoInicial) ? t.comodoInicial : comFoto[0]!.id,
        },
      };
    }),
  );
  app.get("/api/publico/tour360/:codigo/arquivos/:id", (req, reply) =>
    tratar(reply, async () => {
      const { site, i } = await imovelPublico(chaveSite(req), param(req, "codigo"));
      return enviarArquivo(
        reply,
        arquivoDoTour(await lerTour(site, i.codigo), param(req, "id")),
        "public, max-age=3600",
      );
    }),
  );
  /** Uma abertura do tour no site: soma no dia (sem dado pessoal, sem IP). */
  app.post("/api/publico/tour360/:codigo/visualizacao", (req, reply) =>
    tratar(reply, async () => {
      const { site, i } = await imovelPublico(chaveSite(req), param(req, "codigo"));
      const t = await lerTour(site, i.codigo);
      if (!t.comodos.some((c) => c.fotoId)) throw new ErroHttp(404, "Este imóvel ainda não tem tour 360°.");
      const dia = agora().toISOString().slice(0, 10);
      const chave = `${site.empresaId}:${i.codigo}:${dia}`;
      await repo.transacao(site.tenantId, async (tx) => {
        const atual = await tx.obter<VisualizacoesDia>(TIPO.visualizacoes, chave);
        await tx.salvar(TIPO.visualizacoes, chave, site.empresaId, {
          codigo: i.codigo,
          dia,
          total: (atual?.total ?? 0) + 1,
        });
      });
      return reply.code(204).send();
    }),
  );

  // ======================================================================== E9 — relatório de investimento
  const requisitar = deps.requisitar ?? fetch;
  const dataEntrada = (i: Imovel) => {
    const original = i.dataCaptacaoOriginal ? new Date(i.dataCaptacaoOriginal) : null;
    const d = original && !Number.isNaN(original.getTime()) ? original : new Date(i.criadoEm);
    return d.toISOString().slice(0, 10);
  };
  const paraInvestimento = (i: Imovel): ImovelInvestimento => ({
    codigo: i.codigo,
    tipo: i.tipo,
    bairro: i.bairro,
    cidade: i.cidade,
    areaConstruida: i.areaConstruida,
    precoVenda: i.precoVenda,
    precoAluguel: i.precoAluguel,
    entrada: dataEntrada(i),
  });
  /** CDI do dia: consulta o BCB uma vez por dia por empresa; falha na consulta usa o último valor guardado. */
  const cdiAtual = async (e: Escopo): Promise<{ cdi: RelatorioInvestimento["cdi"]; aviso: string | null }> => {
    const chave = `${e.empresaId}:4389`;
    const cache = await repo.transacao(e.tenantId, (tx) => tx.obter<Cdi>(TIPO.cdi, chave));
    const hoje = agora().toISOString().slice(0, 10);
    if (cache && cache.consultadoEm.slice(0, 10) === hoje) return { cdi: { ...cache, origem: "cache" }, aviso: null };
    try {
      const r = await requisitar(URL_SGS_4389, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const lido = lerSgs4389(await r.json(), agora().toISOString());
      if (!lido) throw new Error("formato inesperado");
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.cdi, chave, e.empresaId, lido));
      return { cdi: { ...lido, origem: "consulta" }, aviso: null };
    } catch (erro) {
      const motivo = `BCB SGS 4389 indisponível (${(erro as Error).message})`;
      return cache
        ? { cdi: { ...cache, origem: "cache" }, aviso: `${motivo}: usado o último valor consultado.` }
        : { cdi: null, aviso: motivo };
    }
  };
  const relatorioDe = async (e: Escopo, codigo: string) => {
    const i = await imovel(e, codigo);
    if (!i.precoVenda || i.precoVenda <= 0)
      throw new ErroHttp(
        422,
        "Imóvel sem preço de venda: o relatório de investimento compara aluguel e valorização com o preço.",
      );
    const acervo = (await deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId))
      .filter((x) => x.empresaId === e.empresaId)
      .map(paraInvestimento);
    const alvo = paraInvestimento(i);
    const { cdi, aviso } = await cdiAtual(e);
    return montarRelatorioInvestimento({
      imovel: {
        codigo: i.codigo,
        titulo: i.titulo,
        bairro: i.bairro,
        cidade: i.cidade,
        precoVenda: i.precoVenda,
        areaConstruida: i.areaConstruida ?? null,
      },
      aluguel: aluguelReferencia(alvo, acervo),
      valorizacao: valorizacaoAcervo(alvo, acervo),
      cdi,
      avisoCdi: aviso,
    });
  };

  app.get(
    "/api/imobiliaria/investimento/:codigo",
    rota(LER, async (e, req) => {
      const relatorio = await relatorioDe(e, param(req, "codigo"));
      const versoes = (
        await repo.transacao(e.tenantId, (tx) =>
          tx.listar<{ codigo: string; versao: number; sha256: string; geradoEm: string }>(
            TIPO.relatorioInvestimento,
            e.empresaId,
          ),
        )
      )
        .filter((r) => r.codigo === relatorio.imovel.codigo)
        .map(({ versao, sha256: h, geradoEm }) => ({ versao, sha256: h, geradoEm }))
        .sort((a, b) => b.versao - a.versao);
      return { ok: true, relatorio, versoes };
    }),
  );

  app.post(
    "/api/imobiliaria/investimento/:codigo/relatorio",
    rota(GRAVAR, async (e, req, reply) => {
      const relatorio = await relatorioDe(e, param(req, "codigo"));
      const codigo = relatorio.imovel.codigo;
      const anteriores = (
        await repo.transacao(e.tenantId, (tx) =>
          tx.listar<{ codigo: string; versao: number }>(TIPO.relatorioInvestimento, e.empresaId),
        )
      ).filter((r) => r.codigo === codigo);
      const versao = Math.max(0, ...anteriores.map((r) => r.versao)) + 1;
      const hash = sha256(jsonCanonico(relatorio));
      const geradoEm = agora().toISOString();
      const html = htmlRelatorioInvestimento(relatorio, hash, geradoEm, versao);
      const registro = { codigo, versao, sha256: hash, geradoEm, geradoPor: e.usuarioId, relatorio, html };
      await repo.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO.relatorioInvestimento, `${e.empresaId}:${codigo}:${versao}`, e.empresaId, registro),
      );
      return reply.code(201).send({ ok: true, versao, sha256: hash, geradoEm, html });
    }),
  );

  app.get(
    "/api/imobiliaria/investimento/:codigo/relatorios/:versao",
    rota(LER, async (e, req, reply) => {
      const i = await imovel(e, param(req, "codigo"));
      const versao = Number(param(req, "versao"));
      if (!Number.isInteger(versao) || versao < 1) throw new ErroHttp(400, "Versão inválida.");
      const r = await repo.transacao(e.tenantId, (tx) =>
        tx.obter<{ html: string }>(TIPO.relatorioInvestimento, `${e.empresaId}:${i.codigo}:${versao}`),
      );
      if (!r) throw new ErroHttp(404, "Versão do relatório não encontrada.");
      return reply
        .header("content-type", "text/html; charset=utf-8")
        .header("cache-control", "private, no-store")
        .send(r.html);
    }),
  );

  // ======================================================================== E10 — gêmeo digital do bairro
  interface ConsultaBairro {
    codigo: string;
    lat: number;
    lon: number;
    raioM: number;
    consultadoEm: string;
    fonte: string;
    equipamentos: EquipamentoBairro[];
  }
  const chaveBairro = (e: Escopo, codigo: string) => `${e.empresaId}:${codigo}`;
  const coordenada = (i: Imovel) => {
    if (typeof i.latitude !== "number" || typeof i.longitude !== "number")
      throw new ErroHttp(
        422,
        "Imóvel sem coordenada (latitude e longitude): cadastre o ponto no mapa antes de consultar o bairro.",
      );
    return { lat: i.latitude, lon: i.longitude };
  };
  const visaoBairro = (i: Imovel, c: ConsultaBairro | null) => {
    if (!c)
      return {
        codigo: i.codigo,
        consultado: false,
        mensagem: "Sem registro: o bairro deste imóvel ainda não foi consultado no OpenStreetMap.",
        categorias: null,
      };
    const desatualizado = c.lat !== i.latitude || c.lon !== i.longitude;
    return {
      codigo: i.codigo,
      consultado: true,
      consultadoEm: c.consultadoEm,
      fonte: c.fonte,
      raioM: c.raioM,
      coordenada: { lat: c.lat, lon: c.lon },
      desatualizado,
      aviso:
        "Distâncias em linha reta a partir da coordenada cadastrada do imóvel (pode ser aproximada, como o centro da quadra).",
      categorias: resumoBairro(c.equipamentos),
      equipamentos: c.equipamentos,
    };
  };

  app.get(
    "/api/imobiliaria/bairro/:codigo",
    rota(LER, async (e, req) => {
      const i = await imovel(e, param(req, "codigo"));
      const c = await repo.transacao(e.tenantId, (tx) =>
        tx.obter<ConsultaBairro>(TIPO.bairro, chaveBairro(e, i.codigo)),
      );
      return { ok: true, bairro: visaoBairro(i, c) };
    }),
  );

  app.post(
    "/api/imobiliaria/bairro/:codigo/atualizar",
    rota(GRAVAR, async (e, req) => {
      const { raioM } = z.object({ raioM: z.number().int().min(200).max(3000).default(1500) }).parse(req.body ?? {});
      const i = await imovel(e, param(req, "codigo"));
      const { lat, lon } = coordenada(i);
      let equipamentos: EquipamentoBairro[] | null;
      try {
        const r = await requisitar(deps.urlOverpass ?? "https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
          body: `data=${encodeURIComponent(consultaOverpass(lat, lon, raioM))}`,
          signal: AbortSignal.timeout(30_000),
        });
        if (r.status === 429) throw new ErroHttp(503, "Overpass API com limite de consultas: tente em alguns minutos.");
        if (!r.ok) throw new ErroHttp(502, `Overpass API indisponível (HTTP ${r.status}).`);
        equipamentos = lerOverpass(await r.json(), lat, lon);
      } catch (erro) {
        if (erro instanceof ErroHttp) throw erro;
        throw new ErroHttp(502, "Overpass API indisponível (falha de rede).");
      }
      if (!equipamentos) throw new ErroHttp(502, "Overpass API respondeu em formato inesperado.");
      const consulta: ConsultaBairro = {
        codigo: i.codigo,
        lat,
        lon,
        raioM,
        consultadoEm: agora().toISOString(),
        fonte: FONTE_OSM,
        equipamentos: equipamentos.filter((x) => x.distanciaM <= raioM).slice(0, 500),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.bairro, chaveBairro(e, i.codigo), e.empresaId, consulta));
      return { ok: true, bairro: visaoBairro(i, consulta) };
    }),
  );
}
