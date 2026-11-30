import { randomUUID } from "node:crypto";
import { type Banco, comTenant } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { hojeCuiaba, somarMeses } from "./datas.ts";
import { ErroOtica, type InfoReceitaOs, type VencimentoReceita } from "./dominio.ts";

/*
 * Receita oftalmológica é dado de saúde (LGPD art. 11). Fica numa tabela própria do schema `otica`,
 * só é lida e gravada por aqui, com permissão específica, e cada acesso deixa trilha.
 * Nada deste arquivo é exportado para eventos, Cliente 360, grafo ou ferramentas de agente.
 */

const grau = (min: number, max: number) =>
  z
    .number()
    .min(min)
    .max(max)
    .refine((v) => Math.abs(v * 4 - Math.round(v * 4)) < 1e-9, "Use passos de 0,25 dioptria.");
export const olhoSchema = z
  .object({
    esferico: grau(-30, 30),
    cilindrico: grau(-10, 10),
    eixo: z.number().int().min(0).max(180),
    adicao: grau(0, 4).nullable().default(null),
    /** Distância naso-pupilar, em mm. */
    dnp: z.number().min(20).max(45),
    /** Altura da pupila na armação, em mm (lentes multifocais). */
    altura: z.number().min(10).max(40).nullable().default(null),
  })
  .strict();
export const receitaEntrada = z
  .object({
    pessoaId: z.string().uuid(),
    lojaId: z.string().uuid(),
    dataExame: z.string().date(),
    /** Padrão: um ano após o exame. */
    validade: z.string().date().optional(),
    profissional: z
      .object({ nome: z.string().trim().min(3).max(120), registro: z.string().trim().min(3).max(40) })
      .strict(),
    olhoDireito: olhoSchema,
    olhoEsquerdo: olhoSchema,
    observacao: z.string().trim().max(500).optional(),
    /**
     * De onde vieram os valores. "foto_ia" = rascunho do modelo de visão revisado no balcão: a receita só vale
     * (OS, pedido ao laboratório) depois da conferência do optometrista (`otica.receita.conferir`).
     */
    origem: z.enum(["digitada", "foto_ia"]).default("digitada"),
  })
  .strict();
export type OrigemReceita = "digitada" | "foto_ia";
export interface Receita {
  id: string;
  empresaId: string;
  pessoaId: string;
  lojaId: string;
  dataExame: string;
  validade: string;
  profissional: { nome: string; registro: string };
  olhoDireito: z.output<typeof olhoSchema>;
  olhoEsquerdo: z.output<typeof olhoSchema>;
  observacao: string | null;
  autor: string;
  criadaEm: string;
  origem: OrigemReceita;
  /** Só para a receita lida pela foto: quem conferiu e quando. Antes disso ela não vale. */
  conferidaPor: string | null;
  conferidaEm: string | null;
}
/** Receita lida pela foto e ainda não conferida pelo optometrista: não vale para OS nem laboratório. */
export const receitaPendente = (r: Pick<Receita, "origem" | "conferidaEm">) => r.origem === "foto_ia" && !r.conferidaEm;
/** Trilha de acesso: quem leu ou gravou receita de qual pessoa. Nunca guarda valores da receita. */
export interface AcessoReceita {
  id: string;
  empresaId: string;
  receitaId: string | null;
  pessoaId: string;
  acao: "ler" | "gravar" | "conferir";
  autor: string;
  em: string;
}

