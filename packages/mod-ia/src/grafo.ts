/**
 * Grafo do conhecimento do grupo: pessoas, imóveis, contratos, oportunidades, dossiês…
 * e as ligações entre eles. Os agentes consultam a vizinhança de um nó antes de agir.
 *
 * Em produção o grafo fica no próprio Postgres com a extensão Apache AGE (Apache-2.0, consultas Cypher),
 * o que funciona igual na nuvem com Postgres gerenciado que aceite a extensão e na instalação no cliente.
 * Esta implementação em memória define o contrato e as regras (usada em testes e no modo de demonstração).
 */

export interface NoGrafo {
  id: string;
  tipo: string;
  rotulo: string;
  propriedades?: Record<string, unknown>;
}

export interface Ligacao {
  de: string;
  para: string;
  tipo: string;
}

/** Tipos que nunca entram no grafo compartilhado (LGPD art. 11, §4º: dado de saúde fica só na ótica). */
export const TIPOS_PROIBIDOS = new Set(["receita_oftalmologica", "dado_saude"]);

export interface Vizinhanca {
  nos: NoGrafo[];
  ligacoes: Ligacao[];
}

export class GrafoMemoria {
  private readonly nos = new Map<string, NoGrafo>();
  private readonly ligacoes: Ligacao[] = [];

  salvarNo(no: NoGrafo): NoGrafo {
    if (TIPOS_PROIBIDOS.has(no.tipo)) throw new Error(`O tipo "${no.tipo}" não pode entrar no grafo do grupo.`);
    const atual = this.nos.get(no.id);
    const salvo = { ...atual, ...no, propriedades: { ...atual?.propriedades, ...no.propriedades } };
    this.nos.set(no.id, salvo);
    return salvo;
  }

  ligar(de: string, para: string, tipo: string): void {
    if (!this.nos.has(de) || !this.nos.has(para)) throw new Error(`Ligação com nó inexistente: ${de} → ${para}`);
    if (!/^[A-Z][A-Z_]*$/.test(tipo)) throw new Error(`Tipo de ligação inválido: ${tipo}`);
    if (this.ligacoes.some((l) => l.de === de && l.para === para && l.tipo === tipo)) return;
    this.ligacoes.push({ de, para, tipo });
  }

  /** Nós a até `profundidade` passos do nó de partida (ligações nos dois sentidos). */
  vizinhanca(id: string, profundidade = 1, tiposPermitidos?: string[]): Vizinhanca {
    if (!this.nos.has(id)) return { nos: [], ligacoes: [] };
    const visitados = new Set([id]);
    let fronteira = [id];
    for (let d = 0; d < profundidade; d++) {
      const proxima: string[] = [];
      for (const atual of fronteira) {
        for (const l of this.ligacoes) {
          const outro = l.de === atual ? l.para : l.para === atual ? l.de : null;
          if (!outro || visitados.has(outro)) continue;
          const no = this.nos.get(outro)!;
          if (tiposPermitidos && !tiposPermitidos.includes(no.tipo)) continue;
          visitados.add(outro);
          proxima.push(outro);
        }
      }
      fronteira = proxima;
    }
    return {
      nos: [...visitados].map((v) => this.nos.get(v)!),
      ligacoes: this.ligacoes.filter((l) => visitados.has(l.de) && visitados.has(l.para)),
    };
  }
}

/** Consulta Cypher equivalente para o Apache AGE (o nome do grafo vem da configuração, nunca do usuário). */
export function cypherVizinhanca(grafo: string, profundidade: number): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(grafo)) throw new Error("Nome de grafo inválido.");
  const p = Math.max(1, Math.min(4, Math.floor(profundidade)));
  return `SELECT * FROM cypher('${grafo}', $$ MATCH (n {id: $id})-[r*1..${p}]-(m) RETURN n, r, m $$, $1) AS (n agtype, r agtype, m agtype);`;
}
