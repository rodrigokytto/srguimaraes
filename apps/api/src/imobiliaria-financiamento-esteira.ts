/**
 * Consultor de Financiamento Imobiliário e Esteira Corban/MCMV (Item 35 do Plano Imobiliária 120%)
 *
 * Princípios e Regras Invioláveis:
 * 1. Simulação com Taxa Real Parametrizada:
 *    - Tabela `taxas_financiamento` mantida no banco de dados pela equipe com histórico, vigência, fonte e data.
 *    - Nunca utiliza taxas fixas hardcoded no código: a simulação consulta a tabela do banco e exibe a fonte e data.
 *    - Alterar a taxa na tabela altera imediatamente o resultado das simulações.
 * 2. Esteira Corban por Proponente:
 *    - Etapas formais: documentos -> análise de crédito no banco -> avaliação de engenharia -> emissão do contrato
 *      -> assinatura -> registro no cartório -> liberação de recursos.
 *    - Checklist de documentos com hash SHA-256, validade e parecer do analista.
 *    - Responsável e cálculo dinâmico de alerta de atraso com base no SLA de cada etapa.
 * 3. Protocolo do Banco Exclusivamente Digitado:
 *    - Nenhum protocolo é gerado de forma automática ou fictícia. Permanece explicitamente pendente até que a
 *      equipe digite o número exato devolvido pelo canal bancário (SIOPI Caixa, Portal BB, Itaú Rede Parceiros).
 * 4. Portal do Cliente:
 *    - Acompanhamento em tempo real da etapa atual, histórico com datas e upload de pendências documentais.
 */

import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

// ---------------------------------------------------------------------------------------------------------------
// Tipos e Interfaces
// ---------------------------------------------------------------------------------------------------------------

export type BancoFinanciamento = "caixa" | "bb" | "itau" | "bradesco" | "santander" | "sicredi" | "sicoob";
export type LinhaFinanciamento = "SBPE" | "MCMV_FAIXA1" | "MCMV_FAIXA2" | "MCMV_FAIXA3";
export type SistemaAmortizacao = "SAC" | "PRICE";

export type EtapaEsteiraCorban =
  | "documentos"
  | "analise_credito_banco"
  | "avaliacao_engenharia"
  | "emissao_contrato"
  | "assinatura"
  | "registro_cartorio"
  | "liberacao_recursos";

export const SLA_DIAS_POR_ETAPA: Record<EtapaEsteiraCorban, number> = {
  documentos: 5,
  analise_credito_banco: 7,
  avaliacao_engenharia: 10,
  emissao_contrato: 5,
  assinatura: 3,
  registro_cartorio: 15,
  liberacao_recursos: 3,
};

export interface TaxaFinanciamentoParametrizada {
  id: string;
  banco: BancoFinanciamento;
  bancoNome: string;
  linha: LinhaFinanciamento;
  taxaNominalAa: number;
  taxaEfetivaAa: number;
  prazoMaximoMeses: number;
  cotaMaximaPct: number;
  vigenciaInicio: string;
  vigenciaFim?: string;
  fonteOficial: string;
  atualizadoEm: string;
  atualizadoPor: string;
  /** Quem cadastrou a taxa pela primeira vez (a última alteração fica em atualizadoPor). */
  cadastradoPor?: string;
  cadastradoEm?: string;
}

/** Taxas de referência do Banco Central (Olinda/BCB), as mesmas que o site já consulta. */
export interface ReferenciaTaxasBcb {
  modalidade: string;
  descricao: string;
  inicio: string;
  fim: string;
  consultadaEm: string;
  fonte: string;
  instituicoes: { instituicao: string; cnpjBase: string; taxaMensal: number; taxaAnual: number }[];
  aviso: string;
}

const TIPO_TAXA = "taxa_financiamento";

/** Taxas cadastradas pela equipe da empresa e vigentes na data (nada é semeado: sem cadastro, lista vazia). */
export async function listarTaxasVigentes(
  repo: RepositorioRegistros,
  tenantId: string,
  empresaId: string,
  hoje: string,
): Promise<TaxaFinanciamentoParametrizada[]> {
  const todas = await repo.transacao(tenantId, (tx) => tx.listar<TaxaFinanciamentoParametrizada>(TIPO_TAXA, empresaId));
  return todas.filter((t) => t.vigenciaInicio.slice(0, 10) <= hoje && (!t.vigenciaFim || t.vigenciaFim >= hoje));
}