export interface RepositorioReceitas {
  readonly modo: "memoria" | "postgres";
  /** Grava a receita e a trilha na mesma transação. */
  gravar(tenant: string, receita: Receita, acesso: AcessoReceita): Promise<void>;
  /** Lê as receitas da pessoa e registra a leitura na mesma transação. */
  daPessoa(tenant: string, empresa: string, pessoaId: string, acesso: AcessoReceita): Promise<Receita[]>;
  existe(tenant: string, empresa: string, id: string, pessoaId: string): Promise<boolean>;
  /** Uma receita pelo id, registrando a leitura na mesma transação. */
  obter(tenant: string, empresa: string, id: string, acesso: AcessoReceita): Promise<Receita | null>;
  /** Registra um acesso sem ler valores (ex.: leitura de foto por IA, que não grava nada). */
  registrarAcesso(tenant: string, acesso: AcessoReceita): Promise<void>;
  /** Só pessoa, loja e validade — para a régua de recompra. */
  vencimentos(tenant: string, empresa: string): Promise<VencimentoReceita[]>;
  acessos(tenant: string, empresa: string): Promise<AcessoReceita[]>;
  /** Marca a receita lida pela foto como conferida e registra a trilha na mesma transação. */
  conferir(
    tenant: string,
    empresa: string,
    id: string,
    acesso: Omit<AcessoReceita, "pessoaId">,
  ): Promise<"conferida" | "ja_conferida" | "nao_precisa" | "nao_encontrada">;
}

const validarTenant = (id: string) => {
  if (!z.string().uuid().safeParse(id).success) throw new Error("Tenant inválido.");
};

export class ReceitasMemoria implements RepositorioReceitas {
  readonly modo = "memoria" as const;
  private dados = new Map<string, { receitas: Receita[]; acessos: AcessoReceita[] }>();
  private doTenant(tenant: string) {
    validarTenant(tenant);
    let d = this.dados.get(tenant);
    if (!d) {
      d = { receitas: [], acessos: [] };
      this.dados.set(tenant, d);
    }
    return d;
  }
  async gravar(tenant: string, receita: Receita, acesso: AcessoReceita) {
    const d = this.doTenant(tenant);
    d.receitas.push(structuredClone(receita));
    d.acessos.push(structuredClone(acesso));
  }
  async daPessoa(tenant: string, empresa: string, pessoaId: string, acesso: AcessoReceita) {
    const d = this.doTenant(tenant);
    d.acessos.push(structuredClone(acesso));
    return structuredClone(d.receitas.filter((r) => r.empresaId === empresa && r.pessoaId === pessoaId)).sort((a, b) =>
      b.dataExame.localeCompare(a.dataExame),
    );
  }
  async existe(tenant: string, empresa: string, id: string, pessoaId: string) {
    return this.doTenant(tenant).receitas.some(
      (r) => r.id === id && r.empresaId === empresa && r.pessoaId === pessoaId,
    );
  }
  async obter(tenant: string, empresa: string, id: string, acesso: AcessoReceita) {
    const d = this.doTenant(tenant);
    d.acessos.push(structuredClone(acesso));
    const r = d.receitas.find((x) => x.id === id && x.empresaId === empresa);
    return r ? structuredClone(r) : null;
  }
  async registrarAcesso(tenant: string, acesso: AcessoReceita) {
    this.doTenant(tenant).acessos.push(structuredClone(acesso));
  }
  async vencimentos(tenant: string, empresa: string) {
    return this.doTenant(tenant)
      .receitas.filter((r) => r.empresaId === empresa)
      .map((r) => ({ pessoaId: r.pessoaId, lojaId: r.lojaId, validade: r.validade }));
  }
  async acessos(tenant: string, empresa: string) {
    return structuredClone(this.doTenant(tenant).acessos.filter((a) => a.empresaId === empresa));
  }
  async conferir(tenant: string, empresa: string, id: string, acesso: Omit<AcessoReceita, "pessoaId">) {
    const d = this.doTenant(tenant);
    const r = d.receitas.find((x) => x.id === id && x.empresaId === empresa);
    if (!r) return "nao_encontrada" as const;
    if (r.origem !== "foto_ia") return "nao_precisa" as const;
    if (r.conferidaEm) return "ja_conferida" as const;
    r.conferidaPor = acesso.autor;
    r.conferidaEm = acesso.em;
    d.acessos.push({ ...structuredClone(acesso), pessoaId: r.pessoaId });
    return "conferida" as const;
  }
}

