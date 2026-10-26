import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { compararSuprimentos, entradaCompararSuprimentos } from "./suprimentos.ts";

const proposta = z
  .object({
    versao: z.literal(1),
    rotulo: z.string().trim().min(3).max(120),
    demanda: entradaCompararSuprimentos.shape.demanda,
    cotacoes: entradaCompararSuprimentos.shape.cotacoes,
  })
  .strict();
const numericos = new Set([
  "quantidade",
  "conteudoEmbalagem",
  "minimoEmbalagens",
  "precoEmbalagemCentavos",
  "freteCentavos",
  "descargaCentavos",
  "adicionaisCentavos",
  "descontoCentavos",
  "estoqueEmbalagens",
]);
const nulos = new Set(["freteCentavos", "descargaCentavos", "adicionaisCentavos", "estoqueEmbalagens", "entregaEm"]);
/** CSV delimitado por ponto e vírgula, aspas duplas e decimais com ponto. Sem fórmulas executáveis. */
function csv(texto: string) {
  const linhas: string[][] = [];
  let linha: string[] = [],
    campo = "",
    aspas = false,
    fechado = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          aspas = false;
          fechado = true;
        }
      } else campo += c;
    } else if (c === '"') {
      if (campo || fechado) throw Error("Aspas inválidas no CSV.");
      aspas = true;
    } else if (c === ";" || c === "\n") {
      linha.push(campo);
      campo = "";
      fechado = false;
      if (c === "\n") {
        if (linha.some(Boolean)) linhas.push(linha);
        linha = [];
      }
    } else if (c === "\r" && texto[i + 1] === "\n") continue;
    else {
      if (fechado) throw Error("CSV inválido após aspas.");
      campo += c;
    }
  }
  if (aspas) throw Error("Aspas não fechadas no CSV.");
  linha.push(campo);
  if (linha.some(Boolean)) linhas.push(linha);
  const cab = linhas.shift();
  if (!cab || !linhas.length || linhas.length > 50 || new Set(cab).size !== cab.length)
    throw Error("Cabeçalho ou quantidade de propostas inválidos.");
  const demandas: unknown[] = [],
    cotacoes: unknown[] = [];
  for (const l of linhas) {
    if (l.length !== cab.length) throw Error("Colunas inconsistentes no CSV.");
    const d: Record<string, unknown> = {},
      q: Record<string, unknown> = {};
    cab.forEach((col, i) => {
      const [grupo, chave, ...extra] = col.split(".");
      if (extra.length || !chave || !["demanda", "cotacao"].includes(grupo!)) throw Error("Coluna não reconhecida.");
      const v = l[i]!.trim();
      let valor: unknown = v;
      if (nulos.has(chave) && v === "") valor = null;
      else if (numericos.has(chave)) {
        if (!/^\d+(\.\d{1,3})?$/.test(v)) throw Error("Use números com ponto decimal, sem separador de milhar.");
        valor = Number(v);
      } else if (["custosConfirmados", "prazoConfirmado"].includes(chave)) {
        if (!["true", "false"].includes(v)) throw Error("Use true ou false nas confirmações.");
        valor = v === "true";
      }
      (grupo === "demanda" ? d : q)[chave] = valor;
    });
    demandas.push(d);
    cotacoes.push(q);
  }
  if (demandas.some((d) => JSON.stringify(d) !== JSON.stringify(demandas[0])))
    throw Error("Um arquivo deve conter uma única demanda.");
  return { versao: 1, rotulo: "Propostas importadas de CSV", demanda: demandas[0], cotacoes };
}
export function lerPropostas(conteudo: string, formato: "json" | "csv") {
  if (Buffer.byteLength(conteudo, "utf8") > 150000) throw Error("Arquivo excede 150 KB.");
  let bruto: unknown;
  try {
    bruto = formato === "json" ? JSON.parse(conteudo) : csv(conteudo.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Arquivo inválido. Confira o modelo e a formatação.");
  }
  const p = proposta.parse(bruto);
  entradaCompararSuprimentos.parse({ demanda: p.demanda, cotacoes: p.cotacoes });
  return p;
}
export const revisaoCotacao = z
  .object({
    id: z.uuid(),
    versao: z.number().int().positive(),
    cotacaoId: z.string().min(1).max(60),
    custos: z.boolean(),
    prazo: z.boolean(),
    estoque: z.boolean(),
    evidencia: z.string().trim().min(5).max(160),
    confirmado: z.literal(true),
  })
  .strict();
export const complementoCotacao = z
  .object({
    id: z.uuid(),
    versao: z.number().int().positive(),
    cotacaoId: z.string().min(1).max(60),
    freteCentavos: entradaCompararSuprimentos.shape.cotacoes.element.shape.freteCentavos,
    descargaCentavos: entradaCompararSuprimentos.shape.cotacoes.element.shape.descargaCentavos,
    adicionaisCentavos: entradaCompararSuprimentos.shape.cotacoes.element.shape.adicionaisCentavos,
    estoqueEmbalagens: entradaCompararSuprimentos.shape.cotacoes.element.shape.estoqueEmbalagens,
    entregaEm: entradaCompararSuprimentos.shape.cotacoes.element.shape.entregaEm,
    evidencia: z.string().trim().min(5).max(160),
    confirmado: z.literal(true),
  })
  .strict();
type Revisao = { custos: boolean; prazo: boolean; estoque: boolean; evidencia: string; ator: string; em: string };
type Caderno = Omit<ReturnType<typeof lerPropostas>, "versao"> & {
  id: string;
  versao: number;
  criadoEm: string;
  arquivado: boolean;
  revisoes: Record<string, Revisao>;
};
export function criarCadernoCotacoes(
  repo: RepositorioRegistros,
  empresa: (tenant: string) => Promise<{ id: string }>,
  agora = () => new Date(),
) {
  const obterTx = async (tx: TransacaoRegistros, id: string, e: string) => {
    const r = await tx.obter<Caderno>("caderno_cotacoes", id, e);
    if (!r) throw Error("Caderno não encontrado.");
    return r;
  };
  const versao = (r: Caderno, v: number) => {
    if (r.versao !== v) throw Error("A versão mudou. Recarregue antes de revisar.");
    if (r.arquivado) throw Error("Caderno arquivado.");
  };
  return {
    async listar(t: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) =>
        (await tx.listar<Caderno>("caderno_cotacoes", e.id))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
          .map((r) => ({
            id: r.id,
            rotulo: r.rotulo,
            versao: r.versao,
            criadoEm: r.criadoEm,
            arquivado: r.arquivado,
            quantidade: r.cotacoes.length,
          })),
      );
    },
    async historico(t: string, id: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        await obterTx(tx, id, e.id);
        const linhas = await tx.listar<{
          cadernoId: string;
          versao: number;
          acao: string;
          em: string;
          ator: string;
          cotacaoId?: string;
          evidencia?: string;
        }>("caderno_auditoria", e.id);
        return linhas
          .filter((l) => l.cadernoId === id)
          .sort((a, b) => b.versao - a.versao)
          .slice(0, 50)
          .map((l) => ({
            versao: l.versao,
            acao: l.acao,
            em: l.em,
            ator: l.ator,
            cotacaoId: l.cotacaoId,
            evidencia: l.evidencia,
          }));
      });
    },
    async obter(t: string, id: string) {
      const e = await empresa(t);
      return repo.transacao(t, (tx) => obterTx(tx, id, e.id));
    },
    async importar(t: string, conteudo: string, formato: "json" | "csv", ator: string) {
      const p = lerPropostas(conteudo, formato),
        e = await empresa(t),
        hash = createHash("sha256").update(JSON.stringify(p)).digest("hex");
      return repo.transacao(t, async (tx) => {
        const anterior = await tx.obter<{ id: string }>("caderno_importacao", hash, e.id);
        if (anterior) return obterTx(tx, anterior.id, e.id);
        if ((await tx.listar("caderno_cotacoes", e.id)).length >= 100) throw Error("Limite de 100 cadernos atingido.");
        const r: Caderno = {
          ...p,
          id: randomUUID(),
          versao: 1,
          criadoEm: agora().toISOString(),
          arquivado: false,
          revisoes: {},
          cotacoes: p.cotacoes.map((q) => ({ ...q, custosConfirmados: false, prazoConfirmado: false })),
        };
        await tx.salvar("caderno_cotacoes", r.id, e.id, r);
        await tx.salvar("caderno_importacao", hash, e.id, { id: r.id });
        await tx.salvar("caderno_auditoria", randomUUID(), e.id, {
          cadernoId: r.id,
          versao: 1,
          acao: "importar",
          ator,
          em: r.criadoEm,
        });
        return r;
      });
    },
    async revisar(t: string, entrada: z.infer<typeof revisaoCotacao>, ator: string) {
      const i = revisaoCotacao.parse(entrada),
        e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const r = await obterTx(tx, i.id, e.id);
        versao(r, i.versao);
        const q = r.cotacoes.find((q) => q.id === i.cotacaoId);
        if (!q) throw Error("Cotação não encontrada.");
        if (i.custos && [q.freteCentavos, q.descargaCentavos, q.adicionaisCentavos].some((v) => v === null))
          throw Error("Custos ausentes não podem ser confirmados.");
        if (i.prazo && !q.entregaEm) throw Error("Data de entrega ausente.");
        if (i.estoque && q.estoqueEmbalagens === null) throw Error("Estoque ausente.");
        const revisao = {
          custos: i.custos,
          prazo: i.prazo,
          estoque: i.estoque,
          evidencia: i.evidencia,
          ator,
          em: agora().toISOString(),
        };
        r.revisoes[q.id] = revisao;
        r.versao++;
        await tx.salvar("caderno_cotacoes", r.id, e.id, r);
        await tx.salvar("caderno_auditoria", randomUUID(), e.id, {
          cadernoId: r.id,
          cotacaoId: q.id,
          versao: r.versao,
          acao: "revisar",
          ...revisao,
        });
        return r;
      });
    },
    async complementar(t: string, entrada: z.infer<typeof complementoCotacao>, ator: string) {
      const i = complementoCotacao.parse(entrada),
        e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const r = await obterTx(tx, i.id, e.id);
        versao(r, i.versao);
        const q = r.cotacoes.find((q) => q.id === i.cotacaoId);
        if (!q) throw Error("Cotação não encontrada.");
        const anterior = { ...q };
        Object.assign(q, {
          freteCentavos: i.freteCentavos,
          descargaCentavos: i.descargaCentavos,
          adicionaisCentavos: i.adicionaisCentavos,
          estoqueEmbalagens: i.estoqueEmbalagens,
          entregaEm: i.entregaEm,
        });
        entradaCompararSuprimentos.parse({ demanda: r.demanda, cotacoes: r.cotacoes });
        delete r.revisoes[q.id];
        r.versao++;
        await tx.salvar("caderno_cotacoes", r.id, e.id, r);
        await tx.salvar("caderno_auditoria", randomUUID(), e.id, {
          cadernoId: r.id,
          cotacaoId: q.id,
          versao: r.versao,
          acao: "complementar",
          anterior,
          atual: q,
          evidencia: i.evidencia,
          ator,
          em: agora().toISOString(),
        });
        return r;
      });
    },
    async arquivar(t: string, id: string, v: number, ator: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const r = await obterTx(tx, id, e.id);
        versao(r, v);
        r.arquivado = true;
        r.versao++;
        await tx.salvar("caderno_cotacoes", id, e.id, r);
        await tx.salvar("caderno_auditoria", randomUUID(), e.id, {
          cadernoId: id,
          versao: r.versao,
          acao: "arquivar",
          ator,
          em: agora().toISOString(),
        });
        return r;
      });
    },
    async comparar(t: string, id: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const r = await obterTx(tx, id, e.id);
        if (r.arquivado) throw Error("Caderno arquivado.");
        return compararSuprimentos(
          {
            demanda: r.demanda,
            cotacoes: r.cotacoes.map((q) => {
              const v = r.revisoes[q.id];
              return {
                ...q,
                custosConfirmados: v?.custos ?? false,
                prazoConfirmado: v?.prazo ?? false,
                estoqueEmbalagens: v?.estoque ? q.estoqueEmbalagens : null,
              };
            }),
          },
          agora(),
        );
      });
    },
  };
}
