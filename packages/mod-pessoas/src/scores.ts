/**
 * Scores do Cliente 360 — regras explicáveis, nunca LLM (constituição, princípio V).
 * Os valores são pontos de 0 a 100 por regra, não probabilidades: cada score traz 3 motivos.
 * Fórmulas e faixas em docs/CLIENTE-360.md. O recálculo em lote roda pelo job noturno (pg_cron).
 */
import { POLITICA_PADRAO, type PoliticaContato, respeitaLimiteContato } from "@plataforma/mod-crm";
import type {
  Consentimento360,
  Evento360,
  Finalidade360,
  RegistroFonte,
  Score360,
  SituacaoConsentimento,
  TipoEmpresa,
  Vinculo360,
} from "./tipos.ts";

export interface DadosPessoa {
  pessoaId: string;
  registros: RegistroFonte[];
  eventos: Evento360[];
  vinculos: Vinculo360[];
  consentimentos: Consentimento360[];
}

const DIA = 86_400_000;
const dias = (de: string, ate: Date) => Math.floor((ate.getTime() - new Date(de).getTime()) / DIA);
export const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

const COMPRA = new Set(["compra", "locacao_inicio"]);
const tipoEmpresaDe = (d: DadosPessoa) => new Map(d.registros.map((r) => [r.empresaId, r.empresaTipo]));

// ---------------------------------------------------------------- RFM

/** Faixas de corte (documentadas). M em centavos, nos últimos 365 dias. */
export const CORTES_RFM = {
  recenciaDias: [30, 90, 180, 365],
  frequencia: [1, 2, 4, 8],
  monetarioCentavos: [50_000, 200_000, 1_000_000, 5_000_000],
};

export function notaRecencia(d: number): number {
  const [a, b, c, e] = CORTES_RFM.recenciaDias as [number, number, number, number];
  return d <= a ? 5 : d <= b ? 4 : d <= c ? 3 : d <= e ? 2 : 1;
}
export function notaFrequencia(n: number): number {
  const [a, b, c, e] = CORTES_RFM.frequencia as [number, number, number, number];
  return n >= e ? 5 : n >= c ? 4 : n >= b ? 3 : n >= a ? 2 : 1;
}
export function notaMonetario(v: number): number {
  const [a, b, c, e] = CORTES_RFM.monetarioCentavos as [number, number, number, number];
  return v >= e ? 5 : v >= c ? 4 : v >= b ? 3 : v >= a ? 2 : 1;
}

export function faixaRfm(r: number, f: number): string {
  if (r >= 4 && f >= 4) return "campeao";
  if (f >= 4) return "fiel";
  if (r <= 2 && f >= 3) return "em_risco";
  if (r >= 4 && f <= 2) return "novo";
  if (r <= 2 && f <= 2) return "hibernando";
  return "regular";
}

/** RFM de um conjunto de eventos (grupo ou uma empresa). null quando nunca houve compra/locação. */
export function rfm(eventos: Evento360[], agora: Date): Omit<Score360, "tenantId" | "pessoaId" | "escopo"> | null {
  const compras = eventos.filter((e) => COMPRA.has(e.tipo) && new Date(e.ocorridoEm) <= agora);
  if (!compras.length) return null;
  const ultima = compras
    .map((e) => e.ocorridoEm)
    .sort()
    .at(-1)!;
  const desde = new Date(agora.getTime() - 365 * DIA);
  const noAno = (e: Evento360) => new Date(e.ocorridoEm) > desde && new Date(e.ocorridoEm) <= agora;
  const recencia = dias(ultima, agora);
  const frequencia = compras.filter(noAno).length;
  const monetario = eventos
    .filter(noAno)
    .reduce(
      (s, e) =>
        s +
        (e.tipo === "devolucao" ? -1 : ["compra", "pagamento", "locacao_inicio"].includes(e.tipo) ? 1 : 0) *
          (e.valorCentavos ?? 0),
      0,
    );
  const r = notaRecencia(recencia);
  const f = notaFrequencia(frequencia);
  const m = notaMonetario(monetario);
  return {
    tipo: "rfm",
    valor: Math.round(((r + f + m) / 15) * 100),
    faixa: faixaRfm(r, f),
    motivos: [
      `Última compra ou locação há ${recencia} dia(s) (R ${r})`,
      `${frequencia} compra(s) ou locação(ões) em 12 meses (F ${f})`,
      `${reais(monetario)} em 12 meses (M ${m})`,
    ],
    detalhes: { r, f, m, recenciaDias: recencia, frequencia12m: frequencia, monetario12mCentavos: monetario },
    calculadoEm: agora.toISOString(),
  };
}

