/**
 * Fontes de diligência da mesa de crédito, além das que já existiam (Receita, PEP e sanções, protestos, Open Finance).
 *
 * Mesmo contrato das outras fontes: só rodam dentro de um dossiê, com consentimento `analise_credito` vigente e
 * registro na trilha (`ServicoCredito.consultar`). O CPF é conferido pelos dígitos antes de qualquer chamada paga, o
 * resultado fica em cache por pessoa e o resumo guarda só o que a análise usa: nunca o CPF, número de processo, nome de
 * terceiro ou a resposta bruta do fornecedor. O transporte (URL, token, formato) fica no cliente injetado pela API.
 *
 * - `sancoes_onu`: lista consolidada do Conselho de Segurança da ONU, que a Lei 13.810/2019 manda cumprir sem demora.
 * - `sancoes_ofac`: lista SDN da OFAC (EUA), para diligência reforçada de PLD.
 * - `processos_judiciais`, `obito`, `certidao_trabalhista`, `cnd_estadual`: fornecedor contratado (ex.: Direct Data).
 * - `divida_ativa_uniao`: SERPRO Consulta Dívida Ativa (PGFN).
 * - `biro`: score e pendências pelo birô contratado (Serasa, Boa Vista ou Quod). Sem contrato, a fonte fica desligada.
 * - `identidade_datavalid`: SERPRO Datavalid, conferência de nome e nascimento (e face, quando houver selfie).
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteConsulta, TipoConsulta } from "./bancos.ts";
import { cpfValido, type DadosConsultaOficial } from "./serpro.ts";

type Resumo = Record<string, string | number | boolean>;
type Dados = (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;

export class ErroDiligencia extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDiligencia";
  }
}

/** CPF do cadastro, conferido; sem CPF válido nenhuma consulta paga é feita. */
async function cpfDoCadastro(dados: Dados, tenant: string, pessoaId: string) {
  const p = await dados(tenant, pessoaId);
  if (!p) throw new ErroDiligencia("Pessoa não encontrada no Cliente 360.");
  if (p.tipo !== "PF" || !p.documento) throw new ErroDiligencia("A pessoa não tem CPF no cadastro.");
  const cpf = p.documento.replace(/\D/g, "");
  if (!cpfValido(cpf)) throw new ErroDiligencia("CPF do cadastro com dígitos inválidos: corrija antes de consultar.");
  return { cpf, pessoa: p };
}

/** Consulta paga com cache por pessoa no repositório do crédito. */
abstract class FonteComCache<R> implements FonteConsulta {
  abstract readonly tipo: TipoConsulta;
  abstract readonly nome: string;
  protected abstract readonly diasCache: number;
  protected abstract chamar(cpf: string, p: DadosConsultaOficial): Promise<R>;
  protected abstract resumir(r: R): Resumo;
  constructor(protected readonly base: { repositorio: RepositorioRegistros; dados: Dados; agora?: () => Date }) {}

  async consultar(tenantId: string, pessoaId: string) {
    const { cpf, pessoa } = await cpfDoCadastro(this.base.dados, tenantId, pessoaId);
    const agora = (this.base.agora ?? (() => new Date()))();
    const tipoCache = `${this.tipo}_cache`;
    type Cache = { em: string; r: R };
    const guardado = await this.base.repositorio.transacao(tenantId, (tx) => tx.obter<Cache>(tipoCache, pessoaId));
    const doCache = !!guardado && agora.getTime() - Date.parse(guardado.em) < this.diasCache * 864e5;
    let atual: Cache;
    if (guardado && doCache) atual = guardado;
    else {
      atual = { em: agora.toISOString(), r: await this.chamar(cpf, pessoa) };
      const salvar = atual;
      await this.base.repositorio.transacao(tenantId, (tx) => tx.salvar(tipoCache, pessoaId, null, salvar));
    }
    return { resumo: { ...this.resumir(atual.r), consultadoEm: atual.em, doCache, fonte: this.nome } };
  }
}

// ---------- Lista de sanções do Conselho de Segurança da ONU ----------

export interface RegistroOnu {
  /** Número de referência permanente da ONU (ex.: QDi.001). */
  referencia: string;
  tipo: "individuo" | "entidade";
  /** Nome principal e apelidos, como publicados. */
  nomes: string[];
  /** AAAA ou AAAA-MM-DD. */
  nascimentos: string[];
  /** Números de documento, só dígitos e letras. */
  documentos: string[];
}
export interface ClienteListaOnu {
  obter(): Promise<{ geradaEm: string; registros: RegistroOnu[] }>;
}

export const normalizarNome = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const tokens = (s: string) =>
  normalizarNome(s)
    .split(" ")
    .filter((t) => t.length > 1)
    .sort()
    .join(" ");

