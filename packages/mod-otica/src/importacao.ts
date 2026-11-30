import { z } from "zod";
import type { Produto, ServicoOtica } from "./dominio.ts";

/*
 * Importação da implantação: produtos (catálogo) e estoque por loja, a partir de CSV exportado dos sistemas atuais
 * das lojas. As lojas não vêm do arquivo: precisam existir no cadastro da ótica (código da loja), que é o que liga
 * a loja à empresa do grupo. Clientes vão para o Cliente 360 (a ótica não guarda cadastro de pessoa): esta parte só
 * valida e converte para o contrato de carga do Cliente 360.
 *
 * O relatório traz contagens, motivos e números de linha. Nunca repete valores das linhas (nome, documento etc.).
 */

/** CSV simples (RFC 4180): separador ";" ou ",", aspas duplas, primeira linha é o cabeçalho. */
export function lerCsv(texto: string): { cabecalho: string[]; linhas: Record<string, string>[] } {
  const semBom = texto.replace(/^﻿/, "");
  const primeira = semBom.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primeira.match(/;/g)?.length ?? 0) >= (primeira.match(/,/g)?.length ?? 0) ? ";" : ",";
  const registros: string[][] = [];
  let campo = "";
  let registro: string[] = [];
  let aspas = false;
  for (let i = 0; i < semBom.length; i++) {
    const c = semBom[i]!;
    if (aspas) {
      if (c === '"' && semBom[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      registro.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && semBom[i + 1] === "\n") i++;
      registro.push(campo);
      registros.push(registro);
      registro = [];
      campo = "";
    } else campo += c;
  }
  if (campo || registro.length) {
    registro.push(campo);
    registros.push(registro);
  }
  const [cab = [], ...resto] = registros.filter((r) => r.some((v) => v.trim() !== ""));
  const cabecalho = cab.map((h) => h.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "_"));
  return {
    cabecalho,
    linhas: resto.map((r) => Object.fromEntries(cabecalho.map((h, i) => [h, (r[i] ?? "").trim()]))),
  };
}

const reais = z
  .string()
  .regex(/^\d{1,9}([.,]\d{1,2})?$/, "valor")
  .transform((v) => Math.round(Number(v.replace(",", ".")) * 100));
const linhaProduto = z.object({
  codigo: z.string().regex(/^[A-Za-z0-9._-]{2,40}$/, "codigo"),
  descricao: z.string().min(2).max(200),
  marca: z.string().min(1).max(80),
  tipo: z.enum(["armacao", "lente"]),
  categoria: z.string().max(60).optional(),
  preco_venda: reais,
  custo: reais,
});
const linhaEstoque = z.object({
  codigo_loja: z.string().regex(/^[A-Za-z0-9-]{2,20}$/, "codigo_loja"),
  codigo_produto: z.string().regex(/^[A-Za-z0-9._-]{2,40}$/, "codigo_produto"),
  quantidade: z
    .string()
    .regex(/^\d{1,6}$/, "quantidade")
    .transform(Number),
});
const linhaCliente = z.object({
  id_externo: z.string().min(1).max(120),
  codigo_loja: z.string().regex(/^[A-Za-z0-9-]{2,20}$/, "codigo_loja"),
  nome: z.string().min(2).max(200),
  documento: z.string().max(30).optional(),
  nascimento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "nascimento")
    .optional(),
  email: z.string().max(254).optional(),
  telefone: z.string().max(30).optional(),
});

export interface Rejeicoes {
  [motivo: string]: { quantidade: number; linhas: number[] };
}
export interface RelatorioArquivo {
  linhas: number;
  validas: number;
  rejeitadas: Rejeicoes;
}
export interface RelatorioImportacao {
  modo: "simular" | "gravar";
  produtos: RelatorioArquivo & { novos: number; atualizados: number };
  estoque: RelatorioArquivo & { ajustes: number; semMudanca: number };
  clientes: RelatorioArquivo;
  lojasDesconhecidas: string[];
}

