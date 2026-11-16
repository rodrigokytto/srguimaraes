/**
 * Pessoa exposta politicamente (PEP) e sanções públicas como fonte da mesa de crédito.
 *
 * Base: API de dados do Portal da Transparência (CGU), cadastros públicos PEP, CEIS, CNEP e CEAF.
 * - Uso: diligência de PLD/FT exigida do corretor e da imobiliária (Lei 9.613/1998 e Resolução COFECI 1.336/2014)
 *   e análise de risco da operação. Só roda dentro de um dossiê, com consentimento `analise_credito` vigente.
 * - O CPF é conferido pelos dígitos antes da chamada. O resultado fica 7 dias em cache por pessoa.
 * - O resumo guarda só o que a mesa usa: se há registro, função/órgão do PEP, quantidade e tipo das sanções vigentes.
 *   Não guarda a lista completa nem o CPF.
 * O transporte HTTP (chave da API, prazo) fica no cliente injetado, montado na API.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteConsulta } from "./bancos.ts";
import { cpfValido, type DadosConsultaOficial } from "./serpro.ts";

export interface RegistroPep {
  funcao: string;
  orgao: string;
  /** AAAA-MM-DD. */
  inicioExercicio: string | null;
  fimExercicio: string | null;
  /** Fim do período de 5 anos em que a pessoa continua PEP depois de deixar a função. */
  fimCarencia: string | null;
}
export interface RegistroSancao {
  cadastro: "CEIS" | "CNEP" | "CEAF";
  tipo: string;
  orgao: string;
  inicio: string | null;
  fim: string | null;
}
export interface ClientePortalTransparencia {
  pep(cpf: string): Promise<RegistroPep[]>;
  sancoes(cpf: string): Promise<RegistroSancao[]>;
}

export class ErroPepSancoes extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroPepSancoes";
  }
}

const TIPO_CACHE = "pep_sancoes_cache";
const DIAS_CACHE = 7;

/** Vigente na data: sem fim, ou fim igual ou posterior ao dia. */
const vigente = (fim: string | null, dia: string) => !fim || fim >= dia;

export function resumirPepSancoes(pep: RegistroPep[], sancoes: RegistroSancao[], agora: Date) {
  const dia = agora.toISOString().slice(0, 10);
  const pepVigente = pep.filter((p) => vigente(p.fimCarencia ?? p.fimExercicio, dia));
  const sancoesVigentes = sancoes.filter((s) => vigente(s.fim, dia));
  const resumo: Record<string, string | number | boolean> = {
    pep: pepVigente.length > 0,
    sancoesVigentes: sancoesVigentes.length,
    sancoesHistoricas: sancoes.length - sancoesVigentes.length,
  };
  const p = pepVigente[0];
  if (p) {
    resumo.pepFuncao = p.funcao;
    resumo.pepOrgao = p.orgao;
    if (p.fimExercicio) resumo.pepFimExercicio = p.fimExercicio;
    if (p.fimCarencia) resumo.pepFimCarencia = p.fimCarencia;
  }
  if (sancoesVigentes.length)
    resumo.sancoesCadastros = [...new Set(sancoesVigentes.map((s) => `${s.cadastro}: ${s.tipo}`))].join("; ");
  return resumo;
}

export class FontePepSancoes implements FonteConsulta {
  readonly tipo = "pep_sancoes" as const;
  readonly nome = "Portal da Transparência (CGU) · PEP, CEIS, CNEP e CEAF";
  private readonly repo: RepositorioRegistros;
  private readonly cliente: ClientePortalTransparencia;
  private readonly dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
  private readonly agora: () => Date;
  constructor(c: {
    repositorio: RepositorioRegistros;
    cliente: ClientePortalTransparencia;
    dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
    agora?: () => Date;
  }) {
    this.repo = c.repositorio;
    this.cliente = c.cliente;
    this.dados = c.dados;
    this.agora = c.agora ?? (() => new Date());
  }

  async consultar(tenantId: string, pessoaId: string) {
    const p = await this.dados(tenantId, pessoaId);
    if (!p) throw new ErroPepSancoes("Pessoa não encontrada no Cliente 360.");
    if (p.tipo !== "PF" || !p.documento) throw new ErroPepSancoes("A pessoa não tem CPF no cadastro.");
    const cpf = p.documento.replace(/\D/g, "");
    if (!cpfValido(cpf)) throw new ErroPepSancoes("CPF do cadastro com dígitos inválidos: corrija antes de consultar.");
    const agora = this.agora();
    const cache = await this.repo.transacao(tenantId, (tx) =>
      tx.obter<{ em: string; pep: RegistroPep[]; sancoes: RegistroSancao[] }>(TIPO_CACHE, cpf),
    );
    let em: string, pep: RegistroPep[], sancoes: RegistroSancao[], doCache: boolean;
    if (cache && agora.getTime() - Date.parse(cache.em) < DIAS_CACHE * 864e5) {
      ({ em, pep, sancoes } = cache);
      doCache = true;
    } else {
      [pep, sancoes] = await Promise.all([this.cliente.pep(cpf), this.cliente.sancoes(cpf)]);
      em = agora.toISOString();
      doCache = false;
      await this.repo.transacao(tenantId, (tx) => tx.salvar(TIPO_CACHE, cpf, null, { em, pep, sancoes }));
    }
    return { resumo: { ...resumirPepSancoes(pep, sancoes, agora), consultadoEm: em, doCache, fonte: this.nome } };
  }
}
