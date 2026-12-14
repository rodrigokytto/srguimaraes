/**
 * Rede de parcerias entre imobiliárias (Item 38). Fluxo real, gravado por tenant e empresa:
 * 1. A gestão convida uma imobiliária parceira (CRECI e contato) com split configurável. O link de aceite leva
 *    um token aleatório que o servidor guarda só como hash (SHA-256); o site vai junto para achar o tenant.
 * 2. A parceira abre o link, lê o termo de co-corretagem e aceita: fica registrado quem aceitou, quando, de qual
 *    IP e o SHA-256 do texto do termo (assinatura eletrônica simples, Lei 14.063/2020, art. 4º, I).
 *    O aceite devolve, uma única vez, o token de acesso da parceira (também guardado só como hash).
 * 3. Com esse token, a parceira vê apenas os imóveis que a equipe marcou "disponível para parceria", sem nenhum
 *    dado do proprietário nem endereço, e indica clientes: a indicação vira pedido (lead) no funil com origem
 *    "parceria" e o split acordado registrado.
 * 4. Fechamento com rateio entre a imobiliária e a parceira, com recibo verificável por SHA-256.
 * Não é um MLS: só circulam os imóveis que a própria empresa libera para as parceiras que ela convidou.
 */

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Imovel, Lead, RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

// ---------------------------------------------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------------------------------------------

export interface ConviteParceriaDb {
  id: string;
  /** SHA-256 do token do link (o token em si nunca é gravado). */
  tokenHash: string;
  empresaId: string;
  nomeImobiliaria: string;
  creci: string;
  emailContato: string | null;
  telefoneContato: string | null;
  cidade: string;
  percentualComissaoPadrao: number;
  /** Parte da comissão que fica com a imobiliária dona do imóvel (captadora). */
  splitCaptadorPct: number;
  /** Parte da comissão da parceira que traz o cliente. */
  splitParceiraPct: number;
  status: "pendente" | "aceito" | "cancelado";
  validoAte: string;
  criadoEm: string;
  criadoPor: string;
  aceitoEm?: string;
  parceiroId?: string;
}

/** Aceite com assinatura eletrônica simples (Lei 14.063/2020): quem, quando, IP e hash do termo aceito. */
interface AceiteTermoParceria {
  versaoTermo: string;
  textoTermo: string;
  hashTermoSha256: string;
  aceitoPorNome: string;
  aceitoPorDocumento: string | null;
  creciInformado: string;
  ip: string | null;
  userAgent: string | null;
  aceitoEm: string;
  tipoAssinatura: "eletronica_simples";
}

export interface ImobiliariaParceiraDb {
  id: string;
  empresaId: string;
  conviteId: string;
  nomeImobiliaria: string;
  creci: string;
  emailContato: string | null;
  telefoneContato: string | null;
  chavePixRepasse: string | null;
  percentualComissaoPadrao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
  /** SHA-256 do token de acesso da parceira. */
  acessoTokenHash: string;
  status: "ativa" | "inativa";
  aceite: AceiteTermoParceria;
  criadoEm: string;
  atualizadoEm: string;
}

/** O que a parceira vê de um imóvel liberado: só a ficha pública (sem proprietário nem endereço). */
export interface ImovelCompartilhadoParceria {
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  cidade: string;
  uf: string;
  precoVenda: number | null;
  precoAluguel: number | null;
  quartos: number;
  suites: number;
  vagas: number;
  areaConstruida: number | null;
  caracteristicas: string[];
  fotos: { url: string; legenda?: string }[];
  percentualComissao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
}

export interface IndicacaoClienteParceriaDb {
  id: string;
  empresaId: string;
  parceiroId: string;
  nomeParceira: string;
  creciParceira: string;
  imovelCodigo: string | null;
  leadId: string;
  protocolo: string;
  splitCaptadorPct: number;
  splitParceiraPct: number;
  percentualComissao: number;
  status: "novo" | "em_atendimento" | "visita_agendada" | "proposta" | "fechado" | "perdido";
  criadoEm: string;
  atualizadoEm: string;
}