// ---------------------------------------------------------------- pontuações por regra

interface Fator {
  pontos: number;
  motivo: string;
}

/** Soma os fatores, limita a 100 e escolhe 3 motivos: os que mais pesaram e, se faltar, os ausentes. */
function pontuacao(
  tipo: Score360["tipo"],
  fatores: Fator[],
  agora: Date,
): Omit<Score360, "tenantId" | "pessoaId" | "escopo"> {
  const valor = Math.min(
    100,
    fatores.reduce((s, f) => s + f.pontos, 0),
  );
  const ordenados = [...fatores].sort((a, b) => b.pontos - a.pontos);
  return {
    tipo,
    valor,
    faixa: valor >= 70 ? "alta" : valor >= 40 ? "media" : "baixa",
    motivos: ordenados.slice(0, 3).map((f) => (f.pontos > 0 ? `${f.motivo} (+${f.pontos})` : f.motivo)),
    detalhes: Object.fromEntries(fatores.map((f, i) => [`fator${i + 1}`, f.pontos])),
    calculadoEm: agora.toISOString(),
  };
}

const entre = (e: Evento360, agora: Date, ateDias: number) => {
  const d = dias(e.ocorridoEm, agora);
  return d >= 0 && d <= ateDias;
};

/** Propensão de recompra na ótica. Usa só vendas e contatos — nunca a receita (que nem chega aqui). */
export function propensaoRecompraOtica(d: DadosPessoa, agora: Date) {
  const tipos = tipoEmpresaDe(d);
  const daOtica = d.eventos.filter((e) => tipos.get(e.empresaId) === "otica");
  if (!d.registros.some((r) => r.empresaTipo === "otica")) return null;
  const compras = daOtica.filter((e) => e.tipo === "compra" && new Date(e.ocorridoEm) <= agora);
  const ultima = compras
    .map((e) => e.ocorridoEm)
    .sort()
    .at(-1);
  const desde = ultima ? dias(ultima, agora) : null;
  const tempo: Fator =
    desde === null
      ? { pontos: 10, motivo: "Cliente da ótica sem compra registrada" }
      : desde >= 540
        ? { pontos: 35, motivo: `Última compra na ótica há ${desde} dias (mais de 18 meses)` }
        : desde >= 300
          ? { pontos: 45, motivo: `Última compra na ótica há ${desde} dias (janela usual de troca: 10 a 18 meses)` }
          : desde >= 180
            ? { pontos: 20, motivo: `Última compra na ótica há ${desde} dias` }
            : { pontos: 5, motivo: `Comprou na ótica há ${desde} dias (recente)` };
  const total = compras.reduce((s, e) => s + (e.valorCentavos ?? 0), 0);
  const ticket = compras.length ? Math.round(total / compras.length) : 0;
  return pontuacao(
    "recompra_otica",
    [
      tempo,
      compras.length >= 2
        ? { pontos: 20, motivo: `Comprou ${compras.length} vezes na ótica` }
        : compras.length === 1
          ? { pontos: 10, motivo: "Comprou 1 vez na ótica" }
          : { pontos: 0, motivo: "Nenhuma compra anterior na ótica" },
      ticket >= 80_000
        ? { pontos: 10, motivo: `Ticket médio de ${reais(ticket)}` }
        : { pontos: 0, motivo: `Ticket médio de ${reais(ticket)} (abaixo de R$ 800,00)` },
      d.eventos.some((e) => ["contato_recebido", "atendimento", "visita"].includes(e.tipo) && entre(e, agora, 90))
        ? { pontos: 15, motivo: "Procurou o grupo nos últimos 90 dias" }
        : { pontos: 0, motivo: "Não procurou o grupo nos últimos 90 dias" },
    ],
    agora,
  );
}

