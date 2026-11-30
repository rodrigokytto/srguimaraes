/**
 * Classificação fiscal (NCM/CEST) sobre a tabela NCM gravada pela equipe.
 *
 * - A tabela vem do arquivo oficial da Receita (JSON da Nomenclatura Comum do Mercosul, com data de atualização e
 *   ato legal); a carga grava por capítulo, por empresa, com quem carregou e quando. CEST é opcional (lista
 *   {cest, ncm, descricao} do Convênio ICMS vigente, fornecida pela contabilidade).
 * - Com o Cérebro da plataforma, a IA escolhe entre os candidatos achados na tabela (nunca código fora dela) e
 *   devolve confiança; sem IA ou com falha dela, a sugestão sai pela busca textual na tabela com `origem: "regra"`.
 * - Toda sugestão exige revisão humana: fica "pendente_revisao" até alguém da equipe confirmar ou corrigir.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroFiscal } from "./emissao-focus.ts";

const digitos = (v: string) => v.replace(/\D/g, "");

/** Formato do JSON oficial da Receita (Classif/NCM), com CEST opcional. */
export const cargaTabelaNcmSchema = z.object({
  Data_Ultima_Atualizacao_NCM: z.string().min(6).max(40),
  Ato: z.string().max(300).optional(),
  Nomenclaturas: z
    .array(
      z
        .object({
          Codigo: z.string().min(2).max(12),
          Descricao: z.string().max(1000),
          Data_Fim: z.string().optional(),
        })
        .passthrough(),
    )
    .min(1)
    .max(30_000),
  cest: z
    .array(
      z.object({
        cest: z
          .string()
          .transform(digitos)
          .refine((v) => v.length === 7, "CEST com 7 dígitos."),
        ncm: z
          .string()
          .transform(digitos)
          .refine((v) => v.length >= 2 && v.length <= 8, "NCM do CEST inválido."),
        descricao: z.string().max(500),
      }),
    )
    .max(5000)
    .optional(),
});

export interface ItemNcm {
  codigo: string;
  descricao: string;
}
interface MetaTabelaNcm {
  dataAtualizacao: string;
  ato: string | null;
  total: number;
  totalCest: number;
  capitulos: string[];
  carregadoEm: string;
  carregadoPor: string;
}
interface CestTabela {
  cest: string;
  ncm: string;
  descricao: string;
}
export interface ClassificacaoNcm {
  id: string;
  empresaId: string;
  descricaoItem: string;
  ncm: string | null;
  descricaoNcm: string | null;
  cest: string | null;
  confianca: number;
  origem: "ia" | "regra";
  justificativa: string;
  revisaoHumanaObrigatoria: true;
  estado: "pendente_revisao" | "revisada";
  candidatos: { ncm: string; descricao: string; pontuacao: number }[];
  tabela: { dataAtualizacao: string; ato: string | null };
  criadoPor: string;
  criadoEm: string;
  revisao: { ncm: string; cest: string | null; por: string; em: string } | null;
}

export interface IaClassificacao {
  executar: (p: { tenantId: string; empresaId: string; tarefa: string; prompt: string }) => Promise<{
    texto: string;
    bloqueado?: boolean;
  }>;
}

const TIPO = {
  meta: "fiscal_ncm_meta",
  capitulo: "fiscal_ncm_capitulo",
  cest: "fiscal_ncm_cest",
  classificacao: "fiscal_ncm_classificacao",
} as const;

const PARADAS = new Set(["para", "com", "sem", "dos", "das", "de", "da", "do", "uso", "tipo", "outros", "outras"]);
const normalizarTexto = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const termos = (t: string) =>
  [...new Set(normalizarTexto(t).split(" "))].filter((p) => p.length >= 3 && !PARADAS.has(p)).map((p) => p.slice(0, 6));
const limparDescricao = (d: string) =>
  d
    .replace(/^[\s\-–]+/, "")
    .replace(/<[^>]+>/g, "")
    .trim();

/** Monta, para cada NCM de 8 dígitos vigente, a descrição com a hierarquia (posição, subposição, item). */
export function montarTabelaNcm(carga: z.output<typeof cargaTabelaNcmSchema>, hoje: string): ItemNcm[] {
  const porCodigo = new Map<string, string>();
  for (const n of carga.Nomenclaturas) {
    const fim = n.Data_Fim ? n.Data_Fim.split("/").reverse().join("-") : null;
    if (fim && /^\d{4}-\d{2}-\d{2}$/.test(fim) && fim < hoje) continue;
    porCodigo.set(digitos(n.Codigo), limparDescricao(n.Descricao));
  }
  const itens: ItemNcm[] = [];
  for (const [codigo, descricao] of porCodigo) {
    if (codigo.length !== 8) continue;
    const caminho = [4, 5, 6, 7]
      .map((n) => porCodigo.get(codigo.slice(0, n)))
      .filter((d): d is string => !!d && d !== descricao);
    itens.push({ codigo, descricao: [...new Set([...caminho, descricao])].join(" › ").slice(0, 600) });
  }
  return itens.sort((a, b) => a.codigo.localeCompare(b.codigo));
}

