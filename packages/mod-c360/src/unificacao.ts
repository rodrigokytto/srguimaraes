/**
 * Unificação reversível do Cliente 360.
 *
 * 1. Blocagem: só compara registros que dividem alguma chave (documento, e-mail, telefone,
 *    fonética, fonética + nascimento, fonética + CEP, endereço).
 * 2. Regras: documento → e-mail forte (não descartável) → telefone + fonética do primeiro nome.
 *    Documentos válidos diferentes, ou PF × PJ, geram `nao_e` automático.
 * 3. Pontuação probabilística (Fellegi-Sunter simplificado com Jaro-Winkler): acima de 0,95 continua como candidato para revisão;
 *    entre 0,5 e 0,95 vai para a revisão humana como `incerto`. Os pesos são o ponto de partida
 *    e podem ser substituídos pelos julgamentos do splink (origem "splink").
 * 4. Agrupamento por union-find sobre os julgamentos `mesma`; `nao_e` impede a união e vira conflito.
 * 5. IDs estáveis: o grupo herda o id da pessoa com mais registros nele (empate: a mais antiga);
 *    separações ganham id novo; nenhum id é reaproveitado.
 */
import {
  type CampoConsolidado,
  CONFIANCA_FONTE,
  type Consolidado,
  type DecisaoPar,
  type EventoUnificacao,
  type JulgamentoPar,
  type Origem,
  type OrigemJulgamento,
  type Pessoa,
  type RegistroFonte,
} from "./dominio.ts";
import { jaroWinkler } from "./normalizacao.ts";

export const LIMIAR_UNIR = 0.95;
export const LIMIAR_REVISAR = 0.5;
/** Blocos maiores que isto (ex.: telefone da loja em centenas de cadastros) não geram pares. */
const TAMANHO_MAXIMO_BLOCO = 60;

export const chavePar = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const ordenar = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);

const PRIORIDADE: Record<OrigemJulgamento, number> = { humano: 4, regra: 3, splink: 2, modelo: 1 };

/**
 * Julgamento que vale para cada par: o último humano; sem humano, a origem mais confiável
 * (regra > splink > modelo) e, dentro dela, o mais recente.
 */
export function julgamentosEfetivos(julgamentos: JulgamentoPar[]): Map<string, JulgamentoPar> {
  const efetivo = new Map<string, JulgamentoPar>();
  for (const j of julgamentos) {
    const k = chavePar(j.registroA, j.registroB);
    const atual = efetivo.get(k);
    if (
      !atual ||
      PRIORIDADE[j.origem] > PRIORIDADE[atual.origem] ||
      (PRIORIDADE[j.origem] === PRIORIDADE[atual.origem] && j.em >= atual.em)
    )
      efetivo.set(k, j);
  }
  return efetivo;
}

/** Último julgamento automático (regra ou modelo) do par — para só anotar quando a decisão muda. */
function ultimoAutomatico(julgamentos: JulgamentoPar[]): Map<string, JulgamentoPar> {
  const m = new Map<string, JulgamentoPar>();
  for (const j of julgamentos) {
    if (j.origem !== "regra" && j.origem !== "modelo") continue;
    const k = chavePar(j.registroA, j.registroB);
    const atual = m.get(k);
    if (!atual || j.em >= atual.em) m.set(k, j);
  }
  return m;
}

export interface Pontuacao {
  probabilidade: number;
  fatores: string[];
}