/** Propensão de compra ou locação de imóvel (imobiliária e construtora). */
export function propensaoCompraLocacao(d: DadosPessoa, agora: Date) {
  const tipos = tipoEmpresaDe(d);
  const imob = d.eventos.filter((e) => ["imobiliaria", "construtora"].includes(tipos.get(e.empresaId) ?? ""));
  const locatario = d.vinculos
    .filter((v) => v.papel === "locatario" && !v.ate)
    .map((v) => Math.floor(dias(v.desde, agora) / 30))
    .sort((a, b) => b - a)[0];
  return pontuacao(
    "compra_locacao",
    [
      imob.some((e) => e.tipo === "visita" && entre(e, agora, 60))
        ? { pontos: 30, motivo: "Visitou imóvel nos últimos 60 dias" }
        : { pontos: 0, motivo: "Sem visita a imóvel nos últimos 60 dias" },
      imob.some((e) => e.tipo === "proposta" && entre(e, agora, 60))
        ? { pontos: 30, motivo: "Fez proposta nos últimos 60 dias" }
        : { pontos: 0, motivo: "Sem proposta nos últimos 60 dias" },
      imob.some((e) => e.tipo === "pedido_site" && entre(e, agora, 30))
        ? { pontos: 20, motivo: "Pediu informação pelo site nos últimos 30 dias" }
        : { pontos: 0, motivo: "Sem pedido pelo site nos últimos 30 dias" },
      locatario !== undefined && locatario >= 24
        ? { pontos: 15, motivo: `Locatário há ${locatario} meses: pode querer comprar` }
        : { pontos: 0, motivo: "Não é locatário há mais de 24 meses" },
      d.eventos.some((e) => e.tipo === "contato_recebido" && entre(e, agora, 30))
        ? { pontos: 10, motivo: "Entrou em contato nos últimos 30 dias" }
        : { pontos: 0, motivo: "Não entrou em contato nos últimos 30 dias" },
    ],
    agora,
  );
}

/** Risco de deixar de ser cliente do grupo. Só para quem já comprou, alugou ou pagou algo. */
export function riscoChurn(d: DadosPessoa, agora: Date) {
  const cliente = d.eventos.some((e) => ["compra", "locacao_inicio", "pagamento"].includes(e.tipo));
  if (!cliente) return null;
  const interacoes = d.eventos
    .filter((e) => e.tipo !== "contato_ativo" && new Date(e.ocorridoEm) <= agora)
    .map((e) => e.ocorridoEm)
    .sort();
  const semInteracao = interacoes.length ? dias(interacoes.at(-1)!, agora) : 9999;
  const compras = d.eventos.filter((e) => COMPRA.has(e.tipo));
  const recentes = compras.filter((e) => entre(e, agora, 180)).length;
  const anteriores = compras.filter((e) => {
    const x = dias(e.ocorridoEm, agora);
    return x > 180 && x <= 360;
  }).length;
  const restricao = efetivosPorEmpresa(d).some((c) => c.situacao !== "concedido");
  return pontuacao(
    "risco_churn",
    [
      semInteracao > 365
        ? { pontos: 50, motivo: `Sem interação há ${semInteracao} dias` }
        : semInteracao > 180
          ? { pontos: 30, motivo: `Sem interação há ${semInteracao} dias` }
          : semInteracao > 90
            ? { pontos: 15, motivo: `Sem interação há ${semInteracao} dias` }
            : { pontos: 0, motivo: `Interagiu há ${semInteracao} dia(s)` },
      recentes < anteriores
        ? { pontos: 25, motivo: `Comprou menos nos últimos 6 meses (${recentes} contra ${anteriores})` }
        : { pontos: 0, motivo: "Frequência de compra estável ou maior" },
      restricao
        ? { pontos: 15, motivo: "Negou ou revogou algum consentimento" }
        : { pontos: 0, motivo: "Nenhum consentimento negado ou revogado" },
      d.eventos.some((e) => e.tipo === "locacao_fim" && entre(e, agora, 90))
        ? { pontos: 20, motivo: "Encerrou locação nos últimos 90 dias" }
        : { pontos: 0, motivo: "Sem locação encerrada nos últimos 90 dias" },
    ],
    agora,
  );
}

