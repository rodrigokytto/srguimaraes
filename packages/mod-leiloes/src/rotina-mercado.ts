/**
 * Rotina diária do mercado: sentinela das fontes, analista (o que mudou desde ontem), tarefas de ajuste de preço
 * com aprovação humana e o resumo para a equipe (e-mail e WhatsApp, por um Notificador injetado).
 * Nada aqui muda anúncio, preço ou contato de cliente: as tarefas só propõem; quem decide é o corretor ou gestor.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { AnuncioMercado } from "./anuncio-mercado.ts";
import { type AnuncioComparavel, compararImovel, type ParametrosComparativo } from "./comparativo.ts";

const DIA = 86_400_000;
const arred = (v: number, casas = 1) => Math.round(v * 10 ** casas) / 10 ** casas;
const reais = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const pct = (v: number) => `${String(Math.abs(arred(v))).replace(".", ",")}%`;
const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Dia civil em Cuiabá (AAAA-MM-DD). */
export const diaCuiaba = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
const diaBr = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

/** Regras da rotina num lugar só. */
export const REGRAS_ROTINA = {
  /** Unidade acima da faixa por tantos dias seguidos gera tarefa de ajuste. */
  diasAcimaParaTarefa: 7,
  /** E pelo menos esta diferença do m² sobre a mediana. */
  diferencaMinimaPct: 15,
  /** Queda de volume de uma fonte (contra a mediana dos últimos 7 dias concluídos) que vira alerta. */
  quedaVolumePct: 50,
  /** Tarefa pendente expira depois de tantos dias sem decisão. */
  validadeTarefaDias: 14,
} as const;

export interface ExecucaoFonte {
  fonte: string;
  dia: string;
  estado: "executando" | "concluida" | "falha";
  recebidos: number | null;
  detalhe: string | null;
}
export interface AlertaFonte {
  fonte: string;
  tipo: "falha" | "sem_coleta" | "queda_volume";
  texto: string;
}

/**
 * Sentinela: fonte com falha hoje, sem execução hoje ou com volume muito abaixo do normal.
 * `rotativas`: fontes coletadas em rodízio ao longo das horas (uma por rodada); valem as execuções de hoje ou de
 * ontem, para não acusar falta de coleta só porque a vez dela ainda não chegou.
 */
