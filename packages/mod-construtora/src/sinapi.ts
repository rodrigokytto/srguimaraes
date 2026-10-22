import { type Banco, comTenant } from "@plataforma/db";
import { sql } from "drizzle-orm";

/**
 * Catálogo de referência SINAPI por UF, mês e regime de desoneração.
 *
 * O leitor aceita os CSV gerados pelos ETLs aprovados:
 * - `gustavoecivil/universo-sinapi`: colunas `codigo, categoria, descricao, unidade, precos|custos,
 *   referencia, aba, tipo_desoneracao`, com os preços por UF num dicionário (`{'MT': 12.34, ...}`);
 * - planilhas tabulares (`jonathancnn/precifica-obra-core`): `Código SINAPI; Descrição; Unidade;
 *   Preço Desonerado; Preço Não Desonerado` (ou uma coluna `preço`/`custo`), com `uf` opcional.
 * Linhas inválidas viram diagnóstico; nada é aceito em silêncio.
 */

export type Desoneracao = "desonerado" | "nao_desonerado";
export type TipoSinapi = "insumo" | "composicao";

export interface ItemSinapi {
  uf: string;
  mes: string;
  desoneracao: Desoneracao;
  codigo: string;
  tipo: TipoSinapi;
  descricao: string;
  unidade: string;
  precoCentavos: number;
}

export interface OpcoesLeitura {
  uf: string;
  mes: string;
  desoneracao: Desoneracao;
  /** Usado quando o arquivo não informa a aba (ISD/ICD/CSD/CCD) nem o tipo. */
  tipoPadrao: TipoSinapi;
}

export interface Diagnostico {
  linha: number;
  motivo: string;
}

export interface LeituraSinapi {
  itens: ItemSinapi[];
  diagnosticos: Diagnostico[];
  ignoradas: number;
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

/** Divide o CSV respeitando aspas (campo com separador, aspas duplicadas e quebra de linha). */
export function lerCsv(texto: string): string[][] {
  const t = texto.replace(/^﻿/, "");
  const primeira = t.slice(0, t.indexOf("\n") === -1 ? t.length : t.indexOf("\n"));
  const sep = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ";" : ",";
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo);
      if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
      linha = [];
      campo = "";
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
  return linhas;
}

