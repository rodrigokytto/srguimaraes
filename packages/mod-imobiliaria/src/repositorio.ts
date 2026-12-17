import type { EventoDominio } from "@plataforma/modulo-sdk";
import { conflitoDeAgenda, responsavelVisita, visitaAgendada } from "./agenda.ts";
import type { AgenteId, ConfigAgentes, ExecucaoAgente, SugestaoAgente } from "./agentes.ts";
import { type AlteracaoSugestao, prepararDecisao } from "./decisao-atomica.ts";
export interface EventoPedido {
  evento: EventoDominio;
  empresaId: string;
  entregue: boolean;
}
/** Depois disso o evento fica parado na fila, visível para conciliação, sem novas tentativas. */
export const MAX_TENTATIVAS_EVENTO = 20;
interface EventoPedidoGuardado extends EventoPedido {
  criadoEm: number;
  tentativas: number;
  proximaTentativaEm: number;
  ultimoErro: string | null;
}

import type { RegistroBusca } from "./inteligencia.ts";
import type { AgendamentoVisita, Imovel, Lead, SiteImobiliaria, StatusImovel, StatusLead, TipoLead } from "./tipos.ts";
import type { RegistroAuditoria } from "./titular.ts";

export interface FiltroSugestoes {
  status?: SugestaoAgente["status"][];
  agente?: AgenteId[];
  desde?: Date;
}

/**
 * Onde o módulo guarda imóveis, pedidos e a configuração dos sites.
 * Duas implementações: em memória (demonstração e testes) e Postgres (produção).
 */
/** A equipe pode assumir uma visita sem responsável e reagendar suas próprias visitas. */
export function podeAtribuirVisita(lead: Lead, destino: string | null | undefined, usuario: string | null | undefined) {
  if (usuario === undefined || destino === undefined) return true;
  const atual = responsavelVisita(lead);
  return !!usuario && destino === usuario && (!atual || atual === usuario);
}

export interface RepositorioImobiliaria {
  /** Acha o site pela chave ("guimaraes") ou pelo domínio ("guimaraesimoveistga.com.br"). */
  resolverSite(chaveOuHost: string): Promise<SiteImobiliaria | null>;
  salvarSite(site: SiteImobiliaria): Promise<void>;
  listarImoveis(tenantId: string, empresaId: string, status?: readonly StatusImovel[]): Promise<Imovel[]>;
  obterImovel(tenantId: string, id: string): Promise<Imovel | null>;
  /** Pelo slug da URL ou pelo código (CA2615). */
  obterImovelPorChave(tenantId: string, empresaId: string, chave: string): Promise<Imovel | null>;
  salvarImovel(imovel: Imovel): Promise<Imovel>;
  proximoSequencial(tenantId: string, empresaId: string): Promise<number>;
  registrarVisualizacao(tenantId: string, imovelId: string): Promise<void>;
  salvarLead(lead: Lead): Promise<Lead>;
  criarLeadSeAusente(lead: Lead): Promise<{ novo: boolean; lead: Lead }>;
  criarPedidoComEvento(lead: Lead, evento: EventoDominio): Promise<{ novo: boolean; lead: Lead }>;
  /** Reserva (prazo padrão 10 min) os pendentes em ordem de chegada; o mesmo evento não sai para dois reprocessadores. */
  reservarEventosPendentes(tenant: string, limite: number, prazoMs?: number): Promise<EventoPedido[]>;
  /** Marca entregue e retira nome, telefone e e-mail do envelope guardado. */
  confirmarEvento(tenant: string, id: string): Promise<void>;
  /** Registra a falha (sem dados pessoais) e agenda nova tentativa com recuo. */
  falharEvento(tenant: string, id: string, erro: string): Promise<void>;
  salvarProximaAcao(
    tenant: string,
    empresa: string,
    pedidoId: string,
    acao: NonNullable<Lead["proximaAcao"]>,
    agora: Date,
    substituirId?: string,
  ): Promise<Lead | null>;
  agendarVisita(
    tenant: string,
    empresa: string,
    id: string,
    agenda: AgendamentoVisita,
    agora: Date,
    somentePropria?: boolean,
  ): Promise<Lead | null>;
  atualizarLead(
    tenant: string,
    empresa: string,
    id: string,
    campos: Partial<Pick<Lead, "status" | "observacoesInternas" | "responsavelId">>,
    agora: Date,
    usuarioAgenda?: string | null,
  ): Promise<Lead | null>;
  obterLead(tenantId: string, id: string): Promise<Lead | null>;
  listarLeads(
    tenantId: string,
    empresaId: string,
    filtro?: { status?: StatusLead[]; tipo?: TipoLead[]; desde?: Date },
  ): Promise<Lead[]>;