/** Pontuação Fellegi-Sunter simplificada: soma de pesos (log2 da razão m/u) convertida em probabilidade. */
export function pontuarPar(a: RegistroFonte, b: RegistroFonte): Pontuacao {
  const ca = a.chaves;
  const cb = b.chaves;
  let peso = 0;
  const fatores: string[] = [];
  const jw = ca.fonetica && cb.fonetica ? jaroWinkler(ca.nome, cb.nome) : 0;
  const mesmaFonetica = !!ca.fonetica && ca.fonetica === cb.fonetica;
  if (ca.nome && ca.nome === cb.nome) {
    peso += 5;
    fatores.push("mesmo nome completo");
  } else if (mesmaFonetica || jw >= 0.95) {
    peso += 4;
    fatores.push(mesmaFonetica ? "nome com a mesma pronúncia" : "nome quase igual");
  } else if (jw >= 0.88) {
    peso += 2;
    fatores.push("nome parecido");
  } else {
    peso -= 3;
    fatores.push("nome diferente");
  }
  if (ca.nascimento && cb.nascimento) {
    if (ca.nascimento === cb.nascimento) {
      peso += 6;
      fatores.push("mesma data de nascimento");
    } else {
      peso -= 6;
      fatores.push("nascimento diferente");
    }
  }
  if (ca.telefones.length && cb.telefones.length) {
    if (ca.telefones.some((t) => cb.telefones.includes(t))) {
      peso += 3;
      fatores.push("telefone em comum");
    } else peso -= 1;
  }
  if (ca.endereco && cb.endereco && ca.endereco === cb.endereco) {
    peso += 2;
    fatores.push("mesmo endereço");
  } else if (ca.cep && cb.cep && ca.cep === cb.cep) {
    peso += 1;
    fatores.push("mesmo CEP");
  }
  if (ca.foneticaPrimeiro && ca.foneticaPrimeiro !== cb.foneticaPrimeiro) {
    peso -= 2;
    fatores.push("primeiro nome diferente");
  }
  // Centro em 6: só nome parecido não basta; nome + nascimento ou nome + telefone + endereço passam.
  const probabilidade = 1 / (1 + 2 ** -(peso - 6));
  return { probabilidade: Math.round(probabilidade * 1000) / 1000, fatores };
}

interface DecisaoAuto {
  decisao: DecisaoPar;
  origem: "regra" | "modelo";
  probabilidade: number | null;
  motivo: string;
}

export function decidirPar(a: RegistroFonte, b: RegistroFonte): DecisaoAuto | null {
  const ca = a.chaves;
  const cb = b.chaves;
  if (ca.tipoPessoa && cb.tipoPessoa && ca.tipoPessoa !== cb.tipoPessoa)
    return { decisao: "nao_e", origem: "regra", probabilidade: null, motivo: "Pessoa física e pessoa jurídica" };
  if (ca.documento && cb.documento)
    return ca.documento === cb.documento
      ? { decisao: "mesma", origem: "regra", probabilidade: null, motivo: "Mesmo CPF/CNPJ" }
      : { decisao: "nao_e", origem: "regra", probabilidade: null, motivo: "CPF/CNPJ válidos diferentes" };
  if (ca.emails.some((e) => cb.emails.includes(e)))
    return { decisao: "mesma", origem: "regra", probabilidade: null, motivo: "Mesmo e-mail" };
  if (
    ca.foneticaPrimeiro &&
    ca.foneticaPrimeiro === cb.foneticaPrimeiro &&
    ca.telefones.some((t) => cb.telefones.includes(t))
  )
    return {
      decisao: "incerto",
      origem: "regra",
      probabilidade: null,
      motivo: "Mesmo telefone e primeiro nome: confirmar identidade com revisão humana",
    };
  const p = pontuarPar(a, b);
  if (p.probabilidade >= LIMIAR_UNIR)
    return {
      decisao: "incerto",
      origem: "modelo",
      probabilidade: p.probabilidade,
      motivo: `Candidato para revisão: ${p.fatores.join(", ")}`,
    };
  if (p.probabilidade >= LIMIAR_REVISAR)
    return { decisao: "incerto", origem: "modelo", probabilidade: p.probabilidade, motivo: p.fatores.join(", ") };
  return null;
}