export interface FechamentoParceriaRecibo {
  id: string;
  empresaId: string;
  indicacaoId?: string;
  parceiroId: string;
  nomeParceira: string;
  creciParceira: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: "venda" | "locacao";
  valorTransacaoCentavos: number;
  comissaoTotalCentavos: number;
  valorSplitCaptadorCentavos: number;
  valorSplitParceiraCentavos: number;
  chavePixParceira: string | null;
  statusRepasse: "pendente" | "liquidado";
  dataFechamento: string;
  registradoPor: string;
  hashReciboSha256: string;
}

/** Marcação feita pela equipe (registro "parceria" do CRM) de um imóvel do acervo disponível às parceiras. */
interface ImovelLiberadoParceria {
  id: string;
  imovelId: string;
  imovelCodigo: string;
  percentualComissao: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  status: string;
  validoAte: string | null;
}

export interface DependenciasParceriasRede {
  crm: RepositorioRegistros;
  imobiliaria: Pick<RepositorioImobiliaria, "obterImovelPorChave" | "salvarLead">;
  /** Sessão da equipe; lança ErroHttp 401/403 (statusCode) quando não há sessão ou permissão. */
  sessao: (
    req: FastifyRequest,
    permissao?: string,
  ) => Promise<{ tenantId: string; empresaId: string; usuarioId: string; site: string; gestor: boolean }>;
  /** Resolve o site (chave do link) para tenant e empresa. */
  site: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  urlPublica?: string;
  agora?: () => Date;
}

const TIPO = {
  convite: "parceria_convite",
  parceira: "imobiliaria_parceira",
  token: "parceria_token",
  indicacao: "parceria_indicacao",
  fechamento: "parceria_fechamento",
  liberado: "parceria",
};
const PERMISSAO_GRAVAR = "imobiliaria.lead.gravar";
const VERSAO_TERMO = "co-corretagem-v1";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const novoToken = () => randomBytes(24).toString("base64url"); // 32 caracteres
const tokenValido = (t: string) => /^[A-Za-z0-9_-]{32}$/.test(t);
const iguais = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

