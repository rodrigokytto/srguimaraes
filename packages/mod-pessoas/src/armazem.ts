/**
 * Armazenamento do Cliente 360: as mesmas operações em memória (desenvolvimento e testes) e no Postgres
 * (schema `pessoas`, RLS por tenant, migrations em packages/mod-pessoas/migrations).
 * Todo acesso passa por uma transação do tenant; no Postgres ela fixa `app.tenant_id` (comTenant) e
 * serializa as decisões de unificação do tenant com um advisory lock.
 */
import { type Banco, comTenant } from "@plataforma/db";
import { type SQL, sql } from "drizzle-orm";
import { limparTexto } from "./texto.ts";
import type { Julgamento, Pessoa360 } from "./tipos.ts";

/** t = texto/uuid, j = jsonb, d = data (AAAA-MM-DD), i = instante (timestamptz), n = número, b = booleano. */
type Tipo = "t" | "j" | "d" | "i" | "n" | "b";
interface DefTabela {
  pk: string[];
  colunas: Record<string, Tipo>;
  /** Linhas nunca mudam depois de gravadas (prova e linha do tempo). */
  soAcrescenta?: boolean;
}

export const TABELAS = {
  pessoa: {
    pk: ["id"],
    colunas: {
      id: "t",
      tenantId: "t",
      tipo: "t",
      nome: "t",
      nomeNormalizado: "t",
      documento: "t",
      nascimento: "d",
      status: "t",
      fundidaEm: "t",
      campos: "j",
      qualidade: "n",
      criadoEm: "i",
      atualizadoEm: "i",
    },
  },
  registro_fonte: {
    pk: ["id"],
    colunas: {
      id: "t",
      tenantId: "t",
      pessoaId: "t",
      empresaId: "t",
      empresaTipo: "t",
      empresaNome: "t",
      sistema: "t",
      idExterno: "t",
      tipo: "t",
      nome: "t",
      nomeNormalizado: "t",
      chaveFonetica: "t",
      chaveBloco: "t",
      documento: "t",
      nascimento: "t",
      emails: "j",
      telefones: "j",
      endereco: "j",
      chaveEndereco: "t",
      recebidoEm: "i",
      atualizadoEm: "i",
      anonimizadoEm: "i",
    },
  },
  identidade: {
    pk: ["id"],
    colunas: {
      id: "t",
      tenantId: "t",
      registroId: "t",
      tipo: "t",
      valor: "t",
      forca: "t",
      verificada: "b",
      descartavel: "b",
      criadoEm: "i",
    },
  },
  vinculo_empresa: {
    pk: ["id"],
    colunas: { id: "t", tenantId: "t", registroId: "t", empresaId: "t", papel: "t", desde: "i", ate: "i" },
  },
  julgamento_par: {
    pk: ["id"],
    soAcrescenta: true,
    colunas: {
      id: "t",
      tenantId: "t",
      registroA: "t",
      registroB: "t",
      decisao: "t",
      origem: "t",
      autor: "t",
      motivo: "t",
      pontuacao: "n",
      detalhes: "j",
      criadoEm: "i",
    },
  },
  evento_unificacao: {
    pk: ["id"],
    soAcrescenta: true,
    colunas: {
      id: "t",
      tenantId: "t",
      tipo: "t",
      pessoaOrigem: "t",
      pessoaDestino: "t",
      registros: "j",
      restantes: "j",
      autor: "t",
      motivo: "t",
      julgamentoId: "t",
      desfazId: "t",
      contagens: "j",
      criadoEm: "i",
    },
  },
  evento: {
    pk: ["id"],
    soAcrescenta: true,
    colunas: {
      id: "t",
      tenantId: "t",
      registroId: "t",
      empresaId: "t",
      tipo: "t",
      ocorridoEm: "i",
      valorCentavos: "n",
      canal: "t",
      referencia: "t",
      resumo: "t",
      chave: "t",
      recebidoEm: "i",
    },
  },
  consentimento: {
    pk: ["id"],
    soAcrescenta: true,
    colunas: {
      id: "t",
      tenantId: "t",
      registroId: "t",
      empresaId: "t",
      finalidade: "t",
      situacao: "t",
      baseLegal: "t",
      canal: "t",
      autor: "t",
      em: "i",
    },
  },
  segmento: {
    pk: ["id"],
    colunas: {
      id: "t",
      tenantId: "t",
      nome: "t",
      descricao: "t",
      regra: "j",
      ativo: "b",
      autor: "t",
      atualizadoEm: "i",
    },
  },
  score: {
    pk: ["tenantId", "pessoaId", "tipo", "escopo"],
    colunas: {
      tenantId: "t",
      pessoaId: "t",
      tipo: "t",
      escopo: "t",
      valor: "n",
      faixa: "t",
      motivos: "j",
      detalhes: "j",
      calculadoEm: "i",
    },
  },
  acesso_perfil: {
    pk: ["id"],
    soAcrescenta: true,
    colunas: { id: "t", tenantId: "t", pessoaId: "t", autor: "t", acao: "t", completo: "b", em: "i" },
  },
} satisfies Record<string, DefTabela>;

