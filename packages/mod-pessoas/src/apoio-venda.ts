import { encontrarDadoSaude } from "./lgpd.ts";
import { efetivosPorEmpresa } from "./scores.ts";
import { limparTexto } from "./texto.ts";
import type { Consentimento360, Evento360, Finalidade360, RegistroFonte, Vinculo360 } from "./tipos.ts";

/**
 * Apoio à venda do Cliente 360. Junta o que o grupo já sabe da pessoa por fontes próprias e autorizadas
 * (histórico de atendimento, compras, visitas, consentimentos) e as preferências que o próprio titular
 * declarou ao atendimento. Nada aqui consulta buscadores, redes sociais ou bases de terceiros por nome ou
 * CPF: perfil de estilo de vida montado sem o titular saber é tratamento sem base legal (LGPD art. 6º, I a III).
 */

export const CATEGORIAS_PREFERENCIA = {
  imovel: "Imóvel desejado",
  estilo_de_vida: "Estilo de vida e hobbies",
  familia: "Composição da família e rotina",
  financeiro: "Forma de pagamento e prazo",
  contato: "Melhor canal e horário",
  ocasioes: "Datas e ocasiões",
} as const;
export type CategoriaPreferencia = keyof typeof CATEGORIAS_PREFERENCIA;
export const ORIGENS_PREFERENCIA = {
  titular: "Declarado pelo titular",
  atendimento: "Anotado no atendimento, dito pelo titular",
} as const;
export type OrigemPreferencia = keyof typeof ORIGENS_PREFERENCIA;

/** Canal gravado no evento de linha do tempo que guarda a preferência (tipo "atendimento"). */
export const CANAL_PREFERENCIA = "preferencia_declarada";

/** Dados sensíveis (LGPD art. 5º, II) não entram como preferência comercial, nem declarados. */
const SENSIVEL =
  /\b(religi\w*|igreja|evang[eé]lic\w*|cat[oó]lic\w*|esp[ií]rit\w*|umband\w*|candombl\w*|ateu|ateia|partid\w*|pol[ií]tic\w*|eleitor\w*|vota\w* em|sindica\w*|orienta[cç][aã]o sexual|gay|l[eé]sbica|bissexual|trans\b|transg[eê]ner\w*|ra[cç]a|etnia|[eé]tnic\w*|biometri\w*|gen[eé]tic\w*|antecedente\w*|processo criminal|pris[aã]o|diabet\w*|c[aâ]ncer|depress\w*|ansiedade|gr[aá]vida|gesta[cç][aã]o|hipertens\w*|doen[cç]a\w*|defici[eê]ncia|rem[eé]dio\w*|tratamento|terapia|psiqui\w*|psic[oó]log\w*|[oó]culos de grau|lente\w* de grau|miopia|cirurgia)\b/i;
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

export function validarPreferencia(entrada: { categoria: string; texto: string; origem: string }) {
  if (!Object.hasOwn(CATEGORIAS_PREFERENCIA, entrada.categoria)) throw new ErroPreferencia("Categoria inválida.");
  if (!Object.hasOwn(ORIGENS_PREFERENCIA, entrada.origem)) throw new ErroPreferencia("Origem inválida.");
  const texto = entrada.texto.replace(/\s+/g, " ").trim();
  if (texto.length < 3 || texto.length > 280) throw new ErroPreferencia("Escreva a preferência em 3 a 280 caracteres.");
  conferirTextoLivre(texto);
  return {
    categoria: entrada.categoria as CategoriaPreferencia,
    origem: entrada.origem as OrigemPreferencia,
    texto,
  };
}

/** Referência do evento: "preferencia|<categoria>|<origem>|<autor>". */
export function referenciaPreferencia(categoria: CategoriaPreferencia, origem: OrigemPreferencia, autor: string) {
  return ["preferencia", categoria, origem, autor.replace(/\|/g, "").slice(0, 80)].join("|");
}

export interface PreferenciaDeclarada {
  id: string;
  categoria: CategoriaPreferencia;
  categoriaRotulo: string;
  origem: OrigemPreferencia;
  origemRotulo: string;
  texto: string;
  registradaEm: string;
  registradaPor: string;
  empresaId: string;
}

