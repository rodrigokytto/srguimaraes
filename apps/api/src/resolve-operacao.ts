/**
 * Operação da Resolve no servidor (complementa resolve-servidor.ts, que cuida de pedido, agenda e cobrança).
 *
 * - App do técnico: as ordens do dia dele, a caminho, início com localização, checklist, fotos, materiais,
 *   laudo, assinatura do cliente e conclusão. Nada fica só no navegador.
 * - Roteiro do dia: ordens com localização em ordem de menor percurso a partir da base; as sem localização
 *   vêm depois, agrupadas por bairro. Link do Google Maps com as paradas.
 * - Garantia: calculada na conclusão pelo prazo do catálogo; o cliente consulta com protocolo + final do telefone
 *   e a equipe aciona a garantia (nova ordem ligada à original, sem cobrança).
 * - Avaliações: só de ordem concluída, uma por ordem, publicadas se o cliente autorizar; a equipe pode ocultar.
 * - Planos preventivos (receita recorrente): geram as ordens na data da visita.
 * - Repasses a parceiros: percentual por técnico (ou 100 − taxa da plataforma gravada) e ISS retido gravado,
 *   calculados nas ordens concluídas e pagas. Pix pela transferência do Asaas quando configurado (pago só com o
 *   aviso do Asaas); sem ele, o pagamento feito no banco é registrado aqui. Lançamento no razão do ERP.
 * - Financeiro e metas do mês; almoxarifado (materiais, entradas, consumo por ordem e curva ABC) e viaturas.
 */
import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { distanciaKm, ordenarParadas } from "./imobiliaria-operacao-regras.ts";
import {
  calcularRepasse,
  type ParametrosResolve,
  referenciaRepasse,
  type TransferenciaPix,
} from "./resolve-financeiro.ts";
import {
  ErroResolve,
  type ItemCatalogoResolve,
  type OrdemResolve,
  type ServicoResolve,
  type TecnicoResolve,
} from "./resolve-servidor.ts";

const TIPO = {
  execucao: "resolve_execucao",
  avaliacao: "resolve_avaliacao",
  plano: "resolve_plano",
  repasseConfig: "resolve_repasse_config",
  repasse: "resolve_repasse",
  meta: "resolve_meta",
  config: "resolve_config",
  material: "resolve_material",
  movimento: "resolve_mov_material",
  viatura: "resolve_viatura",
};

export interface FotoExecucao {
  id: string;
  tipo: "antes" | "depois" | "outro";
  dataUrl: string;
  legenda: string;
  em: string;
  autor: string;
}

export interface ExecucaoOrdem {
  protocolo: string;
  checklist: { item: string; feito: boolean; obs: string }[];
  fotos: FotoExecucao[];
  materiais: { materialId: string; nome: string; unidade: string; quantidade: number; custoUnitarioCentavos: number }[];
  laudo: { diagnostico: string; solucao: string; recomendacoes: string } | null;
  assinatura: { nome: string; dataUrl: string; em: string; hashSha256: string } | null;
  geo: { latitude: number; longitude: number } | null;
  aCaminhoEm: string | null;
  inicioEm: string | null;
  fimEm: string | null;
  garantias: { item: string; dias: number; validaAte: string }[];
  garantiaDe: string | null;
  garantiasAcionadas: string[];
}

export interface AvaliacaoResolve {
  protocolo: string;
  nota: number;
  comentario: string;
  autorizaPublicar: boolean;
  oculta: boolean;
  resposta: string | null;
  nomePublico: string;
  bairro: string;
  servico: string;
  em: string;
}

export interface PlanoPreventivo {
  id: string;
  cliente: { nome: string; telefone: string; endereco: string; bairro: string; cidade: string };
  itens: { codigo: string | null; descricao: string; quantidade: number }[];
  periodicidadeMeses: number;
  valorMensalCentavos: number;
  proximaVisita: string;
  ativo: boolean;
  ordensGeradas: string[];
  consentimentoEm: string;
  criadoEm: string;
  criadoPor: string;
}

export interface RepasseRegistro {
  protocolo: string;
  tecnicoId: string;
  valorCentavos: number;
  forma: string;
  referencia: string;
  pagoEm: string;
  autor: string;
  /** Transferência no Asaas: "solicitada" até o aviso de concluída (aí vira "paga"). Manual: "paga". */
  situacao?: "solicitada" | "paga";
}

export interface MaterialResolve {
  id: string;
  codigo: string;
  nome: string;
  unidade: string;
  custoCentavos: number;
  estoqueMinimo: number;
  saldo: number;
  ativo: boolean;
}

export interface MovimentoMaterial {
  id: string;
  materialId: string;
  tipo: "entrada" | "consumo" | "ajuste";
  quantidade: number;
  custoUnitarioCentavos: number;
  protocolo: string | null;
  documento: string;
  em: string;
  autor: string;
}

export interface ViaturaResolve {
  id: string;
  placa: string;
  modelo: string;
  tecnicoId: string | null;
  kmAtual: number;
  proximaRevisaoKm: number | null;
  ativo: boolean;
}

