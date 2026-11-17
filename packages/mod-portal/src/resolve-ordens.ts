/**
 * Ordens de serviço da loja Resolve: o pedido do site vira uma ordem real, acompanhada pelo cliente e pela equipe.
 *
 * - O cliente cria o pedido no site, com consentimento, e recebe um protocolo.
 * - A equipe agenda (data, faixa de horário, técnico, valor), registra a cobrança e avança o status.
 * - O cliente acompanha pelo protocolo + os 4 últimos dígitos do telefone. Vê status, agenda, primeiro nome do
 *   técnico, valor e o link de pagamento quando existir. Nunca vê telefone, endereço ou nota interna.
 * Nada é sorteado: técnico, viatura, horário e valor só aparecem depois que a equipe registra.
 */
import { randomInt, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const STATUS_OS = ["recebida", "agendada", "a_caminho", "em_execucao", "concluida", "cancelada"] as const;
export type StatusOs = (typeof STATUS_OS)[number];
export const ROTULO_STATUS_OS: Record<StatusOs, string> = {
  recebida: "Pedido recebido: a equipe vai confirmar horário e valor",
  agendada: "Agendada",
  a_caminho: "Técnico a caminho",
  em_execucao: "Serviço em execução",
  concluida: "Concluída",
  cancelada: "Cancelada",
};
/** Transições permitidas (a equipe pode cancelar até a execução). */
const PROXIMO: Record<StatusOs, StatusOs[]> = {
  recebida: ["agendada", "cancelada"],
  agendada: ["a_caminho", "agendada", "cancelada"],
  a_caminho: ["em_execucao", "cancelada"],
  em_execucao: ["concluida"],
  concluida: [],
  cancelada: [],
};

export class ErroOrdemResolve extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.name = "ErroOrdemResolve";
    this.status = status;
  }
}

const telefone = z
  .string()
  .transform((s) => s.replace(/\D/g, ""))
  .refine((d) => /^(55)?\d{10,11}$/.test(d), "Telefone com DDD.")
  .transform((d) => (d.startsWith("55") && d.length > 11 ? d : `55${d}`));
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const entradaOrdemPublica = z
  .object({
    nome: z.string().trim().min(2).max(120),
    telefone,
    bairro: z.string().trim().min(2).max(80),
    cep: z
      .string()
      .regex(/^\d{5}-?\d{3}$/)
      .optional(),
    servicoCodigo: z.string().trim().min(1).max(60),
    servicoDescricao: z.string().trim().min(2).max(200),
    /** Valor de tabela mostrado no site (referência; o valor final é o da equipe). */
    valorTabelaCentavos: z.number().int().nonnegative().max(100_000_000).nullable().default(null),
    dataPreferida: data,
    periodoPreferido: z.enum(["manha", "tarde", "noite", "qualquer"]),
    observacao: z.string().trim().max(1000).optional(),
    /** Protocolo do pedido no atendimento (CRM), quando o site também registrou lá. */
    protocoloAtendimento: z.string().trim().max(40).optional(),
    consentimento: z.literal(true, { message: "É preciso autorizar o contato." }),
  })
  .strict();

export const entradaAgendar = z
  .object({
    data,
    faixa: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/, "Faixa no formato 08:00-10:00."),
    tecnicoNome: z.string().trim().min(2).max(80),
    /** Veículo/placa só se a equipe quiser mostrar (opcional). */
    veiculo: z.string().trim().max(60).optional(),
    valorCentavos: z.number().int().positive().max(100_000_000),
    notaPublica: z.string().trim().max(300).optional(),
  })
  .strict();

export interface OrdemResolve {
  id: string;
  protocolo: string;
  empresaId: string;
  criadaEm: string;
  cliente: { nome: string; telefone: string; bairro: string; cep: string | null };
  servico: { codigo: string; descricao: string; valorTabelaCentavos: number | null };
  preferencia: { data: string; periodo: string };
  observacao: string | null;
  protocoloAtendimento: string | null;
  status: StatusOs;
  agenda: { data: string; faixa: string } | null;
  tecnico: { nome: string; veiculo: string | null } | null;
  valorCentavos: number | null;
  cobranca: { url: string; forma: string; registradaEm: string; paga: boolean } | null;
  historico: { em: string; status: StatusOs; notaPublica: string | null; notaInterna: string | null; por: string }[];
  consentimento: { texto: string; em: string };
}

