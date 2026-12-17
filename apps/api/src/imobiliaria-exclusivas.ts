/**
 * Funções exclusivas da Imobiliária, gravadas no servidor:
 * - imóveis parados com sugestão de preço explicável pelo modelo hedônico do acervo (faixa de 80% e pesos;
 *   sem amostra, mediana do bairro com aviso) e decisão registrada (o preço só muda com o aceite do
 *   proprietário registrado);
 * - captação dirigida pela demanda (encomendas + buscas × acervo), com registro da captação feita;
 * - "valorize antes de anunciar": orçamento pelo catálogo da Resolve, leitura do espaço de preço no bairro
 *   e abertura da ordem na Resolve com autorização do proprietário;
 * - proposta digital com contraproposta: links separados para comprador e proprietário (token guardado só
 *   como hash), versões alternadas, aceite com assinatura eletrônica simples (Lei 14.063/2020) e SHA-256.
 *   Sinal por Pix cobrado no provedor de cobrança (Asaas, ASAAS_API_KEY) e confirmado só pelo webhook dele
 *   (token ASAAS_WEBHOOK_TOKEN); sem provedor, 503 — nada de Pix ou QR montado aqui.
 */
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Imovel, RepositorioImobiliaria, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import {
  analisarValorizacao,
  confirmarSinalPeloProvedor,
  demandaParaCaptacao,
  imoveisParados,
  type LadoNegociacao,
  lerReferenciaSinal,
  type Negociacao,
  referenciaSinal,
  responder,
  type SinalPixNegociacao,
  valorDoSinal,
  vezDe,
} from "./imobiliaria-exclusivas-regras.ts";

const TIPO = {
  config: "imob_exclusivas_config",
  decisaoPreco: "imob_decisao_preco",
  captacao: "imob_captacao_demanda",
  valorizacao: "imob_valorizacao",
  negociacao: "imob_negociacao",
  tokenNegociacao: "imob_negociacao_token",
  sinalCobranca: "imob_negociacao_sinal",
};
const PADRAO_PARADOS = { diasReferencia: 120, reducaoMaximaPct: 10 };
const LER = "imobiliaria.lead.ler";
const GRAVAR = "imobiliaria.lead.gravar";

class ErroHttp extends Error {
  status: number;
  constructor(status: number, m: string) {
    super(m);
    this.status = status;
  }
}

export interface DepsExclusivas {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  imobiliaria: RepositorioImobiliaria;
  registros: RepositorioRegistros;
  /** Catálogo e abertura de pedido da Resolve (mesmo grupo). Sem isso, a valorização não abre ordem. */
  resolve?: {
    catalogo: (
      tenant: string,
      empresa: string,
      soAtivos: boolean,
    ) => Promise<{ codigo: string; nome: string; categoria: string; precoCentavos: number | null; unidade?: string }[]>;
    abrirPedido: (dados: unknown, origem: "equipe", autor: string) => Promise<{ protocolo: string }>;
    site: string;
  };
  /** Lançamento contábil no razão do ERP ao confirmar recebimento de sinal Pix. */
  lancarRazao?: (
    tenant: string,
    empresa: string,
    lancamento: {
      chave: string;
      tipo: "receita" | "despesa";
      categoria: string;
      descricao: string;
      valor: number;
      vencimento: string;
      status: "pendente" | "pago";
      pagoEm?: string;
      meioPagamento?: string;
      contraparteNome?: string;
      documentoRef?: string;
      origem: string;
      origemId: string;
    },
  ) => Promise<unknown>;
  /** Provedor de cobrança (Asaas). Sem ele, o sinal responde 503: nada de Pix montado localmente. */
  cobranca?: Pick<EmissorCobrancaAsaas, "emitir">;
  /** Token do webhook do Asaas (cabeçalho asaas-access-token). Sem ele, o webhook do sinal responde 503. */
  tokenWebhookAsaas?: string;
  urlPublica?: string;
  agora?: () => Date;
}