export function buscarNcm(tabela: ItemNcm[], texto: string, limite = 15) {
  const q = termos(texto);
  if (!q.length) return [];
  return tabela
    .map((i) => {
      const alvo = normalizarTexto(i.descricao);
      const pontos = q.reduce((s, t) => s + (alvo.includes(t) ? 1 : 0), 0);
      return { ncm: i.codigo, descricao: i.descricao, pontuacao: Math.round((pontos / q.length) * 100) / 100 };
    })
    .filter((c) => c.pontuacao > 0)
    .sort((a, b) => b.pontuacao - a.pontuacao || a.descricao.length - b.descricao.length || a.ncm.localeCompare(b.ncm))
    .slice(0, limite);
}

export class ServicoClassificacaoNcm {
  private readonly repo: RepositorioRegistros;
  private readonly ia?: IaClassificacao;
  private readonly agora: () => Date;
  constructor(d: { repositorio: RepositorioRegistros; ia?: IaClassificacao; agora?: () => Date }) {
    this.repo = d.repositorio;
    this.ia = d.ia;
    this.agora = d.agora ?? (() => new Date());
  }

  get iaDisponivel() {
    return !!this.ia;
  }

  meta(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<MetaTabelaNcm>(TIPO.meta, empresa, empresa));
  }

  async carregarTabela(tenant: string, empresa: string, autor: string, dados: unknown) {
    const carga = cargaTabelaNcmSchema.parse(dados);
    const hoje = this.agora().toISOString().slice(0, 10);
    const itens = montarTabelaNcm(carga, hoje);
    if (!itens.length) throw new ErroFiscal("O arquivo não tem NCM de 8 dígitos vigente.", 400);
    const porCapitulo = new Map<string, ItemNcm[]>();
    for (const i of itens) porCapitulo.set(i.codigo.slice(0, 2), [...(porCapitulo.get(i.codigo.slice(0, 2)) ?? []), i]);
    const meta: MetaTabelaNcm = {
      dataAtualizacao: carga.Data_Ultima_Atualizacao_NCM,
      ato: carga.Ato ?? null,
      total: itens.length,
      totalCest: carga.cest?.length ?? 0,
      capitulos: [...porCapitulo.keys()].sort(),
      carregadoEm: this.agora().toISOString(),
      carregadoPor: autor,
    };
    await this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<MetaTabelaNcm>(TIPO.meta, empresa, empresa);
      for (const cap of anterior?.capitulos ?? [])
        if (!porCapitulo.has(cap)) await tx.remover(TIPO.capitulo, `${empresa}:${cap}`, empresa);
      for (const [cap, lista] of porCapitulo)
        await tx.salvar(TIPO.capitulo, `${empresa}:${cap}`, empresa, { itens: lista });
      await tx.salvar(TIPO.cest, empresa, empresa, { itens: carga.cest ?? [] });
      await tx.salvar(TIPO.meta, empresa, empresa, meta);
    });
    return meta;
  }

  private async tabela(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const meta = await tx.obter<MetaTabelaNcm>(TIPO.meta, empresa, empresa);
      if (!meta) return null;
      const caps = await tx.listar<{ itens: ItemNcm[] }>(TIPO.capitulo, empresa);
      const cest = (await tx.obter<{ itens: CestTabela[] }>(TIPO.cest, empresa, empresa))?.itens ?? [];
      return { meta, itens: caps.flatMap((c) => c.itens), cest };
    });
  }

  async classificar(tenant: string, empresa: string, autor: string, descricaoItem: string) {
    const descricao = z.string().trim().min(3, "Descreva o item.").max(300).parse(descricaoItem);
    const t = await this.tabela(tenant, empresa);
    if (!t)
      throw new ErroFiscal(
        "Tabela NCM não carregada: carregue o arquivo oficial da Receita (Classif/NCM) antes de classificar.",
        409,
      );
    const candidatos = buscarNcm(t.itens, descricao);
    const cestDe = (ncm: string) => t.cest.find((c) => ncm.startsWith(c.ncm))?.cest ?? null;
    let escolha: Pick<ClassificacaoNcm, "ncm" | "confianca" | "origem" | "justificativa"> = candidatos[0]
      ? {
          ncm: candidatos[0].ncm,
          confianca: Math.min(0.6, candidatos[0].pontuacao * 0.6),
          origem: "regra",
          justificativa: "Busca textual na tabela NCM gravada (sem IA): maior coincidência de termos.",
        }
      : {
          ncm: null,
          confianca: 0,
          origem: "regra",
          justificativa: "Nenhum NCM da tabela coincide com a descrição. Classifique manualmente.",
        };
    if (this.ia && candidatos.length) {
      try {
        const r = await this.ia.executar({
          tenantId: tenant,
          empresaId: empresa,
          tarefa: "copiloto",
          prompt: [
            "Você classifica mercadorias na NCM. Escolha UM código da lista de candidatos (não invente código).",
            'Responda só com JSON: {"ncm":"<8 dígitos>","confianca":<0 a 1>,"justificativa":"<até 200 caracteres>"}.',
            `Item: ${descricao}`,
            "Candidatos:",
            ...candidatos.map((c) => `${c.ncm} — ${c.descricao}`),
          ].join("\n"),
        });
        const json = extrairObjeto(r.texto);
        const d = z
          .object({ ncm: z.string(), confianca: z.number().min(0).max(1), justificativa: z.string().max(400) })
          .safeParse(json);
        const ncm = d.success ? digitos(d.data.ncm) : "";
        if (!r.bloqueado && d.success && candidatos.some((c) => c.ncm === ncm))
          escolha = {
            ncm,
            confianca: Math.round(d.data.confianca * 100) / 100,
            origem: "ia",
            justificativa: d.data.justificativa.slice(0, 200),
          };
        else escolha.justificativa += " A resposta da IA não escolheu um candidato válido da tabela.";
      } catch {
        escolha.justificativa += " A IA não respondeu; valeu a regra.";
      }
    }
    const c: ClassificacaoNcm = {
      id: randomUUID(),
      empresaId: empresa,
      descricaoItem: descricao,
      ncm: escolha.ncm,
      descricaoNcm: candidatos.find((x) => x.ncm === escolha.ncm)?.descricao ?? null,
      cest: escolha.ncm ? cestDe(escolha.ncm) : null,
      confianca: escolha.confianca,
      origem: escolha.origem,
      justificativa: escolha.justificativa,
      revisaoHumanaObrigatoria: true,
      estado: "pendente_revisao",
      candidatos: candidatos.slice(0, 5),
      tabela: { dataAtualizacao: t.meta.dataAtualizacao, ato: t.meta.ato },
      criadoPor: autor,
      criadoEm: this.agora().toISOString(),
      revisao: null,
    };
    await this.repo.transacao(tenant, (tx) => tx.salvar(TIPO.classificacao, c.id, empresa, c));
    return c;
  }

  async revisar(tenant: string, empresa: string, autor: string, id: string, dados: unknown) {
    const d = z
      .object({
        ncm: z
          .string()
          .transform(digitos)
          .refine((v) => v.length === 8, "NCM com 8 dígitos."),
        cest: z
          .string()
          .transform(digitos)
          .refine((v) => v.length === 7, "CEST com 7 dígitos.")
          .optional(),
      })
      .parse(dados);
    const t = await this.tabela(tenant, empresa);
    if (!t?.itens.some((i) => i.codigo === d.ncm))
      throw new ErroFiscal("NCM não existe na tabela gravada desta empresa.", 422);
    return this.repo.transacao(tenant, async (tx) => {
      const c = await tx.obter<ClassificacaoNcm>(TIPO.classificacao, id, empresa);
      if (!c) throw new ErroFiscal("Classificação não encontrada.", 404);
      c.estado = "revisada";
      c.revisao = { ncm: d.ncm, cest: d.cest ?? null, por: autor, em: this.agora().toISOString() };
      await tx.salvar(TIPO.classificacao, id, empresa, c);
      return c;
    });
  }

  async listar(tenant: string, empresa: string) {
    const l = await this.repo.transacao(tenant, (tx) => tx.listar<ClassificacaoNcm>(TIPO.classificacao, empresa));
    return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 200);
  }
}

function extrairObjeto(texto: string): unknown {
  const limpo = texto.replace(/```(?:json)?/gi, "");
  const ini = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  if (ini < 0 || fim <= ini) return null;
  try {
    return JSON.parse(limpo.slice(ini, fim + 1));
  } catch {
    return null;
  }
}