const vazio = (): RelatorioArquivo => ({ linhas: 0, validas: 0, rejeitadas: {} });
function rejeitar(r: RelatorioArquivo, motivo: string, linha: number) {
  const m = r.rejeitadas[motivo] ?? { quantidade: 0, linhas: [] };
  r.rejeitadas[motivo] = m;
  m.quantidade++;
  if (m.linhas.length < 20) m.linhas.push(linha);
}
/** Motivo pelo caminho do campo, sem o valor. */
function motivo(e: z.ZodError) {
  const p = e.issues[0];
  return `campo_invalido:${p?.path.join(".") || p?.message || "desconhecido"}`;
}
const opcional = (l: Record<string, string>) =>
  Object.fromEntries(Object.entries(l).filter(([, v]) => v !== "")) as Record<string, string>;

export interface ArquivosImportacao {
  produtos?: string;
  estoque?: string;
  clientes?: string;
}

/**
 * Valida os três arquivos e, no modo "gravar", aplica produtos (por código: cria ou atualiza) e estoque (ajusta o
 * saldo da loja até a quantidade do arquivo, então reimportar não duplica). Devolve também as linhas de clientes
 * no contrato do Cliente 360, para a carga pelo mesmo caminho dos demais cadastros.
 */
export async function importarOtica(p: {
  servico: ServicoOtica;
  tenantId: string;
  empresaId: string;
  /** Empresa do grupo no Cliente 360 (para os clientes) e o nome dela. */
  empresaCliente?: { id: string; nome: string };
  arquivos: ArquivosImportacao;
  modo: "simular" | "gravar";
  autor: string;
}): Promise<{ relatorio: RelatorioImportacao; clientes360: unknown[] }> {
  const { servico, tenantId: t, empresaId: e } = p;
  const relatorio: RelatorioImportacao = {
    modo: p.modo,
    produtos: { ...vazio(), novos: 0, atualizados: 0 },
    estoque: { ...vazio(), ajustes: 0, semMudanca: 0 },
    clientes: vazio(),
    lojasDesconhecidas: [],
  };
  const lojas = new Map((await servico.listarLojas(t, e)).map((l) => [l.codigo.toUpperCase(), l]));
  const desconhecidas = new Set<string>();
  const produtos = new Map((await servico.listarProdutos(t, e)).map((x) => [x.codigo, x]));
  /** Códigos válidos do arquivo de produtos (no modo simular ainda não existem no catálogo). */
  const codigosDoArquivo = new Set<string>();

  if (p.arquivos.produtos) {
    const { linhas } = lerCsv(p.arquivos.produtos);
    const vistos = new Set<string>();
    for (const [i, bruta] of linhas.entries()) {
      const n = i + 2;
      relatorio.produtos.linhas++;
      const r = linhaProduto.safeParse(opcional(bruta));
      if (!r.success) {
        rejeitar(relatorio.produtos, motivo(r.error), n);
        continue;
      }
      if (vistos.has(r.data.codigo)) {
        rejeitar(relatorio.produtos, "codigo_repetido_no_arquivo", n);
        continue;
      }
      vistos.add(r.data.codigo);
      codigosDoArquivo.add(r.data.codigo);
      relatorio.produtos.validas++;
      const existente = produtos.get(r.data.codigo);
      if (existente) relatorio.produtos.atualizados++;
      else relatorio.produtos.novos++;
      if (p.modo === "gravar") {
        const salvo: Produto = await servico.salvarProduto(t, e, p.autor, {
          ...(existente ? { id: existente.id } : {}),
          codigo: r.data.codigo,
          descricao: r.data.descricao,
          marca: r.data.marca,
          tipo: r.data.tipo,
          categoria: r.data.categoria,
          precoVendaCentavos: r.data.preco_venda,
          custoCentavos: r.data.custo,
          ...(existente?.atributos ? { atributos: existente.atributos } : {}),
        });
        produtos.set(salvo.codigo, salvo);
      }
    }
  }

  if (p.arquivos.estoque) {
    const { linhas } = lerCsv(p.arquivos.estoque);
    const saldos = await servico.saldosCrus(t, e);
    const vistos = new Set<string>();
    for (const [i, bruta] of linhas.entries()) {
      const n = i + 2;
      relatorio.estoque.linhas++;
      const r = linhaEstoque.safeParse(opcional(bruta));
      if (!r.success) {
        rejeitar(relatorio.estoque, motivo(r.error), n);
        continue;
      }
      const loja = lojas.get(r.data.codigo_loja.toUpperCase());
      if (!loja) {
        desconhecidas.add(r.data.codigo_loja.toUpperCase());
        rejeitar(relatorio.estoque, "loja_fora_do_cadastro", n);
        continue;
      }
      // No modo simular, produto novo do mesmo lote ainda não existe: conta como válido se veio no arquivo.
      const produto = produtos.get(r.data.codigo_produto);
      if (!produto && p.modo === "gravar") {
        rejeitar(relatorio.estoque, "produto_fora_do_catalogo", n);
        continue;
      }
      const chave = `${loja.id}:${r.data.codigo_produto}`;
      if (vistos.has(chave)) {
        rejeitar(relatorio.estoque, "loja_produto_repetido_no_arquivo", n);
        continue;
      }
      vistos.add(chave);
      if (!produto) {
        if (!codigosDoArquivo.has(r.data.codigo_produto)) {
          rejeitar(relatorio.estoque, "produto_fora_do_catalogo", n);
          continue;
        }
        relatorio.estoque.validas++;
        if (r.data.quantidade > 0) relatorio.estoque.ajustes++;
        else relatorio.estoque.semMudanca++;
        continue;
      }
      relatorio.estoque.validas++;
      const atual = saldos.find((s) => s.lojaId === loja.id && s.produtoId === produto.id)?.quantidade ?? 0;
      const diferenca = r.data.quantidade - atual;
      if (diferenca === 0) {
        relatorio.estoque.semMudanca++;
        continue;
      }
      relatorio.estoque.ajustes++;
      if (p.modo === "gravar")
        await servico.movimentar(t, e, p.autor, {
          lojaId: loja.id,
          produtoId: produto.id,
          tipo: atual === 0 && diferenca > 0 ? "entrada" : "ajuste",
          quantidade: diferenca,
          referencia: "Importação da implantação",
        });
    }
  }

  const clientes360: unknown[] = [];
  if (p.arquivos.clientes) {
    const { linhas } = lerCsv(p.arquivos.clientes);
    const vistos = new Set<string>();
    for (const [i, bruta] of linhas.entries()) {
      const n = i + 2;
      relatorio.clientes.linhas++;
      const r = linhaCliente.safeParse(opcional(bruta));
      if (!r.success) {
        rejeitar(relatorio.clientes, motivo(r.error), n);
        continue;
      }
      if (!lojas.has(r.data.codigo_loja.toUpperCase())) {
        desconhecidas.add(r.data.codigo_loja.toUpperCase());
        rejeitar(relatorio.clientes, "loja_fora_do_cadastro", n);
        continue;
      }
      if (vistos.has(r.data.id_externo)) {
        rejeitar(relatorio.clientes, "id_externo_repetido_no_arquivo", n);
        continue;
      }
      if (!p.empresaCliente) {
        rejeitar(relatorio.clientes, "empresa_do_cliente360_nao_informada", n);
        continue;
      }
      vistos.add(r.data.id_externo);
      relatorio.clientes.validas++;
      clientes360.push({
        empresaId: p.empresaCliente.id,
        sistema: `otica-${r.data.codigo_loja.toLowerCase()}`.slice(0, 40),
        idExterno: r.data.id_externo,
        empresaTipo: "otica",
        empresaNome: p.empresaCliente.nome,
        nome: r.data.nome,
        ...(r.data.documento ? { documento: r.data.documento } : {}),
        ...(r.data.nascimento ? { nascimento: r.data.nascimento } : {}),
        emails: r.data.email ? [r.data.email] : [],
        telefones: r.data.telefone ? [r.data.telefone] : [],
        vinculos: ["cliente_otica"],
      });
    }
  }
  relatorio.lojasDesconhecidas = [...desconhecidas].sort();
  return { relatorio, clientes360 };
}
