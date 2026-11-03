import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroConstrutora } from "./tipos.ts";

const texto = z.string().trim().min(2).max(300);
const dia = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, "Data inválida.");
const url = z
  .string()
  .url()
  .max(2000)
  .refine((s) => {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password;
  }, "Use endereço HTTPS sem credenciais.");
export const entradaProjetoPrivado = z
  .object({
    id: z.string().uuid().optional(),
    revisao: z.number().int().positive().optional(),
    nome: texto,
    cidade: texto,
    empresaFonte: texto,
    origem: z.enum(["proprio", "parceiro", "observado"]),
    etapa: texto,
    fonteUrl: url,
    referencia: dia,
    bairro: z.string().trim().max(120).default(""),
    obraId: z.string().uuid().nullable().default(null),
    unidades: z.number().int().nonnegative().max(100000).nullable().default(null),
    areaM2: z.number().positive().max(100000000).nullable().default(null),
    observacoes: z.string().trim().max(1500).default(""),
  })
  .strict();
export const entradaDocumentoProjeto = z
  .object({
    titulo: texto,
    tipo: z.enum([
      "projeto",
      "implantacao",
      "memorial",
      "licenca",
      "cronograma",
      "orcamento",
      "contrato",
      "comprovante",
      "outro",
    ]),
    url,
    versao: z.string().trim().min(1).max(60),
    referencia: dia,
    conferido: z.boolean(),
  })
  .strict();
export const entradaCustoProjeto = z
  .object({
    descricao: texto,
    natureza: z.enum(["estimativa", "orcamento", "contratado", "pago"]),
    valorCentavos: z.number().int().positive().max(100_000_000_000),
    referencia: dia,
    documentoId: z.string().uuid(),
    confirmado: z.boolean(),
  })
  .strict();
export type DocumentoProjeto = z.infer<typeof entradaDocumentoProjeto> & { id: string; registradoEm: string };
export type CustoProjeto = z.infer<typeof entradaCustoProjeto> & { id: string; registradoEm: string };
export const terrenoProjetoSchema = z
  .object({
    id: z.uuid(),
    site: z.string().min(2).max(120),
    codigo: z.string().min(1),
    titulo: texto,
    cidade: texto,
    bairro: z.string().max(120),
    slug: z.string().min(1).max(300),
    areaTerreno: z.number().positive().nullish(),
    precoVenda: z.number().nonnegative().nullish(),
    atualizadoEm: z.string().datetime().nullable(),
  })
  .strict();
export type TerrenoProjeto = z.infer<typeof terrenoProjetoSchema>;
export const entradaVinculoTerreno = z
  .object({
    projetoId: z.uuid(),
    revisao: z.number().int().positive(),
    justificativa: z.string().trim().min(10).max(1000),
  })
  .strict();