/** Todos os scores da pessoa: RFM do grupo e por empresa, recompra, compra/locação e churn. */
export function calcularScores(tenantId: string, d: DadosPessoa, agora: Date): Score360[] {
  // Atualização operacional de crédito não representa contato ou intenção comercial do titular.
  d = { ...d, eventos: d.eventos.filter((e) => e.canal !== "mesa_credito") };
  const lista: Score360[] = [];
  const base = { tenantId, pessoaId: d.pessoaId };
  const grupo = rfm(d.eventos, agora);
  if (grupo) lista.push({ ...base, escopo: "grupo", ...grupo });
  for (const empresa of new Set(d.eventos.map((e) => e.empresaId))) {
    const r = rfm(
      d.eventos.filter((e) => e.empresaId === empresa),
      agora,
    );
    if (r) lista.push({ ...base, escopo: empresa, ...r });
  }
  const recompra = propensaoRecompraOtica(d, agora);
  if (recompra) lista.push({ ...base, escopo: "otica", ...recompra });
  lista.push({ ...base, escopo: "imobiliaria", ...propensaoCompraLocacao(d, agora) });
  const churn = riscoChurn(d, agora);
  if (churn) lista.push({ ...base, escopo: "grupo", ...churn });
  return lista;
}

// ---------------------------------------------------------------- consentimento

export interface ConsentimentoEfetivo {
  empresaId: string;
  empresaTipo: TipoEmpresa;
  empresaNome: string;
  finalidade: Finalidade360;
  situacao: SituacaoConsentimento;
  em: string;
  /** Os cadastros da mesma empresa discordam: vale o mais restritivo. */
  divergente: boolean;
  registros: string[];
}

const RESTRICAO: Record<SituacaoConsentimento, number> = { concedido: 0, negado: 1, revogado: 2 };

/**
 * Situação por empresa e finalidade. Cada cadastro vale pelo seu último registro; entre cadastros
 * da mesma empresa vale o mais restritivo. Nunca há herança entre empresas.
 */
export function efetivosPorEmpresa(d: Pick<DadosPessoa, "registros" | "consentimentos">): ConsentimentoEfetivo[] {
  const registro = new Map(d.registros.map((r) => [r.id, r]));
  const ultimo = new Map<string, Consentimento360>();
  for (const c of [...d.consentimentos].sort((a, b) => a.em.localeCompare(b.em))) {
    if (registro.has(c.registroId)) ultimo.set(`${c.registroId}|${c.finalidade}`, c);
  }
  const porEmpresa = new Map<string, Consentimento360[]>();
  for (const c of ultimo.values()) {
    const k = `${c.empresaId}|${c.finalidade}`;
    porEmpresa.set(k, [...(porEmpresa.get(k) ?? []), c]);
  }
  return [...porEmpresa.values()].map((lista) => {
    const pior = [...lista].sort(
      (a, b) => RESTRICAO[b.situacao] - RESTRICAO[a.situacao] || b.em.localeCompare(a.em),
    )[0]!;
    const r = registro.get(pior.registroId)!;
    return {
      empresaId: pior.empresaId,
      empresaTipo: r.empresaTipo,
      empresaNome: r.empresaNome,
      finalidade: pior.finalidade,
      situacao: pior.situacao,
      em: pior.em,
      divergente: new Set(lista.map((c) => c.situacao)).size > 1,
      registros: lista.map((c) => c.registroId),
    };
  });
}

export interface Permissao {
  permitido: boolean;
  motivo: string;
}

/**
 * Pode a empresa usar o dado para a finalidade? Se a pessoa tem cadastro na empresa, vale o consentimento
 * daquela empresa. Sem cadastro, é oferta entre empresas: exige `compartilhamento_grupo` concedido e
 * nenhum "negado/revogado" dessa finalidade em qualquer empresa (o mais restritivo vence).
 */
export function permissaoUso(
  d: Pick<DadosPessoa, "registros" | "consentimentos">,
  empresaId: string,
  finalidade: Finalidade360,
): Permissao {
  const efetivos = efetivosPorEmpresa(d);
  if (d.registros.some((r) => r.empresaId === empresaId)) {
    const c = efetivos.find((e) => e.empresaId === empresaId && e.finalidade === finalidade);
    if (!c) return { permitido: false, motivo: `Sem consentimento de ${finalidade.replace("_", " ")} nesta empresa` };
    return c.situacao === "concedido"
      ? { permitido: true, motivo: "Consentimento concedido nesta empresa" }
      : { permitido: false, motivo: `Consentimento ${c.situacao} nesta empresa` };
  }
  const grupo = efetivos.filter((e) => e.finalidade === "compartilhamento_grupo");
  if (grupo.some((e) => e.situacao !== "concedido"))
    return { permitido: false, motivo: "Compartilhamento entre empresas negado ou revogado em alguma empresa" };
  if (!grupo.length)
    return { permitido: false, motivo: "Oferta de outra empresa exige consentimento de compartilhamento no grupo" };
  return { permitido: true, motivo: "Compartilhamento no grupo concedido" };
}

