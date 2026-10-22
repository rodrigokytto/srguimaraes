/**
 * Agrupamento de cadastros em pessoas a partir dos julgamentos par a par, com ID estável.
 *
 * Padrões de opensanctions/nomenklatura (MIT): julgamentos positivos/negativos por par, o negativo
 * impede a união, o humano vale sobre o automático e o ID canônico sobrevive às recomputações.
 * Regras de sobrevivência por campo inspiradas no benseverndev-oss/goldenmatch (MIT): cada valor
 * consolidado guarda de qual cadastro veio e por qual regra venceu.
 */
import { normalizarNomePessoa } from "./texto.ts";
import type { CampoOrigem, Identidade, Julgamento, RegistroFonte } from "./tipos.ts";

export const chavePar = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const PESO_ORIGEM = { humano: 0, regra: 1, modelo: 2 } as const;

/** O julgamento humano mais recente vale; sem humano, o automático mais recente. */
export function julgamentoEfetivo(lista: Julgamento[]): Julgamento | null {
  const ordenada = [...lista].sort((x, y) => (x.criadoEm < y.criadoEm ? 1 : x.criadoEm > y.criadoEm ? -1 : 0));
  return ordenada.find((j) => j.origem === "humano") ?? ordenada[0] ?? null;
}

export function efetivosPorPar(julgamentos: Julgamento[]): Map<string, Julgamento> {
  const porPar = new Map<string, Julgamento[]>();
  for (const j of julgamentos) {
    const k = chavePar(j.registroA, j.registroB);
    porPar.set(k, [...(porPar.get(k) ?? []), j]);
  }
  const efetivos = new Map<string, Julgamento>();
  for (const [k, lista] of porPar) {
    const e = julgamentoEfetivo(lista);
    if (e) efetivos.set(k, e);
  }
  return efetivos;
}

export interface Bloqueio {
  registroA: string;
  registroB: string;
  motivo: string;
}

/**
 * Une os cadastros pelos julgamentos "mesma" (humano primeiro, depois regra, depois modelo pela pontuação)
 * e nunca junta dois grupos que tenham entre si um par julgado "não é a mesma pessoa".
 */
export function agrupar(registros: string[], julgamentos: Julgamento[]): { grupos: string[][]; bloqueios: Bloqueio[] } {
  const dentro = new Set(registros);
  const efetivos = [...efetivosPorPar(julgamentos).values()].filter(
    (j) => dentro.has(j.registroA) && dentro.has(j.registroB) && j.registroA !== j.registroB,
  );
  const negativos = new Set(
    efetivos.filter((j) => j.decisao === "nao_e").map((j) => chavePar(j.registroA, j.registroB)),
  );
  const grupoDe = new Map<string, Set<string>>(registros.map((r) => [r, new Set([r])]));
  const bloqueios: Bloqueio[] = [];
  const positivos = efetivos
    .filter((j) => j.decisao === "mesma")
    .sort(
      (x, y) =>
        PESO_ORIGEM[x.origem] - PESO_ORIGEM[y.origem] ||
        (y.pontuacao ?? 1) - (x.pontuacao ?? 1) ||
        chavePar(x.registroA, x.registroB).localeCompare(chavePar(y.registroA, y.registroB)),
    );
  for (const j of positivos) {
    const ga = grupoDe.get(j.registroA)!;
    const gb = grupoDe.get(j.registroB)!;
    if (ga === gb) continue;
    let conflito: string | null = null;
    for (const x of ga) {
      for (const y of gb) if (negativos.has(chavePar(x, y))) conflito = chavePar(x, y);
      if (conflito) break;
    }
    if (conflito) {
      bloqueios.push({
        registroA: j.registroA,
        registroB: j.registroB,
        motivo: `Bloqueado por "não é a mesma pessoa" (${conflito})`,
      });
      continue;
    }
    for (const y of gb) {
      ga.add(y);
      grupoDe.set(y, ga);
    }
  }
  const grupos = [...new Set(grupoDe.values())].map((g) => [...g].sort());
  grupos.sort((a, b) => b.length - a.length || a[0]!.localeCompare(b[0]!));
  return { grupos, bloqueios };
}

