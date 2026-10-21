/**
 * Unificação determinística de cadastros entre as empresas do grupo.
 *
 * Regras, em ordem de confiança:
 *  1. Mesmo CPF/CNPJ válido → mesma pessoa.
 *  2. Mesmo e-mail → mesma pessoa.
 *  3. Mesmo telefone + mesmo primeiro nome → mesma pessoa
 *     (telefone sozinho não basta: famílias dividem número).
 *
 * Nunca junta dois cadastros com documentos válidos diferentes: isso vira conflito
 * para revisão humana. Os casos sem regra exata seguem para a unificação
 * probabilística (Splink), fora deste módulo.
 */
import { normalizarDocumento, normalizarEmail, normalizarTelefoneBR } from "./documentos.ts";

export interface CadastroOrigem {
  /** Identificador do cadastro no sistema de origem (ex.: "otica:123"). */
  id: string;
  empresaId: string;
  nome: string;
  documento?: string | null;
  email?: string | null;
  telefones?: string[];
}

export type RegraUnificacao = "documento" | "email" | "telefone_nome";

export interface GrupoUnificado {
  idGlobal: string;
  cadastros: string[];
  empresas: string[];
  documento: string | null;
  regras: RegraUnificacao[];
}

export interface ConflitoUnificacao {
  cadastros: [string, string];
  motivo: string;
}

export interface ResultadoUnificacao {
  grupos: GrupoUnificado[];
  conflitos: ConflitoUnificacao[];
  semDocumento: string[];
}

function primeiroNome(nome: string): string {
  return (
    nome
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .trim()
      .toLowerCase()
      .split(/\s+/)[0] ?? ""
  );
}

/** Union-find simples com registro da regra que uniu cada par. */
class Conjuntos {
  private readonly pai = new Map<string, string>();
  readonly regras = new Map<string, Set<RegraUnificacao>>();

  achar(x: string): string {
    let raiz = x;
    while (this.pai.get(raiz) !== raiz) raiz = this.pai.get(raiz)!;
    let atual = x;
    while (this.pai.get(atual) !== raiz) {
      const prox = this.pai.get(atual)!;
      this.pai.set(atual, raiz);
      atual = prox;
    }
    return raiz;
  }

  adicionar(x: string): void {
    if (!this.pai.has(x)) {
      this.pai.set(x, x);
      this.regras.set(x, new Set());
    }
  }

  unir(a: string, b: string, regra: RegraUnificacao): void {
    const ra = this.achar(a);
    const rb = this.achar(b);
    const regrasA = this.regras.get(ra)!;
    if (ra !== rb) {
      for (const r of this.regras.get(rb)!) regrasA.add(r);
      this.pai.set(rb, ra);
    }
    regrasA.add(regra);
  }
}

export function unificarCadastros(
  cadastros: CadastroOrigem[],
  gerarId: (cadastrosDoGrupo: string[]) => string,
): ResultadoUnificacao {
  const conjuntos = new Conjuntos();
  const documentoDe = new Map<string, string>();
  const porChave = new Map<string, string>();
  const conflitos: ConflitoUnificacao[] = [];
  const semDocumento: string[] = [];

  for (const c of cadastros) {
    conjuntos.adicionar(c.id);
    const doc = c.documento ? normalizarDocumento(c.documento) : null;
    if (doc) documentoDe.set(c.id, doc.documento);
    else semDocumento.push(c.id);
  }

  /** Documento válido do grupo ao qual o cadastro pertence hoje (se houver). */
  const documentoDoGrupo = (id: string): string | null => {
    const raiz = conjuntos.achar(id);
    for (const c of cadastros) {
      if (conjuntos.achar(c.id) === raiz && documentoDe.has(c.id)) return documentoDe.get(c.id)!;
    }
    return null;
  };

  const tentarUnir = (chave: string, id: string, regra: RegraUnificacao) => {
    const outro = porChave.get(chave);
    if (!outro) {
      porChave.set(chave, id);
      return;
    }
    if (conjuntos.achar(outro) === conjuntos.achar(id)) return;
    const docA = documentoDoGrupo(outro);
    const docB = documentoDoGrupo(id);
    if (docA && docB && docA !== docB) {
      conflitos.push({ cadastros: [outro, id], motivo: `Mesmo ${regra === "email" ? "e-mail" : "telefone"} com documentos diferentes` });
      return;
    }
    conjuntos.unir(outro, id, regra);
  };

  // A ordem importa: documento primeiro, para que os conflitos das regras seguintes enxerguem os grupos já formados.
  for (const c of cadastros) {
    const doc = documentoDe.get(c.id);
    if (doc) tentarUnir(`doc:${doc}`, c.id, "documento");
  }
  for (const c of cadastros) {
    const email = c.email ? normalizarEmail(c.email) : null;
    if (email) tentarUnir(`email:${email}`, c.id, "email");
  }
  for (const c of cadastros) {
    const nome = primeiroNome(c.nome);
    for (const tel of c.telefones ?? []) {
      const t = normalizarTelefoneBR(tel);
      if (t && nome) tentarUnir(`tel:${t}:${nome}`, c.id, "telefone_nome");
    }
  }

  const membros = new Map<string, CadastroOrigem[]>();
  for (const c of cadastros) {
    const raiz = conjuntos.achar(c.id);
    const lista = membros.get(raiz) ?? [];
    lista.push(c);
    membros.set(raiz, lista);
  }

  const grupos: GrupoUnificado[] = [...membros.entries()].map(([raiz, lista]) => {
    const ids = lista.map((c) => c.id).sort();
    return {
      idGlobal: gerarId(ids),
      cadastros: ids,
      empresas: [...new Set(lista.map((c) => c.empresaId))].sort(),
      documento: lista.map((c) => documentoDe.get(c.id)).find((d) => d !== undefined) ?? null,
      regras: [...conjuntos.regras.get(raiz)!].sort(),
    };
  });

  const comDocumentoNoGrupo = new Set(
    grupos.filter((g) => g.documento !== null).flatMap((g) => g.cadastros),
  );
  return {
    grupos,
    conflitos,
    semDocumento: semDocumento.filter((id) => !comDocumentoNoGrupo.has(id)),
  };
}