export function lerPreferencias(eventos: Evento360[]): PreferenciaDeclarada[] {
  return eventos
    .filter((e) => e.canal === CANAL_PREFERENCIA && e.resumo && e.referencia?.startsWith("preferencia|"))
    .flatMap((e) => {
      const [, categoria, origem, autor] = e.referencia!.split("|");
      if (
        !categoria ||
        !Object.hasOwn(CATEGORIAS_PREFERENCIA, categoria) ||
        !origem ||
        !Object.hasOwn(ORIGENS_PREFERENCIA, origem)
      )
        return [];
      return [
        {
          id: e.id,
          categoria: categoria as CategoriaPreferencia,
          categoriaRotulo: CATEGORIAS_PREFERENCIA[categoria as CategoriaPreferencia],
          origem: origem as OrigemPreferencia,
          origemRotulo: ORIGENS_PREFERENCIA[origem as OrigemPreferencia],
          texto: e.resumo!,
          registradaEm: e.ocorridoEm,
          registradaPor: autor ?? "",
          empresaId: e.empresaId,
        },
      ];
    })
    .sort((a, b) => b.registradaEm.localeCompare(a.registradaEm));
}

const ROTULO_EVENTO: Record<string, string> = {
  cadastro: "Cadastro",
  compra: "Compra",
  devolucao: "Devolução",
  pagamento: "Pagamento",
  locacao_inicio: "Início de locação",
  locacao_fim: "Fim de locação",
  visita: "Visita",
  proposta: "Proposta",
  pedido_site: "Pedido pelo site",
  atendimento: "Atendimento",
  contato_ativo: "Contato feito pela equipe",
  contato_recebido: "Contato recebido",
  os_entregue: "Ordem de serviço entregue",
  obra_entrega: "Entrega de obra",
};

export type SituacaoFinalidade = "concedido" | "negado" | "revogado" | "sem_registro";

/** Resumo conservador; não transfere consentimento entre empresas ou cadastros. */
export function situacaoConsentimentos(consentimentos: Consentimento360[], registros: RegistroFonte[]) {
  const efetivos = efetivosPorEmpresa({ registros, consentimentos });
  const empresas = [...new Set(registros.filter((r) => !r.anonimizadoEm).map((r) => r.empresaId))];
  const de = (f: Finalidade360): SituacaoFinalidade => {
    const situacoes = empresas.map(
      (empresaId) => efetivos.find((c) => c.empresaId === empresaId && c.finalidade === f)?.situacao ?? "sem_registro",
    );
    return situacoes.includes("revogado")
      ? "revogado"
      : situacoes.includes("negado")
        ? "negado"
        : !situacoes.length || situacoes.includes("sem_registro")
          ? "sem_registro"
          : "concedido";
  };
  return {
    atendimento: de("atendimento"),
    marketingProprio: de("marketing_proprio"),
    compartilhamentoGrupo: de("compartilhamento_grupo"),
    analiseCredito: de("analise_credito"),
  };
}

export interface EntradaApoioVenda {
  registros: RegistroFonte[];
  eventos: Evento360[];
  vinculos: Vinculo360[];
  consentimentos: Consentimento360[];
  agora: Date;
}

const dias = (de: string, ate: Date) => Math.max(0, Math.floor((ate.getTime() - new Date(de).getTime()) / 86_400_000));