export type NomeTabela = keyof typeof TABELAS;
type Valor = string | number | boolean | null;
export type Filtro = Record<string, Valor | Valor[]>;

export interface TransacaoPessoas {
  listar<T>(tabela: NomeTabela, filtro?: Filtro): Promise<T[]>;
  inserir<T extends object>(tabela: NomeTabela, linha: T): Promise<void>;
  /** Insere ou substitui pela chave primária. Recusado nas tabelas só-acrescenta. */
  salvar<T extends object>(tabela: NomeTabela, linha: T): Promise<void>;
  remover(tabela: NomeTabela, filtro: Filtro): Promise<number>;
  /** Única alteração permitida na linha do tempo: apagar o resumo (anonimização do titular). */
  apagarResumoEventos(registroIds: string[]): Promise<void>;
  /** Apaga o resumo de um evento (o titular retirou uma preferência declarada). */
  apagarResumoEvento(eventoId: string): Promise<void>;
  julgamentosDe(registroIds: string[]): Promise<Julgamento[]>;
  buscarPessoas(termoNormalizado: string, limite: number, apenasAtivas?: boolean): Promise<Pessoa360[]>;
}

export interface ArmazemPessoas {
  readonly modo: "memoria" | "postgres";
  transacao<T>(tenantId: string, executar: (tx: TransacaoPessoas) => Promise<T>): Promise<T>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validarTenant(id: string) {
  if (!UUID.test(id)) throw new Error("Tenant inválido.");
}
const snake = (c: string) => c.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
const def = (t: NomeTabela): DefTabela => TABELAS[t];
const chave = (t: NomeTabela, linha: Record<string, unknown>) => JSON.stringify(def(t).pk.map((c) => linha[c]));

function confere(linha: Record<string, unknown>, filtro: Filtro): boolean {
  return Object.entries(filtro).every(([c, v]) =>
    Array.isArray(v) ? v.includes((linha[c] ?? null) as Valor) : (linha[c] ?? null) === v,
  );
}

function recusarAlteracao(t: NomeTabela) {
  if (def(t).soAcrescenta) throw new Error(`A tabela ${t} só aceita novas linhas.`);
}

/** Em memória: transação serializada por tenant; o estado só muda se o bloco inteiro concluir. */
export class ArmazemPessoasMemoria implements ArmazemPessoas {
  readonly modo = "memoria" as const;
  private dados = new Map<string, Map<NomeTabela, Map<string, Record<string, unknown>>>>();
  private filas = new Map<string, Promise<void>>();