type Escopo = { tenantId: string; empresaId: string; usuarioId: string; site: string };
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function registrarExclusivasImobiliaria(app: FastifyInstance, deps: DepsExclusivas) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;
  const url = deps.urlPublica ?? "https://guimaraes.kytto.com.br";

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

  const config = async (e: Escopo) => {
    const salva = await repo.transacao(e.tenantId, (tx) =>
      tx.obter<{ diasReferencia: number; reducaoMaximaPct: number }>(TIPO.config, `${e.empresaId}:geral`),
    );
    // Sem configuração gravada, vale o padrão (e a tela mostra que é o padrão).
    return salva ? { ...salva, padrao: false } : { ...PADRAO_PARADOS, padrao: true };
  };
  const imovel = async (e: Escopo, codigo: string) => {
    const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, codigo);
    if (!i || i.empresaId !== e.empresaId) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
    return i;
  };
  const todos = async (e: Escopo) =>
    (
      await deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId, ["publicado", "reservado", "vendido", "alugado"])
    ).filter((i) => i.empresaId === e.empresaId);

  // ------------------------------------------------------------ imóveis parados
  app.get(
    "/api/imobiliaria/imoveis-parados",
    rota(LER, async (e) => {
      const [imoveis, leads, cfg, decisoes] = await Promise.all([
        todos(e),
        deps.imobiliaria.listarLeads(e.tenantId, e.empresaId, { desde: new Date(agora().getTime() - 30 * 86_400_000) }),
        config(e),
        repo.transacao(e.tenantId, (tx) =>
          tx.listar<{ codigo: string; acao: string; em: string }>(TIPO.decisaoPreco, e.empresaId),
        ),
      ]);
      const ultima = new Map<string, { acao: string; em: string }>();
      for (const d of decisoes.sort((a, b) => a.em.localeCompare(b.em))) ultima.set(d.codigo, d);
      return {
        ok: true,
        configuracao: cfg,
        imoveis: imoveisParados(imoveis, leads, agora(), cfg).map((p) => ({
          ...p,
          ultimaDecisao: ultima.get(p.codigo) ?? null,
        })),
      };
    }),
  );
  app.put(
    "/api/imobiliaria/imoveis-parados/configuracao",
    rota(GRAVAR, async (e, req) => {
      const c = z
        .object({ diasReferencia: z.number().int().min(15).max(730), reducaoMaximaPct: z.number().min(1).max(30) })
        .parse(req.body);
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.config, `${e.empresaId}:geral`, e.empresaId, c));
      return { ok: true, configuracao: c };
    }),
  );
  app.post(
    "/api/imobiliaria/imoveis-parados/:codigo/decisao",
    rota(GRAVAR, async (e, req) => {
      const codigo = String((req.params as { codigo: string }).codigo);
      const d = z
        .discriminatedUnion("acao", [
          z.object({ acao: z.literal("ignorar"), motivo: z.string().trim().min(3).max(300) }),
          z.object({
            acao: z.literal("enviado_ao_proprietario"),
            canal: z.enum(["whatsapp", "email", "presencial", "telefone"]),
          }),
          z.object({
            acao: z.literal("aplicar_preco"),
            novoPreco: z.number().positive().max(1_000_000_000),
            aceiteProprietario: z.object({
              nome: z.string().trim().min(3).max(120),
              forma: z.enum(["whatsapp", "email", "presencial", "assinatura"]),
              referencia: z.string().trim().min(3).max(200),
            }),
          }),
        ])
        .parse(req.body);
      const i = await imovel(e, codigo);
      const em = agora().toISOString();
      let anterior: number | null = null;
      if (d.acao === "aplicar_preco") {
        anterior = i.precoVenda ?? null;
        const atualizado: Imovel = { ...i, precoVenda: d.novoPreco, atualizadoEm: agora() };
        await deps.imobiliaria.salvarImovel(atualizado);
        await deps.imobiliaria.registrarAuditoria({
          id: randomUUID(),
          tenantId: e.tenantId,
          empresaId: e.empresaId,
          acao: "imovel.preco_alterado",
          alvo: i.codigo,
          detalhe: `De ${anterior ?? "sem preço"} para ${d.novoPreco} (imóvel parado; aceite do proprietário por ${d.aceiteProprietario.forma}: ${d.aceiteProprietario.referencia})`,
          usuario: e.usuarioId,
          criadoEm: agora(),
        });
      }
      const reg = { id: randomUUID(), codigo, ...d, precoAnterior: anterior, autor: e.usuarioId, em };
      await repo.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO.decisaoPreco, `${e.empresaId}:${reg.id}`, e.empresaId, reg),
      );
      return { ok: true, decisao: reg };
    }),
  );

  // ------------------------------------------------------------ captação pela demanda
  app.get(
    "/api/imobiliaria/captacao-demanda",
    rota(LER, async (e, req) => {
      const dias = Math.min(180, Math.max(7, Number((req.query as { dias?: string }).dias ?? 60) || 60));
      const desde = new Date(agora().getTime() - dias * 86_400_000);
      const [buscas, leads, imoveis, feitas] = await Promise.all([
        deps.imobiliaria.listarBuscas(e.tenantId, e.empresaId, desde),
        deps.imobiliaria.listarLeads(e.tenantId, e.empresaId, { tipo: ["encomenda"], desde }),
        deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId, ["publicado", "reservado"]),
        repo.transacao(e.tenantId, (tx) =>
          tx.listar<{ chave: string; imovelCodigo: string; em: string }>(TIPO.captacao, e.empresaId),
        ),
      ]);
      const porChave = new Map<string, number>();
      for (const f of feitas) porChave.set(f.chave, (porChave.get(f.chave) ?? 0) + 1);
      return {
        ok: true,
        dias,
        demandas: demandaParaCaptacao(buscas, leads, imoveis, agora(), dias).map((d) => ({
          ...d,
          captacoesRegistradas: porChave.get(d.chave) ?? 0,
        })),
        captacoes: feitas.sort((a, b) => b.em.localeCompare(a.em)).slice(0, 50),
      };
    }),
  );
  app.post(
    "/api/imobiliaria/captacao-demanda/registrar",
    rota(GRAVAR, async (e, req) => {
      const d = z
        .object({
          chave: z.string().regex(/^[0-9a-f]{16}$/),
          frase: z.string().trim().min(3).max(200),
          imovelCodigo: z.string().trim().min(2).max(30),
        })
        .parse(req.body);
      const i = await imovel(e, d.imovelCodigo);
      const reg = {
        id: randomUUID(),
        chave: d.chave,
        frase: d.frase,
        imovelCodigo: i.codigo,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.captacao, `${e.empresaId}:${reg.id}`, e.empresaId, reg));
      return { ok: true, captacao: reg };
    }),
  );

  // ------------------------------------------------------------ valorização com a Resolve
  const itensValorizacao = z
    .array(z.object({ codigo: z.string().min(1).max(40), quantidade: z.number().int().min(1).max(500) }))
    .min(1)
    .max(30);
  const orcar = async (e: Escopo, codigo: string, itens: z.infer<typeof itensValorizacao>) => {
    if (!deps.resolve) throw new ErroHttp(503, "Resolve não ligada a esta plataforma.");
    const resolve = await deps.site(deps.resolve.site);
    if (!resolve) throw new ErroHttp(503, "Loja da Resolve não encontrada.");
    const catalogo = new Map(
      (await deps.resolve.catalogo(resolve.tenantId, resolve.empresaId, true)).map((c) => [c.codigo, c]),
    );
    const linhas = itens.map((i) => {
      const c = catalogo.get(i.codigo);
      if (!c) throw new ErroHttp(400, `Serviço ${i.codigo} não está no catálogo da Resolve.`);
      return {
        codigo: c.codigo,
        nome: c.nome,
        categoria: c.categoria,
        quantidade: i.quantidade,
        precoUnitarioCentavos: c.precoCentavos,
        totalCentavos: c.precoCentavos === null ? null : c.precoCentavos * i.quantidade,
      };
    });
    const im = await imovel(e, codigo);
    return { imovel: im, linhas, analise: analisarValorizacao(im, await todos(e), linhas) };
  };
  app.get(
    "/api/imobiliaria/valorizacao/catalogo",
    rota(LER, async () => {
      if (!deps.resolve) throw new ErroHttp(503, "Resolve não ligada a esta plataforma.");
      const resolve = await deps.site(deps.resolve.site);
      if (!resolve) throw new ErroHttp(503, "Loja da Resolve não encontrada.");
      return { ok: true, itens: await deps.resolve.catalogo(resolve.tenantId, resolve.empresaId, true) };
    }),
  );
  app.post(
    "/api/imobiliaria/valorizacao/orcar",
    rota(LER, async (e, req) => {
      const d = z.object({ imovelCodigo: z.string().trim().min(2).max(30), itens: itensValorizacao }).parse(req.body);
      const r = await orcar(e, d.imovelCodigo, d.itens);
      return {
        ok: true,
        imovel: { codigo: r.imovel.codigo, titulo: r.imovel.titulo, bairro: r.imovel.bairro },
        itens: r.linhas,
        analise: r.analise,
      };
    }),
  );
  app.post(
    "/api/imobiliaria/valorizacao/abrir-ordem",
    rota(GRAVAR, async (e, req, reply) => {
      const d = z
        .object({
          imovelCodigo: z.string().trim().min(2).max(30),
          itens: itensValorizacao,
          contato: z.object({ nome: z.string().trim().min(2).max(120), telefone: z.string().trim().min(10).max(20) }),
          endereco: z.string().trim().min(5).max(200),
          autorizacaoProprietario: z.literal(true, {
            message: "Registre que o proprietário autorizou a ordem e o contato da Resolve.",
          }),
        })
        .parse(req.body);
      const r = await orcar(e, d.imovelCodigo, d.itens);
      if (!deps.resolve) throw new ErroHttp(503, "Resolve não ligada a esta plataforma.");
      const ordem = await deps.resolve.abrirPedido(
        {
          site: deps.resolve.site,
          nome: d.contato.nome,
          telefone: d.contato.telefone,
          endereco: d.endereco,
          bairro: r.imovel.bairro,
          cidade: r.imovel.cidade,
          servicos: r.linhas.map((l) => ({ codigo: l.codigo, descricao: l.nome, quantidade: l.quantidade })),
          observacao: `Valorização antes de anunciar do imóvel ${r.imovel.codigo} (Guimarães).`,
          consentimento: true,
        },
        "equipe",
        e.usuarioId,
      );
      const reg = {
        id: randomUUID(),
        imovelCodigo: r.imovel.codigo,
        protocoloResolve: ordem.protocolo,
        custoCentavos: r.analise.custoCentavos,
        tetoPeloBairro: r.analise.tetoPeloBairro,
        precoNaAbertura: r.analise.precoAtual,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO.valorizacao, `${e.empresaId}:${reg.id}`, e.empresaId, reg),
      );
      return reply.code(201).send({ ok: true, valorizacao: reg });
    }),
  );
  app.get(
    "/api/imobiliaria/valorizacao",
    rota(LER, async (e) => ({
      ok: true,
      valorizacoes: (
        await repo.transacao(e.tenantId, (tx) => tx.listar<{ em: string }>(TIPO.valorizacao, e.empresaId))
      ).sort((a, b) => b.em.localeCompare(a.em)),
    })),
  );

  // ------------------------------------------------------------ negociação (proposta digital)
  const forma = z.enum(["a_vista", "financiamento", "permuta", "outro"]);
  const salvarNegociacao = (tenant: string, empresa: string, n: Negociacao) =>
    repo.transacao(tenant, (tx) => tx.salvar(TIPO.negociacao, `${empresa}:${n.id}`, empresa, n));
  const semTokens = ({ tokens: _t, ...n }: Negociacao) => n;

  app.post(
    "/api/imobiliaria/negociacoes",
    rota(GRAVAR, async (e, req, reply) => {
      const d = z
        .object({
          leadId: z.string().uuid(),
          valor: z.number().positive().max(1_000_000_000).optional(),
          forma: forma.optional(),
          condicoes: z.string().trim().max(1000).default(""),
          validadeDias: z.number().int().min(1).max(30).default(5),
          nomeComprador: z.string().trim().min(3).max(120),
          sinalValor: z.number().positive().max(10_000_000).optional(),
        })
        .parse(req.body);
      const lead = await deps.imobiliaria.obterLead(e.tenantId, d.leadId);
      if (!lead || lead.empresaId !== e.empresaId) throw new ErroHttp(404, "Lead não encontrado.");
      if (!lead.imovelCodigo) throw new ErroHttp(422, "O lead não está ligado a um imóvel.");
      const valor = d.valor ?? lead.proposta?.valor;
      if (!valor) throw new ErroHttp(422, "Informe o valor da proposta.");
      const im = await imovel(e, lead.imovelCodigo);
      const em = agora().toISOString();
      const negId = randomUUID();
      const tokens = {
        comprador: randomBytes(24).toString("base64url"),
        proprietario: randomBytes(24).toString("base64url"),
      };
      const n: Negociacao = {
        id: negId,
        imovelCodigo: im.codigo,
        imovelTitulo: im.titulo,
        precoAnunciado: im.precoVenda ?? null,
        leadId: lead.id,
        status: "aguardando_proprietario",
        versoes: [
          {
            numero: 1,
            lado: "comprador",
            valor,
            forma: d.forma ?? lead.proposta?.forma ?? "a_vista",
            condicoes: d.condicoes,
            validaAte: new Date(agora().getTime() + d.validadeDias * 86_400_000).toISOString().slice(0, 10),
            assinadoPor: d.nomeComprador,
            em,
          },
        ],
        aceite: null,
        // O valor combinado fica guardado; a cobrança é criada no provedor depois do aceite.
        sinal: null,
        sinalPrevistoReais: d.sinalValor ?? null,
        tokens: { comprador: hashToken(tokens.comprador), proprietario: hashToken(tokens.proprietario) },
        criadaEm: em,
        criadaPor: e.usuarioId,
        atualizadaEm: em,
      };
      await repo.transacao(e.tenantId, async (tx) => {
        await tx.salvar(TIPO.negociacao, `${e.empresaId}:${n.id}`, e.empresaId, n);
        for (const lado of ["comprador", "proprietario"] as const)
          await tx.salvar(TIPO.tokenNegociacao, n.tokens[lado], e.empresaId, {
            negociacaoId: n.id,
            lado,
            empresaId: e.empresaId,
          });
      });
      return reply.code(201).send({
        ok: true,
        negociacao: semTokens(n),
        // Os links só aparecem aqui, uma vez; o servidor guarda apenas o hash.
        links: {
          comprador: `${url}/negociacao/${tokens.comprador}?site=${encodeURIComponent(e.site)}`,
          proprietario: `${url}/negociacao/${tokens.proprietario}?site=${encodeURIComponent(e.site)}`,
        },
      });
    }),
  );
  app.get(
    "/api/imobiliaria/negociacoes",
    rota(LER, async (e) => ({
      ok: true,
      negociacoes: (await repo.transacao(e.tenantId, (tx) => tx.listar<Negociacao>(TIPO.negociacao, e.empresaId)))
        .map(semTokens)
        .sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm)),
    })),
  );

  /**
   * Cobrança do sinal no provedor (Asaas). CPF/CNPJ do pagador vai só ao provedor: não é gravado aqui nem
   * aparece em log. Idempotente: com cobrança pendente ou paga, devolve a existente.
   */
  const pagador = z.object({
    nome: z.string().trim().min(3).max(120),
    cpfCnpj: z
      .string()
      .transform((v) => v.replace(/\D/g, ""))
      .refine((v) => v.length === 11 || v.length === 14, "Informe o CPF ou CNPJ de quem paga o sinal."),
  });
  const emitirSinal = async (
    alvo: { tenantId: string; empresaId: string; site: string; autor: string },
    n: Negociacao,
    entrada: { valorReais: number | null; pagador: z.infer<typeof pagador> },
  ): Promise<Negociacao> => {
    if (!deps.cobranca) throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
    if (n.status !== "aceita") throw new ErroHttp(409, "O sinal é cobrado depois do aceite da proposta.");
    if (n.sinal && n.sinal.status !== "cancelado") return n;
    const valor = entrada.valorReais;
    if (!valor) throw new ErroHttp(400, "Informe o valor do sinal combinado.");
    const vencimento = new Date(agora().getTime() + 3 * 86_400_000).toISOString().slice(0, 10);
    let dados: Awaited<ReturnType<EmissorCobrancaAsaas["emitir"]>>;
    try {
      dados = await deps.cobranca.emitir({
        clienteNome: entrada.pagador.nome,
        clienteCpfCnpj: entrada.pagador.cpfCnpj,
        valorCentavos: Math.round(valor * 100),
        vencimento,
        descricao: `Sinal da proposta do imóvel ${n.imovelCodigo}`,
        referenciaExterna: referenciaSinal(alvo.site, n.id),
      });
    } catch (err) {
      if ((err as { statusCode?: number }).statusCode === 503)
        throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
      throw new ErroHttp(502, "O provedor de cobrança não criou a cobrança do sinal. Tente de novo em instantes.");
    }
    const em = agora().toISOString();
    const sinal: SinalPixNegociacao = {
      valorReais: valor,
      status: "pendente",
      provedor: "asaas",
      cobrancaId: dados.asaasId,
      pixCopiaECola: dados.pixCopiaECola,
      qrCodeUrl: dados.pixQrCode,
      faturaUrl: dados.invoiceUrl,
      ambiente: dados.ambiente,
      vencimento,
      geradoEm: em,
      geradoPor: alvo.autor,
      confirmadoEm: null,
      confirmadoPor: null,
      pagamento: null,
    };
    const nova: Negociacao = { ...n, sinal, atualizadaEm: em };
    await repo.transacao(alvo.tenantId, async (tx) => {
      await tx.salvar(TIPO.negociacao, `${alvo.empresaId}:${n.id}`, alvo.empresaId, nova);
      await tx.salvar(TIPO.sinalCobranca, `asaas:${dados.asaasId}`, alvo.empresaId, {
        negociacaoId: n.id,
        empresaId: alvo.empresaId,
      });
    });
    return nova;
  };

  app.post(
    "/api/imobiliaria/negociacoes/:id/gerar-sinal",
    rota(GRAVAR, async (e, req) => {
      if (!deps.cobranca) throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
      const id = String((req.params as { id: string }).id);
      const d = z
        .object({
          valorReais: z.number().positive().max(10_000_000).optional(),
          nomePagador: z.string({ message: "Informe o nome de quem paga o sinal." }),
          cpfCnpjPagador: z.string({ message: "Informe o CPF ou CNPJ de quem paga o sinal." }),
        })
        .parse(req.body ?? {});
      const quem = pagador.parse({ nome: d.nomePagador, cpfCnpj: d.cpfCnpjPagador });
      const n = await repo.transacao(e.tenantId, (tx) => tx.obter<Negociacao>(TIPO.negociacao, `${e.empresaId}:${id}`));
      if (!n) throw new ErroHttp(404, "Negociação não encontrada.");
      const nova = await emitirSinal({ ...e, autor: e.usuarioId }, n, {
        valorReais: valorDoSinal(n, d.valorReais),
        pagador: quem,
      });
      return { ok: true, negociacao: semTokens(nova) };
    }),
  );

  /** Não há baixa manual: a confirmação vem do webhook do provedor (evita sinal "pago" sem dinheiro). */
  app.post(
    "/api/imobiliaria/negociacoes/:id/confirmar-sinal",
    rota(GRAVAR, async () => {
      throw new ErroHttp(
        409,
        "A confirmação do sinal chega pelo provedor de cobrança (webhook do Asaas); não há baixa manual.",
      );
    }),
  );

  /** Aviso de pagamento do Asaas (token no cabeçalho asaas-access-token, comparado em tempo constante). */
  app.post("/api/webhooks/cobranca/asaas/sinal", async (req, reply) => {
    const esperado = deps.tokenWebhookAsaas;
    if (!esperado)
      return reply.code(503).send({ ok: false, erro: "Webhook do Asaas não configurado (ASAAS_WEBHOOK_TOKEN)." });
    const a = Buffer.from(String(req.headers["asaas-access-token"] ?? ""));
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      return reply.code(401).send({ ok: false, erro: "Token do webhook do Asaas inválido." });
    const corpo = z
      .object({
        event: z.string().max(60),
        payment: z.object({
          id: z.string().min(1).max(80),
          value: z.number().nonnegative().optional(),
          externalReference: z.string().max(200).nullish(),
          paymentDate: z.string().max(30).nullish(),
          clientPaymentDate: z.string().max(30).nullish(),
        }),
      })
      .safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ ok: false, erro: "Aviso do Asaas em formato inesperado." });
    const { event, payment } = corpo.data;
    const ref = lerReferenciaSinal(payment.externalReference ?? "");
    const site = ref ? await deps.site(ref.site) : null;
    // Aviso de outra cobrança (aluguel, boleto): responde 200 para o Asaas não reenviar.
    if (!ref || !site) return { ok: true, ignorado: true };
    const indice = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<{ negociacaoId: string; empresaId: string }>(TIPO.sinalCobranca, `asaas:${payment.id}`),
    );
    if (!indice || indice.negociacaoId !== ref.negociacaoId) return { ok: true, ignorado: true };
    const n = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<Negociacao>(TIPO.negociacao, `${indice.empresaId}:${indice.negociacaoId}`),
    );
    if (!n?.sinal || n.sinal.cobrancaId !== payment.id) return { ok: true, ignorado: true };
    if (["PAYMENT_DELETED", "PAYMENT_REFUNDED"].includes(event) && n.sinal.status === "pendente") {
      const cancelada: Negociacao = {
        ...n,
        sinal: { ...n.sinal, status: "cancelado" },
        atualizadaEm: agora().toISOString(),
      };
      await salvarNegociacao(site.tenantId, indice.empresaId, cancelada);
      return { ok: true, sinal: "cancelado" };
    }
    if (!["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"].includes(event)) return { ok: true, ignorado: true };
    const data = payment.paymentDate ?? payment.clientPaymentDate ?? agora().toISOString().slice(0, 10);
    const valorPago = Number(payment.value);
    let resultado: ReturnType<typeof confirmarSinalPeloProvedor>;
    try {
      resultado = confirmarSinalPeloProvedor(
        n,
        { cobrancaId: payment.id, valorReais: valorPago, data, evento: event },
        agora(),
      );
    } catch (erro) {
      // Webhook autêntico, mas o valor não fecha: responde 200 para o provedor não reenviar e mantém pendente.
      return { ok: true, ignorado: true, motivo: erro instanceof Error ? erro.message : String(erro) };
    }
    const { negociacao: nova, novo } = resultado;
    if (!novo) return { ok: true, repetido: true };
    await salvarNegociacao(site.tenantId, indice.empresaId, nova);
    if (deps.lancarRazao)
      await deps.lancarRazao(site.tenantId, indice.empresaId, {
        chave: `imob:sinal:${nova.id}`,
        tipo: "receita",
        categoria: "Sinal e Arras Imobiliárias",
        descricao: `Sinal da proposta do imóvel ${nova.imovelCodigo} (cobrança Asaas ${payment.id})`,
        valor: valorPago,
        vencimento: data,
        status: "pago",
        pagoEm: data,
        meioPagamento: "pix",
        contraparteNome: nova.aceite?.assinadoPor ?? nova.versoes[0]?.assinadoPor ?? "Comprador",
        documentoRef: nova.imovelCodigo,
        origem: "imobiliaria_negociacao",
        origemId: nova.id,
      });
    return { ok: true, sinal: "confirmado" };
  });

  // Link público: o token identifica a parte. Sem dado pessoal da outra parte (só valores e condições).
  const porToken = async (token: string, chaveSite: string) => {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) throw new ErroHttp(404, "Link inválido ou expirado.");
    const h = hashToken(token);
    // O tenant vem do site da imobiliária que gerou o link (vai junto no link, sem dado pessoal).
    const site = await deps.site(chaveSite);
    if (!site) throw new ErroHttp(404, "Link inválido ou expirado.");
    const ref = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<{ negociacaoId: string; lado: LadoNegociacao; empresaId: string }>(TIPO.tokenNegociacao, h),
    );
    if (!ref) throw new ErroHttp(404, "Link inválido ou expirado.");
    const n = await repo.transacao(site.tenantId, (tx) =>
      tx.obter<Negociacao>(TIPO.negociacao, `${ref.empresaId}:${ref.negociacaoId}`),
    );
    if (!n || n.tokens[ref.lado] !== h) throw new ErroHttp(404, "Link inválido ou expirado.");
    return { n, lado: ref.lado, tenant: site.tenantId, empresa: ref.empresaId };
  };
  const visaoPublica = (n: Negociacao, lado: LadoNegociacao) => ({
    imovel: { codigo: n.imovelCodigo, titulo: n.imovelTitulo, precoAnunciado: n.precoAnunciado },
    voceE: lado,
    status: n.status,
    suaVez: vezDe(n) === lado,
    versoes: n.versoes.map((v) => ({ ...v, assinadoPor: v.lado === lado ? v.assinadoPor : "outra parte" })),
    aceite: n.aceite
      ? { ...n.aceite, assinadoPor: n.aceite.lado === lado ? n.aceite.assinadoPor : "outra parte" }
      : null,
    sinal: n.sinal
      ? {
          valorReais: n.sinal.valorReais,
          status: n.sinal.status,
          provedor: n.sinal.provedor,
          pixCopiaECola: n.sinal.pixCopiaECola,
          qrCodeUrl: n.sinal.qrCodeUrl,
          faturaUrl: n.sinal.faturaUrl,
          vencimento: n.sinal.vencimento,
          confirmadoEm: n.sinal.confirmadoEm ?? null,
        }
      : null,
    sinalPrevistoReais: n.sinalPrevistoReais ?? null,
    aviso:
      "Proposta e aceite com assinatura eletrônica simples (Lei 14.063/2020). O sinal é cobrado pelo provedor de cobrança da imobiliária e a confirmação chega pelo próprio provedor.",
  });
  app.get("/api/publico/negociacao/:token", (req, reply) =>
    tratar(reply, async () => {
      const { n, lado } = await porToken(
        String((req.params as { token: string }).token),
        String((req.query as { site?: string }).site ?? "guimaraes"),
      );
      return { ok: true, negociacao: visaoPublica(n, lado) };
    }),
  );
  app.post("/api/publico/negociacao/:token/responder", (req, reply) =>
    tratar(reply, async () => {
      const { n, lado, tenant, empresa } = await porToken(
        String((req.params as { token: string }).token),
        String((req.query as { site?: string }).site ?? "guimaraes"),
      );
      const r = z
        .discriminatedUnion("acao", [
          z.object({ acao: z.literal("aceitar"), nome: z.string().trim().min(3).max(120), concordo: z.literal(true) }),
          z.object({ acao: z.literal("recusar"), nome: z.string().trim().min(3).max(120) }),
          z.object({
            acao: z.literal("contrapropor"),
            nome: z.string().trim().min(3).max(120),
            valor: z.number().positive().max(1_000_000_000),
            forma,
            condicoes: z.string().trim().max(1000).default(""),
            validadeDias: z.number().int().min(1).max(30).default(3),
          }),
        ])
        .parse(req.body);
      let nova: Negociacao;
      try {
        nova = responder(n, lado, r, agora());
      } catch (e) {
        throw new ErroHttp(409, (e as Error).message);
      }
      await salvarNegociacao(tenant, empresa, nova);
      return { ok: true, negociacao: visaoPublica(nova, lado) };
    }),
  );

  /** O comprador pede a cobrança do sinal já combinado (não escolhe o valor). */
  app.post("/api/publico/negociacao/:token/gerar-sinal", (req, reply) =>
    tratar(reply, async () => {
      const chaveSite = String((req.query as { site?: string }).site ?? "guimaraes");
      const { n, lado, tenant, empresa } = await porToken(String((req.params as { token: string }).token), chaveSite);
      if (!deps.cobranca) throw new ErroHttp(503, "Provedor de cobrança não configurado (ASAAS_API_KEY).");
      if (lado !== "comprador") throw new ErroHttp(403, "Só o comprador pede a cobrança do sinal.");
      const valor = valorDoSinal(n);
      if (!valor && !n.sinal) throw new ErroHttp(409, "A imobiliária ainda não definiu o valor do sinal.");
      const quem = pagador.parse(req.body ?? {});
      const nova = await emitirSinal({ tenantId: tenant, empresaId: empresa, site: chaveSite, autor: "comprador" }, n, {
        valorReais: valor,
        pagador: quem,
      });
      return { ok: true, negociacao: visaoPublica(nova, lado) };
    }),
  );

  /** Sem comprovante digitado: a confirmação vem do provedor de cobrança. */
  app.post("/api/publico/negociacao/:token/comprovar-sinal", (req, reply) =>
    tratar(reply, async () => {
      await porToken(
        String((req.params as { token: string }).token),
        String((req.query as { site?: string }).site ?? "guimaraes"),
      );
      throw new ErroHttp(
        410,
        "Não é preciso enviar comprovante: a confirmação do sinal chega pelo provedor de cobrança.",
      );
    }),
  );
}