class ErroParceria extends Error {
  constructor(
    readonly statusCode: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Texto do termo de co-corretagem montado a partir do convite (o hash do aceite é deste texto). */
function textoTermoParceria(c: ConviteParceriaDb): string {
  return [
    "TERMO DE PARCERIA E CO-CORRETAGEM IMOBILIÁRIA",
    `Versão: ${VERSAO_TERMO}`,
    `Imobiliária parceira: ${c.nomeImobiliaria} (CRECI ${c.creci}).`,
    "1. Objeto: atuação conjunta na intermediação dos imóveis que a imobiliária captadora marcar como disponíveis para parceria (Código Civil, arts. 722 a 729).",
    `2. Comissão: salvo ajuste por escrito no negócio, ${c.percentualComissaoPadrao}% do valor da transação, dividida ${c.splitCaptadorPct}% para a imobiliária captadora e ${c.splitParceiraPct}% para a imobiliária parceira.`,
    "3. Clientes: a parceira indica seus clientes pelo canal da plataforma; a indicação registrada define a origem do cliente. É vedado contatar o proprietário diretamente.",
    "4. Dados pessoais (LGPD): a parceira recebe apenas a ficha pública dos imóveis, sem dados do proprietário nem endereço, e usa os dados dos clientes que indicar só para esta intermediação.",
    "5. Assinatura: o aceite é feito por assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I), com registro de nome, data e hora, IP e SHA-256 deste texto.",
  ].join("\n");
}

// ---------------------------------------------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------------------------------------------

export function registrarParceriasRedeRotas(app: FastifyInstance, deps: DependenciasParceriasRede) {
  const agora = deps.agora ?? (() => new Date());
  const iso = () => agora().toISOString();
  const urlPublica = deps.urlPublica ?? "https://guimaraes.kytto.com.br";

  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status && status >= 400 && status < 500)
        return reply.code(status).send({ ok: false, erro: (e as Error).message });
      if (e instanceof z.ZodError)
        return reply.code(400).send({ ok: false, erro: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
      throw e;
    }
  };
  const semHash = ({ tokenHash: _t, ...c }: ConviteParceriaDb) => c;
  const semSegredo = ({ acessoTokenHash: _a, ...p }: ImobiliariaParceiraDb) => p;

  /** Acha o convite pelo token do link; token inválido, desconhecido, usado ou vencido → 404. */
  async function convitePorToken(token: string, chaveSite: string) {
    if (!tokenValido(token)) throw new ErroParceria(404, "Convite inválido ou expirado.");
    const site = await deps.site(chaveSite);
    if (!site) throw new ErroParceria(404, "Convite inválido ou expirado.");
    const h = hash(token);
    const ref = await deps.crm.transacao(site.tenantId, (tx) =>
      tx.obter<{ tipo: "convite" | "acesso"; id: string; empresaId: string }>(TIPO.token, h),
    );
    if (ref?.tipo !== "convite") throw new ErroParceria(404, "Convite inválido ou expirado.");
    const c = await deps.crm.transacao(site.tenantId, (tx) =>
      tx.obter<ConviteParceriaDb>(TIPO.convite, ref.id, ref.empresaId),
    );
    if (!c || !iguais(c.tokenHash, h) || c.status !== "pendente" || c.validoAte < iso())
      throw new ErroParceria(404, "Convite inválido ou expirado.");
    return { c, tenantId: site.tenantId };
  }

  /** Acha a parceira pelo token de acesso (cabeçalho x-acesso-parceira). Sem token válido → 401. */
  async function parceiraPorToken(req: FastifyRequest) {
    const token = String(req.headers["x-acesso-parceira"] ?? "");
    const chaveSite = String((req.query as { site?: string }).site ?? "");
    const negar = () => new ErroParceria(401, "Acesso de parceira inválido. Use o link recebido no aceite.");
    if (!tokenValido(token) || !chaveSite) throw negar();
    const site = await deps.site(chaveSite);
    if (!site) throw negar();
    const h = hash(token);
    const ref = await deps.crm.transacao(site.tenantId, (tx) =>
      tx.obter<{ tipo: "convite" | "acesso"; id: string; empresaId: string }>(TIPO.token, h),
    );
    if (ref?.tipo !== "acesso") throw negar();
    const p = await deps.crm.transacao(site.tenantId, (tx) =>
      tx.obter<ImobiliariaParceiraDb>(TIPO.parceira, ref.id, ref.empresaId),
    );
    if (p?.status !== "ativa" || !iguais(p.acessoTokenHash, h)) throw negar();
    return { p, tenantId: site.tenantId };
  }

  /** Imóveis do acervo marcados pela equipe como disponíveis para parceria, só com a ficha pública. */
  async function imoveisLiberados(tenantId: string, empresaId: string): Promise<ImovelCompartilhadoParceria[]> {
    const hoje = iso().slice(0, 10);
    const marcados = (
      await deps.crm.transacao(tenantId, (tx) => tx.listar<ImovelLiberadoParceria>(TIPO.liberado, empresaId))
    ).filter((m) => m.status === "disponivel" && (!m.validoAte || m.validoAte >= hoje));
    const lista: ImovelCompartilhadoParceria[] = [];
    for (const m of marcados) {
      const i: Imovel | null = await deps.imobiliaria.obterImovelPorChave(tenantId, empresaId, m.imovelCodigo);
      // Só imóvel real do acervo, publicado; marcação órfã ou imóvel fora do ar não aparece.
      if (i?.status !== "publicado") continue;
      lista.push({
        codigo: i.codigo,
        titulo: i.titulo,
        tipo: i.tipo,
        bairro: i.bairro,
        cidade: i.cidade,
        uf: i.uf,
        precoVenda: i.precoVenda ?? null,
        precoAluguel: i.precoAluguel ?? null,
        quartos: i.quartos,
        suites: i.suites,
        vagas: i.vagas,
        areaConstruida: i.areaConstruida ?? null,
        caracteristicas: i.caracteristicas,
        fotos: [...i.fotos].sort((a, b) => a.ordem - b.ordem).map((f) => ({ url: f.url, legenda: f.legenda })),
        percentualComissao: m.percentualComissao,
        splitCaptadorPct: m.splitCaptadorPct,
        splitParceiraPct: m.splitVendedorPct,
      });
    }
    return lista;
  }

  // 1. Convite (gestão): token aleatório, guardado só como hash; o link sai uma única vez na resposta
  app.post("/api/mercado/parcerias/convites", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, PERMISSAO_GRAVAR);
      if (!s.gestor) throw new ErroParceria(403, "Somente a gestão convida imobiliárias parceiras.");
      const d = z
        .object({
          nomeImobiliaria: z.string().trim().min(3).max(150),
          creci: z.string().trim().min(4).max(30),
          emailContato: z.string().trim().email().max(160).optional(),
          telefoneContato: z.string().trim().min(8).max(30).optional(),
          cidade: z.string().trim().min(2).max(100),
          percentualComissaoPadrao: z.number().min(0.5).max(20),
          splitCaptadorPct: z.number().min(1).max(99),
          validadeDias: z.number().int().min(1).max(90).default(15),
        })
        .refine((x) => x.emailContato || x.telefoneContato, "Informe um contato (e-mail ou telefone).")
        .parse(req.body);
      const token = novoToken();
      const c: ConviteParceriaDb = {
        id: randomUUID(),
        tokenHash: hash(token),
        empresaId: s.empresaId,
        nomeImobiliaria: d.nomeImobiliaria,
        creci: d.creci,
        emailContato: d.emailContato ?? null,
        telefoneContato: d.telefoneContato ?? null,
        cidade: d.cidade,
        percentualComissaoPadrao: d.percentualComissaoPadrao,
        splitCaptadorPct: d.splitCaptadorPct,
        splitParceiraPct: 100 - d.splitCaptadorPct,
        status: "pendente",
        validoAte: new Date(agora().getTime() + d.validadeDias * 86_400_000).toISOString(),
        criadoEm: iso(),
        criadoPor: s.usuarioId,
      };
      await deps.crm.transacao(s.tenantId, async (tx) => {
        await tx.salvar(TIPO.convite, c.id, s.empresaId, c);
        await tx.salvar(TIPO.token, c.tokenHash, s.empresaId, { tipo: "convite", id: c.id, empresaId: s.empresaId });
      });
      return reply.code(201).send({
        ok: true,
        convite: semHash(c),
        linkAceite: `${urlPublica}/parcerias/aceitar/${token}?site=${encodeURIComponent(s.site)}`,
        aviso: "O link aparece só agora; o servidor guarda apenas o hash do token.",
      });
    }),
  );

  app.get("/api/mercado/parcerias/convites", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, PERMISSAO_GRAVAR);
      if (!s.gestor) throw new ErroParceria(403, "Somente a gestão vê os convites de parceria.");
      const convites = await deps.crm.transacao(s.tenantId, (tx) =>
        tx.listar<ConviteParceriaDb>(TIPO.convite, s.empresaId),
      );
      return { ok: true, convites: convites.map(semHash) };
    }),
  );

  // 2. Link público do convite: a parceira lê o termo antes de aceitar
  app.get("/api/publico/parcerias/convites/:token", (req, reply) =>
    tratar(reply, async () => {
      const { c } = await convitePorToken(
        String((req.params as { token: string }).token),
        String((req.query as { site?: string }).site ?? ""),
      );
      const textoTermo = textoTermoParceria(c);
      return {
        ok: true,
        convite: {
          nomeImobiliaria: c.nomeImobiliaria,
          creci: c.creci,
          percentualComissaoPadrao: c.percentualComissaoPadrao,
          splitCaptadorPct: c.splitCaptadorPct,
          splitParceiraPct: c.splitParceiraPct,
          validoAte: c.validoAte,
        },
        termo: { versao: VERSAO_TERMO, texto: textoTermo, hashSha256: hash(textoTermo) },
      };
    }),
  );

  // 3. Aceite: registra quem, quando, IP e SHA-256 do termo; devolve o acesso da parceira uma única vez
  app.post("/api/publico/parcerias/convites/:token/aceitar", (req, reply) =>
    tratar(reply, async () => {
      const { c, tenantId } = await convitePorToken(
        String((req.params as { token: string }).token),
        String((req.query as { site?: string }).site ?? ""),
      );
      const d = z
        .object({
          nomeResponsavel: z.string().trim().min(3).max(120),
          // Lei 14.063/2020: o aceite identifica o responsável legal da parceira (CPF ou CNPJ).
          documento: z
            .string()
            .trim()
            .refine((v) => [11, 14].includes(v.replace(/\D/g, "").length), "Informe o CPF ou CNPJ do responsável."),
          creci: z.string().trim().min(4).max(30),
          chavePixRepasse: z.string().trim().min(3).max(140).optional(),
          hashTermo: z.string().regex(/^[0-9a-f]{64}$/),
          concordo: z.literal(true),
        })
        .parse(req.body);
      const textoTermo = textoTermoParceria(c);
      const hashTermo = hash(textoTermo);
      if (d.hashTermo !== hashTermo)
        throw new ErroParceria(409, "O termo mudou desde que foi aberto. Recarregue o link e leia novamente.");
      const tokenAcesso = novoToken();
      const soCreci = (v: string) => v.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
      // O CRECI do aceite precisa ser o mesmo do convite feito pela gestão.
      if (c.creci && soCreci(d.creci) !== soCreci(c.creci))
        throw new ErroParceria(409, "O CRECI informado não confere com o do convite.");
      const em = iso();
      const parceira: ImobiliariaParceiraDb = {
        id: randomUUID(),
        empresaId: c.empresaId,
        conviteId: c.id,
        nomeImobiliaria: c.nomeImobiliaria,
        creci: d.creci,
        emailContato: c.emailContato,
        telefoneContato: c.telefoneContato,
        chavePixRepasse: d.chavePixRepasse ?? null,
        percentualComissaoPadrao: c.percentualComissaoPadrao,
        splitCaptadorPct: c.splitCaptadorPct,
        splitParceiraPct: c.splitParceiraPct,
        acessoTokenHash: hash(tokenAcesso),
        status: "ativa",
        aceite: {
          versaoTermo: VERSAO_TERMO,
          textoTermo,
          hashTermoSha256: hashTermo,
          aceitoPorNome: d.nomeResponsavel,
          aceitoPorDocumento: d.documento.replace(/\D/g, ""),
          creciInformado: d.creci,
          ip: req.ip || null,
          userAgent: String(req.headers["user-agent"] ?? "").slice(0, 200) || null,
          aceitoEm: em,
          tipoAssinatura: "eletronica_simples",
        },
        criadoEm: em,
        atualizadoEm: em,
      };
      await deps.crm.transacao(tenantId, async (tx) => {
        await tx.salvar(TIPO.parceira, parceira.id, c.empresaId, parceira);
        await tx.salvar(TIPO.token, parceira.acessoTokenHash, c.empresaId, {
          tipo: "acesso",
          id: parceira.id,
          empresaId: c.empresaId,
        });
        await tx.salvar(TIPO.convite, c.id, c.empresaId, {
          ...c,
          status: "aceito",
          aceitoEm: em,
          parceiroId: parceira.id,
        });
      });
      return {
        ok: true,
        parceiroId: parceira.id,
        aceite: { hashTermoSha256: hashTermo, aceitoEm: em, tipoAssinatura: "eletronica_simples" },
        tokenAcesso,
        aviso: "Guarde o token de acesso: ele aparece só agora e dá acesso aos imóveis liberados para parceria.",
      };
    }),
  );

  // 4. Imóveis liberados para a parceira (sem proprietário nem endereço)
  app.get("/api/publico/parcerias/imoveis", (req, reply) =>
    tratar(reply, async () => {
      const { p, tenantId } = await parceiraPorToken(req);
      const imoveis = await imoveisLiberados(tenantId, p.empresaId);
      return { ok: true, imoveis, total: imoveis.length };
    }),
  );

  // Visão da equipe: o mesmo recorte que a parceira recebe
  app.get("/api/mercado/parcerias/catalogo-compartilhado", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req);
      const imoveis = await imoveisLiberados(s.tenantId, s.empresaId);
      return { ok: true, imoveis, total: imoveis.length };
    }),
  );

  // 5. Indicação da parceira: vira pedido no funil com origem "parceria" e o split acordado
  app.post("/api/publico/parcerias/indicacoes", (req, reply) =>
    tratar(reply, async () => {
      const { p, tenantId } = await parceiraPorToken(req);
      const d = z
        .object({
          nomeCliente: z.string().trim().min(3).max(120),
          telefoneCliente: z.string().trim().min(10).max(20),
          emailCliente: z.string().trim().email().max(160).optional(),
          imovelCodigo: z.string().trim().min(1).max(40).optional(),
          mensagem: z.string().trim().max(1000).optional(),
          /** A parceira declara que o cliente autorizou o contato da imobiliária. */
          consentimentoCliente: z.literal(true),
        })
        .parse(req.body);
      let percentualComissao = p.percentualComissaoPadrao;
      let splitCaptadorPct = p.splitCaptadorPct;
      let splitParceiraPct = p.splitParceiraPct;
      let imovel: Imovel | null = null;
      if (d.imovelCodigo) {
        const liberado = (await imoveisLiberados(tenantId, p.empresaId)).find(
          (i) => i.codigo.toUpperCase() === d.imovelCodigo!.toUpperCase(),
        );
        if (!liberado) throw new ErroParceria(404, "Imóvel não está disponível para parceria.");
        percentualComissao = liberado.percentualComissao;
        splitCaptadorPct = liberado.splitCaptadorPct;
        splitParceiraPct = liberado.splitParceiraPct;
        imovel = await deps.imobiliaria.obterImovelPorChave(tenantId, p.empresaId, liberado.codigo);
      }
      const momento = agora();
      const leadId = randomUUID();
      const lead: Lead = {
        id: leadId,
        protocolo: `PAR-${momento.getUTCFullYear()}-${leadId.slice(0, 8).toUpperCase()}`,
        tenantId,
        empresaId: p.empresaId,
        tipo: "contato",
        status: "novo",
        imovelId: imovel?.id ?? null,
        imovelCodigo: imovel?.codigo ?? null,
        nome: d.nomeCliente,
        telefone: d.telefoneCliente.replace(/\D/g, ""),
        email: d.emailCliente?.toLowerCase() ?? null,
        mensagem: d.mensagem ?? null,
        visita: null,
        proposta: null,
        encomenda: null,
        anuncio: null,
        consentimentoContato: true,
        consentimentoGrupo: false,
        // O tipo do módulo ainda não lista "parceria"; a coluna é texto livre e a origem fica registrada também no utm.
        origem: "parceria",
        utm: {
          origem: "parceria",
          parceiroId: p.id,
          splitCaptadorPct: String(splitCaptadorPct),
          splitParceiraPct: String(splitParceiraPct),
          percentualComissao: String(percentualComissao),
        },
        responsavelId: null,
        observacoesInternas: `Indicação da parceira ${p.nomeImobiliaria} (CRECI ${p.creci}). Split ${splitCaptadorPct}/${splitParceiraPct} sobre ${percentualComissao}%.`,
        criadoEm: momento,
        atualizadoEm: momento,
      };
      await deps.imobiliaria.salvarLead(lead);
      const indicacao: IndicacaoClienteParceriaDb = {
        id: randomUUID(),
        empresaId: p.empresaId,
        parceiroId: p.id,
        nomeParceira: p.nomeImobiliaria,
        creciParceira: p.creci,
        imovelCodigo: lead.imovelCodigo,
        leadId,
        protocolo: lead.protocolo,
        splitCaptadorPct,
        splitParceiraPct,
        percentualComissao,
        status: "novo",
        criadoEm: momento.toISOString(),
        atualizadoEm: momento.toISOString(),
      };
      await deps.crm.transacao(tenantId, (tx) => tx.salvar(TIPO.indicacao, indicacao.id, p.empresaId, indicacao));
      return reply.code(201).send({
        ok: true,
        indicacaoId: indicacao.id,
        protocolo: lead.protocolo,
        split: { splitCaptadorPct, splitParceiraPct, percentualComissao },
      });
    }),
  );

  // 6. Fechamento com rateio e recibo verificável (equipe)
  app.post("/api/mercado/parcerias/fechar-negocio", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, PERMISSAO_GRAVAR);
      if (!s.gestor) throw new ErroParceria(403, "Somente a gestão registra fechamento e rateio de comissão.");
      const d = z
        .object({
          indicacaoId: z.string().uuid().optional(),
          parceiroId: z.string().uuid(),
          imovelCodigo: z.string().trim().min(1).max(40),
          imovelTitulo: z.string().trim().min(2).max(140),
          tipoNegocio: z.enum(["venda", "locacao"]).default("venda"),
          valorTransacaoCentavos: z.number().int().positive(),
          percentualComissaoTotal: z.number().positive().max(20),
          splitCaptadorPct: z.number().min(1).max(99),
        })
        .parse(req.body);
      const parceira = await deps.crm.transacao(s.tenantId, (tx) =>
        tx.obter<ImobiliariaParceiraDb>(TIPO.parceira, d.parceiroId, s.empresaId),
      );
      if (!parceira) throw new ErroParceria(404, "Imobiliária parceira não encontrada.");
      if (d.indicacaoId) {
        const ind = await deps.crm.transacao(s.tenantId, (tx) =>
          tx.obter<IndicacaoClienteParceriaDb>(TIPO.indicacao, d.indicacaoId!, s.empresaId),
        );
        if (!ind || ind.parceiroId !== parceira.id)
          throw new ErroParceria(404, "Indicação não encontrada para esta parceira.");
      }
      const comissaoTotalCentavos = Math.round(d.valorTransacaoCentavos * (d.percentualComissaoTotal / 100));
      const valorSplitCaptadorCentavos = Math.round(comissaoTotalCentavos * (d.splitCaptadorPct / 100));
      const valorSplitParceiraCentavos = comissaoTotalCentavos - valorSplitCaptadorCentavos;
      const em = iso();
      const id = randomUUID();
      const hashReciboSha256 = hash(
        `${id}|${d.imovelCodigo}|${d.valorTransacaoCentavos}|${comissaoTotalCentavos}|${valorSplitParceiraCentavos}|${em}`,
      );
      const fechamento: FechamentoParceriaRecibo = {
        id,
        empresaId: s.empresaId,
        indicacaoId: d.indicacaoId,
        parceiroId: parceira.id,
        nomeParceira: parceira.nomeImobiliaria,
        creciParceira: parceira.creci,
        imovelCodigo: d.imovelCodigo,
        imovelTitulo: d.imovelTitulo,
        tipoNegocio: d.tipoNegocio,
        valorTransacaoCentavos: d.valorTransacaoCentavos,
        comissaoTotalCentavos,
        valorSplitCaptadorCentavos,
        valorSplitParceiraCentavos,
        chavePixParceira: parceira.chavePixRepasse,
        statusRepasse: "pendente",
        dataFechamento: em,
        registradoPor: s.usuarioId,
        hashReciboSha256,
      };
      await deps.crm.transacao(s.tenantId, async (tx) => {
        await tx.salvar(TIPO.fechamento, id, s.empresaId, fechamento);
        if (d.indicacaoId) {
          const ind = await tx.obter<IndicacaoClienteParceriaDb>(TIPO.indicacao, d.indicacaoId, s.empresaId);
          if (ind)
            await tx.salvar(TIPO.indicacao, ind.id, s.empresaId, { ...ind, status: "fechado", atualizadoEm: em });
        }
      });
      return { ok: true, fechamento };
    }),
  );

  // 7. Painel da equipe
  app.get("/api/mercado/parcerias/painel", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, PERMISSAO_GRAVAR);
      if (!s.gestor) throw new ErroParceria(403, "Somente a gestão vê o painel e as comissões das parcerias.");
      const [parceiras, convites, indicacoes, fechamentos] = await deps.crm.transacao(
        s.tenantId,
        async (tx) =>
          [
            await tx.listar<ImobiliariaParceiraDb>(TIPO.parceira, s.empresaId),
            await tx.listar<ConviteParceriaDb>(TIPO.convite, s.empresaId),
            await tx.listar<IndicacaoClienteParceriaDb>(TIPO.indicacao, s.empresaId),
            await tx.listar<FechamentoParceriaRecibo>(TIPO.fechamento, s.empresaId),
          ] as const,
      );
      const totalIndicacoes = indicacoes.length;
      const totalFechadas = fechamentos.length;
      return {
        ok: true,
        metricas: {
          parceirasAtivas: parceiras.filter((p) => p.status === "ativa").length,
          convitesPendentes: convites.filter((c) => c.status === "pendente").length,
          totalIndicacoes,
          totalFechadas,
          taxaConversaoPct: totalIndicacoes > 0 ? Math.round((totalFechadas / totalIndicacoes) * 1000) / 10 : null,
          totalRepassesPendentesCentavos: fechamentos
            .filter((f) => f.statusRepasse === "pendente")
            .reduce((acc, f) => acc + f.valorSplitParceiraCentavos, 0),
        },
        parceiras: parceiras.map(semSegredo),
        ultimasIndicacoes: indicacoes.slice(-10).reverse(),
        ultimosFechamentos: fechamentos.slice(-10).reverse(),
      };
    }),
  );
}
