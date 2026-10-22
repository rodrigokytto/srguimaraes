/**
 * Repositório do Cliente 360: interface única com implementação em memória (desenvolvimento,
 * protótipo e testes) e em Postgres (schema `c360`, RLS por tenant). O teste de contrato roda
 * nas duas.
 */
import type {
  Consentimento,
  EventoLinhaDoTempo,
  EventoUnificacao,
  Identidade,
  JulgamentoPar,
  Pessoa,
  RegistroFonte,
  Relacionamento,
  Score,
  Segmento,
  Vinculo,
} from "./dominio.ts";

export interface FiltroBusca {
  documento?: string;
  email?: string;
  telefone?: string;
  /** Chave fonética completa ou do primeiro nome (prefixo). */
  fonetica?: string;
  nomeContem?: string;
  limite: number;
}

export interface TransacaoC360 {
  listarRegistros(): Promise<RegistroFonte[]>;
  registrosDaPessoa(pessoaId: string): Promise<RegistroFonte[]>;
  obterRegistro(id: string): Promise<RegistroFonte | null>;
  registroPorChaveExterna(empresaId: string, sistema: string, idExterno: string): Promise<RegistroFonte | null>;
  /** Grava o registro e troca as identidades dele. */
  salvarRegistro(r: RegistroFonte, identidades: Identidade[]): Promise<void>;
  atribuirPessoa(registroId: string, pessoaId: string): Promise<void>;
  buscarRegistros(f: FiltroBusca): Promise<RegistroFonte[]>;
  identidadesDosRegistros(ids: string[]): Promise<Identidade[]>;

  listarPessoas(): Promise<Pessoa[]>;
  obterPessoa(id: string): Promise<Pessoa | null>;
  salvarPessoa(p: Pessoa): Promise<void>;

  listarJulgamentos(): Promise<JulgamentoPar[]>;
  adicionarJulgamentos(j: JulgamentoPar[]): Promise<void>;

  adicionarEventosUnificacao(e: EventoUnificacao[]): Promise<void>;
  eventosUnificacaoDaPessoa(pessoaId: string): Promise<EventoUnificacao[]>;
  obterEventoUnificacao(id: string): Promise<EventoUnificacao | null>;

  adicionarEvento(e: EventoLinhaDoTempo): Promise<void>;
  /** Linha do tempo da pessoa (pelos registros atribuídos a ela), do mais novo ao mais antigo. */
  linhaDoTempo(pessoaId: string, antesDe: string | null, limite: number): Promise<EventoLinhaDoTempo[]>;

  salvarVinculo(v: Vinculo): Promise<void>;
  vinculosDosRegistros(ids: string[]): Promise<Vinculo[]>;

  adicionarConsentimento(c: Consentimento): Promise<void>;
  consentimentosDosRegistros(ids: string[]): Promise<Consentimento[]>;

  salvarRelacionamento(r: Relacionamento): Promise<void>;
  relacionamentosDosRegistros(ids: string[]): Promise<Relacionamento[]>;

  salvarSegmento(s: Segmento): Promise<void>;
  listarSegmentos(): Promise<Segmento[]>;

  substituirScores(pessoaId: string, scores: Score[]): Promise<void>;
  scoresDaPessoa(pessoaId: string): Promise<Score[]>;
}

export interface RepositorioC360 {
  readonly modo: "memoria" | "postgres";
  transacao<T>(tenantId: string, executar: (tx: TransacaoC360) => Promise<T>): Promise<T>;
}

const validarTenant = (id: string) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error("Tenant inválido.");
};

interface EstadoTenant {
  registros: Map<string, RegistroFonte>;
  identidades: Map<string, Identidade[]>;
  pessoas: Map<string, Pessoa>;
  julgamentos: JulgamentoPar[];
  unificacoes: EventoUnificacao[];
  eventos: EventoLinhaDoTempo[];
  vinculos: Map<string, Vinculo>;
  consentimentos: Consentimento[];
  relacionamentos: Map<string, Relacionamento>;
  segmentos: Map<string, Segmento>;
  scores: Map<string, Score[]>;
}
const vazio = (): EstadoTenant => ({
  registros: new Map(),
  identidades: new Map(),
  pessoas: new Map(),
  julgamentos: [],
  unificacoes: [],
  eventos: [],
  vinculos: new Map(),
  consentimentos: [],
  relacionamentos: new Map(),
  segmentos: new Map(),
  scores: new Map(),
});

/** Em memória: transação serializada por tenant, commit só se o bloco inteiro concluir. */
export class C360Memoria implements RepositorioC360 {
  readonly modo = "memoria" as const;
  private dados = new Map<string, EstadoTenant>();
  private filas = new Map<string, Promise<void>>();