const so = (s: string) => s.replace(/\D/g, "");
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
const imagem = (max: number) =>
  z
    .string()
    .max(max, "Imagem grande demais: reduza antes de enviar.")
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Imagem inválida (JPEG, PNG ou WebP).");
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
const somarDias = (iso: string, dias: number) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
const somarMesesData = (iso: string, meses: number) => {
  const [a, m, d] = iso.split("-").map(Number) as [number, number, number];
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
};
const nomePublico = (nome: string) => {
  const p = nome.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1]?.[0] ?? ""}.` : (p[0] ?? "Cliente");
};

export function classificarAbc<T extends { valor: number }>(itens: T[]) {
  const total = itens.reduce((s, i) => s + i.valor, 0);
  let acumulado = 0;
  return [...itens]
    .sort((a, b) => b.valor - a.valor)
    .map((i, indice) => {
      acumulado += i.valor;
      const pct = total > 0 ? acumulado / total : 1;
      // Até 80% do valor acumulado é A, até 95% é B; o item de maior valor é sempre A.
      const classe: "A" | "B" | "C" = indice === 0 || pct <= 0.8 + 1e-9 ? "A" : pct <= 0.95 + 1e-9 ? "B" : "C";
      return {
        ...i,
        participacaoPct: total > 0 ? Math.round((i.valor / total) * 1000) / 10 : 0,
        acumuladoPct: Math.round(pct * 1000) / 10,
        classe,
      };
    });
}

export interface DepsOperacaoResolve {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  /** Lançamento no razão do ERP (receita de plano, despesa de repasse e de material). */
  lancarRazao?: (
    tenant: string,
    empresa: string,
    l: {
      chave: string;
      tipo: "receita" | "despesa";
      categoria: string;
      descricao: string;
      valor: number;
      vencimento: string;
      status: "pendente" | "pago";
      pagoEm?: string;
      meioPagamento?: string;
      contraparteNome?: string;
      documentoRef?: string;
      origem: string;
      origemId: string;
    },
  ) => Promise<unknown>;
  /** Taxa da plataforma e ISS retido gravados pela empresa (resolve-financeiro.ts). */
  parametros?: (tenant: string, empresa: string) => Promise<ParametrosResolve | null>;
  /** Transferência Pix do Asaas para o repasse. Sem ela, só o registro manual. */
  transferencia?: TransferenciaPix;
  agora?: () => Date;
}

export class OperacaoResolve {
  private d: DepsOperacaoResolve;
  private agora: () => Date;
  constructor(d: DepsOperacaoResolve) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }
  private iso() {
    return this.agora().toISOString();
  }
  hoje() {
    return new Date(this.agora().getTime() - 4 * 3600_000).toISOString().slice(0, 10);
  }
  // ----- ordem + execução -----
  private async ordem(tenant: string, empresa: string, protocolo: string) {
    const o = await this.d.servico.obter(tenant, empresa, protocolo);
    if (!o) throw new ErroResolve("Ordem não encontrada.", 404);
    return o;
  }

  private padraoChecklist(o: OrdemResolve) {
    return [
      { item: "Conferir o local e os riscos antes de começar", feito: false, obs: "" },
      ...o.itens.map((i) => ({
        item: `Executar: ${i.nome}${i.quantidade > 1 ? ` (${i.quantidade})` : ""}`,
        feito: false,
        obs: "",
      })),
      { item: "Testar o funcionamento junto com o cliente", feito: false, obs: "" },
      { item: "Deixar o local limpo", feito: false, obs: "" },
    ];
  }

  private execucaoInicial(o: OrdemResolve): ExecucaoOrdem {
    return {
      protocolo: o.protocolo,
      checklist: this.padraoChecklist(o),
      fotos: [],
      materiais: [],
      laudo: null,
      assinatura: null,
      geo: null,
      aCaminhoEm: null,
      inicioEm: null,
      fimEm: null,
      garantias: [],
      garantiaDe: null,
      garantiasAcionadas: [],
    };
  }

  async execucao(tenant: string, empresa: string, protocolo: string): Promise<ExecucaoOrdem> {
    const o = await this.ordem(tenant, empresa, protocolo);
    const e = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<ExecucaoOrdem>(TIPO.execucao, `${empresa}:${protocolo}`),
    );
    return e ?? this.execucaoInicial(o);
  }

  private async alterarExecucao(
    tenant: string,
    empresa: string,
    protocolo: string,
    fn: (e: ExecucaoOrdem, o: OrdemResolve) => void,
  ) {
    const o = await this.ordem(tenant, empresa, protocolo);
    const id = `${empresa}:${protocolo}`;
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const e = (await tx.obter<ExecucaoOrdem>(TIPO.execucao, id)) ?? this.execucaoInicial(o);
      fn(e, o);
      await tx.salvar(TIPO.execucao, id, empresa, e);
      return e;
    });
  }

  private exigirEmAndamento(o: OrdemResolve) {
    if (o.status === "concluida" || o.status === "cancelada")
      throw new ErroResolve(`Ordem ${o.status}: não aceita mais alterações.`, 409);
  }

  async ordensDoTecnico(tenant: string, empresa: string, tecnicoId: string | undefined, dia: string) {
    const lista = await this.d.servico.ordens(tenant, empresa, tecnicoId ? { tecnicoId } : {});
    return lista
      .filter(
        (o) =>
          o.agendamento &&
          (["agendada", "a_caminho", "em_execucao"].includes(o.status)
            ? o.agendamento.data <= dia
            : o.agendamento.data === dia),
      )
      .sort(
        (a, b) =>
          (a.agendamento?.data ?? "").localeCompare(b.agendamento?.data ?? "") || a.criadaEm.localeCompare(b.criadaEm),
      );
  }

  async aCaminho(tenant: string, empresa: string, autor: string, protocolo: string) {
    const o = await this.d.servico.mudarStatus(tenant, empresa, autor, protocolo, { status: "a_caminho" });
    await this.alterarExecucao(tenant, empresa, protocolo, (e) => {
      e.aCaminhoEm = this.iso();
    });
    return o;
  }

  async iniciar(tenant: string, empresa: string, autor: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({ latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional() })
      .parse(corpo ?? {});
    const o = await this.d.servico.mudarStatus(tenant, empresa, autor, protocolo, { status: "em_execucao" });
    await this.alterarExecucao(tenant, empresa, protocolo, (e) => {
      e.inicioEm = this.iso();
      if (d.latitude !== undefined && d.longitude !== undefined)
        e.geo = { latitude: d.latitude, longitude: d.longitude };
    });
    return o;
  }

  async checklist(tenant: string, empresa: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({
        itens: z
          .array(
            z.object({
              item: z.string().trim().min(2).max(200),
              feito: z.boolean(),
              obs: z.string().trim().max(300).default(""),
            }),
          )
          .min(1)
          .max(40),
      })
      .parse(corpo);
    return this.alterarExecucao(tenant, empresa, protocolo, (e, o) => {
      this.exigirEmAndamento(o);
      e.checklist = d.itens;
    });
  }

  async foto(tenant: string, empresa: string, autor: string, protocolo: string, corpo: unknown) {
    const { envioId, ...dados } = z
      .object({
        envioId: z.string().uuid().optional(),
        tipo: z.enum(["antes", "depois", "outro"]),
        dataUrl: imagem(1_400_000),
        legenda: z.string().trim().max(200).default(""),
      })
      .parse(corpo);
    const id = `foto-${envioId ?? randomUUID()}`;
    const e = await this.alterarExecucao(tenant, empresa, protocolo, (e, o) => {
      const anterior = e.fotos.find((f) => f.id === id);
      if (anterior) {
        if (
          anterior.autor === autor &&
          anterior.dataUrl === dados.dataUrl &&
          anterior.tipo === dados.tipo &&
          anterior.legenda === dados.legenda
        )
          return;
        throw new ErroResolve("Já existe outro envio para esta foto. Selecione a imagem novamente.", 409);
      }
      this.exigirEmAndamento(o);
      if (e.fotos.length >= 12) throw new ErroResolve("Limite de 12 fotos por ordem.");
      e.fotos.push({ id, ...dados, em: this.iso(), autor });
    });
    return e.fotos.map(({ dataUrl: _d, ...f }) => f);
  }

  async removerFoto(tenant: string, empresa: string, protocolo: string, fotoId: string) {
    await this.alterarExecucao(tenant, empresa, protocolo, (e, o) => {
      this.exigirEmAndamento(o);
      const i = e.fotos.findIndex((f) => f.id === fotoId);
      if (i < 0) throw new ErroResolve("Foto não encontrada.", 404);
      e.fotos.splice(i, 1);
    });
    return { ok: true };
  }

  async laudo(tenant: string, empresa: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({
        diagnostico: z.string().trim().min(5).max(2000),
        solucao: z.string().trim().min(5).max(2000),
        recomendacoes: z.string().trim().max(2000).default(""),
      })
      .parse(corpo);
    return this.alterarExecucao(tenant, empresa, protocolo, (e, o) => {
      this.exigirEmAndamento(o);
      e.laudo = d;
    });
  }

  async assinatura(tenant: string, empresa: string, protocolo: string, corpo: unknown) {
    const d = z.object({ nome: z.string().trim().min(2).max(120), dataUrl: imagem(400_000) }).parse(corpo);
    return this.alterarExecucao(tenant, empresa, protocolo, (e, o) => {
      this.exigirEmAndamento(o);
      const em = this.iso();
      const hashSha256 = createHash("sha256").update(`${protocolo}|${d.nome}|${em}|${d.dataUrl}`).digest("hex");
      e.assinatura = { nome: d.nome, dataUrl: d.dataUrl, em, hashSha256 };
    });
  }

  async concluir(tenant: string, empresa: string, autor: string, protocolo: string) {
    const o = await this.ordem(tenant, empresa, protocolo);
    const e = await this.execucao(tenant, empresa, protocolo);
    const faltas: string[] = [];
    if (o.status !== "em_execucao") faltas.push("iniciar o atendimento");
    if (e.checklist.some((c) => !c.feito)) faltas.push("concluir todos os itens do checklist");
    if (!e.fotos.some((f) => f.tipo === "depois")) faltas.push("anexar ao menos uma foto do serviço pronto");
    if (!e.laudo) faltas.push("preencher o laudo (diagnóstico e solução)");
    if (!e.assinatura) faltas.push("colher a assinatura do cliente");
    if (faltas.length) throw new ErroResolve(`Para concluir falta: ${faltas.join("; ")}.`, 409);
    const catalogo = new Map(
      (await this.d.servico.catalogo(tenant, empresa, false)).map((i: ItemCatalogoResolve) => [i.codigo, i]),
    );
    const hoje = this.hoje();
    const ordem = await this.d.servico.mudarStatus(tenant, empresa, autor, protocolo, {
      status: "concluida",
      nota: "Serviço concluído com laudo e assinatura do cliente.",
    });
    await this.alterarExecucao(tenant, empresa, protocolo, (x) => {
      x.fimEm = this.iso();
      x.garantias = o.itens
        .map((i) => {
          const dias = i.codigo ? (catalogo.get(i.codigo)?.garantiaDias ?? 90) : 90;
          return { item: i.nome, dias, validaAte: somarDias(hoje, dias) };
        })
        .filter((g) => g.dias > 0);
    });
    return ordem;
  }

  async laudoHtml(tenant: string, empresa: string, protocolo: string) {
    const o = await this.ordem(tenant, empresa, protocolo);
    const e = await this.execucao(tenant, empresa, protocolo);
    const linhas = (t: string) => esc(t).replace(/\n/g, "<br>");
    const dataBr = (iso: string | null) =>
      iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "—";
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Laudo ${esc(protocolo)}</title>
<style>@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;font-size:12px;color:#111}h1{font-size:18px;margin:0 0 4px}
h2{font-size:13px;margin:16px 0 6px;border-bottom:1px solid #999}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px;text-align:left}
.fotos{display:flex;flex-wrap:wrap;gap:6px}.fotos figure{margin:0;width:31%}.fotos img{width:100%;border:1px solid #ccc}.fotos figcaption{font-size:10px}
.ass img{height:70px;border-bottom:1px solid #333}.muted{color:#555;font-size:10px}</style></head><body>
<h1>Laudo de atendimento · ${esc(protocolo)}</h1>
<div class="muted">Status: ${esc(o.status)} · Técnico: ${esc(o.agendamento?.tecnicoNome ?? "—")} · Início: ${dataBr(e.inicioEm)} · Fim: ${dataBr(e.fimEm)}</div>
<h2>Cliente e local</h2><div>${esc(o.cliente.nome)} — ${esc(o.cliente.endereco)}, ${esc(o.cliente.bairro)}, ${esc(o.cliente.cidade)}</div>
<h2>Serviços</h2><table><tr><th>Serviço</th><th>Qtd.</th></tr>${o.itens.map((i) => `<tr><td>${esc(i.nome)}</td><td>${i.quantidade}</td></tr>`).join("")}</table>
<h2>Checklist</h2><table>${e.checklist.map((c) => `<tr><td>${c.feito ? "✔" : "✘"} ${esc(c.item)}</td><td>${esc(c.obs)}</td></tr>`).join("")}</table>
<h2>Diagnóstico</h2><div>${e.laudo ? linhas(e.laudo.diagnostico) : "—"}</div>
<h2>Solução aplicada</h2><div>${e.laudo ? linhas(e.laudo.solucao) : "—"}</div>
${e.laudo?.recomendacoes ? `<h2>Recomendações</h2><div>${linhas(e.laudo.recomendacoes)}</div>` : ""}
${e.materiais.length ? `<h2>Materiais</h2><table><tr><th>Material</th><th>Qtd.</th></tr>${e.materiais.map((m) => `<tr><td>${esc(m.nome)}</td><td>${m.quantidade} ${esc(m.unidade)}</td></tr>`).join("")}</table>` : ""}
${e.garantias.length ? `<h2>Garantia</h2><table><tr><th>Serviço</th><th>Prazo</th><th>Válida até</th></tr>${e.garantias.map((g) => `<tr><td>${esc(g.item)}</td><td>${g.dias} dias</td><td>${g.validaAte.split("-").reverse().join("/")}</td></tr>`).join("")}</table>` : ""}
${e.fotos.length ? `<h2>Fotos</h2><div class="fotos">${e.fotos.map((f) => `<figure><img src="${esc(f.dataUrl)}" alt=""><figcaption>${esc(f.tipo)} · ${esc(f.legenda)}</figcaption></figure>`).join("")}</div>` : ""}
<h2>Assinatura do cliente</h2>${e.assinatura ? `<div class="ass"><img src="${esc(e.assinatura.dataUrl)}" alt="Assinatura"><div>${esc(e.assinatura.nome)} · ${dataBr(e.assinatura.em)}</div><div class="muted">Assinatura eletrônica simples (Lei 14.063/2020). SHA-256: ${e.assinatura.hashSha256}</div></div>` : "<div>Não colhida.</div>"}
</body></html>`;
  }

  // ----- materiais e almoxarifado -----
  async materiais(tenant: string, empresa: string) {
    return (
      await this.d.repositorio.transacao(tenant, (tx) => tx.listar<MaterialResolve>(TIPO.material, empresa))
    ).sort((a, b) => a.nome.localeCompare(b.nome));
  }
  async salvarMaterial(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        codigo: z.string().trim().min(1).max(40),
        nome: z.string().trim().min(2).max(120),
        unidade: z.string().trim().min(1).max(10).default("un"),
        custoCentavos: z.number().int().min(0).max(100_000_00),
        estoqueMinimo: z.number().min(0).max(1_000_000).default(0),
        ativo: z.boolean().default(true),
      })
      .parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const id = d.id ?? `mat-${randomUUID()}`;
      const atual = await tx.obter<MaterialResolve>(TIPO.material, `${empresa}:${id}`);
      const m: MaterialResolve = { ...d, id, saldo: atual?.saldo ?? 0 };
      await tx.salvar(TIPO.material, `${empresa}:${id}`, empresa, m);
      return m;
    });
  }
  private async movimentar(
    tenant: string,
    empresa: string,
    autor: string,
    materialId: string,
    tipo: MovimentoMaterial["tipo"],
    quantidade: number,
    custo: number | null,
    protocolo: string | null,
    documento: string,
  ) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const m = await tx.obter<MaterialResolve>(TIPO.material, `${empresa}:${materialId}`);
      if (!m) throw new ErroResolve("Material não encontrado.", 404);
      const delta = tipo === "consumo" ? -quantidade : quantidade;
      if (m.saldo + delta < 0)
        throw new ErroResolve(`Estoque insuficiente de ${m.nome} (saldo ${m.saldo} ${m.unidade}).`, 409);
      if (tipo === "entrada" && custo !== null && m.saldo + quantidade > 0)
        m.custoCentavos = Math.round((m.saldo * m.custoCentavos + quantidade * custo) / (m.saldo + quantidade));
      m.saldo = Math.round((m.saldo + delta) * 1000) / 1000;
      const mov: MovimentoMaterial = {
        id: `mov-${randomUUID()}`,
        materialId,
        tipo,
        quantidade,
        custoUnitarioCentavos: custo ?? m.custoCentavos,
        protocolo,
        documento,
        em: this.iso(),
        autor,
      };
      await tx.salvar(TIPO.material, `${empresa}:${materialId}`, empresa, m);
      await tx.salvar(TIPO.movimento, `${empresa}:${mov.id}`, empresa, mov);
      return { material: m, movimento: mov };
    });
  }
  async entrada(tenant: string, empresa: string, autor: string, materialId: string, corpo: unknown) {
    const d = z
      .object({
        quantidade: z.number().positive().max(1_000_000),
        custoCentavos: z.number().int().min(0).max(100_000_00).optional(),
        documento: z.string().trim().min(1).max(80),
      })
      .parse(corpo);
    return this.movimentar(
      tenant,
      empresa,
      autor,
      materialId,
      "entrada",
      d.quantidade,
      d.custoCentavos ?? null,
      null,
      d.documento,
    );
  }
  async consumir(tenant: string, empresa: string, autor: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({ materialId: z.string().min(1).max(80), quantidade: z.number().positive().max(10_000) })
      .parse(corpo);
    const o = await this.ordem(tenant, empresa, protocolo);
    this.exigirEmAndamento(o);
    const { material } = await this.movimentar(
      tenant,
      empresa,
      autor,
      d.materialId,
      "consumo",
      d.quantidade,
      null,
      protocolo,
      protocolo,
    );
    return this.alterarExecucao(tenant, empresa, protocolo, (e) => {
      e.materiais.push({
        materialId: material.id,
        nome: material.nome,
        unidade: material.unidade,
        quantidade: d.quantidade,
        custoUnitarioCentavos: material.custoCentavos,
      });
    });
  }
  async curvaAbc(tenant: string, empresa: string, dias: number) {
    const desde = new Date(this.agora().getTime() - dias * 86_400_000).toISOString();
    const [movs, mats] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<MovimentoMaterial>(TIPO.movimento, empresa),
      await tx.listar<MaterialResolve>(TIPO.material, empresa),
    ]);
    const nome = new Map(mats.map((m) => [m.id, m]));
    const consumo = new Map<string, { quantidade: number; valor: number }>();
    for (const m of movs) {
      if (m.tipo !== "consumo" || m.em < desde) continue;
      const c = consumo.get(m.materialId) ?? { quantidade: 0, valor: 0 };
      c.quantidade += m.quantidade;
      c.valor += Math.round(m.quantidade * m.custoUnitarioCentavos);
      consumo.set(m.materialId, c);
    }
    const itens = [...consumo].map(([materialId, c]) => ({
      materialId,
      nome: nome.get(materialId)?.nome ?? materialId,
      unidade: nome.get(materialId)?.unidade ?? "",
      quantidade: c.quantidade,
      valor: c.valor,
    }));
    return {
      dias,
      itens: classificarAbc(itens),
      abaixoDoMinimo: mats
        .filter((m) => m.ativo && m.saldo < m.estoqueMinimo)
        .map((m) => ({ id: m.id, nome: m.nome, saldo: m.saldo, minimo: m.estoqueMinimo, unidade: m.unidade })),
    };
  }

  // ----- viaturas -----
  async viaturas(tenant: string, empresa: string) {
    return (await this.d.repositorio.transacao(tenant, (tx) => tx.listar<ViaturaResolve>(TIPO.viatura, empresa))).sort(
      (a, b) => a.placa.localeCompare(b.placa),
    );
  }
  async salvarViatura(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        placa: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/, "Placa no padrão ABC1234 ou ABC1D23."),
        modelo: z.string().trim().min(2).max(80),
        tecnicoId: z.string().max(80).nullable().default(null),
        kmAtual: z.number().int().min(0).max(5_000_000),
        proximaRevisaoKm: z.number().int().min(0).max(5_000_000).nullable().default(null),
        ativo: z.boolean().default(true),
      })
      .parse(corpo);
    const v: ViaturaResolve = { ...d, placa: d.placa.replace("-", ""), id: d.id ?? `via-${randomUUID()}` };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.viatura, `${empresa}:${v.id}`, empresa, v));
    return v;
  }

  // ----- roteiro -----
  async config(tenant: string, empresa: string) {
    return (
      (await this.d.repositorio.transacao(tenant, (tx) =>
        tx.obter<{ base: { latitude: number; longitude: number; endereco: string } | null }>(
          TIPO.config,
          `${empresa}:geral`,
        ),
      )) ?? { base: null }
    );
  }
  async salvarConfig(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({
        base: z
          .object({
            latitude: z.number().min(-90).max(90),
            longitude: z.number().min(-180).max(180),
            endereco: z.string().trim().min(3).max(200),
          })
          .nullable(),
      })
      .parse(corpo);
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.config, `${empresa}:geral`, empresa, d));
    return d;
  }
  async marcarLocal(tenant: string, empresa: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
      .parse(corpo);
    return this.alterarExecucao(tenant, empresa, protocolo, (e) => {
      e.geo = d;
    });
  }
  async rota(tenant: string, empresa: string, dia: string, tecnicoId: string) {
    const ordens = (await this.d.servico.ordens(tenant, empresa, { tecnicoId })).filter(
      (o) => o.agendamento?.data === dia && o.status !== "cancelada",
    );
    const { base } = await this.config(tenant, empresa);
    const execs = await Promise.all(ordens.map((o) => this.execucao(tenant, empresa, o.protocolo)));
    const comGeo = ordens.map((o, i) => ({ o, geo: execs[i]?.geo ?? null })).filter((x) => x.geo);
    const semGeo = ordens.filter((_, i) => !execs[i]?.geo);
    const faixa = { manha: 0, tarde: 1, noite: 2 } as const;
    const ordenadas: { o: OrdemResolve; geo: { latitude: number; longitude: number } | null; km: number | null }[] = [];
    // Respeita a faixa combinada com o cliente: otimiza o percurso dentro de cada faixa.
    let ponto = base ? { latitude: base.latitude, longitude: base.longitude } : (comGeo[0]?.geo ?? null);
    for (const f of ["manha", "tarde", "noite"] as const) {
      const grupo = comGeo.filter((x) => x.o.agendamento?.faixa === f);
      if (!grupo.length || !ponto) {
        for (const x of grupo) ordenadas.push({ o: x.o, geo: x.geo, km: null });
        continue;
      }
      const idx = ordenarParadas(
        ponto,
        grupo.map((x) => x.geo as { latitude: number; longitude: number }),
      );
      for (const i of idx) {
        const x = grupo[i];
        if (!x?.geo) continue;
        ordenadas.push({ o: x.o, geo: x.geo, km: Math.round(distanciaKm(ponto, x.geo) * 10) / 10 });
        ponto = x.geo;
      }
    }
    semGeo.sort(
      (a, b) =>
        faixa[a.agendamento?.faixa ?? "noite"] - faixa[b.agendamento?.faixa ?? "noite"] ||
        a.cliente.bairro.localeCompare(b.cliente.bairro),
    );
    const paradas = [
      ...ordenadas.map((x) => ({ ...x, localizacao: "marcada" as const })),
      ...semGeo.map((o) => ({ o, geo: null, km: null, localizacao: "sem_local" as const })),
    ];
    const destinoTexto = (x: (typeof paradas)[number]) =>
      x.geo
        ? `${x.geo.latitude},${x.geo.longitude}`
        : `${x.o.cliente.endereco}, ${x.o.cliente.bairro}, ${x.o.cliente.cidade}`;
    const link =
      paradas.length > 0
        ? `https://www.google.com/maps/dir/?api=1${base ? `&origin=${encodeURIComponent(`${base.latitude},${base.longitude}`)}` : ""}&destination=${encodeURIComponent(destinoTexto(paradas[paradas.length - 1] as (typeof paradas)[number]))}${paradas.length > 1 ? `&waypoints=${encodeURIComponent(paradas.slice(0, -1).map(destinoTexto).join("|"))}` : ""}&travelmode=driving`
        : null;
    return {
      data: dia,
      tecnicoId,
      base,
      kmEstimado: Math.round(ordenadas.reduce((s, x) => s + (x.km ?? 0), 0) * 10) / 10,
      paradas: paradas.map((x, i) => ({
        ordem: i + 1,
        protocolo: x.o.protocolo,
        status: x.o.status,
        faixa: x.o.agendamento?.faixa ?? null,
        cliente: x.o.cliente.nome,
        endereco: `${x.o.cliente.endereco}, ${x.o.cliente.bairro}`,
        servicos: x.o.itens.map((it) => it.nome),
        localizacao: x.localizacao,
        kmDesdeAnterior: x.km,
      })),
      linkMapa: link,
      observacao: semGeo.length
        ? `${semGeo.length} ordem(ns) sem localização marcada: entram no fim, agrupadas por bairro. Marque o local para otimizar.`
        : null,
    };
  }

  // ----- garantia -----
  private async ordemDoCliente(dados: unknown) {
    const d = z
      .object({
        site: z.string().min(2).max(60),
        protocolo: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^RES-\d{4}-\d{6}$/),
        final4: z.string().regex(/^\d{4}$/),
      })
      .passthrough()
      .parse(dados);
    const s = await this.d.resolverSite(d.site);
    if (!s) throw new ErroResolve("Loja não encontrada.", 404);
    const o = await this.d.servico.obter(s.tenantId, s.empresaId, d.protocolo);
    if (!o || !o.cliente.telefone.endsWith(d.final4))
      throw new ErroResolve("Protocolo não encontrado para este telefone.", 404);
    return { o, tenant: s.tenantId, empresa: s.empresaId };
  }

  async garantiaPublica(dados: unknown) {
    const { o, tenant, empresa } = await this.ordemDoCliente(dados);
    const e = await this.execucao(tenant, empresa, o.protocolo);
    const hoje = this.hoje();
    return {
      protocolo: o.protocolo,
      concluida: o.status === "concluida",
      concluidaEm: e.fimEm,
      garantias: e.garantias.map((g) => ({ ...g, vigente: g.validaAte >= hoje })),
      comoAcionar: "Fale com a Resolve pelo WhatsApp ou telefone informando este protocolo.",
    };
  }

  async acionarGarantia(tenant: string, empresa: string, autor: string, protocolo: string, corpo: unknown) {
    const d = z.object({ defeito: z.string().trim().min(5).max(500), site: z.string().min(2).max(60) }).parse(corpo);
    const o = await this.ordem(tenant, empresa, protocolo);
    const e = await this.execucao(tenant, empresa, protocolo);
    const hoje = this.hoje();
    if (o.status !== "concluida") throw new ErroResolve("Garantia só de ordem concluída.", 409);
    if (!e.garantias.some((g) => g.validaAte >= hoje))
      throw new ErroResolve("Garantia vencida para todos os serviços desta ordem.", 409);
    const nova = await this.d.servico.abrirPedido(
      {
        site: d.site,
        nome: o.cliente.nome,
        telefone: o.cliente.telefone,
        endereco: o.cliente.endereco,
        bairro: o.cliente.bairro,
        cidade: o.cliente.cidade,
        servicos: [{ codigo: null, descricao: `Garantia de ${protocolo}`, quantidade: 1 }],
        observacao: `Garantia da ordem ${protocolo}, sem cobrança. Defeito relatado: ${d.defeito}`,
        consentimento: true,
      },
      "equipe",
      autor,
    );
    await this.alterarExecucao(tenant, empresa, protocolo, (x) => {
      x.garantiasAcionadas.push(nova.protocolo);
    });
    await this.alterarExecucao(tenant, empresa, nova.protocolo, (x) => {
      x.garantiaDe = protocolo;
    });
    return nova;
  }

  // ----- avaliações -----
  async avaliar(dados: unknown) {
    const d = z
      .object({
        nota: z.number().int().min(1).max(5),
        comentario: z.string().trim().max(500).default(""),
        autorizaPublicar: z.boolean().default(false),
      })
      .parse(dados);
    const { o, tenant, empresa } = await this.ordemDoCliente(dados);
    if (o.status !== "concluida")
      throw new ErroResolve("A avaliação fica disponível depois que o serviço é concluído.", 409);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      if (await tx.obter(TIPO.avaliacao, `${empresa}:${o.protocolo}`))
        throw new ErroResolve("Este atendimento já foi avaliado.", 409);
      const a: AvaliacaoResolve = {
        protocolo: o.protocolo,
        nota: d.nota,
        comentario: d.comentario.replace(/\d{8,}/g, "…"),
        autorizaPublicar: d.autorizaPublicar,
        oculta: false,
        resposta: null,
        nomePublico: nomePublico(o.cliente.nome),
        bairro: o.cliente.bairro,
        servico: o.itens
          .map((i) => i.nome)
          .join(", ")
          .slice(0, 120),
        em: this.iso(),
      };
      await tx.salvar(TIPO.avaliacao, `${empresa}:${o.protocolo}`, empresa, a);
      return { ok: true };
    });
  }
  async avaliacoes(tenant: string, empresa: string) {
    return (
      await this.d.repositorio.transacao(tenant, (tx) => tx.listar<AvaliacaoResolve>(TIPO.avaliacao, empresa))
    ).sort((a, b) => b.em.localeCompare(a.em));
  }
  async avaliacoesPublicas(site: string) {
    const s = await this.d.resolverSite(site);
    if (!s) throw new ErroResolve("Loja não encontrada.", 404);
    const todas = await this.avaliacoes(s.tenantId, s.empresaId);
    const publicas = todas.filter((a) => a.autorizaPublicar && !a.oculta);
    // A média considera todas as avaliações (também as não publicadas), para não maquiar a nota.
    const media = todas.length ? Math.round((todas.reduce((x, a) => x + a.nota, 0) / todas.length) * 10) / 10 : null;
    return {
      media,
      total: todas.length,
      avaliacoes: publicas.slice(0, 30).map(({ protocolo: _p, autorizaPublicar: _a, oculta: _o, ...a }) => a),
    };
  }
  async moderar(tenant: string, empresa: string, protocolo: string, corpo: unknown) {
    const d = z
      .object({ oculta: z.boolean().optional(), resposta: z.string().trim().max(500).nullable().optional() })
      .parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const a = await tx.obter<AvaliacaoResolve>(TIPO.avaliacao, `${empresa}:${protocolo}`);
      if (!a) throw new ErroResolve("Avaliação não encontrada.", 404);
      if (d.oculta !== undefined) a.oculta = d.oculta;
      if (d.resposta !== undefined) a.resposta = d.resposta || null;
      await tx.salvar(TIPO.avaliacao, `${empresa}:${protocolo}`, empresa, a);
      return a;
    });
  }

  // ----- planos preventivos -----
  async planos(tenant: string, empresa: string) {
    const lista = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<PlanoPreventivo>(TIPO.plano, empresa));
    const ativos = lista.filter((p) => p.ativo);
    return {
      planos: lista.sort((a, b) => a.proximaVisita.localeCompare(b.proximaVisita)),
      receitaRecorrenteMensalCentavos: ativos.reduce((s, p) => s + p.valorMensalCentavos, 0),
      ativos: ativos.length,
    };
  }
  async salvarPlano(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = z
      .object({
        id: z.string().max(80).optional(),
        cliente: z.object({
          nome: z.string().trim().min(2).max(120),
          telefone: z
            .string()
            .transform(so)
            .refine((t) => t.length >= 10 && t.length <= 13, "Telefone com DDD."),
          endereco: z.string().trim().min(5).max(200),
          bairro: z.string().trim().min(2).max(80),
          cidade: z.string().trim().min(2).max(80).default("Tangará da Serra"),
        }),
        itens: z
          .array(
            z.object({
              codigo: z.string().max(40).nullable().default(null),
              descricao: z.string().trim().min(2).max(160),
              quantidade: z.number().int().min(1).max(50),
            }),
          )
          .min(1)
          .max(20),
        periodicidadeMeses: z.number().int().min(1).max(24),
        valorMensalCentavos: z.number().int().min(0).max(10_000_000),
        proximaVisita: data,
        ativo: z.boolean().default(true),
        consentimento: z.literal(true, { message: "Registre a autorização do cliente para o plano." }),
      })
      .parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const id = d.id ?? `plano-${randomUUID()}`;
      const atual = await tx.obter<PlanoPreventivo>(TIPO.plano, `${empresa}:${id}`);
      const p: PlanoPreventivo = {
        id,
        cliente: d.cliente,
        itens: d.itens,
        periodicidadeMeses: d.periodicidadeMeses,
        valorMensalCentavos: d.valorMensalCentavos,
        proximaVisita: d.proximaVisita,
        ativo: d.ativo,
        ordensGeradas: atual?.ordensGeradas ?? [],
        consentimentoEm: atual?.consentimentoEm ?? this.iso(),
        criadoEm: atual?.criadoEm ?? this.iso(),
        criadoPor: atual?.criadoPor ?? autor,
      };
      await tx.salvar(TIPO.plano, `${empresa}:${id}`, empresa, p);
      return p;
    });
  }
  /** Abre as ordens das visitas que vencem até a data (padrão: hoje + 7 dias) e lança a mensalidade no razão. */
  async gerarOrdensPlanos(tenant: string, empresa: string, autor: string, site: string, ate?: string) {
    const limite = ate ?? somarDias(this.hoje(), 7);
    const { planos } = await this.planos(tenant, empresa);
    const geradas: string[] = [];
    for (const p of planos.filter((x) => x.ativo && x.proximaVisita <= limite)) {
      const o = await this.d.servico.abrirPedido(
        {
          site,
          nome: p.cliente.nome,
          telefone: p.cliente.telefone,
          endereco: p.cliente.endereco,
          bairro: p.cliente.bairro,
          cidade: p.cliente.cidade,
          servicos: p.itens,
          preferencia: { data: p.proximaVisita, faixa: null },
          observacao: `Visita do plano preventivo ${p.id}.`,
          consentimento: true,
        },
        "equipe",
        autor,
      );
      geradas.push(o.protocolo);
      const visita = p.proximaVisita;
      await this.d.repositorio.transacao(tenant, async (tx) => {
        const atual = await tx.obter<PlanoPreventivo>(TIPO.plano, `${empresa}:${p.id}`);
        if (!atual) return;
        atual.ordensGeradas.push(o.protocolo);
        atual.proximaVisita = somarMesesData(visita, atual.periodicidadeMeses);
        await tx.salvar(TIPO.plano, `${empresa}:${p.id}`, empresa, atual);
      });
      if (p.valorMensalCentavos > 0)
        await this.d
          .lancarRazao?.(tenant, empresa, {
            chave: `resolve:plano:${p.id}:${visita}`,
            tipo: "receita",
            categoria: "Serviços prestados",
            descricao: `Plano preventivo ${p.cliente.nome} (${p.periodicidadeMeses} ${p.periodicidadeMeses > 1 ? "meses" : "mês"})`,
            valor: (p.valorMensalCentavos * p.periodicidadeMeses) / 100,
            vencimento: visita,
            status: "pendente",
            contraparteNome: p.cliente.nome,
            documentoRef: o.protocolo,
            origem: "resolve",
            origemId: o.protocolo,
          })
          .catch(() => undefined);
    }
    return { ate: limite, ordens: geradas };
  }

  // ----- repasses -----
  async configRepasse(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({
        tecnicoId: z.string().min(2).max(80),
        percentual: z.number().min(0).max(100),
        chavePix: z.string().trim().max(120).nullable().default(null),
      })
      .parse(corpo);
    await this.d.repositorio.transacao(tenant, (tx) =>
      tx.salvar(TIPO.repasseConfig, `${empresa}:${d.tecnicoId}`, empresa, d),
    );
    return d;
  }
  async repasses(tenant: string, empresa: string, status?: "pendente" | "pago") {
    const [ordens, tecnicos] = await Promise.all([
      this.d.servico.ordens(tenant, empresa, { status: "concluida" }),
      this.d.servico.tecnicos(tenant, empresa),
    ]);
    const [configs, pagos] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<{ tecnicoId: string; percentual: number; chavePix: string | null }>(TIPO.repasseConfig, empresa),
      await tx.listar<RepasseRegistro>(TIPO.repasse, empresa),
    ]);
    const cfg = new Map(configs.map((c) => [c.tecnicoId, c]));
    const tec = new Map(tecnicos.map((t: TecnicoResolve) => [t.id, t]));
    const pago = new Map(pagos.map((p) => [p.protocolo, p]));
    const parametros = (await this.d.parametros?.(tenant, empresa)) ?? null;
    const linhas = ordens
      .filter(
        (o) =>
          o.pagamento &&
          o.agendamento &&
          (cfg.has(o.agendamento.tecnicoId) || tec.get(o.agendamento.tecnicoId)?.tipo === "parceiro"),
      )
      .map((o) => {
        const tecnicoId = o.agendamento?.tecnicoId as string;
        const c = cfg.get(tecnicoId);
        const base = o.valorCombinadoCentavos ?? o.estimativaCentavos;
        const p = pago.get(o.protocolo);
        const calc = calcularRepasse(base, c?.percentual ?? null, parametros);
        return {
          protocolo: o.protocolo,
          tecnicoId,
          tecnico: tec.get(tecnicoId)?.nome ?? tecnicoId,
          baseCentavos: base,
          percentual: calc?.percentual ?? null,
          brutoCentavos: calc?.brutoCentavos ?? null,
          issRetidoCentavos: calc?.issRetidoCentavos ?? null,
          valorCentavos: p?.valorCentavos ?? calc?.liquidoCentavos ?? null,
          chavePix: c?.chavePix ?? null,
          // Transferência no Asaas ainda sem o aviso de concluída conta como pendente (com a referência).
          status: p && p.situacao !== "solicitada" ? ("pago" as const) : ("pendente" as const),
          transferencia: p?.situacao === "solicitada" ? { id: p.referencia, em: p.pagoEm } : null,
          pagoEm: p && p.situacao !== "solicitada" ? p.pagoEm : null,
          referencia: p?.referencia ?? null,
          pendencia: calc
            ? null
            : "Defina o percentual de repasse deste parceiro ou a taxa da plataforma nos parâmetros da Resolve.",
        };
      });
    const filtradas = status ? linhas.filter((l) => l.status === status) : linhas;
    return {
      repasses: filtradas,
      pendenteCentavos: linhas.filter((l) => l.status === "pendente").reduce((s, l) => s + (l.valorCentavos ?? 0), 0),
    };
  }
  async pagarRepasse(tenant: string, empresa: string, autor: string, protocolo: string, corpo: unknown, site?: string) {
    const d = z
      .discriminatedUnion("forma", [
        z.object({
          forma: z.enum(["pix", "transferencia", "dinheiro"]),
          referencia: z.string().trim().min(3).max(120),
        }),
        z.object({ forma: z.literal("pix_asaas") }),
      ])
      .parse(corpo);
    const { repasses } = await this.repasses(tenant, empresa);
    const r = repasses.find((x) => x.protocolo === protocolo);
    if (!r) throw new ErroResolve("Repasse não encontrado (a ordem precisa estar concluída e paga).", 404);
    if (r.status === "pago") throw new ErroResolve("Repasse já registrado como pago.", 409);
    if (r.transferencia) throw new ErroResolve("Transferência já solicitada no Asaas: aguarde o aviso.", 409);
    if (r.valorCentavos === null) throw new ErroResolve(r.pendencia ?? "Repasse sem valor.", 409);
    if (d.forma === "pix_asaas") {
      if (!this.d.transferencia) throw new ErroResolve("Transferência do Asaas não configurada (ASAAS_API_KEY).", 503);
      if (!r.chavePix) throw new ErroResolve("Cadastre a chave Pix do parceiro no repasse.", 409);
      if (!site) throw new ErroResolve("Site da sessão não identificado.", 400);
      if (r.valorCentavos <= 0) throw new ErroResolve("Repasse sem valor a transferir.", 409);
      let t: { id: string; situacao: string };
      try {
        t = await this.d.transferencia.transferir({
          valorCentavos: r.valorCentavos,
          chavePix: r.chavePix,
          descricao: `Repasse Resolve ${protocolo}`,
          referenciaExterna: referenciaRepasse(site, protocolo),
        });
      } catch (erro) {
        throw new ErroResolve(erro instanceof Error ? erro.message : "O Asaas não fez a transferência.", 502);
      }
      const solicitado: RepasseRegistro = {
        protocolo,
        tecnicoId: r.tecnicoId,
        valorCentavos: r.valorCentavos,
        forma: "pix_asaas",
        referencia: t.id,
        pagoEm: this.iso(),
        autor,
        situacao: t.situacao === "DONE" ? "paga" : "solicitada",
      };
      await this.d.repositorio.transacao(tenant, (tx) =>
        tx.salvar(TIPO.repasse, `${empresa}:${protocolo}`, empresa, solicitado),
      );
      if (solicitado.situacao === "paga") await this.lancarRepasse(tenant, empresa, r.tecnico, solicitado);
      return solicitado;
    }
    const reg: RepasseRegistro = {
      protocolo,
      tecnicoId: r.tecnicoId,
      valorCentavos: r.valorCentavos,
      forma: d.forma,
      referencia: d.referencia,
      pagoEm: this.iso(),
      autor,
      situacao: "paga",
    };
    await this.d.repositorio.transacao(tenant, (tx) =>
      tx.salvar(TIPO.repasse, `${empresa}:${protocolo}`, empresa, reg),
    );
    await this.lancarRepasse(tenant, empresa, r.tecnico, reg);
    return reg;
  }

  /** Aviso do Asaas sobre a transferência do repasse: concluída vira paga; falha volta para pendente. */
  async avisoTransferencia(
    tenant: string,
    empresa: string,
    protocolo: string,
    transferenciaId: string,
    evento: string,
  ) {
    const reg = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<RepasseRegistro>(TIPO.repasse, `${empresa}:${protocolo}`),
    );
    if (reg?.forma !== "pix_asaas" || reg.referencia !== transferenciaId || reg.situacao !== "solicitada")
      return "ignorado";
    if (evento === "TRANSFER_DONE") {
      const pago: RepasseRegistro = { ...reg, situacao: "paga", pagoEm: this.iso() };
      await this.d.repositorio.transacao(tenant, (tx) =>
        tx.salvar(TIPO.repasse, `${empresa}:${protocolo}`, empresa, pago),
      );
      const tec = (await this.d.servico.tecnicos(tenant, empresa)).find((t) => t.id === reg.tecnicoId);
      await this.lancarRepasse(tenant, empresa, tec?.nome ?? reg.tecnicoId, pago);
      return "pago";
    }
    if (["TRANSFER_FAILED", "TRANSFER_CANCELLED"].includes(evento)) {
      await this.d.repositorio.transacao(tenant, (tx) => tx.remover(TIPO.repasse, `${empresa}:${protocolo}`, empresa));
      return "falhou";
    }
    return "ignorado";
  }

  private async lancarRepasse(tenant: string, empresa: string, tecnico: string, reg: RepasseRegistro) {
    const r = { valorCentavos: reg.valorCentavos, tecnico };
    const protocolo = reg.protocolo;
    const d = { forma: reg.forma };
    if (r.valorCentavos > 0)
      await this.d
        .lancarRazao?.(tenant, empresa, {
          chave: `resolve:repasse:${protocolo}`,
          tipo: "despesa",
          categoria: "Repasses a técnicos e parceiros",
          descricao: `Repasse ${r.tecnico} · ${protocolo}`,
          valor: r.valorCentavos / 100,
          vencimento: this.hoje(),
          status: "pago",
          pagoEm: reg.pagoEm,
          meioPagamento: d.forma,
          contraparteNome: r.tecnico,
          documentoRef: protocolo,
          origem: "resolve",
          origemId: protocolo,
        })
        .catch(() => undefined);
  }

  // ----- financeiro e metas -----
  async salvarMeta(tenant: string, empresa: string, corpo: unknown) {
    const d = z
      .object({
        mes: z.string().regex(/^\d{4}-\d{2}$/),
        receitaCentavos: z.number().int().min(0).max(1_000_000_000),
        ordensConcluidas: z.number().int().min(0).max(100_000),
      })
      .parse(corpo);
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.meta, `${empresa}:${d.mes}`, empresa, d));
    return d;
  }
  async financeiro(tenant: string, empresa: string, mes: string) {
    if (!/^\d{4}-\d{2}$/.test(mes)) throw new ErroResolve("Mês no formato AAAA-MM.");
    const mesLocal = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3600_000).toISOString().slice(0, 7);
    const [todas, catalogo] = await Promise.all([
      this.d.servico.ordens(tenant, empresa, {}),
      this.d.servico.catalogo(tenant, empresa, false),
    ]);
    const [pagos, meta, movs] = await this.d.repositorio.transacao(tenant, async (tx) => [
      await tx.listar<RepasseRegistro>(TIPO.repasse, empresa),
      await tx.obter<{ receitaCentavos: number; ordensConcluidas: number }>(TIPO.meta, `${empresa}:${mes}`),
      await tx.listar<MovimentoMaterial>(TIPO.movimento, empresa),
    ]);
    const categoria = new Map(catalogo.map((c) => [c.codigo, c.categoria]));
    const valor = (o: OrdemResolve) => o.valorCombinadoCentavos ?? o.estimativaCentavos;
    const pagasMes = todas.filter((o) => o.pagamento && mesLocal(o.pagamento.confirmadoEm) === mes);
    const concluidasMes = todas.filter((o) =>
      o.historico.some((h) => h.status === "concluida" && mesLocal(h.em) === mes),
    );
    const receita = pagasMes.reduce((s, o) => s + valor(o), 0);
    const repasses = pagos
      .filter((p) => p.situacao !== "solicitada" && mesLocal(p.pagoEm) === mes)
      .reduce((s, p) => s + p.valorCentavos, 0);
    const materiais = movs
      .filter((m) => m.tipo === "consumo" && mesLocal(m.em) === mes)
      .reduce((s, m) => s + Math.round(m.quantidade * m.custoUnitarioCentavos), 0);
    const aReceber = todas.filter((o) => o.status === "concluida" && !o.pagamento).reduce((s, o) => s + valor(o), 0);
    const porCategoria = new Map<string, number>();
    for (const o of pagasMes) {
      const total = o.itens.reduce((s, i) => s + i.quantidade * (i.precoUnitarioCentavos ?? 0), 0) || 1;
      for (const i of o.itens) {
        const cat = (i.codigo && categoria.get(i.codigo)) || "A orçar / outros";
        const parte =
          Math.round((valor(o) * (i.quantidade * (i.precoUnitarioCentavos ?? 0))) / total) ||
          (o.itens.length === 1 ? valor(o) : 0);
        porCategoria.set(cat, (porCategoria.get(cat) ?? 0) + parte);
      }
    }
    const margem = receita - repasses - materiais;
    return {
      mes,
      receitaCentavos: receita,
      repassesCentavos: repasses,
      materiaisCentavos: materiais,
      margemCentavos: margem,
      margemPct: receita > 0 ? Math.round((margem / receita) * 1000) / 10 : null,
      ordensPagas: pagasMes.length,
      ordensConcluidas: concluidasMes.length,
      ticketMedioCentavos: pagasMes.length ? Math.round(receita / pagasMes.length) : null,
      aReceberCentavos: aReceber,
      porCategoria: [...porCategoria]
        .map(([nome, v]) => ({ categoria: nome, receitaCentavos: v }))
        .sort((a, b) => b.receitaCentavos - a.receitaCentavos),
      meta: meta
        ? {
            ...meta,
            receitaAtingidaPct:
              meta.receitaCentavos > 0 ? Math.round((receita / meta.receitaCentavos) * 1000) / 10 : null,
            ordensAtingidaPct:
              meta.ordensConcluidas > 0 ? Math.round((concluidasMes.length / meta.ordensConcluidas) * 1000) / 10 : null,
          }
        : null,
    };
  }
}