  async transacao<T>(tenantId: string, executar: (tx: TransacaoPessoas) => Promise<T>): Promise<T> {
    validarTenant(tenantId);
    const anterior = this.filas.get(tenantId) ?? Promise.resolve();
    let liberar!: () => void;
    const vez = new Promise<void>((r) => {
      liberar = r;
    });
    const fila = anterior.then(() => vez);
    this.filas.set(tenantId, fila);
    await anterior;
    const copia = structuredClone(this.dados.get(tenantId) ?? new Map()) as Map<
      NomeTabela,
      Map<string, Record<string, unknown>>
    >;
    const tabela = (t: NomeTabela) => {
      const m = copia.get(t) ?? new Map<string, Record<string, unknown>>();
      copia.set(t, m);
      return m;
    };
    const tx: TransacaoPessoas = {
      listar: async <L>(t: NomeTabela, filtro: Filtro = {}) =>
        [...tabela(t).values()].filter((l) => confere(l, filtro)).map((l) => structuredClone(l) as L),
      inserir: async (t, linha) => {
        const l = { ...(linha as Record<string, unknown>), tenantId };
        const k = chave(t, l);
        if (tabela(t).has(k)) throw new Error(`Chave duplicada em ${t}.`);
        tabela(t).set(k, structuredClone(l));
      },
      salvar: async (t, linha) => {
        recusarAlteracao(t);
        const l = { ...(linha as Record<string, unknown>), tenantId };
        tabela(t).set(chave(t, l), structuredClone(l));
      },
      remover: async (t, filtro) => {
        recusarAlteracao(t);
        let n = 0;
        for (const [k, l] of tabela(t)) if (confere(l, filtro) && tabela(t).delete(k)) n++;
        return n;
      },
      apagarResumoEventos: async (ids) => {
        for (const l of tabela("evento").values()) if (ids.includes(l.registroId as string)) l.resumo = null;
      },
      apagarResumoEvento: async (id) => {
        for (const l of tabela("evento").values()) if (l.id === id) l.resumo = null;
      },
      julgamentosDe: async (ids) => {
        const s = new Set(ids);
        return [...tabela("julgamento_par").values()]
          .filter((l) => s.has(l.registroA as string) || s.has(l.registroB as string))
          .map((l) => structuredClone(l) as unknown as Julgamento);
      },
      buscarPessoas: async (termo, limite, apenasAtivas = false) =>
        [...tabela("pessoa").values()]
          .filter(
            (p) =>
              (apenasAtivas ? p.status === "ativa" : p.status !== "fundida") &&
              (p.nomeNormalizado || limparTexto(p.nome as string)).toString().includes(termo),
          )
          .sort((a, b) => (a.nome as string).localeCompare(b.nome as string, "pt-BR"))
          .slice(0, limite)
          .map((p) => structuredClone(p) as unknown as Pessoa360),
    };
    try {
      const resultado = await executar(tx);
      this.dados.set(tenantId, copia);
      return structuredClone(resultado);
    } finally {
      liberar();
      if (this.filas.get(tenantId) === fila) this.filas.delete(tenantId);
    }
  }
}

function paraLinha(t: NomeTabela, bruta: Record<string, unknown>): Record<string, unknown> {
  const linha: Record<string, unknown> = {};
  for (const [c, tipo] of Object.entries(def(t).colunas)) {
    const v = bruta[snake(c)];
    if (v === null || v === undefined) linha[c] = null;
    else if (tipo === "i") linha[c] = new Date(v as string).toISOString();
    else if (tipo === "n") linha[c] = Number(v);
    else if (tipo === "b") linha[c] = Boolean(v);
    else if (tipo === "j") linha[c] = typeof v === "string" ? JSON.parse(v) : v;
    else linha[c] = String(v);
  }
  return linha;
}

function valorSql(tipo: Tipo, v: unknown): SQL {
  if (v === null || v === undefined) return sql`null`;
  if (tipo === "j") return sql`${JSON.stringify(v)}::jsonb`;
  return sql`${v as string | number | boolean}`;
}

/** Postgres: tabelas do schema `pessoas`, sempre dentro de comTenant (RLS). */
export class ArmazemPessoasPostgres implements ArmazemPessoas {
  readonly modo = "postgres" as const;
  private readonly banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }

