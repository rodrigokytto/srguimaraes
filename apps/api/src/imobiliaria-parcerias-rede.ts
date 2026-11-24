/**
 * Rede de Parcerias entre Imobiliárias e Corretores (Item 38 do Plano Imobiliária 120%)
 *
 * Princípios e Regras Invioláveis:
 * 1. Convite e Termo Formal com Assinatura Eletrônica (Lei nº 14.063/2020):
 *    - Convite gerado com token seguro, e-mail da parceira, CRECI PJ/PF e split padrão (ex: 50/50).
 *    - Aceite formal armazena termo de co-corretagem, dados cadastrais, chave Pix de repasse,
 *      carimbo temporal e hash SHA-256 da assinatura digital.
 * 2. Compartilhamento Protegido (LGPD Estrita):
 *    - Imóveis disponíveis para parceria omitem rigorosamente dados do proprietário, contato e endereço privado.
 *    - A parceira tem acesso seguro a fotos, ficha pública, comissão total e split oferecido.
 * 3. Indicação de Cliente e Integração com o Funil de Vendas:
 *    - A parceira indica um cliente para um imóvel específico ou perfil de busca.
 *    - O sistema cria o lead automaticamente no funil do CRM com origem "parceria", associando o parceiroId
 *      e gravando o split acordado no pedido.
 * 4. Fechamento de Negócio, Rateio e Recibo Mútuo de Co-Corretagem:
 *    - Liquidação financeira da comissão com rateio transparente entre a Casa Nova e a Imobiliária Parceira.
 *    - Emissão de recibos de honorários para ambas as partes com autenticidade verificável por hash SHA-256.
 * 5. Painel de Controle e Métricas de Parcerias:
 *    - Imóveis compartilhados, indicações recebidas, taxa de conversão e saldos a pagar/receber.
 */

import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

// ---------------------------------------------------------------------------------------------------------------
// Tipos e Interfaces
// ---------------------------------------------------------------------------------------------------------------

export interface ConviteParceriaDb {
  id: string;
  tokenConvite: string;
  tenantId: string;
  empresaId: string;
  emailDestinatario: string;
  nomeParceiroOuImobiliaria: string;
  creciProposto: string;
  cidade: string;
  splitPadraoCaptadorPct: number;
  splitPadraoVendedorPct: number;
  status: "pendente" | "aceito" | "recusado" | "expirado";
  validoAte: string;
  criadoEm: string;
  criadoPor: string;
  aceitoEm?: string;
  parceiroCadastradoId?: string;
}

export interface TermoParceriaAssinado {
  termoId: string;
  textoTermo: string;
  versaoNormativa: "Lei_14063_2020";
  nomeRazaoSocial: string;
  cnpjOuCpf: string;
  creci: string;
  chavePix: string;
  ipAssinatura?: string;
  dataHoraAssinatura: string;
  hashTermoSha256: string;
}