/** "1.234,56" → 1234.56; "1234.56" → 1234.56; vazio ou inválido → null. */
export function lerNumero(bruto: string): number | null {
  const s = bruto.trim().replace(/^R\$\s*/, "");
  if (!s) return null;
  const n = s.includes(",") ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Preço de uma UF num dicionário do universo-sinapi: {'MT': 12.3} ou {"MT": 12.3}. */
function precoDoDicionario(bruto: string, uf: string): number | null {
  const m = new RegExp(`['"]${uf}['"]\\s*:\\s*([0-9.eE+-]+)`).exec(bruto);
  return m?.[1] ? lerNumero(m[1]) : null;
}

/** "2025-12", "12/2025", "202512" → "2025-12". */
function lerMes(bruto: string): string | null {
  const s = bruto.trim();
  let m = /^(\d{4})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}`;
  m = /^(\d{2})\/(\d{4})$/.exec(s);
  if (m) return `${m[2]}-${m[1]}`;
  m = /^(\d{4})(\d{2})$/.exec(s);
  return m ? `${m[1]}-${m[2]}` : null;
}

const COLUNAS = {
  codigo: [
    "codigo",
    "codigo_sinapi",
    "codigo_do_insumo",
    "codigo_da_composicao",
    "codigo_insumo",
    "codigo_composicao",
    "cod",
  ],
  descricao: [
    "descricao",
    "descricao_do_insumo",
    "descricao_da_composicao",
    "descricao_insumo",
    "descricao_composicao",
  ],
  unidade: ["unidade", "und", "un", "unidade_de_medida"],
  dicionario: ["precos", "custos"],
  desonerado: ["preco_desonerado", "custo_desonerado", "preco_com_desoneracao", "custo_com_desoneracao"],
  naoDesonerado: ["preco_nao_desonerado", "custo_nao_desonerado", "preco_sem_desoneracao", "custo_sem_desoneracao"],
  preco: ["preco", "custo", "preco_unitario", "preco_mediano", "custo_total", "preco_mediano_r", "custo_r"],
  uf: ["uf", "estado"],
  aba: ["aba"],
  tipo: ["tipo"],
  regime: ["tipo_desoneracao", "desoneracao"],
  referencia: ["referencia", "mes_referencia", "data_referencia"],
} as const;

export function lerTabelaSinapi(texto: string, o: OpcoesLeitura): LeituraSinapi {
  const linhas = lerCsv(texto);
  const cab = (linhas[0] ?? []).map(normalizar);
  const col = (nomes: readonly string[]) => cab.findIndex((c) => nomes.includes(c));
  const i = Object.fromEntries(Object.entries(COLUNAS).map(([k, v]) => [k, col(v)])) as Record<
    keyof typeof COLUNAS,
    number
  >;
  const diagnosticos: Diagnostico[] = [];
  if (i.codigo < 0 || i.descricao < 0 || i.unidade < 0)
    return {
      itens: [],
      diagnosticos: [{ linha: 1, motivo: "Cabeçalho sem as colunas código, descrição e unidade." }],
      ignoradas: Math.max(0, linhas.length - 1),
    };
  const colunaPreco =
    i.dicionario >= 0
      ? i.dicionario
      : o.desoneracao === "desonerado" && i.desonerado >= 0
        ? i.desonerado
        : o.desoneracao === "nao_desonerado" && i.naoDesonerado >= 0
          ? i.naoDesonerado
          : i.preco;
  if (colunaPreco < 0)
    return {
      itens: [],
      diagnosticos: [{ linha: 1, motivo: "Nenhuma coluna de preço para o regime escolhido." }],
      ignoradas: Math.max(0, linhas.length - 1),
    };
  const itens = new Map<string, ItemSinapi>();
  let ignoradas = 0;
  const pular = (linha: number, motivo: string) => {
    ignoradas++;
    if (diagnosticos.length < 50) diagnosticos.push({ linha, motivo });
  };
  for (let n = 1; n < linhas.length; n++) {
    const l = linhas[n] ?? [];
    const v = (k: number) => (k >= 0 ? (l[k] ?? "").trim() : "");
    const numeroLinha = n + 1;
    if (i.uf >= 0 && v(i.uf).toUpperCase() !== o.uf) {
      ignoradas++;
      continue;
    }
    if (i.regime >= 0) {
      const regime = normalizar(v(i.regime));
      const desonerado = regime.startsWith("com") || regime === "desonerado" || regime === "ccd" || regime === "icd";
      if ((o.desoneracao === "desonerado") !== desonerado) {
        ignoradas++;
        continue;
      }
    }
    if (i.referencia >= 0 && v(i.referencia)) {
      const mes = lerMes(v(i.referencia));
      if (mes && mes !== o.mes) {
        pular(numeroLinha, `Referência ${mes} diferente do mês escolhido (${o.mes}).`);
        continue;
      }
    }
    const codigo = v(i.codigo).replace(/\.0$/, "");
    if (!/^[0-9A-Za-z./-]{1,20}$/.test(codigo)) {
      pular(numeroLinha, "Código ausente ou inválido.");
      continue;
    }
    const descricao = v(i.descricao).replace(/\s+/g, " ");
    if (descricao.length < 2) {
      pular(numeroLinha, "Descrição ausente.");
      continue;
    }
    const unidade = v(i.unidade);
    if (!unidade || unidade.length > 20) {
      pular(numeroLinha, "Unidade ausente ou inválida.");
      continue;
    }
    const preco = i.dicionario >= 0 ? precoDoDicionario(v(colunaPreco), o.uf) : lerNumero(v(colunaPreco));
    if (preco === null || preco < 0) {
      pular(numeroLinha, `Sem preço para ${o.uf}.`);
      continue;
    }
    const aba = v(i.aba).toUpperCase();
    const tipoInformado = normalizar(v(i.tipo));
    const tipo: TipoSinapi =
      aba === "CSD" || aba === "CCD" || tipoInformado.startsWith("compos")
        ? "composicao"
        : aba === "ISD" || aba === "ICD" || tipoInformado.startsWith("insumo")
          ? "insumo"
          : o.tipoPadrao;
    if (itens.has(codigo)) pular(numeroLinha, `Código ${codigo} repetido: vale a última linha.`);
    itens.set(codigo, {
      uf: o.uf,
      mes: o.mes,
      desoneracao: o.desoneracao,
      codigo,
      tipo,
      descricao: descricao.slice(0, 500),
      unidade,
      precoCentavos: Math.round(preco * 100),
    });
  }
  return { itens: [...itens.values()], diagnosticos, ignoradas };
}

// ---------- Repositórios ----------

export interface FiltroSinapi {
  uf: string;
  mes: string;
  desoneracao: Desoneracao;
  termo?: string;
  limite: number;
}

export interface ReferenciaSinapi {
  uf: string;
  mes: string;
  desoneracao: Desoneracao;
  quantidade: number;
}

export interface RepositorioSinapi {
  importar(tenant: string, itens: ItemSinapi[]): Promise<number>;
  buscar(tenant: string, filtro: FiltroSinapi): Promise<ItemSinapi[]>;
  obter(
    tenant: string,
    chave: Omit<ItemSinapi, "tipo" | "descricao" | "unidade" | "precoCentavos">,
  ): Promise<ItemSinapi | null>;
  referencias(tenant: string): Promise<ReferenciaSinapi[]>;
}

const chaveItem = (i: Pick<ItemSinapi, "uf" | "mes" | "desoneracao" | "codigo">) =>
  `${i.uf}|${i.mes}|${i.desoneracao}|${i.codigo}`;
const casa = (item: ItemSinapi, termo: string | undefined) => {
  if (!termo) return true;
  const t = normalizar(termo);
  return item.codigo === termo.trim() || normalizar(item.descricao).includes(t);
};

export class SinapiMemoria implements RepositorioSinapi {
  private dados = new Map<string, Map<string, ItemSinapi>>();
  private do(tenant: string) {
    let m = this.dados.get(tenant);
    if (!m) {
      m = new Map();
      this.dados.set(tenant, m);
    }
    return m;
  }
  async importar(tenant: string, itens: ItemSinapi[]) {
    const m = this.do(tenant);
    for (const i of itens) m.set(chaveItem(i), { ...i });
    return itens.length;
  }
  async buscar(tenant: string, f: FiltroSinapi) {
    return [...this.do(tenant).values()]
      .filter((i) => i.uf === f.uf && i.mes === f.mes && i.desoneracao === f.desoneracao && casa(i, f.termo))
      .sort((a, b) => a.descricao.localeCompare(b.descricao))
      .slice(0, f.limite)
      .map((i) => ({ ...i }));
  }
  async obter(tenant: string, c: Parameters<RepositorioSinapi["obter"]>[1]) {
    const i = this.do(tenant).get(chaveItem(c));
    return i ? { ...i } : null;
  }
  async referencias(tenant: string) {
    const contagem = new Map<string, ReferenciaSinapi>();
    for (const i of this.do(tenant).values()) {
      const k = `${i.uf}|${i.mes}|${i.desoneracao}`;
      const r = contagem.get(k) ?? { uf: i.uf, mes: i.mes, desoneracao: i.desoneracao, quantidade: 0 };
      r.quantidade++;
      contagem.set(k, r);
    }
    return [...contagem.values()].sort((a, b) => b.mes.localeCompare(a.mes) || a.uf.localeCompare(b.uf));
  }
}

type LinhaSinapi = {
  uf: string;
  mes: string;
  desoneracao: Desoneracao;
  codigo: string;
  tipo: TipoSinapi;
  descricao: string;
  unidade: string;
  preco_centavos: string | number;
};
const daLinha = (l: LinhaSinapi): ItemSinapi => ({
  uf: l.uf,
  mes: l.mes,
  desoneracao: l.desoneracao,
  codigo: l.codigo,
  tipo: l.tipo,
  descricao: l.descricao,
  unidade: l.unidade,
  precoCentavos: Number(l.preco_centavos),
});
const colunas = sql`uf, mes, desoneracao, codigo, tipo, descricao, unidade, preco_centavos`;

/** Tabela `construtora.sinapi_item` com RLS; toda consulta passa por `comTenant`. */
export class SinapiPostgres implements RepositorioSinapi {
  private banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }
  async importar(tenant: string, itens: ItemSinapi[]) {
    await comTenant(this.banco, tenant, async (tx) => {
      for (let i = 0; i < itens.length; i += 500) {
        const valores = itens
          .slice(i, i + 500)
          .map(
            (x) =>
              sql`(${tenant}::uuid, ${x.uf}, ${x.mes}, ${x.desoneracao}, ${x.codigo}, ${x.tipo}, ${x.descricao}, ${x.unidade}, ${x.precoCentavos})`,
          );
        await tx.execute(
          sql`insert into construtora.sinapi_item (tenant_id, ${colunas}) values ${sql.join(valores, sql`, `)}
              on conflict (tenant_id, uf, mes, desoneracao, codigo) do update set tipo = excluded.tipo,
              descricao = excluded.descricao, unidade = excluded.unidade, preco_centavos = excluded.preco_centavos,
              importado_em = now()`,
        );
      }
    });
    return itens.length;
  }
  async buscar(tenant: string, f: FiltroSinapi) {
    return comTenant(this.banco, tenant, async (tx) => {
      const termo = f.termo?.trim();
      const filtro = termo
        ? sql`and (codigo = ${termo} or lower(descricao) like ${`%${termo.toLowerCase().replace(/[%_\\]/g, "")}%`})`
        : sql``;
      const r = await tx.execute(
        sql`select ${colunas} from construtora.sinapi_item where tenant_id = ${tenant}::uuid and uf = ${f.uf}
            and mes = ${f.mes} and desoneracao = ${f.desoneracao} ${filtro} order by descricao limit ${f.limite}`,
      );
      return (r.rows as LinhaSinapi[]).map(daLinha);
    });
  }
  async obter(tenant: string, c: Parameters<RepositorioSinapi["obter"]>[1]) {
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select ${colunas} from construtora.sinapi_item where tenant_id = ${tenant}::uuid and uf = ${c.uf}
            and mes = ${c.mes} and desoneracao = ${c.desoneracao} and codigo = ${c.codigo}`,
      );
      const l = r.rows[0] as LinhaSinapi | undefined;
      return l ? daLinha(l) : null;
    });
  }
  async referencias(tenant: string) {
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select uf, mes, desoneracao, count(*)::int as quantidade from construtora.sinapi_item
            where tenant_id = ${tenant}::uuid group by uf, mes, desoneracao order by mes desc, uf`,
      );
      return r.rows as unknown as ReferenciaSinapi[];
    });
  }
}
