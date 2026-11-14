/**
 * Situação cadastral do CPF na Receita Federal pela API Consulta CPF do SERPRO, como fonte da mesa de crédito.
 *
 * - Só roda dentro de um dossiê, com consentimento `analise_credito` vigente (regra de `ServicoCredito.consultar`).
 * - O CPF é conferido pelos dígitos antes da chamada: CPF inválido não gasta consulta paga.
 * - Resultado guardado por 30 dias por pessoa (cache): reabrir o dossiê não paga de novo.
 * - Limite mensal de consultas pagas (`limiteMensal`): passou do limite, a fonte recusa e a equipe é avisada na tela.
 * - O resumo guarda situação, conferência de nome e nascimento e o nome como está na Receita; nunca o token.
 * O transporte HTTP (token OAuth2, versão da API, modo demonstração) fica no cliente injetado, montado na API.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteConsulta } from "./bancos.ts";

export interface RespostaSerproCpf {
  /** CPF só com dígitos. */
  ni: string;
  nome: string;
  situacao: { codigo: string; descricao: string };
  /** AAAA-MM-DD, quando a API informa. */
  nascimento: string | null;
  /** Ano de óbito (versões anteriores à v3 da API). */
  anoObito?: string | null;
}
export interface ClienteSerproCpf {
  /** "demonstracao" usa a base de testes do SERPRO (CPFs fictícios); "producao" é cobrada. */
  readonly modo: "demonstracao" | "producao";
  consultar(cpf: string, nascimento: string | null): Promise<RespostaSerproCpf | null>;
}
export interface DadosConsultaOficial {
  tipo: "PF" | "PJ";
  nome: string;
  documento: string | null;
  nascimento: string | null;
}

export class ErroSerpro extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroSerpro";
  }
}

/** Dígitos verificadores do CPF (módulo 11). */
export function cpfValido(cpf: string) {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toUpperCase()
    .replace(/[^A-Z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** Nomes conferem quando são iguais sem acento, ou quando o primeiro e o último nome batem (abreviações do meio). */
export function nomesConferem(a: string, b: string) {
  const x = normalizar(a).split(" "),
    y = normalizar(b).split(" ");
  if (x.join(" ") === y.join(" ")) return true;
  return x.length > 1 && y.length > 1 && x[0] === y[0] && x.at(-1) === y.at(-1);
}

const TIPO_CACHE = "serpro_cpf_cache";
const TIPO_USO = "serpro_cpf_uso";
const DIAS_CACHE = 30;

export class FonteSerproCpf implements FonteConsulta {
  readonly tipo = "cadastro_receita" as const;
  readonly nome: string;
  private readonly repo: RepositorioRegistros;
  private readonly cliente: ClienteSerproCpf;
  private readonly dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
  private readonly limiteMensal: number;
  private readonly agora: () => Date;
  constructor(c: {
    repositorio: RepositorioRegistros;
    cliente: ClienteSerproCpf;
    dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
    limiteMensal?: number;
    agora?: () => Date;
  }) {
    this.repo = c.repositorio;
    this.cliente = c.cliente;
    this.dados = c.dados;
    this.limiteMensal = c.limiteMensal ?? 500;
    this.agora = c.agora ?? (() => new Date());
    this.nome =
      c.cliente.modo === "producao"
        ? "SERPRO · Consulta CPF (Receita Federal)"
        : "SERPRO · demonstração (CPFs de teste)";
  }

  async consultar(tenantId: string, pessoaId: string) {
    const p = await this.dados(tenantId, pessoaId);
    if (!p) throw new ErroSerpro("Pessoa não encontrada no Cliente 360.");
    if (p.tipo !== "PF" || !p.documento) throw new ErroSerpro("A pessoa não tem CPF no cadastro.");
    const cpf = p.documento.replace(/\D/g, "");
    if (!cpfValido(cpf)) throw new ErroSerpro("CPF do cadastro com dígitos inválidos: corrija antes de consultar.");
    const agora = this.agora();
    const chave = `${this.cliente.modo}:${cpf}`;
    const mes = agora.toISOString().slice(0, 7);

    const resposta = await this.repo.transacao(tenantId, async (tx) => {
      const cache = await tx.obter<{ em: string; r: RespostaSerproCpf | null }>(TIPO_CACHE, chave);
      if (cache && agora.getTime() - Date.parse(cache.em) < DIAS_CACHE * 864e5) return { ...cache, doCache: true };
      const uso = (await tx.obter<{ consultas: number }>(TIPO_USO, mes))?.consultas ?? 0;
      if (this.cliente.modo === "producao" && uso >= this.limiteMensal)
        throw new ErroSerpro(`Limite mensal de ${this.limiteMensal} consultas pagas ao SERPRO atingido.`);
      return null;
    });
    let r: RespostaSerproCpf | null, em: string, doCache: boolean;
    if (resposta) ({ r, em, doCache } = resposta);
    else {
      r = await this.cliente.consultar(cpf, p.nascimento);
      em = agora.toISOString();
      doCache = false;
      await this.repo.transacao(tenantId, async (tx) => {
        await tx.salvar(TIPO_CACHE, chave, null, { em, r });
        const uso = (await tx.obter<{ consultas: number }>(TIPO_USO, mes))?.consultas ?? 0;
        await tx.salvar(TIPO_USO, mes, null, { consultas: uso + 1, modo: this.cliente.modo });
      });
    }
    if (!r)
      return {
        resumo: {
          encontrado: false,
          situacao: "CPF não encontrado na Receita",
          consultadoEm: em,
          doCache,
          fonte: this.nome,
        },
      };
    const resumo: Record<string, string | number | boolean> = {
      encontrado: true,
      situacao: r.situacao.descricao,
      situacaoCodigo: r.situacao.codigo,
      regular: r.situacao.codigo === "0",
      nomeNaReceita: r.nome,
      nomeConfere: nomesConferem(r.nome, p.nome),
      consultadoEm: em,
      doCache,
      fonte: this.nome,
    };
    if (r.nascimento && p.nascimento) resumo.nascimentoConfere = r.nascimento === p.nascimento;
    if (r.anoObito) resumo.anoObito = r.anoObito;
    return { resumo };
  }

  /** Consultas pagas no mês, para a tela de custos. */
  async usoNoMes(tenantId: string, mes = this.agora().toISOString().slice(0, 7)) {
    const u = await this.repo.transacao(tenantId, (tx) => tx.obter<{ consultas: number }>(TIPO_USO, mes));
    return { mes, consultas: u?.consultas ?? 0, limite: this.limiteMensal, modo: this.cliente.modo };
  }
}