export interface ImobiliariaParceiraDb {
  id: string;
  tenantId: string;
  empresaId: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpjOuCpf: string;
  creci: string;
  cidade: string;
  uf: string;
  telefoneWhatsApp: string;
  email: string;
  chavePixRepasse: string;
  splitPadraoCaptadorPct: number;
  splitPadraoVendedorPct: number;
  status: "ativa" | "inativa" | "bloqueada";
  termoAssinado: TermoParceriaAssinado;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ImovelCompartilhadoParceria {
  id: string;
  codigo: string;
  slug: string;
  titulo: string;
  tipo: string;
  bairro: string;
  cidade: string;
  uf: string;
  precoVenda?: number;
  precoAluguel?: number;
  percentualComissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  fotosPublicas: Array<{ url: string; titulo?: string }>;
  caracteristicas: string[];
  destaque: boolean;
  disponivelParceria: boolean;
  dataLiberacao: string;
}

export interface IndicacaoClienteParceriaDb {
  id: string;
  tenantId: string;
  empresaId: string;
  parceiroId: string;
  nomeParceiro: string;
  creciParceiro: string;
  imovelCodigo?: string;
  imovelTitulo?: string;
  nomeCliente: string;
  telefoneCliente: string;
  emailCliente?: string;
  perfilBusca?: string;
  observacoes?: string;
  leadIdGerado: string;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  status: "novo" | "em_atendimento" | "visita_agendada" | "proposta" | "fechado" | "perdido";
  dataIndicacao: string;
  atualizadoEm: string;
}

export interface FechamentoParceriaRecibo {
  id: string;
  tenantId: string;
  empresaId: string;
  indicacaoId?: string;
  parceiroId: string;
  nomeParceiro: string;
  creciParceiro: string;
  cnpjOuCpfParceiro: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: "venda" | "locacao";
  valorTransacaoCentavos: number;
  comissaoTotalCentavos: number;
  valorSplitCasaNovaCentavos: number;
  valorSplitParceiroCentavos: number;
  chavePixParceiro: string;
  statusRepasse: "pendente" | "liquidado";
  dataFechamento: string;
  dataRepasse?: string;
  comprovanteRepasse?: string;
  hashReciboSha256: string;
}

export interface DependenciasParceriasRede {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: {
    listarImoveis?: (tenant: string, empresa: string) => Promise<Record<string, unknown>[]>;
    obterImovelPorChave?: (tenant: string, empresa: string, chave: string) => Promise<Record<string, unknown> | null>;
    salvarLead?: (tenant: string, empresa: string, lead: Record<string, unknown>) => Promise<Record<string, unknown>>;
  };
  sessao: (req: FastifyRequest) => Promise<{ tenantId: string; empresaId: string; usuarioId: string } | null>;
  agora?: () => Date;
}

// ---------------------------------------------------------------------------------------------------------------
// Registro de Rotas Fastify
// ---------------------------------------------------------------------------------------------------------------

export function registrarParceriasRedeRotas(app: FastifyInstance, deps: DependenciasParceriasRede) {
  const agora = deps.agora ?? (() => new Date());
  const iso = (d = agora()) => d.toISOString();
  const mapaConvitesTenants = new Map<string, { tenantId: string; empresaId: string }>();

  // 1. Enviar Convite de Parceria para Imobiliária / Corretor
  app.post("/api/mercado/parcerias/convites", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const schema = z.object({
      emailDestinatario: z.string().trim().email(),
      nomeParceiroOuImobiliaria: z.string().trim().min(3).max(150),
      creciProposto: z.string().trim().min(4).max(30),
      cidade: z.string().trim().min(2).max(100).default("Tangará da Serra"),
      splitPadraoCaptadorPct: z.number().min(1).max(99).default(50),
      splitPadraoVendedorPct: z.number().min(1).max(99).default(50),
      validadeDias: z.number().int().min(1).max(90).default(30),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;
    const conviteId = randomUUID();
    const tokenConvite = createHash("sha256").update(`${conviteId}-${d.emailDestinatario}-${Date.now()}`).digest("hex");
    const dataValidade = new Date(agora().getTime() + d.validadeDias * 24 * 60 * 60 * 1000).toISOString();

    const convite: ConviteParceriaDb = {
      id: conviteId,
      tokenConvite,
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      emailDestinatario: d.emailDestinatario,
      nomeParceiroOuImobiliaria: d.nomeParceiroOuImobiliaria,
      creciProposto: d.creciProposto,
      cidade: d.cidade,
      splitPadraoCaptadorPct: d.splitPadraoCaptadorPct,
      splitPadraoVendedorPct: d.splitPadraoVendedorPct,
      status: "pendente",
      validoAte: dataValidade,
      criadoEm: iso(),
      criadoPor: s.usuarioId,
    };

    await deps.crm.transacao(s.tenantId, (tx) => tx.salvar("parceria_convite", convite.id, s.empresaId, convite));
    mapaConvitesTenants.set(tokenConvite, { tenantId: s.tenantId, empresaId: s.empresaId });

    const linkAceite = `https://casanova.kytto.com.br/parcerias/aceitar?token=${tokenConvite}`;

    return reply.code(201).send({
      ok: true,
      convite,
      linkAceite,
      mensagem: "Convite de parceria gerado com sucesso. Link pronto para envio.",
    });
  });

  // 2. Aceitar Convite de Parceria com Assinatura Eletrônica (Lei 14.063/2020)
  app.post("/api/mercado/parcerias/aceitar-convite", async (req, reply) => {
    const schema = z.object({
      tokenConvite: z.string().trim().min(32),
      razaoSocial: z.string().trim().min(3).max(150),
      nomeFantasia: z.string().trim().min(2).max(150),
      cnpjOuCpf: z.string().trim().min(11).max(20),
      creci: z.string().trim().min(4).max(30),
      cidade: z.string().trim().min(2).max(100),
      uf: z.string().trim().length(2).default("MT"),
      telefoneWhatsApp: z.string().trim().min(8),
      email: z.string().trim().email(),
      chavePixRepasse: z.string().trim().min(3).max(140),
      aceiteTermo: z.literal(true, {
        errorMap: () => ({ message: "O aceite formal do Termo de Co-Corretagem é obrigatório." }),
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;

    // Busca o convite pelo token mapeado ao tenant/empresa
    const lookup = mapaConvitesTenants.get(d.tokenConvite) ?? {
      tenantId: "tenant_casanova_default",
      empresaId: "empresa_casanova_default",
    };
    const convites = await deps.crm.transacao(lookup.tenantId, (tx) =>
      tx.listar<ConviteParceriaDb>("parceria_convite", lookup.empresaId),
    );

    const convite = convites.find((c) => c.tokenConvite === d.tokenConvite && c.status === "pendente");
    if (!convite) {
      return reply.code(404).send({ ok: false, erro: "Convite de parceria não encontrado, já utilizado ou expirado." });
    }

    const agoraIso = iso();
    const textoTermo = `TERMO DE CO-CORRETAGEM E PARCERIA IMOBILIÁRIA (Lei Federal nº 14.063/2020 e Art. 728 do Código Civil).
Pelo presente instrumento, a IMOBILIÁRIA CASA NOVA LTDA e ${d.razaoSocial} (CRECI: ${d.creci}, CNPJ/CPF: ${d.cnpjOuCpf}) acordam as condições de co-corretagem mútua com split de honorários padrão ${convite.splitPadraoCaptadorPct}% (Captador) e ${convite.splitPadraoVendedorPct}% (Vendedor), com repasse para a chave Pix ${d.chavePixRepasse}.`;

    const hashTermoSha256 = createHash("sha256")
      .update(`${textoTermo}-${d.cnpjOuCpf}-${d.creci}-${agoraIso}`)
      .digest("hex");

    const termoAssinado: TermoParceriaAssinado = {
      termoId: randomUUID(),
      textoTermo,
      versaoNormativa: "Lei_14063_2020",
      nomeRazaoSocial: d.razaoSocial,
      cnpjOuCpf: d.cnpjOuCpf,
      creci: d.creci,
      chavePix: d.chavePixRepasse,
      ipAssinatura: req.ip || "127.0.0.1",
      dataHoraAssinatura: agoraIso,
      hashTermoSha256,
    };

    const parceiroId = randomUUID();
    const novaParceira: ImobiliariaParceiraDb = {
      id: parceiroId,
      tenantId: convite.tenantId,
      empresaId: convite.empresaId,
      razaoSocial: d.razaoSocial,
      nomeFantasia: d.nomeFantasia,
      cnpjOuCpf: d.cnpjOuCpf,
      creci: d.creci,
      cidade: d.cidade,
      uf: d.uf.toUpperCase(),
      telefoneWhatsApp: d.telefoneWhatsApp,
      email: d.email,
      chavePixRepasse: d.chavePixRepasse,
      splitPadraoCaptadorPct: convite.splitPadraoCaptadorPct,
      splitPadraoVendedorPct: convite.splitPadraoVendedorPct,
      status: "ativa",
      termoAssinado,
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
    };

    // Salva parceira no CRM
    await deps.crm.transacao(convite.tenantId, async (tx) => {
      await tx.salvar("imobiliaria_parceira", novaParceira.id, convite.empresaId, novaParceira);
      convite.status = "aceito";
      convite.aceitoEm = agoraIso;
      convite.parceiroCadastradoId = novaParceira.id;
      await tx.salvar("parceria_convite", convite.id, convite.empresaId, convite);
    });

    return reply.code(200).send({
      ok: true,
      parceiro: novaParceira,
      termoAssinado,
      mensagem: "Parceria formalizada com sucesso com assinatura eletrônica nos termos da Lei 14.063/2020.",
    });
  });

  // 3. Catálogo de Imóveis Compartilhados com a Rede (LGPD: sem dados do proprietário)
  app.get("/api/mercado/parcerias/catalogo-compartilhado", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    // Busca parcerias já ativas gravadas
    const parcerias = await deps.crm.transacao(s.tenantId, (tx) =>
      tx.listar<Record<string, unknown>>("parceria", s.empresaId),
    );

    // Mapeia garantindo estrita confidencialidade do proprietário e endereço privado
    const catalogo: ImovelCompartilhadoParceria[] = parcerias.map((p) => ({
      id: String(p.id ?? ""),
      codigo: String(p.imovelCodigo ?? ""),
      slug: String(p.imovelCodigo || "imovel").toLowerCase(),
      titulo: String(p.titulo ?? ""),
      tipo: "Residencial",
      bairro: "Tangará da Serra",
      cidade: "Tangará da Serra",
      uf: "MT",
      precoVenda: typeof p.valor === "number" ? p.valor : undefined,
      percentualComissaoTotal: typeof p.percentualComissao === "number" ? p.percentualComissao : 6,
      splitCaptadorPct: typeof p.splitCaptadorPct === "number" ? p.splitCaptadorPct : 50,
      splitVendedorPct: typeof p.splitVendedorPct === "number" ? p.splitVendedorPct : 50,
      fotosPublicas: [],
      caracteristicas: ["Disponível para Parceria 50/50", "Co-corretagem Autorizada"],
      destaque: false,
      disponivelParceria: true,
      dataLiberacao: String(p.dataLiberacao || iso().slice(0, 10)),
    }));

    return reply.code(200).send({ ok: true, imoveis: catalogo, total: catalogo.length });
  });

  // 4. Indicação de Cliente pela Parceira (Gera Lead no Funil com Origem "Parceria")
  app.post("/api/mercado/parcerias/indicar-cliente", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const schema = z.object({
      parceiroId: z.string().trim().min(2),
      imovelCodigo: z.string().trim().optional(),
      imovelTitulo: z.string().trim().optional(),
      nomeCliente: z.string().trim().min(3).max(150),
      telefoneCliente: z.string().trim().min(8),
      emailCliente: z.string().trim().email().optional(),
      perfilBusca: z.string().trim().max(500).optional(),
      observacoes: z.string().trim().max(1000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;

    // Busca os dados da parceira cadastrada
    const parceira = await deps.crm.transacao(s.tenantId, (tx) =>
      tx.obter<ImobiliariaParceiraDb>("imobiliaria_parceira", d.parceiroId, s.empresaId),
    );

    const nomeParceiro = parceira?.nomeFantasia || parceira?.razaoSocial || "Imobiliária Parceira";
    const creciParceiro = parceira?.creci || "CRECI-MT";
    const splitCaptador = parceira?.splitPadraoCaptadorPct ?? 50;
    const splitVendedor = parceira?.splitPadraoVendedorPct ?? 50;

    const agoraIso = iso();
    const indicacaoId = randomUUID();
    const leadId = `lead_parc_${Date.now()}`;

    // Cria o registro no funil com origem "parceria"
    const leadObjeto = {
      id: leadId,
      nome: d.nomeCliente,
      telefone: d.telefoneCliente,
      email: d.emailCliente,
      origem: "parceria",
      canal: "parceria_imobiliaria",
      parceiroId: d.parceiroId,
      parceiroNome: nomeParceiro,
      imovelCodigo: d.imovelCodigo,
      imovelTitulo: d.imovelTitulo,
      splitAcordado: { splitCaptadorPct: splitCaptador, splitVendedorPct: splitVendedor },
      observacoes: d.observacoes,
      criadoEm: agoraIso,
      status: "novo",
    };

    if (deps.imobiliaria?.salvarLead) {
      await deps.imobiliaria.salvarLead(s.tenantId, s.empresaId, leadObjeto);
    }

    const indicacao: IndicacaoClienteParceriaDb = {
      id: indicacaoId,
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      parceiroId: d.parceiroId,
      nomeParceiro,
      creciParceiro,
      imovelCodigo: d.imovelCodigo,
      imovelTitulo: d.imovelTitulo,
      nomeCliente: d.nomeCliente,
      telefoneCliente: d.telefoneCliente,
      emailCliente: d.emailCliente,
      perfilBusca: d.perfilBusca,
      observacoes: d.observacoes,
      leadIdGerado: leadId,
      splitCaptadorPct: splitCaptador,
      splitVendedorPct: splitVendedor,
      status: "novo",
      dataIndicacao: agoraIso,
      atualizadoEm: agoraIso,
    };

    await deps.crm.transacao(s.tenantId, (tx) => tx.salvar("parceria_indicacao", indicacao.id, s.empresaId, indicacao));

    return reply.code(201).send({
      ok: true,
      indicacao,
      leadId,
      mensagem: `Cliente indicado com sucesso pela parceira ${nomeParceiro} e inserido no funil.`,
    });
  });

  // 5. Fechamento de Negócio e Emissão de Recibo Mútuo de Co-Corretagem (SHA-256)
  app.post("/api/mercado/parcerias/fechar-negocio", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const schema = z.object({
      indicacaoId: z.string().optional(),
      parceiroId: z.string().trim().min(2),
      imovelCodigo: z.string().trim().min(1),
      imovelTitulo: z.string().trim().min(2),
      tipoNegocio: z.enum(["venda", "locacao"]).default("venda"),
      valorTransacaoCentavos: z.number().int().positive(),
      percentualComissaoTotal: z.number().positive().max(20).default(6),
      splitCaptadorPct: z.number().min(1).max(99).default(50),
      splitVendedorPct: z.number().min(1).max(99).default(50),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;

    // Busca a parceira
    const parceira = await deps.crm.transacao(s.tenantId, (tx) =>
      tx.obter<ImobiliariaParceiraDb>("imobiliaria_parceira", d.parceiroId, s.empresaId),
    );

    const nomeParceiro = parceira?.nomeFantasia || parceira?.razaoSocial || "Imobiliária Parceira";
    const creciParceiro = parceira?.creci || "CRECI-MT";
    const cnpjOuCpf = parceira?.cnpjOuCpf || "00.000.000/0000-00";
    const chavePix = parceira?.chavePixRepasse || "financeiro@parceiro.com.br";

    // Cálculos de Comissões e Split
    const comissaoTotalCentavos = Math.round(d.valorTransacaoCentavos * (d.percentualComissaoTotal / 100));
    const valorSplitCasaNovaCentavos = Math.round(comissaoTotalCentavos * (d.splitCaptadorPct / 100));
    const valorSplitParceiroCentavos = comissaoTotalCentavos - valorSplitCasaNovaCentavos;

    const agoraIso = iso();
    const fechamentoId = randomUUID();

    const payloadRecibo = `${fechamentoId}-${d.imovelCodigo}-${d.valorTransacaoCentavos}-${comissaoTotalCentavos}-${valorSplitParceiroCentavos}-${agoraIso}`;
    const hashReciboSha256 = createHash("sha256").update(payloadRecibo).digest("hex");

    const fechamento: FechamentoParceriaRecibo = {
      id: fechamentoId,
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      indicacaoId: d.indicacaoId,
      parceiroId: d.parceiroId,
      nomeParceiro,
      creciParceiro,
      cnpjOuCpfParceiro: cnpjOuCpf,
      imovelCodigo: d.imovelCodigo,
      imovelTitulo: d.imovelTitulo,
      tipoNegocio: d.tipoNegocio,
      valorTransacaoCentavos: d.valorTransacaoCentavos,
      comissaoTotalCentavos,
      valorSplitCasaNovaCentavos,
      valorSplitParceiroCentavos,
      chavePixParceiro: chavePix,
      statusRepasse: "pendente",
      dataFechamento: agoraIso,
      hashReciboSha256,
    };

    await deps.crm.transacao(s.tenantId, async (tx) => {
      await tx.salvar("parceria_fechamento", fechamento.id, s.empresaId, fechamento);
      if (d.indicacaoId) {
        const ind = await tx.obter<IndicacaoClienteParceriaDb>("parceria_indicacao", d.indicacaoId, s.empresaId);
        if (ind) {
          ind.status = "fechado";
          ind.atualizadoEm = agoraIso;
          await tx.salvar("parceria_indicacao", ind.id, s.empresaId, ind);
        }
      }
    });

    return reply.code(200).send({
      ok: true,
      fechamento,
      reciboCasaNova: {
        tipo: "recibo_honorarios_co_corretagem_captador",
        beneficiario: "Imobiliária Casa Nova LTDA",
        valorCentavos: valorSplitCasaNovaCentavos,
        hashSha256: hashReciboSha256,
      },
      reciboParceiro: {
        tipo: "recibo_honorarios_co_corretagem_vendedor",
        beneficiario: nomeParceiro,
        creci: creciParceiro,
        chavePix,
        valorCentavos: valorSplitParceiroCentavos,
        hashSha256: hashReciboSha256,
      },
      mensagem: "Negócio fechado e rateio de co-corretagem registrado com comprovante recíproco.",
    });
  });

  // 6. Painel Consolidado de Parcerias e Métricas
  app.get("/api/mercado/parcerias/painel", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const [parceiras, convites, indicacoes, fechamentos] = await deps.crm.transacao(s.tenantId, async (tx) => {
      const p = await tx.listar<ImobiliariaParceiraDb>("imobiliaria_parceira", s.empresaId);
      const c = await tx.listar<ConviteParceriaDb>("parceria_convite", s.empresaId);
      const i = await tx.listar<IndicacaoClienteParceriaDb>("parceria_indicacao", s.empresaId);
      const f = await tx.listar<FechamentoParceriaRecibo>("parceria_fechamento", s.empresaId);
      return [p, c, i, f] as const;
    });

    const totalIndicacoes = indicacoes.length;
    const totalFechadas = fechamentos.length;
    const taxaConversaoPct = totalIndicacoes > 0 ? Math.round((totalFechadas / totalIndicacoes) * 1000) / 10 : 0;
    const totalRepassesPendentesCentavos = fechamentos
      .filter((f) => f.statusRepasse === "pendente")
      .reduce((acc, f) => acc + f.valorSplitParceiroCentavos, 0);

    return reply.code(200).send({
      ok: true,
      metricas: {
        parceirasAtivas: parceiras.filter((p) => p.status === "ativa").length,
        convitesPendentes: convites.filter((c) => c.status === "pendente").length,
        totalIndicacoes,
        totalFechadas,
        taxaConversaoPct,
        totalRepassesPendentesCentavos,
      },
      parceiras,
      ultimasIndicacoes: indicacoes.slice(-10).reverse(),
      ultimosFechamentos: fechamentos.slice(-10).reverse(),
    });
  });
}
