/**
 * Configuração do cérebro por tenant, gravada no schema `ia`:
 *  - alterações de rota (principal, reserva, aprovação, moderação) sobre as rotas do ambiente, com histórico;
 *  - versões de instrução por tarefa (versão → revisão → ambiente teste/produção), promover e reverter;
 *  - tabela de preços por modelo (centavos de real por milhão de tokens) e limites de gasto.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { AlvoModelo, PrecoModelo, RotaTarefa } from "./cerebro.ts";
import type { ParametrosInstrucao } from "./dotprompt.ts";
import type { LimiteGasto } from "./uso.ts";

export class ErroConfiguracaoIA extends Error {}

export interface AlteracaoRota {
  principal?: AlvoModelo;
  /** null remove a reserva. */
  reserva?: AlvoModelo | null;
  exigeAprovacao?: boolean;
  moderada?: boolean;
}

interface RotaGravada extends AlteracaoRota {
  tarefa: string;
  atualizadoEm: string;
  atualizadoPor: string;
}

export interface ResumoRota {
  principal: AlvoModelo;
  reserva: AlvoModelo | null;
  exigeAprovacao: boolean;
  moderada: boolean;
}

export interface HistoricoRota {
  id: string;
  tarefa: string;
  em: string;
  por: string;
  motivo: string;
  antes: ResumoRota;
  depois: ResumoRota;
}

export type Ambiente = "teste" | "producao";

export interface VersaoInstrucao {
  id: string;
  tarefa: string;
  numero: number;
  texto: string;
  parametros: ParametrosInstrucao;
  /** Modelo sugerido ("provedor/modelo"), informativo. */
  modelo?: string;
  formatoSaida?: "texto" | "json";
  esquema?: string;
  nota: string;
  autor: string;
  criadaEm: string;
}

export interface AmbientesInstrucao {
  tarefa: string;
  teste?: string;
  producao?: string;
  historico: Array<{
    em: string;
    por: string;
    ambiente: Ambiente;
    acao: "promover" | "reverter";
    de?: string;
    para?: string;
  }>;
}

export interface PrecoCadastrado extends PrecoModelo {
  modeloId: string;
  /** De onde veio o preço (ex.: "tabela do Vertex AI de 10/2026", "genai-prices"). */
  fonte: string;
  atualizadoEm: string;
  por: string;
}

const resumo = (r: RotaTarefa): ResumoRota => ({
  principal: r.principal,
  reserva: r.reserva ?? null,
  exigeAprovacao: r.exigeAprovacao,
  moderada: r.moderada === true,
});

export class ConfiguracaoCerebro {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;

  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  /** Aplica as alterações do tenant e a instrução em produção sobre a rota do ambiente. */
  async rotaEfetiva(tenantId: string, base: RotaTarefa): Promise<RotaTarefa> {
    return this.repo.transacao(tenantId, async (tx) => {
      const alt = await tx.obter<RotaGravada>("rota", base.tarefa);
      const amb = await tx.obter<AmbientesInstrucao>("instrucao_ambiente", base.tarefa);
      const versao = amb?.producao ? await tx.obter<VersaoInstrucao>("instrucao", amb.producao) : null;
      return aplicar(base, alt, versao);
    });
  }

  async rotasEfetivas(tenantId: string, bases: RotaTarefa[]) {
    return this.repo.transacao(tenantId, async (tx) => {
      const lista = [];
      for (const base of bases) {
        const alt = await tx.obter<RotaGravada>("rota", base.tarefa);
        const amb = await tx.obter<AmbientesInstrucao>("instrucao_ambiente", base.tarefa);
        const versao = amb?.producao ? await tx.obter<VersaoInstrucao>("instrucao", amb.producao) : null;
        lista.push({
          ...aplicar(base, alt, versao),
          alterada: !!alt,
          alteradaEm: alt?.atualizadoEm ?? null,
          alteradaPor: alt?.atualizadoPor ?? null,
          ambienteTeste: amb?.teste ?? null,
        });
      }
      return lista;
    });
  }