const TIPO = "resolve_os";
export const TEXTO_CONSENTIMENTO_OS =
  "Autorizo a Resolve / Casa Nova a usar meus dados para agendar e executar o serviço e falar comigo sobre este pedido.";

const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] ?? "";

/** Visão do cliente: sem telefone, endereço completo ou notas internas. */
export function visaoPublica(o: OrdemResolve) {
  return {
    protocolo: o.protocolo,
    servico: o.servico.descricao,
    bairro: o.cliente.bairro,
    status: o.status,
    statusRotulo: ROTULO_STATUS_OS[o.status],
    preferencia: o.preferencia,
    agenda: o.agenda,
    tecnico: o.tecnico ? { nome: primeiroNome(o.tecnico.nome), veiculo: o.tecnico.veiculo } : null,
    valorCentavos: o.valorCentavos,
    valorTabelaCentavos: o.servico.valorTabelaCentavos,
    pagamento: o.cobranca ? { url: o.cobranca.url, forma: o.cobranca.forma, paga: o.cobranca.paga } : null,
    linhaDoTempo: o.historico.map((h) => ({
      em: h.em,
      status: h.status,
      rotulo: ROTULO_STATUS_OS[h.status],
      nota: h.notaPublica,
    })),
    criadaEm: o.criadaEm,
  };
}

export class ServicoOrdensResolve {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  private iso() {
    return this.agora().toISOString();
  }

  async criar(tenant: string, empresaId: string, entrada: unknown) {
    const e = entradaOrdemPublica.parse(entrada);
    const hoje = this.iso().slice(0, 10);
    if (e.dataPreferida < hoje) throw new ErroOrdemResolve("Escolha uma data a partir de hoje.");
    const em = this.iso();
    const protocolo = `RES-${em.slice(0, 4)}-${String(randomInt(0, 1_000_000)).padStart(6, "0")}`;
    const o: OrdemResolve = {
      id: randomUUID(),
      protocolo,
      empresaId,
      criadaEm: em,
      cliente: { nome: e.nome, telefone: e.telefone, bairro: e.bairro, cep: e.cep ?? null },
      servico: { codigo: e.servicoCodigo, descricao: e.servicoDescricao, valorTabelaCentavos: e.valorTabelaCentavos },
      preferencia: { data: e.dataPreferida, periodo: e.periodoPreferido },
      observacao: e.observacao ?? null,
      protocoloAtendimento: e.protocoloAtendimento ?? null,
      status: "recebida",
      agenda: null,
      tecnico: null,
      valorCentavos: null,
      cobranca: null,
      historico: [{ em, status: "recebida", notaPublica: null, notaInterna: null, por: "site" }],
      consentimento: { texto: TEXTO_CONSENTIMENTO_OS, em },
    };
    await this.repo.transacao(tenant, async (tx) => {
      if (await tx.obter(TIPO, protocolo)) throw new ErroOrdemResolve("Tente novamente.", 409);
      await tx.salvar(TIPO, protocolo, empresaId, o);
    });
    return visaoPublica(o);
  }

  /** Acompanhamento público: protocolo + 4 últimos dígitos do telefone. Resposta igual para "não existe" e "não confere". */
  async acompanhar(tenant: string, empresaId: string, protocolo: string, finalTelefone: string) {
    if (!/^RES-\d{4}-\d{6}$/.test(protocolo) || !/^\d{4}$/.test(finalTelefone))
      throw new ErroOrdemResolve("Confira o protocolo e os 4 últimos dígitos do telefone.", 404);
    const o = await this.repo.transacao(tenant, (tx) => tx.obter<OrdemResolve>(TIPO, protocolo, empresaId));
    if (!o?.cliente.telefone.endsWith(finalTelefone))
      throw new ErroOrdemResolve("Confira o protocolo e os 4 últimos dígitos do telefone.", 404);
    return visaoPublica(o);
  }

  async listar(tenant: string, empresaId: string, filtro: { status?: StatusOs } = {}) {
    const todas = await this.repo.transacao(tenant, (tx) => tx.listar<OrdemResolve>(TIPO, empresaId));
    return todas
      .filter((o) => !filtro.status || o.status === filtro.status)
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  }

  private alterar(tenant: string, empresaId: string, protocolo: string, f: (o: OrdemResolve) => void) {
    return this.repo.transacao(tenant, async (tx) => {
      const o = await tx.obter<OrdemResolve>(TIPO, protocolo, empresaId);
      if (!o) throw new ErroOrdemResolve("Ordem não encontrada.", 404);
      f(o);
      await tx.salvar(TIPO, protocolo, empresaId, o);
      return o;
    });
  }