// ---------------------------------------------------------------- próximas ações

export interface EmpresaConhecida {
  empresaId: string;
  empresaTipo: TipoEmpresa;
  empresaNome: string;
}

export interface ProximaAcao {
  codigo: string;
  titulo: string;
  empresaId: string;
  empresaTipo: TipoEmpresa;
  empresaNome: string;
  ofertaCruzada: boolean;
  pontos: number;
  motivos: string[];
  permitida: boolean;
  bloqueios: string[];
  liberadaEm: string | null;
}

/**
 * Sugestões a partir dos scores, já filtradas pelo consentimento da empresa que faria o contato e pelo
 * limite de contato do grupo (4 contatos ativos em 30 dias, 48 h entre contatos — mod-crm).
 */
export function proximasAcoes(
  d: DadosPessoa,
  scores: Score360[],
  empresas: EmpresaConhecida[],
  agora: Date,
  politica: PoliticaContato = POLITICA_PADRAO,
): ProximaAcao[] {
  const limite = respeitaLimiteContato(
    d.eventos
      .filter((e) => e.tipo === "contato_ativo")
      .map((e) => ({ pessoaId: d.pessoaId, empresaId: e.empresaId, ocorridaEm: new Date(e.ocorridoEm) })),
    d.pessoaId,
    agora,
    politica,
  );
  const daPessoa = (tipo: TipoEmpresa) =>
    [...d.registros].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)).find((r) => r.empresaTipo === tipo);
  const empresaDe = (tipo: TipoEmpresa): EmpresaConhecida | null => {
    const r = daPessoa(tipo);
    if (r) return { empresaId: r.empresaId, empresaTipo: r.empresaTipo, empresaNome: r.empresaNome };
    return empresas.find((e) => e.empresaTipo === tipo) ?? null;
  };
  const score = (tipo: Score360["tipo"], escopo?: string) =>
    scores.find((s) => s.tipo === tipo && (!escopo || s.escopo === escopo));
  const acoes: ProximaAcao[] = [];
  const montar = (codigo: string, titulo: string, empresa: EmpresaConhecida | null, s: Score360 | undefined) => {
    if (!empresa || !s) return;
    const cruzada = !d.registros.some((r) => r.empresaId === empresa.empresaId);
    const uso = permissaoUso(d, empresa.empresaId, cruzada ? "compartilhamento_grupo" : "marketing_proprio");
    const bloqueios = [
      ...(uso.permitido ? [] : [uso.motivo]),
      ...(limite.permitido ? [] : [limite.motivo ?? "Limite de contato"]),
    ];
    acoes.push({
      codigo,
      titulo,
      ...empresa,
      ofertaCruzada: cruzada,
      pontos: s.valor,
      motivos: s.motivos.slice(0, 3),
      permitida: bloqueios.length === 0,
      bloqueios,
      liberadaEm: limite.permitido ? null : (limite.liberadoEm?.toISOString() ?? null),
    });
  };
  const recompra = score("recompra_otica");
  if (recompra && recompra.valor >= 40)
    montar("convite_otica", "Convidar para revisão e troca de óculos", empresaDe("otica"), recompra);
  const imovel = score("compra_locacao");
  if (imovel && imovel.valor >= 40)
    montar("ofertar_imoveis", "Apresentar imóveis compatíveis", empresaDe("imobiliaria"), imovel);
  const churn = score("risco_churn");
  if (churn && churn.valor >= 40) {
    const melhor = scores
      .filter((s) => s.tipo === "rfm" && s.escopo !== "grupo")
      .sort((a, b) => (b.detalhes.monetario12mCentavos ?? 0) - (a.detalhes.monetario12mCentavos ?? 0))[0];
    const r = d.registros.find((x) => x.empresaId === melhor?.escopo) ?? d.registros[0];
    if (r)
      montar(
        "relacionamento",
        "Contato de relacionamento",
        { empresaId: r.empresaId, empresaTipo: r.empresaTipo, empresaNome: r.empresaNome },
        churn,
      );
  }
  const rfmGrupo = score("rfm", "grupo");
  if (rfmGrupo && ["campeao", "fiel"].includes(rfmGrupo.faixa) && !daPessoa("construtora"))
    montar("lancamento_construtora", "Apresentar lançamento da construtora", empresaDe("construtora"), rfmGrupo);
  return acoes.sort((a, b) => Number(b.permitida) - Number(a.permitida) || b.pontos - a.pontos);
}