export interface ItemDocumentoEsteira {
  id: string;
  categoria: "pessoal" | "renda" | "residencia" | "imovel" | "vendedor";
  titulo: string;
  obrigatorio: boolean;
  status: "pendente" | "enviado" | "em_analise" | "aprovado" | "exigencia";
  nomeArquivo?: string;
  urlArquivo?: string;
  hashSha256?: string;
  validadeDias?: number;
  dataEnvio?: string;
  parecerAnalista?: string;
}

export interface HistoricoEtapaEsteira {
  etapa: EtapaEsteiraCorban;
  dataEntrada: string;
  dataSaida?: string;
  responsavel: string;
  observacoes?: string;
}

export interface PropostaEsteiraCorban {
  id: string;
  tenantId: string;
  empresaId: string;
  clienteId?: string;
  nomeProponente: string;
  cpfProponente: string;
  telefoneWhatsApp: string;
  email: string;
  rendaBrutaMensalCentavos: number;
  fgtsDisponivelCentavos: number;
  codigoImovel: string;
  tituloImovel: string;
  bairroImovel: string;
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  valorFinanciadoCentavos: number;
  prazoMeses: number;
  bancoEscolhido: BancoFinanciamento;
  linhaEscolhida: LinhaFinanciamento;
  sistemaAmortizacao: SistemaAmortizacao;
  taxaAplicadaAa: number;
  fonteTaxa: string;
  dataVigenciaTaxa: string;
  parcelaInicialCentavos: number;
  parcelaFinalCentavos: number;
  comprometimentoRendaPct: number;
  etapaAtual: EtapaEsteiraCorban;
  dataEntradaEtapaAtual: string;
  prazoSlaEtapaAtualDias: number;
  emAtraso: boolean;
  diasAtraso: number;
  responsavelAtual: string;
  protocoloBancoOficial: string | null;
  documentos: ItemDocumentoEsteira[];
  historicoEtapas: HistoricoEtapaEsteira[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface DependenciasFinanciamentoEsteira {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  /** Sessão da equipe; lança ErroHttp 401/403 (ou devolve null) quando não há sessão ou permissão. */
  sessao: (
    req: FastifyRequest,
    permissao?: string,
  ) => Promise<{ tenantId: string; empresaId: string; usuarioId: string; gestor?: boolean } | null>;
  /** Sessão do cliente do Portal: o proponente acompanha só a própria proposta. */
  sessaoCliente?: (req: FastifyRequest) => Promise<{ tenant: string; empresa: string; clienteId: string } | null>;
  /** Taxas de referência do BCB que o site já consulta (mesma função e mesmo cache). */
  referenciasFinanciamento?: () => Promise<ReferenciaTaxasBcb>;
  agora?: () => Date;
}

const PERMISSAO_GRAVAR = "imobiliaria.lead.gravar";

// ---------------------------------------------------------------------------------------------------------------
// Funções de Cálculo Financeiro (SAC e PRICE)
// ---------------------------------------------------------------------------------------------------------------

export function calcularAmortizacao(
  valorFinanciadoCentavos: number,
  taxaAnualPct: number,
  prazoMeses: number,
  sistema: SistemaAmortizacao,
): { parcelaInicialCentavos: number; parcelaFinalCentavos: number } {
  const taxaMensal = taxaAnualPct / 100 / 12;

  if (sistema === "SAC") {
    const amortizacaoMensal = valorFinanciadoCentavos / prazoMeses;
    const jurosInicial = valorFinanciadoCentavos * taxaMensal;
    const parcelaInicialCentavos = Math.round(amortizacaoMensal + jurosInicial);

    const saldoDevedorFinal = amortizacaoMensal;
    const jurosFinal = saldoDevedorFinal * taxaMensal;
    const parcelaFinalCentavos = Math.round(amortizacaoMensal + jurosFinal);

    return { parcelaInicialCentavos, parcelaFinalCentavos };
  }

  // Sistema PRICE (parcela constante)
  const fator = (1 + taxaMensal) ** prazoMeses;
  const parcelaCentavos = Math.round((valorFinanciadoCentavos * (taxaMensal * fator)) / (fator - 1));

  return { parcelaInicialCentavos: parcelaCentavos, parcelaFinalCentavos: parcelaCentavos };
}

export function criarDocumentosPadraoEsteira(): ItemDocumentoEsteira[] {
  return [
    {
      id: "rg_cnh_proponente",
      categoria: "pessoal",
      titulo: "Documento de Identificação (RG/CNH)",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 3650,
    },
    {
      id: "certidao_estado_civil",
      categoria: "pessoal",
      titulo: "Certidão de Estado Civil (Nascimento/Casamento)",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 90,
    },
    {
      id: "comprovante_residencia",
      categoria: "residencia",
      titulo: "Comprovante de Residência Atualizado",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 60,
    },
    {
      id: "holerites_contracheques",
      categoria: "renda",
      titulo: "3 Últimos Holerites / Extratos de Renda",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 60,
    },
    {
      id: "declaracao_irpf_recibo",
      categoria: "renda",
      titulo: "Declaração de IRPF com Recibo de Entrega",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 365,
    },
    {
      id: "extrato_fgts",
      categoria: "renda",
      titulo: "Extrato Analítico FGTS",
      obrigatorio: false,
      status: "pendente",
      validadeDias: 30,
    },
    {
      id: "matricula_imovel",
      categoria: "imovel",
      titulo: "Certidão de Inteiro Teor e Ônus (1º Ofício RI Tangará da Serra)",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 30,
    },
    {
      id: "certidao_negativa_iptu",
      categoria: "imovel",
      titulo: "Certidão Negativa de Débitos de IPTU (Prefeitura de Tangará)",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 90,
    },
    {
      id: "cnd_vendedor",
      categoria: "vendedor",
      titulo: "Certidões Negativas do Vendedor (Receita Federal e CNDT)",
      obrigatorio: true,
      status: "pendente",
      validadeDias: 180,
    },
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// Registro de Rotas Fastify
// ---------------------------------------------------------------------------------------------------------------

export function registrarFinanciamentoEsteiraRotas(app: FastifyInstance, deps: DependenciasFinanciamentoEsteira) {
  const agora = deps.agora ?? (() => new Date());
  const iso = (d = agora()) => d.toISOString();

  const hoje = () => iso().slice(0, 10);
  const obterTaxasVigentes = (tenantId: string, empresaId: string) =>
    listarTaxasVigentes(deps.portal, tenantId, empresaId, hoje());

  /** Referência do BCB com fonte e data; se a consulta falhar, diz que está indisponível (sem número inventado). */
  async function referenciaBcb() {
    if (!deps.referenciasFinanciamento)
      return { disponivel: false as const, motivo: "Consulta ao BCB não configurada." };
    try {
      return { disponivel: true as const, ...(await deps.referenciasFinanciamento()) };
    } catch {
      return { disponivel: false as const, motivo: "Banco Central indisponível agora; tente mais tarde." };
    }
  }

  // Helper para calcular atraso com base na data da etapa e no SLA
  function calcularAtraso(dataEntradaEtapa: string, etapa: EtapaEsteiraCorban) {
    const slaDias = SLA_DIAS_POR_ETAPA[etapa] ?? 7;
    const momentoAtual = agora().getTime();
    const momentoEntrada = new Date(dataEntradaEtapa).getTime();
    const diasDecorridos = Math.max(0, Math.floor((momentoAtual - momentoEntrada) / (1000 * 60 * 60 * 24)));
    const emAtraso = diasDecorridos > slaDias;
    const diasAtraso = emAtraso ? diasDecorridos - slaDias : 0;
    return { slaDias, diasDecorridos, emAtraso, diasAtraso };
  }

  // =============================================================================================================
  // Tabela de Taxas de Financiamento Parametrizadas (Item 35)
  // =============================================================================================================

  // 1. Listar Taxas Vigentes Cadastradas
  app.get("/api/financiamento/taxas", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const taxas = await obterTaxasVigentes(s.tenantId, s.empresaId);

    return reply.code(200).send({
      ok: true,
      fonte: "tabela de taxas mantida pela equipe (por empresa, com vigência e responsável)",
      taxas,
      aviso: taxas.length === 0 ? "Nenhuma taxa vigente cadastrada pela equipe." : undefined,
      referenciaBcb: await referenciaBcb(),
    });
  });

  // 2. Criar ou Atualizar Taxa Parametrizada
  app.post("/api/financiamento/taxas", async (req, reply) => {
    const s = await deps.sessao(req, PERMISSAO_GRAVAR);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });
    if (!s.gestor)
      return reply.code(403).send({ ok: false, erro: "Somente a gestão cadastra taxas de financiamento." });

    const schema = z.object({
      id: z.string().optional(),
      banco: z.enum(["caixa", "bb", "itau", "bradesco", "santander", "sicredi", "sicoob"]),
      bancoNome: z.string().trim().min(2),
      linha: z.enum(["SBPE", "MCMV_FAIXA1", "MCMV_FAIXA2", "MCMV_FAIXA3"]),
      taxaNominalAa: z.number().positive().max(35),
      taxaEfetivaAa: z.number().positive().max(40),
      prazoMaximoMeses: z.number().int().min(12).max(420),
      cotaMaximaPct: z.number().int().min(50).max(95),
      vigenciaInicio: z.string().date(),
      vigenciaFim: z.string().date().optional(),
      fonteOficial: z.string().trim().min(5, "Informe a fonte oficial da taxa (ex: Circular Caixa, Resolução CMN)."),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;
    const taxaId = d.id || `tx-${d.banco}-${d.linha.toLowerCase()}`;
    const anterior = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.obter<TaxaFinanciamentoParametrizada>(TIPO_TAXA, taxaId, s.empresaId),
    );

    const registro: TaxaFinanciamentoParametrizada = {
      id: taxaId,
      banco: d.banco,
      bancoNome: d.bancoNome,
      linha: d.linha,
      taxaNominalAa: d.taxaNominalAa,
      taxaEfetivaAa: d.taxaEfetivaAa,
      prazoMaximoMeses: d.prazoMaximoMeses,
      cotaMaximaPct: d.cotaMaximaPct,
      vigenciaInicio: d.vigenciaInicio,
      vigenciaFim: d.vigenciaFim,
      fonteOficial: d.fonteOficial,
      atualizadoEm: iso(),
      atualizadoPor: s.usuarioId,
      cadastradoPor: anterior?.cadastradoPor ?? anterior?.atualizadoPor ?? s.usuarioId,
      cadastradoEm: anterior?.cadastradoEm ?? anterior?.atualizadoEm ?? iso(),
    };

    await deps.portal.transacao(s.tenantId, (tx) =>
      tx.salvar("taxa_financiamento", registro.id, s.empresaId, registro),
    );

    return reply.code(200).send({ ok: true, taxa: registro, mensagem: "Taxa parametrizada gravada com sucesso." });
  });

  // 3. Simulação com Taxa Real Parametrizada (NUNCA usa taxa fixa no código)
  app.post("/api/financiamento/simular", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const schema = z.object({
      valorImovelCentavos: z.number().int().positive(),
      valorEntradaCentavos: z.number().int().nonnegative(),
      prazoMeses: z.number().int().min(12).max(420),
      banco: z.enum(["caixa", "bb", "itau", "bradesco", "santander", "sicredi", "sicoob"]),
      linha: z.enum(["SBPE", "MCMV_FAIXA1", "MCMV_FAIXA2", "MCMV_FAIXA3"]),
      sistemaAmortizacao: z.enum(["SAC", "PRICE"]).default("SAC"),
      rendaBrutaMensalCentavos: z.number().int().positive(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const {
      valorImovelCentavos,
      valorEntradaCentavos,
      prazoMeses,
      banco,
      linha,
      sistemaAmortizacao,
      rendaBrutaMensalCentavos,
    } = parsed.data;

    // Busca a taxa vigente cadastrada na tabela para este banco e linha
    const taxas = await obterTaxasVigentes(s.tenantId, s.empresaId);

    const taxaConfig = taxas.find((t) => t.banco === banco && t.linha === linha);
    if (!taxaConfig) {
      return reply.code(404).send({
        ok: false,
        erro: `Não há taxa parametrizada cadastrada para ${banco.toUpperCase()} na linha ${linha}. Cadastre a taxa na tabela taxas_financiamento primeiro.`,
      });
    }

    // Valida cota máxima de financiamento
    const valorFinanciadoCentavos = valorImovelCentavos - valorEntradaCentavos;
    if (valorFinanciadoCentavos <= 0) {
      return reply.code(400).send({ ok: false, erro: "Valor financiado deve ser maior que zero." });
    }

    const cotaEfetivaPct = Math.round((valorFinanciadoCentavos / valorImovelCentavos) * 100);
    if (cotaEfetivaPct > taxaConfig.cotaMaximaPct) {
      const entradaMinima = Math.round(valorImovelCentavos * (1 - taxaConfig.cotaMaximaPct / 100));
      return reply.code(400).send({
        ok: false,
        erro: `Cota solicitada (${cotaEfetivaPct}%) excede o teto de ${taxaConfig.cotaMaximaPct}% do banco ${taxaConfig.bancoNome}. Entrada mínima exigida: R$ ${(entradaMinima / 100).toFixed(2)}.`,
      });
    }

    // Realiza o cálculo de amortização SAC ou PRICE com a taxa da tabela
    const amort = calcularAmortizacao(
      valorFinanciadoCentavos,
      taxaConfig.taxaNominalAa,
      Math.min(prazoMeses, taxaConfig.prazoMaximoMeses),
      sistemaAmortizacao,
    );

    const comprometimentoRendaPct = Math.round((amort.parcelaInicialCentavos / rendaBrutaMensalCentavos) * 1000) / 10;

    return reply.code(200).send({
      ok: true,
      simulacao: {
        banco: taxaConfig.banco,
        bancoNome: taxaConfig.bancoNome,
        linha: taxaConfig.linha,
        valorImovelCentavos,
        valorEntradaCentavos,
        valorFinanciadoCentavos,
        prazoMeses: Math.min(prazoMeses, taxaConfig.prazoMaximoMeses),
        sistemaAmortizacao,
        taxaNominalAa: taxaConfig.taxaNominalAa,
        taxaEfetivaAa: taxaConfig.taxaEfetivaAa,
        fonteOficial: taxaConfig.fonteOficial,
        dataVigencia: taxaConfig.vigenciaInicio,
        taxaAtualizadaEm: taxaConfig.atualizadoEm,
        taxaAtualizadaPor: taxaConfig.atualizadoPor,
        parcelaInicialCentavos: amort.parcelaInicialCentavos,
        parcelaFinalCentavos: amort.parcelaFinalCentavos,
        comprometimentoRendaPct,
        aprovadoPolitica30Pct: comprometimentoRendaPct <= 30.0,
      },
    });
  });

  // =============================================================================================================
  // Esteira Corban por Proponente (Item 35)
  // =============================================================================================================

  // 4. Cadastrar Nova Proposta na Esteira
  app.post("/api/corban/esteira/propostas", async (req, reply) => {
    const s = await deps.sessao(req, PERMISSAO_GRAVAR);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const schema = z.object({
      clienteId: z.string().optional(),
      nomeProponente: z.string().trim().min(3).max(150),
      cpfProponente: z.string().trim(),
      telefoneWhatsApp: z.string().trim().min(8),
      email: z.string().trim().email(),
      rendaBrutaMensalCentavos: z.number().int().positive(),
      fgtsDisponivelCentavos: z.number().int().nonnegative().optional().default(0),
      codigoImovel: z.string().trim().min(1),
      tituloImovel: z.string().trim().min(2),
      bairroImovel: z.string().trim().min(2),
      valorImovelCentavos: z.number().int().positive(),
      valorEntradaCentavos: z.number().int().nonnegative(),
      prazoMeses: z.number().int().min(12).max(420),
      bancoEscolhido: z.enum(["caixa", "bb", "itau", "bradesco", "santander", "sicredi", "sicoob"]),
      linhaEscolhida: z.enum(["SBPE", "MCMV_FAIXA1", "MCMV_FAIXA2", "MCMV_FAIXA3"]),
      sistemaAmortizacao: z.enum(["SAC", "PRICE"]).default("SAC"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const d = parsed.data;

    // Taxa vigente da tabela da equipe; sem taxa cadastrada, a proposta não nasce com taxa inventada.
    const taxas = await obterTaxasVigentes(s.tenantId, s.empresaId);
    const taxaConfig = taxas.find((t) => t.banco === d.bancoEscolhido && t.linha === d.linhaEscolhida);
    if (!taxaConfig)
      return reply.code(422).send({
        ok: false,
        erro: `Não há taxa vigente cadastrada para ${d.bancoEscolhido.toUpperCase()} na linha ${d.linhaEscolhida}. Cadastre a taxa antes de abrir a proposta.`,
      });
    const taxaAplicadaAa = taxaConfig.taxaNominalAa;
    const fonteTaxa = taxaConfig.fonteOficial;
    const dataVigenciaTaxa = taxaConfig.vigenciaInicio;

    const valorFinanciadoCentavos = d.valorImovelCentavos - d.valorEntradaCentavos;
    const amort = calcularAmortizacao(valorFinanciadoCentavos, taxaAplicadaAa, d.prazoMeses, d.sistemaAmortizacao);
    const comprometimentoRendaPct = Math.round((amort.parcelaInicialCentavos / d.rendaBrutaMensalCentavos) * 1000) / 10;

    const agoraIso = iso();
    const propostaId = randomUUID();

    const proposta: PropostaEsteiraCorban = {
      id: propostaId,
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      clienteId: d.clienteId,
      nomeProponente: d.nomeProponente,
      cpfProponente: d.cpfProponente,
      telefoneWhatsApp: d.telefoneWhatsApp,
      email: d.email,
      rendaBrutaMensalCentavos: d.rendaBrutaMensalCentavos,
      fgtsDisponivelCentavos: d.fgtsDisponivelCentavos,
      codigoImovel: d.codigoImovel,
      tituloImovel: d.tituloImovel,
      bairroImovel: d.bairroImovel,
      valorImovelCentavos: d.valorImovelCentavos,
      valorEntradaCentavos: d.valorEntradaCentavos,
      valorFinanciadoCentavos,
      prazoMeses: d.prazoMeses,
      bancoEscolhido: d.bancoEscolhido,
      linhaEscolhida: d.linhaEscolhida,
      sistemaAmortizacao: d.sistemaAmortizacao,
      taxaAplicadaAa,
      fonteTaxa,
      dataVigenciaTaxa,
      parcelaInicialCentavos: amort.parcelaInicialCentavos,
      parcelaFinalCentavos: amort.parcelaFinalCentavos,
      comprometimentoRendaPct,
      etapaAtual: "documentos",
      dataEntradaEtapaAtual: agoraIso,
      prazoSlaEtapaAtualDias: SLA_DIAS_POR_ETAPA.documentos,
      emAtraso: false,
      diasAtraso: 0,
      responsavelAtual: s.usuarioId,
      // Regra Inviolável: Protocolo NUNCA gerado pelo sistema; permanece null até digitação oficial
      protocoloBancoOficial: null,
      documentos: criarDocumentosPadraoEsteira(),
      historicoEtapas: [
        {
          etapa: "documentos",
          dataEntrada: agoraIso,
          responsavel: s.usuarioId,
          observacoes: "Proposta iniciada. Aguardando conferência do checklist de documentos.",
        },
      ],
      criadoEm: agoraIso,
      atualizadoEm: agoraIso,
    };

    await deps.portal.transacao(s.tenantId, (tx) =>
      tx.salvar("corban_esteira_proposta", proposta.id, s.empresaId, proposta),
    );

    return reply.code(201).send({ ok: true, proposta, mensagem: "Proposta cadastrada com sucesso na esteira." });
  });

  // 5. Listar Propostas da Esteira com Alerta de Atraso e SLA
  app.get("/api/corban/esteira/propostas", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const propostas = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.listar<PropostaEsteiraCorban>("corban_esteira_proposta", s.empresaId),
    );

    // Atualiza status de atraso em tempo real para cada proposta
    const atualizadas = propostas.map((p) => {
      const atraso = calcularAtraso(p.dataEntradaEtapaAtual, p.etapaAtual);
      return {
        ...p,
        emAtraso: atraso.emAtraso,
        diasAtraso: atraso.diasAtraso,
        prazoSlaEtapaAtualDias: atraso.slaDias,
      };
    });

    return reply.code(200).send({ ok: true, propostas: atualizadas });
  });

  // 6. Obter Proposta por ID com Checklist e Histórico
  app.get("/api/corban/esteira/propostas/:id", async (req, reply) => {
    const s = await deps.sessao(req);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const { id } = req.params as { id: string };
    const p = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.obter<PropostaEsteiraCorban>("corban_esteira_proposta", id, s.empresaId),
    );

    if (!p) {
      return reply.code(404).send({ ok: false, erro: "Proposta não encontrada na esteira." });
    }

    const atraso = calcularAtraso(p.dataEntradaEtapaAtual, p.etapaAtual);
    const atualizada = {
      ...p,
      emAtraso: atraso.emAtraso,
      diasAtraso: atraso.diasAtraso,
    };

    return reply.code(200).send({ ok: true, proposta: atualizada });
  });

  // 7. Avançar Etapa na Esteira Corban
  app.post("/api/corban/esteira/propostas/:id/etapa", async (req, reply) => {
    const s = await deps.sessao(req, PERMISSAO_GRAVAR);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const { id } = req.params as { id: string };
    const schema = z.object({
      novaEtapa: z.enum([
        "documentos",
        "analise_credito_banco",
        "avaliacao_engenharia",
        "emissao_contrato",
        "assinatura",
        "registro_cartorio",
        "liberacao_recursos",
      ]),
      observacoes: z.string().trim().max(1000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const p = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.obter<PropostaEsteiraCorban>("corban_esteira_proposta", id, s.empresaId),
    );

    if (!p) {
      return reply.code(404).send({ ok: false, erro: "Proposta não encontrada na esteira." });
    }

    const agoraIso = iso();

    // Fecha a etapa anterior no histórico
    const ultEtapa = p.historicoEtapas[p.historicoEtapas.length - 1];
    if (ultEtapa) {
      ultEtapa.dataSaida = agoraIso;
    }

    // Registra a nova etapa
    p.etapaAtual = parsed.data.novaEtapa;
    p.dataEntradaEtapaAtual = agoraIso;
    p.prazoSlaEtapaAtualDias = SLA_DIAS_POR_ETAPA[parsed.data.novaEtapa];
    p.emAtraso = false;
    p.diasAtraso = 0;
    p.atualizadoEm = agoraIso;
    p.responsavelAtual = s.usuarioId;

    p.historicoEtapas.push({
      etapa: parsed.data.novaEtapa,
      dataEntrada: agoraIso,
      responsavel: s.usuarioId,
      observacoes: parsed.data.observacoes ?? `Avanço para etapa ${parsed.data.novaEtapa}`,
    });

    await deps.portal.transacao(s.tenantId, (tx) => tx.salvar("corban_esteira_proposta", p.id, s.empresaId, p));

    return reply.code(200).send({ ok: true, proposta: p, mensagem: `Etapa avançada para ${p.etapaAtual}.` });
  });

  // 8. Digitação do Protocolo Oficial do Banco (NUNCA gerado pelo sistema)
  app.post("/api/corban/esteira/propostas/:id/protocolo-banco", async (req, reply) => {
    const s = await deps.sessao(req, PERMISSAO_GRAVAR);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const { id } = req.params as { id: string };
    const schema = z.object({
      protocoloBanco: z
        .string()
        .trim()
        .min(4, "Informe o número do protocolo devolvido pelo canal oficial do banco.")
        .max(80),
      observacao: z.string().trim().max(500).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const p = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.obter<PropostaEsteiraCorban>("corban_esteira_proposta", id, s.empresaId),
    );

    if (!p) {
      return reply.code(404).send({ ok: false, erro: "Proposta não encontrada na esteira." });
    }

    p.protocoloBancoOficial = parsed.data.protocoloBanco;
    p.atualizadoEm = iso();

    await deps.portal.transacao(s.tenantId, (tx) => tx.salvar("corban_esteira_proposta", p.id, s.empresaId, p));

    return reply.code(200).send({
      ok: true,
      protocoloBancoOficial: p.protocoloBancoOficial,
      mensagem: "Protocolo do banco registrado com sucesso pela equipe.",
    });
  });

  // 9. Atualização de Documento do Checklist
  app.post("/api/corban/esteira/propostas/:id/documentos", async (req, reply) => {
    const s = await deps.sessao(req, PERMISSAO_GRAVAR);
    if (!s) return reply.code(401).send({ ok: false, erro: "Autenticação exigida." });

    const { id } = req.params as { id: string };
    const schema = z.object({
      documentoId: z.string().trim().min(2),
      status: z.enum(["pendente", "enviado", "em_analise", "aprovado", "exigencia"]),
      nomeArquivo: z.string().trim().optional(),
      urlArquivo: z.string().url().optional(),
      hashSha256: z.string().length(64).optional(),
      parecerAnalista: z.string().trim().max(500).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: parsed.error.format() });
    }

    const p = await deps.portal.transacao(s.tenantId, (tx) =>
      tx.obter<PropostaEsteiraCorban>("corban_esteira_proposta", id, s.empresaId),
    );

    if (!p) {
      return reply.code(404).send({ ok: false, erro: "Proposta não encontrada na esteira." });
    }

    const docIndex = p.documentos.findIndex((d) => d.id === parsed.data.documentoId);
    if (docIndex < 0) {
      return reply.code(404).send({ ok: false, erro: "Documento não encontrado no checklist da proposta." });
    }

    const doc = p.documentos[docIndex];
    if (!doc) {
      return reply.code(404).send({ ok: false, erro: "Documento não encontrado no checklist da proposta." });
    }

    p.documentos[docIndex] = {
      ...doc,
      status: parsed.data.status,
      nomeArquivo: parsed.data.nomeArquivo ?? doc.nomeArquivo,
      urlArquivo: parsed.data.urlArquivo ?? doc.urlArquivo,
      hashSha256: parsed.data.hashSha256 ?? doc.hashSha256,
      parecerAnalista: parsed.data.parecerAnalista ?? doc.parecerAnalista,
      dataEnvio: parsed.data.status === "enviado" ? iso() : doc.dataEnvio,
    };

    p.atualizadoEm = iso();

    await deps.portal.transacao(s.tenantId, (tx) => tx.salvar("corban_esteira_proposta", p.id, s.empresaId, p));

    return reply.code(200).send({
      ok: true,
      documento: p.documentos[docIndex],
      mensagem: "Documento atualizado no checklist.",
    });
  });

  // 10. Portal do Cliente: Acompanhamento de Etapa e Envio de Pendências
  // O proponente logado no Portal vê só a própria proposta (nada de CPF na URL nem mapa em memória).
  app.get("/api/portal/financiamento/status", async (req, reply) => {
    if (!deps.sessaoCliente) return reply.code(503).send({ ok: false, erro: "Portal do cliente não configurado." });
    const c = await deps.sessaoCliente(req);
    if (!c?.clienteId) return reply.code(401).send({ ok: false, erro: "Entre no Portal do cliente para acompanhar." });
    const q = req.query as { propostaId?: string };

    const propostas = await deps.portal.transacao(c.tenant, (tx) =>
      tx.listar<PropostaEsteiraCorban>("corban_esteira_proposta", c.empresa),
    );
    const encontrada = propostas
      // Proposta sem cliente vinculado nunca aparece no portal de ninguém.
      .filter((p) => Boolean(p.clienteId) && p.clienteId === c.clienteId)
      .find((p) => !q.propostaId || p.id === q.propostaId);

    if (!encontrada) {
      return reply.code(404).send({ ok: false, erro: "Nenhuma proposta de financiamento em seu nome." });
    }

    const atraso = calcularAtraso(encontrada.dataEntradaEtapaAtual, encontrada.etapaAtual);

    return reply.code(200).send({
      ok: true,
      propostaId: encontrada.id,
      nomeProponente: encontrada.nomeProponente,
      codigoImovel: encontrada.codigoImovel,
      tituloImovel: encontrada.tituloImovel,
      etapaAtual: encontrada.etapaAtual,
      protocoloBanco: encontrada.protocoloBancoOficial ?? "Aguardando envio ao banco",
      emAtraso: atraso.emAtraso,
      documentosPendentes: encontrada.documentos.filter((d) => d.status === "pendente" || d.status === "exigencia"),
      documentosEnviados: encontrada.documentos.filter((d) => d.status === "enviado" || d.status === "aprovado"),
      historico: encontrada.historicoEtapas,
    });
  });
}
