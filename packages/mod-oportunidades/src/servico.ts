import { createHash, randomUUID } from "node:crypto";
import {
  type AnaliseOportunidade,
  analisarOportunidade,
  type ConsultaMercado,
  grupoDoTipo,
  type ReferenciaMercado,
  type ServicoReferenciaMercado,
} from "./analise.ts";
import { alertasDoCriterio, atendeCriterio, type FiltroCriterio } from "./criterios.ts";
import type { RepositorioOportunidades } from "./repositorio.ts";
import type {
  CampoHistorico,
  Criterio,
  FonteOportunidade,
  ItemChecklist,
  ItemFonte,
  LoteImportacao,
  MudancaHistorico,
  Oportunidade,
  SituacaoChecklist,
  SituacaoLista,
  StatusAnalise,
} from "./tipos.ts";

/** Erro de regra de negócio (vira 400 na API, com a mensagem para a pessoa). */
export class ErroRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroRegra";
  }
}

export interface ContextoOportunidades {
  tenantId: string;
  empresaId: string;
  ator: string;
}

export const CHECKLIST_PADRAO: ReadonlyArray<{ id: string; rotulo: string }> = [
  { id: "matricula", rotulo: "Matrícula atualizada (ônus, penhoras, averbações)" },
  { id: "debitos_condominio", rotulo: "Débitos de condomínio" },
  { id: "debitos_iptu", rotulo: "Débitos de IPTU e tributos" },
  { id: "ocupacao", rotulo: "Ocupação do imóvel" },
  { id: "edital", rotulo: "Edital e regras da venda (despesas, prazos, direito de preferência)" },
  { id: "visita", rotulo: "Visita ou vistoria externa" },
];

/** Transições permitidas. Toda mudança é decisão de uma pessoa, registrada na auditoria. */
const TRANSICOES: Record<StatusAnalise, StatusAnalise[]> = {
  nova: ["em_analise", "descartada"],
  em_analise: ["descartada", "proposta"],
  proposta: ["em_analise", "descartada", "arrematada"],
  descartada: ["em_analise"],
  arrematada: [],
};

export const NOME_STATUS: Record<StatusAnalise, string> = {
  nova: "Nova",
  em_analise: "Em análise",
  descartada: "Descartada",
  proposta: "Proposta",
  arrematada: "Arrematada",
};

export interface FiltrosLista extends Partial<FiltroCriterio> {
  q?: string;
  status?: StatusAnalise[];
  situacao?: SituacaoLista | "todas";
  prioridade?: AnaliseOportunidade["prioridade"][];
  ordem?: "nota" | "desconto" | "preco" | "recentes" | "preco_m2";
  limite?: number;
  deslocamento?: number;
}

export type OportunidadeAnalisada = Oportunidade & { calculo: AnaliseOportunidade };

const MAX_ERROS_GUARDADOS = 200;
const CAMPOS_HISTORICO: CampoHistorico[] = ["preco", "valorAvaliacao", "modalidade", "financiamento"];

export class ServicoOportunidades {
  private readonly fontes: Map<string, FonteOportunidade>;
  private readonly repo: RepositorioOportunidades;
  private readonly referencia: ServicoReferenciaMercado | undefined;
  private readonly agora: () => Date;
  constructor(
    repo: RepositorioOportunidades,
    fontes: FonteOportunidade[],
    referencia?: ServicoReferenciaMercado,
    agora: () => Date = () => new Date(),
  ) {
    this.repo = repo;
    this.referencia = referencia;
    this.agora = agora;
    this.fontes = new Map(fontes.map((f) => [f.id, f]));
  }

  get modo() {
    return this.repo.modo;
  }

  catalogoFontes() {
    return [...this.fontes.values()].map((f) => ({ id: f.id, nome: f.nome, descricao: f.descricao }));
  }