/** Pares candidatos pela blocagem (sem repetir e sem comparar o registro consigo). */
function paresCandidatos(registros: RegistroFonte[]): Array<[RegistroFonte, RegistroFonte]> {
  const blocos = new Map<string, RegistroFonte[]>();
  const pôr = (k: string, r: RegistroFonte) => {
    const l = blocos.get(k);
    if (l) l.push(r);
    else blocos.set(k, [r]);
  };
  for (const r of registros) {
    const c = r.chaves;
    if (c.documento) pôr(`doc:${c.documento}`, r);
    for (const e of c.emails) pôr(`email:${e}`, r);
    for (const t of c.telefones) pôr(`tel:${t}`, r);
    if (c.fonetica) pôr(`fon:${c.fonetica}`, r);
    if (c.foneticaPrimeiro && c.nascimento) pôr(`nasc:${c.foneticaPrimeiro}:${c.nascimento}`, r);
    if (c.foneticaPrimeiro && c.cep) pôr(`cep:${c.foneticaPrimeiro}:${c.cep}`, r);
    if (c.endereco && c.endereco.split("|").length > 2) pôr(`end:${c.endereco}`, r);
  }
  const vistos = new Set<string>();
  const pares: Array<[RegistroFonte, RegistroFonte]> = [];
  for (const lista of blocos.values()) {
    if (lista.length < 2 || lista.length > TAMANHO_MAXIMO_BLOCO) continue;
    for (let i = 0; i < lista.length; i++)
      for (let j = i + 1; j < lista.length; j++) {
        const a = lista[i] as RegistroFonte;
        const b = lista[j] as RegistroFonte;
        if (a.id === b.id) continue;
        const k = chavePar(a.id, b.id);
        if (vistos.has(k)) continue;
        vistos.add(k);
        pares.push(a.id < b.id ? [a, b] : [b, a]);
      }
  }
  return pares;
}

/** Julgamentos automáticos novos: só quando a decisão automática do par mudou. */
export function julgarAutomaticamente(
  registros: RegistroFonte[],
  existentes: JulgamentoPar[],
  gerarId: () => string,
  agora: string,
): JulgamentoPar[] {
  const anteriores = ultimoAutomatico(existentes);
  const novos: JulgamentoPar[] = [];
  for (const [a, b] of paresCandidatos(registros)) {
    const d = decidirPar(a, b);
    const anterior = anteriores.get(chavePar(a.id, b.id));
    if (!d) {
      // A evidência sumiu (cadastro corrigido): o automático anterior deixa de valer.
      if (anterior && anterior.decisao !== "incerto")
        novos.push({
          id: gerarId(),
          registroA: a.id,
          registroB: b.id,
          decisao: "incerto",
          origem: "modelo",
          probabilidade: 0,
          motivo: "Evidência anterior não se confirma mais",
          autor: "sistema",
          em: agora,
        });
      continue;
    }
    if (anterior && anterior.decisao === d.decisao && anterior.origem === d.origem) continue;
    novos.push({ id: gerarId(), registroA: a.id, registroB: b.id, ...d, autor: "sistema", em: agora });
  }
  return novos;
}

class Conjuntos {
  private readonly pai = new Map<string, string>();
  readonly membros = new Map<string, string[]>();
  constructor(ids: string[]) {
    for (const id of ids) {
      this.pai.set(id, id);
      this.membros.set(id, [id]);
    }
  }
  raiz(x: string): string {
    let r = x;
    while (this.pai.get(r) !== r) r = this.pai.get(r) as string;
    let a = x;
    while (a !== r) {
      const p = this.pai.get(a) as string;
      this.pai.set(a, r);
      a = p;
    }
    return r;
  }
  unir(a: string, b: string): string {
    const ra = this.raiz(a);
    const rb = this.raiz(b);
    if (ra === rb) return ra;
    const [maior, menor] =
      (this.membros.get(ra)?.length ?? 0) >= (this.membros.get(rb)?.length ?? 0) ? [ra, rb] : [rb, ra];
    this.pai.set(menor, maior);
    this.membros.set(maior, [...(this.membros.get(maior) ?? []), ...(this.membros.get(menor) ?? [])]);
    this.membros.delete(menor);
    return maior;
  }
}

