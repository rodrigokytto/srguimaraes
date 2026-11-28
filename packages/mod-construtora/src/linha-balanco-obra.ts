import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { type AtividadeRitmica, calcularLinhaBalanco, type ResultadoLinhaBalanco } from "./linha-balanco.ts";
import { normalizarTenantUuid } from "./repositorio-helper.ts";
import type { Medicao, Obra, Orcamento, Unidade } from "./tipos.ts";

/**
 * Linha de balanço gravada por obra (schema "construtora", por empresa).
 * - Configuração: unidades (as da obra em Vendas ou unidades/pavimentos informados), atividades com ritmo
 *   planejado e as etapas do orçamento que medem cada atividade.
 * - Avanço: registro por unidade e atividade (quando a equipe lança) ou, na falta dele, o acumulado das
 *   medições aprovadas nas etapas ligadas (rateado em sequência pelas unidades, e a origem diz isso).
 * - Ritmo real, desvio e término projetado saem só desses dados gravados; sem dado, "sem avanço".
 */

export const TIPOS_LOB = {
  configuracao: "lob_configuracao",
  avanco: "lob_avanco",
  snapshot: "lob_obra",
} as const;

export class ErroLinhaBalanco extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.name = "ErroLinhaBalanco";
    this.status = status;
  }
}

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (AAAA-MM-DD).");
const idCurto = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_.-]{1,60}$/, "Identificador: até 60 letras, números, ponto, hífen ou sublinhado.");

export const atividadeLobEntrada = z
  .object({
    id: idCurto,
    nome: texto(2, 120),
    cor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .default("#2563eb"),
    etapaIds: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
    duracaoDiasPorUnidade: z.number().positive().max(365),
    tamanhoEquipe: z.number().int().positive().max(500),
    ritmoPlanejadoUnidadesPorSemana: z.number().positive().max(100),
    bufferDias: z.number().nonnegative().max(60).default(1),
    predecessoraId: idCurto.optional(),
  })
  .strict();

export const configuracaoLobEntrada = z
  .object({
    dataInicio: dataIso,
    /** Vazio ou ausente: usa as unidades da obra cadastradas em Vendas. */
    unidades: z
      .array(
        z
          .object({
            id: idCurto,
            nome: texto(1, 60),
            sequencia: z.number().int().positive().max(100_000),
            setorOuQuadra: texto(1, 60).optional(),
          })
          .strict(),
      )
      .max(2000)
      .optional(),
    atividades: z.array(atividadeLobEntrada).min(1).max(40),
  })
  .strict();

export const avancoLobEntrada = z
  .object({
    atividadeId: idCurto,
    unidadeId: idCurto,
    percentual: z.number().min(0).max(100),
    data: dataIso,
  })
  .strict();

export type ConfiguracaoLob = z.output<typeof configuracaoLobEntrada> & { obraId: string; autor: string; em: string };

interface AvancoUnidade {
  obraId: string;
  atividadeId: string;
  unidadeId: string;
  percentual: number;
  inicio: string;
  data: string;
  autor: string;
}

export interface AcompanhamentoAtividade {
  atividadeId: string;
  nome: string;
  origem: "registro_unidade" | "medicao_rateada_em_sequencia" | "sem_avanco";
  percentual: number;
  unidadesConcluidas: number;
  unidadesEquivalentes: number;
  ritmoPlanejado: number;
  ritmoReal: number | null;
  desvioRitmoPercentual: number | null;
  periodo: { inicio: string; fim: string } | null;
  terminoPlanejado: string;
  terminoProjetado: string | null;
}

export interface LinhaBalancoObra {
  obraId: string;
  obraCodigo: string;
  nomeObra: string;
  origemUnidades: "vendas" | "configuracao";
  resultado: ResultadoLinhaBalanco;
  acompanhamento: AcompanhamentoAtividade[];
  base: { medicoesAprovadas: number; registrosUnidade: number };
  geradaEm: string;
  autor: string;
}