export interface AtribuicaoIds {
  /** id da pessoa de cada grupo, na mesma ordem dos grupos. */
  ids: string[];
  novos: Set<string>;
  /** Pessoas que ficaram sem cadastro → fundidas na pessoa indicada. */
  fundidas: Map<string, string>;
}

/**
 * ID estável: cada grupo fica com a pessoa que já tinha mais cadastros dele (empate: a mais antiga).
 * Grupo sem pessoa disponível ganha id novo; id de pessoa fundida nunca volta a ser usado.
 */
export function atribuirIds(
  grupos: string[][],
  pessoaAtual: Map<string, string | null>,
  criadaEm: Map<string, string>,
  novoId: () => string,
): AtribuicaoIds {
  const usados = new Set<string>();
  const ids: string[] = new Array(grupos.length);
  const ordem = grupos.map((_, i) => i).sort((a, b) => grupos[b]!.length - grupos[a]!.length || a - b);
  const novos = new Set<string>();
  for (const i of ordem) {
    const contagem = new Map<string, number>();
    for (const r of grupos[i]!) {
      const p = pessoaAtual.get(r);
      if (p) contagem.set(p, (contagem.get(p) ?? 0) + 1);
    }
    const candidatos = [...contagem.entries()]
      .filter(([p]) => !usados.has(p))
      .sort(
        ([pa, ca], [pb, cb]) =>
          cb - ca || (criadaEm.get(pa) ?? "").localeCompare(criadaEm.get(pb) ?? "") || pa.localeCompare(pb),
      );
    const escolhido = candidatos[0]?.[0] ?? novoId();
    if (!candidatos.length) novos.add(escolhido);
    usados.add(escolhido);
    ids[i] = escolhido;
  }
  const fundidas = new Map<string, string>();
  const anteriores = new Set([...pessoaAtual.values()].filter((p): p is string => !!p));
  for (const p of anteriores) {
    if (usados.has(p)) continue;
    // Vai para o grupo que recebeu mais cadastros dela.
    const destino = new Map<string, number>();
    grupos.forEach((g, i) => {
      const n = g.filter((r) => pessoaAtual.get(r) === p).length;
      if (n) destino.set(ids[i]!, n);
    });
    const alvo = [...destino.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (alvo) fundidas.set(p, alvo);
  }
  return { ids, novos, fundidas };
}

export interface Consolidado {
  tipo: "PF" | "PJ";
  nome: string;
  nomeNormalizado: string;
  documento: string | null;
  nascimento: string | null;
  campos: Record<string, CampoOrigem>;
}

const origem = (r: RegistroFonte | undefined, valor: string | null, regra: string): CampoOrigem => ({
  valor,
  registroId: r?.id ?? null,
  empresaId: r?.empresaId ?? null,
  sistema: r?.sistema ?? null,
  regra,
});

/**
 * Regras de sobrevivência por campo:
 *  - documento: o válido, se todos os cadastros concordarem (se divergirem, fica vazio e vira pendência);
 *  - nome: do cadastro com documento válido; empate pelo nome mais completo e depois pelo mais recente;
 *  - nascimento: o valor mais frequente; empate pelo cadastro mais recente;
 *  - endereço e cidade: do cadastro mais recente que tem endereço.
 */
export function consolidar(registros: RegistroFonte[]): Consolidado {
  const recentes = [...registros].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  const docs = [...new Set(registros.map((r) => r.documento).filter((d): d is string => !!d))];
  const documento = docs.length === 1 ? docs[0]! : null;
  const comDoc = recentes.filter((r) => r.documento && r.documento === documento);
  // Mais palavras com duas letras ou mais; empate pelo nome mais longo (abreviação perde).
  const completude = (r: RegistroFonte) => {
    const palavras = normalizarNomePessoa(r.nome).split(" ");
    return palavras.filter((p) => p.length > 1).length * 1000 + palavras.join("").length;
  };
  const porNome = [...(comDoc.length ? comDoc : recentes)].sort((a, b) => completude(b) - completude(a));
  const fonteNome = porNome[0] ?? recentes[0];
  const regraNome = comDoc.length ? "cadastro_com_documento" : "nome_mais_completo";

  const contagem = new Map<string, number>();
  for (const r of recentes) if (r.nascimento) contagem.set(r.nascimento, (contagem.get(r.nascimento) ?? 0) + 1);
  const nascimento = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const fonteNascimento = recentes.find((r) => r.nascimento === nascimento);
  const fonteEndereco = recentes.find((r) => r.endereco?.logradouro || r.endereco?.cidade);
  const tipo = documento ? (documento.length === 14 ? "PJ" : "PF") : (fonteNome?.tipo ?? "PF");

  const campos: Record<string, CampoOrigem> = {
    nome: origem(fonteNome, fonteNome?.nome ?? "", regraNome),
    documento: documento
      ? origem(comDoc[0], documento, "documento_valido")
      : origem(undefined, null, docs.length > 1 ? "documentos_divergentes" : "sem_documento"),
    nascimento: nascimento
      ? origem(fonteNascimento, nascimento, "mais_frequente")
      : origem(undefined, null, "sem_valor"),
    cidade: fonteEndereco?.endereco?.cidade
      ? origem(
          fonteEndereco,
          `${fonteEndereco.endereco.cidade}${fonteEndereco.endereco.uf ? `/${fonteEndereco.endereco.uf}` : ""}`,
          "mais_recente",
        )
      : origem(undefined, null, "sem_valor"),
    bairro: fonteEndereco?.endereco?.bairro
      ? origem(fonteEndereco, fonteEndereco.endereco.bairro, "mais_recente")
      : origem(undefined, null, "sem_valor"),
    endereco: fonteEndereco?.endereco?.logradouro
      ? origem(
          fonteEndereco,
          [fonteEndereco.endereco.logradouro, fonteEndereco.endereco.numero, fonteEndereco.endereco.complemento]
            .filter(Boolean)
            .join(", "),
          "mais_recente",
        )
      : origem(undefined, null, "sem_valor"),
    cep: fonteEndereco?.endereco?.cep
      ? origem(fonteEndereco, fonteEndereco.endereco.cep.replace(/\D/g, ""), "mais_recente")
      : origem(undefined, null, "sem_valor"),
  };
  const nome = fonteNome?.nome.trim() ?? "";
  return { tipo, nome, nomeNormalizado: normalizarNomePessoa(nome), documento, nascimento, campos };
}

export interface Qualidade {
  valor: number;
  pendencias: string[];
}

/** Qualidade do cadastro consolidado, de 0 a 100, com o que falta para melhorar. */
export function qualidadeCadastro(c: Consolidado, identidades: Identidade[], conflitosPendentes: number): Qualidade {
  let valor = 0;
  const pendencias: string[] = [];
  const somar = (ok: boolean, pontos: number, falta: string) => {
    if (ok) valor += pontos;
    else pendencias.push(falta);
  };
  somar(
    !!c.documento,
    30,
    c.campos.documento?.regra === "documentos_divergentes"
      ? "CPF/CNPJ divergente entre cadastros"
      : "Sem CPF/CNPJ válido",
  );
  somar(c.tipo === "PJ" || c.nomeNormalizado.split(" ").length >= 2, 15, "Nome incompleto");
  somar(
    identidades.some((i) => i.tipo === "telefone" && i.forca !== "fraca"),
    15,
    "Sem celular válido",
  );
  somar(
    identidades.some((i) => i.tipo === "email" && !i.descartavel),
    15,
    "Sem e-mail válido",
  );
  somar(c.tipo === "PJ" || !!c.nascimento, 10, "Sem data de nascimento");
  somar(!!c.campos.cep?.valor, 10, "Sem endereço com CEP");
  somar(conflitosPendentes === 0, 5, `${conflitosPendentes} possível(is) duplicidade(s) para revisar`);
  return { valor, pendencias };
}