/** Resumo para o corretor: relacionamento, preferências declaradas e próximos passos, só com dados próprios. */
export function montarApoioVenda(e: EntradaApoioVenda) {
  const registros = e.registros.filter((r) => !r.anonimizadoEm);
  const ids = new Set(registros.map((r) => r.id));
  const eventos = e.eventos.filter((x) => ids.has(x.registroId));
  const preferencias = lerPreferencias(eventos);
  // "cadastro" é a chegada do registro pela integração, não uma conversa com a pessoa.
  const historico = eventos
    .filter((x) => x.canal !== CANAL_PREFERENCIA && x.tipo !== "cadastro")
    .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm));
  const empresas = new Map(registros.map((r) => [r.empresaId, { nome: r.empresaNome, tipo: r.empresaTipo }]));
  const contagem = new Map<string, number>();
  for (const x of historico) contagem.set(x.tipo, (contagem.get(x.tipo) ?? 0) + 1);
  const compras = historico.filter((x) => x.tipo === "compra");
  const totalCompras = compras.reduce((s, x) => s + (x.valorCentavos ?? 0), 0);
  const ultimo = historico[0]?.ocorridoEm ?? null;
  const primeiro = historico.at(-1)?.ocorridoEm ?? null;
  const canais = [...new Set(historico.map((x) => x.canal).filter((c): c is string => !!c))];
  const consentimentos = situacaoConsentimentos(
    e.consentimentos.filter((c) => ids.has(c.registroId)),
    registros,
  );
  const visitas = contagem.get("visita") ?? 0,
    propostas = contagem.get("proposta") ?? 0,
    pedidos = contagem.get("pedido_site") ?? 0;
  const diasSemContato = ultimo ? dias(ultimo, e.agora) : null;

  const proximosPassos: string[] = [];
  if (consentimentos.atendimento === "revogado" || consentimentos.atendimento === "negado")
    proximosPassos.push("O titular recusou atendimento: não faça contato ativo; responda só se ele procurar a equipe.");
  else if (consentimentos.marketingProprio !== "concedido")
    proximosPassos.push(
      "Sem consentimento de marketing: ofertas só em resposta a um pedido dele. Pergunte no próximo contato se aceita receber novidades.",
    );
  if (pedidos > 0 && visitas === 0)
    proximosPassos.push(
      "No próximo atendimento solicitado pelo titular, confira o pedido de imóvel e a possibilidade de visita.",
    );
  if (visitas > 0 && propostas === 0)
    proximosPassos.push("Visitou sem proposta: no próximo atendimento solicitado pelo titular, revise o que faltou.");
  if (
    diasSemContato !== null &&
    diasSemContato > 60 &&
    consentimentos.atendimento === "concedido" &&
    consentimentos.marketingProprio === "concedido"
  )
    proximosPassos.push(`Sem contato há ${diasSemContato} dias: retome pelo canal que ele já usou.`);
  if (empresas.size > 1)
    proximosPassos.push(
      "Cadastros em mais de uma empresa: confirme as autorizações antes de usar informações no atendimento.",
    );
  if (!preferencias.some((p) => p.categoria === "imovel"))
    proximosPassos.push("Pergunte e registre o imóvel desejado (tipo, bairro, faixa de valor, quartos).");
  if (!preferencias.some((p) => p.categoria === "estilo_de_vida"))
    proximosPassos.push(
      "Converse sobre rotina e lazer (pets, esportes, home office, área gourmet) e anote o que ele contar.",
    );

  if (consentimentos.atendimento === "negado" || consentimentos.atendimento === "revogado") proximosPassos.splice(1);
  return {
    empresas: [...empresas].map(([id, empresa]) => ({ id, ...empresa })),
    consentimentosPorEmpresa: efetivosPorEmpresa({ registros, consentimentos: e.consentimentos }),
    relacionamento: {
      empresas: [...empresas.values()].map((e) => e.nome).sort((a, b) => a.localeCompare(b, "pt-BR")),
      papeis: [...new Set(e.vinculos.filter((v) => ids.has(v.registroId)).map((v) => v.papel))],
      primeiroContato: primeiro,
      ultimoContato: ultimo,
      diasSemContato,
      canais,
      interacoes: [...contagem.entries()]
        .map(([tipo, quantidade]) => ({ tipo, rotulo: ROTULO_EVENTO[tipo] ?? tipo, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade),
      compras: { quantidade: compras.length, totalCentavos: totalCompras },
      recentes: historico.slice(0, 8).map((x) => ({
        id: x.id,
        tipo: x.tipo,
        rotulo: ROTULO_EVENTO[x.tipo] ?? x.tipo,
        em: x.ocorridoEm,
        empresa: empresas.get(x.empresaId)?.nome ?? "",
        empresaId: x.empresaId,
        referencia: x.referencia,
        resumo: x.resumo,
      })),
    },
    consentimentos,
    preferencias,
    proximosPassos,
  };
}

/** Bairro informado nos cadastros, para a referência pública (sem geocodificar endereço). */
export function bairrosInformados(registros: RegistroFonte[]) {
  const vistos = new Map<string, string>();
  for (const r of registros)
    if (!r.anonimizadoEm && r.endereco?.bairro?.trim())
      vistos.set(limparTexto(r.endereco.bairro), r.endereco.bairro.trim());
  return [...vistos.values()];
}