/** Lista baixada fica 12 horas em memória (as listas são regeneradas uma vez por dia). */
const HORAS_LISTA = 12;

/** Lista de sanções baixada inteira e cruzada localmente por nome, apelido, documento e nascimento. */
abstract class FonteListaSancoes implements FonteConsulta {
  abstract readonly tipo: TipoConsulta;
  abstract readonly nome: string;
  /** Chave do resumo com as referências encontradas (ex.: referenciasOnu). */
  protected abstract readonly chaveReferencias: string;
  private lista: {
    baixadaEm: number;
    geradaEm: string;
    indice: Map<string, RegistroOnu[]>;
    docs: Map<string, RegistroOnu[]>;
  } | null = null;
  constructor(private readonly c: { cliente: ClienteListaOnu; dados: Dados; agora?: () => Date }) {}

  private async indice(agora: Date) {
    if (this.lista && agora.getTime() - this.lista.baixadaEm < HORAS_LISTA * 36e5) return this.lista;
    const { geradaEm, registros } = await this.c.cliente.obter();
    if (!registros.length && !geradaEm) throw new ErroDiligencia("Lista de sanções vazia ou ilegível: tente de novo.");
    const indice = new Map<string, RegistroOnu[]>();
    const docs = new Map<string, RegistroOnu[]>();
    const add = (m: Map<string, RegistroOnu[]>, k: string, r: RegistroOnu) => {
      if (!k) return;
      const l = m.get(k) ?? [];
      if (!l.includes(r)) l.push(r);
      m.set(k, l);
    };
    for (const r of registros) {
      for (const n of r.nomes) add(indice, tokens(n), r);
      for (const d of r.documentos) add(docs, d.replace(/[^0-9A-Za-z]/g, "").toUpperCase(), r);
    }
    this.lista = { baixadaEm: agora.getTime(), geradaEm, indice, docs };
    return this.lista;
  }

  async consultar(tenantId: string, pessoaId: string) {
    const p = await this.c.dados(tenantId, pessoaId);
    if (!p) throw new ErroDiligencia("Pessoa não encontrada no Cliente 360.");
    const agora = (this.c.agora ?? (() => new Date()))();
    const l = await this.indice(agora);
    const doc = (p.documento ?? "").replace(/\D/g, "");
    const porNome = l.indice.get(tokens(p.nome)) ?? [];
    const porDoc = doc ? (l.docs.get(doc) ?? []) : [];
    const achados = [...new Set([...porNome, ...porDoc])];
    const forte = achados.some(
      (r) =>
        porDoc.includes(r) ||
        (!!p.nascimento && r.nascimentos.some((n) => p.nascimento?.startsWith(n) || n === p.nascimento)),
    );
    const resumo: Resumo = {
      listaConsultada: true,
      correspondencias: achados.length,
      correspondenciaForte: forte,
      listaGeradaEm: l.geradaEm,
      consultadoEm: agora.toISOString(),
      fonte: this.nome,
    };
    if (achados.length) resumo[this.chaveReferencias] = achados.map((r) => r.referencia).join("; ");
    return { resumo };
  }
}

export class FonteSancoesOnu extends FonteListaSancoes {
  readonly tipo = "sancoes_onu" as const;
  readonly nome = "Lista consolidada do Conselho de Segurança da ONU (Lei 13.810/2019)";
  protected readonly chaveReferencias = "referenciasOnu";
}

/** Lista SDN da OFAC (EUA). Não é obrigação legal no Brasil; serve à diligência reforçada de PLD. */
export class FonteSancoesOfac extends FonteListaSancoes {
  readonly tipo = "sancoes_ofac" as const;
  readonly nome = "Lista SDN da OFAC (Tesouro dos EUA)";
  protected readonly chaveReferencias = "referenciasOfac";
}

// ---------- Processos judiciais ----------

export interface ProcessoResumido {
  classe: string;
  polo: "ativo" | "passivo" | "outro";
  segmento: string;
  /** Em andamento (não arquivado/baixado). */
  ativo: boolean;
  valorCentavos: number;
}
export interface ClienteProcessos {
  readonly fornecedor: string;
  consultar(cpf: string): Promise<{ total: number; processos: ProcessoResumido[] }>;
}

