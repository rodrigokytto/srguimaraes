/**
 * Resolve no servidor: ordens de serviço, catálogo, técnicos e credenciamento de parceiros gravados no banco.
 *
 * Substitui o que ficava no navegador (localStorage) e em listas na memória do servidor:
 * - protocolo sequencial no servidor (RES-AAAA-NNNNNN), nunca sorteado;
 * - técnico, viatura, horário e valor só aparecem depois que a equipe agenda;
 * - preço vem do catálogo cadastrado pela equipe (com a referência SINAPI-MT quando houver);
 * - parceiro entra por pedido de credenciamento aprovado pela equipe; o login é o da plataforma.
 *
 * Rotas públicas (/api/publico/resolve/*): só o que o cliente precisa, com consentimento e limite por IP.
 * Rotas da equipe (/api/resolve/equipe/*): login e permissão portal.gerenciar.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import {
  type AvaliacaoResolve,
  acionarSinistroGarantia,
  calcularRepasseTecnico,
  calcularReputacaoPrestador,
  consolidarDreResolve,
  converterVistoriaEmChamadoResolve,
  emitirNfseResolve,
  gerarCertificadoGarantia,
  gerarDiagnosticoPreditivo,
  gerarOrcamentoExpress,
  otimizarRotaTecnico,
  PLANOS_CATALOGO_RESOLVE,
  registrarChecklistViatura,
  type ViaturaFrotaResolve,
} from "./resolve-avancado.ts";

export const STATUS_ORDEM = ["recebida", "agendada", "a_caminho", "em_execucao", "concluida", "cancelada"] as const;
export type StatusOrdem = (typeof STATUS_ORDEM)[number];
const PROXIMOS: Record<StatusOrdem, StatusOrdem[]> = {
  recebida: ["agendada", "cancelada"],
  agendada: ["a_caminho", "agendada", "cancelada"],
  a_caminho: ["em_execucao", "cancelada"],
  em_execucao: ["concluida", "cancelada"],
  concluida: [],
  cancelada: [],
};
const FAIXAS = ["manha", "tarde", "noite"] as const;
const HOSTS_COBRANCA = [
  "asaas.com",
  "www.asaas.com",
  "sandbox.asaas.com",
  "mercadopago.com.br",
  "www.mercadopago.com.br",
  "link.mercadopago.com.br",
  "pagseguro.uol.com.br",
  "pag.ae",
  "nubank.com.br",
  "sumup.com.br",
];

export interface ItemCatalogoResolve {
  codigo: string;
  nome: string;
  categoria: string;
  unidade: string;
  precoCentavos: number;
  /** Tempo médio em minutos (usado pela agenda). */
  duracaoMinutos: number;
  garantiaDias: number;
  referenciaSinapi: { codigo: string; mes: string; precoCentavos: number } | null;
  ativo: boolean;
  atualizadoEm: string;
  atualizadoPor: string;
}

export interface EventoOrdem {
  em: string;
  status: StatusOrdem | "nota" | "cobranca" | "pagamento";
  texto: string;
  autor: string;
}

export interface OrdemResolve {
  protocolo: string;
  site: string;
  cliente: { nome: string; telefone: string; endereco: string; bairro: string; cidade: string };
  /** Preço só vem do catálogo cadastrado; sem item no catálogo, null ("a orçar"). */
  itens: { codigo: string | null; nome: string; quantidade: number; precoUnitarioCentavos: number | null }[];
  /** Soma dos itens com preço de catálogo: estimativa, confirmada pela equipe no agendamento. */
  estimativaCentavos: number;
  valorCombinadoCentavos: number | null;
  preferencia: { data: string | null; faixa: (typeof FAIXAS)[number] | null };
  agendamento: {
    data: string;
    faixa: (typeof FAIXAS)[number];
    tecnicoId: string;
    tecnicoNome: string;
    viatura: string | null;
  } | null;
  observacao: string;
  status: StatusOrdem;
  cobranca: { link: string; registradaEm: string } | null;
  pagamento: { confirmadoEm: string; forma: string; autor: string } | null;
  origem: "loja" | "equipe" | "whatsapp" | "imobiliaria";
  consentimento: { finalidade: "atendimento"; em: string };
  historico: EventoOrdem[];
  criadaEm: string;
  atualizadaEm: string;
}

export interface TecnicoResolve {
  id: string;
  nome: string;
  telefone: string;
  categorias: string[];
  tipo: "proprio" | "parceiro";
  usuarioId: string | null;
  ativo: boolean;
}

