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
 * - E11 assistente de condomínio (imóveis administrados): unidades com fração ideal, despesas gravadas, rateio
 *   que fecha no centavo, pauta de assembleia por regra (texto redigido pelo Cérebro quando há IA, conferido;
 *   sem IA, texto por regra com `origem: "regra"`) e boletos pelo Asaas (sem chave, 503).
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
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import {
  aluguelReferencia,
  assinaturaConfere,
  type Cdi,
  type ComodoTour,
  consultaOverpass,
  type DespesaCondominio,
  dimensoesImagem,
  type EquipamentoBairro,
  ErroRateio,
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
  pautaPorRegra,
  problemasRoteiro,
  type RelatorioInvestimento,
  rateioCompetencia,
  redacaoPautaConfere,
  resumoBairro,
  sha256,
  textoPautaRegra,
  URL_SGS_4389,
  valorizacaoAcervo,
} from "./imobiliaria-exclusivas-3-regras.ts";

const TIPO = {
  tour: "imob_tour360",
  visualizacoes: "imob_tour360_visualizacoes",
  cdi: "imob_cdi_sgs4389",
  relatorioInvestimento: "imob_investimento_relatorio",
  bairro: "imob_bairro_osm",
  condominio: "imob_condominio",
  despesaCondominio: "imob_condominio_despesa",
  boletoCondominio: "imob_condominio_boleto",
  pautaCondominio: "imob_condominio_pauta",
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
  /** Cobrança pelo Asaas (ASAAS_API_KEY). Sem ela, os boletos do condomínio respondem 503. */
  cobranca?: EmissorCobrancaAsaas;
  /** Cérebro da plataforma (só com IA ligada). Sem ele, a pauta sai por regra. */
  redigir?: (p: { tenantId: string; empresaId: string; tarefa: string; prompt: string }) => Promise<{
    texto: string;
    bloqueado?: boolean;
  }>;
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
  const chaveSite = (req: FastifyRequest) => String((req.query as { site?: string }).site ?? "guimaraes");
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

  // ======================================================================== E11 — assistente de condomínio
  interface Unidade {
    id: string;
    identificacao: string;
    fracaoIdeal: number;
    responsavelNome: string;
    imovelCodigo: string | null;
  }
  interface Condominio {
    id: string;
    nome: string;
    imovelCodigo: string;
    unidades: Unidade[];
    criadoEm: string;
    criadoPor: string;
  }
  type Despesa = DespesaCondominio & { condominioId: string; registradoEm: string; registradoPor: string };
  interface Boleto {
    id: string;
    condominioId: string;
    competencia: string;
    unidadeId: string;
    valorCentavos: number;
    vencimento: string;
    provedor: "asaas";
    cobrancaId: string;
    faturaUrl: string;
    linhaDigitavel: string | null;
    pixCopiaECola: string | null;
    status: "pendente" | "pago" | "cancelado";
    emitidoEm: string;
    emitidoPor: string;
  }
  interface Pauta {
    id: string;
    condominioId: string;
    competencia: string;
    dataAssembleia: string;
    itens: { titulo: string; detalhe: string }[];
    texto: string;
    origem: "ia" | "regra";
    aviso: string | null;
    geradaEm: string;
    geradaPor: string;
  }
  const competencia = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência no formato AAAA-MM.");
  const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
  const condominio = async (e: Escopo, id: string) => {
    const c = await repo.transacao(e.tenantId, (tx) => tx.obter<Condominio>(TIPO.condominio, `${e.empresaId}:${id}`));
    if (!c) throw new ErroHttp(404, "Condomínio não encontrado.");
    return c;
  };
  const listarDoCondominio = async <T extends { condominioId: string }>(e: Escopo, tipo: string, id: string) =>
    (await repo.transacao(e.tenantId, (tx) => tx.listar<T>(tipo, e.empresaId))).filter((x) => x.condominioId === id);
  const rateioDe = (c: Condominio, despesas: Despesa[], comp: string) => {
    const doMes = despesas.filter((d) => d.competencia === comp);
    let linhas: ReturnType<typeof rateioCompetencia>;
    try {
      linhas = rateioCompetencia(
        c.unidades.map((u) => ({ id: u.id, fracaoIdeal: u.fracaoIdeal })),
        doMes,
      );
    } catch (erro) {
      if (erro instanceof ErroRateio) throw new ErroHttp(400, erro.message);
      throw erro;
    }
    return {
      competencia: comp,
      totalCentavos: doMes.reduce((s, d) => s + d.valorCentavos, 0),
      despesas: doMes.length,
      unidades: linhas.map((l) => {
        const u = c.unidades.find((x) => x.id === l.unidadeId)!;
        return { ...l, identificacao: u.identificacao, fracaoIdeal: u.fracaoIdeal, responsavelNome: u.responsavelNome };
      }),
    };
  };

  app.get(
    "/api/imobiliaria/condominios",
    rota(LER, async (e) => ({
      ok: true,
      cobranca: !!deps.cobranca,
      redacaoIa: !!deps.redigir,
      condominios: (await repo.transacao(e.tenantId, (tx) => tx.listar<Condominio>(TIPO.condominio, e.empresaId))).sort(
        (a, b) => a.nome.localeCompare(b.nome),
      ),
    })),
  );

  app.post(
    "/api/imobiliaria/condominios",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          nome: z.string().trim().min(3).max(120),
          imovelCodigo: z.string().trim().min(1).max(40),
          unidades: z
            .array(
              z.object({
                identificacao: z.string().trim().min(1).max(40),
                fracaoIdeal: z.number().positive().max(1_000_000),
                responsavelNome: z.string().trim().min(3).max(120),
                imovelCodigo: z.string().trim().max(40).nullish(),
              }),
            )
            .min(1)
            .max(500),
        })
        .parse(req.body);
      // Condomínio administrado: o prédio é um imóvel do acervo da empresa (e cada unidade ligada também).
      const predio = await imovel(e, b.imovelCodigo);
      for (const u of b.unidades) if (u.imovelCodigo) await imovel(e, u.imovelCodigo);
      if (new Set(b.unidades.map((u) => u.identificacao)).size !== b.unidades.length)
        throw new ErroHttp(400, "Identificação de unidade repetida.");
      const c: Condominio = {
        id: randomUUID(),
        nome: b.nome,
        imovelCodigo: predio.codigo,
        unidades: b.unidades.map((u) => ({ ...u, id: randomUUID(), imovelCodigo: u.imovelCodigo || null })),
        criadoEm: agora().toISOString(),
        criadoPor: e.usuarioId,
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.condominio, `${e.empresaId}:${c.id}`, e.empresaId, c));
      return reply.code(201).send({ ok: true, condominio: c });
    }),
  );

  app.get(
    "/api/imobiliaria/condominios/:id",
    rota(LER, async (e, req) => {
      const c = await condominio(e, param(req, "id"));
      const [despesas, boletos, pautas] = await Promise.all([
        listarDoCondominio<Despesa>(e, TIPO.despesaCondominio, c.id),
        listarDoCondominio<Boleto>(e, TIPO.boletoCondominio, c.id),
        listarDoCondominio<Pauta>(e, TIPO.pautaCondominio, c.id),
      ]);
      return {
        ok: true,
        condominio: c,
        despesas: despesas.sort((a, b) => b.competencia.localeCompare(a.competencia)),
        boletos: boletos.sort((a, b) => b.emitidoEm.localeCompare(a.emitidoEm)),
        pautas: pautas.sort((a, b) => b.geradaEm.localeCompare(a.geradaEm)),
      };
    }),
  );

  app.post(
    "/api/imobiliaria/condominios/:id/despesas",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          competencia,
          descricao: z.string().trim().min(3).max(200),
          categoria: z.enum(["ordinaria", "extraordinaria", "fundo_reserva"]),
          valorCentavos: z.number().int().positive().max(10_000_000_00),
          rateio: z.enum(["fracao", "igual"]).default("fracao"),
        })
        .parse(req.body);
      const c = await condominio(e, param(req, "id"));
      const d: Despesa = {
        ...b,
        id: randomUUID(),
        condominioId: c.id,
        registradoEm: agora().toISOString(),
        registradoPor: e.usuarioId,
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.despesaCondominio, d.id, e.empresaId, d));
      return reply.code(201).send({ ok: true, despesa: d });
    }),
  );

  app.get(
    "/api/imobiliaria/condominios/:id/rateio",
    rota(LER, async (e, req) => {
      const comp = competencia.parse((req.query as { competencia?: string }).competencia);
      const c = await condominio(e, param(req, "id"));
      return {
        ok: true,
        rateio: rateioDe(c, await listarDoCondominio<Despesa>(e, TIPO.despesaCondominio, c.id), comp),
      };
    }),
  );

  app.post(
    "/api/imobiliaria/condominios/:id/pauta",
    rota(GRAVAR, async (e, req, reply) => {
      const b = z
        .object({
          competencia,
          dataAssembleia: dia,
          assuntosExtras: z.array(z.string().trim().min(3).max(200)).max(10).default([]),
        })
        .parse(req.body);
      const c = await condominio(e, param(req, "id"));
      const [despesas, boletos] = await Promise.all([
        listarDoCondominio<Despesa>(e, TIPO.despesaCondominio, c.id),
        listarDoCondominio<Boleto>(e, TIPO.boletoCondominio, c.id),
      ]);
      const hoje = agora().toISOString().slice(0, 10);
      const vencidos = boletos.filter((x) => x.status === "pendente" && x.vencimento < hoje);
      const itens = pautaPorRegra({
        competencia: b.competencia,
        despesas: despesas.filter((d) => d.competencia === b.competencia),
        boletosVencidos: vencidos.length,
        valorVencidoCentavos: vencidos.reduce((s, x) => s + x.valorCentavos, 0),
        assuntosExtras: b.assuntosExtras,
      });
      let texto = textoPautaRegra(c.nome, b.dataAssembleia, itens);
      let origem: Pauta["origem"] = "regra";
      let aviso: string | null = deps.redigir ? null : "IA não configurada: edital redigido por regra.";
      if (deps.redigir) {
        try {
          const r = await deps.redigir({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "copiloto",
            prompt: [
              "Redija um edital de convocação de assembleia de condomínio em português do Brasil, formal e curto.",
              "Use somente os itens abaixo, na mesma ordem, sem acrescentar valores, nomes ou assuntos.",
              `Condomínio: ${c.nome}. Data: ${b.dataAssembleia.split("-").reverse().join("/")}.`,
              ...itens.map((i, n) => `${n + 1}. ${i.titulo}. ${i.detalhe}`),
            ].join("\n"),
          });
          if (!r.bloqueado && redacaoPautaConfere(r.texto, itens)) {
            texto = r.texto.trim();
            origem = "ia";
          } else aviso = "A redação da IA citou valores fora da pauta ou foi bloqueada: edital por regra.";
        } catch {
          aviso = "Falha na redação pela IA: edital por regra.";
        }
      }
      const pauta: Pauta = {
        id: randomUUID(),
        condominioId: c.id,
        competencia: b.competencia,
        dataAssembleia: b.dataAssembleia,
        itens,
        texto,
        origem,
        aviso,
        geradaEm: agora().toISOString(),
        geradaPor: e.usuarioId,
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.pautaCondominio, pauta.id, e.empresaId, pauta));
      return reply.code(201).send({ ok: true, pauta });
    }),
  );

  /** Boletos da competência pelo Asaas, um por unidade com valor. CPF/CNPJ vai só ao provedor (não é gravado). */
  app.post(
    "/api/imobiliaria/condominios/:id/boletos",
    rota(GRAVAR, async (e, req, reply) => {
      if (!deps.cobranca) throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
      const b = z
        .object({
          competencia,
          vencimento: dia,
          pagadores: z
            .array(
              z.object({
                unidadeId: z.string().min(1).max(60),
                cpfCnpj: z
                  .string()
                  .transform((v) => v.replace(/\D/g, ""))
                  .refine((v) => v.length === 11 || v.length === 14, "CPF ou CNPJ do responsável inválido."),
              }),
            )
            .min(1)
            .max(500),
        })
        .parse(req.body);
      const c = await condominio(e, param(req, "id"));
      const [despesas, existentes] = await Promise.all([
        listarDoCondominio<Despesa>(e, TIPO.despesaCondominio, c.id),
        listarDoCondominio<Boleto>(e, TIPO.boletoCondominio, c.id),
      ]);
      const rateio = rateioDe(c, despesas, b.competencia);
      if (rateio.totalCentavos <= 0) throw new ErroHttp(409, "Sem despesas gravadas na competência: nada a cobrar.");
      const emitidos: Boleto[] = [];
      const falhas: { unidadeId: string; erro: string }[] = [];
      for (const p of b.pagadores) {
        const linha = rateio.unidades.find((u) => u.unidadeId === p.unidadeId);
        const unidade = c.unidades.find((u) => u.id === p.unidadeId);
        if (!linha || !unidade) {
          falhas.push({ unidadeId: p.unidadeId, erro: "Unidade não pertence ao condomínio." });
          continue;
        }
        if (linha.valorCentavos <= 0) continue;
        const ja = existentes.find(
          (x) => x.unidadeId === p.unidadeId && x.competencia === b.competencia && x.status !== "cancelado",
        );
        if (ja) {
          emitidos.push(ja);
          continue;
        }
        const id = randomUUID();
        try {
          const dados = await deps.cobranca.emitir({
            clienteNome: unidade.responsavelNome,
            clienteCpfCnpj: p.cpfCnpj,
            valorCentavos: linha.valorCentavos,
            vencimento: b.vencimento,
            descricao: `Condomínio ${c.nome} · unidade ${unidade.identificacao} · ${b.competencia}`,
            referenciaExterna: `imob-cond:${id}`,
          });
          const boleto: Boleto = {
            id,
            condominioId: c.id,
            competencia: b.competencia,
            unidadeId: p.unidadeId,
            valorCentavos: linha.valorCentavos,
            vencimento: b.vencimento,
            provedor: "asaas",
            cobrancaId: dados.asaasId,
            faturaUrl: dados.bankSlipUrl || dados.invoiceUrl,
            linhaDigitavel: dados.linhaDigitavel || null,
            pixCopiaECola: dados.pixCopiaECola || null,
            status: "pendente",
            emitidoEm: agora().toISOString(),
            emitidoPor: e.usuarioId,
          };
          await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.boletoCondominio, id, e.empresaId, boleto));
          emitidos.push(boleto);
        } catch (erro) {
          falhas.push({
            unidadeId: p.unidadeId,
            erro:
              (erro as { statusCode?: number }).statusCode === 503
                ? "Provedor de cobrança não configurado (ASAAS_API_KEY)."
                : "O provedor de cobrança não criou o boleto.",
          });
        }
      }
      return reply.code(emitidos.length ? 201 : 502).send({ ok: emitidos.length > 0, boletos: emitidos, falhas });
    }),
  );
}