export interface ConflitoUnificacao {
  registroA: string;
  registroB: string;
  /** Par `nao_e` que impediu a união. */
  bloqueadoPor: [string, string];
  motivo: string;
}

/** Campo vencedor: maior confiança da fonte; empate, o mais recente. */
function melhor<T>(candidatos: Array<{ valor: T; origem: Origem }>): CampoConsolidado<T> | null {
  let vencedor: CampoConsolidado<T> | null = null;
  for (const c of candidatos) {
    if (
      !vencedor ||
      CONFIANCA_FONTE[c.origem.tipoFonte] > CONFIANCA_FONTE[vencedor.origem.tipoFonte] ||
      (CONFIANCA_FONTE[c.origem.tipoFonte] === CONFIANCA_FONTE[vencedor.origem.tipoFonte] &&
        c.origem.em > vencedor.origem.em)
    )
      vencedor = c;
  }
  return vencedor;
}

const origemDe = (r: RegistroFonte): Origem => ({
  registroId: r.id,
  empresaId: r.empresaId,
  sistema: r.sistema,
  tipoFonte: r.tipoFonte,
  em: r.atualizadoEm,
});

/** Sobrevivência dos campos com a origem de cada um. */
function consolidar(registros: RegistroFonte[]): { consolidado: Consolidado; qualidade: number } {
  const nomes = registros.filter((r) => r.nome.trim()).map((r) => ({ valor: r.nome.trim(), origem: origemDe(r) }));
  const docs = registros
    .filter((r) => r.chaves.documento)
    .map((r) => ({ valor: r.chaves.documento as string, origem: origemDe(r) }));
  const nascs = registros
    .filter((r) => r.chaves.nascimento)
    .map((r) => ({ valor: r.chaves.nascimento as string, origem: origemDe(r) }));
  const ends = registros
    .filter((r) => r.endereco?.trim())
    .map((r) => ({ valor: (r.endereco as string).trim(), origem: origemDe(r) }));
  const lista = (sel: (r: RegistroFonte) => string[]) => {
    const vistos = new Map<string, CampoConsolidado<string>>();
    const ordenados = [...registros].sort(
      (a, b) =>
        CONFIANCA_FONTE[b.tipoFonte] - CONFIANCA_FONTE[a.tipoFonte] || b.atualizadoEm.localeCompare(a.atualizadoEm),
    );
    for (const r of ordenados)
      for (const v of sel(r)) if (!vistos.has(v)) vistos.set(v, { valor: v, origem: origemDe(r) });
    return [...vistos.values()];
  };
  const documento = melhor(docs);
  const consolidado: Consolidado = {
    nome: melhor(nomes),
    documento,
    tipoPessoa: documento
      ? (registros.find((r) => r.id === documento.origem.registroId)?.chaves.tipoPessoa ?? null)
      : null,
    nascimento: melhor(nascs),
    endereco: melhor(ends),
    emails: lista((r) => r.chaves.emails),
    telefones: lista((r) => r.chaves.telefones),
  };
  const qualidade =
    (consolidado.documento ? 30 : 0) +
    (consolidado.emails.length ? 20 : 0) +
    (consolidado.telefones.length ? 20 : 0) +
    (consolidado.nascimento ? 15 : 0) +
    (consolidado.endereco ? 15 : 0);
  return { consolidado, qualidade };
}

/** JSON com chaves ordenadas: o jsonb do Postgres não preserva a ordem das chaves. */
function canonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonico).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v) ?? "null";
}

export interface ResultadoAgrupamento {
  /** registroId → pessoaId depois do agrupamento. */
  atribuicoes: Map<string, string>;
  /** Pessoas criadas ou alteradas (inclusive as que foram unificadas em outra). */
  pessoas: Pessoa[];
  eventos: EventoUnificacao[];
  conflitos: ConflitoUnificacao[];
}