  /** Buscas feitas no site (texto e filtros, sem dado pessoal). */
  registrarBusca(busca: RegistroBusca): Promise<void>;
  listarBuscas(tenantId: string, empresaId: string, desde: Date): Promise<RegistroBusca[]>;

  /** Sugestões dos agentes, que só valem depois de aprovadas. */
  salvarSugestao(sugestao: SugestaoAgente): Promise<SugestaoAgente>;
  confirmarDecisao(
    sugestao: SugestaoAgente,
    esperado: SugestaoAgente["status"],
    mudanca?: AlteracaoSugestao,
  ): Promise<SugestaoAgente | null>;
  obterSugestao(tenantId: string, id: string): Promise<SugestaoAgente | null>;
  listarSugestoes(tenantId: string, empresaId: string, filtro?: FiltroSugestoes): Promise<SugestaoAgente[]>;
  /** Todas as chaves já sugeridas (para o agente não repetir). */
  chavesSugeridas(tenantId: string, empresaId: string): Promise<Set<string>>;

  salvarExecucao(execucao: ExecucaoAgente): Promise<void>;
  listarExecucoes(tenantId: string, empresaId: string, limite: number): Promise<ExecucaoAgente[]>;

  obterConfigAgentes(tenantId: string, empresaId: string): Promise<Partial<ConfigAgentes>>;
  salvarConfigAgentes(tenantId: string, empresaId: string, config: ConfigAgentes): Promise<void>;

  /** Trilha de auditoria (titular, ações automáticas dos agentes). Sem dado pessoal em claro. */
  registrarAuditoria(registro: RegistroAuditoria): Promise<void>;
  listarAuditoria(tenantId: string, empresaId: string, limite: number): Promise<RegistroAuditoria[]>;
}

export class RepositorioMemoria implements RepositorioImobiliaria {
  sites = new Map<string, SiteImobiliaria>();
  imoveis = new Map<string, Imovel>();
  leads = new Map<string, Lead>();
  buscas: RegistroBusca[] = [];
  sugestoes = new Map<string, SugestaoAgente>();
  execucoes: ExecucaoAgente[] = [];
  configAgentes = new Map<string, ConfigAgentes>();
  auditoria: RegistroAuditoria[] = [];
  sequenciais = new Map<string, number>();
  eventosPedidos = new Map<string, EventoPedidoGuardado>();

  constructor(inicial?: { sites?: SiteImobiliaria[]; imoveis?: Imovel[]; sequencialInicial?: number }) {
    for (const s of inicial?.sites ?? []) this.sites.set(s.chave, s);
    for (const i of inicial?.imoveis ?? []) this.imoveis.set(i.id, i);
    if (inicial?.sequencialInicial) {
      for (const s of inicial.sites ?? [])
        this.sequenciais.set(`${s.tenantId}:${s.empresaId}`, inicial.sequencialInicial);
    }
  }

  async resolverSite(chaveOuHost: string) {
    const alvo = chaveOuHost.toLowerCase().replace(/^www\./, "");
    for (const s of this.sites.values()) {
      if (s.chave === alvo || s.hosts.some((h) => h.toLowerCase().replace(/^www\./, "") === alvo)) return s;
    }
    if (alvo.includes("gama") || alvo.includes("domus")) {
      return this.sites.get("domus") ?? null;
    }
    if (
      alvo.includes("guimaraes") ||
      alvo.includes("srguimaraes") ||
      alvo.includes("nossaguimaraes") ||
      alvo.includes("guimaraes") ||
      alvo.includes("kytto")
    ) {
      return this.sites.get("guimaraes") ?? null;
    }
    return null;
  }