  async transacao<T>(tenantId: string, executar: (tx: TransacaoC360) => Promise<T>): Promise<T> {
    validarTenant(tenantId);
    const anterior = this.filas.get(tenantId) ?? Promise.resolve();
    let liberar!: () => void;
    const vez = new Promise<void>((r) => {
      liberar = r;
    });
    const fila = anterior.then(() => vez);
    this.filas.set(tenantId, fila);
    await anterior;
    const e = structuredClone(this.dados.get(tenantId) ?? vazio());
    const c = <V>(v: V): V => structuredClone(v);
    const ids = (lista: string[]) => new Set(lista);
    try {
      const tx: TransacaoC360 = {
        listarRegistros: async () => c([...e.registros.values()]),
        registrosDaPessoa: async (p) => c([...e.registros.values()].filter((r) => r.pessoaId === p)),
        obterRegistro: async (id) => c(e.registros.get(id) ?? null),
        registroPorChaveExterna: async (emp, sis, ext) =>
          c(
            [...e.registros.values()].find((r) => r.empresaId === emp && r.sistema === sis && r.idExterno === ext) ??
              null,
          ),
        salvarRegistro: async (r, ident) => {
          e.registros.set(r.id, c(r));
          e.identidades.set(r.id, c(ident));
        },
        atribuirPessoa: async (rid, pid) => {
          const r = e.registros.get(rid);
          if (r) r.pessoaId = pid;
        },
        buscarRegistros: async (f) => {
          const nome = f.nomeContem?.toLowerCase();
          return c(
            [...e.registros.values()]
              .filter(
                (r) =>
                  (f.documento && r.chaves.documento === f.documento) ||
                  (f.email && (r.chaves.emails.includes(f.email) || r.chaves.emailsDescartaveis.includes(f.email))) ||
                  (f.telefone && r.chaves.telefones.includes(f.telefone)) ||
                  (f.fonetica && r.chaves.fonetica.startsWith(f.fonetica)) ||
                  (nome && r.chaves.nome.includes(nome)),
              )
              .slice(0, f.limite),
          );
        },
        identidadesDosRegistros: async (lista) => c(lista.flatMap((id) => e.identidades.get(id) ?? [])),
        listarPessoas: async () => c([...e.pessoas.values()]),
        obterPessoa: async (id) => c(e.pessoas.get(id) ?? null),
        salvarPessoa: async (p) => {
          e.pessoas.set(p.id, c(p));
        },
        listarJulgamentos: async () => c(e.julgamentos),
        adicionarJulgamentos: async (j) => {
          e.julgamentos.push(...c(j));
        },
        adicionarEventosUnificacao: async (u) => {
          e.unificacoes.push(...c(u));
        },
        eventosUnificacaoDaPessoa: async (p) =>
          c(
            e.unificacoes
              .filter((u) => u.pessoaId === p || u.pessoasAnteriores.includes(p))
              .sort((a, b) => b.em.localeCompare(a.em) || b.id.localeCompare(a.id)),
          ),
        obterEventoUnificacao: async (id) => c(e.unificacoes.find((u) => u.id === id) ?? null),
        adicionarEvento: async (ev) => {
          e.eventos.push(c(ev));
        },
        linhaDoTempo: async (pessoa, antes, limite) => {
          const regs = ids([...e.registros.values()].filter((r) => r.pessoaId === pessoa).map((r) => r.id));
          return c(
            e.eventos
              .filter((ev) => regs.has(ev.registroId) && (!antes || ev.em < antes))
              .sort((a, b) => b.em.localeCompare(a.em) || b.id.localeCompare(a.id))
              .slice(0, limite),
          );
        },
        salvarVinculo: async (v) => {
          e.vinculos.set(`${v.registroId}|${v.papel}`, c(v));
        },
        vinculosDosRegistros: async (lista) => {
          const s = ids(lista);
          return c([...e.vinculos.values()].filter((v) => s.has(v.registroId)));
        },
        adicionarConsentimento: async (x) => {
          e.consentimentos.push(c(x));
        },
        consentimentosDosRegistros: async (lista) => {
          const s = ids(lista);
          return c(e.consentimentos.filter((x) => s.has(x.registroId)));
        },
        salvarRelacionamento: async (r) => {
          e.relacionamentos.set(r.id, c(r));
        },
        relacionamentosDosRegistros: async (lista) => {
          const s = ids(lista);
          return c([...e.relacionamentos.values()].filter((r) => s.has(r.registroOrigem) || s.has(r.registroDestino)));
        },
        salvarSegmento: async (s) => {
          e.segmentos.set(s.id, c(s));
        },
        listarSegmentos: async () => c([...e.segmentos.values()].sort((a, b) => a.nome.localeCompare(b.nome))),
        substituirScores: async (p, s) => {
          e.scores.set(p, c(s));
        },
        scoresDaPessoa: async (p) => c(e.scores.get(p) ?? []),
      };
      const resultado = await executar(tx);
      this.dados.set(tenantId, e);
      return structuredClone(resultado);
    } finally {
      liberar();
      if (this.filas.get(tenantId) === fila) this.filas.delete(tenantId);
    }
  }
}