type Tx = TransacaoRegistros;
const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;
const dias = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);
const somarDias = (d: string, n: number) =>
  new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export class ServicoLinhaBalancoObra {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  private tx<T>(tenant: string, fn: (tx: Tx) => Promise<T>) {
    return this.repo.transacao(normalizarTenantUuid(tenant), fn);
  }

  private async obra(tx: Tx, empresa: string, obraId: string) {
    const o = await tx.obter<Obra>("obra", obraId);
    if (!o || o.empresaId !== empresa) throw new ErroLinhaBalanco("Obra não encontrada.", 404);
    return o;
  }

  private async orcamentoAprovado(tx: Tx, empresa: string, obraId: string) {
    return (
      (await tx.listar<Orcamento>("orcamento", empresa)).find((o) => o.obraId === obraId && o.status === "aprovado") ??
      null
    );
  }

  private async unidadesDaObra(tx: Tx, empresa: string, obraId: string) {
    return (await tx.listar<Unidade>("unidade", empresa))
      .filter((u) => u.obraId === obraId)
      .sort((a, b) => a.codigo.localeCompare(b.codigo, "pt-BR", { numeric: true }));
  }

  /** Configuração, LOB gravada e o que a tela precisa para configurar (etapas do orçamento aprovado, unidades). */
  async obter(tenant: string, empresa: string, obraId: string) {
    return this.tx(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const orc = await this.orcamentoAprovado(tx, empresa, obra.id);
      return {
        configuracao: await tx.obter<ConfiguracaoLob>(TIPOS_LOB.configuracao, obra.id, empresa),
        linhaBalanco: await tx.obter<LinhaBalancoObra>(TIPOS_LOB.snapshot, obra.id, empresa),
        etapasOrcamento: orc?.etapas.map((e) => ({ id: e.id, nome: e.nome })) ?? [],
        unidadesObra: (await this.unidadesDaObra(tx, empresa, obra.id)).length,
      };
    });
  }

  async configurar(tenant: string, empresa: string, autor: string, obraId: string, dados: unknown) {
    const d = configuracaoLobEntrada.parse(dados);
    const ids = new Set<string>();
    for (const a of d.atividades) {
      if (ids.has(a.id)) throw new ErroLinhaBalanco(`Atividade repetida: ${a.id}.`);
      if (a.predecessoraId && !ids.has(a.predecessoraId))
        throw new ErroLinhaBalanco(`A predecessora de ${a.nome} precisa vir antes na lista.`);
      ids.add(a.id);
    }
    if (d.unidades && new Set(d.unidades.map((u) => u.id)).size !== d.unidades.length)
      throw new ErroLinhaBalanco("Unidade repetida.");
    return this.tx(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const etapas = new Set((await this.orcamentoAprovado(tx, empresa, obra.id))?.etapas.map((e) => e.id) ?? []);
      for (const a of d.atividades)
        for (const e of a.etapaIds)
          if (!etapas.has(e)) throw new ErroLinhaBalanco(`A etapa ${e} não está no orçamento aprovado da obra.`);
      const config: ConfiguracaoLob = { ...d, obraId: obra.id, autor, em: this.agora().toISOString() };
      await tx.salvar(TIPOS_LOB.configuracao, obra.id, empresa, config);
      return this.calcularEGravar(tx, empresa, autor, obra, config);
    });
  }

  async registrarAvanco(tenant: string, empresa: string, autor: string, obraId: string, dados: unknown) {
    const d = avancoLobEntrada.parse(dados);
    return this.tx(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const config = await tx.obter<ConfiguracaoLob>(TIPOS_LOB.configuracao, obra.id, empresa);
      if (!config) throw new ErroLinhaBalanco("Configure a linha de balanço da obra antes de lançar avanço.");
      if (!config.atividades.some((a) => a.id === d.atividadeId))
        throw new ErroLinhaBalanco("Atividade não configurada.");
      const unidades = await this.unidadesConfiguradas(tx, empresa, obra.id, config);
      if (!unidades.lista.some((u) => u.id === d.unidadeId)) throw new ErroLinhaBalanco("Unidade não pertence à obra.");
      const id = `${obra.id}:${d.atividadeId}:${d.unidadeId}`;
      const anterior = await tx.obter<AvancoUnidade>(TIPOS_LOB.avanco, id, empresa);
      const registro: AvancoUnidade = {
        obraId: obra.id,
        atividadeId: d.atividadeId,
        unidadeId: d.unidadeId,
        percentual: d.percentual,
        inicio: anterior?.inicio ?? d.data,
        data: d.data,
        autor,
      };
      await tx.salvar(TIPOS_LOB.avanco, id, empresa, registro);
      return this.calcularEGravar(tx, empresa, autor, obra, config);
    });
  }

  async recalcular(tenant: string, empresa: string, autor: string, obraId: string) {
    return this.tx(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const config = await tx.obter<ConfiguracaoLob>(TIPOS_LOB.configuracao, obra.id, empresa);
      if (!config) throw new ErroLinhaBalanco("Configure a linha de balanço da obra primeiro.");
      return this.calcularEGravar(tx, empresa, autor, obra, config);
    });
  }

  private async unidadesConfiguradas(tx: Tx, empresa: string, obraId: string, config: ConfiguracaoLob) {
    if (config.unidades?.length)
      return { origem: "configuracao" as const, lista: [...config.unidades].sort((a, b) => a.sequencia - b.sequencia) };
    const lista = (await this.unidadesDaObra(tx, empresa, obraId)).map((u, i) => ({
      id: u.id,
      nome: u.codigo,
      sequencia: i + 1,
    }));
    if (!lista.length)
      throw new ErroLinhaBalanco(
        "Cadastre as unidades da obra em Vendas ou informe as unidades/pavimentos na configuração.",
      );
    return { origem: "vendas" as const, lista };
  }

  private async calcularEGravar(tx: Tx, empresa: string, autor: string, obra: Obra, config: ConfiguracaoLob) {
    const unidades = await this.unidadesConfiguradas(tx, empresa, obra.id, config);
    const n = unidades.lista.length;
    const orc = await this.orcamentoAprovado(tx, empresa, obra.id);
    const medicoes = (await tx.listar<Medicao>("medicao", empresa)).filter(
      (m) => m.obraId === obra.id && (m.status === "aprovada" || m.status === "paga"),
    );
    const registros = (await tx.listar<AvancoUnidade>(TIPOS_LOB.avanco, empresa)).filter((r) => r.obraId === obra.id);

    const avancosReais: Record<string, Record<string, { inicio?: string; fim?: string; percentual: number }>> = {};
    const parciais: Omit<AcompanhamentoAtividade, "terminoPlanejado" | "terminoProjetado">[] = [];
    for (const a of config.atividades) {
      const regs = registros.filter((r) => r.atividadeId === a.id && unidades.lista.some((u) => u.id === r.unidadeId));
      const pontos: Record<string, { inicio?: string; fim?: string; percentual: number }> = {};
      let origem: AcompanhamentoAtividade["origem"] = "sem_avanco";
      let equivalentes = 0;
      let concluidas = 0;
      let periodo: { inicio: string; fim: string } | null = null;
      if (regs.length) {
        origem = "registro_unidade";
        for (const r of regs) {
          pontos[r.unidadeId] = {
            inicio: r.inicio,
            ...(r.percentual >= 100 ? { fim: r.data } : {}),
            percentual: r.percentual,
          };
          equivalentes += r.percentual / 100;
          if (r.percentual >= 100) concluidas++;
        }
        const comAvanco = regs.filter((r) => r.percentual > 0);
        if (comAvanco.length)
          periodo = {
            inicio: comAvanco.map((r) => r.inicio).sort()[0] ?? config.dataInicio,
            fim:
              comAvanco
                .map((r) => r.data)
                .sort()
                .at(-1) ?? config.dataInicio,
          };
      } else if (a.etapaIds.length && orc) {
        const itens = orc.etapas.filter((e) => a.etapaIds.includes(e.id)).flatMap((e) => e.itens);
        const total = itens.reduce((t, i) => t + i.totalCentavos, 0);
        const acumulado = new Map<string, number>();
        const comPeriodo: Medicao[] = [];
        for (const m of medicoes) {
          let tocou = false;
          for (const i of m.itens)
            if (a.etapaIds.includes(i.etapaId)) {
              acumulado.set(i.itemId, Math.max(acumulado.get(i.itemId) ?? 0, i.percentualAcumulado));
              if (i.percentualPeriodo > 0) tocou = true;
            }
          if (tocou) comPeriodo.push(m);
        }
        const pct = total > 0 ? itens.reduce((t, i) => t + i.totalCentavos * (acumulado.get(i.id) ?? 0), 0) / total : 0;
        if (pct > 0) {
          origem = "medicao_rateada_em_sequencia";
          equivalentes = (pct * n) / 100;
          periodo = {
            inicio: comPeriodo.map((m) => m.periodoInicio).sort()[0] ?? config.dataInicio,
            fim:
              comPeriodo
                .map((m) => m.periodoFim)
                .sort()
                .at(-1) ?? config.dataInicio,
          };
          // Rateio em sequência: as primeiras unidades completas, a seguinte com a fração.
          let resto = equivalentes;
          for (const u of unidades.lista) {
            if (resto <= 0) break;
            const p = Math.min(1, resto) * 100;
            pontos[u.id] = { percentual: arred(p) };
            if (p >= 100) concluidas++;
            resto -= 1;
          }
        }
      }
      avancosReais[a.id] = pontos;
      const semanas = periodo ? (dias(periodo.inicio, periodo.fim) + 1) / 7 : 0;
      const ritmoReal = periodo && equivalentes > 0 ? arred(equivalentes / Math.max(semanas, 1 / 7)) : null;
      parciais.push({
        atividadeId: a.id,
        nome: a.nome,
        origem,
        percentual: n ? arred((equivalentes / n) * 100) : 0,
        unidadesConcluidas: concluidas,
        unidadesEquivalentes: arred(equivalentes),
        ritmoPlanejado: a.ritmoPlanejadoUnidadesPorSemana,
        ritmoReal,
        desvioRitmoPercentual:
          ritmoReal === null
            ? null
            : arred(((ritmoReal - a.ritmoPlanejadoUnidadesPorSemana) / a.ritmoPlanejadoUnidadesPorSemana) * 100, 1),
        periodo,
      });
    }

    const atividades: AtividadeRitmica[] = config.atividades.map((a) => ({
      id: a.id,
      nome: a.nome,
      cor: a.cor,
      duracaoDiasPorUnidade: a.duracaoDiasPorUnidade,
      tamanhoEquipe: a.tamanhoEquipe,
      ritmoUnidadesPorSemana: a.ritmoPlanejadoUnidadesPorSemana,
      bufferDias: a.bufferDias,
      ...(a.predecessoraId ? { predecessoraId: a.predecessoraId } : {}),
    }));
    const resultado = calcularLinhaBalanco({
      obraId: obra.id,
      nomeObra: obra.nome,
      dataInicio: `${config.dataInicio}T12:00:00Z`,
      unidades: unidades.lista,
      atividades,
      avancosReais,
    });
    const acompanhamento: AcompanhamentoAtividade[] = parciais.map((p) => {
      const planejado = resultado.atividades.find((r) => r.atividadeId === p.atividadeId)?.dataFimGeral ?? "";
      let projetado: string | null = null;
      if (p.periodo && p.ritmoReal) {
        const faltam = Math.max(0, n - p.unidadesEquivalentes);
        projetado = faltam === 0 ? p.periodo.fim : somarDias(p.periodo.fim, Math.ceil((faltam / p.ritmoReal) * 7));
      }
      return { ...p, terminoPlanejado: planejado.slice(0, 10), terminoProjetado: projetado };
    });
    const lob: LinhaBalancoObra = {
      obraId: obra.id,
      obraCodigo: obra.codigo,
      nomeObra: obra.nome,
      origemUnidades: unidades.origem,
      resultado,
      acompanhamento,
      base: { medicoesAprovadas: medicoes.length, registrosUnidade: registros.length },
      geradaEm: this.agora().toISOString(),
      autor,
    };
    await tx.salvar(TIPOS_LOB.snapshot, obra.id, empresa, lob);
    return lob;
  }
}