  /**
   * Importa um arquivo de uma fonte. Reimportar o mesmo arquivo não duplica nada; mudanças de preço,
   * avaliação, modalidade e financiamento entram no histórico; itens da mesma UF que não vieram
   * na lista nova ficam como "saiu da lista" com a data.
   */
  async importar(ctx: ContextoOportunidades, fonteId: string, arquivo: string, conteudo: Uint8Array) {
    const fonte = this.fontes.get(fonteId);
    if (!fonte) throw new ErroRegra(`Fonte desconhecida: ${fonteId}.`);
    const leitura = fonte.interpretar(conteudo, arquivo);
    const em = this.agora().toISOString();
    const hash = createHash("sha256").update(conteudo).digest("hex");
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => {
      const lotesAnteriores = await tx.listarLotes();
      const lote: LoteImportacao = {
        id: randomUUID(),
        fonte: fonte.id,
        arquivo: arquivo.slice(0, 200),
        hash,
        repetido: lotesAnteriores.some((l) => l.fonte === fonte.id && l.hash === hash && l.situacao !== "falhou"),
        importadoEm: em,
        importadoPor: ctx.ator,
        dataGeracao: leitura.dataGeracao,
        escopoUfs: leitura.escopoUfs,
        totalLinhas: leitura.totalLinhas,
        lidos: leitura.itens.length,
        novos: 0,
        alterados: 0,
        inalterados: 0,
        sairam: 0,
        voltaram: 0,
        erros: leitura.erros.slice(0, MAX_ERROS_GUARDADOS),
        totalErros: leitura.erros.length,
        situacao: leitura.falhaGeral ? "falhou" : leitura.erros.length ? "concluido_com_erros" : "concluido",
        falhaGeral: leitura.falhaGeral,
      };
      const novosIds: string[] = [];
      if (!leitura.falhaGeral) {
        const existentes = (await tx.listarOportunidades()).filter((o) => o.fonte === fonte.id);
        const porChave = new Map(existentes.map((o) => [o.chave, o]));
        const naLista = new Set<string>();
        for (const item of leitura.itens) {
          naLista.add(item.chave);
          const atual = porChave.get(item.chave);
          if (!atual) {
            const nova = this.novaOportunidade(fonte.id, item, lote.id, em);
            await tx.salvarOportunidade(nova);
            novosIds.push(nova.id);
            lote.novos++;
            continue;
          }
          const mudancas = this.mudancas(atual, item, lote.id, em);
          const voltou = atual.situacaoLista === "saiu_da_lista";
          if (voltou) {
            mudancas.push({ em, loteId: lote.id, campo: "situacao", anterior: "saiu_da_lista", novo: "na_lista" });
            lote.voltaram++;
          }
          const { linha: _linha, ...dados } = item;
          const atualizada: Oportunidade = {
            ...atual,
            ...dados,
            situacaoLista: "na_lista",
            saiuEm: null,
            ultimaVezEm: em,
            ultimoLoteId: lote.id,
            historico: [...atual.historico, ...mudancas],
          };
          if (mudancas.some((m) => m.campo !== "situacao")) lote.alterados++;
          else if (!voltou) lote.inalterados++;
          await tx.salvarOportunidade(atualizada);
        }
        for (const o of existentes) {
          if (o.situacaoLista !== "na_lista" || naLista.has(o.chave) || !leitura.escopoUfs.includes(o.uf)) continue;
          lote.sairam++;
          await tx.salvarOportunidade({
            ...o,
            situacaoLista: "saiu_da_lista",
            saiuEm: em,
            historico: [
              ...o.historico,
              { em, loteId: lote.id, campo: "situacao", anterior: "na_lista", novo: "saiu_da_lista" },
            ],
          });
        }
      }
      await tx.salvarLote(lote);
      await tx.registrarAuditoria({
        id: randomUUID(),
        em,
        ator: ctx.ator,
        oportunidadeId: null,
        acao: "importacao",
        detalhe: leitura.falhaGeral
          ? `Importação de ${lote.arquivo} falhou: ${leitura.falhaGeral}`
          : `Importou ${lote.arquivo} (${fonte.nome}): ${lote.novos} novos, ${lote.alterados} alterados, ${lote.sairam} saíram da lista, ${lote.totalErros} linhas com erro.`,
      });
      return { lote, novosIds };
    });
  }

  private novaOportunidade(fonte: string, item: ItemFonte, loteId: string, em: string): Oportunidade {
    const { linha: _linha, ...dados } = item;
    return {
      ...dados,
      id: randomUUID(),
      fonte,
      situacaoLista: "na_lista",
      primeiraVezEm: em,
      ultimaVezEm: em,
      saiuEm: null,
      loteOrigemId: loteId,
      ultimoLoteId: loteId,
      historico: [],
      analise: {
        status: "nova",
        responsavel: null,
        checklist: CHECKLIST_PADRAO.map((c) => ({
          ...c,
          situacao: "pendente" as SituacaoChecklist,
          responsavel: null,
          anotacao: "",
          atualizadoEm: null,
          atualizadoPor: null,
        })),
        anotacoes: [],
        motivoDescarte: null,
        atualizadoEm: null,
        atualizadoPor: null,
      },
    };
  }

  private mudancas(atual: Oportunidade, item: ItemFonte, loteId: string, em: string): MudancaHistorico[] {
    const saida: MudancaHistorico[] = [];
    for (const campo of CAMPOS_HISTORICO) {
      const anterior = atual[campo as keyof Oportunidade] as string | number | boolean | null;
      const novo = item[campo as keyof ItemFonte] as string | number | boolean | null;
      if (anterior !== novo) saida.push({ em, loteId, campo, anterior, novo });
    }
    return saida;
  }

  private async preparadorReferencia(tenantId: string, empresaId: string) {
    if (!this.referencia) return () => null;
    const buscar = await this.referencia(tenantId, empresaId);
    const cache = new Map<string, ReferenciaMercado | null>();
    return (o: Oportunidade): ReferenciaMercado | null => {
      const grupo = grupoDoTipo(o.tipo);
      if (!grupo || !o.bairro) return null;
      const consulta: ConsultaMercado = { uf: o.uf, cidade: o.cidade, bairro: o.bairro, grupo };
      const chave = JSON.stringify(consulta);
      if (!cache.has(chave)) cache.set(chave, buscar(consulta));
      return cache.get(chave) ?? null;
    };
  }

  private async comAnalise(ctx: ContextoOportunidades, lista: Oportunidade[]): Promise<OportunidadeAnalisada[]> {
    const ref = await this.preparadorReferencia(ctx.tenantId, ctx.empresaId);
    return lista.map((o) => ({ ...o, calculo: analisarOportunidade(o, ref(o)) }));
  }

  async listar(ctx: ContextoOportunidades, filtros: FiltrosLista = {}) {
    const todas = await this.repo.transacao(ctx.tenantId, ctx.empresaId, (tx) => tx.listarOportunidades());
    const situacao = filtros.situacao ?? "na_lista";
    const termo = filtros.q?.trim().toLocaleLowerCase("pt-BR");
    const criterio: FiltroCriterio = {
      ufs: filtros.ufs ?? [],
      cidades: filtros.cidades ?? [],
      tipos: filtros.tipos ?? [],
      modalidades: filtros.modalidades ?? [],
      precoMin: filtros.precoMin ?? null,
      precoMax: filtros.precoMax ?? null,
      descontoMin: filtros.descontoMin ?? null,
    };
    const filtradas = todas.filter(
      (o) =>
        (situacao === "todas" || o.situacaoLista === situacao) &&
        (!filtros.status?.length || filtros.status.includes(o.analise.status)) &&
        (!termo ||
          `${o.chave} ${o.cidade} ${o.bairro} ${o.endereco} ${o.descricao}`
            .toLocaleLowerCase("pt-BR")
            .includes(termo)) &&
        atendeCriterio(o, criterio),
    );
    let analisadas = await this.comAnalise(ctx, filtradas);
    if (filtros.prioridade?.length)
      analisadas = analisadas.filter((o) => filtros.prioridade?.includes(o.calculo.prioridade));
    const ordem = filtros.ordem ?? "nota";
    const nulosNoFim = (v: number | null, desc: boolean) => (v === null ? (desc ? -1e15 : 1e15) : v);
    analisadas.sort((a, b) => {
      if (ordem === "desconto")
        return nulosNoFim(b.calculo.descontoPct, true) - nulosNoFim(a.calculo.descontoPct, true);
      if (ordem === "preco") return nulosNoFim(a.preco, false) - nulosNoFim(b.preco, false);
      if (ordem === "preco_m2") return nulosNoFim(a.calculo.precoM2, false) - nulosNoFim(b.calculo.precoM2, false);
      if (ordem === "recentes") return b.primeiraVezEm.localeCompare(a.primeiraVezEm);
      return b.calculo.nota - a.calculo.nota || a.chave.localeCompare(b.chave);
    });
    const deslocamento = filtros.deslocamento ?? 0;
    const limite = filtros.limite ?? 50;
    const unicos = (v: (string | null)[]) =>
      [...new Set(v.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    return {
      total: analisadas.length,
      itens: analisadas.slice(deslocamento, deslocamento + limite),
      opcoes: {
        ufs: unicos(todas.map((o) => o.uf)),
        cidades: unicos(todas.map((o) => o.cidade)),
        tipos: unicos(todas.map((o) => o.tipo)),
        modalidades: unicos(todas.map((o) => o.modalidade)),
      },
    };
  }

  async obter(ctx: ContextoOportunidades, id: string) {
    const r = await this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => {
      const o = await tx.obterOportunidade(id);
      return o ? { o, auditoria: await tx.listarAuditoria(id) } : null;
    });
    if (!r) return null;
    const [analisada] = await this.comAnalise(ctx, [r.o]);
    return { oportunidade: analisada!, auditoria: r.auditoria };
  }

  /** Altera a oportunidade dentro de uma transação e registra quem fez o quê. */
  private async alterar(ctx: ContextoOportunidades, id: string, acao: string, mudar: (o: Oportunidade) => string) {
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => {
      const o = await tx.obterOportunidade(id);
      if (!o) throw new ErroRegra("Oportunidade não encontrada.");
      const em = this.agora().toISOString();
      const detalhe = mudar(o);
      o.analise.atualizadoEm = em;
      o.analise.atualizadoPor = ctx.ator;
      await tx.salvarOportunidade(o);
      await tx.registrarAuditoria({ id: randomUUID(), em, ator: ctx.ator, oportunidadeId: id, acao, detalhe });
      return o;
    });
  }

  alterarStatus(ctx: ContextoOportunidades, id: string, status: StatusAnalise, motivo?: string) {
    return this.alterar(ctx, id, "status", (o) => {
      const atual = o.analise.status;
      if (atual === status) throw new ErroRegra(`A oportunidade já está como “${NOME_STATUS[status]}”.`);
      if (!TRANSICOES[atual].includes(status))
        throw new ErroRegra(`Não é possível passar de “${NOME_STATUS[atual]}” para “${NOME_STATUS[status]}”.`);
      const pendente = (ids: string[]) =>
        o.analise.checklist.filter((c) => ids.includes(c.id) && c.situacao === "pendente").map((c) => c.rotulo);
      if (status === "descartada") {
        if (!motivo || motivo.trim().length < 3) throw new ErroRegra("Informe o motivo do descarte.");
        o.analise.motivoDescarte = motivo.trim();
      } else o.analise.motivoDescarte = null;
      if (status === "proposta") {
        const faltam = pendente(["matricula", "edital"]);
        if (faltam.length) throw new ErroRegra(`Antes da proposta, confira: ${faltam.join("; ")}.`);
      }
      if (status === "arrematada") {
        const faltam = o.analise.checklist.filter((c) => c.situacao === "pendente").map((c) => c.rotulo);
        if (faltam.length) throw new ErroRegra(`Checklist com itens pendentes: ${faltam.join("; ")}.`);
      }
      o.analise.status = status;
      return `Status: ${NOME_STATUS[atual]} → ${NOME_STATUS[status]}${motivo ? ` (${motivo.trim()})` : ""}.`;
    });
  }

  definirResponsavel(ctx: ContextoOportunidades, id: string, responsavel: string | null) {
    return this.alterar(ctx, id, "responsavel", (o) => {
      o.analise.responsavel = responsavel?.trim() || null;
      return `Responsável: ${o.analise.responsavel ?? "nenhum"}.`;
    });
  }

  anotar(ctx: ContextoOportunidades, id: string, texto: string) {
    const limpo = texto.trim();
    if (!limpo) throw new ErroRegra("Anotação vazia.");
    return this.alterar(ctx, id, "anotacao", (o) => {
      o.analise.anotacoes.push({ em: this.agora().toISOString(), autor: ctx.ator, texto: limpo });
      return `Anotação: ${limpo.slice(0, 140)}`;
    });
  }

  atualizarChecklist(
    ctx: ContextoOportunidades,
    id: string,
    itemId: string,
    mudanca: { situacao?: SituacaoChecklist; responsavel?: string | null; anotacao?: string },
  ) {
    return this.alterar(ctx, id, "checklist", (o) => {
      const item = o.analise.checklist.find((c) => c.id === itemId);
      if (!item) throw new ErroRegra("Item do checklist não encontrado.");
      const partes: string[] = [];
      if (mudanca.situacao && mudanca.situacao !== item.situacao) {
        partes.push(`situação ${item.situacao} → ${mudanca.situacao}`);
        item.situacao = mudanca.situacao;
      }
      if (mudanca.responsavel !== undefined && (mudanca.responsavel?.trim() || null) !== item.responsavel) {
        item.responsavel = mudanca.responsavel?.trim() || null;
        partes.push(`responsável ${item.responsavel ?? "nenhum"}`);
      }
      if (mudanca.anotacao !== undefined && mudanca.anotacao.trim() !== item.anotacao) {
        item.anotacao = mudanca.anotacao.trim();
        partes.push("anotação atualizada");
      }
      if (!partes.length) throw new ErroRegra("Nada mudou neste item.");
      item.atualizadoEm = this.agora().toISOString();
      item.atualizadoPor = ctx.ator;
      return `Checklist “${item.rotulo}”: ${partes.join(", ")}.`;
    });
  }

  adicionarItemChecklist(ctx: ContextoOportunidades, id: string, rotulo: string) {
    const limpo = rotulo.trim();
    if (limpo.length < 3) throw new ErroRegra("Descreva o item do checklist.");
    return this.alterar(ctx, id, "checklist", (o) => {
      if (o.analise.checklist.length >= 30) throw new ErroRegra("Limite de 30 itens no checklist.");
      const item: ItemChecklist = {
        id: `extra-${randomUUID().slice(0, 8)}`,
        rotulo: limpo,
        situacao: "pendente",
        responsavel: null,
        anotacao: "",
        atualizadoEm: this.agora().toISOString(),
        atualizadoPor: ctx.ator,
      };
      o.analise.checklist.push(item);
      return `Checklist: item “${limpo}” incluído.`;
    });
  }

  lotes(ctx: ContextoOportunidades) {
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, (tx) => tx.listarLotes());
  }

  // ---------- Critérios salvos e alertas (por usuário) ----------

  async salvarCriterio(
    ctx: ContextoOportunidades,
    dados: Omit<Criterio, "id" | "usuarioId" | "criadoEm" | "vistoEm"> & { id?: string },
  ) {
    const em = this.agora().toISOString();
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => {
      const meus = await tx.listarCriterios(ctx.ator);
      const existente = dados.id ? meus.find((c) => c.id === dados.id) : undefined;
      if (dados.id && !existente) throw new ErroRegra("Critério não encontrado.");
      if (!existente && meus.length >= 20) throw new ErroRegra("Limite de 20 critérios por usuário.");
      const c: Criterio = {
        ...dados,
        id: existente?.id ?? randomUUID(),
        usuarioId: ctx.ator,
        criadoEm: existente?.criadoEm ?? em,
        vistoEm: existente?.vistoEm ?? em,
      };
      await tx.salvarCriterio(c);
      return c;
    });
  }

  removerCriterio(ctx: ContextoOportunidades, id: string) {
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, (tx) => tx.removerCriterio(ctx.ator, id));
  }

  marcarAlertasVistos(ctx: ContextoOportunidades, id: string) {
    const em = this.agora().toISOString();
    return this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => {
      const c = (await tx.listarCriterios(ctx.ator)).find((x) => x.id === id);
      if (!c) throw new ErroRegra("Critério não encontrado.");
      await tx.salvarCriterio({ ...c, vistoEm: em });
      return { ok: true };
    });
  }

  /** Critérios do usuário com os itens novos que batem com cada um (os alertas). */
  async criteriosComAlertas(ctx: ContextoOportunidades) {
    const { criterios, oportunidades } = await this.repo.transacao(ctx.tenantId, ctx.empresaId, async (tx) => ({
      criterios: await tx.listarCriterios(ctx.ator),
      oportunidades: await tx.listarOportunidades(),
    }));
    const saida = [];
    for (const c of criterios.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))) {
      const alertas = await this.comAnalise(ctx, alertasDoCriterio(oportunidades, c));
      alertas.sort((a, b) => b.calculo.nota - a.calculo.nota);
      saida.push({ criterio: c, alertas });
    }
    return saida;
  }
}