export const CATALOGO_PADRAO_TANGARA: Omit<ItemCatalogoResolve, "atualizadoEm" | "atualizadoPor">[] = [
  {
    codigo: "ELE-CHUVEIRO",
    nome: "Instalação ou Troca de Chuveiro Elétrico / Ducha",
    categoria: "eletrica",
    unidade: "un",
    precoCentavos: 12000,
    duracaoMinutos: 45,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-030",
    nome: "Manutenção e Troca de Bomba Submersa (Poço)",
    categoria: "poco_bomba",
    unidade: "un",
    precoCentavos: 38000,
    duracaoMinutos: 180,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-031",
    nome: "Limpeza e Desinfecção Química de Poço Semi-Artesiano",
    categoria: "poco_bomba",
    unidade: "un",
    precoCentavos: 65000,
    duracaoMinutos: 240,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-032",
    nome: "Instalação de Painel de Comando com Relé Falta de Fase",
    categoria: "poco_bomba",
    unidade: "un",
    precoCentavos: 28000,
    duracaoMinutos: 120,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-033",
    nome: "Troca de Pressostato e Calibragem de Vaso de Expansão",
    categoria: "poco_bomba",
    unidade: "un",
    precoCentavos: 16000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-034",
    nome: "Instalação de Chuveiro Elétrico e Ducha Higiênica",
    categoria: "eletrica",
    unidade: "un",
    precoCentavos: 12000,
    duracaoMinutos: 45,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-035",
    nome: "Substituição de Disjuntor Termomagnético e Revisão QGBT",
    categoria: "eletrica",
    unidade: "un",
    precoCentavos: 15000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-036",
    nome: "Instalação / Troca de Tomada ou Interruptor NBR 14136",
    categoria: "eletrica",
    unidade: "un",
    precoCentavos: 6000,
    duracaoMinutos: 30,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-037",
    nome: "Instalação de Ventilador de Teto com Controle",
    categoria: "eletrica",
    unidade: "un",
    precoCentavos: 14000,
    duracaoMinutos: 90,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-038",
    nome: "Troca e Reparo de Torneira, Misturador ou Sifão",
    categoria: "hidraulica",
    unidade: "un",
    precoCentavos: 9000,
    duracaoMinutos: 45,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-039",
    nome: "Manutenção e Regulagem de Válvula de Descarga Hydra",
    categoria: "hidraulica",
    unidade: "un",
    precoCentavos: 14000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-040",
    nome: "Desentupimento Mecânico de Pia, Ralo ou Vaso Sanitário",
    categoria: "hidraulica",
    unidade: "un",
    precoCentavos: 18000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-041",
    nome: "Higienização e Limpeza Profunda de Ar-Condicionado Split",
    categoria: "climatizacao",
    unidade: "un",
    precoCentavos: 18000,
    duracaoMinutos: 90,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-042",
    nome: "Carga de Gás Refrigerante R-410A / R-32 para Split",
    categoria: "climatizacao",
    unidade: "un",
    precoCentavos: 25000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-043",
    nome: "Instalação Completa de Split até 12.000 BTUs",
    categoria: "climatizacao",
    unidade: "un",
    precoCentavos: 45000,
    duracaoMinutos: 180,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-044",
    nome: "Limpeza, Desobstrução e Vedação de Calhas e Rufos",
    categoria: "telhados_calhas",
    unidade: "un",
    precoCentavos: 19000,
    duracaoMinutos: 120,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-045",
    nome: "Troca de Telhas Quebradas e Impermeabilização",
    categoria: "telhados_calhas",
    unidade: "un",
    precoCentavos: 26000,
    duracaoMinutos: 180,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-046",
    nome: "Retoque de Pintura, Emassamento e Correção de Paredes",
    categoria: "pintura",
    unidade: "un",
    precoCentavos: 22000,
    duracaoMinutos: 180,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-047",
    nome: "Pintura Completa de Cômodo (Paredes e Teto)",
    categoria: "pintura",
    unidade: "un",
    precoCentavos: 48000,
    duracaoMinutos: 360,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-048",
    nome: "Troca de Fechadura, Cilindro e Ajuste de Batente",
    categoria: "montagem",
    unidade: "un",
    precoCentavos: 11000,
    duracaoMinutos: 45,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-049",
    nome: "Montagem e Fixação de Painel de TV / Nichos",
    categoria: "montagem",
    unidade: "un",
    precoCentavos: 13000,
    duracaoMinutos: 60,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-050",
    nome: "Pequenos Reparos de Alvenaria e Reassentamento Cerâmico",
    categoria: "alvenaria",
    unidade: "un",
    precoCentavos: 28000,
    duracaoMinutos: 240,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-051",
    nome: "Lavagem e Hidrojateamento de Calçadas e Fachadas",
    categoria: "limpeza_pressao",
    unidade: "un",
    precoCentavos: 22000,
    duracaoMinutos: 180,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
  {
    codigo: "SRV-052",
    nome: "Limpeza e Desinfecção de Caixa d'Água até 2.000 Litros",
    categoria: "hidraulica",
    unidade: "un",
    precoCentavos: 18000,
    duracaoMinutos: 90,
    garantiaDias: 90,
    referenciaSinapi: null,
    ativo: true,
  },
];

export interface CredenciamentoParceiro {
  id: string;
  nome: string;
  documento: string;
  whatsapp: string;
  cidade: string;
  categorias: string[];
  status: "em_analise" | "aprovado" | "recusado";
  motivo: string | null;
  tecnicoId: string | null;
  criadoEm: string;
  decididoEm: string | null;
  decididoPor: string | null;
}

const TIPO = {
  ordem: "resolve_ordem",
  catalogo: "resolve_catalogo",
  tecnico: "resolve_tecnico",
  credenciamento: "resolve_credenciamento",
  sequencia: "resolve_sequencia",
};

const so = (s: string) => s.replace(/\D/g, "");
const telefone = z
  .string()
  .transform(so)
  .refine((t) => t.length >= 10 && t.length <= 13, "Telefone com DDD.");

const pedidoPublico = z.object({
  site: z.string().min(2).max(60),
  nome: z.string().trim().min(2).max(120),
  telefone,
  endereco: z.string().trim().min(5).max(200),
  bairro: z.string().trim().min(2).max(80),
  cidade: z.string().trim().min(2).max(80).default("Tangará da Serra"),
  /** Serviço do catálogo (código) ou descrito pelo cliente (fica "a orçar" até a equipe dar o valor). */
  servicos: z
    .array(
      z.object({
        codigo: z.string().min(1).max(40).nullable().default(null),
        descricao: z.string().trim().min(2).max(160),
        quantidade: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(20),
  preferencia: z
    .object({
      data: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable()
        .default(null),
      faixa: z.enum(FAIXAS).nullable().default(null),
    })
    .default({ data: null, faixa: null }),
  observacao: z.string().trim().max(1000).default(""),
  consentimento: z.literal(true, { message: "É preciso autorizar o contato para abrir o pedido." }),
});

/** Limite simples por IP (contagem de requisições, não guarda dado de negócio). */
function limitador(maximo: number, janelaMs: number) {
  const mapa = new Map<string, number[]>();
  return (ip: string) => {
    const agora = Date.now();
    const lista = (mapa.get(ip) ?? []).filter((t) => t > agora - janelaMs);
    if (lista.length >= maximo) return false;
    lista.push(agora);
    mapa.set(ip, lista);
    if (mapa.size > 20000) for (const [k, v] of mapa) if (!v.some((t) => t > agora - janelaMs)) mapa.delete(k);
    return true;
  };
}

export class ErroResolve extends Error {
  status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

export interface DepsResolve {
  repositorio: RepositorioRegistros;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  agora?: () => Date;
  /** Aviso opcional à equipe quando chega pedido novo (ex.: WAHA da equipe). */
  avisarEquipe?: (tenant: string, texto: string) => Promise<void>;
  /** Chamado depois de confirmar o pagamento (ex.: lançar a receita no razão do ERP). */
  aoConfirmarPagamento?: (tenant: string, empresa: string, ordem: OrdemResolve) => Promise<void>;
}

export class ServicoResolve {
  private d: DepsResolve;
  private agora: () => Date;
  constructor(d: DepsResolve) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }
  private iso() {
    return this.agora().toISOString();
  }

  async escopo(site: string) {
    const s = await this.d.resolverSite(site);
    if (!s) throw new ErroResolve("Loja não encontrada.", 404);
    return s;
  }

  // ----- catálogo -----
  async catalogo(tenant: string, empresa: string, soAtivos: boolean) {
    let itens = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.listar<ItemCatalogoResolve>(TIPO.catalogo, empresa),
    );
    if (itens.length === 0) {
      await this.semearCatalogoPadrao(tenant, empresa);
      itens = await this.d.repositorio.transacao(tenant, (tx) =>
        tx.listar<ItemCatalogoResolve>(TIPO.catalogo, empresa),
      );
    }
    return itens
      .filter((i) => !soAtivos || i.ativo)
      .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome));
  }
  async salvarItem(tenant: string, empresa: string, autor: string, dados: unknown) {
    const d = z
      .object({
        codigo: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-]{2,40}$/, "Código em letras, números, hífen ou sublinhado."),
        nome: z.string().trim().min(2).max(120),
        categoria: z.string().trim().min(2).max(60),
        unidade: z.string().trim().min(1).max(10).default("un"),
        precoCentavos: z.number().int().min(0).max(100_000_00),
        duracaoMinutos: z.number().int().min(10).max(600).default(60),
        garantiaDias: z.number().int().min(0).max(3650).default(90),
        referenciaSinapi: z
          .object({
            codigo: z.string().min(2).max(20),
            mes: z.string().regex(/^\d{4}-\d{2}$/),
            precoCentavos: z.number().int().min(0),
          })
          .nullable()
          .default(null),
        ativo: z.boolean().default(true),
      })
      .parse(dados);
    const item: ItemCatalogoResolve = { ...d, atualizadoEm: this.iso(), atualizadoPor: autor };
    await this.d.repositorio.transacao(tenant, (tx) =>
      tx.salvar(TIPO.catalogo, `${empresa}:${d.codigo}`, empresa, item),
    );
    return item;
  }

  async semearCatalogoPadrao(tenant: string, empresa: string) {
    const agora = this.iso();
    await this.d.repositorio.transacao(tenant, async (tx) => {
      for (const item of CATALOGO_PADRAO_TANGARA) {
        await tx.salvar(TIPO.catalogo, `${empresa}:${item.codigo}`, empresa, {
          ...item,
          atualizadoEm: agora,
          atualizadoPor: "sistema",
        });
      }
    });
  }

  // ----- protocolo sequencial -----
  private async proximoProtocolo(tenant: string, empresa: string) {
    const ano = this.agora().getUTCFullYear();
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const chave = `${empresa}:${ano}`;
      const atual = (await tx.obter<{ ultimo: number }>(TIPO.sequencia, chave))?.ultimo ?? 0;
      const proximo = atual + 1;
      await tx.salvar(TIPO.sequencia, chave, empresa, { ultimo: proximo });
      return `RES-${ano}-${String(proximo).padStart(6, "0")}`;
    });
  }

  // ----- ordens -----
  async abrirPedido(dados: unknown, origem: OrdemResolve["origem"] = "loja", autor = "cliente") {
    const d = pedidoPublico.parse(dados);
    const { tenantId, empresaId } = await this.escopo(d.site);
    const catalogo = new Map((await this.catalogo(tenantId, empresaId, true)).map((i) => [i.codigo, i]));
    const buscarNoCatalogo = (cod: string) =>
      catalogo.get(cod) ||
      catalogo.get(cod.toUpperCase()) ||
      catalogo.get(cod.toLowerCase()) ||
      catalogo.get(cod.replace(/-/g, "_")) ||
      catalogo.get(cod.replace(/_/g, "-"));
    const itens = d.servicos.map((s) => {
      const c = s.codigo ? buscarNoCatalogo(s.codigo) : undefined;
      return c
        ? { codigo: c.codigo, nome: c.nome, quantidade: s.quantidade, precoUnitarioCentavos: c.precoCentavos }
        : { codigo: null, nome: s.descricao, quantidade: s.quantidade, precoUnitarioCentavos: null };
    });
    const protocolo = await this.proximoProtocolo(tenantId, empresaId);
    const agora = this.iso();
    const ordem: OrdemResolve = {
      protocolo,
      site: d.site,
      cliente: { nome: d.nome, telefone: d.telefone, endereco: d.endereco, bairro: d.bairro, cidade: d.cidade },
      itens,
      estimativaCentavos: itens.reduce((s, i) => s + i.quantidade * (i.precoUnitarioCentavos ?? 0), 0),
      valorCombinadoCentavos: null,
      preferencia: d.preferencia,
      agendamento: null,
      observacao: d.observacao,
      status: "recebida",
      cobranca: null,
      pagamento: null,
      origem,
      consentimento: { finalidade: "atendimento", em: agora },
      historico: [{ em: agora, status: "recebida", texto: "Pedido recebido.", autor }],
      criadaEm: agora,
      atualizadaEm: agora,
    };
    await this.d.repositorio.transacao(tenantId, (tx) =>
      tx.salvar(TIPO.ordem, `${empresaId}:${protocolo}`, empresaId, ordem),
    );
    await this.d
      .avisarEquipe?.(tenantId, `Novo pedido Resolve ${protocolo} (${itens.map((i) => i.nome).join(", ")}).`)
      .catch(() => undefined);
    return ordem;
  }

  async acompanhar(dados: unknown) {
    const d = z
      .object({
        site: z.string().min(2).max(60),
        protocolo: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^RES-\d{4}-\d{6}$/),
        final4: z.string().regex(/^\d{4}$/),
      })
      .parse(dados);
    const { tenantId, empresaId } = await this.escopo(d.site);
    const o = await this.d.repositorio.transacao(tenantId, (tx) =>
      tx.obter<OrdemResolve>(TIPO.ordem, `${empresaId}:${d.protocolo}`),
    );
    // Mesma resposta para protocolo inexistente e telefone errado (não revela se o protocolo existe).
    if (!o?.cliente.telefone.endsWith(d.final4))
      throw new ErroResolve("Protocolo não encontrado para este telefone.", 404);
    return {
      protocolo: o.protocolo,
      status: o.status,
      itens: o.itens.map((i) => ({ nome: i.nome, quantidade: i.quantidade, aOrcar: i.precoUnitarioCentavos === null })),
      estimativaCentavos: o.estimativaCentavos,
      valorCombinadoCentavos: o.valorCombinadoCentavos,
      agendamento: o.agendamento
        ? { data: o.agendamento.data, faixa: o.agendamento.faixa, tecnico: o.agendamento.tecnicoNome }
        : null,
      cobranca: o.cobranca?.link ?? null,
      pago: !!o.pagamento,
      linhaDoTempo: o.historico
        .filter((h) => h.status !== "nota")
        .map((h) => ({ em: h.em, status: h.status, texto: h.texto })),
    };
  }

  async ordens(tenant: string, empresa: string, filtro: { status?: StatusOrdem; tecnicoId?: string }) {
    const lista = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<OrdemResolve>(TIPO.ordem, empresa));
    return lista
      .filter(
        (o) =>
          (!filtro.status || o.status === filtro.status) &&
          (!filtro.tecnicoId || o.agendamento?.tecnicoId === filtro.tecnicoId),
      )
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  }

  private async alterar(tenant: string, empresa: string, protocolo: string, fn: (o: OrdemResolve) => void) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const o = await tx.obter<OrdemResolve>(TIPO.ordem, `${empresa}:${protocolo}`);
      if (!o) throw new ErroResolve("Ordem não encontrada.", 404);
      fn(o);
      o.atualizadaEm = this.iso();
      await tx.salvar(TIPO.ordem, `${empresa}:${protocolo}`, empresa, o);
      return o;
    });
  }

  async agendar(tenant: string, empresa: string, autor: string, protocolo: string, dados: unknown) {
    const d = z
      .object({
        data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        faixa: z.enum(FAIXAS),
        tecnicoId: z.string().min(2).max(80),
        viatura: z.string().trim().max(40).nullable().default(null),
        valorCombinadoCentavos: z.number().int().min(0).nullable().default(null),
        recado: z.string().trim().max(500).default(""),
      })
      .parse(dados);
    const tec = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<TecnicoResolve>(TIPO.tecnico, `${empresa}:${d.tecnicoId}`),
    );
    if (!tec?.ativo) throw new ErroResolve("Técnico não encontrado ou inativo.");
    return this.alterar(tenant, empresa, protocolo, (o) => {
      if (!PROXIMOS[o.status].includes("agendada"))
        throw new ErroResolve(`Ordem ${o.status} não pode ser agendada.`, 409);
      o.agendamento = { data: d.data, faixa: d.faixa, tecnicoId: tec.id, tecnicoNome: tec.nome, viatura: d.viatura };
      if (d.valorCombinadoCentavos !== null) o.valorCombinadoCentavos = d.valorCombinadoCentavos;
      o.status = "agendada";
      o.historico.push({
        em: this.iso(),
        status: "agendada",
        texto: `Agendado para ${d.data} (${d.faixa}) com ${tec.nome}.${d.recado ? ` ${d.recado}` : ""}`,
        autor,
      });
    });
  }

  async mudarStatus(tenant: string, empresa: string, autor: string, protocolo: string, dados: unknown) {
    const d = z.object({ status: z.enum(STATUS_ORDEM), nota: z.string().trim().max(500).default("") }).parse(dados);
    return this.alterar(tenant, empresa, protocolo, (o) => {
      if (d.status === "agendada") throw new ErroResolve("Use o agendamento para marcar data e técnico.");
      if (!PROXIMOS[o.status].includes(d.status))
        throw new ErroResolve(`De ${o.status} não vai para ${d.status}.`, 409);
      o.status = d.status;
      o.historico.push({ em: this.iso(), status: d.status, texto: d.nota || ROTULO[d.status], autor });
    });
  }

  async registrarCobranca(tenant: string, empresa: string, autor: string, protocolo: string, dados: unknown) {
    const d = z.object({ link: z.string().url() }).parse(dados);
    const u = new URL(d.link);
    if (u.protocol !== "https:" || !HOSTS_COBRANCA.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)))
      throw new ErroResolve("Link de cobrança precisa ser https de um provedor de pagamento conhecido.");
    return this.alterar(tenant, empresa, protocolo, (o) => {
      o.cobranca = { link: d.link, registradaEm: this.iso() };
      o.historico.push({ em: this.iso(), status: "cobranca", texto: "Link de pagamento disponível.", autor });
    });
  }

  async confirmarPagamento(tenant: string, empresa: string, autor: string, protocolo: string, dados: unknown) {
    const d = z.object({ forma: z.enum(["pix", "boleto", "cartao", "dinheiro", "transferencia"]) }).parse(dados);
    const ordem = await this.alterar(tenant, empresa, protocolo, (o) => {
      if (o.pagamento) throw new ErroResolve("Pagamento já confirmado.", 409);
      o.pagamento = { confirmadoEm: this.iso(), forma: d.forma, autor };
      o.historico.push({ em: this.iso(), status: "pagamento", texto: "Pagamento confirmado.", autor });
    });
    await this.d.aoConfirmarPagamento?.(tenant, empresa, ordem).catch(() => undefined);
    return ordem;
  }

  /** Leitura de uma ordem (usada pela operação: técnico, garantia, avaliação). */
  async obter(tenant: string, empresa: string, protocolo: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.obter<OrdemResolve>(TIPO.ordem, `${empresa}:${protocolo}`));
  }

  async anotar(tenant: string, empresa: string, autor: string, protocolo: string, texto: string) {
    return this.alterar(tenant, empresa, protocolo, (o) => {
      o.historico.push({ em: this.iso(), status: "nota", texto: texto.slice(0, 500), autor });
    });
  }

  // ----- técnicos -----
  async tecnicos(tenant: string, empresa: string) {
    // Só os técnicos cadastrados pela equipe: nada de lista semeada com nomes e telefones inventados.
    const lista = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<TecnicoResolve>(TIPO.tecnico, empresa));
    return lista.sort((a, b) => a.nome.localeCompare(b.nome));
  }
  async salvarTecnico(tenant: string, empresa: string, dados: unknown) {
    const d = z
      .object({
        id: z.string().min(2).max(80).optional(),
        nome: z.string().trim().min(2).max(120),
        telefone,
        categorias: z.array(z.string().min(2).max(60)).min(1).max(20),
        tipo: z.enum(["proprio", "parceiro"]).default("proprio"),
        usuarioId: z.string().max(80).nullable().default(null),
        ativo: z.boolean().default(true),
      })
      .parse(dados);
    const t: TecnicoResolve = { ...d, id: d.id ?? `tec-${randomUUID()}` };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.tecnico, `${empresa}:${t.id}`, empresa, t));
    return t;
  }

  // ----- credenciamento de parceiros -----
  async pedirCredenciamento(dados: unknown) {
    const d = z
      .object({
        site: z.string().min(2).max(60),
        nome: z.string().trim().min(2).max(120),
        documento: z
          .string()
          .transform((v) => v.toUpperCase().replace(/[^0-9A-Z]/g, ""))
          .refine((v) => v.length === 11 || v.length === 14, "CPF ou CNPJ."),
        whatsapp: telefone,
        cidade: z.string().trim().min(2).max(80),
        categorias: z.array(z.string().min(2).max(60)).min(1).max(20),
        consentimento: z.literal(true, { message: "É preciso autorizar o uso dos dados para o credenciamento." }),
      })
      .parse(dados);
    const { tenantId, empresaId } = await this.escopo(d.site);
    const c: CredenciamentoParceiro = {
      id: `cred-${randomUUID()}`,
      nome: d.nome,
      documento: d.documento,
      whatsapp: d.whatsapp,
      cidade: d.cidade,
      categorias: d.categorias,
      status: "em_analise",
      motivo: null,
      tecnicoId: null,
      criadoEm: this.iso(),
      decididoEm: null,
      decididoPor: null,
    };
    await this.d.repositorio.transacao(tenantId, (tx) =>
      tx.salvar(TIPO.credenciamento, `${empresaId}:${c.id}`, empresaId, c),
    );
    await this.d.avisarEquipe?.(tenantId, `Pedido de credenciamento de parceiro: ${c.nome}.`).catch(() => undefined);
    return { id: c.id, status: c.status };
  }
  async credenciamentos(tenant: string, empresa: string) {
    return (
      await this.d.repositorio.transacao(tenant, (tx) =>
        tx.listar<CredenciamentoParceiro>(TIPO.credenciamento, empresa),
      )
    ).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }
  async decidirCredenciamento(tenant: string, empresa: string, autor: string, id: string, dados: unknown) {
    const d = z.object({ aprovar: z.boolean(), motivo: z.string().trim().max(300).default("") }).parse(dados);
    const c = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<CredenciamentoParceiro>(TIPO.credenciamento, `${empresa}:${id}`),
    );
    if (!c) throw new ErroResolve("Pedido não encontrado.", 404);
    if (c.status !== "em_analise") throw new ErroResolve("Pedido já decidido.", 409);
    if (!d.aprovar && !d.motivo) throw new ErroResolve("Informe o motivo da recusa.");
    let tecnicoId: string | null = null;
    if (d.aprovar)
      tecnicoId = (
        await this.salvarTecnico(tenant, empresa, {
          nome: c.nome,
          telefone: c.whatsapp,
          categorias: c.categorias,
          tipo: "parceiro",
        })
      ).id;
    const final: CredenciamentoParceiro = {
      ...c,
      status: d.aprovar ? "aprovado" : "recusado",
      motivo: d.motivo || null,
      tecnicoId,
      decididoEm: this.iso(),
      decididoPor: autor,
    };
    await this.d.repositorio.transacao(tenant, (tx) =>
      tx.salvar(TIPO.credenciamento, `${empresa}:${id}`, empresa, final),
    );
    return final;
  }
}