type LinhaReceita = {
  id: string;
  empresa_id: string;
  pessoa_id: string;
  loja_id: string;
  data_exame: string;
  validade: string;
  profissional_nome: string;
  profissional_registro: string;
  olho_direito: Receita["olhoDireito"];
  olho_esquerdo: Receita["olhoEsquerdo"];
  observacao: string | null;
  autor: string;
  criada_em: string;
  origem: OrigemReceita;
  conferida_por: string | null;
  conferida_em: string | null;
};
const instante = (coluna: string) => sql.raw(`to_char(${coluna} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`);

/** Receitas no schema `otica`, sempre dentro de `comTenant` (RLS por tenant). */
export class ReceitasPostgres implements RepositorioReceitas {
  readonly modo = "postgres" as const;
  private banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }
  private async gravarAcesso(tx: Banco, tenant: string, a: AcessoReceita) {
    await tx.execute(
      sql`insert into otica.receita_acesso (tenant_id,id,empresa_id,receita_id,pessoa_id,acao,autor,em) values (${tenant}::uuid,${a.id}::uuid,${a.empresaId}::uuid,${a.receitaId}::uuid,${a.pessoaId}::uuid,${a.acao},${a.autor},${a.em}::timestamptz)`,
    );
  }
  async gravar(tenant: string, r: Receita, acesso: AcessoReceita) {
    validarTenant(tenant);
    await comTenant(this.banco, tenant, async (tx) => {
      await tx.execute(
        sql`insert into otica.receita (tenant_id,id,empresa_id,pessoa_id,loja_id,data_exame,validade,profissional_nome,profissional_registro,olho_direito,olho_esquerdo,observacao,autor,criada_em,origem) values (${tenant}::uuid,${r.id}::uuid,${r.empresaId}::uuid,${r.pessoaId}::uuid,${r.lojaId}::uuid,${r.dataExame}::date,${r.validade}::date,${r.profissional.nome},${r.profissional.registro},${JSON.stringify(r.olhoDireito)}::jsonb,${JSON.stringify(r.olhoEsquerdo)}::jsonb,${r.observacao},${r.autor},${r.criadaEm}::timestamptz,${r.origem})`,
      );
      await this.gravarAcesso(tx, tenant, acesso);
    });
  }
  private paraReceita(l: LinhaReceita): Receita {
    return {
      id: l.id,
      empresaId: l.empresa_id,
      pessoaId: l.pessoa_id,
      lojaId: l.loja_id,
      dataExame: l.data_exame,
      validade: l.validade,
      profissional: { nome: l.profissional_nome, registro: l.profissional_registro },
      olhoDireito: l.olho_direito,
      olhoEsquerdo: l.olho_esquerdo,
      observacao: l.observacao,
      autor: l.autor,
      criadaEm: l.criada_em,
      origem: l.origem ?? "digitada",
      conferidaPor: l.conferida_por ?? null,
      conferidaEm: l.conferida_em ?? null,
    };
  }
  async obter(tenant: string, empresa: string, id: string, acesso: AcessoReceita) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      await this.gravarAcesso(tx, tenant, acesso);
      const r = await tx.execute(
        sql`select id::text, empresa_id::text, pessoa_id::text, loja_id::text, to_char(data_exame,'YYYY-MM-DD') as data_exame, to_char(validade,'YYYY-MM-DD') as validade, profissional_nome, profissional_registro, olho_direito, olho_esquerdo, observacao, autor, ${instante("criada_em")} as criada_em, origem, conferida_por, ${instante("conferida_em")} as conferida_em from otica.receita where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid and id=${id}::uuid`,
      );
      const l = (r.rows as LinhaReceita[])[0];
      return l ? this.paraReceita(l) : null;
    });
  }
  async registrarAcesso(tenant: string, acesso: AcessoReceita) {
    validarTenant(tenant);
    await comTenant(this.banco, tenant, (tx) => this.gravarAcesso(tx, tenant, acesso));
  }
  async daPessoa(tenant: string, empresa: string, pessoaId: string, acesso: AcessoReceita) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      await this.gravarAcesso(tx, tenant, acesso);
      const r = await tx.execute(
        sql`select id::text, empresa_id::text, pessoa_id::text, loja_id::text, to_char(data_exame,'YYYY-MM-DD') as data_exame, to_char(validade,'YYYY-MM-DD') as validade, profissional_nome, profissional_registro, olho_direito, olho_esquerdo, observacao, autor, ${instante("criada_em")} as criada_em, origem, conferida_por, ${instante("conferida_em")} as conferida_em from otica.receita where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid and pessoa_id=${pessoaId}::uuid order by data_exame desc`,
      );
      return (r.rows as LinhaReceita[]).map((l) => this.paraReceita(l));
    });
  }
  async existe(tenant: string, empresa: string, id: string, pessoaId: string) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select 1 from otica.receita where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid and id=${id}::uuid and pessoa_id=${pessoaId}::uuid`,
      );
      return r.rows.length > 0;
    });
  }
  async vencimentos(tenant: string, empresa: string) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select pessoa_id::text as "pessoaId", loja_id::text as "lojaId", to_char(validade,'YYYY-MM-DD') as validade from otica.receita where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid`,
      );
      return r.rows as unknown as VencimentoReceita[];
    });
  }
  async acessos(tenant: string, empresa: string) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select id::text, empresa_id::text as "empresaId", receita_id::text as "receitaId", pessoa_id::text as "pessoaId", acao, autor, ${instante("em")} as em from otica.receita_acesso where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid order by em, id`,
      );
      return r.rows as unknown as AcessoReceita[];
    });
  }
  async conferir(tenant: string, empresa: string, id: string, acesso: Omit<AcessoReceita, "pessoaId">) {
    validarTenant(tenant);
    return comTenant(this.banco, tenant, async (tx) => {
      const r = await tx.execute(
        sql`select origem, conferida_em is not null as conferida, pessoa_id::text as pessoa from otica.receita where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid and id=${id}::uuid for update`,
      );
      const l = (r.rows as { origem: OrigemReceita; conferida: boolean; pessoa: string }[])[0];
      if (!l) return "nao_encontrada" as const;
      if (l.origem !== "foto_ia") return "nao_precisa" as const;
      if (l.conferida) return "ja_conferida" as const;
      await tx.execute(
        sql`update otica.receita set conferida_por=${acesso.autor}, conferida_em=${acesso.em}::timestamptz where tenant_id=${tenant}::uuid and empresa_id=${empresa}::uuid and id=${id}::uuid`,
      );
      await this.gravarAcesso(tx, tenant, { ...acesso, pessoaId: l.pessoa });
      return "conferida" as const;
    });
  }
}

/** Regras da receita: validação clínica mínima, validade padrão de 1 ano e trilha de cada acesso. */
export class ServicoReceitas {
  readonly repo: RepositorioReceitas;
  private lojaExiste: (tenant: string, empresa: string, lojaId: string) => Promise<boolean>;
  private agora: () => Date;
  constructor(
    repo: RepositorioReceitas,
    lojaExiste: (tenant: string, empresa: string, lojaId: string) => Promise<boolean>,
    agora: () => Date = () => new Date(),
  ) {
    this.repo = repo;
    this.lojaExiste = lojaExiste;
    this.agora = agora;
  }
  async gravar(tenant: string, empresa: string, autor: string, dados: z.input<typeof receitaEntrada>) {
    const d = receitaEntrada.parse(dados);
    const agora = this.agora();
    if (d.dataExame > hojeCuiaba(agora)) throw new ErroOtica("A data do exame não pode estar no futuro.");
    const validade = d.validade ?? somarMeses(d.dataExame, 12);
    if (validade <= d.dataExame) throw new ErroOtica("A validade precisa ser posterior ao exame.");
    if (!(await this.lojaExiste(tenant, empresa, d.lojaId))) throw new ErroOtica("Loja não encontrada.");
    const receita: Receita = {
      id: randomUUID(),
      empresaId: empresa,
      pessoaId: d.pessoaId,
      lojaId: d.lojaId,
      dataExame: d.dataExame,
      validade,
      profissional: d.profissional,
      olhoDireito: d.olhoDireito,
      olhoEsquerdo: d.olhoEsquerdo,
      observacao: d.observacao ?? null,
      autor,
      criadaEm: agora.toISOString(),
      origem: d.origem,
      conferidaPor: null,
      conferidaEm: null,
    };
    await this.repo.gravar(tenant, receita, {
      id: randomUUID(),
      empresaId: empresa,
      receitaId: receita.id,
      pessoaId: d.pessoaId,
      acao: "gravar",
      autor,
      em: agora.toISOString(),
    });
    return { id: receita.id, validade, aguardandoConferencia: receitaPendente(receita) };
  }
  /**
   * Conferência do optometrista da receita lida pela foto: a partir daqui ela vale para OS e laboratório.
   * Fica na trilha (acao "conferir") com quem conferiu, sem valores.
   */
  async conferir(tenant: string, empresa: string, autor: string, id: string) {
    const { pessoaId: _sem, ...acesso } = this.acesso(empresa, autor, "", id, "conferir");
    const resultado = await this.repo.conferir(tenant, empresa, id, acesso);
    if (resultado === "nao_precisa") throw new ErroOtica("Receita digitada não precisa de conferência.");
    if (resultado === "ja_conferida") throw new ErroOtica("Esta receita já foi conferida.");
    if (resultado === "nao_encontrada") throw new ErroOtica("Receita não encontrada.");
    return { id, conferidaPor: autor, conferidaEm: this.agora().toISOString() };
  }
  private acesso(
    empresa: string,
    autor: string,
    pessoaId: string,
    receitaId: string | null,
    acao: AcessoReceita["acao"],
  ): AcessoReceita {
    return { id: randomUUID(), empresaId: empresa, receitaId, pessoaId, acao, autor, em: this.agora().toISOString() };
  }
  /**
   * O que a OS precisa saber (sem devolver valores): existe, tem adição, altura e DNP nos dois olhos.
   * A conferência lê a receita dentro do módulo e deixa trilha.
   */
  async infoParaOs(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    pessoaId: string,
  ): Promise<InfoReceitaOs> {
    const r = await this.repo.obter(tenant, empresa, id, this.acesso(empresa, autor, pessoaId, id, "ler"));
    if (!r || r.pessoaId !== pessoaId)
      return {
        existe: false,
        conferida: false,
        temAdicao: false,
        temAlturaNosDoisOlhos: false,
        temDnpNosDoisOlhos: false,
      };
    return {
      existe: true,
      conferida: !receitaPendente(r),
      temAdicao: (r.olhoDireito.adicao ?? 0) > 0 || (r.olhoEsquerdo.adicao ?? 0) > 0,
      temAlturaNosDoisOlhos: !!r.olhoDireito.altura && !!r.olhoEsquerdo.altura,
      temDnpNosDoisOlhos: !!r.olhoDireito.dnp && !!r.olhoEsquerdo.dnp,
    };
  }
  /** Receita completa para quem tem permissão (pedido ao laboratório), com trilha. */
  obter(tenant: string, empresa: string, autor: string, id: string, pessoaId: string) {
    return this.repo.obter(tenant, empresa, id, this.acesso(empresa, autor, pessoaId, id, "ler"));
  }
  /** Leitura de foto por IA: registra quem leu e de quem, sem guardar a imagem nem os valores. */
  registrarLeitura(tenant: string, empresa: string, autor: string, pessoaId: string) {
    return this.repo.registrarAcesso(tenant, this.acesso(empresa, autor, pessoaId, null, "ler"));
  }
  daPessoa(tenant: string, empresa: string, autor: string, pessoaId: string) {
    const id = z.string().uuid().parse(pessoaId);
    return this.repo.daPessoa(tenant, empresa, id, {
      id: randomUUID(),
      empresaId: empresa,
      receitaId: null,
      pessoaId: id,
      acao: "ler",
      autor,
      em: this.agora().toISOString(),
    });
  }
}
