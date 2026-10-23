import type { Acompanhamento, BuscaSalva, FonteExterna, Importacao, Oportunidade, RegistroAuditoria } from "./tipos.ts";

/**
 * Onde o radar guarda as oportunidades, as buscas salvas, o acompanhamento da equipe e o
 * histórico das importações. Em memória (testes e demonstração) e Postgres (produção).
 */
export interface RepositorioLeiloes {
  /** Todas as oportunidades do tenant, inclusive as encerradas (para conciliar a próxima importação). */
  listarOportunidades(tenantId: string): Promise<Oportunidade[]>;
  salvarOportunidades(tenantId: string, lista: Oportunidade[]): Promise<void>;
  listarBuscas(tenantId: string): Promise<BuscaSalva[]>;
  salvarBusca(busca: BuscaSalva): Promise<BuscaSalva>;
  removerBusca(tenantId: string, id: string): Promise<void>;
  listarAcompanhamentos(tenantId: string): Promise<Acompanhamento[]>;
  salvarAcompanhamento(a: Acompanhamento): Promise<Acompanhamento>;
  listarImportacoes(tenantId: string, limite?: number): Promise<Importacao[]>;
  salvarImportacao(i: Importacao): Promise<void>;
  listarFontesExternas(tenantId: string): Promise<FonteExterna[]>;
  salvarFonteExterna(f: FonteExterna): Promise<FonteExterna>;
  removerFonteExterna(tenantId: string, id: string): Promise<void>;
  /** Trilha da análise: só inclusão. */
  registrarAuditoria(r: RegistroAuditoria): Promise<void>;
  listarAuditoria(tenantId: string, oportunidadeId: string, limite?: number): Promise<RegistroAuditoria[]>;
}

export class RepositorioMemoriaLeiloes implements RepositorioLeiloes {
  oportunidades = new Map<string, Oportunidade>();
  buscas = new Map<string, BuscaSalva>();
  acompanhamentos = new Map<string, Acompanhamento>();
  importacoes: Importacao[] = [];
  fontesExternas = new Map<string, FonteExterna>();
  auditoria: RegistroAuditoria[] = [];

  async listarOportunidades(tenantId: string) {
    return [...this.oportunidades.values()].filter((o) => o.tenantId === tenantId);
  }
  async salvarOportunidades(tenantId: string, lista: Oportunidade[]) {
    for (const o of lista) if (o.tenantId === tenantId) this.oportunidades.set(o.id, o);
  }
  async listarBuscas(tenantId: string) {
    return [...this.buscas.values()]
      .filter((b) => b.tenantId === tenantId)
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  async salvarBusca(busca: BuscaSalva) {
    this.buscas.set(busca.id, busca);
    return busca;
  }
  async removerBusca(tenantId: string, id: string) {
    if (this.buscas.get(id)?.tenantId === tenantId) this.buscas.delete(id);
  }
  async listarAcompanhamentos(tenantId: string) {
    return [...this.acompanhamentos.values()].filter((a) => a.tenantId === tenantId);
  }
  async salvarAcompanhamento(a: Acompanhamento) {
    this.acompanhamentos.set(`${a.tenantId}|${a.oportunidadeId}`, a);
    return a;
  }
  async listarImportacoes(tenantId: string, limite = 20) {
    return this.importacoes
      .filter((i) => i.tenantId === tenantId)
      .sort((a, b) => b.inicio.getTime() - a.inicio.getTime())
      .slice(0, limite);
  }
  async salvarImportacao(i: Importacao) {
    this.importacoes.push(i);
  }
  async listarFontesExternas(tenantId: string) {
    return [...this.fontesExternas.values()].filter((f) => f.tenantId === tenantId);
  }
  async salvarFonteExterna(f: FonteExterna) {
    this.fontesExternas.set(f.id, f);
    return f;
  }
  async removerFonteExterna(tenantId: string, id: string) {
    if (this.fontesExternas.get(id)?.tenantId === tenantId) this.fontesExternas.delete(id);
  }
  async registrarAuditoria(r: RegistroAuditoria) {
    this.auditoria.push(r);
  }
  async listarAuditoria(tenantId: string, oportunidadeId: string, limite = 100) {
    return this.auditoria
      .filter((r) => r.tenantId === tenantId && r.oportunidadeId === oportunidadeId)
      .reverse() // mesmo instante: o registro mais recente primeiro
      .sort((a, b) => b.em.getTime() - a.em.getTime())
      .slice(0, limite);
  }
}
