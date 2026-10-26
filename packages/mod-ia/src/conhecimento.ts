import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { type EscopoIA, escopoIASchema } from "./escopo-documental.ts";

export class ErroConhecimento extends Error {}

export const documentoConhecimentoSchema = z
  .object({
    chave: z.string().uuid(),
    documentoId: z.string().uuid().optional(),
    titulo: z.string().trim().min(3).max(160),
    origem: z.string().trim().min(3).max(300),
    visibilidade: z.enum(["equipe", "restrito"]).default("restrito"),
    paginas: z
      .array(z.object({ numero: z.number().int().min(1).max(1000), texto: z.string().trim().min(10).max(20000) }))
      .min(1)
      .max(50),
  })
  .superRefine((d, ctx) => {
    if (new Set(d.paginas.map((p) => p.numero)).size !== d.paginas.length)
      ctx.addIssue({ code: "custom", message: "Cada página deve ter um número único." });
    if (d.paginas.reduce((n, p) => n + p.texto.length, 0) > 120000)
      ctx.addIssue({ code: "custom", message: "Limite de 120 mil caracteres por versão." });
  });
export type VersaoDocumental = {
  id: string;
  empresaId: string;
  documentoId: string;
  numero: number;
  titulo: string;
  origem: string;
  visibilidade: "equipe" | "restrito";
  estado: "rascunho" | "aprovado" | "retirado";
  hashConteudo: string;
  quantidadeTrechos: number;
  criadoEm: string;
  historico: { acao: string; autor: string; em: string }[];
};
type Documento = { id: string; empresaId: string; ultimaVersao: number; versaoAtivaId?: string; numeroAtivo?: number };
type Trecho = {
  id: string;
  empresaId: string;
  documentoId: string;
  versaoId: string;
  pagina: number;
  ordem: number;
  texto: string;
  busca: string;
};
export type FonteDocumental = {
  id: string;
  documentoId: string;
  versaoId: string;
  versao: number;
  pagina: number;
  titulo: string;
  origem: string;
  trecho: string;
  hashConteudo: string;
};
export type PesquisadorDocumental = (
  escopo: EscopoIA,
  consulta: string,
  restritos: boolean,
  limite: number,
) => Promise<string[]>;
export const normalizarPesquisaDocumental = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const autorValido = (autor: string) => z.string().trim().min(1).max(160).parse(autor);