// ---------------------------------------------------------------- governança de prospecção e cadência

export interface GovernancaProspeccao {
  empresaAlvoId: string;
  empresaAlvoTipo: TipoEmpresa;
  empresaAlvoNome: string;
  /** true quando a pessoa não possui cadastro ativo na empresa que fará a prospecção (oferta cruzada no grupo). */
  ofertaCruzada: boolean;
  finalidadeExigida: "marketing_proprio" | "compartilhamento_grupo";
  temTelefoneAtivo: boolean;
  consentimento: {
    permitido: boolean;
    motivo: string;
    atendimentoRecusado: boolean;
  };
  limiteContato: {
    permitido: boolean;
    motivo: string;
    contatosUltimos30d: number;
    contatosUltimas48h: number;
    maximoNoPeriodo: number;
    periodoDias: number;
    intervaloMinimoHoras: number;
    ultimoContatoAtivoEm: string | null;
    liberadoEm: string | null;
  };
  permitida: boolean;
  motivoPrincipalBloqueio: "elegivel" | "sem_consentimento" | "limite_contato" | "sem_telefone";
  bloqueios: string[];
}

const EMPRESA_PADRAO_POR_TIPO: Record<TipoEmpresa, EmpresaConhecida> = {
  imobiliaria: {
    empresaId: "00000000-0000-4000-8360-000000000001",
    empresaTipo: "imobiliaria",
    empresaNome: "Guimarães Imóveis",
  },
  otica: {
    empresaId: "00000000-0000-4000-8360-000000000002",
    empresaTipo: "otica",
    empresaNome: "Óticas do Grupo",
  },
  construtora: {
    empresaId: "00000000-0000-4000-8360-000000000003",
    empresaTipo: "construtora",
    empresaNome: "Guimarães Construtora & Engenharia",
  },
  outra: {
    empresaId: "00000000-0000-4000-8360-000000000004",
    empresaTipo: "outra",
    empresaNome: "Empresa do Grupo",
  },
};

/**
 * Avalia se uma pessoa pode receber prospecção ativa (cadência Guimaraes ou abordagem comercial)
 * por uma empresa do grupo (padrão: imobiliária), validando:
 * 1) Consentimento específico (`marketing_proprio` se cliente da própria empresa, ou `compartilhamento_grupo` se oferta cruzada);
 * 2) Ausência de recusa/revogação de `atendimento`;
 * 3) Limite de contatos ativos do grupo (`respeitaLimiteContato`: intervalo mínimo de 48h e máximo de 4 contatos em 30 dias);
 * 4) Presença de telefone válido não descartável.
 */