export class FonteProcessosJudiciais extends FonteComCache<{ total: number; processos: ProcessoResumido[] }> {
  readonly tipo = "processos_judiciais" as const;
  readonly nome: string;
  protected readonly diasCache = 7;
  constructor(
    private readonly c: {
      repositorio: RepositorioRegistros;
      cliente: ClienteProcessos;
      dados: Dados;
      agora?: () => Date;
    },
  ) {
    super(c);
    this.nome = `Processos judiciais · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf);
  }
  protected resumir(r: { total: number; processos: ProcessoResumido[] }): Resumo {
    const passivo = r.processos.filter((p) => p.polo === "passivo");
    const ativosPassivo = passivo.filter((p) => p.ativo);
    const tem = (p: ProcessoResumido, re: RegExp) => re.test(normalizarNome(p.classe));
    const resumo: Resumo = {
      processosTotal: Math.max(r.total, r.processos.length),
      processosPoloPassivo: passivo.length,
      processosAtivos: r.processos.filter((p) => p.ativo).length,
      execucoesComoReu: ativosPassivo.filter((p) => tem(p, /EXECU|CUMPRIMENTO DE SENTENCA|MONITORIA/)).length,
      despejosComoReu: ativosPassivo.filter((p) => tem(p, /DESPEJO/)).length,
      valorPassivoAtivoCentavos: ativosPassivo.reduce((s, p) => s + p.valorCentavos, 0),
    };
    const segmentos = [...new Set(ativosPassivo.map((p) => p.segmento).filter(Boolean))].sort();
    if (segmentos.length) resumo.segmentosComoReu = segmentos.join(", ");
    return resumo;
  }
}

// ---------- Óbito ----------

export interface ClienteObito {
  readonly fornecedor: string;
  consultar(cpf: string): Promise<{ consta: boolean; ano: number | null }>;
}
export class FonteObito extends FonteComCache<{ consta: boolean; ano: number | null }> {
  readonly tipo = "obito" as const;
  readonly nome: string;
  protected readonly diasCache = 30;
  constructor(
    private readonly c: { repositorio: RepositorioRegistros; cliente: ClienteObito; dados: Dados; agora?: () => Date },
  ) {
    super(c);
    this.nome = `Óbito · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf);
  }
  protected resumir(r: { consta: boolean; ano: number | null }): Resumo {
    return r.ano ? { obitoConsta: r.consta, obitoAno: r.ano } : { obitoConsta: r.consta };
  }
}

// ---------- Certidões: trabalhista (CNDT) e estadual ----------

export interface ResultadoCertidao {
  /** A fonte respondeu com certidão (positiva ou negativa). */
  emitida: boolean;
  possuiDebito: boolean;
  quantidade: number;
  /** AAAA-MM-DD. */
  validade: string | null;
  numero: string | null;
}
export interface ClienteCertidao {
  readonly fornecedor: string;
  consultar(cpf: string, uf: string): Promise<ResultadoCertidao>;
}

export class FonteCertidaoTrabalhista extends FonteComCache<ResultadoCertidao> {
  readonly tipo = "certidao_trabalhista" as const;
  readonly nome: string;
  protected readonly diasCache = 15;
  constructor(
    private readonly c: {
      repositorio: RepositorioRegistros;
      cliente: ClienteCertidao;
      dados: Dados;
      agora?: () => Date;
    },
  ) {
    super(c);
    this.nome = `Débitos trabalhistas (CNDT/TST) · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf, "BR");
  }
  protected resumir(r: ResultadoCertidao): Resumo {
    const s: Resumo = {
      certidaoEmitida: r.emitida,
      debitoTrabalhista: r.possuiDebito,
      processosTrabalhistasDevedor: r.quantidade,
    };
    if (r.validade) s.certidaoValidaAte = r.validade;
    return s;
  }
}

export class FonteCndEstadual extends FonteComCache<ResultadoCertidao> {
  readonly tipo = "cnd_estadual" as const;
  readonly nome: string;
  protected readonly diasCache = 15;
  constructor(
    private readonly c: {
      repositorio: RepositorioRegistros;
      cliente: ClienteCertidao;
      uf: string;
      dados: Dados;
      agora?: () => Date;
    },
  ) {
    super(c);
    this.nome = `Débitos estaduais (CND ${c.uf}) · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf, this.c.uf);
  }
  protected resumir(r: ResultadoCertidao): Resumo {
    const s: Resumo = { certidaoEmitida: r.emitida, debitoEstadual: r.possuiDebito, ufCertidao: this.c.uf };
    if (r.validade) s.certidaoValidaAte = r.validade;
    return s;
  }
}

// ---------- Dívida ativa da União (PGFN) ----------