  async alterarRota(tenantId: string, base: RotaTarefa, alteracao: AlteracaoRota, por: string, motivo: string) {
    if (motivo.trim().length < 5) throw new ErroConfiguracaoIA("Informe o motivo da alteração.");
    // Atendimento e copiloto são moderados por regra do projeto: a tela não desliga isso.
    if (base.moderada && alteracao.moderada === false)
      throw new ErroConfiguracaoIA("Esta tarefa é moderada por regra do grupo; a moderação não pode ser desligada.");
    return this.repo.transacao(tenantId, async (tx) => {
      const atual = await tx.obter<RotaGravada>("rota", base.tarefa);
      const antes = aplicar(base, atual, null);
      const gravada: RotaGravada = {
        ...(atual ?? {}),
        ...alteracao,
        tarefa: base.tarefa,
        atualizadoEm: this.agora().toISOString(),
        atualizadoPor: por,
      };
      const depois = aplicar(base, gravada, null);
      if (depois.reserva && sameAlvo(depois.reserva, depois.principal))
        throw new ErroConfiguracaoIA("A reserva precisa ser diferente do modelo principal.");
      await tx.salvar("rota", base.tarefa, null, gravada);
      const h: HistoricoRota = {
        id: `${this.agora().toISOString()}-${randomUUID().slice(0, 8)}`,
        tarefa: base.tarefa,
        em: this.agora().toISOString(),
        por,
        motivo: motivo.trim(),
        antes: resumo(antes),
        depois: resumo(depois),
      };
      await tx.salvar("rota_historico", h.id, null, h);
      return h;
    });
  }

  async historicoRotas(tenantId: string, tarefa?: string): Promise<HistoricoRota[]> {
    const lista = await this.repo.transacao(tenantId, (tx) => tx.listar<HistoricoRota>("rota_historico"));
    return lista.filter((h) => !tarefa || h.tarefa === tarefa).sort((a, b) => b.em.localeCompare(a.em));
  }

  // ---------- Instruções ----------