export function avaliarGovernancaProspeccao(
  d: DadosPessoa,
  empresas: EmpresaConhecida[],
  agora: Date,
  opcoes?: {
    empresaTipo?: TipoEmpresa;
    empresaId?: string;
    temTelefone?: boolean;
    politica?: PoliticaContato;
  },
): GovernancaProspeccao {
  const politica = opcoes?.politica ?? POLITICA_PADRAO;
  const tipoAlvo: TipoEmpresa = opcoes?.empresaTipo ?? "imobiliaria";
  const ativos = [...d.registros]
    .filter((r) => !r.anonimizadoEm)
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));

  const regProprio = ativos.find((r) =>
    opcoes?.empresaId ? r.empresaId === opcoes.empresaId : r.empresaTipo === tipoAlvo,
  );
  const empresaAlvo: EmpresaConhecida = regProprio
    ? { empresaId: regProprio.empresaId, empresaTipo: regProprio.empresaTipo, empresaNome: regProprio.empresaNome }
    : (empresas.find((e) => (opcoes?.empresaId ? e.empresaId === opcoes.empresaId : e.empresaTipo === tipoAlvo)) ??
      EMPRESA_PADRAO_POR_TIPO[tipoAlvo]);

  const ofertaCruzada = !ativos.some((r) => r.empresaId === empresaAlvo.empresaId);
  const finalidadeExigida = ofertaCruzada ? "compartilhamento_grupo" : "marketing_proprio";
  const uso = permissaoUso(d, empresaAlvo.empresaId, finalidadeExigida);
  const efetivos = efetivosPorEmpresa(d);
  const atendimentoRecusado = efetivos.some(
    (e) =>
      e.finalidade === "atendimento" &&
      (e.situacao === "negado" || e.situacao === "revogado") &&
      (ofertaCruzada || e.empresaId === empresaAlvo.empresaId),
  );
  const consentimentoPermitido = uso.permitido && !atendimentoRecusado;
  const motivoConsentimento = atendimentoRecusado
    ? "O titular recusou ou revogou o consentimento de atendimento"
    : uso.motivo;

  const eventosContatoAtivo = d.eventos
    .filter((e) => e.tipo === "contato_ativo" && new Date(e.ocorridoEm) <= agora)
    .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm));

  const inicioPeriodo = new Date(agora.getTime() - politica.periodoDias * DIA);
  const inicioIntervalo = new Date(agora.getTime() - politica.intervaloMinimoHoras * 3_600_000);
  const contatosUltimos30d = eventosContatoAtivo.filter((e) => new Date(e.ocorridoEm) > inicioPeriodo).length;
  const contatosUltimas48h = eventosContatoAtivo.filter((e) => new Date(e.ocorridoEm) > inicioIntervalo).length;
  const ultimoContatoAtivoEm = eventosContatoAtivo[0]?.ocorridoEm ?? null;

  const limite = respeitaLimiteContato(
    eventosContatoAtivo.map((e) => ({
      pessoaId: d.pessoaId,
      empresaId: e.empresaId,
      ocorridaEm: new Date(e.ocorridoEm),
    })),
    d.pessoaId,
    agora,
    politica,
  );

  const temTelefoneAtivo =
    opcoes?.temTelefone ?? ativos.some((r) => Array.isArray(r.telefones) && r.telefones.length > 0);

  const bloqueios: string[] = [];
  if (!consentimentoPermitido) bloqueios.push(motivoConsentimento);
  if (!limite.permitido) bloqueios.push(limite.motivo ?? "Limite de contatos ativos do grupo atingido");
  if (!temTelefoneAtivo) bloqueios.push("Sem telefone válido cadastrado para abordagem");

  const permitida = bloqueios.length === 0;
  const motivoPrincipalBloqueio: GovernancaProspeccao["motivoPrincipalBloqueio"] = permitida
    ? "elegivel"
    : !consentimentoPermitido
      ? "sem_consentimento"
      : !limite.permitido
        ? "limite_contato"
        : "sem_telefone";

  return {
    empresaAlvoId: empresaAlvo.empresaId,
    empresaAlvoTipo: empresaAlvo.empresaTipo,
    empresaAlvoNome: empresaAlvo.empresaNome,
    ofertaCruzada,
    finalidadeExigida,
    temTelefoneAtivo,
    consentimento: {
      permitido: consentimentoPermitido,
      motivo: motivoConsentimento,
      atendimentoRecusado,
    },
    limiteContato: {
      permitido: limite.permitido,
      motivo: limite.permitido
        ? `Dentro do limite do grupo (${contatosUltimos30d}/${politica.maximoNoPeriodo} em ${politica.periodoDias}d)`
        : (limite.motivo ?? "Limite de contatos atingido"),
      contatosUltimos30d,
      contatosUltimas48h,
      maximoNoPeriodo: politica.maximoNoPeriodo,
      periodoDias: politica.periodoDias,
      intervaloMinimoHoras: politica.intervaloMinimoHoras,
      ultimoContatoAtivoEm,
      liberadoEm: limite.permitido ? null : (limite.liberadoEm?.toISOString() ?? null),
    },
    permitida,
    motivoPrincipalBloqueio,
    bloqueios,
  };
}

// ---------------------------------------------------------------- contexto dos segmentos