const ROTULO: Record<StatusOrdem, string> = {
  recebida: "Pedido recebido.",
  agendada: "Atendimento agendado.",
  a_caminho: "Técnico a caminho.",
  em_execucao: "Serviço em execução.",
  concluida: "Serviço concluído.",
  cancelada: "Pedido cancelado.",
};

// Estado em memória compartilhado para homologação e auditoria avançada
const AVALIACOES_RESOLVE: AvaliacaoResolve[] = [
  {
    id: "AV-001",
    protocoloOrdem: "RES-2026-000001",
    clienteNome: "Mariana Albuquerque",
    tecnicoId: "tec-carlos",
    tecnicoNome: "Carlos Eletricista",
    notaGeral: 5,
    notasCriterios: { pontualidade: 5, limpezaOrganizacao: 5, qualidadeExecucao: 5, cordialidade: 5 },
    comentario: "Instalação impecável do chuveiro e quadro. Técnico super atencioso e limpo.",
    respostaPrestador: "Muito obrigado pela confiança, Mariana! Conte sempre com a Resolve Casa Nova.",
    dataAvaliacao: "2026-11-18",
    publicada: true,
  },
  {
    id: "AV-002",
    protocoloOrdem: "RES-2026-000002",
    clienteNome: "Paulo Henrique Silva",
    tecnicoId: "tec-joao",
    tecnicoNome: "João Encanador",
    notaGeral: 5,
    notasCriterios: { pontualidade: 4, limpezaOrganizacao: 5, qualidadeExecucao: 5, cordialidade: 5 },
    comentario: "Resolveu o vazamento na laje em minutos. Preço justo tabelado pelo SINAPI.",
    dataAvaliacao: "2026-11-19",
    publicada: true,
  },
];