export function sentinelaFontes(p: {
  dia: string;
  fontes: string[];
  execucoes: ExecucaoFonte[];
  rotativas?: string[];
}): AlertaFonte[] {
  const alertas: AlertaFonte[] = [];
  const ontem = new Date(Date.parse(`${p.dia}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  for (const fonte of p.fontes) {
    const daFonte = p.execucoes.filter((e) => e.fonte === fonte);
    const rotativa = p.rotativas?.includes(fonte) ?? false;
    const hoje = daFonte.filter((e) => e.dia === p.dia || (rotativa && e.dia === ontem)).at(-1);
    if (!hoje) {
      alertas.push({
        fonte,
        tipo: "sem_coleta",
        texto: rotativa ? `${fonte}: sem coleta nas últimas 24 a 48 h.` : `${fonte}: não houve coleta hoje.`,
      });
      continue;
    }
    if (hoje.estado === "falha") {
      alertas.push({
        fonte,
        tipo: "falha",
        texto: `${fonte}: coleta falhou. ${hoje.detalhe ?? "Dados anteriores preservados."}`,
      });
      continue;
    }
    const anteriores = daFonte
      .filter((e) => e.dia < hoje.dia && e.estado === "concluida" && typeof e.recebidos === "number")
      .slice(-7)
      .map((e) => e.recebidos!)
      .sort((a, b) => a - b);
    if (anteriores.length >= 3 && typeof hoje.recebidos === "number") {
      const mediana = anteriores[Math.floor(anteriores.length / 2)]!;
      if (mediana > 0 && hoje.recebidos < mediana * (1 - REGRAS_ROTINA.quedaVolumePct / 100))
        alertas.push({
          fonte,
          tipo: "queda_volume",
          texto: `${fonte}: ${hoje.recebidos} anúncios hoje contra mediana de ${mediana} nos últimos dias. A página pode ter mudado de formato.`,
        });
    }
  }
  return alertas;
}

export interface SnapshotUnidade {
  chave: string;
  imovelId: string;
  titulo: string;
  url: string;
  operacao: AnuncioMercado["operacao"];
  bairro: string;
  preco: number;
  area: number | null;
  precoM2: number | null;
  posicao: "abaixo" | "dentro" | "acima" | null;
  diferencaMedianaPct: number | null;
  amostra: number;
  faixa: { p25: number; mediana: number; p75: number } | null;
  /** Dias seguidos acima da faixa (0 quando não está acima). */
  diasAcima: number;
}
export interface SnapshotDia {
  dia: string;
  unidades: SnapshotUnidade[];
  mercado: { anuncios: number; novosHoje: number; quedasHoje: number; porFonte: Record<string, number> };
}
export interface Mudanca {
  nivel: "atencao" | "oportunidade" | "info";
  texto: string;
}
export interface TarefaPreco {
  id: string;
  imovelId: string;
  titulo: string;
  url: string;
  operacao: AnuncioMercado["operacao"];
  precoAtual: number;
  precoSugerido: number;
  faixa: { p25: number; mediana: number; p75: number };
  diferencaMedianaPct: number;
  amostra: number;
  diasAcima: number;
  comparaveis: { fonte: string; url: string; preco: number; area: number | null }[];
  justificativa: string;
  criadaEm: string;
  validaAte: string;
  estado: "pendente" | "aprovada" | "recusada" | "expirada";
  decididaPor?: string;
  decididaEm?: string;
  motivo?: string;
}

/** Analista: fotografia do dia, o que mudou desde ontem e as tarefas de ajuste que passaram da regra. */
export function analisarDia(p: {
  dia: string;
  agora: Date;
  nossos: AnuncioComparavel[];
  mercado: AnuncioComparavel[];
  anterior: SnapshotDia | null;
  parametros: ParametrosComparativo;
  tarefasAbertas: TarefaPreco[];
}) {
  const ontem = new Map((p.anterior?.unidades ?? []).map((u) => [u.chave, u]));
  // Snapshot ausente em um dia quebra a evidência de permanência consecutiva.
  const diaAnterior = new Date(Date.parse(`${p.dia}T00:00:00Z`) - DIA).toISOString().slice(0, 10);
  const diasConsecutivos = p.anterior?.dia === diaAnterior;
  const comparacoes = p.nossos
    .filter((a) => a.operacao !== "leilao")
    .map((a) => ({ a, c: compararImovel({ alvo: a, mercado: p.mercado, parametros: p.parametros }) }));
  const unidades: SnapshotUnidade[] = comparacoes.map(({ a, c }) => {
    const chave = `${a.id}:${a.operacao}`;
    const antes = ontem.get(chave);
    return {
      chave,
      imovelId: a.id,
      titulo: a.titulo,
      url: a.url,
      operacao: a.operacao,
      bairro: a.bairro,
      preco: a.preco,
      area: a.area,
      precoM2: c.alvo.precoM2,
      posicao: c.posicao,
      diferencaMedianaPct: c.diferencaMedianaPct,
      amostra: c.amostra,
      faixa: c.faixaPreco,
      diasAcima: c.posicao === "acima" ? (diasConsecutivos && antes?.posicao === "acima" ? antes.diasAcima + 1 : 1) : 0,
    };
  });
  const externos = p.mercado.filter((a) => a.fonte !== "acervo");
  const hoje = (s?: string) => !!s && diaCuiaba(new Date(s)) === p.dia;
  const novos = externos.filter((a) => hoje(a.primeiraVezEm));
  const quedas = externos.filter((a) => {
    const h = a.historico ?? [];
    return h.length >= 2 && hoje(h.at(-1)!.em) && h.at(-1)!.preco < h.at(-2)!.preco;
  });
  const porFonte: Record<string, number> = {};
  for (const a of externos) porFonte[a.fonte] = (porFonte[a.fonte] ?? 0) + 1;

  const mudancas: Mudanca[] = [];
  for (const u of unidades) {
    const antes = ontem.get(u.chave);
    if (!antes || antes.posicao === u.posicao || u.posicao === null) continue;
    if (u.posicao === "acima")
      mudancas.push({
        nivel: "atencao",
        texto: `${u.titulo} saiu da faixa: m² ${pct(u.diferencaMedianaPct ?? 0)} acima da mediana (${u.bairro}).`,
      });
    else if (antes.posicao === "acima")
      mudancas.push({ nivel: "info", texto: `${u.titulo} voltou para a faixa do mercado (${u.bairro}).` });
    else if (u.posicao === "abaixo")
      mudancas.push({
        nivel: "oportunidade",
        texto: `${u.titulo} ficou abaixo da faixa: m² ${pct(u.diferencaMedianaPct ?? 0)} abaixo da mediana (${u.bairro}).`,
      });
  }
  for (const u of unidades)
    if (u.diasAcima > 0 && u.diasAcima % 7 === 0)
      mudancas.push({
        nivel: "atencao",
        texto: `${u.titulo} está acima da faixa há ${u.diasAcima} dias.`,
      });
  if (quedas.length)
    mudancas.push({
      nivel: "info",
      texto: `${quedas.length} ${quedas.length === 1 ? "concorrente baixou" : "concorrentes baixaram"} preço hoje.`,
    });

  // Tarefas: acima da faixa por N dias e com diferença mínima, sem tarefa pendente igual.
  const abertas = new Set(p.tarefasAbertas.filter((t) => t.estado === "pendente").map((t) => t.id));
  const tarefas: TarefaPreco[] = [];
  for (const { a, c } of comparacoes) {
    const u = unidades.find((x) => x.chave === `${a.id}:${a.operacao}`)!;
    const id = `preco:${u.chave}`;
    if (
      u.diasAcima < REGRAS_ROTINA.diasAcimaParaTarefa ||
      (u.diferencaMedianaPct ?? 0) < REGRAS_ROTINA.diferencaMinimaPct ||
      !c.faixaPreco ||
      abertas.has(id)
    )
      continue;
    // Proposta conservadora: o teto da faixa do mercado (3º quartil) para a mesma área, arredondado.
    const passo = a.operacao === "locacao" ? 50 : 1_000;
    const precoSugerido = Math.round(c.faixaPreco.p75 / passo) * passo;
    tarefas.push({
      id,
      imovelId: a.id,
      titulo: a.titulo,
      url: a.url,
      operacao: a.operacao,
      precoAtual: a.preco,
      precoSugerido,
      faixa: c.faixaPreco,
      diferencaMedianaPct: u.diferencaMedianaPct!,
      amostra: c.amostra,
      diasAcima: u.diasAcima,
      comparaveis: c.comparaveis
        .slice(0, 5)
        .map((x) => ({ fonte: x.anuncio.fonte, url: x.anuncio.url, preco: x.anuncio.preco, area: x.anuncio.area })),
      justificativa: `Há ${u.diasAcima} dias o m² está ${pct(u.diferencaMedianaPct!)} acima da mediana de ${c.amostra} anúncios do mesmo padrão. O preço sugerido é o teto da faixa do mercado (3º quartil) para ${a.area ?? "esta"} m²; o corretor confere estado, documentação e diferenciais antes de decidir.`,
      criadaEm: p.agora.toISOString(),
      validaAte: new Date(p.agora.getTime() + REGRAS_ROTINA.validadeTarefaDias * DIA).toISOString(),
      estado: "pendente",
    });
  }
  const snapshot: SnapshotDia = {
    dia: p.dia,
    unidades,
    mercado: { anuncios: externos.length, novosHoje: novos.length, quedasHoje: quedas.length, porFonte },
  };
  return { snapshot, mudancas, tarefas };
}

export interface MensagemEquipe {
  /** Chave de idempotência: a mesma chave nunca é enviada duas vezes. */
  chave: string;
  tipo: "resumo" | "alerta";
  assunto: string;
  /** Texto curto para WhatsApp (formatação do WhatsApp: *negrito*). */
  texto: string;
  /** Corpo HTML do e-mail. */
  html: string;
}
export interface ResultadoEnvio {
  canal: "email" | "whatsapp";
  ok: boolean;
  detalhe: string;
}
/** Porta de saída: a implementação (SMTP do Workspace e servidor WAHA) fica na API. */
/** Empresa dona da mensagem: a configuração dos canais é por empresa (tela de avisos). */
export interface AlvoAviso {
  tenant: string;
  empresa: string;
}
export interface Notificador {
  canais(alvo?: AlvoAviso): ("email" | "whatsapp")[] | Promise<("email" | "whatsapp")[]>;
  enviar(m: MensagemEquipe, alvo?: AlvoAviso): Promise<ResultadoEnvio[]>;
}

/** Template próprio do resumo diário (WhatsApp e e-mail). Sem dado pessoal: só imóveis, números e links. */
export function montarResumo(p: {
  dia: string;
  snapshot: SnapshotDia;
  mudancas: Mudanca[];
  alertas: AlertaFonte[];
  tarefasPendentes: TarefaPreco[];
  linkBase: string;
}): MensagemEquipe {
  const u = p.snapshot.unidades;
  const acima = u.filter((x) => x.posicao === "acima").length,
    abaixo = u.filter((x) => x.posicao === "abaixo").length,
    dentro = u.filter((x) => x.posicao === "dentro").length,
    semAmostra = u.filter((x) => x.posicao === null).length;
  const fontesOk = Object.keys(p.snapshot.mercado.porFonte).length;
  const linkTarefas = `${p.linkBase.replace(/\/$/, "")}/plataforma/mercado`;
  const linhas = [
    `*Radar de mercado · ${diaBr(p.dia)}*`,
    `Mercado: ${p.snapshot.mercado.anuncios} anúncios de ${fontesOk} fontes; ${p.snapshot.mercado.novosHoje} novos hoje; ${p.snapshot.mercado.quedasHoje} quedas de preço.`,
    `Nossas unidades: ${dentro} dentro da faixa, ${acima} acima, ${abaixo} abaixo${semAmostra ? `, ${semAmostra} sem amostra` : ""}.`,
    ...(p.alertas.length ? [`Fontes com problema: ${p.alertas.map((a) => a.fonte).join(", ")}.`] : []),
    ...(p.mudancas.length ? ["", "*O que mudou*", ...p.mudancas.slice(0, 8).map((m) => `• ${m.texto}`)] : []),
    ...(p.mudancas.length > 8 ? [`• e mais ${p.mudancas.length - 8} na plataforma.`] : []),
    "",
    p.tarefasPendentes.length
      ? `*${p.tarefasPendentes.length} ${p.tarefasPendentes.length === 1 ? "ajuste de preço espera" : "ajustes de preço esperam"} sua decisão:* ${linkTarefas}`
      : `Sem ajustes de preço pendentes. Detalhes: ${linkTarefas}`,
    "_Preços anunciados em fontes públicas; não comprovam venda._",
  ];
  const item = (m: Mudanca) =>
    `<li style="margin:4px 0;color:${m.nivel === "atencao" ? "#9a3412" : m.nivel === "oportunidade" ? "#0e6b57" : "#374151"}">${escapar(m.texto)}</li>`;
  const tarefa = (t: TarefaPreco) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #e5e7eb"><a href="${escapar(t.url)}">${escapar(t.titulo)}</a></td><td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${reais(t.precoAtual)}</td><td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${reais(t.precoSugerido)}</td><td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${pct(t.diferencaMedianaPct)} · ${t.diasAcima} dias</td></tr>`;
  const html = `<!doctype html><html lang="pt-BR"><body style="font-family:Arial,Helvetica,sans-serif;color:#111827;max-width:640px;margin:0 auto;padding:16px">
<h1 style="font-size:20px;margin:0 0 4px">Radar de mercado · ${diaBr(p.dia)}</h1>
<p style="margin:0 0 12px;color:#4b5563">Tangará da Serra e região · coleta diária de fontes públicas</p>
<table style="border-collapse:collapse;width:100%;margin-bottom:12px"><tr>
<td style="padding:8px;background:#f3f4f6"><strong>${p.snapshot.mercado.anuncios}</strong><br>anúncios no mercado</td>
<td style="padding:8px;background:#f3f4f6"><strong>${p.snapshot.mercado.novosHoje}</strong><br>novos hoje</td>
<td style="padding:8px;background:#f3f4f6"><strong>${p.snapshot.mercado.quedasHoje}</strong><br>quedas de preço</td>
<td style="padding:8px;background:#f3f4f6"><strong>${acima}</strong><br>nossas acima da faixa</td></tr></table>
<p style="margin:0 0 8px">Nossas unidades: ${dentro} dentro da faixa, ${acima} acima, ${abaixo} abaixo${semAmostra ? `, ${semAmostra} sem amostra suficiente` : ""}.</p>
${p.alertas.length ? `<p style="margin:0 0 8px;color:#9a3412"><strong>Fontes com problema:</strong> ${escapar(p.alertas.map((a) => a.texto).join(" "))}</p>` : ""}
${p.mudancas.length ? `<h2 style="font-size:16px;margin:16px 0 4px">O que mudou desde ontem</h2><ul style="padding-left:18px;margin:0">${p.mudancas.map(item).join("")}</ul>` : `<p style="color:#4b5563">Nenhuma mudança de posição desde ontem.</p>`}
${p.tarefasPendentes.length ? `<h2 style="font-size:16px;margin:16px 0 4px">Ajustes de preço para decidir</h2><table style="border-collapse:collapse;width:100%;font-size:14px"><tr><th style="text-align:left;padding:6px 8px">Imóvel</th><th style="text-align:right;padding:6px 8px">Atual</th><th style="text-align:right;padding:6px 8px">Sugerido</th><th style="text-align:right;padding:6px 8px">Acima da mediana</th></tr>${p.tarefasPendentes.map(tarefa).join("")}</table>` : ""}
<p style="margin:16px 0"><a href="${escapar(linkTarefas)}" style="background:#0e6b57;color:#fff;padding:10px 14px;border-radius:6px;text-decoration:none">Abrir o radar de mercado</a></p>
<p style="font-size:12px;color:#6b7280">Compara preços anunciados em fontes públicas, atualizadas uma vez por dia. Não comprova valor de venda nem é laudo. Ajustes só valem depois da decisão do corretor ou do gestor.</p>
</body></html>`;
  return {
    chave: `resumo:${p.dia}`,
    tipo: "resumo",
    assunto: `Radar de mercado ${diaBr(p.dia)}: ${acima} acima da faixa, ${p.tarefasPendentes.length} ajustes para decidir`,
    texto: linhas.join("\n"),
    html,
  };
}

/** Template próprio do alerta das fontes (enviado na hora, uma vez por dia e fonte). */
export function montarAlerta(p: { dia: string; alertas: AlertaFonte[]; linkBase: string }): MensagemEquipe {
  const link = `${p.linkBase.replace(/\/$/, "")}/plataforma/integracoes`;
  return {
    chave: `alerta:${p.dia}:${p.alertas
      .map((a) => `${a.fonte}-${a.tipo}`)
      .sort()
      .join(",")}`,
    tipo: "alerta",
    assunto: `Radar de mercado: ${p.alertas.length} ${p.alertas.length === 1 ? "fonte precisa" : "fontes precisam"} de atenção`,
    texto: [
      `*Alerta do radar · ${diaBr(p.dia)}*`,
      ...p.alertas.map((a) => `• ${a.texto}`),
      `Central de coletas: ${link}`,
    ].join("\n"),
    html: `<!doctype html><html lang="pt-BR"><body style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;padding:16px"><h1 style="font-size:18px">Alerta do radar · ${diaBr(p.dia)}</h1><ul>${p.alertas.map((a) => `<li>${escapar(a.texto)}</li>`).join("")}</ul><p><a href="${escapar(link)}">Abrir a Central de coletas</a></p><p style="font-size:12px;color:#6b7280">Os dados anteriores da fonte foram preservados.</p></body></html>`,
  };
}

export interface RegistroEnvio {
  chave: string;
  em: string;
  resultados: ResultadoEnvio[];
}

/** Orquestra a rotina com persistência (registros genéricos do schema leiloes) e idempotência por dia. */
export class RotinaMercado {
  private c;
  constructor(c: {
    repositorio: RepositorioRegistros;
    notificador?: Notificador;
    agora?: () => Date;
  }) {
    this.c = c;
  }
  private agora() {
    return (this.c.agora ?? (() => new Date()))();
  }
  async tarefas(tenant: string, empresa: string) {
    const lista = await this.c.repositorio.transacao(tenant, (tx) => tx.listar<TarefaPreco>("mercado_tarefa", empresa));
    const agora = this.agora().toISOString();
    return lista
      .map((t) => (t.estado === "pendente" && t.validaAte < agora ? { ...t, estado: "expirada" as const } : t))
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  }
  async decidir(
    tenant: string,
    empresa: string,
    id: string,
    decisao: "aprovada" | "recusada",
    ator: string,
    motivo?: string,
  ) {
    return this.c.repositorio.transacao(tenant, async (tx) => {
      const t = await tx.obter<TarefaPreco>("mercado_tarefa", `${empresa}:${id}`);
      if (!t) throw Error("Tarefa não encontrada.");
      if (t.estado !== "pendente" || t.validaAte < this.agora().toISOString())
        throw Error("Tarefa já decidida ou expirada.");
      const nova: TarefaPreco = {
        ...t,
        estado: decisao,
        decididaPor: ator,
        decididaEm: this.agora().toISOString(),
        ...(motivo ? { motivo } : {}),
      };
      await tx.salvar("mercado_tarefa", `${empresa}:${id}`, empresa, nova);
      return nova;
    });
  }
  async ultimoResumo(tenant: string, empresa: string) {
    const r = await this.c.repositorio.transacao(tenant, (tx) =>
      tx.listar<{
        dia: string;
        snapshot: SnapshotDia;
        mudancas: Mudanca[];
        alertas: AlertaFonte[];
        envios: RegistroEnvio[];
      }>("mercado_rotina", empresa),
    );
    return r.sort((a, b) => b.dia.localeCompare(a.dia))[0] ?? null;
  }
  private async enviarUmaVez(tenant: string, empresa: string, m: MensagemEquipe): Promise<RegistroEnvio | null> {
    const alvo = { tenant, empresa };
    if (!this.c.notificador || !(await this.c.notificador.canais(alvo)).length) return null;
    const id = `${empresa}:${m.chave}`;
    const ja = await this.c.repositorio.transacao(tenant, (tx) => tx.obter<RegistroEnvio>("mercado_envio", id));
    if (ja?.resultados.some((r) => r.ok)) return ja;
    const resultados = await this.c.notificador.enviar(m, alvo);
    const registro = { chave: m.chave, em: this.agora().toISOString(), resultados };
    await this.c.repositorio.transacao(tenant, (tx) => tx.salvar("mercado_envio", id, empresa, registro));
    return registro;
  }
  /**
   * Roda o dia: sentinela, analista, tarefas e envios. Repetir no mesmo dia refaz a análise, mas não reenvia
   * o que já foi entregue (chave por dia).
   */
  async executar(p: {
    tenant: string;
    empresa: string;
    fontes: string[];
    rotativas?: string[];
    execucoes: ExecucaoFonte[];
    nossos: AnuncioComparavel[];
    mercado: AnuncioComparavel[];
    parametros: ParametrosComparativo;
    linkBase: string;
  }) {
    const dia = diaCuiaba(this.agora());
    const { tenant, empresa } = p;
    const alertas = sentinelaFontes({ dia, fontes: p.fontes, execucoes: p.execucoes, rotativas: p.rotativas });
    const [anteriores, tarefasExistentes] = await Promise.all([
      this.c.repositorio.transacao(tenant, (tx) =>
        tx.listar<{ dia: string; snapshot: SnapshotDia }>("mercado_rotina", empresa),
      ),
      this.tarefas(tenant, empresa),
    ]);
    const anterior =
      anteriores.filter((a) => a.dia < dia).sort((a, b) => b.dia.localeCompare(a.dia))[0]?.snapshot ?? null;
    const r = analisarDia({
      dia,
      agora: this.agora(),
      nossos: p.nossos,
      mercado: p.mercado,
      anterior,
      parametros: p.parametros,
      tarefasAbertas: tarefasExistentes,
    });
    await this.c.repositorio.transacao(tenant, async (tx) => {
      for (const t of r.tarefas) await tx.salvar("mercado_tarefa", `${empresa}:${t.id}`, empresa, t);
    });
    const pendentes = (await this.tarefas(tenant, empresa)).filter((t) => t.estado === "pendente");
    const envios: RegistroEnvio[] = [];
    if (alertas.length) {
      const e = await this.enviarUmaVez(tenant, empresa, montarAlerta({ dia, alertas, linkBase: p.linkBase }));
      if (e) envios.push(e);
    }
    const resumo = montarResumo({
      dia,
      snapshot: r.snapshot,
      mudancas: r.mudancas,
      alertas,
      tarefasPendentes: pendentes,
      linkBase: p.linkBase,
    });
    const e = await this.enviarUmaVez(tenant, empresa, resumo);
    if (e) envios.push(e);
    const registro = {
      dia,
      snapshot: r.snapshot,
      mudancas: r.mudancas,
      alertas,
      novasTarefas: r.tarefas.length,
      envios,
      executadaEm: this.agora().toISOString(),
    };
    await this.c.repositorio.transacao(tenant, (tx) =>
      tx.salvar("mercado_rotina", `${empresa}:${dia}`, empresa, registro),
    );
    return { ...registro, pendentes: pendentes.length, resumo: { assunto: resumo.assunto, texto: resumo.texto } };
  }
}
