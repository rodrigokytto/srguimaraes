/**
 * Folha de pagamento do ERP gravada por empresa e competência.
 *
 * - INSS progressivo e IRRF calculados pelas tabelas que a equipe cadastra, cada uma com vigência e fonte (ato
 *   normativo). Nenhuma alíquota fica escrita no código: sem tabela vigente na competência, a folha não é calculada.
 * - Comissões saem do razão: percentual do colaborador sobre as receitas pagas na competência nas categorias (e,
 *   se houver, no centro de custo) da regra dele.
 * - Gera os XML do eSocial S-1200 (remuneração) e S-1210 (pagamentos) e confere a estrutura (campos obrigatórios,
 *   CPF, CNPJ, período e valores). A transmissão depende do certificado A1 da empresa e da decisão de escopo; não é
 *   feita aqui e a resposta diz isso.
 * - CPF fica só no cadastro do colaborador (para o eSocial); listas e trilha mostram o CPF mascarado.
 */
import { randomUUID } from "node:crypto";
import { mascararCpf, validarCnpj, validarCpf } from "@plataforma/modulo-sdk";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { EVENTOS_ERP, type ServicoEventosErp } from "./erp-eventos.ts";
import {
  centavos,
  competencia,
  criarRotaErp,
  type DepsBaseErp,
  dataIso,
  ErroOperacaoErp,
  PERMISSOES_FOLHA,
} from "./erp-operacao-base.ts";
import type { LancamentoAutomatico, LancamentoErp } from "./erp-razao.ts";
import type { ServicoTrilhaErp } from "./erp-trilha.ts";

const T = { tabela: "erp_folha_tabela", colaborador: "erp_folha_colaborador", folha: "erp_folha_competencia" };

export interface FaixaInss {
  /** Limite superior da faixa (centavos); null só na última faixa, sem teto. */
  ateCentavos: number | null;
  aliquota: number;
}
export interface FaixaIrrf {
  ateCentavos: number | null;
  aliquota: number;
  deducaoCentavos: number;
}
export interface TabelaFolha {
  id: string;
  tipo: "inss" | "irrf";
  vigenciaInicio: string;
  vigenciaFim: string | null;
  fonte: string;
  faixasInss: FaixaInss[];
  faixasIrrf: FaixaIrrf[];
  deducaoDependenteCentavos: number;
  /** Desconto simplificado mensal opcional do IRRF (usa-se o maior entre ele e as deduções legais). */
  descontoSimplificadoCentavos: number | null;
  /** Redutor opcional do IRRF por faixa de rendimento (ex.: Lei 15.270/2025): constante − fator × rendimento. */
  redutor: { isencaoAteCentavos: number; faixaAteCentavos: number; constanteCentavos: number; fator: number } | null;
  cadastradoPor: string;
  cadastradoEm: string;
}

export interface Colaborador {
  id: string;
  nome: string;
  cpf: string;
  matricula: string;
  cargo: string;
  admissao: string;
  salarioBaseCentavos: number;
  dependentesIrrf: number;
  codCategoriaEsocial: number;
  comissao: { percentual: number; categorias: string[]; centroCustoId: string | null } | null;
  ativo: boolean;
}

export interface LinhaFolha {
  colaboradorId: string;
  nome: string;
  cpfMascarado: string;
  matricula: string;
  salarioBaseCentavos: number;
  comissaoCentavos: number;
  baseComissaoCentavos: number;
  brutoCentavos: number;
  inssCentavos: number;
  baseIrrfCentavos: number;
  irrfCentavos: number;
  liquidoCentavos: number;
}

export interface FolhaCompetencia {
  id: string;
  empresaId: string;
  competencia: string;
  cnpjEmpregador: string;
  dataPagamento: string;
  status: "calculada" | "fechada";
  tabelaInssId: string;
  tabelaIrrfId: string;
  linhas: LinhaFolha[];
  totais: { brutoCentavos: number; inssCentavos: number; irrfCentavos: number; liquidoCentavos: number };
  calculadaEm: string;
  calculadaPor: string;
  fechadaEm: string | null;
  fechadaPor: string | null;
  razaoLancado: boolean;
}

export interface DepsFolhaErp extends DepsBaseErp {
  lancamentosRazao?: (tenant: string, empresa: string) => Promise<LancamentoErp[]>;
  lancarRazao?: (tenant: string, empresa: string, l: LancamentoAutomatico) => Promise<unknown>;
}