const PERM_EQUIPE = ["*", "portal.gerenciar", "acesso.gerenciar", "resolve.operacao", "keyuser.resolve.apenas"];

export async function registrarOperacaoResolve(app: FastifyInstance, deps: DepsOperacaoResolve) {
  const op = new OperacaoResolve(deps);
  type Ctx = { s: Sessao; tenant: string; empresa: string; autor: string; equipe: boolean; tecnicoId: string | null };

  const contexto = async (req: FastifyRequest, reply: FastifyReply, soEquipe: boolean): Promise<Ctx | null> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) {
      reply.code(401).send({ erro: "Faça login na plataforma." });
      return null;
    }
    const e = await deps.resolverSite(s.site);
    if (!e) {
      reply.code(404).send({ erro: "Empresa não encontrada." });
      return null;
    }
    const equipe = s.permissoes.some((p) => PERM_EQUIPE.includes(p));
    let tecnicoId: string | null = null;
    if (!equipe) {
      if (soEquipe) {
        reply.code(403).send({ erro: "Sem permissão para a Resolve." });
        return null;
      }
      const t = (await deps.servico.tecnicos(e.tenantId, e.empresaId)).find(
        (x) => x.usuarioId === s.usuarioId && x.ativo,
      );
      if (!t) {
        reply.code(403).send({ erro: "Seu usuário não está ligado a um técnico ativo da Resolve." });
        return null;
      }
      tecnicoId = t.id;
    }
    return { s, tenant: e.tenantId, empresa: e.empresaId, autor: s.usuarioId, equipe, tecnicoId };
  };
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroResolve) return reply.code(e.status).send({ erro: e.message });
      if (e instanceof z.ZodError) return reply.code(400).send({ erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const rota =
    (soEquipe: boolean, fn: (c: Ctx, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      const c = await contexto(req, reply, soEquipe);
      if (!c) return;
      return tratar(reply, () => fn(c, req, reply));
    };
  const protocoloDe = (req: FastifyRequest) => String((req.params as { protocolo: string }).protocolo).toUpperCase();
  /** Técnico só mexe na ordem agendada para ele; a equipe mexe em qualquer uma. */
  const daOrdem = async (c: Ctx, protocolo: string) => {
    if (c.equipe) return;
    const o = await deps.servico.obter(c.tenant, c.empresa, protocolo);
    if (!o || o.agendamento?.tecnicoId !== c.tecnicoId) throw new ErroResolve("Ordem não encontrada.", 404);
  };
  const semFotos = (e: ExecucaoOrdem) => ({ ...e, fotos: e.fotos.map(({ dataUrl: _d, ...f }) => f) });

  // ----- técnico -----
  const T = "/api/resolve/tecnico";
  app.get(
    `${T}/ordens`,
    rota(false, async (c, req) => {
      const q = req.query as { data?: string; tecnicoId?: string };
      const proprio = c.equipe
        ? (await deps.servico.tecnicos(c.tenant, c.empresa)).find((x) => x.usuarioId === c.s.usuarioId && x.ativo)?.id
        : null;
      const tecnicoId = c.equipe ? q.tecnicoId || proprio || undefined : (c.tecnicoId ?? undefined);
      if (!c.equipe && !tecnicoId) throw new ErroResolve("Informe o técnico.");
      const dia = q.data && /^\d{4}-\d{2}-\d{2}$/.test(q.data) ? q.data : op.hoje();
      return { data: dia, ordens: await op.ordensDoTecnico(c.tenant, c.empresa, tecnicoId, dia) };
    }),
  );
  app.get(
    `${T}/ordens/:protocolo`,
    rota(false, async (c, req) => {
      const p = protocoloDe(req);
      await daOrdem(c, p);
      const [ordem, execucao] = await Promise.all([
        deps.servico.obter(c.tenant, c.empresa, p),
        op.execucao(c.tenant, c.empresa, p),
      ]);
      return { ordem, execucao: semFotos(execucao) };
    }),
  );
  app.get(
    `${T}/ordens/:protocolo/fotos/:fotoId`,
    rota(false, async (c, req, reply) => {
      const p = protocoloDe(req);
      await daOrdem(c, p);
      const e = await op.execucao(c.tenant, c.empresa, p);
      const f = e.fotos.find((x) => x.id === (req.params as { fotoId: string }).fotoId);
      if (!f) throw new ErroResolve("Foto não encontrada.", 404);
      const [cab, b64] = f.dataUrl.split(",");
      return reply
        .header("content-type", cab?.slice(5, cab.indexOf(";")) ?? "image/jpeg")
        .header("cache-control", "private, max-age=300")
        .send(Buffer.from(b64 ?? "", "base64"));
    }),
  );
  const acaoTecnico = (
    caminho: string,
    fn: (c: Ctx, p: string, corpo: unknown, req: FastifyRequest) => Promise<unknown>,
    limite = 64 * 1024,
  ) =>
    app.post(
      `${T}/ordens/:protocolo/${caminho}`,
      { bodyLimit: limite },
      rota(false, async (c, req) => {
        const p = protocoloDe(req);
        await daOrdem(c, p);
        return fn(c, p, req.body, req);
      }),
    );
  acaoTecnico("a-caminho", async (c, p) => ({ ordem: await op.aCaminho(c.tenant, c.empresa, c.autor, p) }));
  acaoTecnico("iniciar", async (c, p, b) => ({ ordem: await op.iniciar(c.tenant, c.empresa, c.autor, p, b) }));
  acaoTecnico("checklist", async (c, p, b) => ({ execucao: semFotos(await op.checklist(c.tenant, c.empresa, p, b)) }));
  acaoTecnico(
    "fotos",
    async (c, p, b) => ({ fotos: await op.foto(c.tenant, c.empresa, c.autor, p, b) }),
    2 * 1024 * 1024,
  );
  acaoTecnico("laudo", async (c, p, b) => ({ execucao: semFotos(await op.laudo(c.tenant, c.empresa, p, b)) }));
  acaoTecnico(
    "assinatura",
    async (c, p, b) => ({ execucao: semFotos(await op.assinatura(c.tenant, c.empresa, p, b)) }),
    600 * 1024,
  );
  acaoTecnico("materiais", async (c, p, b) => ({
    execucao: semFotos(await op.consumir(c.tenant, c.empresa, c.autor, p, b)),
  }));
  acaoTecnico("concluir", async (c, p) => ({ ordem: await op.concluir(c.tenant, c.empresa, c.autor, p) }));
  app.delete(
    `${T}/ordens/:protocolo/fotos/:fotoId`,
    rota(false, async (c, req) => {
      const p = protocoloDe(req);
      await daOrdem(c, p);
      return op.removerFoto(c.tenant, c.empresa, p, String((req.params as { fotoId: string }).fotoId));
    }),
  );
  app.get(
    `${T}/ordens/:protocolo/laudo`,
    rota(false, async (c, req, reply) => {
      const p = protocoloDe(req);
      await daOrdem(c, p);
      return reply.header("content-type", "text/html; charset=utf-8").send(await op.laudoHtml(c.tenant, c.empresa, p));
    }),
  );
  app.get(
    `${T}/materiais`,
    rota(false, async (c) => ({ materiais: (await op.materiais(c.tenant, c.empresa)).filter((m) => m.ativo) })),
  );

  // ----- público -----
  app.post("/api/publico/resolve/garantia", async (req, reply) => tratar(reply, () => op.garantiaPublica(req.body)));
  app.post("/api/publico/resolve/avaliar", async (req, reply) =>
    tratar(reply, async () => reply.code(201).send(await op.avaliar(req.body))),
  );
  app.get("/api/publico/resolve/avaliacoes", async (req, reply) =>
    tratar(reply, () => op.avaliacoesPublicas(String((req.query as { site?: string }).site ?? ""))),
  );

  // ----- equipe -----
  const E = "/api/resolve/equipe";
  app.get(
    `${E}/rota`,
    rota(true, async (c, req) => {
      const q = req.query as { data?: string; tecnicoId?: string };
      if (!q.tecnicoId) throw new ErroResolve("Informe o técnico.");
      return op.rota(
        c.tenant,
        c.empresa,
        q.data && /^\d{4}-\d{2}-\d{2}$/.test(q.data) ? q.data : op.hoje(),
        q.tecnicoId,
      );
    }),
  );
  app.get(
    `${E}/config`,
    rota(true, (c) => op.config(c.tenant, c.empresa)),
  );
  app.put(
    `${E}/config`,
    rota(true, (c, req) => op.salvarConfig(c.tenant, c.empresa, req.body)),
  );
  app.post(
    `${E}/ordens/:protocolo/local`,
    rota(true, async (c, req) => ({
      geo: (await op.marcarLocal(c.tenant, c.empresa, protocoloDe(req), req.body)).geo,
    })),
  );
  app.post(
    `${E}/ordens/:protocolo/acionar-garantia`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({
        ordem: await op.acionarGarantia(c.tenant, c.empresa, c.autor, protocoloDe(req), {
          ...(req.body as object),
          site: c.s.site,
        }),
      }),
    ),
  );
  app.get(
    `${E}/avaliacoes`,
    rota(true, async (c) => ({ avaliacoes: await op.avaliacoes(c.tenant, c.empresa) })),
  );
  app.post(
    `${E}/avaliacoes/:protocolo/moderar`,
    rota(true, async (c, req) => ({ avaliacao: await op.moderar(c.tenant, c.empresa, protocoloDe(req), req.body) })),
  );
  app.get(
    `${E}/planos`,
    rota(true, (c) => op.planos(c.tenant, c.empresa)),
  );
  app.put(
    `${E}/planos`,
    rota(true, async (c, req) => ({ plano: await op.salvarPlano(c.tenant, c.empresa, c.autor, req.body) })),
  );
  app.post(
    `${E}/planos/gerar-ordens`,
    rota(true, (c, req) =>
      op.gerarOrdensPlanos(c.tenant, c.empresa, c.autor, c.s.site, (req.body as { ate?: string } | null)?.ate),
    ),
  );
  app.get(
    `${E}/repasses`,
    rota(true, (c, req) => {
      const s = (req.query as { status?: string }).status;
      return op.repasses(c.tenant, c.empresa, s === "pago" || s === "pendente" ? s : undefined);
    }),
  );
  app.put(
    `${E}/repasses/config`,
    rota(true, async (c, req) => ({ config: await op.configRepasse(c.tenant, c.empresa, req.body) })),
  );
  app.post(
    `${E}/repasses/:protocolo/pagar`,
    rota(true, async (c, req) => ({
      repasse: await op.pagarRepasse(c.tenant, c.empresa, c.autor, protocoloDe(req), req.body, c.s.site),
    })),
  );
  app.get(
    `${E}/financeiro`,
    rota(true, (c, req) =>
      op.financeiro(c.tenant, c.empresa, (req.query as { mes?: string }).mes || op.hoje().slice(0, 7)),
    ),
  );
  app.put(
    `${E}/metas`,
    rota(true, async (c, req) => ({ meta: await op.salvarMeta(c.tenant, c.empresa, req.body) })),
  );
  app.get(
    `${E}/materiais`,
    rota(true, async (c) => ({ materiais: await op.materiais(c.tenant, c.empresa) })),
  );
  app.put(
    `${E}/materiais`,
    rota(true, async (c, req) => ({ material: await op.salvarMaterial(c.tenant, c.empresa, req.body) })),
  );
  app.post(
    `${E}/materiais/:id/entrada`,
    rota(true, async (c, req) =>
      op.entrada(c.tenant, c.empresa, c.autor, String((req.params as { id: string }).id), req.body),
    ),
  );
  app.get(
    `${E}/materiais/curva-abc`,
    rota(true, (c, req) => {
      const dias = Number((req.query as { dias?: string }).dias ?? 90);
      return op.curvaAbc(c.tenant, c.empresa, Number.isFinite(dias) && dias >= 7 && dias <= 730 ? dias : 90);
    }),
  );
  app.get(
    `${E}/viaturas`,
    rota(true, async (c) => ({ viaturas: await op.viaturas(c.tenant, c.empresa) })),
  );
  app.put(
    `${E}/viaturas`,
    rota(true, async (c, req) => ({ viatura: await op.salvarViatura(c.tenant, c.empresa, req.body) })),
  );
  return op;
}