export type VinculoTerreno = {
  projetoId: string;
  revisao: number;
  terreno: TerrenoProjeto | null;
  justificativa: string;
  autor: string;
  em: string;
};
export interface ProjetoPrivado extends z.infer<typeof entradaProjetoPrivado> {
  id: string;
  revisao: number;
  terrenoVinculo?: VinculoTerreno;
  documentos: DocumentoProjeto[];
  custos: CustoProjeto[];
  criadoEm: string;
  atualizadoEm: string;
  historico: { em: string; acao: string; autor: string }[];
}
const financeiro = (d: DocumentoProjeto) => ["orcamento", "contrato", "comprovante"].includes(d.tipo);
export function visaoProjeto(p: ProjetoPrivado, custos: boolean): ProjetoPrivado {
  return {
    ...p,
    custos: custos ? p.custos : [],
    documentos: p.documentos.filter((d) => custos || !financeiro(d)),
    historico: [],
  };
}
const TIPO = "projeto_privado";
export class ProjetosPrivados {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async listar(tenant: string, empresa: string, custos: boolean) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<ProjetoPrivado>(TIPO, empresa))
        .map((p) => visaoProjeto(p, custos))
        .sort((a, b) => a.nome.localeCompare(b.nome)),
    );
  }
  async salvar(tenant: string, empresa: string, autor: string, entrada: z.input<typeof entradaProjetoPrivado>) {
    const d = entradaProjetoPrivado.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = d.id ? await tx.obter<ProjetoPrivado>(TIPO, d.id, empresa) : null;
      if (d.id && !anterior) throw new ErroConstrutora("Projeto não encontrado nesta empresa.");
      if (anterior && anterior.revisao !== d.revisao)
        throw new ErroConstrutora("Projeto atualizado por outra pessoa. Recarregue antes de salvar.");
      if (d.obraId && !(await tx.obter("obra", d.obraId, empresa)))
        throw new ErroConstrutora("Obra não encontrada nesta empresa.");
      if (d.referencia > this.agora().toISOString().slice(0, 10))
        throw new ErroConstrutora("A referência observada não pode estar no futuro.");
      const em = this.agora().toISOString();
      const p: ProjetoPrivado = {
        ...d,
        id: anterior?.id ?? randomUUID(),
        revisao: (anterior?.revisao ?? 0) + 1,
        terrenoVinculo: anterior?.terrenoVinculo,
        documentos: anterior?.documentos ?? [],
        custos: anterior?.custos ?? [],
        criadoEm: anterior?.criadoEm ?? em,
        atualizadoEm: em,
        historico: [{ em, acao: "cadastro", autor }, ...(anterior?.historico ?? [])].slice(0, 50),
      };
      await tx.salvar(TIPO, p.id, empresa, p);
      return p;
    });
  }
  async vincularTerreno(
    tenant: string,
    empresa: string,
    autor: string,
    entrada: z.input<typeof entradaVinculoTerreno>,
    terreno: TerrenoProjeto | null,
  ) {
    const d = entradaVinculoTerreno.parse(entrada),
      publico = terreno ? terrenoProjetoSchema.parse(terreno) : null;
    return this.repo.transacao(tenant, async (tx) => {
      const p = await tx.obter<ProjetoPrivado>(TIPO, d.projetoId, empresa);
      if (!p) throw new ErroConstrutora("Projeto não encontrado nesta empresa.");
      if (p.revisao !== d.revisao)
        throw new ErroConstrutora("Projeto atualizado por outra pessoa. Recarregue antes de vincular.");
      const evento: VinculoTerreno = {
        projetoId: p.id,
        revisao: p.revisao + 1,
        terreno: publico,
        justificativa: d.justificativa,
        autor,
        em: this.agora().toISOString(),
      };
      p.terrenoVinculo = evento;
      p.revisao++;
      p.atualizadoEm = evento.em;
      await tx.salvar("projeto_terreno_historico", `${p.id}:${p.revisao}`, empresa, evento);
      await tx.salvar(TIPO, p.id, empresa, p);
      return p;
    });
  }
  async historicoTerreno(tenant: string, empresa: string, projetoId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      if (!(await tx.obter(TIPO, projetoId, empresa)))
        throw new ErroConstrutora("Projeto não encontrado nesta empresa.");
      return (await tx.listar<VinculoTerreno>("projeto_terreno_historico", empresa))
        .filter((x) => x.projetoId === projetoId)
        .sort((a, b) => b.revisao - a.revisao);
    });
  }
  private async acrescentar(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    acao: string,
    mudar: (p: ProjetoPrivado) => void,
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const p = await tx.obter<ProjetoPrivado>(TIPO, id, empresa);
      if (!p) throw new ErroConstrutora("Projeto não encontrado nesta empresa.");
      mudar(p);
      p.revisao++;
      p.atualizadoEm = this.agora().toISOString();
      p.historico = [{ em: p.atualizadoEm, acao, autor }, ...p.historico].slice(0, 50);
      await tx.salvar(TIPO, id, empresa, p);
      return p;
    });
  }
  async documento(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    entrada: z.input<typeof entradaDocumentoProjeto>,
  ) {
    const d = entradaDocumentoProjeto.parse(entrada);
    return this.acrescentar(tenant, empresa, autor, id, "referencia_documental", (p) => {
      if (p.documentos.some((x) => x.url === d.url && x.versao === d.versao))
        throw new ErroConstrutora("Esta versão do documento já foi vinculada.");
      if (p.documentos.length >= 100) throw new ErroConstrutora("Limite de 100 referências por projeto.");
      p.documentos.push({ ...d, id: randomUUID(), registradoEm: this.agora().toISOString() });
    });
  }
  async custo(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    entrada: z.input<typeof entradaCustoProjeto>,
  ) {
    const d = entradaCustoProjeto.parse(entrada);
    return this.acrescentar(tenant, empresa, autor, id, "referencia_custo", (p) => {
      const doc = p.documentos.find((x) => x.id === d.documentoId);
      if (!doc) throw new ErroConstrutora("Vincule um documento deste projeto antes de registrar o custo.");
      if (d.confirmado && !doc.conferido) throw new ErroConstrutora("Custo confirmado exige evidência conferida.");
      if (
        p.custos.some(
          (x) =>
            x.documentoId === d.documentoId &&
            x.descricao === d.descricao &&
            x.natureza === d.natureza &&
            x.valorCentavos === d.valorCentavos &&
            x.referencia === d.referencia &&
            x.confirmado === d.confirmado,
        )
      )
        throw new ErroConstrutora("Referência de custo já cadastrada.");
      if (p.custos.length >= 200) throw new ErroConstrutora("Limite de 200 referências de custo por projeto.");
      p.custos.push({ ...d, id: randomUUID(), registradoEm: this.agora().toISOString() });
    });
  }
  async importarReferencias(tenant: string, empresa: string, autor: string) {
    return this.repo.transacao(tenant, async (tx) => {
      let adicionados = 0;
      for (const r of REFERENCIAS_PRIVADAS) {
        const id = createHash("sha256")
          .update(`${empresa}:${r.fonteUrl}`)
          .digest("hex")
          .slice(0, 32)
          .replace(/^(.{12}).(.{3})./, "$14$28")
          .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
        if (await tx.obter(TIPO, id, empresa)) continue;
        const em = this.agora().toISOString();
        const p: ProjetoPrivado = {
          ...entradaProjetoPrivado.parse({ ...r, origem: "observado", referencia: "2026-10-26" }),
          id,
          revisao: 1,
          documentos: [],
          custos: [],
          criadoEm: em,
          atualizadoEm: em,
          historico: [{ em, acao: "referencia_verificada_2026_10_26", autor }],
        };
        if (r.nome === "Royale Premium")
          p.documentos.push({
            id: randomUUID(),
            titulo: "Mapa de implantação divulgado pela incorporadora",
            tipo: "implantacao",
            versao: "R11 · arquivo divulgado",
            url: "https://www.corpalincorporadora.com.br/s/4001_TANGARA_IMPLANTACAO_VERDE_R11_MENOR.jpg",
            referencia: "2026-10-26",
            conferido: false,
            registradoEm: em,
          });
        await tx.salvar(TIPO, id, empresa, p);
        adicionados++;
      }
      return { adicionados };
    });
  }
}
const REFERENCIAS_PRIVADAS = [
  {
    nome: "Royale Premium",
    cidade: "Tangará da Serra",
    empresaFonte: "Corpal Incorporadora",
    etapa: "Em execução declarada",
    unidades: 526,
    fonteUrl: "https://www.corpalincorporadora.com.br/royale-premium-tangara-da-serra",
    observacoes:
      "Fonte informa 37% de execução total, referência outubro/2026; lançamento novembro/2024. Lotes a partir de 300 m². Percentual declarado pela incorporadora, sem vistoria independente. O mapa divulgado não comprova aprovação ou licença.",
  },
  {
    nome: "Boulevard Tancredo",
    cidade: "Tangará da Serra",
    empresaFonte: "Empreendimentos Tarumã",
    etapa: "Lançamento declarado",
    fonteUrl: "https://empreendimentostaruma.com.br/empreendimento/boulevard-tancredo/",
    observacoes: "Divulgação oficial sem percentual de execução ou data de entrega verificável no texto consultado.",
  },
  {
    nome: "Boulevard Campo Novo",
    cidade: "Campo Novo do Parecis",
    empresaFonte: "Empreendimentos Tarumã",
    etapa: "Entregue na fonte",
    unidades: 524,
    areaM2: 343783.69,
    fonteUrl: "https://empreendimentostaruma.com.br/empreendimento/boulevard-campo-novo/",
    observacoes:
      "Área total do empreendimento, não área construída. Fonte classifica como entregue, mas mantém texto de projeto no futuro; confirmar situação e documentação. Sem data de entrega comprovada.",
  },
  {
    nome: "Flamboyant Sapezal",
    cidade: "Sapezal",
    empresaFonte: "Empreendimentos Tarumã",
    etapa: "Lançamento declarado",
    fonteUrl: "https://empreendimentostaruma.com.br/empreendimento/flamboyant-sapezal/",
    observacoes:
      "Lotes a partir de 250 m² segundo divulgação. Prazo, custo e execução física sem confirmação documental.",
  },
];