export interface ClienteDividaAtiva {
  readonly fornecedor: string;
  consultar(cpf: string): Promise<{ inscricoes: number; emCobranca: number; valorCentavos: number }>;
}
export class FonteDividaAtiva extends FonteComCache<{ inscricoes: number; emCobranca: number; valorCentavos: number }> {
  readonly tipo = "divida_ativa_uniao" as const;
  readonly nome: string;
  protected readonly diasCache = 7;
  constructor(
    private readonly c: {
      repositorio: RepositorioRegistros;
      cliente: ClienteDividaAtiva;
      dados: Dados;
      agora?: () => Date;
    },
  ) {
    super(c);
    this.nome = `Dívida ativa da União (PGFN) · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf);
  }
  protected resumir(r: { inscricoes: number; emCobranca: number; valorCentavos: number }): Resumo {
    return {
      dividaAtivaInscricoes: r.inscricoes,
      dividaAtivaEmCobranca: r.emCobranca,
      dividaAtivaValorCentavos: r.valorCentavos,
    };
  }
}

// ---------- Birô de crédito ----------

export interface ResultadoBiro {
  score: number | null;
  faixa: string | null;
  pendencias: number;
  valorPendenciasCentavos: number;
  /** Campos que só alguns produtos trazem (ex.: Boa Vista Acerta Positivo); null quando o produto não informa. */
  probabilidadeInadimplencia?: number | null;
  capacidadePagamento?: string | null;
  restricoes?: number | null;
  chequesSemFundo?: number | null;
  acoesCiveis?: number | null;
  rendaPresumidaFaixa?: string | null;
  notaCadastroPositivo?: string | null;
  /** Credores distintos nas pendências (só a contagem; nomes ficam no fornecedor). */
  credores?: number | null;
}
export interface ClienteBiro {
  readonly fornecedor: string;
  consultar(cpf: string): Promise<ResultadoBiro>;
}
export class FonteBiro extends FonteComCache<ResultadoBiro> {
  readonly tipo = "biro" as const;
  readonly nome: string;
  protected readonly diasCache = 15;
  constructor(
    private readonly c: { repositorio: RepositorioRegistros; cliente: ClienteBiro; dados: Dados; agora?: () => Date },
  ) {
    super(c);
    this.nome = `Birô de crédito · ${c.cliente.fornecedor}`;
  }
  protected chamar(cpf: string) {
    return this.c.cliente.consultar(cpf);
  }
  protected resumir(r: ResultadoBiro): Resumo {
    const s: Resumo = { pendenciasFinanceiras: r.pendencias, valorPendenciasCentavos: r.valorPendenciasCentavos };
    if (r.score !== null) s.score = r.score;
    if (r.faixa) s.faixaScore = r.faixa;
    const extras: [keyof ResultadoBiro, string][] = [
      ["probabilidadeInadimplencia", "probabilidadeInadimplencia"],
      ["capacidadePagamento", "capacidadePagamento"],
      ["restricoes", "restricoesBiro"],
      ["chequesSemFundo", "chequesSemFundo"],
      ["acoesCiveis", "acoesCiveis"],
      ["rendaPresumidaFaixa", "rendaPresumidaFaixa"],
      ["notaCadastroPositivo", "notaCadastroPositivo"],
      ["credores", "credores"],
    ];
    for (const [de, para] of extras) {
      const v = r[de];
      if (v !== null && v !== undefined && v !== "") s[para] = v as string | number;
    }
    s.fornecedor = this.c.cliente.fornecedor;
    return s;
  }
}

// ---------- Identidade (SERPRO Datavalid) ----------

export interface ClienteDatavalid {
  validar(e: { cpf: string; nome: string; nascimento: string | null; selfieBase64?: string }): Promise<{
    nomeConfere: boolean | null;
    nascimentoConfere: boolean | null;
    /** 0 a 1, quando houve validação de face. */
    similaridadeFace: number | null;
  }>;
}
export class FonteIdentidadeDatavalid implements FonteConsulta {
  readonly tipo = "identidade_datavalid" as const;
  readonly nome = "SERPRO Datavalid · conferência de identidade";
  constructor(private readonly c: { cliente: ClienteDatavalid; dados: Dados; agora?: () => Date }) {}
  async consultar(tenantId: string, pessoaId: string) {
    const { cpf, pessoa } = await cpfDoCadastro(this.c.dados, tenantId, pessoaId);
    const r = await this.c.cliente.validar({ cpf, nome: pessoa.nome, nascimento: pessoa.nascimento });
    const resumo: Resumo = {
      consultadoEm: (this.c.agora ?? (() => new Date()))().toISOString(),
      fonte: this.nome,
    };
    if (r.nomeConfere !== null) resumo.nomeConfereDatavalid = r.nomeConfere;
    if (r.nascimentoConfere !== null) resumo.nascimentoConfereDatavalid = r.nascimentoConfere;
    if (r.similaridadeFace !== null) resumo.similaridadeFace = Math.round(r.similaridadeFace * 1000) / 10;
    return { resumo };
  }
}