/** INSS progressivo: cada faixa incide só sobre a parte do salário dentro dela; acima do teto não incide. */
export function calcularInss(baseCentavos: number, faixas: FaixaInss[]): number {
  let anterior = 0;
  let total = 0;
  for (const f of faixas) {
    const limite = f.ateCentavos ?? Number.POSITIVE_INFINITY;
    if (baseCentavos > anterior) total += (Math.min(baseCentavos, limite) - anterior) * f.aliquota;
    anterior = limite;
    if (baseCentavos <= limite) break;
  }
  return Math.round(total);
}

/** IRRF mensal: base × alíquota da faixa − parcela a deduzir, depois o redutor (se a tabela tiver). */
export function calcularIrrf(
  brutoCentavos: number,
  inssCentavos: number,
  dependentes: number,
  t: Pick<TabelaFolha, "faixasIrrf" | "deducaoDependenteCentavos" | "descontoSimplificadoCentavos" | "redutor">,
): { base: number; imposto: number } {
  const legais = inssCentavos + dependentes * t.deducaoDependenteCentavos;
  const deducao = Math.max(legais, t.descontoSimplificadoCentavos ?? 0);
  const base = Math.max(brutoCentavos - deducao, 0);
  const faixa = t.faixasIrrf.find((f) => f.ateCentavos === null || base <= f.ateCentavos) ?? t.faixasIrrf.at(-1);
  let imposto = faixa ? Math.max(Math.round(base * faixa.aliquota - faixa.deducaoCentavos), 0) : 0;
  const r = t.redutor;
  if (r && imposto > 0) {
    if (brutoCentavos <= r.isencaoAteCentavos) imposto = 0;
    else if (brutoCentavos <= r.faixaAteCentavos)
      imposto = Math.max(imposto - Math.max(Math.round(r.constanteCentavos - r.fator * brutoCentavos), 0), 0);
  }
  return { base, imposto };
}

const texto = (max: number) => z.string().trim().max(max);
const aliquota = z.number().min(0).max(1);
const tabelaEntrada = z
  .object({
    tipo: z.enum(["inss", "irrf"]),
    vigenciaInicio: dataIso,
    vigenciaFim: dataIso.optional(),
    fonte: texto(300).min(5),
    faixasInss: z
      .array(z.object({ ateCentavos: centavos.nullable(), aliquota }))
      .max(10)
      .default([]),
    faixasIrrf: z
      .array(z.object({ ateCentavos: centavos.nullable(), aliquota, deducaoCentavos: centavos }))
      .max(10)
      .default([]),
    deducaoDependenteCentavos: centavos.default(0),
    descontoSimplificadoCentavos: centavos.optional(),
    redutor: z
      .object({
        isencaoAteCentavos: centavos,
        faixaAteCentavos: centavos,
        constanteCentavos: centavos,
        fator: z.number().min(0).max(1),
      })
      .optional(),
  })
  .superRefine((t, ctx) => {
    const faixas = t.tipo === "inss" ? t.faixasInss : t.faixasIrrf;
    if (!faixas.length) ctx.addIssue({ code: "custom", message: "Informe as faixas da tabela." });
    const limites = faixas.map((f) => f.ateCentavos);
    for (let i = 1; i < limites.length; i++)
      if (limites[i - 1] === null || (limites[i] !== null && (limites[i] as number) <= (limites[i - 1] as number)))
        ctx.addIssue({
          code: "custom",
          message: "Faixas fora de ordem: cada limite precisa ser maior que o anterior.",
        });
    if (t.tipo === "irrf" && limites.at(-1) !== null)
      ctx.addIssue({ code: "custom", message: "A última faixa do IRRF não tem limite (ateCentavos nulo)." });
    if (t.vigenciaFim && t.vigenciaFim < t.vigenciaInicio)
      ctx.addIssue({ code: "custom", message: "Fim da vigência antes do início." });
  });

const colaboradorEntrada = z.object({
  nome: texto(160).min(2),
  cpf: texto(14).refine((v) => validarCpf(v.replace(/\D/g, "")), "CPF inválido."),
  matricula: texto(30).min(1),
  cargo: texto(80).min(2),
  admissao: dataIso,
  salarioBaseCentavos: centavos,
  dependentesIrrf: z.number().int().min(0).max(30).default(0),
  codCategoriaEsocial: z.number().int().min(100).max(999).default(101),
  comissao: z
    .object({
      percentual: z.number().min(0).max(100),
      categorias: z.array(texto(120).min(2)).min(1).max(20),
      centroCustoId: texto(80).optional(),
    })
    .optional(),
  ativo: z.boolean().default(true),
});