export class BaseConhecimento {
  private repo: RepositorioRegistros;
  private pesquisar?: PesquisadorDocumental;
  private producao: boolean;
  constructor(repo: RepositorioRegistros, pesquisar?: PesquisadorDocumental, producao = false) {
    this.repo = repo;
    this.pesquisar = pesquisar;
    this.producao = producao;
  }
  private validar(escopo: EscopoIA) {
    escopoIASchema.parse(escopo);
    if (this.producao && this.repo.modo !== "postgres")
      throw new ErroConhecimento("Base documental exige armazenamento persistente em produção.");
  }
  private async versao(tx: TransacaoRegistros, escopo: EscopoIA, id: string) {
    const v = await tx.obter<VersaoDocumental>("documento_versao", id);
    if (!v || v.empresaId !== escopo.empresaId) throw new ErroConhecimento("Versão indisponível.");
    return v;
  }
  async registrar(escopo: EscopoIA, autor: string, entrada: z.input<typeof documentoConhecimentoSchema>) {
    this.validar(escopo);
    autor = autorValido(autor);
    const dados = documentoConhecimentoSchema.parse(entrada);
    const { chave, ...conteudo } = dados;
    const hashConteudo = createHash("sha256").update(JSON.stringify(conteudo)).digest("hex");
    const partes: { pagina: number; texto: string }[] = [];
    for (const p of [...dados.paginas].sort((a, b) => a.numero - b.numero)) {
      let inicio = 0;
      while (inicio < p.texto.length) {
        let fim = Math.min(inicio + 1200, p.texto.length);
        if (fim < p.texto.length) {
          const espaco = p.texto.lastIndexOf(" ", fim);
          if (espaco > inicio + 600) fim = espaco;
        }
        const texto = p.texto.slice(inicio, fim).trim();
        if (texto) partes.push({ pagina: p.numero, texto });
        inicio = fim;
      }
    }
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const registroId = `${escopo.empresaId}:${chave}`;
      const anterior = await tx.obter<{ hash: string; versaoId: string }>("documento_ingestao", registroId);
      if (anterior) {
        if (anterior.hash !== hashConteudo) throw new ErroConhecimento("Esta chave já foi usada para outro conteúdo.");
        return this.versao(tx, escopo, anterior.versaoId);
      }
      const documento = dados.documentoId ? await tx.obter<Documento>("documento_base", dados.documentoId) : null;
      if (dados.documentoId && (!documento || documento.empresaId !== escopo.empresaId))
        throw new ErroConhecimento("Documento indisponível.");
      const d: Documento = documento ?? { id: randomUUID(), empresaId: escopo.empresaId, ultimaVersao: 0 };
      d.ultimaVersao++;
      const em = new Date().toISOString();
      const v: VersaoDocumental = {
        id: randomUUID(),
        empresaId: escopo.empresaId,
        documentoId: d.id,
        numero: d.ultimaVersao,
        titulo: dados.titulo,
        origem: dados.origem,
        visibilidade: dados.visibilidade,
        estado: "rascunho",
        hashConteudo,
        quantidadeTrechos: partes.length,
        criadoEm: em,
        historico: [{ acao: "registrado", autor, em }],
      };
      await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      for (const [i, p] of partes.entries()) {
        const t: Trecho = {
          id: `${v.id}:${i}`,
          empresaId: escopo.empresaId,
          documentoId: d.id,
          versaoId: v.id,
          pagina: p.pagina,
          ordem: i,
          texto: p.texto,
          busca: normalizarPesquisaDocumental(`${v.titulo} ${p.texto}`),
        };
        await tx.salvar("trecho_documental", t.id, escopo.empresaId, t);
      }
      await tx.salvar("documento_ingestao", registroId, escopo.empresaId, { hash: hashConteudo, versaoId: v.id });
      return v;
    });
  }
  async aprovar(escopo: EscopoIA, id: string, autor: string) {
    this.validar(escopo);
    autor = autorValido(autor);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id),
        d = await tx.obter<Documento>("documento_base", v.documentoId);
      if (!d || d.empresaId !== escopo.empresaId || v.estado === "retirado")
        throw new ErroConhecimento("Versão indisponível.");
      if ((d.numeroAtivo ?? 0) > v.numero)
        throw new ErroConhecimento("Não é possível reativar uma versão anterior. Cadastre uma revisão.");
      if (d.versaoAtivaId === id) return v;
      v.estado = "aprovado";
      v.historico.push({ acao: "aprovado", autor, em: new Date().toISOString() });
      d.versaoAtivaId = id;
      d.numeroAtivo = v.numero;
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      return v;
    });
  }
  async retirar(escopo: EscopoIA, id: string, autor: string) {
    this.validar(escopo);
    autor = autorValido(autor);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id);
      if (v.estado === "retirado") return;
      v.estado = "retirado";
      v.historico.push({ acao: "retirado", autor, em: new Date().toISOString() });
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      const d = await tx.obter<Documento>("documento_base", v.documentoId);
      if (d?.empresaId === escopo.empresaId && d.versaoAtivaId === id) {
        delete d.versaoAtivaId;
        await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      }
    });
  }
  private async autorizada(tx: TransacaoRegistros, escopo: EscopoIA, v: VersaoDocumental, restritos: boolean) {
    if (v.empresaId !== escopo.empresaId || v.estado !== "aprovado" || (!restritos && v.visibilidade === "restrito"))
      return false;
    const d = await tx.obter<Documento>("documento_base", v.documentoId);
    return d?.empresaId === escopo.empresaId && d.versaoAtivaId === v.id;
  }
  async listar(escopo: EscopoIA, gerenciar: boolean, restritos: boolean) {
    this.validar(escopo);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const lista = await tx.listar<VersaoDocumental>("documento_versao", escopo.empresaId),
        resultado = [];
      for (const v of lista) {
        const ativa = await this.autorizada(tx, escopo, v, restritos);
        if (gerenciar || ativa) resultado.push({ ...v, historico: gerenciar ? v.historico : [], ativa });
      }
      return resultado.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    });
  }
  async obter(escopo: EscopoIA, id: string, gerenciar: boolean, restritos: boolean) {
    this.validar(escopo);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id);
      if (!gerenciar && !(await this.autorizada(tx, escopo, v, restritos)))
        throw new ErroConhecimento("Versão indisponível.");
      const trechos = (await tx.listar<Trecho>("trecho_documental", escopo.empresaId))
        .filter((t) => t.versaoId === id)
        .sort((a, b) => a.ordem - b.ordem)
        .map(({ busca, ...t }) => t);
      return { ...v, historico: gerenciar ? v.historico : [], trechos };
    });
  }
  async buscar(escopo: EscopoIA, consulta: string, restritos: boolean): Promise<FonteDocumental[]> {
    this.validar(escopo);
    consulta = z.string().trim().min(2).max(300).parse(consulta);
    if (this.producao && !this.pesquisar)
      throw new ErroConhecimento("Pesquisa documental persistente não configurada.");
    const candidatos = this.pesquisar ? await this.pesquisar(escopo, consulta, restritos, 8) : null;
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      let trechos: Trecho[] = [];
      if (candidatos) {
        for (const id of candidatos) {
          const t = await tx.obter<Trecho>("trecho_documental", id);
          if (t && t.empresaId === escopo.empresaId) trechos.push(t);
        }
      } else {
        const palavras =
          normalizarPesquisaDocumental(consulta)
            .match(/[a-z0-9]+/g)
            ?.filter(
              (p) =>
                p.length > 1 &&
                ![
                  "de",
                  "da",
                  "do",
                  "das",
                  "dos",
                  "em",
                  "um",
                  "uma",
                  "para",
                  "por",
                  "com",
                  "qual",
                  "quais",
                  "como",
                  "que",
                  "no",
                  "na",
                  "nos",
                  "nas",
                ].includes(p),
            ) ?? [];
        if (!palavras.length) return [];
        trechos = (await tx.listar<Trecho>("trecho_documental", escopo.empresaId)).filter((t) =>
          palavras.every((p) => t.busca.includes(p)),
        );
      }
      const fontes: FonteDocumental[] = [];
      for (const t of trechos) {
        const v = await tx.obter<VersaoDocumental>("documento_versao", t.versaoId);
        if (!v || !(await this.autorizada(tx, escopo, v, restritos))) continue;
        fontes.push({
          id: t.id,
          documentoId: v.documentoId,
          versaoId: v.id,
          versao: v.numero,
          pagina: t.pagina,
          titulo: v.titulo,
          origem: v.origem,
          trecho: t.texto,
          hashConteudo: v.hashConteudo,
        });
        if (fontes.length === 8) break;
      }
      return fontes;
    });
  }
}