  async agendar(tenant: string, empresaId: string, protocolo: string, autor: string, entrada: unknown) {
    const a = entradaAgendar.parse(entrada);
    return this.alterar(tenant, empresaId, protocolo, (o) => {
      if (!PROXIMO[o.status].includes("agendada")) throw new ErroOrdemResolve("Esta ordem não pode ser (re)agendada.");
      o.agenda = { data: a.data, faixa: a.faixa };
      o.tecnico = { nome: a.tecnicoNome, veiculo: a.veiculo ?? null };
      o.valorCentavos = a.valorCentavos;
      o.status = "agendada";
      o.historico.push({
        em: this.iso(),
        status: "agendada",
        notaPublica: a.notaPublica ?? null,
        notaInterna: null,
        por: autor,
      });
    });
  }

  async avancar(
    tenant: string,
    empresaId: string,
    protocolo: string,
    autor: string,
    para: StatusOs,
    notas: { publica?: string; interna?: string } = {},
  ) {
    return this.alterar(tenant, empresaId, protocolo, (o) => {
      if (para === "agendada") throw new ErroOrdemResolve("Use o agendamento para definir data, técnico e valor.");
      if (!PROXIMO[o.status].includes(para))
        throw new ErroOrdemResolve(
          `De "${ROTULO_STATUS_OS[o.status]}" não dá para ir para "${ROTULO_STATUS_OS[para]}".`,
        );
      o.status = para;
      o.historico.push({
        em: this.iso(),
        status: para,
        notaPublica: notas.publica?.slice(0, 300) ?? null,
        notaInterna: notas.interna?.slice(0, 1000) ?? null,
        por: autor,
      });
    });
  }

  /**
   * Link de pagamento emitido no provedor contratado (fatura com Pix, boleto e cartão) ou registrado pela equipe.
   * Só aceita https de provedor conhecido: o site nunca coleta dados de cartão.
   */
  async registrarCobranca(
    tenant: string,
    empresaId: string,
    protocolo: string,
    autor: string,
    c: { url: string; forma: string },
  ) {
    const u = new URL(c.url);
    const conhecidos = [
      "asaas.com",
      "efipay.com.br",
      "mercadopago.com.br",
      "pagseguro.uol.com.br",
      "sicredi.com.br",
      "sicoob.com.br",
    ];
    if (u.protocol !== "https:" || !conhecidos.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)))
      throw new ErroOrdemResolve("Link de pagamento precisa ser https de um provedor contratado.");
    return this.alterar(tenant, empresaId, protocolo, (o) => {
      if (o.status === "cancelada") throw new ErroOrdemResolve("Ordem cancelada.");
      if (!o.valorCentavos) throw new ErroOrdemResolve("Agende e defina o valor antes da cobrança.");
      o.cobranca = { url: u.toString(), forma: c.forma.slice(0, 40), registradaEm: this.iso(), paga: false };
      o.historico.push({
        em: this.iso(),
        status: o.status,
        notaPublica: "Link de pagamento disponível.",
        notaInterna: null,
        por: autor,
      });
    });
  }

  async marcarPaga(tenant: string, empresaId: string, protocolo: string, autor: string) {
    return this.alterar(tenant, empresaId, protocolo, (o) => {
      if (!o.cobranca) throw new ErroOrdemResolve("Sem cobrança registrada.");
      o.cobranca.paga = true;
      o.historico.push({
        em: this.iso(),
        status: o.status,
        notaPublica: "Pagamento confirmado.",
        notaInterna: null,
        por: autor,
      });
    });
  }
}

/** Link do Google Agenda a partir de data e faixa reais (ou da preferência, marcada "a confirmar"). */
export function linkGoogleAgenda(o: {
  protocolo: string;
  servico: string;
  bairro: string;
  data: string;
  faixa: string | null;
}) {
  const [ini, fim] = (o.faixa ?? "08:00-12:00").split("-");
  const fmt = (d: string, h: string) => `${d.replace(/-/g, "")}T${h.replace(":", "")}00`;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `Resolve: ${o.servico}${o.faixa ? "" : " (horário a confirmar)"}`,
    dates: `${fmt(o.data, ini ?? "08:00")}/${fmt(o.data, fim ?? "12:00")}`,
    details: `Protocolo ${o.protocolo}. Acompanhe pelo site da Resolve.`,
    location: `${o.bairro}, Tangará da Serra - MT`,
    ctz: "America/Cuiaba",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
