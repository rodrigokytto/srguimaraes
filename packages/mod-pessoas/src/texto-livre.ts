import { encontrarDadoSaude } from "./lgpd.ts";

/** Dados sensíveis (LGPD art. 5º, II) não entram como preferência comercial, nem declarados. */
const SENSIVEL =
  /\b(religi\w*|igreja|evang[eé]lic\w*|cat[oó]lic\w*|esp[ií]rit\w*|umband\w*|candombl\w*|ateu|ateia|partid\w*|pol[ií]tic\w*|eleitor\w*|vota\w* em|sindica\w*|orienta[cç][aã]o sexual|gay|l[eé]sbica|bissexual|trans\b|transg[eê]ner\w*|ra[cç]a|etnia|[eé]tnic\w*|biometri\w*|gen[eé]tic\w*|antecedente\w*|processo criminal|pris[aã]o|diabet\w*|c[aâ]ncer|depress\w*|ansiedade|gr[aá]vid\w*|gesta[cç][aã]o|hipertens\w*|doen[cç]a\w*|defici[eê]ncia|rem[eé]dio\w*|tratamento|terapia|psiqui\w*|psic[oó]log\w*|[oó]culos de grau|lente\w* de grau|miopia|cirurgia)\b/i;
const DOCUMENTO = /\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/;
const CONTATO = /@|https?:\/\/|\(?\d{2}\)?\s?9?\d{4}-?\d{4}/i;

export class ErroPreferencia extends Error {}

/** Travas de todo texto livre comercial: sem dado sensível, documento, telefone, e-mail ou link. */
export function conferirTextoLivre(texto: string) {
  if (encontrarDadoSaude(texto) || SENSIVEL.test(texto))
    throw new ErroPreferencia(
      "Dado sensível (saúde, religião, política, orientação sexual, origem racial ou similar) não é registrado como preferência comercial.",
    );
  if (DOCUMENTO.test(texto) || CONTATO.test(texto))
    throw new ErroPreferencia("Documento, telefone, e-mail ou link ficam nos campos próprios, não na preferência.");
}