export interface EntradaAgrupamento {
  registros: RegistroFonte[];
  julgamentos: JulgamentoPar[];
  pessoas: Pessoa[];
  gerarId: () => string;
  agora: string;
  autor: string;
  motivo?: string;
}

export function agrupar(e: EntradaAgrupamento): ResultadoAgrupamento {
  const ids = e.registros.map((r) => r.id);
  const existe = new Set(ids);
  const efetivos = [...julgamentosEfetivos(e.julgamentos).values()].filter(
    (j) => existe.has(j.registroA) && existe.has(j.registroB),
  );
  const proibidos = new Map<string, Set<string>>();
  for (const j of efetivos.filter((x) => x.decisao === "nao_e")) {
    for (const [x, y] of [
      [j.registroA, j.registroB],
      [j.registroB, j.registroA],
    ] as const) {
      const s = proibidos.get(x) ?? new Set<string>();
      s.add(y);
      proibidos.set(x, s);
    }
  }
  const unioes = efetivos
    .filter((j) => j.decisao === "mesma")
    .sort(
      (a, b) =>
        PRIORIDADE[b.origem] - PRIORIDADE[a.origem] ||
        (b.probabilidade ?? 1) - (a.probabilidade ?? 1) ||
        a.em.localeCompare(b.em) ||
        a.id.localeCompare(b.id),
    );
  const conj = new Conjuntos(ids);
  const conflitos: ConflitoUnificacao[] = [];
  const ligacoes = new Map<string, JulgamentoPar[]>();
  for (const j of unioes) {
    const ra = conj.raiz(j.registroA);
    const rb = conj.raiz(j.registroB);
    if (ra === rb) continue;
    const [menor, outra] =
      (conj.membros.get(ra)?.length ?? 0) <= (conj.membros.get(rb)?.length ?? 0) ? [ra, rb] : [rb, ra];
    let bloqueio: [string, string] | null = null;
    for (const m of conj.membros.get(menor) ?? []) {
      for (const p of proibidos.get(m) ?? []) {
        if (conj.raiz(p) === outra) {
          bloqueio = ordenar(m, p);
          break;
        }
      }
      if (bloqueio) break;
    }
    if (bloqueio) {
      conflitos.push({
        registroA: j.registroA,
        registroB: j.registroB,
        bloqueadoPor: bloqueio,
        motivo: `${j.motivo} — mas há um "não é a mesma pessoa" entre os grupos`,
      });
      continue;
    }
    const nova = conj.unir(j.registroA, j.registroB);
    ligacoes.set(nova, [...(ligacoes.get(ra) ?? []), ...(ligacoes.get(rb) ?? []), j]);
  }

  // Componentes finais.
  const componentes = new Map<string, string[]>();
  for (const id of ids) {
    const r = conj.raiz(id);
    componentes.set(r, [...(componentes.get(r) ?? []), id]);
  }
  const registroPorId = new Map(e.registros.map((r) => [r.id, r]));
  const pessoaPorId = new Map(e.pessoas.map((p) => [p.id, p]));
  const anterior = (rid: string) => registroPorId.get(rid)?.pessoaId ?? null;

  // Herança de id: pares (componente, pessoa anterior) por quantidade de registros; empate, pessoa mais antiga.
  const candidatos: Array<{ comp: string; pessoa: string; qtd: number; criada: string }> = [];
  for (const [comp, membros] of componentes) {
    const cont = new Map<string, number>();
    for (const m of membros) {
      const p = anterior(m);
      if (p && pessoaPorId.get(p)?.status === "ativa") cont.set(p, (cont.get(p) ?? 0) + 1);
    }
    for (const [pessoa, qtd] of cont)
      candidatos.push({ comp, pessoa, qtd, criada: pessoaPorId.get(pessoa)?.criadaEm ?? "" });
  }
  candidatos.sort((a, b) => b.qtd - a.qtd || a.criada.localeCompare(b.criada) || a.pessoa.localeCompare(b.pessoa));
  const idDoComp = new Map<string, string>();
  const pessoaUsada = new Set<string>();
  for (const c of candidatos) {
    if (idDoComp.has(c.comp) || pessoaUsada.has(c.pessoa)) continue;
    idDoComp.set(c.comp, c.pessoa);
    pessoaUsada.add(c.pessoa);
  }

  const atribuicoes = new Map<string, string>();
  const pessoas: Pessoa[] = [];
  const eventos: EventoUnificacao[] = [];
  const destinoDe = new Map<string, Map<string, number>>(); // pessoa antiga → (pessoa nova → qtd)

  for (const [comp, membros] of componentes) {
    let id = idDoComp.get(comp);
    const novo = !id;
    if (!id) id = e.gerarId();
    for (const m of membros) {
      atribuicoes.set(m, id);
      const p = anterior(m);
      if (p && p !== id) {
        const d = destinoDe.get(p) ?? new Map<string, number>();
        d.set(id, (d.get(id) ?? 0) + 1);
        destinoDe.set(p, d);
      }
    }
    const regs = membros.map((m) => registroPorId.get(m) as RegistroFonte);
    const { consolidado, qualidade } = consolidar(regs);
    const antiga = pessoaPorId.get(id);
    const mudouMembros = membros.some((m) => anterior(m) !== id);
    const mudou =
      novo ||
      mudouMembros ||
      !antiga ||
      antiga.qualidade !== qualidade ||
      canonico(antiga.consolidado) !== canonico(consolidado);
    if (mudou)
      pessoas.push({
        id,
        status: "ativa",
        unificadaEm: null,
        consolidado,
        qualidade,
        criadaEm: antiga?.criadaEm ?? e.agora,
        atualizadaEm: e.agora,
      });

    const origens = [...new Set(membros.map(anterior).filter((p): p is string => !!p && p !== id))];
    const ligacoesComp = ligacoes.get(comp) ?? [];
    const cruzam = (pessoaAntiga: string) =>
      ligacoesComp
        .filter((j) => (anterior(j.registroA) === pessoaAntiga) !== (anterior(j.registroB) === pessoaAntiga))
        .map((j) => j.id);
    if (novo && origens.length) {
      eventos.push({
        id: e.gerarId(),
        tipo: "separar",
        pessoaId: id,
        pessoasAnteriores: origens,
        registros: membros.filter((m) => anterior(m) !== null),
        julgamentos: [],
        motivo: e.motivo ?? "Registros separados: não há mais evidência que os ligue ao cadastro anterior",
        autor: e.autor,
        em: e.agora,
      });
    }
    if (!novo) {
      for (const origem of origens) {
        const regsMovidos = membros.filter((m) => anterior(m) === origem);
        const continuaAtiva = [...idDoComp.values()].includes(origem);
        eventos.push({
          id: e.gerarId(),
          tipo: continuaAtiva ? "reatribuir" : "unir",
          pessoaId: id,
          pessoasAnteriores: [origem],
          registros: regsMovidos,
          julgamentos: cruzam(origem),
          motivo:
            e.motivo ??
            (ligacoesComp.find((j) => cruzam(origem).includes(j.id))?.motivo || "Mesma pessoa em cadastros diferentes"),
          autor: e.autor,
          em: e.agora,
        });
      }
    }
  }

  // Pessoas que perderam todos os registros: unificadas na que recebeu mais registros dela.
  const ativasDepois = new Set(idDoComp.values());
  for (const p of e.pessoas) {
    if (p.status !== "ativa" || ativasDepois.has(p.id)) continue;
    const destinos = [...(destinoDe.get(p.id) ?? new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]);
    const destino = destinos[0]?.[0] ?? null;
    pessoas.push({
      ...p,
      status: destino ? "unificada" : "aposentada",
      unificadaEm: destino,
      atualizadaEm: e.agora,
    });
  }
  return { atribuicoes, pessoas, eventos, conflitos };
}