const folhaEntrada = z.object({
  competencia,
  cnpjEmpregador: texto(20).refine((v) => validarCnpj(v.replace(/\D/g, "")), "CNPJ do empregador inválido."),
  dataPagamento: dataIso,
});

const vigente = (tabelas: TabelaFolha[], tipo: TabelaFolha["tipo"], dia: string) =>
  tabelas
    .filter((t) => t.tipo === tipo && t.vigenciaInicio <= dia && (!t.vigenciaFim || t.vigenciaFim >= dia))
    .sort((a, b) => b.vigenciaInicio.localeCompare(a.vigenciaInicio))[0];

const reais = (c: number) => (c / 100).toFixed(2);
const xmlTexto = (v: string) => v.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class ServicoFolhaErp {
  private d: DepsFolhaErp;
  private agora: () => Date;
  private trilha: ServicoTrilhaErp;
  private eventos: ServicoEventosErp | null;
  constructor(d: DepsFolhaErp, trilha: ServicoTrilhaErp, eventos: ServicoEventosErp | null) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    this.trilha = trilha;
    this.eventos = eventos;
  }

  async salvarTabela(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = tabelaEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const t: TabelaFolha = {
        id: `tab-${randomUUID()}`,
        tipo: d.tipo,
        vigenciaInicio: d.vigenciaInicio,
        vigenciaFim: d.vigenciaFim ?? null,
        fonte: d.fonte,
        faixasInss: d.tipo === "inss" ? d.faixasInss : [],
        faixasIrrf: d.tipo === "irrf" ? d.faixasIrrf : [],
        deducaoDependenteCentavos: d.deducaoDependenteCentavos,
        descontoSimplificadoCentavos: d.descontoSimplificadoCentavos ?? null,
        redutor: d.redutor ?? null,
        cadastradoPor: autor,
        cadastradoEm: this.agora().toISOString(),
      };
      await tx.salvar(T.tabela, `${empresa}:${t.id}`, empresa, t);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "FOLHA",
        acao: "TABELA_CADASTRADA",
        entidade: "tabela_folha",
        entidadeId: t.id,
        resumo: { tipo: t.tipo, vigenciaInicio: t.vigenciaInicio, fonte: t.fonte.slice(0, 120) },
      });
      return t;
    });
  }

  async tabelas(tenant: string, empresa: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<TabelaFolha>(T.tabela, empresa));
    return l.sort((a, b) => a.tipo.localeCompare(b.tipo) || b.vigenciaInicio.localeCompare(a.vigenciaInicio));
  }

  async salvarColaborador(tenant: string, empresa: string, autor: string, corpo: unknown, id?: string) {
    const d = colaboradorEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const todos = await tx.listar<Colaborador>(T.colaborador, empresa);
      const cpf = d.cpf.replace(/\D/g, "");
      if (todos.some((c) => (c.cpf === cpf || c.matricula === d.matricula) && c.id !== id))
        throw new ErroOperacaoErp("Já existe colaborador com este CPF ou matrícula.", 409);
      if (id && !todos.some((c) => c.id === id)) throw new ErroOperacaoErp("Colaborador não encontrado.", 404);
      const c: Colaborador = {
        id: id ?? `col-${randomUUID()}`,
        nome: d.nome,
        cpf,
        matricula: d.matricula,
        cargo: d.cargo,
        admissao: d.admissao,
        salarioBaseCentavos: d.salarioBaseCentavos,
        dependentesIrrf: d.dependentesIrrf,
        codCategoriaEsocial: d.codCategoriaEsocial,
        comissao: d.comissao
          ? {
              percentual: d.comissao.percentual,
              categorias: d.comissao.categorias,
              centroCustoId: d.comissao.centroCustoId ?? null,
            }
          : null,
        ativo: d.ativo,
      };
      await tx.salvar(T.colaborador, `${empresa}:${c.id}`, empresa, c);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "FOLHA",
        acao: id ? "COLABORADOR_ALTERADO" : "COLABORADOR_CADASTRADO",
        entidade: "colaborador",
        entidadeId: c.id,
        resumo: { matricula: c.matricula, salarioBaseCentavos: c.salarioBaseCentavos },
      });
      return this.publico(c);
    });
  }

  private publico(c: Colaborador) {
    const { cpf, ...resto } = c;
    return { ...resto, cpfMascarado: mascararCpf(cpf) };
  }

  async colaboradores(tenant: string, empresa: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<Colaborador>(T.colaborador, empresa));
    return l.sort((a, b) => a.matricula.localeCompare(b.matricula)).map((c) => this.publico(c));
  }

  /** Base da comissão: receitas pagas na competência, nas categorias (e centro de custo) da regra. */
  private baseComissao(lancamentos: LancamentoErp[], comp: string, regra: NonNullable<Colaborador["comissao"]>) {
    return lancamentos
      .filter(
        (l) =>
          l.tipo === "receita" &&
          l.status === "pago" &&
          (l.dataPagamento ?? "").slice(0, 7) === comp &&
          regra.categorias.includes(l.categoria),
      )
      .reduce((s, l) => {
        const valor = regra.centroCustoId
          ? l.rateios.filter((r) => r.centroCustoId === regra.centroCustoId).reduce((x, r) => x + r.valor, 0)
          : l.valor;
        return s + Math.round(valor * 100);
      }, 0);
  }

  async calcular(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = folhaEntrada.parse(corpo);
    const dia = `${d.competencia}-01`;
    const lancamentos = this.d.lancamentosRazao ? await this.d.lancamentosRazao(tenant, empresa) : null;
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const id = `${empresa}:${d.competencia}`;
      const existente = await tx.obter<FolhaCompetencia>(T.folha, id, empresa);
      if (existente?.status === "fechada") throw new ErroOperacaoErp("Folha da competência já fechada.", 409);
      const tabelas = await tx.listar<TabelaFolha>(T.tabela, empresa);
      const inss = vigente(tabelas, "inss", dia);
      const irrf = vigente(tabelas, "irrf", dia);
      if (!inss || !irrf)
        throw new ErroOperacaoErp(
          `Tabela ${!inss ? "do INSS" : "do IRRF"} vigente em ${d.competencia} não cadastrada: cadastre com a fonte antes de calcular.`,
          409,
        );
      const colaboradores = (await tx.listar<Colaborador>(T.colaborador, empresa)).filter(
        (c) => c.ativo && c.admissao <= `${d.competencia}-31`,
      );
      if (colaboradores.some((c) => c.comissao) && !lancamentos)
        throw new ErroOperacaoErp("Razão indisponível: as comissões não podem ser calculadas.", 503);
      const linhas: LinhaFolha[] = colaboradores
        .sort((a, b) => a.matricula.localeCompare(b.matricula))
        .map((c) => {
          const base = c.comissao && lancamentos ? this.baseComissao(lancamentos, d.competencia, c.comissao) : 0;
          const comissao = c.comissao ? Math.round((base * c.comissao.percentual) / 100) : 0;
          const bruto = c.salarioBaseCentavos + comissao;
          const vInss = calcularInss(bruto, inss.faixasInss);
          const ir = calcularIrrf(bruto, vInss, c.dependentesIrrf, irrf);
          return {
            colaboradorId: c.id,
            nome: c.nome,
            cpfMascarado: mascararCpf(c.cpf),
            matricula: c.matricula,
            salarioBaseCentavos: c.salarioBaseCentavos,
            comissaoCentavos: comissao,
            baseComissaoCentavos: base,
            brutoCentavos: bruto,
            inssCentavos: vInss,
            baseIrrfCentavos: ir.base,
            irrfCentavos: ir.imposto,
            liquidoCentavos: bruto - vInss - ir.imposto,
          };
        });
      const soma = (k: keyof LinhaFolha) => linhas.reduce((s, l) => s + (l[k] as number), 0);
      const f: FolhaCompetencia = {
        id,
        empresaId: empresa,
        competencia: d.competencia,
        cnpjEmpregador: d.cnpjEmpregador.replace(/\D/g, ""),
        dataPagamento: d.dataPagamento,
        status: "calculada",
        tabelaInssId: inss.id,
        tabelaIrrfId: irrf.id,
        linhas,
        totais: {
          brutoCentavos: soma("brutoCentavos"),
          inssCentavos: soma("inssCentavos"),
          irrfCentavos: soma("irrfCentavos"),
          liquidoCentavos: soma("liquidoCentavos"),
        },
        calculadaEm: this.agora().toISOString(),
        calculadaPor: autor,
        fechadaEm: null,
        fechadaPor: null,
        razaoLancado: false,
      };
      await tx.salvar(T.folha, id, empresa, f);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "FOLHA",
        acao: "FOLHA_CALCULADA",
        entidade: "folha",
        entidadeId: d.competencia,
        resumo: {
          colaboradores: linhas.length,
          brutoCentavos: f.totais.brutoCentavos,
          tabelaInss: inss.id,
          tabelaIrrf: irrf.id,
        },
      });
      return { ...f, tabelas: { inss: { id: inss.id, fonte: inss.fonte }, irrf: { id: irrf.id, fonte: irrf.fonte } } };
    });
  }

  async obter(tenant: string, empresa: string, comp: string) {
    const f = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<FolhaCompetencia>(T.folha, `${empresa}:${comp}`, empresa),
    );
    if (!f) throw new ErroOperacaoErp("Folha da competência não calculada.", 404);
    return f;
  }

  async listar(tenant: string, empresa: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<FolhaCompetencia>(T.folha, empresa));
    return l
      .sort((a, b) => b.competencia.localeCompare(a.competencia))
      .map(({ linhas, ...resumo }) => ({ ...resumo, colaboradores: linhas.length }));
  }

  /**
   * Fecha a competência. O título no razão é lançado antes (chave `folha:<comp>`, idempotente): se o razão falhar,
   * a folha continua calculada e o fechamento pode ser repetido; nunca fica fechada sem o lançamento.
   */
  async fechar(tenant: string, empresa: string, autor: string, comp: string) {
    const calculada = await this.obter(tenant, empresa, comp);
    if (calculada.status === "fechada") throw new ErroOperacaoErp("Folha já fechada.", 409);
    let razaoLancado = false;
    if (this.d.lancarRazao && calculada.totais.brutoCentavos > 0) {
      try {
        await this.d.lancarRazao(tenant, empresa, {
          chave: `folha:${comp}`,
          tipo: "despesa",
          categoria: "Salários e encargos",
          descricao: `Folha ${comp} (${calculada.linhas.length} colaboradores)`,
          valor: calculada.totais.brutoCentavos / 100,
          vencimento: calculada.dataPagamento,
          competencia: `${comp}-01`,
          status: "pendente",
          origem: "folha",
          origemId: comp,
        });
      } catch {
        throw new ErroOperacaoErp("Razão indisponível: a folha não foi fechada. Tente de novo.", 503);
      }
      razaoLancado = true;
    }
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const f = await tx.obter<FolhaCompetencia>(T.folha, `${empresa}:${comp}`, empresa);
      if (!f) throw new ErroOperacaoErp("Folha da competência não calculada.", 404);
      if (f.status === "fechada") throw new ErroOperacaoErp("Folha já fechada.", 409);
      if (f.totais.brutoCentavos !== calculada.totais.brutoCentavos)
        throw new ErroOperacaoErp("A folha foi recalculada durante o fechamento: feche de novo.", 409);
      f.status = "fechada";
      f.fechadaEm = this.agora().toISOString();
      f.fechadaPor = autor;
      f.razaoLancado = razaoLancado;
      await tx.salvar(T.folha, f.id, empresa, f);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "FOLHA",
        acao: "FOLHA_FECHADA",
        entidade: "folha",
        entidadeId: comp,
        resumo: { brutoCentavos: f.totais.brutoCentavos, liquidoCentavos: f.totais.liquidoCentavos },
      });
      const eventoId = this.eventos
        ? await this.eventos.gravarNaTransacao(tx, empresa, EVENTOS_ERP.folhaFechada, {
            competencia: comp,
            colaboradores: f.linhas.length,
            brutoCentavos: f.totais.brutoCentavos,
          })
        : null;
      return { f, eventoId };
    });
    if (r.eventoId) await this.eventos?.encaminhar(tenant, empresa, [r.eventoId]);
    return r.f;
  }

  /** XML S-1200 e S-1210 por trabalhador, com conferência de estrutura. Não transmite. */
  async esocial(tenant: string, empresa: string, comp: string) {
    const { f, colaboradores } = await this.d.repositorio.transacao(tenant, async (tx) => ({
      f: await tx.obter<FolhaCompetencia>(T.folha, `${empresa}:${comp}`, empresa),
      colaboradores: await tx.listar<Colaborador>(T.colaborador, empresa),
    }));
    if (!f) throw new ErroOperacaoErp("Folha da competência não calculada.", 404);
    if (f.status !== "fechada") throw new ErroOperacaoErp("Feche a folha antes de gerar o eSocial.", 409);
    const raiz = f.cnpjEmpregador.slice(0, 8);
    const carimbo = this.agora().toISOString().replace(/\D/g, "").slice(0, 14);
    const erros: string[] = [];
    const eventos: Array<{ evento: "S-1200" | "S-1210"; matricula: string; id: string; xml: string }> = [];
    let seq = 0;
    const idEvento = () => `ID1${f.cnpjEmpregador.padEnd(14, "0")}${carimbo}${String(++seq).padStart(5, "0")}`;
    const ideEmpregador = `<ideEmpregador><tpInsc>1</tpInsc><nrInsc>${raiz}</nrInsc></ideEmpregador>`;
    for (const l of f.linhas) {
      const c = colaboradores.find((x) => x.id === l.colaboradorId);
      if (!c) {
        erros.push(`Matrícula ${l.matricula}: colaborador não encontrado.`);
        continue;
      }
      if (!validarCpf(c.cpf)) erros.push(`Matrícula ${l.matricula}: CPF inválido.`);
      const ideDmDev = `${comp.replace("-", "")}${l.matricula}`.slice(0, 30);
      const rubricas = [
        ["1000", l.salarioBaseCentavos],
        ["1010", l.comissaoCentavos],
        ["9201", l.inssCentavos],
        ["9203", l.irrfCentavos],
      ]
        .filter(([, v]) => (v as number) > 0)
        .map(
          ([cod, v]) =>
            `<itensRemun><codRubr>${cod}</codRubr><ideTabRubr>TAB01</ideTabRubr><vrRubr>${reais(v as number)}</vrRubr></itensRemun>`,
        )
        .join("");
      const id1200 = idEvento();
      eventos.push({
        evento: "S-1200",
        matricula: l.matricula,
        id: id1200,
        xml:
          `<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_03_00"><evtRemun Id="${id1200}">` +
          `<ideEvento><indRetif>1</indRetif><indApuracao>1</indApuracao><perApur>${comp}</perApur><tpAmb>2</tpAmb><procEmi>1</procEmi><verProc>plataforma-erp</verProc></ideEvento>` +
          `${ideEmpregador}<ideTrabalhador><cpfTrab>${c.cpf}</cpfTrab></ideTrabalhador>` +
          `<dmDev><ideDmDev>${xmlTexto(ideDmDev)}</ideDmDev><codCateg>${c.codCategoriaEsocial}</codCateg><infoPerApur><ideEstabLot><tpInsc>1</tpInsc><nrInsc>${f.cnpjEmpregador}</nrInsc><codLotacao>LOT01</codLotacao>` +
          `<remunPerApur><matricula>${xmlTexto(c.matricula)}</matricula>${rubricas}</remunPerApur></ideEstabLot></infoPerApur></dmDev>` +
          "</evtRemun></eSocial>",
      });
      const id1210 = idEvento();
      eventos.push({
        evento: "S-1210",
        matricula: l.matricula,
        id: id1210,
        xml:
          `<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00"><evtPgtos Id="${id1210}">` +
          `<ideEvento><indRetif>1</indRetif><perApur>${comp}</perApur><tpAmb>2</tpAmb><procEmi>1</procEmi><verProc>plataforma-erp</verProc></ideEvento>` +
          `${ideEmpregador}<ideBenef><cpfBenef>${c.cpf}</cpfBenef><infoPgto><dtPgto>${f.dataPagamento}</dtPgto><tpPgto>1</tpPgto><perRef>${comp}</perRef><ideDmDev>${xmlTexto(ideDmDev)}</ideDmDev><vrLiq>${reais(l.liquidoCentavos)}</vrLiq></infoPgto></ideBenef>` +
          "</evtPgtos></eSocial>",
      });
    }
    erros.push(
      ...eventos.flatMap((e) =>
        conferirEstruturaEsocial(e.evento, e.xml).map((m) => `${e.evento} ${e.matricula}: ${m}`),
      ),
    );
    return {
      competencia: comp,
      eventos,
      validacao: {
        estruturaOk: erros.length === 0,
        erros,
        observacao: "Estrutura e campos obrigatórios conferidos. A validação no XSD oficial é feita na transmissão.",
      },
      transmissao: {
        realizada: false,
        situacao: "depende do certificado A1 e da decisão de escopo",
      },
    };
  }
}

