import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { z } from "zod";
import { avaliarCompraNoOrcamento, CONTROLE_ORCAMENTO_PADRAO, controleOrcamentario } from "./controle-orcamentario.ts";
import { calcularCpm, ErroCronograma } from "./cpm.ts";
import { diasEntre, hojeCuiaba, maiorData, mesDe, somarDias, somarMeses } from "./datas.ts";
import { painelEntregas } from "./entrega-materiais.ts";
import { calcularEvm, curvaS, type IndicadoresEvm } from "./evm.ts";
import {
  type ComponentesBdi,
  calcularBdi,
  comBdi,
  corrigirIncc,
  type Financiamento,
  type IndiceMensal,
  simularFinanciamento,
  taxaMensalEquivalente,
  totalItem,
} from "./financeiro.ts";
import { resumirOperacao } from "./operacao-inteligencia.ts";
import { type Desoneracao, lerTabelaSinapi, type RepositorioSinapi, type TipoSinapi } from "./sinapi.ts";
import {
  type Compra,
  type Cronograma,
  compraEntrada,
  condicoesEntrada,
  type Diario,
  data,
  diarioEntrada,
  documentoEntrada,
  ErroConstrutora,
  ETAPAS_PADRAO,
  type EtapaOrcamento,
  type Incc,
  type ItemMedicao,
  type ItemOrcamento,
  inccEntrada,
  type Medicao,
  type MudancaPrazo,
  medicaoEntrada,
  motivo,
  type Obra,
  type Orcamento,
  obraEntrada,
  type Proposta,
  progressoEntrada,
  propostaEntrada,
  type Recebivel,
  rascunhoEntrada,
  type StatusObra,
  type Tarefa,
  TRANSICOES_OBRA,
  tarefaEntrada,
  type Unidade,
  unidadeEntrada,
} from "./tipos.ts";

/** Ponto de partida do BDI de um orçamento novo (editável; confira tributos com o contador). */
export const BDI_PADRAO: ComponentesBdi = {
  administracao: 4,
  seguro: 0.4,
  garantia: 0.4,
  risco: 1.27,
  despesasFinanceiras: 1.23,
  tributos: 5.65,
  lucro: 7.4,
};

type Semaforo = "verde" | "amarelo" | "vermelho" | "sem_dados";
type SituacaoTarefa = "concluida" | "em_andamento" | "a_iniciar" | "atrasada" | "inicio_atrasado";

const arred4 = (v: number) => Math.round(v * 10_000) / 10_000;
const ativa = (s: StatusObra) => s !== "concluida" && s !== "entregue";

// ---------- Cronograma (funções puras) ----------

function cpmDe(tarefas: Tarefa[]) {
  try {
    return calcularCpm(
      tarefas.map((t) => ({ id: t.id, nome: t.nome, duracao: t.duracaoDias, predecessoras: t.predecessoras })),
    );
  } catch (e) {
    if (e instanceof ErroCronograma) throw new ErroConstrutora(e.message);
    throw e;
  }
}

/** Data de início do cálculo: o início real quando a obra já começou, senão o previsto. */
const inicioCalculo = (obra: Obra) => obra.inicioReal ?? obra.inicioPrevisto;

function fimProjeto(obra: Obra, tarefas: Tarefa[]): string | null {
  if (!tarefas.length) return null;
  const r = cpmDe(tarefas);
  return somarDias(inicioCalculo(obra), Math.max(r.duracao, 1) - 1);
}

function situacao(t: Tarefa, inicio: string, fim: string, hoje: string, obra: Obra): SituacaoTarefa {
  if (t.percentual >= 100 || !ativa(obra.status)) return "concluida";
  if (hoje > fim) return "atrasada";
  if (hoje > inicio && t.percentual === 0 && !t.inicioReal) return "inicio_atrasado";
  if (t.percentual > 0 || t.inicioReal) return "em_andamento";
  return "a_iniciar";
}

/** Cronograma replanejado (CPM atual) lado a lado com a linha de base. */
export function visaoCronograma(obra: Obra, c: Cronograma, hoje: string) {
  const base = inicioCalculo(obra);
  const cpm = cpmDe(c.tarefas);
  const lb = new Map((c.linhaBase?.tarefas ?? []).map((t) => [t.id, t]));
  const posicao = new Map(c.tarefas.map((t, i) => [t.id, i]));
  const tarefas = c.tarefas
    .map((t) => {
      const r = cpm.tarefas.get(t.id);
      if (!r) throw new ErroConstrutora("Cronograma inconsistente.");
      const inicio = somarDias(base, r.ic);
      const fim = t.duracaoDias > 0 ? somarDias(base, r.tc - 1) : inicio;
      const b = lb.get(t.id) ?? null;
      return {
        ...t,
        ic: r.ic,
        tc: r.tc,
        folgaTotal: r.folgaTotal,
        folgaLivre: r.folgaLivre,
        critica: r.critica,
        inicio,
        fim,
        inicioTarde: somarDias(base, r.it),
        fimTarde: t.duracaoDias > 0 ? somarDias(base, r.tt - 1) : somarDias(base, r.it),
        base: b ? { inicio: b.inicio, fim: b.fim, duracao: b.duracao } : null,
        desvioDias: b ? diasEntre(b.fim, fim) : null,
        situacao: situacao(t, inicio, fim, hoje, obra),
      };
    })
    .sort((a, b) => a.ic - b.ic || (posicao.get(a.id) ?? 0) - (posicao.get(b.id) ?? 0));
  const fim = tarefas.length ? tarefas.map((t) => t.fim).reduce(maiorData) : null;
  return {
    inicio: base,
    fim,
    duracaoDias: cpm.duracao,
    tarefas,
    caminhoCritico: cpm.caminhoCritico,
    linhaBase: c.linhaBase
      ? {
          definidaEm: c.linhaBase.definidaEm,
          autor: c.linhaBase.autor,
          inicio: c.linhaBase.inicio,
          fim: c.linhaBase.fim,
        }
      : null,
    desvioFimDias: c.linhaBase && fim ? diasEntre(c.linhaBase.fim, fim) : null,
    historico: [...c.historico].reverse(),
  };
}
type VisaoCronograma = ReturnType<typeof visaoCronograma>;

// ---------- Vendas (função pura) ----------

export interface ParcelaSimulada {
  tipo: "entrada" | "parcela" | "chaves";
  numero: number;
  vencimento: string;
  valorBaseCentavos: number;
  valorCorrigidoCentavos: number;
  fator: number;
  mesIndice: string | null;
  provisorio: boolean;
}

/**
 * Plano de pagamento de uma unidade: entrada, parcelas mensais corrigidas pelo INCC (índice do
 * mês anterior ao vencimento sobre o índice do mês-base da tabela) e saldo nas chaves, com
 * simulação SAC/Price do saldo corrigido quando ele for financiado.
 */