/** Campos que os segmentos (JsonLogic) podem usar; a tela monta o editor visual a partir desta lista. */
export const CAMPOS_SEGMENTO = [
  { campo: "tipo", rotulo: "Tipo de pessoa", tipo: "opcao", opcoes: ["PF", "PJ"] },
  {
    campo: "empresas",
    rotulo: "Empresas em que é cliente",
    tipo: "lista",
    opcoes: ["imobiliaria", "otica", "construtora", "outra"],
  },
  {
    campo: "papeis",
    rotulo: "Papéis",
    tipo: "lista",
    opcoes: [
      "cliente_otica",
      "locatario",
      "proprietario",
      "fiador",
      "comprador",
      "cliente_construtora",
      "cliente",
      "fornecedor",
    ],
  },
  { campo: "qualidade", rotulo: "Qualidade do cadastro (0–100)", tipo: "numero" },
  { campo: "cidade", rotulo: "Cidade", tipo: "texto" },
  { campo: "rfm_grupo_valor", rotulo: "RFM do grupo (0–100)", tipo: "numero" },
  {
    campo: "rfm_grupo_faixa",
    rotulo: "Faixa RFM do grupo",
    tipo: "opcao",
    opcoes: ["campeao", "fiel", "em_risco", "novo", "hibernando", "regular", "sem_compra"],
  },
  { campo: "recompra_otica", rotulo: "Propensão de recompra na ótica (0–100)", tipo: "numero" },
  { campo: "compra_locacao", rotulo: "Propensão de compra/locação (0–100)", tipo: "numero" },
  { campo: "risco_churn", rotulo: "Risco de churn (0–100)", tipo: "numero" },
  { campo: "dias_desde_ultima_compra", rotulo: "Dias desde a última compra", tipo: "numero" },
  { campo: "compras_12m", rotulo: "Compras em 12 meses", tipo: "numero" },
  { campo: "valor_12m_reais", rotulo: "Valor em 12 meses (R$)", tipo: "numero" },
  { campo: "marketing_otica", rotulo: "Aceita marketing da ótica", tipo: "booleano" },
  { campo: "marketing_imobiliaria", rotulo: "Aceita marketing da imobiliária", tipo: "booleano" },
  { campo: "marketing_construtora", rotulo: "Aceita marketing da construtora", tipo: "booleano" },
  { campo: "compartilhamento_grupo", rotulo: "Aceita compartilhamento no grupo", tipo: "booleano" },
] as const;

export type ContextoSegmento = Record<(typeof CAMPOS_SEGMENTO)[number]["campo"], unknown>;

export function contextoSegmento(
  d: DadosPessoa,
  pessoa: { tipo: string; qualidade: number; cidade: string | null },
  scores: Score360[],
): ContextoSegmento {
  const rg = scores.find((s) => s.tipo === "rfm" && s.escopo === "grupo");
  const efetivos = efetivosPorEmpresa(d);
  const marketing = (tipo: TipoEmpresa) => {
    const lista = efetivos.filter((e) => e.empresaTipo === tipo && e.finalidade === "marketing_proprio");
    return lista.length > 0 && lista.every((e) => e.situacao === "concedido");
  };
  const grupo = efetivos.filter((e) => e.finalidade === "compartilhamento_grupo");
  return {
    tipo: pessoa.tipo,
    empresas: [...new Set(d.registros.map((r) => r.empresaTipo))].sort(),
    papeis: [...new Set(d.vinculos.map((v) => v.papel))].sort(),
    qualidade: pessoa.qualidade,
    cidade: pessoa.cidade ?? "",
    rfm_grupo_valor: rg?.valor ?? 0,
    rfm_grupo_faixa: rg?.faixa ?? "sem_compra",
    recompra_otica: scores.find((s) => s.tipo === "recompra_otica")?.valor ?? 0,
    compra_locacao: scores.find((s) => s.tipo === "compra_locacao")?.valor ?? 0,
    risco_churn: scores.find((s) => s.tipo === "risco_churn")?.valor ?? 0,
    dias_desde_ultima_compra: rg?.detalhes.recenciaDias ?? null,
    compras_12m: rg?.detalhes.frequencia12m ?? 0,
    valor_12m_reais: Math.round((rg?.detalhes.monetario12mCentavos ?? 0) / 100),
    marketing_otica: marketing("otica"),
    marketing_imobiliaria: marketing("imobiliaria"),
    marketing_construtora: marketing("construtora"),
    compartilhamento_grupo: grupo.length > 0 && grupo.every((e) => e.situacao === "concedido"),
  };
}
