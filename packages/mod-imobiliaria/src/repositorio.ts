import type { Imovel, Lead, SiteImobiliaria, StatusImovel, StatusLead, TipoLead } from "./tipos.ts";

/**
 * Onde o módulo guarda imóveis, pedidos e a configuração dos sites.
 * Duas implementações: em memória (demonstração e testes) e Postgres (produção).
 */
export interface RepositorioImobiliaria {
  /** Acha o site pela chave ("casanova") ou pelo domínio ("casanovaimoveistga.com.br"). */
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
  obterLead(tenantId: string, id: string): Promise<Lead | null>;
  listarLeads(
    tenantId: string,
    empresaId: string,
    filtro?: { status?: StatusLead[]; tipo?: TipoLead[]; desde?: Date },
  ): Promise<Lead[]>;
}

export class RepositorioMemoria implements RepositorioImobiliaria {
  sites = new Map<string, SiteImobiliaria>();
  imoveis = new Map<string, Imovel>();
  leads = new Map<string, Lead>();
  private sequenciais = new Map<string, number>();

  constructor(inicial?: { sites?: SiteImobiliaria[]; imoveis?: Imovel[]; sequencialInicial?: number }) {
    for (const s of inicial?.sites ?? []) this.sites.set(s.chave, s);
    for (const i of inicial?.imoveis ?? []) this.imoveis.set(i.id, i);
    if (inicial?.sequencialInicial) {
      for (const s of inicial.sites ?? []) this.sequenciais.set(`${s.tenantId}:${s.empresaId}`, inicial.sequencialInicial);
    }
  }

  async resolverSite(chaveOuHost: string) {
    const alvo = chaveOuHost.toLowerCase().replace(/^www\./, "");
    for (const s of this.sites.values()) {
      if (s.chave === alvo || s.hosts.some((h) => h.toLowerCase().replace(/^www\./, "") === alvo)) return s;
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
    const i = this.imoveis.get(id);
    return i && i.tenantId === tenantId ? i : null;
  }

  async obterImovelPorChave(tenantId: string, empresaId: string, chave: string) {
    const alvo = chave.trim();
    const codigo = alvo.toUpperCase();
    for (const i of this.imoveis.values()) {
      if (i.tenantId !== tenantId || i.empresaId !== empresaId) continue;
      if (i.slug === alvo || i.codigo === codigo) return i;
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
    const numeros = (await this.listarImoveis(tenantId, empresaId)).map((i) => Number(i.codigo.replace(/\D/g, "")) || 0);
    return Math.max(0, ...numeros);
  }

  async registrarVisualizacao(tenantId: string, imovelId: string) {
    const i = await this.obterImovel(tenantId, imovelId);
    if (i) i.visualizacoes += 1;
  }

  async salvarLead(lead: Lead) {
    this.leads.set(lead.id, lead);
    return lead;
  }

  async obterLead(tenantId: string, id: string) {
    const l = this.leads.get(id);
    return l && l.tenantId === tenantId ? l : null;
  }

  async listarLeads(tenantId: string, empresaId: string, filtro?: { status?: StatusLead[]; tipo?: TipoLead[]; desde?: Date }) {
    return [...this.leads.values()]
      .filter((l) => l.tenantId === tenantId && l.empresaId === empresaId)
      .filter((l) => !filtro?.status?.length || filtro.status.includes(l.status))
      .filter((l) => !filtro?.tipo?.length || filtro.tipo.includes(l.tipo))
      .filter((l) => !filtro?.desde || l.criadoEm >= filtro.desde)
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());
  }
}