export function simularCondicoes(
  dados: z.input<typeof condicoesEntrada>,
  mesBaseIncc: string,
  indices: IndiceMensal[],
): {
  parcelas: ParcelaSimulada[];
  saldoChavesCentavos: number;
  totalBaseCentavos: number;
  totalCorrigidoCentavos: number;
  financiamento: Financiamento | null;
} {
  const c = condicoesEntrada.parse(dados);
  const somaParcelas = c.parcelas.quantidade * c.parcelas.valorCentavos;
  const saldo = c.valorCentavos - c.entradaCentavos - somaParcelas;
  if (saldo < 0) throw new ErroConstrutora("Entrada e parcelas somam mais que o valor da unidade.");
  if (c.parcelas.quantidade > 0 && c.parcelas.valorCentavos <= 0)
    throw new ErroConstrutora("Informe o valor das parcelas mensais.");
  if (c.parcelas.quantidade > 0 && c.parcelas.primeiroVencimento < c.entradaVencimento)
    throw new ErroConstrutora("A primeira parcela vence depois da entrada.");
  const ultima =
    c.parcelas.quantidade > 0 ? somarMeses(c.parcelas.primeiroVencimento, c.parcelas.quantidade - 1) : null;
  if ((ultima && ultima > c.vencimentoChaves) || c.vencimentoChaves < c.entradaVencimento)
    throw new ErroConstrutora("As chaves vencem depois da entrada e da última parcela.");
  const linha = (tipo: ParcelaSimulada["tipo"], numero: number, vencimento: string, valor: number): ParcelaSimulada => {
    const k = corrigirIncc(valor, mesBaseIncc, vencimento, indices);
    return {
      tipo,
      numero,
      vencimento,
      valorBaseCentavos: valor,
      valorCorrigidoCentavos: k.valorCentavos,
      fator: k.fator,
      mesIndice: k.mesIndice,
      provisorio: k.provisorio,
    };
  };
  const parcelas: ParcelaSimulada[] = [];
  if (c.entradaCentavos > 0) parcelas.push(linha("entrada", 1, c.entradaVencimento, c.entradaCentavos));
  for (let n = 0; n < c.parcelas.quantidade; n++)
    parcelas.push(linha("parcela", n + 1, somarMeses(c.parcelas.primeiroVencimento, n), c.parcelas.valorCentavos));
  if (saldo > 0) parcelas.push(linha("chaves", 1, c.vencimentoChaves, saldo));
  const chaves = parcelas.find((p) => p.tipo === "chaves");
  const financiamento =
    c.financiamento && chaves
      ? simularFinanciamento(
          chaves.valorCorrigidoCentavos,
          taxaMensalEquivalente(c.financiamento.taxaAnualPercentual),
          c.financiamento.prazoMeses,
          c.financiamento.sistema,
        )
      : null;
  return {
    parcelas,
    saldoChavesCentavos: saldo,
    totalBaseCentavos: parcelas.reduce((s, p) => s + p.valorBaseCentavos, 0),
    totalCorrigidoCentavos: parcelas.reduce((s, p) => s + p.valorCorrigidoCentavos, 0),
    financiamento,
  };
}

// ---------- Serviço ----------

type Tx = TransacaoRegistros;