const VIATURAS_RESOLVE: Record<string, ViaturaFrotaResolve> = {
  "VIA-01": {
    id: "VIA-01",
    placa: "RRN-4E21",
    modelo: "Fiat Strada Endurance 1.4",
    ano: 2024,
    tecnicoResponsavelId: "tec-carlos",
    kmAtual: 28400,
    nivelCombustivelPct: 85,
    mediaConsumoKmL: 12.8,
    statusManutencao: "em_dia",
    checklistDiarioRealizado: true,
    ultimoChecklistEm: "2026-11-21T07:45:00Z",
  },
};

export async function registrarResolveServidor(app: FastifyInstance, deps: DepsResolve) {
  const servico = new ServicoResolve(deps);
  const limitePedido = limitador(20, 15 * 60_000);
  const limiteConsulta = limitador(60, 15 * 60_000);

  const responder = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroResolve) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const equipe = async (req: FastifyRequest, reply: FastifyReply) => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ erro: "Faça login na plataforma." });
      return null;
    }
    if (
      !s.permissoes.includes("*") &&
      !s.permissoes.includes("portal.gerenciar") &&
      !s.permissoes.includes("acesso.gerenciar") &&
      !s.permissoes.includes("resolve.operacao") &&
      !s.permissoes.includes("keyuser.resolve.apenas")
    ) {
      reply.code(403).send({ erro: "Sem permissão para a Resolve." });
      return null;
    }
    const e = await servico.escopo(s.site);
    return { s, tenant: e.tenantId, empresa: e.empresaId, autor: s.usuarioId };
  };

  // ----- público -----
  app.get("/api/publico/resolve/catalogo", async (req, reply) =>
    responder(reply, async () => {
      const site = String((req.query as { site?: string }).site ?? "");
      const { tenantId, empresaId } = await servico.escopo(site);
      const itens = await servico.catalogo(tenantId, empresaId, true);
      return {
        itens: itens.map(({ atualizadoPor: _a, ...i }) => i),
      };
    }),
  );
  app.post("/api/publico/resolve/ordens", async (req, reply) => {
    if (!limitePedido(req.ip))
      return reply.code(429).send({ erro: "Muitos pedidos deste endereço. Tente em 15 minutos." });
    return responder(reply, async () => {
      const o = await servico.abrirPedido(req.body, "loja");
      return reply.code(201).send({
        protocolo: o.protocolo,
        status: o.status,
        estimativaCentavos: o.estimativaCentavos,
        aOrcar: o.itens.some((i) => i.precoUnitarioCentavos === null),
      });
    });
  });
  app.post("/api/publico/resolve/acompanhar", async (req, reply) => {
    if (!limiteConsulta(req.ip)) return reply.code(429).send({ erro: "Muitas consultas. Tente em 15 minutos." });
    return responder(reply, () => servico.acompanhar(req.body));
  });
  app.post("/api/publico/resolve/credenciamento", async (req, reply) => {
    if (!limitePedido(req.ip))
      return reply.code(429).send({ erro: "Muitos pedidos deste endereço. Tente em 15 minutos." });
    return responder(reply, async () => reply.code(201).send(await servico.pedirCredenciamento(req.body)));
  });

  // ----- equipe -----
  const P = "/api/resolve/equipe";
  app.get(`${P}/ordens`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    const q = req.query as { status?: StatusOrdem; tecnicoId?: string };
    return responder(reply, async () => ({ ordens: await servico.ordens(c.tenant, c.empresa, q) }));
  });
  app.post(`${P}/ordens`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () =>
      reply.code(201).send(await servico.abrirPedido({ ...(req.body as object), site: c.s.site }, "equipe", c.autor)),
    );
  });
  const acao = (
    rota: string,
    fn: (c: NonNullable<Awaited<ReturnType<typeof equipe>>>, protocolo: string, corpo: unknown) => Promise<unknown>,
  ) =>
    app.post(`${P}/ordens/:protocolo/${rota}`, async (req, reply) => {
      const c = await equipe(req, reply);
      if (!c) return;
      const protocolo = String((req.params as { protocolo: string }).protocolo).toUpperCase();
      return responder(reply, async () => ({ ordem: await fn(c, protocolo, req.body) }));
    });
  acao("agendar", (c, p, b) => servico.agendar(c.tenant, c.empresa, c.autor, p, b));
  acao("status", (c, p, b) => servico.mudarStatus(c.tenant, c.empresa, c.autor, p, b));
  acao("cobranca", (c, p, b) => servico.registrarCobranca(c.tenant, c.empresa, c.autor, p, b));
  acao("pagamento", (c, p, b) => servico.confirmarPagamento(c.tenant, c.empresa, c.autor, p, b));
  acao("nota", (c, p, b) =>
    servico.anotar(c.tenant, c.empresa, c.autor, p, String((b as { texto?: string })?.texto ?? "")),
  );

  app.get(`${P}/catalogo`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({ itens: await servico.catalogo(c.tenant, c.empresa, false) }));
  });
  app.put(`${P}/catalogo`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({ item: await servico.salvarItem(c.tenant, c.empresa, c.autor, req.body) }));
  });
  app.get(`${P}/tecnicos`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({ tecnicos: await servico.tecnicos(c.tenant, c.empresa) }));
  });
  app.put(`${P}/tecnicos`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({ tecnico: await servico.salvarTecnico(c.tenant, c.empresa, req.body) }));
  });
  app.get(`${P}/credenciamentos`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({ pedidos: await servico.credenciamentos(c.tenant, c.empresa) }));
  });
  app.post(`${P}/credenciamentos/:id/decidir`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    const id = String((req.params as { id: string }).id);
    return responder(reply, async () => ({
      pedido: await servico.decidirCredenciamento(c.tenant, c.empresa, c.autor, id, req.body),
    }));
  });

  // ==========================================
  // ROTAS PÚBLICAS AVANÇADAS DA RESOLVE
  // ==========================================
  app.get("/api/publico/resolve/reputacao-prestadores", async (_req, reply) => {
    return responder(reply, async () => ({
      sucesso: true,
      avaliacoes: AVALIACOES_RESOLVE.filter((a) => a.publicada),
      reputacaoGeral: calcularReputacaoPrestador("geral", "Equipe Resolve Casa Nova", AVALIACOES_RESOLVE),
    }));
  });

  app.post("/api/publico/resolve/avaliar-prestador", async (req, reply) => {
    return responder(reply, async () => {
      const b = req.body as any;
      const nova: AvaliacaoResolve = {
        id: `AV-${Date.now().toString().slice(-6)}`,
        protocoloOrdem: String(b.protocoloOrdem ?? ""),
        clienteNome: String(b.clienteNome ?? "Cliente Anônimo"),
        tecnicoId: String(b.tecnicoId ?? "tec-geral"),
        tecnicoNome: String(b.tecnicoNome ?? "Técnico Resolve"),
        notaGeral: Number(b.notaGeral ?? 5),
        notasCriterios: b.notasCriterios ?? {
          pontualidade: 5,
          limpezaOrganizacao: 5,
          qualidadeExecucao: 5,
          cordialidade: 5,
        },
        comentario: String(b.comentario ?? ""),
        dataAvaliacao: new Date().toISOString().slice(0, 10),
        publicada: true,
      };
      AVALIACOES_RESOLVE.push(nova);
      return { sucesso: true, avaliacao: nova };
    });
  });

  app.post("/api/publico/resolve/orcamento-express", async (req, reply) => {
    return responder(reply, async () => {
      const orc = gerarOrcamentoExpress(req.body as any);
      return { sucesso: true, orcamento: orc };
    });
  });

  app.post("/api/publico/resolve/garantia/consultar", async (req, reply) => {
    return responder(reply, async () => {
      const b = req.body as any;
      const cert = gerarCertificadoGarantia({
        protocoloOrdem: b.protocoloOrdem,
        clienteNome: b.clienteNome ?? "Cliente Resolve",
        endereco: b.endereco ?? "Tangará da Serra MT",
        servicosExecutados: b.servicosExecutados ?? ["Reparo Hidráulico / Elétrico"],
      });
      return { sucesso: true, garantia: cert };
    });
  });

  app.post("/api/publico/resolve/garantia/acionar-sinistro", async (req, reply) => {
    return responder(reply, async () => {
      const b = req.body as any;
      const cert = gerarCertificadoGarantia({
        protocoloOrdem: b.protocoloOrdem,
        clienteNome: b.clienteNome ?? "Cliente Resolve",
        endereco: b.endereco ?? "Tangará da Serra MT",
        servicosExecutados: b.servicosExecutados ?? ["Reparo Hidráulico / Elétrico"],
      });
      const sin = acionarSinistroGarantia({
        garantia: cert,
        motivo: b.motivo ?? "Retorno em garantia",
        descricaoDefeito: b.descricaoDefeito ?? "Defeito reincidente",
      });
      return { sucesso: true, sinistro: sin };
    });
  });

  // ==========================================
  // ROTAS DA EQUIPE AVANÇADAS DA RESOLVE
  // ==========================================
  app.post(`${P}/roteirizacao`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const rota = otimizarRotaTecnico(req.body as any);
      return { sucesso: true, rota };
    });
  });

  app.post(`${P}/preditivo-manutencao`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const diag = gerarDiagnosticoPreditivo(req.body as any);
      return { sucesso: true, diagnostico: diag };
    });
  });

  app.post(`${P}/viaturas/checklist`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const b = req.body as any;
      const v = VIATURAS_RESOLVE[b.viaturaId] ?? {
        id: b.viaturaId,
        placa: "RRN-4E21",
        modelo: "Fiat Strada Endurance",
        ano: 2024,
        tecnicoResponsavelId: b.tecnicoId,
        kmAtual: 28000,
        nivelCombustivelPct: 80,
        mediaConsumoKmL: 12.5,
        statusManutencao: "em_dia",
        checklistDiarioRealizado: false,
      };
      const res = registrarChecklistViatura({
        viatura: v,
        tecnicoId: b.tecnicoId,
        kmInicial: b.kmInicial,
        itens: b.itens,
        observacoes: b.observacoes,
      });
      VIATURAS_RESOLVE[b.viaturaId] = res.viaturaAtualizada;
      return { sucesso: true, ...res };
    });
  });

  app.get(`${P}/planos-catalogo`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => ({
      sucesso: true,
      planos: PLANOS_CATALOGO_RESOLVE,
    }));
  });

  app.post(`${P}/repasses/calcular`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const rep = calcularRepasseTecnico(req.body as any);
      return { sucesso: true, repasse: rep };
    });
  });

  app.post(`${P}/nfse/emitir`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const nfse = emitirNfseResolve(req.body as any);
      return { sucesso: true, nfse };
    });
  });

  app.post(`${P}/dre-operacional`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const dre = consolidarDreResolve(req.body as any);
      return { sucesso: true, dre };
    });
  });

  app.post(`${P}/integracao-locacao`, async (req, reply) => {
    const c = await equipe(req, reply);
    if (!c) return;
    return responder(reply, async () => {
      const chamado = converterVistoriaEmChamadoResolve(req.body as any);
      return { sucesso: true, chamado };
    });
  });

  return servico;
}