  async salvarSite(site: SiteImobiliaria) {
    this.sites.set(site.chave, site);
  }

  async listarImoveis(tenantId: string, empresaId: string, status?: readonly StatusImovel[]) {
    return [...this.imoveis.values()].filter(
      (i) => i.tenantId === tenantId && i.empresaId === empresaId && (!status || status.includes(i.status)),
    );
  }

  async obterImovel(tenantId: string, id: string) {
    const alvo = id.trim();
    const cod = alvo.toUpperCase();
    const i = this.imoveis.get(id);
    if (i && i.tenantId === tenantId) return i;
    for (const item of this.imoveis.values()) {
      if (item.tenantId !== tenantId) continue;
      if (item.id === alvo || item.codigo === cod) return item;
    }
    return null;
  }

  async obterImovelPorChave(tenantId: string, empresaId: string, chave: string) {
    const alvo = chave.trim();
    const codigo = alvo.toUpperCase();
    const codMatch = alvo.match(/(?:^|[^a-zA-Z0-9])([a-zA-Z]{2}\d{2,6})(?:$|[^a-zA-Z0-9])/i);
    const codExtraido = codMatch?.[1]?.toUpperCase() ?? null;
    for (const i of this.imoveis.values()) {
      if (i.tenantId !== tenantId || i.empresaId !== empresaId) continue;
      if (i.slug === alvo || i.codigo === codigo || (codExtraido && i.codigo === codExtraido)) return i;
    }
    return null;
  }

  async salvarImovel(imovel: Imovel) {
    this.imoveis.set(imovel.id, imovel);
    return imovel;
  }

  async proximoSequencial(tenantId: string, empresaId: string) {
    const chave = `${tenantId}:${empresaId}`;
    const atual = this.sequenciais.get(chave) ?? (await this.maiorCodigo(tenantId, empresaId));
    const proximo = atual + 1;
    this.sequenciais.set(chave, proximo);
    return proximo;
  }

  private async maiorCodigo(tenantId: string, empresaId: string) {
    const numeros = (await this.listarImoveis(tenantId, empresaId)).map(
      (i) => Number(i.codigo.replace(/\D/g, "")) || 0,
    );
    return Math.max(0, ...numeros);
  }

  async registrarVisualizacao(tenantId: string, imovelId: string) {
    const i = await this.obterImovel(tenantId, imovelId);
    if (i) i.visualizacoes += 1;
  }

  async criarLeadSeAusente(lead: Lead) {
    const atual = this.leads.get(lead.id);
    if (atual) {
      if (atual.tenantId !== lead.tenantId || atual.empresaId !== lead.empresaId) throw Error("Chave não disponível.");
      return { novo: false, lead: structuredClone(atual) };
    }
    this.leads.set(lead.id, structuredClone(lead));
    return { novo: true, lead: structuredClone(lead) };
  }

