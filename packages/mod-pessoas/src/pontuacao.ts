/**
 * Decisão sobre um par de cadastros: primeiro as regras determinísticas (as mesmas do unificacao.ts),
 * depois a pontuação probabilística simples no modelo de Fellegi-Sunter — o mesmo que o splink
 * (moj-analytical-services/splink, MIT) estima com EM. Aqui os pesos m/u são fixos e documentados em
 * docs/CLIENTE-360.md; o splink real fica como serviço Python futuro, para estimar os pesos com os dados.
 *
 *   peso de cada nível = log2(m / u)
 *   W = log2(λ / (1 − λ)) + Σ pesos         (λ = chance a priori de dois cadastros serem a mesma pessoa)
 *   probabilidade = 2^W / (1 + 2^W)
 */
import { jaroWinkler, similaridadeTokens } from "./comparacao.ts";
import { normalizarCep } from "./endereco.ts";
import { metaphoneBRPalavra } from "./fonetica.ts";
import { normalizarNomeEmpresa, SUFIXOS_GERACAO, tokensNome } from "./texto.ts";
import type { Contribuicao, Decisao, OrigemJulgamento, RegistroFonte } from "./tipos.ts";

interface Nivel {
  m: number;
  u: number;
  descricao: string;
}

/** Probabilidades m (entre pares da mesma pessoa) e u (entre pares diferentes) de cada nível. */
export const NIVEIS = {
  nome: {
    exato: { m: 0.85, u: 0.0005, descricao: "Nome igual depois de normalizar" },
    fonetico: { m: 0.08, u: 0.001, descricao: "Nome soa igual (MetaphoneBR)" },
    parecido: { m: 0.04, u: 0.003, descricao: "Nome muito parecido (Jaro-Winkler ≥ 0,92)" },
    fraco: { m: 0.02, u: 0.02, descricao: "Nome pouco parecido" },
    diferente: { m: 0.01, u: 0.976, descricao: "Nomes diferentes" },
  },
  geracao: {
    diferente: { m: 0.05, u: 0.4, descricao: "Só um dos nomes tem Filho/Júnior/Neto" },
  },
  nascimento: {
    igual: { m: 0.85, u: 0.002, descricao: "Mesma data de nascimento" },
    diferente: { m: 0.05, u: 0.998, descricao: "Datas de nascimento diferentes" },
  },
  telefone: {
    igual: { m: 0.6, u: 0.002, descricao: "Mesmo telefone" },
    diferente: { m: 0.4, u: 0.998, descricao: "Telefones diferentes" },
  },
  email: {
    mesmo_usuario: { m: 0.05, u: 0.0005, descricao: "Mesmo usuário de e-mail em outro domínio" },
    diferente: { m: 0.4, u: 0.99, descricao: "E-mails diferentes" },
  },
  endereco: {
    igual: { m: 0.5, u: 0.001, descricao: "Mesmo endereço (rua, número, quadra, lote)" },
    mesmo_cep: { m: 0.2, u: 0.01, descricao: "Mesmo CEP" },
    diferente: { m: 0.3, u: 0.989, descricao: "Endereços diferentes" },
  },
} satisfies Record<string, Record<string, Nivel>>;

/** λ: em cadastros de lojas e imobiliária, cerca de 1 em 2.000 pares candidatos é da mesma pessoa. */
export const PRIOR = 1 / 2000;
export const LIMIARES = {
  /** A partir daqui o modelo une sozinho. */
  unir: 0.99,
  /** Entre este valor e "unir" fica a faixa cinza: vai para a fila de revisão humana. */
  revisar: 0.6,
};

export const peso = (n: Nivel) => Math.log2(n.m / n.u);
const arred = (v: number) => Math.round(v * 100) / 100;

function contribuicao(campo: string, nivel: string, n: Nivel): Contribuicao {
  return { campo, nivel, peso: arred(peso(n)), descricao: n.descricao };
}

function nivelNome(a: RegistroFonte, b: RegistroFonte): [keyof typeof NIVEIS.nome, number] {
  if (a.tipo === "PJ" || b.tipo === "PJ") {
    const na = normalizarNomeEmpresa(a.nome);
    const nb = normalizarNomeEmpresa(b.nome);
    if (na && na === nb) return ["exato", 1];
    const jw = jaroWinkler(na, nb);
    if (jw >= 0.92) return ["parecido", jw];
    return [jw >= 0.85 ? "fraco" : "diferente", jw];
  }
  const ta = tokensNome(a.nome).filter((t) => !SUFIXOS_GERACAO.has(t));
  const tb = tokensNome(b.nome).filter((t) => !SUFIXOS_GERACAO.has(t));
  const ja = ta.join(" ");
  const jb = tb.join(" ");
  if (ja && ja === jb) return ["exato", 1];
  const fa = ta.map(metaphoneBRPalavra).join(" ");
  const fb = tb.map(metaphoneBRPalavra).join(" ");
  if (fa && fa === fb) return ["fonetico", jaroWinkler(ja, jb)];
  const jw = Math.max(jaroWinkler(ja, jb), similaridadeTokens(ja, jb) >= 0.999 ? 0.93 : 0);
  if (jw >= 0.92) return ["parecido", jw];
  return [jw >= 0.85 ? "fraco" : "diferente", jw];
}