  async transacao<T>(tenantId: string, executar: (tx: TransacaoPessoas) => Promise<T>): Promise<T> {
    validarTenant(tenantId);
    return comTenant(this.banco, tenantId, async (banco) => {
      await banco.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`pessoas:${tenantId}`}, 0))`);
      const alvo = (t: NomeTabela) => sql.raw(`pessoas.${t}`);
      const colunasSelect = (t: NomeTabela) =>
        sql.join(
          Object.entries(def(t).colunas).map(([c, tipo]) =>
            tipo === "d"
              ? sql`to_char(${sql.identifier(snake(c))}, 'YYYY-MM-DD') as ${sql.identifier(snake(c))}`
              : sql.identifier(snake(c)),
          ),
          sql`, `,
        );
      const onde = (t: NomeTabela, filtro: Filtro) => {
        const partes = [sql`tenant_id = ${tenantId}::uuid`];
        for (const [c, v] of Object.entries(filtro)) {
          if (!(c in def(t).colunas)) throw new Error(`Coluna desconhecida: ${t}.${c}`);
          const col = sql.identifier(snake(c));
          if (Array.isArray(v)) {
            if (!v.length) return null;
            partes.push(
              sql`${col} in (${sql.join(
                v.map((x) => sql`${x}`),
                sql`, `,
              )})`,
            );
          } else if (v === null) partes.push(sql`${col} is null`);
          else partes.push(sql`${col} = ${v}`);
        }
        return sql.join(partes, sql` and `);
      };
      const ler = async <L>(t: NomeTabela, consulta: SQL) => {
        const r = await banco.execute(consulta);
        return (r.rows as Record<string, unknown>[]).map((l) => paraLinha(t, l) as L);
      };
      const gravar = async (t: NomeTabela, linha: Record<string, unknown>, substituir: boolean) => {
        const l: Record<string, unknown> = { ...linha, tenantId };
        const colunas = Object.entries(def(t).colunas);
        const nomes = sql.join(
          colunas.map(([c]) => sql.identifier(snake(c))),
          sql`, `,
        );
        const valores = sql.join(
          colunas.map(([c, tipo]) => valorSql(tipo, l[c])),
          sql`, `,
        );
        const conflito = substituir
          ? sql` on conflict (${sql.join(
              def(t).pk.map((c) => sql.identifier(snake(c))),
              sql`, `,
            )}) do update set ${sql.join(
              colunas
                .filter(([c]) => !def(t).pk.includes(c) && c !== "tenantId")
                .map(([c]) => sql`${sql.identifier(snake(c))} = excluded.${sql.identifier(snake(c))}`),
              sql`, `,
            )}`
          : sql``;
        await banco.execute(sql`insert into ${alvo(t)} (${nomes}) values (${valores})${conflito}`);
      };
      return executar({
        listar: async <L>(t: NomeTabela, filtro: Filtro = {}) => {
          const w = onde(t, filtro);
          if (!w) return [];
          return ler<L>(t, sql`select ${colunasSelect(t)} from ${alvo(t)} where ${w}`);
        },
        inserir: (t, linha) => gravar(t, linha as Record<string, unknown>, false),
        salvar: (t, linha) => {
          recusarAlteracao(t);
          return gravar(t, linha as Record<string, unknown>, true);
        },
        remover: async (t, filtro) => {
          recusarAlteracao(t);
          const w = onde(t, filtro);
          if (!w) return 0;
          const r = await banco.execute(sql`delete from ${alvo(t)} where ${w}`);
          return (r as unknown as { rowCount?: number; affectedRows?: number }).rowCount ?? 0;
        },
        apagarResumoEventos: async (ids) => {
          if (!ids.length) return;
          await banco.execute(
            sql`update pessoas.evento set resumo = null where tenant_id = ${tenantId}::uuid and registro_id in (${sql.join(
              ids.map((x) => sql`${x}`),
              sql`, `,
            )})`,
          );
        },
        apagarResumoEvento: async (id) => {
          await banco.execute(
            sql`update pessoas.evento set resumo = null where tenant_id = ${tenantId}::uuid and id = ${id}::uuid`,
          );
        },
        julgamentosDe: async (ids) => {
          if (!ids.length) return [];
          const lista = sql.join(
            ids.map((x) => sql`${x}`),
            sql`, `,
          );
          return ler<Julgamento>(
            "julgamento_par",
            sql`select ${colunasSelect("julgamento_par")} from pessoas.julgamento_par where tenant_id = ${tenantId}::uuid and (registro_a in (${lista}) or registro_b in (${lista}))`,
          );
        },
        buscarPessoas: (termo, limite, apenasAtivas = false) =>
          ler<Pessoa360>(
            "pessoa",
            sql`select ${colunasSelect("pessoa")} from pessoas.pessoa where tenant_id = ${tenantId}::uuid and ${apenasAtivas ? sql`status = 'ativa'` : sql`status <> 'fundida'`} and coalesce(nullif(nome_normalizado,''), trim(regexp_replace(translate(lower(nome),'áàãâäéèêëíìîïóòõôöúùûüçñ','aaaaaeeeeiiiiooooouuuucn'),'[^a-z0-9]+',' ','g'))) like ${`%${termo.replace(/[%_\\]/g, "")}%`} order by nome limit ${limite}`,
          ),
      });
    });
  }
}