  async criarPedidoComEvento(lead: Lead, evento: EventoDominio) {
    if (evento.tenantId !== lead.tenantId || evento.aggregateId !== lead.id)
      throw new Error("Evento incompatível com pedido.");
    const atual = this.leads.get(lead.id);
    if (atual) {
      if (
        atual.tenantId !== lead.tenantId ||
        atual.empresaId !== lead.empresaId ||
        atual.nome !== lead.nome ||
        atual.telefone !== lead.telefone ||
        atual.tipo !== lead.tipo
      )
        throw new Error("Chave de pedido já utilizada com outros dados.");
      return { novo: false, lead: structuredClone(atual) };
    }
    const copia = structuredClone(lead);
    const agora = Date.now();
    const registro: EventoPedidoGuardado = structuredClone({
      evento,
      empresaId: lead.empresaId,
      entregue: false,
      criadoEm: agora + this.eventosPedidos.size / 1000,
      tentativas: 0,
      proximaTentativaEm: 0,
      ultimoErro: null,
    });
    this.eventosPedidos.set(`${lead.tenantId}:${evento.id}`, registro);
    this.leads.set(lead.id, copia);
    return { novo: true, lead: structuredClone(copia) };
  }
  async reservarEventosPendentes(tenant: string, limite: number, prazoMs = 600_000) {
    const agora = Date.now();
    const lote = [...this.eventosPedidos.values()]
      .filter(
        (r) =>
          r.evento.tenantId === tenant &&
          !r.entregue &&
          r.proximaTentativaEm <= agora &&
          r.tentativas < MAX_TENTATIVAS_EVENTO,
      )
      .sort((a, b) => a.criadoEm - b.criadoEm)
      .slice(0, limite);
    for (const r of lote) {
      r.tentativas++;
      r.proximaTentativaEm = agora + prazoMs;
    }
    return structuredClone(lote.map(({ evento, empresaId, entregue }) => ({ evento, empresaId, entregue })));
  }
  async confirmarEvento(tenant: string, id: string) {
    const e = this.eventosPedidos.get(`${tenant}:${id}`);
    if (!e) return;
    e.entregue = true;
    e.ultimoErro = null;
    const { nome: _n, telefone: _t, email: _e, ...dados } = (e.evento.dados ?? {}) as Record<string, unknown>;
    e.evento = { ...e.evento, dados };
  }
  async falharEvento(tenant: string, id: string, erro: string) {
    const e = this.eventosPedidos.get(`${tenant}:${id}`);
    if (!e || e.entregue) return;
    e.ultimoErro = erro.slice(0, 200);
    e.proximaTentativaEm = Date.now() + Math.min(3600, 2 ** e.tentativas * 30) * 1000;
  }

  async salvarLead(lead: Lead) {
    this.leads.set(lead.id, lead);
    return lead;
  }

  async salvarProximaAcao(
    tenant: string,
    empresa: string,
    pedidoId: string,
    acao: NonNullable<Lead["proximaAcao"]>,
    agora: Date,
    substituirId?: string,
  ) {
    const atual = this.leads.get(pedidoId);
    if (!atual || atual.tenantId !== tenant || atual.empresaId !== empresa) return null;
    if (
      substituirId
        ? atual.proximaAcao?.id !== substituirId || !!atual.proximaAcao.concluidaEm
        : ["ganho", "perdido"].includes(atual.status)
    )
      return null;
    const novo = { ...atual, proximaAcao: acao, atualizadoEm: agora };
    this.leads.set(pedidoId, novo);
    return novo;
  }

  async agendarVisita(
    tenant: string,
    empresa: string,
    id: string,
    agenda: AgendamentoVisita,
    agora: Date,
    somentePropria = false,
  ) {
    const atual = this.leads.get(id);
    if (
      !atual ||
      atual.tenantId !== tenant ||
      atual.empresaId !== empresa ||
      ["ganho", "perdido"].includes(atual.status) ||
      (somentePropria && !podeAtribuirVisita(atual, agenda.responsavelId, agenda.responsavelId)) ||
      conflitoDeAgenda([...this.leads.values()], atual, agenda)
    )
      return null;
    const novo: Lead = {
      ...atual,
      visita: visitaAgendada(agenda),
      responsavelId: agenda.responsavelId,
      status: "visita_agendada",
      atualizadoEm: agora,
    };
    this.leads.set(id, novo);
    return structuredClone(novo);
  }
  async atualizarLead(
    tenant: string,
    empresa: string,
    id: string,
    campos: Partial<Pick<Lead, "status" | "observacoesInternas" | "responsavelId">>,
    agora: Date,
    usuarioAgenda?: string | null,
  ) {
    const atual = this.leads.get(id);
    if (!atual || atual.tenantId !== tenant || atual.empresaId !== empresa) return null;
    if (atual.visita && !podeAtribuirVisita(atual, campos.responsavelId, usuarioAgenda)) return null;
    if (campos.status === "visita_agendada" && !atual.visita?.agendamento) return null;
    if (atual.visita?.agendamento && campos.responsavelId !== undefined && campos.responsavelId !== atual.responsavelId)
      return null;
    const novo = { ...atual, ...campos, atualizadoEm: agora };
    this.leads.set(id, novo);
    return structuredClone(novo);
  }

  async obterLead(tenantId: string, id: string) {
    const l = this.leads.get(id);
    return l && l.tenantId === tenantId ? l : null;
  }