/** Conferência de estrutura dos eventos gerados: tags obrigatórias, formatos de período, CPF, CNPJ e valores. */
export function conferirEstruturaEsocial(evento: "S-1200" | "S-1210", xml: string): string[] {
  const erros: string[] = [];
  const obrigatorias =
    evento === "S-1200"
      ? [
          "evtRemun",
          "ideEvento",
          "perApur",
          "tpAmb",
          "ideEmpregador",
          "nrInsc",
          "cpfTrab",
          "dmDev",
          "ideDmDev",
          "codCateg",
        ]
      : ["evtPgtos", "ideEvento", "perApur", "ideEmpregador", "ideBenef", "cpfBenef", "infoPgto", "dtPgto", "vrLiq"];
  for (const tag of obrigatorias) if (!xml.includes(`<${tag}`)) erros.push(`falta <${tag}>.`);
  const valor = (tag: string) => xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? "";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(valor("perApur"))) erros.push("perApur fora do formato AAAA-MM.");
  if (!/^\d{8}$/.test(valor("nrInsc"))) erros.push("nrInsc do empregador deve ser a raiz do CNPJ (8 dígitos).");
  const cpf = valor(evento === "S-1200" ? "cpfTrab" : "cpfBenef");
  if (!/^\d{11}$/.test(cpf)) erros.push("CPF com 11 dígitos obrigatório.");
  if (!/Id="ID1\d{33}"/.test(xml)) erros.push("Id do evento fora do padrão ID1 + 33 dígitos.");
  for (const m of xml.matchAll(/<(vrRubr|vrLiq)>([^<]*)</g))
    if (!/^\d+\.\d{2}$/.test(m[2] ?? "")) erros.push(`${m[1]} com valor fora do formato.`);
  return erros;
}