function temSufixo(nome: string) {
  return tokensNome(nome).some((t) => SUFIXOS_GERACAO.has(t));
}

export interface ResultadoPontuacao {
  probabilidade: number;
  pesoTotal: number;
  contribuicoes: Contribuicao[];
}

/** Pontuação probabilística do par (sem regras). */
export function pontuarPar(a: RegistroFonte, b: RegistroFonte): ResultadoPontuacao {
  const c: Contribuicao[] = [];
  const [nivel] = nivelNome(a, b);
  c.push(contribuicao("nome", nivel, NIVEIS.nome[nivel]));
  if (a.tipo === "PF" && b.tipo === "PF" && temSufixo(a.nome) !== temSufixo(b.nome))
    c.push(contribuicao("geracao", "diferente", NIVEIS.geracao.diferente));
  if (a.nascimento && b.nascimento) {
    const k = a.nascimento === b.nascimento ? "igual" : "diferente";
    c.push(contribuicao("nascimento", k, NIVEIS.nascimento[k]));
  }
  if (a.telefones.length && b.telefones.length) {
    const k = a.telefones.some((t) => b.telefones.includes(t)) ? "igual" : "diferente";
    c.push(contribuicao("telefone", k, NIVEIS.telefone[k]));
  }
  if (a.emails.length && b.emails.length && !a.emails.some((e) => b.emails.includes(e))) {
    const usuarios = new Set(a.emails.map((e) => e.split("@")[0]));
    const k = b.emails.some((e) => usuarios.has(e.split("@")[0])) ? "mesmo_usuario" : "diferente";
    c.push(contribuicao("email", k, NIVEIS.email[k]));
  }
  if (a.chaveEndereco && b.chaveEndereco) {
    const cepA = normalizarCep(a.endereco?.cep);
    const k =
      a.chaveEndereco === b.chaveEndereco
        ? "igual"
        : cepA && cepA === normalizarCep(b.endereco?.cep)
          ? "mesmo_cep"
          : "diferente";
    c.push(contribuicao("endereco", k, NIVEIS.endereco[k]));
  }
  const pesoTotal = arred(Math.log2(PRIOR / (1 - PRIOR)) + c.reduce((s, x) => s + x.peso, 0));
  const probabilidade = 2 ** pesoTotal / (1 + 2 ** pesoTotal);
  return { probabilidade: Math.round(probabilidade * 10000) / 10000, pesoTotal, contribuicoes: c };
}

export interface DecisaoPar {
  decisao: Decisao;
  origem: Exclude<OrigemJulgamento, "humano">;
  motivo: string;
  pontuacao: number | null;
  contribuicoes: Contribuicao[];
}

const primeiroFonetico = (r: RegistroFonte) => metaphoneBRPalavra(tokensNome(r.nome)[0] ?? "");

/**
 * Regras na ordem de confiança e, sem regra, o modelo. null = não há evidência para registrar.
 * Documento válido diferente nunca une: vira "não é a mesma pessoa" e impede a união por outras regras.
 */
export function decidirPar(a: RegistroFonte, b: RegistroFonte, limiares = LIMIARES): DecisaoPar | null {
  const regra = (decisao: Decisao, motivo: string): DecisaoPar => ({
    decisao,
    origem: "regra",
    motivo,
    pontuacao: null,
    contribuicoes: [],
  });
  if (a.documento && b.documento) {
    return a.documento === b.documento
      ? regra("mesma", a.tipo === "PJ" ? "Mesmo CNPJ válido" : "Mesmo CPF válido")
      : regra("nao_e", "CPF/CNPJ válidos diferentes");
  }
  if ((a.documento || b.documento) && a.tipo !== b.tipo) return regra("nao_e", "Pessoa física e jurídica");
  if (a.emails.some((e) => b.emails.includes(e))) return regra("mesma", "Mesmo e-mail");
  if (a.telefones.some((t) => b.telefones.includes(t))) {
    const mesmoNome =
      a.tipo === "PJ" || b.tipo === "PJ"
        ? normalizarNomeEmpresa(a.nome) === normalizarNomeEmpresa(b.nome)
        : primeiroFonetico(a) !== "" && primeiroFonetico(a) === primeiroFonetico(b);
    if (mesmoNome && temSufixo(a.nome) === temSufixo(b.nome))
      return regra(
        "mesma",
        a.tipo === "PJ" ? "Mesmo telefone e mesmo nome de empresa" : "Mesmo telefone e mesmo primeiro nome",
      );
  }
  const p = pontuarPar(a, b);
  const base = { origem: "modelo" as const, pontuacao: p.probabilidade, contribuicoes: p.contribuicoes };
  if (p.probabilidade >= limiares.unir) return { ...base, decisao: "mesma", motivo: "Pontuação alta do modelo" };
  if (p.probabilidade >= limiares.revisar)
    return { ...base, decisao: "incerto", motivo: "Faixa cinza: precisa de revisão humana" };
  return null;
}