  async listarLeads(
    tenantId: string,
    empresaId: string,
    filtro?: { status?: StatusLead[]; tipo?: TipoLead[]; desde?: Date },
  ) {
    return [...this.leads.values()]
      .filter((l) => l.tenantId === tenantId && l.empresaId === empresaId)
      .filter((l) => !filtro?.status?.length || filtro.status.includes(l.status))
      .filter((l) => !filtro?.tipo?.length || filtro.tipo.includes(l.tipo))
      .filter((l) => !filtro?.desde || l.criadoEm >= filtro.desde)
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());
  }

  async registrarBusca(busca: RegistroBusca) {
    if (this.buscas.some((b) => b.id === busca.id)) return;
    this.buscas.push(busca);
    // Em memória guarda só as últimas 20 mil; no Postgres a retenção é de 180 dias.
    if (this.buscas.length > 20_000) this.buscas.splice(0, this.buscas.length - 20_000);
  }

  async listarBuscas(tenantId: string, empresaId: string, desde: Date) {
    return this.buscas.filter((b) => b.tenantId === tenantId && b.empresaId === empresaId && b.criadoEm >= desde);
  }

  async confirmarDecisao(nova: SugestaoAgente, esperado: SugestaoAgente["status"], mudanca?: AlteracaoSugestao) {
    // Sem await entre conferência e gravação: decisão única no repositório em memória.
    const resultado = prepararDecisao(
      this.sugestoes.get(nova.id) ?? null,
      nova,
      esperado,
      mudanca ? (this.imoveis.get(mudanca.id) ?? null) : null,
      mudanca,
    );
    if (!resultado) return null;
    if (resultado.imovel) this.imoveis.set(resultado.imovel.id, resultado.imovel);
    this.sugestoes.set(nova.id, resultado.sugestao);
    return structuredClone(resultado.sugestao);
  }

  async salvarSugestao(sugestao: SugestaoAgente) {
    this.sugestoes.set(sugestao.id, sugestao);
    return sugestao;
  }

  async obterSugestao(tenantId: string, id: string) {
    const s = this.sugestoes.get(id);
    return s && s.tenantId === tenantId ? s : null;
  }

  async listarSugestoes(tenantId: string, empresaId: string, filtro?: FiltroSugestoes) {
    return [...this.sugestoes.values()]
      .filter((s) => s.tenantId === tenantId && s.empresaId === empresaId)
      .filter((s) => !filtro?.status?.length || filtro.status.includes(s.status))
      .filter((s) => !filtro?.agente?.length || filtro.agente.includes(s.agente))
      .filter((s) => !filtro?.desde || s.criadoEm >= filtro.desde)
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());
  }

  async chavesSugeridas(tenantId: string, empresaId: string) {
    const chaves = new Set<string>();
    for (const s of await this.listarSugestoes(tenantId, empresaId)) for (const c of s.chave.split("|")) chaves.add(c);
    return chaves;
  }

  async salvarExecucao(execucao: ExecucaoAgente) {
    this.execucoes.push(execucao);
    if (this.execucoes.length > 2000) this.execucoes.splice(0, this.execucoes.length - 2000);
  }

  async listarExecucoes(tenantId: string, empresaId: string, limite: number) {
    return this.execucoes
      .filter((e) => e.tenantId === tenantId && e.empresaId === empresaId)
      .sort((a, b) => b.inicio.getTime() - a.inicio.getTime())
      .slice(0, limite);
  }

  async obterConfigAgentes(tenantId: string, empresaId: string): Promise<Partial<ConfigAgentes>> {
    return this.configAgentes.get(`${tenantId}:${empresaId}`) ?? {};
  }

  async salvarConfigAgentes(tenantId: string, empresaId: string, config: ConfigAgentes) {
    this.configAgentes.set(`${tenantId}:${empresaId}`, config);
  }

  async registrarAuditoria(registro: RegistroAuditoria) {
    this.auditoria.push(registro);
  }

  async listarAuditoria(tenantId: string, empresaId: string, limite: number) {
    return this.auditoria
      .filter((r) => r.tenantId === tenantId && r.empresaId === empresaId)
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime())
      .slice(0, limite);
  }
}