export async function registrarFolhaErp(
  app: FastifyInstance,
  deps: DepsFolhaErp,
  trilha: ServicoTrilhaErp,
  eventos: ServicoEventosErp | null,
) {
  const servico = new ServicoFolhaErp(deps, trilha, eventos);
  const rota = criarRotaErp(deps, PERMISSOES_FOLHA);
  const P = "/api/admin/erp/folha";
  const comp = (req: { params: unknown }) => {
    const c = String((req.params as { competencia: string }).competencia);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(c)) throw new ErroOperacaoErp("Competência no formato AAAA-MM.");
    return c;
  };
  app.get(
    `${P}/tabelas`,
    rota(false, async (c) => ({ ok: true, tabelas: await servico.tabelas(c.tenant, c.empresa) })),
  );
  app.post(
    `${P}/tabelas`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, tabela: await servico.salvarTabela(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.get(
    `${P}/colaboradores`,
    rota(false, async (c) => ({ ok: true, colaboradores: await servico.colaboradores(c.tenant, c.empresa) })),
  );
  app.post(
    `${P}/colaboradores`,
    rota(true, async (c, req, reply) =>
      reply
        .code(201)
        .send({ ok: true, colaborador: await servico.salvarColaborador(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.put(
    `${P}/colaboradores/:id`,
    rota(true, async (c, req) => ({
      ok: true,
      colaborador: await servico.salvarColaborador(
        c.tenant,
        c.empresa,
        c.autor,
        req.body,
        String((req.params as { id: string }).id),
      ),
    })),
  );
  app.get(
    `${P}/competencias`,
    rota(false, async (c) => ({ ok: true, folhas: await servico.listar(c.tenant, c.empresa) })),
  );
  app.post(
    `${P}/competencias`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, folha: await servico.calcular(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.get(
    `${P}/competencias/:competencia`,
    rota(false, async (c, req) => ({ ok: true, folha: await servico.obter(c.tenant, c.empresa, comp(req)) })),
  );
  app.post(
    `${P}/competencias/:competencia/fechar`,
    rota(true, async (c, req) => ({ ok: true, folha: await servico.fechar(c.tenant, c.empresa, c.autor, comp(req)) })),
  );
  app.get(
    `${P}/competencias/:competencia/esocial`,
    rota(false, async (c, req) => ({ ok: true, ...(await servico.esocial(c.tenant, c.empresa, comp(req))) })),
  );
  return servico;
}
