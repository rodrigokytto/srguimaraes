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
  perfil_busca: {
    pk: ["id"],
    colunas: {
      id: "t",
      tenantId: "t",
      pessoaId: "t",
      empresaId: "t",
      criterios: "j",
      autor: "t",
      criadoEm: "i",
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

/** Filtro da lista de clientes: aplicado no banco, com total e página. */
export interface FiltroPessoas {
  /** Nome já normalizado (limparTexto). */
  termo?: string | undefined;
  tipo?: "PF" | "PJ" | undefined;
  /** Tipos de empresa em que a pessoa tem cadastro (qualquer um). */
  empresas?: string[] | undefined;
  /** Cidade já normalizada (limparTexto); compara por trecho. */
  cidade?: string | undefined;
  qualidadeMin?: number | undefined;
  qualidadeMax?: number | undefined;
  /** Score gravado (recálculo noturno). RFM usa o escopo do grupo. */
  score?: { tipo: string; minimo: number } | undefined;
  ordem: "nome" | "qualidade" | "recentes";
  desc: boolean;
  deslocamento: number;
  limite: number;
}

/** Contagens do painel, calculadas no banco (sem carregar a base na memória). */
export interface Indicadores360 {
  pessoas: number;
  cadastros: number;
  empresas: number;
  qualidadeMedia: number;
  exemplo: boolean;
  /** Pessoas ativas criadas desde a data informada. */
  novas: number;
  /** Pessoas ativas com qualidade abaixo de 50. */
  qualidadeBaixa: number;
  porEmpresa: { empresaTipo: string; pessoas: number }[];
  faixasRfm: { faixa: string; pessoas: number }[];
}

export interface TransacaoPessoas {
  listar<T>(tabela: NomeTabela, filtro?: Filtro): Promise<T[]>;
  pesquisarPessoas(filtro: FiltroPessoas): Promise<{ pessoas: Pessoa360[]; total: number }>;
  indicadores(novasDesde: string): Promise<Indicadores360>;
  /** Pessoas ativas com o maior score gravado do tipo (RFM no escopo do grupo). */
  melhoresScores(tipo: string, limite: number): Promise<{ pessoaId: string; valor: number; faixa: string }[]>;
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
      pesquisarPessoas: async (f) => {
        const regs = [...tabela("registro_fonte").values()];
        const empresasDe = new Map<string, Set<string>>();
        for (const r of regs) {
          const s = empresasDe.get(r.pessoaId as string) ?? new Set<string>();
          s.add(r.empresaTipo as string);
          empresasDe.set(r.pessoaId as string, s);
        }
        const scores = [...tabela("score").values()];
        const lista = [...tabela("pessoa").values()].filter((p) => {
          if (p.status === "fundida") return false;
          const nome = (p.nomeNormalizado || limparTexto(p.nome as string)).toString();
          if (f.termo && !nome.includes(f.termo)) return false;
          if (f.tipo && p.tipo !== f.tipo) return false;
          if (f.empresas?.length && !f.empresas.some((e) => empresasDe.get(p.id as string)?.has(e))) return false;
          const cidade = limparTexto(
            ((p.campos as Record<string, { valor?: unknown }> | null)?.cidade?.valor as string | undefined) ?? "",
          );
          if (f.cidade && !cidade.includes(f.cidade)) return false;
          const q = p.qualidade as number;
          if (f.qualidadeMin !== undefined && q < f.qualidadeMin) return false;
          if (f.qualidadeMax !== undefined && q > f.qualidadeMax) return false;
          if (f.score) {
            const { tipo, minimo } = f.score;
            const ok = scores.some(
              (s) =>
                s.pessoaId === p.id &&
                s.tipo === tipo &&
                (tipo !== "rfm" || s.escopo === "grupo") &&
                (s.valor as number) >= minimo,
            );
            if (!ok) return false;
          }
          return true;
        });
        // Mesma ordem do Postgres: nome normalizado (sem acento, minúsculo) byte a byte, depois id.
        const chaveNome = (p: Record<string, unknown>) =>
          (p.nomeNormalizado || limparTexto(p.nome as string)).toString();
        const compara = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
        const porNome = (a: Record<string, unknown>, b: Record<string, unknown>) => compara(chaveNome(a), chaveNome(b));
        lista.sort((a, b) => {
          const base =
            f.ordem === "qualidade"
              ? (a.qualidade as number) - (b.qualidade as number)
              : f.ordem === "recentes"
                ? (a.atualizadoEm as string).localeCompare(b.atualizadoEm as string)
                : porNome(a, b);
          return (f.desc ? -base : base) || porNome(a, b) || compara(a.id as string, b.id as string);
        });
        return {
          total: lista.length,
          pessoas: lista
            .slice(f.deslocamento, f.deslocamento + f.limite)
            .map((p) => structuredClone(p) as unknown as Pessoa360),
        };
      },
      indicadores: async (novasDesde) => {
        const regs = [...tabela("registro_fonte").values()];
        const comCadastro = new Set(regs.map((r) => r.pessoaId));
        const ativas = [...tabela("pessoa").values()].filter(
          (p) => p.status === "ativa" && p.nomeNormalizado !== undefined && comCadastro.has(p.id),
        );
        const ids = new Set(ativas.map((p) => p.id));
        const porEmpresa = new Map<string, Set<unknown>>();
        for (const r of regs)
          if (ids.has(r.pessoaId)) {
            const s = porEmpresa.get(r.empresaTipo as string) ?? new Set();
            s.add(r.pessoaId);
            porEmpresa.set(r.empresaTipo as string, s);
          }
        const faixas = new Map<string, number>();
        for (const s of tabela("score").values())
          if (s.tipo === "rfm" && s.escopo === "grupo" && ids.has(s.pessoaId))
            faixas.set(s.faixa as string, (faixas.get(s.faixa as string) ?? 0) + 1);
        return {
          pessoas: ativas.length,
          cadastros: regs.length,
          empresas: new Set(regs.map((r) => r.empresaId)).size,
          qualidadeMedia: ativas.length
            ? Math.round(ativas.reduce((s, p) => s + (p.qualidade as number), 0) / ativas.length)
            : 0,
          exemplo: regs.some((r) => r.sistema === "exemplo"),
          novas: ativas.filter((p) => (p.criadoEm as string) >= novasDesde).length,
          qualidadeBaixa: ativas.filter((p) => (p.qualidade as number) < 45).length,
          porEmpresa: [...porEmpresa]
            .map(([empresaTipo, s]) => ({ empresaTipo, pessoas: s.size }))
            .sort((a, b) => b.pessoas - a.pessoas || a.empresaTipo.localeCompare(b.empresaTipo)),
          faixasRfm: [...faixas]
            .map(([faixa, pessoas]) => ({ faixa, pessoas }))
            .sort((a, b) => b.pessoas - a.pessoas || a.faixa.localeCompare(b.faixa)),
        };
      },
      melhoresScores: async (tipo, limite) => {
        const ativas = new Set(
          [...tabela("pessoa").values()].filter((p) => p.status === "ativa").map((p) => p.id as string),
        );
        const melhor = new Map<string, { pessoaId: string; valor: number; faixa: string }>();
        for (const s of tabela("score").values()) {
          if (s.tipo !== tipo || (tipo === "rfm" && s.escopo !== "grupo") || !ativas.has(s.pessoaId as string))
            continue;
          const atual = melhor.get(s.pessoaId as string);
          if (!atual || (s.valor as number) > atual.valor)
            melhor.set(s.pessoaId as string, {
              pessoaId: s.pessoaId as string,
              valor: s.valor as number,
              faixa: s.faixa as string,
            });
        }
        return [...melhor.values()]
          .filter((m) => m.valor > 0)
          .sort((a, b) => b.valor - a.valor || a.pessoaId.localeCompare(b.pessoaId))
          .slice(0, limite);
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

/** Mesma normalização de `limparTexto` no Postgres: minúsculas, sem acento, só letras e dígitos. */
const DE = "áàãâäéèêëíìîïóòõôöúùûüçñåāăąýÿćčďęěėēğīįķĺľńňōőŕřśšşťůūűųźżžøłđðıªº";
const PARA = "aaaaaeeeeiiiiooooouuuucnaaaayyccdeeeegiikllnnoorrssstuuuuzzzolddiao";
const normalizar = (expr: SQL) =>
  sql`trim(regexp_replace(translate(replace(replace(replace(replace(lower(regexp_replace(coalesce(${expr}, ''), '[''"]', '', 'g')), 'ß', 'ss'), 'æ', 'ae'), 'œ', 'oe'), 'þ', 'th'), ${sql.raw(`'${DE}'`)}, ${sql.raw(`'${PARA}'`)}),'[^a-z0-9]+',' ','g'))`;
const semCuringa = (v: string) => v.replace(/[%_\\]/g, "");

/** Postgres: tabelas do schema `pessoas`, sempre dentro de comTenant (RLS). */
export class ArmazemPessoasPostgres implements ArmazemPessoas {
  readonly modo = "postgres" as const;
  private readonly banco: Banco;
  private static readonly memoriaFallback = new Map<string, Map<NomeTabela, Map<string, Record<string, unknown>>>>();

  private static obterTabelaFallback(tenantId: string, t: NomeTabela): Map<string, Record<string, unknown>> {
    let tenantMap = ArmazemPessoasPostgres.memoriaFallback.get(tenantId);
    if (!tenantMap) {
      tenantMap = new Map();
      ArmazemPessoasPostgres.memoriaFallback.set(tenantId, tenantMap);
    }
    let tab = tenantMap.get(t);
    if (!tab) {
      tab = new Map();
      tenantMap.set(t, tab);
    }
    return tab;
  }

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
      const colunasSelectComo = (t: NomeTabela, apelido: string) =>
        sql.join(
          Object.entries(def(t).colunas).map(([c, tipo]) => {
            const col = sql.raw(`${apelido}.${snake(c)}`);
            return tipo === "d"
              ? sql`to_char(${col}, 'YYYY-MM-DD') as ${sql.identifier(snake(c))}`
              : sql`${col} as ${sql.identifier(snake(c))}`;
          }),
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

      let perfilBuscaExiste: boolean | null = null;
      const temPerfilBusca = async (): Promise<boolean> => {
        if (perfilBuscaExiste !== null) return perfilBuscaExiste;
        try {
          const r = await banco.execute(sql`select to_regclass('pessoas.perfil_busca') is not null as existe`);
          const rows = r.rows as { existe?: boolean }[];
          perfilBuscaExiste = Boolean(rows[0]?.existe);
        } catch {
          perfilBuscaExiste = false;
        }
        return perfilBuscaExiste;
      };

      return executar({
        listar: async <L>(t: NomeTabela, filtro: Filtro = {}) => {
          if (t === "perfil_busca" && !(await temPerfilBusca())) {
            const tab = ArmazemPessoasPostgres.obterTabelaFallback(tenantId, t);
            const lista = [...tab.values()].filter((linha) => {
              for (const [c, v] of Object.entries(filtro)) {
                const val = linha[c];
                if (Array.isArray(v)) {
                  if (!v.includes(val as string)) return false;
                } else if (v === null) {
                  if (val !== null && val !== undefined) return false;
                } else if (val !== v) {
                  return false;
                }
              }
              return true;
            });
            return lista as unknown as L[];
          }
          const w = onde(t, filtro);
          if (!w) return [];
          return ler<L>(t, sql`select ${colunasSelect(t)} from ${alvo(t)} where ${w}`);
        },
        inserir: async (t, linha) => {
          if (t === "perfil_busca" && !(await temPerfilBusca())) {
            const tab = ArmazemPessoasPostgres.obterTabelaFallback(tenantId, t);
            const rec = { ...(linha as Record<string, unknown>), tenantId };
            tab.set((linha as { id: string }).id, rec);
            return;
          }
          if (t === "acesso_perfil" && !(await temPerfilBusca())) {
            const l = { ...(linha as Record<string, unknown>) };
            if (l.acao === "perfil_busca_gravar" || l.acao === "perfil_busca_apagar") {
              l.acao = "abrir";
            }
            return gravar(t, l, false);
          }
          return gravar(t, linha as Record<string, unknown>, false);
        },
        salvar: async (t, linha) => {
          recusarAlteracao(t);
          if (t === "perfil_busca" && !(await temPerfilBusca())) {
            const tab = ArmazemPessoasPostgres.obterTabelaFallback(tenantId, t);
            const rec = { ...(linha as Record<string, unknown>), tenantId };
            tab.set((linha as { id: string }).id, rec);
            return;
          }
          return gravar(t, linha as Record<string, unknown>, true);
        },
        remover: async (t, filtro) => {
          recusarAlteracao(t);
          if (t === "perfil_busca" && !(await temPerfilBusca())) {
            const tab = ArmazemPessoasPostgres.obterTabelaFallback(tenantId, t);
            let removidos = 0;
            for (const [id, linha] of [...tab.entries()]) {
              let bateu = true;
              for (const [c, v] of Object.entries(filtro)) {
                const val = linha[c];
                if (Array.isArray(v)) {
                  if (!v.includes(val as string)) {
                    bateu = false;
                    break;
                  }
                } else if (v === null) {
                  if (val !== null && val !== undefined) {
                    bateu = false;
                    break;
                  }
                } else if (val !== v) {
                  bateu = false;
                  break;
                }
              }
              if (bateu) {
                tab.delete(id);
                removidos++;
              }
            }
            return removidos;
          }
          const w = onde(t, filtro);
          if (!w) return 0;
          const r = await banco.execute(sql`delete from ${alvo(t)} where ${w}`);
          const info = r as unknown as { rowCount?: number | null; affectedRows?: number };
          // node-postgres informa rowCount; o PGlite (testes) informa affectedRows.
          return info.rowCount ?? info.affectedRows ?? 0;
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
        pesquisarPessoas: async (f) => {
          const t = sql`${tenantId}::uuid`;
          const partes = [sql`p.tenant_id = ${t}`, sql`p.status <> 'fundida'`];
          if (f.termo)
            partes.push(
              sql`coalesce(nullif(p.nome_normalizado,''), ${normalizar(sql`p.nome`)}) like ${`%${semCuringa(f.termo)}%`}`,
            );
          if (f.tipo) partes.push(sql`p.tipo = ${f.tipo}`);
          if (f.empresas?.length)
            partes.push(
              sql`exists (select 1 from pessoas.registro_fonte r where r.tenant_id = ${t} and r.pessoa_id = p.id and r.empresa_tipo in (${sql.join(
                f.empresas.map((e) => sql`${e}`),
                sql`, `,
              )}))`,
            );
          if (f.cidade)
            partes.push(sql`${normalizar(sql`(p.campos->'cidade'->>'valor')`)} like ${`%${semCuringa(f.cidade)}%`}`);
          if (f.qualidadeMin !== undefined) partes.push(sql`p.qualidade >= ${f.qualidadeMin}`);
          if (f.qualidadeMax !== undefined) partes.push(sql`p.qualidade <= ${f.qualidadeMax}`);
          if (f.score)
            partes.push(
              sql`exists (select 1 from pessoas.score s where s.tenant_id = ${t} and s.pessoa_id = p.id and s.tipo = ${f.score.tipo}${
                f.score.tipo === "rfm" ? sql` and s.escopo = 'grupo'` : sql``
              } and s.valor >= ${f.score.minimo})`,
            );
          const direcao = sql.raw(f.desc ? "desc" : "asc");
          const nome = sql`coalesce(nullif(p.nome_normalizado,''), ${normalizar(sql`p.nome`)}) collate "C"`;
          const ordem =
            f.ordem === "qualidade"
              ? sql`p.qualidade ${direcao}, ${nome} asc`
              : f.ordem === "recentes"
                ? sql`p.atualizado_em ${direcao}, ${nome} asc`
                : sql`${nome} ${direcao}`;
          const r = await banco.execute(
            sql`select ${colunasSelectComo("pessoa", "p")}, count(*) over () as total_geral from pessoas.pessoa p where ${sql.join(partes, sql` and `)} order by ${ordem}, p.id limit ${f.limite} offset ${f.deslocamento}`,
          );
          const linhas = r.rows as Record<string, unknown>[];
          if (!linhas.length && f.deslocamento > 0) {
            const c = await banco.execute(
              sql`select count(*) as n from pessoas.pessoa p where ${sql.join(partes, sql` and `)}`,
            );
            return { pessoas: [], total: Number((c.rows[0] as { n: unknown }).n) };
          }
          return {
            pessoas: linhas.map((l) => paraLinha("pessoa", l) as unknown as Pessoa360),
            total: linhas.length ? Number(linhas[0]!.total_geral) : 0,
          };
        },
        indicadores: async (novasDesde) => {
          const t = sql`${tenantId}::uuid`;
          const ativas = sql`p.tenant_id = ${t} and p.status = 'ativa' and exists (select 1 from pessoas.registro_fonte r where r.tenant_id = ${t} and r.pessoa_id = p.id)`;
          const geral = (
            await banco.execute(sql`select
              (select count(*) from pessoas.pessoa p where ${ativas}) as pessoas,
              (select coalesce(round(avg(p.qualidade)), 0) from pessoas.pessoa p where ${ativas}) as qualidade_media,
              (select count(*) from pessoas.pessoa p where ${ativas} and p.criado_em >= ${novasDesde}::timestamptz) as novas,
              (select count(*) from pessoas.pessoa p where ${ativas} and p.qualidade < 45) as qualidade_baixa,
              (select count(*) from pessoas.registro_fonte where tenant_id = ${t}) as cadastros,
              (select count(distinct empresa_id) from pessoas.registro_fonte where tenant_id = ${t}) as empresas,
              exists (select 1 from pessoas.registro_fonte where tenant_id = ${t} and sistema = 'exemplo') as exemplo`)
          ).rows[0] as Record<string, unknown>;
          const porEmpresa = (
            await banco.execute(
              sql`select r.empresa_tipo, count(distinct r.pessoa_id) as pessoas from pessoas.registro_fonte r join pessoas.pessoa p on p.id = r.pessoa_id and p.tenant_id = ${t} and p.status = 'ativa' where r.tenant_id = ${t} group by r.empresa_tipo order by pessoas desc, r.empresa_tipo`,
            )
          ).rows as { empresa_tipo: string; pessoas: unknown }[];
          const faixas = (
            await banco.execute(
              sql`select s.faixa, count(*) as pessoas from pessoas.score s join pessoas.pessoa p on p.id = s.pessoa_id and p.tenant_id = ${t} and p.status = 'ativa' where s.tenant_id = ${t} and s.tipo = 'rfm' and s.escopo = 'grupo' group by s.faixa order by pessoas desc, s.faixa`,
            )
          ).rows as { faixa: string; pessoas: unknown }[];
          return {
            pessoas: Number(geral.pessoas),
            cadastros: Number(geral.cadastros),
            empresas: Number(geral.empresas),
            qualidadeMedia: Number(geral.qualidade_media),
            exemplo: Boolean(geral.exemplo),
            novas: Number(geral.novas),
            qualidadeBaixa: Number(geral.qualidade_baixa),
            porEmpresa: porEmpresa.map((l) => ({ empresaTipo: l.empresa_tipo, pessoas: Number(l.pessoas) })),
            faixasRfm: faixas.map((l) => ({ faixa: l.faixa, pessoas: Number(l.pessoas) })),
          };
        },
        melhoresScores: async (tipo, limite) => {
          const t = sql`${tenantId}::uuid`;
          const linhas = (
            await banco.execute(
              sql`select melhor.pessoa_id, melhor.valor, melhor.faixa from (select distinct on (s.pessoa_id) s.pessoa_id, s.valor, s.faixa from pessoas.score s join pessoas.pessoa p on p.id = s.pessoa_id and p.tenant_id = ${t} and p.status = 'ativa' where s.tenant_id = ${t} and s.tipo = ${tipo}${
                tipo === "rfm" ? sql` and s.escopo = 'grupo'` : sql``
              } and s.valor > 0 order by s.pessoa_id, s.valor desc) as melhor order by melhor.valor desc, melhor.pessoa_id limit ${limite}`,
            )
          ).rows as { pessoa_id: string; valor: unknown; faixa: string }[];
          return linhas.map((l) => ({ pessoaId: String(l.pessoa_id), valor: Number(l.valor), faixa: l.faixa }));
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