  async versoes(tenantId: string, tarefa: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const versoes = (await tx.listar<VersaoInstrucao>("instrucao"))
        .filter((v) => v.tarefa === tarefa)
        .sort((a, b) => b.numero - a.numero);
      const ambientes = (await tx.obter<AmbientesInstrucao>("instrucao_ambiente", tarefa)) ?? { tarefa, historico: [] };
      return { versoes, ambientes };
    });
  }

  async obterVersao(tenantId: string, id: string): Promise<VersaoInstrucao | null> {
    return this.repo.transacao(tenantId, (tx) => tx.obter<VersaoInstrucao>("instrucao", id));
  }

  async criarVersao(
    tenantId: string,
    dados: Omit<VersaoInstrucao, "id" | "numero" | "criadaEm" | "autor">,
    autor: string,
  ): Promise<VersaoInstrucao> {
    if (dados.texto.trim().length < 10) throw new ErroConfiguracaoIA("Instrução muito curta.");
    if (dados.esquema) {
      try {
        JSON.parse(dados.esquema);
      } catch {
        throw new ErroConfiguracaoIA("O esquema da saída não é um JSON válido.");
      }
    }
    return this.repo.transacao(tenantId, async (tx) => {
      const existentes = (await tx.listar<VersaoInstrucao>("instrucao")).filter((v) => v.tarefa === dados.tarefa);
      const v: VersaoInstrucao = {
        ...dados,
        texto: dados.texto.trim(),
        id: randomUUID(),
        numero: Math.max(0, ...existentes.map((e) => e.numero)) + 1,
        autor,
        criadaEm: this.agora().toISOString(),
      };
      await tx.salvar("instrucao", v.id, null, v);
      // A versão nova vai direto para o ambiente de teste.
      const amb = (await tx.obter<AmbientesInstrucao>("instrucao_ambiente", dados.tarefa)) ?? {
        tarefa: dados.tarefa,
        historico: [],
      };
      amb.historico.push({
        em: v.criadaEm,
        por: autor,
        ambiente: "teste",
        acao: "promover",
        de: amb.teste,
        para: v.id,
      });
      amb.teste = v.id;
      await tx.salvar("instrucao_ambiente", dados.tarefa, null, amb);
      return v;
    });
  }

  async promover(tenantId: string, tarefa: string, versaoId: string, ambiente: Ambiente, por: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const v = await tx.obter<VersaoInstrucao>("instrucao", versaoId);
      if (!v || v.tarefa !== tarefa) throw new ErroConfiguracaoIA("Versão não encontrada para esta tarefa.");
      const amb = (await tx.obter<AmbientesInstrucao>("instrucao_ambiente", tarefa)) ?? { tarefa, historico: [] };
      if (amb[ambiente] === versaoId) return amb;
      amb.historico.push({
        em: this.agora().toISOString(),
        por,
        ambiente,
        acao: "promover",
        de: amb[ambiente],
        para: versaoId,
      });
      amb[ambiente] = versaoId;
      await tx.salvar("instrucao_ambiente", tarefa, null, amb);
      return amb;
    });
  }

  /** Volta o ambiente para a versão que estava antes da última promoção. */
  async reverter(tenantId: string, tarefa: string, ambiente: Ambiente, por: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const amb = await tx.obter<AmbientesInstrucao>("instrucao_ambiente", tarefa);
      const atual = amb?.[ambiente];
      if (!amb || !atual) throw new ErroConfiguracaoIA("Não há versão neste ambiente para reverter.");
      const ultima = [...amb.historico]
        .reverse()
        .find((h) => h.ambiente === ambiente && h.para === atual && h.acao === "promover");
      const anterior = ultima?.de;
      amb.historico.push({
        em: this.agora().toISOString(),
        por,
        ambiente,
        acao: "reverter",
        de: atual,
        para: anterior,
      });
      if (anterior) amb[ambiente] = anterior;
      else delete amb[ambiente];
      await tx.salvar("instrucao_ambiente", tarefa, null, amb);
      return amb;
    });
  }

  // ---------- Preços e limites ----------

  async precos(tenantId: string): Promise<PrecoCadastrado[]> {
    const l = await this.repo.transacao(tenantId, (tx) => tx.listar<PrecoCadastrado>("preco"));
    return l.sort((a, b) => a.modeloId.localeCompare(b.modeloId));
  }

  async preco(tenantId: string, modeloId: string): Promise<PrecoModelo | undefined> {
    const p = await this.repo.transacao(tenantId, (tx) => tx.obter<PrecoCadastrado>("preco", modeloId));
    return p ?? undefined;
  }

  async salvarPreco(tenantId: string, p: Omit<PrecoCadastrado, "atualizadoEm" | "por">, por: string) {
    if (p.entradaPorMilhao < 0 || p.saidaPorMilhao < 0) throw new ErroConfiguracaoIA("Preço não pode ser negativo.");
    if (p.fonte.trim().length < 3) throw new ErroConfiguracaoIA("Informe a fonte do preço.");
    const gravado: PrecoCadastrado = { ...p, atualizadoEm: this.agora().toISOString(), por };
    await this.repo.transacao(tenantId, (tx) => tx.salvar("preco", p.modeloId, null, gravado));
    return gravado;
  }

  async limites(tenantId: string): Promise<LimiteGasto[]> {
    return this.repo.transacao(tenantId, (tx) => tx.listar<LimiteGasto>("limite"));
  }

  async salvarLimite(tenantId: string, l: LimiteGasto) {
    if (l.limiteMensalCentavos < 0) throw new ErroConfiguracaoIA("Limite não pode ser negativo.");
    await this.repo.transacao(tenantId, (tx) => tx.salvar("limite", `${l.tipo}:${l.id}`, null, l));
    return l;
  }
}

function sameAlvo(a: AlvoModelo, b: AlvoModelo) {
  return a.provedorId === b.provedorId && a.modeloId === b.modeloId;
}

function aplicar(base: RotaTarefa, alt: AlteracaoRota | null, versao: VersaoInstrucao | null): RotaTarefa {
  const reserva = alt && "reserva" in alt && alt.reserva !== undefined ? alt.reserva : base.reserva;
  const rota: RotaTarefa = {
    ...base,
    principal: alt?.principal ?? base.principal,
    exigeAprovacao: alt?.exigeAprovacao ?? base.exigeAprovacao,
    ...(alt?.moderada !== undefined || base.moderada !== undefined ? { moderada: alt?.moderada ?? base.moderada } : {}),
  };
  if (reserva) rota.reserva = reserva;
  else delete rota.reserva;
  if (versao) {
    rota.instrucoes = versao.texto;
    rota.parametros = versao.parametros;
    rota.versaoInstrucao = { id: versao.id, numero: versao.numero };
  }
  return rota;
}