export class ServicoConstrutora {
  readonly repo: RepositorioRegistros;
  readonly sinapi: RepositorioSinapi;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, sinapi: RepositorioSinapi, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.sinapi = sinapi;
    this.agora = agora;
  }
  hoje(): string {
    return hojeCuiaba(this.agora());
  }
  private instante() {
    return this.agora().toISOString();
  }

  // ----- leitura interna -----
  private async obra(tx: Tx, empresa: string, id: string): Promise<Obra> {
    const o = await tx.obter<Obra>("obra", id);
    if (!o || o.empresaId !== empresa) throw new ErroConstrutora("Obra não encontrada.");
    return o;
  }
  private async doObra<T extends { obraId: string }>(tx: Tx, tipo: string, empresa: string, obraId: string) {
    return (await tx.listar<T>(tipo, empresa)).filter((x) => x.obraId === obraId);
  }
  private async registroDaObra<T extends { obraId: string }>(
    tx: Tx,
    tipo: string,
    empresa: string,
    id: string,
    nome: string,
  ) {
    const r = await tx.obter<T>(tipo, id);
    if (!r) throw new ErroConstrutora(`${nome} não encontrada.`);
    await this.obra(tx, empresa, r.obraId);
    return r;
  }
  private async cronogramaDe(tx: Tx, obraId: string): Promise<Cronograma> {
    return (
      (await tx.obter<Cronograma>("cronograma", obraId)) ?? { obraId, tarefas: [], linhaBase: null, historico: [] }
    );
  }
  private async orcamentoAprovado(tx: Tx, empresa: string, obraId: string) {
    return (
      (await this.doObra<Orcamento>(tx, "orcamento", empresa, obraId)).find((o) => o.status === "aprovado") ?? null
    );
  }

  // ----- Obras -----
  async listarObras(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Obra>("obra", empresa)).sort((a, b) => a.codigo.localeCompare(b.codigo)),
    );
  }
  async salvarObra(tenant: string, empresa: string, autor: string, dados: z.input<typeof obraEntrada>) {
    const { motivoPrazo, ...d } = obraEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const obras = await tx.listar<Obra>("obra", empresa);
      const atual = d.id ? obras.find((o) => o.id === d.id) : undefined;
      if (d.id && !atual) throw new ErroConstrutora("Obra não encontrada.");
      if (obras.some((o) => o.codigo.toUpperCase() === d.codigo.toUpperCase() && o.id !== d.id))
        throw new ErroConstrutora("Já existe uma obra com este código.");
      if (atual && atual.tipo !== d.tipo && (await this.doObra<Unidade>(tx, "unidade", empresa, atual.id)).length)
        throw new ErroConstrutora("A obra já tem unidades à venda: o tipo não pode mudar.");
      const obra: Obra = {
        ...d,
        // Edição sem o bloco de controle mantém a configuração atual (não volta ao padrão).
        controleOrcamento: d.controleOrcamento ?? atual?.controleOrcamento,
        id: d.id ?? randomUUID(),
        empresaId: empresa,
        status: atual?.status ?? "planejada",
        inicioReal: atual?.inicioReal ?? null,
        fimReal: atual?.fimReal ?? null,
        entregueEm: atual?.entregueEm ?? null,
        historicoStatus: atual?.historicoStatus ?? [],
        autor,
        atualizadaEm: this.instante(),
      };
      const c = await this.cronogramaDe(tx, obra.id);
      if (atual && (atual.inicioPrevisto !== obra.inicioPrevisto || atual.fimPrevisto !== obra.fimPrevisto)) {
        if (!motivoPrazo) throw new ErroConstrutora("Mudança de prazo da obra exige motivo.");
        c.historico.push({
          id: randomUUID(),
          em: this.instante(),
          autor,
          motivo: motivoPrazo,
          tipo: "obra",
          tarefaId: null,
          descricao: `Prazo contratual: início ${atual.inicioPrevisto} → ${obra.inicioPrevisto}, fim ${atual.fimPrevisto} → ${obra.fimPrevisto}`,
          fimAntes: atual.fimPrevisto,
          fimDepois: obra.fimPrevisto,
        });
      }
      await tx.salvar("obra", obra.id, empresa, obra);
      await tx.salvar("cronograma", obra.id, empresa, c);
      return obra;
    });
  }
  async alterarStatusObra(
    tenant: string,
    empresa: string,
    autor: string,
    obraId: string,
    para: StatusObra,
    motivo?: string,
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      if (obra.status === para) return { obra, mudou: false };
      if (!TRANSICOES_OBRA[obra.status].includes(para))
        throw new ErroConstrutora(`Não é possível passar de ${obra.status} para ${para}.`);
      if (para === "paralisada" && !motivo) throw new ErroConstrutora("Paralisação exige motivo.");
      const hoje = this.hoje();
      if (para === "em_andamento" && !obra.inicioReal) obra.inicioReal = hoje;
      if (para === "concluida") obra.fimReal = hoje;
      if (para === "entregue") obra.entregueEm = hoje;
      obra.historicoStatus.push({ de: obra.status, para, em: this.instante(), autor, motivo: motivo ?? null });
      obra.status = para;
      obra.atualizadaEm = this.instante();
      await tx.salvar("obra", obra.id, empresa, obra);
      return { obra, mudou: true };
    });
  }

  async operacaoInteligencia(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obras = await tx.listar<Obra>("obra", empresa);
      const orcamentos = await tx.listar<Orcamento>("orcamento", empresa);
      const compras = await tx.listar<Compra>("compra", empresa);
      const medicoes = await tx.listar<Medicao>("medicao", empresa);
      return resumirOperacao(obras, orcamentos, compras, medicoes);
    });
  }

  // ----- Catálogo SINAPI -----
  async importarSinapi(
    tenant: string,
    texto: string,
    opcoes: { uf: string; mes: string; desoneracao: Desoneracao; tipoPadrao: TipoSinapi },
  ) {
    const leitura = lerTabelaSinapi(texto, opcoes);
    const importados = leitura.itens.length ? await this.sinapi.importar(tenant, leitura.itens) : 0;
    return { importados, ignoradas: leitura.ignoradas, diagnosticos: leitura.diagnosticos };
  }

  // ----- Orçamento -----
  async orcamentos(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      return (await this.doObra<Orcamento>(tx, "orcamento", empresa, obraId)).sort((a, b) => b.versao - a.versao);
    });
  }
  /** Abre uma nova versão em rascunho a partir da última (ou com as etapas padrão). Idempotente. */
  async novaVersaoOrcamento(tenant: string, empresa: string, autor: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      const versoes = (await this.doObra<Orcamento>(tx, "orcamento", empresa, obraId)).sort(
        (a, b) => b.versao - a.versao,
      );
      const aberto = versoes.find((o) => o.status === "rascunho");
      if (aberto) return { orcamento: aberto, nova: false };
      const ultima = versoes[0];
      const agora = this.instante();
      const etapas: EtapaOrcamento[] = ultima
        ? structuredClone(ultima.etapas)
        : ETAPAS_PADRAO.map((nome, ordem) => ({ id: randomUUID(), nome, ordem, itens: [], totalCentavos: 0 }));
      const bdi = ultima?.bdi ?? BDI_PADRAO;
      const orcamento = this.totalizar({
        id: randomUUID(),
        obraId,
        versao: (ultima?.versao ?? 0) + 1,
        status: "rascunho",
        bdi,
        bdiPercentual: 0,
        etapas,
        custoDiretoCentavos: 0,
        precoVendaCentavos: 0,
        autor,
        criadoEm: agora,
        atualizadoEm: agora,
        aprovadoPor: null,
        aprovadoEm: null,
      });
      await tx.salvar("orcamento", orcamento.id, empresa, orcamento);
      return { orcamento, nova: true };
    });
  }
  private totalizar(o: Orcamento): Orcamento {
    for (const e of o.etapas) {
      for (const i of e.itens) i.totalCentavos = totalItem(i.quantidade, i.precoUnitarioCentavos);
      e.totalCentavos = e.itens.reduce((s, i) => s + i.totalCentavos, 0);
    }
    o.bdiPercentual = calcularBdi(o.bdi);
    o.custoDiretoCentavos = o.etapas.reduce((s, e) => s + e.totalCentavos, 0);
    o.precoVendaCentavos = comBdi(o.custoDiretoCentavos, o.bdiPercentual);
    return o;
  }
  async salvarRascunho(tenant: string, empresa: string, autor: string, dados: z.input<typeof rascunhoEntrada>) {
    const d = rascunhoEntrada.parse(dados);
    // Preço de item SINAPI vem sempre do catálogo importado, não da tela.
    const precosSinapi = new Map<string, { preco: number; tipo: TipoSinapi; unidade: string }>();
    for (const e of d.etapas)
      for (const i of e.itens) {
        if (i.origem.tipo !== "sinapi") continue;
        const k = JSON.stringify(i.origem);
        if (precosSinapi.has(k)) continue;
        const ref = await this.sinapi.obter(tenant, i.origem);
        if (!ref)
          throw new ErroConstrutora(
            `Código SINAPI ${i.origem.codigo} não está no catálogo ${i.origem.uf} ${i.origem.mes} (${i.origem.desoneracao === "desonerado" ? "desonerado" : "não desonerado"}).`,
          );
        precosSinapi.set(k, { preco: ref.precoCentavos, tipo: ref.tipo, unidade: ref.unidade });
      }
    return this.repo.transacao(tenant, async (tx) => {
      const atual = await this.registroDaObra<Orcamento>(
        tx,
        "orcamento",
        empresa,
        d.orcamentoId,
        "Versão do orçamento",
      );
      if (atual.status !== "rascunho") throw new ErroConstrutora("Só a versão em rascunho pode ser editada.");
      const etapasAtuais = new Set(atual.etapas.map((e) => e.id));
      const itensAtuais = new Set(atual.etapas.flatMap((e) => e.itens.map((i) => i.id)));
      const vistos = new Set<string>();
      const etapas: EtapaOrcamento[] = d.etapas.map((e, ordem) => {
        if (e.id && !etapasAtuais.has(e.id)) throw new ErroConstrutora("Etapa não pertence a esta versão.");
        const itens: ItemOrcamento[] = e.itens.map((i) => {
          if (i.id && !itensAtuais.has(i.id)) throw new ErroConstrutora("Item não pertence a esta versão.");
          const id = i.id ?? randomUUID();
          if (vistos.has(id)) throw new ErroConstrutora("Item repetido no orçamento.");
          vistos.add(id);
          const ref = i.origem.tipo === "sinapi" ? precosSinapi.get(JSON.stringify(i.origem)) : undefined;
          return {
            id,
            tipo: ref?.tipo ?? i.tipo,
            codigo: i.origem.tipo === "sinapi" ? i.origem.codigo : i.codigo || null,
            descricao: i.descricao,
            unidade: ref?.unidade ?? i.unidade,
            quantidade: i.quantidade,
            precoUnitarioCentavos: ref?.preco ?? i.precoUnitarioCentavos,
            totalCentavos: 0,
            origem: i.origem,
          };
        });
        return { id: e.id ?? randomUUID(), nome: e.nome, ordem, itens, totalCentavos: 0 };
      });
      if (new Set(etapas.map((e) => e.id)).size !== etapas.length) throw new ErroConstrutora("Etapa repetida.");
      const orcamento = this.totalizar({ ...atual, bdi: d.bdi, etapas, autor, atualizadoEm: this.instante() });
      await tx.salvar("orcamento", orcamento.id, empresa, orcamento);
      return orcamento;
    });
  }
  async aprovarOrcamento(tenant: string, empresa: string, autor: string, orcamentoId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const o = await this.registroDaObra<Orcamento>(tx, "orcamento", empresa, orcamentoId, "Versão do orçamento");
      if (o.status === "aprovado") return { orcamento: o, mudou: false };
      if (o.status !== "rascunho") throw new ErroConstrutora("Versão substituída não pode ser aprovada.");
      if (!o.etapas.some((e) => e.itens.length))
        throw new ErroConstrutora("Orçamento sem itens não pode ser aprovado.");
      const itens = new Set(o.etapas.flatMap((e) => e.itens.map((i) => i.id)));
      const medidos = (await this.doObra<Medicao>(tx, "medicao", empresa, o.obraId)).flatMap((m) =>
        m.itens.map((i) => i.itemId),
      );
      if (medidos.some((id) => !itens.has(id)))
        throw new ErroConstrutora(
          "Item já medido não pode sair do orçamento. Zere a quantidade restante em vez de excluir.",
        );
      const anterior = await this.orcamentoAprovado(tx, empresa, o.obraId);
      if (anterior) {
        anterior.status = "substituido";
        await tx.salvar("orcamento", anterior.id, empresa, anterior);
      }
      o.status = "aprovado";
      o.aprovadoPor = autor;
      o.aprovadoEm = this.instante();
      await tx.salvar("orcamento", o.id, empresa, o);
      return { orcamento: o, mudou: true };
    });
  }

  // ----- Cronograma -----
  async cronograma(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      return visaoCronograma(obra, await this.cronogramaDe(tx, obraId), this.hoje());
    });
  }
  async salvarTarefa(tenant: string, empresa: string, autor: string, dados: z.input<typeof tarefaEntrada>) {
    const d = tarefaEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      const c = await this.cronogramaDe(tx, obra.id);
      const atual = d.id ? c.tarefas.find((t) => t.id === d.id) : undefined;
      if (d.id && !atual) throw new ErroConstrutora("Tarefa não encontrada.");
      if (d.etapaId) {
        const etapas = new Set(
          (await this.doObra<Orcamento>(tx, "orcamento", empresa, obra.id)).flatMap((o) => o.etapas.map((e) => e.id)),
        );
        if (!etapas.has(d.etapaId)) throw new ErroConstrutora("Etapa não existe no orçamento desta obra.");
      }
      const tarefa: Tarefa = {
        id: atual?.id ?? randomUUID(),
        nome: d.nome,
        etapaId: d.etapaId,
        duracaoDias: d.duracaoDias,
        predecessoras: d.predecessoras,
        percentual: atual?.percentual ?? 0,
        inicioReal: atual?.inicioReal ?? null,
        fimReal: atual?.fimReal ?? null,
      };
      const fimAntes = fimProjeto(obra, c.tarefas);
      const tarefas = atual ? c.tarefas.map((t) => (t.id === tarefa.id ? tarefa : t)) : [...c.tarefas, tarefa];
      const fimDepois = fimProjeto(obra, tarefas); // recusa ciclo e predecessora inexistente
      const mudouPrazo =
        !atual ||
        atual.duracaoDias !== tarefa.duracaoDias ||
        [...atual.predecessoras].sort().join() !== [...tarefa.predecessoras].sort().join();
      if (c.linhaBase && mudouPrazo) {
        if (!d.motivo) throw new ErroConstrutora("Depois da linha de base, mudança de prazo exige motivo.");
        const descricao = !atual
          ? `Nova tarefa ${tarefa.nome} (${tarefa.duracaoDias} dias)`
          : atual.duracaoDias !== tarefa.duracaoDias
            ? `Duração de ${tarefa.nome}: ${atual.duracaoDias} → ${tarefa.duracaoDias} dias`
            : `Dependências de ${tarefa.nome} alteradas`;
        c.historico.push(this.mudanca(autor, d.motivo, "tarefa", tarefa.id, descricao, fimAntes, fimDepois));
      }
      c.tarefas = tarefas;
      await tx.salvar("cronograma", obra.id, empresa, c);
      return visaoCronograma(obra, c, this.hoje());
    });
  }
  private mudanca(
    autor: string,
    motivo: string,
    tipo: MudancaPrazo["tipo"],
    tarefaId: string | null,
    descricao: string,
    fimAntes: string | null,
    fimDepois: string | null,
  ): MudancaPrazo {
    return { id: randomUUID(), em: this.instante(), autor, motivo, tipo, tarefaId, descricao, fimAntes, fimDepois };
  }
  async removerTarefa(
    tenant: string,
    empresa: string,
    autor: string,
    obraId: string,
    tarefaId: string,
    motivo?: string,
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const c = await this.cronogramaDe(tx, obraId);
      const t = c.tarefas.find((x) => x.id === tarefaId);
      if (!t) throw new ErroConstrutora("Tarefa não encontrada.");
      const dependentes = c.tarefas.filter((x) => x.predecessoras.includes(tarefaId));
      if (dependentes.length)
        throw new ErroConstrutora(`Outras tarefas dependem desta: ${dependentes.map((x) => x.nome).join(", ")}.`);
      const tarefas = c.tarefas.filter((x) => x.id !== tarefaId);
      if (c.linhaBase) {
        if (!motivo) throw new ErroConstrutora("Depois da linha de base, mudança de prazo exige motivo.");
        c.historico.push(
          this.mudanca(
            autor,
            motivo,
            "remocao",
            t.id,
            `Tarefa removida: ${t.nome}`,
            fimProjeto(obra, c.tarefas),
            fimProjeto(obra, tarefas),
          ),
        );
      }
      c.tarefas = tarefas;
      await tx.salvar("cronograma", obraId, empresa, c);
      return visaoCronograma(obra, c, this.hoje());
    });
  }
  /** Congela o cronograma atual como linha de base. Refazer exige motivo e fica no histórico. */
  async definirLinhaBase(tenant: string, empresa: string, autor: string, obraId: string, motivo?: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const c = await this.cronogramaDe(tx, obraId);
      if (!c.tarefas.length) throw new ErroConstrutora("Cadastre as tarefas antes de definir a linha de base.");
      const v = visaoCronograma(obra, c, this.hoje());
      if (c.linhaBase) {
        if (!motivo) throw new ErroConstrutora("Refazer a linha de base exige motivo.");
        c.historico.push(
          this.mudanca(
            autor,
            motivo,
            "linha_base",
            null,
            `Nova linha de base: fim ${c.linhaBase.fim} → ${v.fim}`,
            c.linhaBase.fim,
            v.fim,
          ),
        );
      }
      c.linhaBase = {
        definidaEm: this.instante(),
        autor,
        inicio: v.inicio,
        fim: v.fim ?? v.inicio,
        tarefas: v.tarefas.map((t) => ({
          id: t.id,
          etapaId: t.etapaId,
          inicio: t.inicio,
          fim: t.fim,
          duracao: t.duracaoDias,
        })),
      };
      await tx.salvar("cronograma", obraId, empresa, c);
      return visaoCronograma(obra, c, this.hoje());
    });
  }
  async atualizarProgresso(tenant: string, empresa: string, dados: z.input<typeof progressoEntrada>) {
    const d = progressoEntrada.parse(dados);
    const hoje = this.hoje();
    if ((d.inicioReal && d.inicioReal > hoje) || (d.fimReal && d.fimReal > hoje))
      throw new ErroConstrutora("Datas reais não podem estar no futuro.");
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      const c = await this.cronogramaDe(tx, obra.id);
      const t = c.tarefas.find((x) => x.id === d.tarefaId);
      if (!t) throw new ErroConstrutora("Tarefa não encontrada.");
      t.percentual = d.percentual;
      if (d.inicioReal !== undefined) t.inicioReal = d.inicioReal;
      if (d.fimReal !== undefined) t.fimReal = d.fimReal;
      if (t.percentual > 0 && !t.inicioReal) t.inicioReal = hoje;
      if (t.percentual >= 100 && !t.fimReal) t.fimReal = hoje;
      if (t.percentual < 100) t.fimReal = null;
      if (t.inicioReal && t.fimReal && t.fimReal < t.inicioReal)
        throw new ErroConstrutora("Fim real antes do início real.");
      await tx.salvar("cronograma", obra.id, empresa, c);
      return visaoCronograma(obra, c, hoje);
    });
  }

  // ----- Diário de obra -----
  async diarios(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      return (await this.doObra<Diario>(tx, "diario", empresa, obraId)).sort((a, b) => b.data.localeCompare(a.data));
    });
  }
  async registrarDiario(tenant: string, empresa: string, autor: string, dados: z.input<typeof diarioEntrada>) {
    const d = diarioEntrada.parse(dados);
    if (d.data > this.hoje()) throw new ErroConstrutora("O diário não pode ter data futura.");
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      if (obra.status === "planejada" || obra.status === "entregue")
        throw new ErroConstrutora("Diário só para obra iniciada e ainda não entregue.");
      const atual = (await this.doObra<Diario>(tx, "diario", empresa, obra.id)).find((x) => x.data === d.data);
      if (atual?.status === "assinado") throw new ErroConstrutora("Diário assinado não pode ser alterado.");
      const diario: Diario = {
        ...d,
        id: atual?.id ?? randomUUID(),
        status: "rascunho",
        autor,
        atualizadoEm: this.instante(),
        assinatura: null,
      };
      await tx.salvar("diario", diario.id, empresa, diario);
      return diario;
    });
  }
  /** Assinatura eletrônica simples interna, pelo usuário com alçada técnica. Depois disso, imutável. */
  async assinarDiario(tenant: string, empresa: string, usuario: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.registroDaObra<Diario>(tx, "diario", empresa, id, "Página do diário");
      if (d.status === "assinado") return d;
      const obra = await this.obra(tx, empresa, d.obraId);
      d.status = "assinado";
      d.assinatura = {
        usuario,
        responsavelNome: obra.responsavelTecnico.nome,
        responsavelRegistro: obra.responsavelTecnico.registro,
        em: this.instante(),
      };
      await tx.salvar("diario", d.id, empresa, d);
      return d;
    });
  }

  // ----- Medições -----
  async medicoes(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      return (await this.doObra<Medicao>(tx, "medicao", empresa, obraId)).sort((a, b) => b.numero - a.numero);
    });
  }
  async salvarMedicao(tenant: string, empresa: string, autor: string, dados: z.input<typeof medicaoEntrada>) {
    const d = medicaoEntrada.parse(dados);
    if (d.periodoFim > this.hoje()) throw new ErroConstrutora("O período medido não pode terminar no futuro.");
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      const orc = await this.orcamentoAprovado(tx, empresa, obra.id);
      if (!orc) throw new ErroConstrutora("Aprove o orçamento antes de medir.");
      const todas = await this.doObra<Medicao>(tx, "medicao", empresa, obra.id);
      const atual = d.id ? todas.find((m) => m.id === d.id) : undefined;
      if (d.id && !atual) throw new ErroConstrutora("Medição não encontrada.");
      if (atual && atual.status !== "rascunho") throw new ErroConstrutora("Só medição em rascunho pode ser editada.");
      const aberta = todas.find((m) => (m.status === "rascunho" || m.status === "enviada") && m.id !== d.id);
      if (aberta) throw new ErroConstrutora(`A medição nº ${aberta.numero} ainda está em aberto.`);
      const fechadas = todas.filter((m) => m.status === "aprovada" || m.status === "paga");
      const ultimoFim = fechadas.map((m) => m.periodoFim).reduce((a, b) => maiorData(a, b), "");
      if (ultimoFim && d.periodoInicio <= ultimoFim)
        throw new ErroConstrutora(`O período precisa começar depois de ${ultimoFim} (última medição aprovada).`);
      const itensOrc = new Map(orc.etapas.flatMap((e) => e.itens.map((i) => [i.id, { ...i, etapaId: e.id }] as const)));
      const anterior = new Map<string, number>();
      for (const m of fechadas)
        for (const i of m.itens) anterior.set(i.itemId, Math.max(anterior.get(i.itemId) ?? 0, i.percentualAcumulado));
      if (new Set(d.itens.map((i) => i.itemId)).size !== d.itens.length)
        throw new ErroConstrutora("Item repetido na medição.");
      const itens: ItemMedicao[] = [];
      for (const e of d.itens) {
        const i = itensOrc.get(e.itemId);
        if (!i) throw new ErroConstrutora("Item não está no orçamento aprovado.");
        const ant = anterior.get(e.itemId) ?? 0;
        if (e.percentualAcumulado < ant)
          throw new ErroConstrutora(`${i.descricao}: o acumulado não pode ser menor que o já medido (${ant}%).`);
        const periodo = arred4(e.percentualAcumulado - ant);
        if (periodo === 0) continue;
        itens.push({
          itemId: i.id,
          etapaId: i.etapaId,
          descricao: i.descricao,
          unidade: i.unidade,
          quantidadeOrcada: i.quantidade,
          precoUnitarioCentavos: i.precoUnitarioCentavos,
          percentualAnterior: ant,
          percentualAcumulado: e.percentualAcumulado,
          percentualPeriodo: periodo,
          valorCentavos: Math.round((i.totalCentavos * periodo) / 100),
        });
      }
      if (!itens.length) throw new ErroConstrutora("Nenhum item com avanço no período.");
      const valor = itens.reduce((s, i) => s + i.valorCentavos, 0);
      const agora = this.instante();
      const medicao: Medicao = {
        id: atual?.id ?? randomUUID(),
        obraId: obra.id,
        numero: atual?.numero ?? Math.max(0, ...todas.map((m) => m.numero)) + 1,
        orcamentoId: orc.id,
        periodoInicio: d.periodoInicio,
        periodoFim: d.periodoFim,
        itens,
        valorCentavos: valor,
        valorComBdiCentavos: comBdi(valor, orc.bdiPercentual),
        status: "rascunho",
        // Quem salvou por último é quem mediu: é essa pessoa que não pode aprovar.
        medidoPor: autor,
        criadaEm: atual?.criadaEm ?? agora,
        enviadaEm: null,
        aprovadaPor: null,
        aprovadaEm: null,
        pagaPor: null,
        pagaEm: null,
        referenciaPagamento: null,
        devolucoes: atual?.devolucoes ?? [],
      };
      await tx.salvar("medicao", medicao.id, empresa, medicao);
      return medicao;
    });
  }
  async enviarMedicao(tenant: string, empresa: string, autor: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const m = await this.registroDaObra<Medicao>(tx, "medicao", empresa, id, "Medição");
      if (m.status !== "rascunho") return { medicao: m, mudou: false };
      if (m.medidoPor !== autor) throw new ErroConstrutora("Só quem mediu envia a medição para aprovação.");
      m.status = "enviada";
      m.enviadaEm = this.instante();
      await tx.salvar("medicao", m.id, empresa, m);
      return { medicao: m, mudou: true };
    });
  }
  /** Aprovação única, por pessoa identificada e diferente de quem mediu. */
  async aprovarMedicao(tenant: string, empresa: string, aprovador: string | null, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const m = await this.registroDaObra<Medicao>(tx, "medicao", empresa, id, "Medição");
      if (!aprovador) throw new ErroConstrutora("Aprovação de medição exige usuário identificado.");
      if (m.status === "aprovada" || m.status === "paga") throw new ErroConstrutora("Medição já aprovada.");
      if (m.status !== "enviada") throw new ErroConstrutora("Envie a medição antes de aprovar.");
      if (m.medidoPor === aprovador) throw new ErroConstrutora("Quem mediu não pode aprovar a mesma medição.");
      m.status = "aprovada";
      m.aprovadaPor = aprovador;
      m.aprovadaEm = this.instante();
      await tx.salvar("medicao", m.id, empresa, m);
      return m;
    });
  }
  async devolverMedicao(tenant: string, empresa: string, autor: string, id: string, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const m = await this.registroDaObra<Medicao>(tx, "medicao", empresa, id, "Medição");
      if (m.status !== "enviada") throw new ErroConstrutora("Só medição enviada pode ser devolvida.");
      if (m.medidoPor === autor) throw new ErroConstrutora("Quem mediu não pode devolver a própria medição.");
      m.status = "rascunho";
      m.enviadaEm = null;
      m.devolucoes.push({ em: this.instante(), autor, motivo });
      await tx.salvar("medicao", m.id, empresa, m);
      return m;
    });
  }
  async pagarMedicao(tenant: string, empresa: string, autor: string, id: string, referencia: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const m = await this.registroDaObra<Medicao>(tx, "medicao", empresa, id, "Medição");
      if (m.status === "paga") return { medicao: m, mudou: false };
      if (m.status !== "aprovada") throw new ErroConstrutora("Só medição aprovada pode ser paga.");
      m.status = "paga";
      m.pagaPor = autor;
      m.pagaEm = this.instante();
      m.referenciaPagamento = referencia;
      await tx.salvar("medicao", m.id, empresa, m);
      return { medicao: m, mudou: true };
    });
  }

  // ----- Compras e custos -----
  async compras(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      return (await this.doObra<Compra>(tx, "compra", empresa, obraId)).sort((a, b) => b.numero - a.numero);
    });
  }
  async registrarCompra(tenant: string, empresa: string, autor: string, dados: z.input<typeof compraEntrada>) {
    const d = compraEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      const todas = await this.doObra<Compra>(tx, "compra", empresa, obra.id);
      const repetida = (await tx.listar<Compra>("compra", empresa)).find((c) => c.chave === d.chave);
      if (repetida) return { compra: repetida, nova: false };
      const orc = await this.orcamentoAprovado(tx, empresa, obra.id);
      if (!orc) throw new ErroConstrutora("Aprove o orçamento antes de lançar compras: o custo precisa de etapa.");
      const etapa = orc.etapas.find((e) => e.id === d.etapaId);
      if (!etapa) throw new ErroConstrutora("Etapa não está no orçamento aprovado.");
      if (d.itemId && !etapa.itens.some((i) => i.id === d.itemId))
        throw new ErroConstrutora("Item não pertence a esta etapa.");
      const config = obra.controleOrcamento ?? CONTROLE_ORCAMENTO_PADRAO;
      const avaliacao = avaliarCompraNoOrcamento(orc.etapas, todas, etapa.id, d.valorCentavos, config);
      if (avaliacao.bloqueia && !d.justificativaEstouro)
        throw new ErroConstrutora(
          `Esta compra estoura o orçamento da etapa ${etapa.nome} em R$ ${(avaliacao.excedenteCentavos / 100).toFixed(2).replace(".", ",")}. Informe a justificativa do estouro.`,
        );
      const agora = this.instante();
      const compra: Compra = {
        id: randomUUID(),
        chave: d.chave,
        obraId: obra.id,
        numero: Math.max(0, ...todas.map((c) => c.numero)) + 1,
        etapaId: d.etapaId,
        itemId: d.itemId,
        fornecedor: d.fornecedor,
        descricao: d.descricao,
        valorCentavos: d.valorCentavos,
        data: d.data,
        documento: d.documento,
        status: d.recebida ? "recebido" : "pedido",
        autor,
        criadaEm: agora,
        recebidaEm: d.recebida ? agora : null,
        canceladaEm: null,
        motivoCancelamento: null,
        entregaPrevista: d.recebida ? null : d.entregaPrevista,
        recebidaNaData: d.recebida ? d.data : null,
        reprogramacoesEntrega: [],
        orcamento: {
          situacao: avaliacao.situacao,
          consumoPct: avaliacao.consumoPct,
          excedenteCentavos: avaliacao.excedenteCentavos,
          justificativaEstouro: avaliacao.situacao === "estourado" ? (d.justificativaEstouro ?? null) : null,
        },
      };
      await tx.salvar("compra", compra.id, empresa, compra);
      return { compra, nova: true };
    });
  }
  async receberCompra(
    tenant: string,
    empresa: string,
    id: string,
    documento: z.input<typeof documentoEntrada>,
    data?: string,
  ) {
    const doc = documentoEntrada.parse(documento);
    return this.repo.transacao(tenant, async (tx) => {
      const c = await this.registroDaObra<Compra>(tx, "compra", empresa, id, "Compra");
      if (c.status === "recebido") return { compra: c, mudou: false };
      if (c.status === "cancelado") throw new ErroConstrutora("Compra cancelada.");
      c.status = "recebido";
      c.documento = doc;
      if (data) c.data = data;
      c.recebidaEm = this.instante();
      c.recebidaNaData = this.hoje();
      await tx.salvar("compra", c.id, empresa, c);
      return { compra: c, mudou: true };
    });
  }
  async cancelarCompra(tenant: string, empresa: string, id: string, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const c = await this.registroDaObra<Compra>(tx, "compra", empresa, id, "Compra");
      if (c.status === "cancelado") return c;
      c.status = "cancelado";
      c.canceladaEm = this.instante();
      c.motivoCancelamento = motivo;
      await tx.salvar("compra", c.id, empresa, c);
      return c;
    });
  }

  /** Muda a previsão de entrega de um pedido, guardando de onde veio, para onde foi e o motivo. */
  async reprogramarEntrega(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    novaData: string,
    motivoTexto: string,
  ) {
    const nova = data.parse(novaData);
    const m = motivo.parse(motivoTexto);
    return this.repo.transacao(tenant, async (tx) => {
      const c = await this.registroDaObra<Compra>(tx, "compra", empresa, id, "Compra");
      if (c.status !== "pedido") throw new ErroConstrutora("Só pedido em aberto tem entrega a reprogramar.");
      if ((c.entregaPrevista ?? null) === nova) return c;
      c.reprogramacoesEntrega = [
        ...(c.reprogramacoesEntrega ?? []),
        { de: c.entregaPrevista ?? null, para: nova, motivo: m, autor, em: this.instante() },
      ];
      c.entregaPrevista = nova;
      await tx.salvar("compra", c.id, empresa, c);
      return c;
    });
  }
  /** Painel de entregas de material da obra: pendentes, atrasadas e pontualidade por fornecedor. */
  async entregasMateriais(tenant: string, empresa: string, obraId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      await this.obra(tx, empresa, obraId);
      const compras = await this.doObra<Compra>(tx, "compra", empresa, obraId);
      return painelEntregas(compras, this.hoje());
    });
  }

  // ----- Indicadores (curva S e EVM) -----
  private async dadosIndicadores(tx: Tx, empresa: string, obra: Obra, dataStatus: string) {
    const c = await this.cronogramaDe(tx, obra.id);
    const orc = await this.orcamentoAprovado(tx, empresa, obra.id);
    const medicoes = (await this.doObra<Medicao>(tx, "medicao", empresa, obra.id)).filter(
      (m) => m.status === "aprovada" || m.status === "paga",
    );
    const todasCompras = await this.doObra<Compra>(tx, "compra", empresa, obra.id);
    const custos = todasCompras.filter((x) => x.status === "recebido");
    const visao = visaoCronograma(obra, c, this.hoje());
    const avisos: string[] = [];
    if (!orc) avisos.push("Sem orçamento aprovado: não há valor planejado.");
    if (!c.linhaBase) avisos.push("Sem linha de base: a curva prevista usa o cronograma atual.");
    // Sem linha de base, a previsão parte do cronograma atual para não deixar a tela vazia.
    const tarefasBase = c.linhaBase
      ? c.linhaBase.tarefas
      : visao.tarefas.map((t) => ({
          id: t.id,
          etapaId: t.etapaId,
          inicio: t.inicio,
          fim: t.fim,
          duracao: t.duracaoDias,
        }));
    const entrada = {
      tarefas: tarefasBase
        .filter((t): t is typeof t & { etapaId: string } => !!t.etapaId)
        .map((t) => ({ etapaId: t.etapaId, inicio: t.inicio, duracao: t.duracao })),
      valorEtapas: Object.fromEntries((orc?.etapas ?? []).map((e) => [e.id, e.totalCentavos])),
      medicoes: medicoes.map((m) => ({ data: m.periodoFim, valorCentavos: m.valorCentavos })),
      custos: custos.map((x) => ({ data: x.data, valorCentavos: x.valorCentavos })),
      dataStatus,
    };
    const evm = calcularEvm(entrada);
    if (evm.semCronogramaCentavos > 0)
      avisos.push("Há etapas orçadas sem tarefa no cronograma: ficam fora do valor planejado.");
    const porEtapa = (orc?.etapas ?? []).map((e) => ({
      etapaId: e.id,
      nome: e.nome,
      orcadoCentavos: e.totalCentavos,
      medidoCentavos: medicoes.reduce(
        (s, m) => s + m.itens.filter((i) => i.etapaId === e.id).reduce((x, i) => x + i.valorCentavos, 0),
        0,
      ),
      custoCentavos: custos.filter((x) => x.etapaId === e.id).reduce((s, x) => s + x.valorCentavos, 0),
    }));
    // Orçado × comprometido × realizado, com a situação da etapa pela configuração da obra.
    const controle = controleOrcamentario(
      orc?.etapas ?? [],
      todasCompras,
      obra.controleOrcamento ?? CONTROLE_ORCAMENTO_PADRAO,
    );
    const porEtapaComControle = porEtapa.map((l) => {
      const c = controle.find((x) => x.etapaId === l.etapaId);
      return {
        ...l,
        comprometidoCentavos: c?.comprometidoCentavos ?? 0,
        saldoCentavos: c?.saldoCentavos ?? l.orcadoCentavos,
        consumoPct: c?.consumoPct ?? null,
        situacao: c?.situacao ?? "ok",
      };
    });
    const estouradas = porEtapaComControle.filter((l) => l.situacao === "estourado").length;
    if (estouradas) avisos.push(`${estouradas} etapa(s) com comprometido + realizado acima do orçado.`);
    return { evm, curva: curvaS(entrada), porEtapa: porEtapaComControle, avisos, visao, temLinhaBase: !!c.linhaBase };
  }
  async indicadores(tenant: string, empresa: string, obraId: string, dataStatus?: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, obraId);
      const { evm, curva, porEtapa, avisos } = await this.dadosIndicadores(
        tx,
        empresa,
        obra,
        dataStatus ?? this.hoje(),
      );
      return { evm, curva, porEtapa, avisos };
    });
  }

  /** Visão das obras com semáforo de prazo e de custo. */
  async painel(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obras = (await tx.listar<Obra>("obra", empresa)).sort((a, b) => a.codigo.localeCompare(b.codigo));
      const hoje = this.hoje();
      const linhas = [];
      for (const obra of obras) {
        const { evm, visao, temLinhaBase } = await this.dadosIndicadores(tx, empresa, obra, hoje);
        const atrasadas = visao.tarefas.filter(
          (t) => t.situacao === "atrasada" || t.situacao === "inicio_atrasado",
        ).length;
        linhas.push({
          obra,
          percentualPrevisto: evm.percentualPrevisto,
          percentualRealizado: evm.percentualRealizado,
          ontCentavos: evm.ontCentavos,
          crCentavos: evm.crCentavos,
          idc: evm.idc,
          idp: evm.idp,
          fimLinhaBase: visao.linhaBase?.fim ?? null,
          fimReplanejado: visao.fim,
          desvioFimDias: visao.desvioFimDias,
          tarefasAtrasadas: atrasadas,
          semaforoPrazo: semaforoPrazo(temLinhaBase, visao, evm, atrasadas, obra),
          semaforoCusto: semaforoCusto(evm),
        });
      }
      return linhas;
    });
  }

  // ----- Vendas na planta -----
  async unidades(tenant: string, empresa: string, obraId?: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Unidade>("unidade", empresa))
        .filter((u) => !obraId || u.obraId === obraId)
        .sort((a, b) => a.codigo.localeCompare(b.codigo, "pt-BR", { numeric: true })),
    );
  }
  async salvarUnidade(tenant: string, empresa: string, autor: string, dados: z.input<typeof unidadeEntrada>) {
    const d = unidadeEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const obra = await this.obra(tx, empresa, d.obraId);
      if (obra.tipo !== "casa_venda")
        throw new ErroConstrutora("Unidades à venda só em obra de casa própria para venda.");
      const todas = await this.doObra<Unidade>(tx, "unidade", empresa, obra.id);
      const atual = d.id ? todas.find((u) => u.id === d.id) : undefined;
      if (d.id && !atual) throw new ErroConstrutora("Unidade não encontrada.");
      if (todas.some((u) => u.codigo.toUpperCase() === d.codigo.toUpperCase() && u.id !== d.id))
        throw new ErroConstrutora("Já existe uma unidade com este código nesta obra.");
      if (
        atual &&
        atual.status !== "disponivel" &&
        (atual.precoTabelaCentavos !== d.precoTabelaCentavos || atual.mesBaseIncc !== d.mesBaseIncc)
      )
        throw new ErroConstrutora("Unidade reservada ou vendida: preço e mês-base estão congelados.");
      const unidade: Unidade = {
        ...d,
        id: atual?.id ?? randomUUID(),
        status: atual?.status ?? "disponivel",
        autor,
        atualizadaEm: this.instante(),
      };
      await tx.salvar("unidade", unidade.id, empresa, unidade);
      return unidade;
    });
  }
  async inccs(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Incc>("incc", empresa)).sort((a, b) => b.mes.localeCompare(a.mes)),
    );
  }
  /** INCC informado à mão nesta versão (próxima etapa: série 192 do BCB via mod-dados). */
  async informarIncc(tenant: string, empresa: string, autor: string, dados: z.input<typeof inccEntrada>) {
    const d = inccEntrada.parse(dados);
    if (d.mes > mesDe(this.hoje())) throw new ErroConstrutora("Índice de mês futuro não pode ser informado.");
    return this.repo.transacao(tenant, async (tx) => {
      const incc: Incc = { ...d, autor, em: this.instante() };
      await tx.salvar("incc", d.mes, empresa, incc);
      return incc;
    });
  }
  async simular(tenant: string, empresa: string, unidadeId: string, condicoes: z.input<typeof condicoesEntrada>) {
    return this.repo.transacao(tenant, async (tx) => {
      const u = await this.registroDaObra<Unidade>(tx, "unidade", empresa, unidadeId, "Unidade");
      const indices = await tx.listar<Incc>("incc", empresa);
      return { unidade: u, ...simularCondicoes(condicoes, u.mesBaseIncc, indices) };
    });
  }
  async propostas(tenant: string, empresa: string, obraId?: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Proposta>("proposta", empresa))
        .filter((p) => !obraId || p.obraId === obraId)
        .sort((a, b) => b.numero - a.numero),
    );
  }
  async expirarReservas(tenant: string, empresa: string, autor: string) {
    return this.repo.transacao(tenant, async (tx) => {
      let expiradas = 0;
      for (const p of await tx.listar<Proposta>("proposta", empresa)) {
        if (p.status !== "aberta" || !p.reservaAte || Date.parse(p.reservaAte) > this.agora().getTime()) continue;
        const u = await this.registroDaObra<Unidade>(tx, "unidade", empresa, p.unidadeId, "Unidade");
        p.status = "expirada";
        p.decididaEm = this.instante();
        p.decididaPor = autor;
        p.motivoRecusa = "Prazo de reserva encerrado.";
        if (u.status === "reservada") {
          u.status = "disponivel";
          await tx.salvar("unidade", u.id, empresa, u);
        }
        await tx.salvar("proposta", p.id, empresa, p);
        await tx.salvar("auditoria_reserva", randomUUID(), empresa, {
          acao: "reserva.expirada",
          propostaId: p.id,
          ator: autor,
          em: this.instante(),
        });
        expiradas++;
      }
      return { expiradas };
    });
  }
  async criarProposta(tenant: string, empresa: string, autor: string, dados: z.input<typeof propostaEntrada>) {
    const d = propostaEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const todas = await tx.listar<Proposta>("proposta", empresa);
      const repetida = todas.find((p) => p.chave === d.chave);
      if (repetida) return { proposta: repetida, nova: false };
      const u = await this.registroDaObra<Unidade>(tx, "unidade", empresa, d.unidadeId, "Unidade");
      if (u.status !== "disponivel") throw new ErroConstrutora("Unidade não está disponível.");
      const sim = simularCondicoes(d.condicoes, u.mesBaseIncc, await tx.listar<Incc>("incc", empresa));
      const proposta: Proposta = {
        id: randomUUID(),
        chave: d.chave,
        numero: Math.max(0, ...todas.map((p) => p.numero)) + 1,
        unidadeId: u.id,
        obraId: u.obraId,
        pessoaId: d.pessoaId,
        condicoes: condicoesEntrada.parse(d.condicoes),
        saldoChavesCentavos: sim.saldoChavesCentavos,
        mesBaseIncc: u.mesBaseIncc,
        status: "aberta",
        autor,
        criadaEm: this.instante(),
        reservaAte: new Date(this.agora().getTime() + d.reservaHoras * 3600000).toISOString(),
        decididaPor: null,
        decididaEm: null,
        motivoRecusa: null,
      };
      u.status = "reservada";
      await tx.salvar("unidade", u.id, empresa, u);
      await tx.salvar("proposta", proposta.id, empresa, proposta);
      return { proposta, nova: true };
    });
  }
  /** Contrato aprovado: unidade vendida e recebíveis gerados (uma única vez). */
  async aprovarProposta(tenant: string, empresa: string, autor: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const p = await this.registroDaObra<Proposta>(tx, "proposta", empresa, id, "Proposta");
      const existentes = (await tx.listar<Recebivel>("recebivel", empresa)).filter((r) => r.propostaId === p.id);
      if (p.status === "aprovada") return { proposta: p, recebiveis: existentes, mudou: false };
      if (p.status === "expirada" || (p.reservaAte && Date.parse(p.reservaAte) <= this.agora().getTime()))
        throw new ErroConstrutora("Reserva expirada; libere a unidade e registre uma nova proposta.");
      if (p.status !== "aberta") throw new ErroConstrutora("Proposta recusada não pode ser aprovada.");
      const u = await this.registroDaObra<Unidade>(tx, "unidade", empresa, p.unidadeId, "Unidade");
      const sim = simularCondicoes(p.condicoes, p.mesBaseIncc, []);
      const recebiveis: Recebivel[] = sim.parcelas.map((x) => ({
        id: randomUUID(),
        propostaId: p.id,
        unidadeId: u.id,
        obraId: p.obraId,
        tipo: x.tipo,
        numero: x.numero,
        vencimento: x.vencimento,
        valorBaseCentavos: x.valorBaseCentavos,
        mesBaseIncc: p.mesBaseIncc,
        status: "aberto",
      }));
      for (const r of recebiveis) await tx.salvar("recebivel", r.id, empresa, r);
      p.status = "aprovada";
      p.decididaPor = autor;
      p.decididaEm = this.instante();
      u.status = "vendida";
      await tx.salvar("proposta", p.id, empresa, p);
      await tx.salvar("unidade", u.id, empresa, u);
      return { proposta: p, recebiveis, mudou: true };
    });
  }
  async recusarProposta(tenant: string, empresa: string, autor: string, id: string, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const p = await this.registroDaObra<Proposta>(tx, "proposta", empresa, id, "Proposta");
      if (p.status === "recusada") return p;
      if (p.status !== "aberta") throw new ErroConstrutora("Proposta aprovada não pode ser recusada.");
      const u = await this.registroDaObra<Unidade>(tx, "unidade", empresa, p.unidadeId, "Unidade");
      p.status = "recusada";
      p.decididaPor = autor;
      p.decididaEm = this.instante();
      p.motivoRecusa = motivo;
      u.status = "disponivel";
      await tx.salvar("proposta", p.id, empresa, p);
      await tx.salvar("unidade", u.id, empresa, u);
      return p;
    });
  }
  /** Recebíveis com o valor corrigido pelo INCC informado até hoje. */
  async recebiveis(tenant: string, empresa: string, obraId?: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const indices = await tx.listar<Incc>("incc", empresa);
      return (await tx.listar<Recebivel>("recebivel", empresa))
        .filter((r) => !obraId || r.obraId === obraId)
        .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
        .map((r) => {
          const k = corrigirIncc(r.valorBaseCentavos, r.mesBaseIncc, r.vencimento, indices);
          return {
            ...r,
            valorCorrigidoCentavos: k.valorCentavos,
            fator: k.fator,
            mesIndice: k.mesIndice,
            provisorio: k.provisorio,
          };
        });
    });
  }

  // ----- Consultas para agentes -----
  /** Andamento da obra para o próprio cliente: sem valores, custos nem dados de terceiros. */
  async statusParaCliente(tenant: string, empresa: string, codigo: string, pessoaId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const obra = (await tx.listar<Obra>("obra", empresa)).find(
        (o) => o.codigo.toUpperCase() === codigo.toUpperCase(),
      );
      if (!obra) return { encontrada: false as const };
      const comprador = (await this.doObra<Proposta>(tx, "proposta", empresa, obra.id)).some(
        (p) => p.status === "aprovada" && p.pessoaId === pessoaId,
      );
      if (obra.clientePessoaId !== pessoaId && !comprador) return { encontrada: false as const };
      const { evm, visao } = await this.dadosIndicadores(tx, empresa, obra, this.hoje());
      const diarios = (await this.doObra<Diario>(tx, "diario", empresa, obra.id)).filter(
        (d) => d.status === "assinado",
      );
      const emCurso = visao.tarefas.filter((t) => t.situacao === "em_andamento").map((t) => t.nome);
      return {
        encontrada: true as const,
        codigo: obra.codigo,
        nome: obra.nome,
        status: obra.status,
        percentualConcluido: Math.round(evm.percentualRealizado),
        previsaoEntrega: obra.entregueEm ?? visao.fim ?? obra.fimPrevisto,
        prazoContratual: obra.fimPrevisto,
        etapasEmAndamento: emCurso.slice(0, 5),
        ultimoDiarioAssinado: diarios.map((d) => d.data).reduce((a, b) => maiorData(a, b), "") || null,
      };
    });
  }
  /** Tarefas atrasadas e as que começam nos próximos dias, das obras ativas. */
  async tarefasAtrasadas(tenant: string, empresa: string, filtro: { obraId?: string; diasAFrente: number }) {
    return this.repo.transacao(tenant, async (tx) => {
      const hoje = this.hoje();
      const limite = somarDias(hoje, filtro.diasAFrente);
      const obras = (await tx.listar<Obra>("obra", empresa)).filter(
        (o) => ativa(o.status) && (!filtro.obraId || o.id === filtro.obraId),
      );
      const itens = [];
      for (const obra of obras) {
        const v = visaoCronograma(obra, await this.cronogramaDe(tx, obra.id), hoje);
        for (const t of v.tarefas) {
          const atrasada = t.situacao === "atrasada" || t.situacao === "inicio_atrasado";
          const proxima = t.situacao === "a_iniciar" && t.inicio <= limite;
          if (!atrasada && !proxima) continue;
          itens.push({
            obraId: obra.id,
            obraCodigo: obra.codigo,
            tarefa: t.nome,
            inicio: t.inicio,
            fim: t.fim,
            situacao: t.situacao,
            diasAtraso:
              t.situacao === "atrasada"
                ? diasEntre(t.fim, hoje)
                : t.situacao === "inicio_atrasado"
                  ? diasEntre(t.inicio, hoje)
                  : 0,
            critica: t.critica,
            percentual: t.percentual,
          });
        }
      }
      return itens.sort((a, b) => b.diasAtraso - a.diasAtraso || a.inicio.localeCompare(b.inicio));
    });
  }
}

function semaforoPrazo(
  temLinhaBase: boolean,
  v: VisaoCronograma,
  evm: IndicadoresEvm,
  atrasadas: number,
  obra: Obra,
): Semaforo {
  if (!ativa(obra.status)) return obra.fimReal && obra.fimReal > obra.fimPrevisto ? "amarelo" : "verde";
  if (!temLinhaBase || !v.linhaBase) return "sem_dados";
  const desvio = v.desvioFimDias ?? 0;
  const tolerancia = Math.max(7, Math.round(diasEntre(v.linhaBase.inicio, v.linhaBase.fim) * 0.1));
  if (desvio > tolerancia || (evm.idp !== null && evm.idp < 0.85)) return "vermelho";
  if (desvio > 0 || atrasadas > 0 || (evm.idp !== null && evm.idp < 0.95)) return "amarelo";
  return "verde";
}

function semaforoCusto(evm: IndicadoresEvm): Semaforo {
  if (evm.ontCentavos > 0 && evm.crCentavos > evm.ontCentavos) return "vermelho";
  if (evm.idc === null) return "sem_dados";
  if (evm.idc < 0.9) return "vermelho";
  if (evm.idc < 0.97) return "amarelo";
  return "verde";
}
