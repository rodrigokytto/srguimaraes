/**
 * Grafo de relacionamento de uma pessoa (função pura), só com dados próprios do grupo e com a origem de cada ligação.
 *
 * Entra:
 * - empresas do grupo em que a pessoa tem cadastro, com papel e desde quando;
 * - contatos que a própria pessoa informou em cada cadastro (mascarados sem `pessoas.ver_dados_completos`);
 * - interesses declarados (perfil e preferências registradas pela equipe a partir do que a pessoa disse);
 * - imóveis citados em visitas, propostas, locação e compra; compras por empresa (quantidade e total);
 * - interações com os perfis do próprio grupo em redes sociais (eventos que chegaram por esses canais);
 * - consentimentos por finalidade.
 *
 * Não entra (nem por outra fonte): busca em redes sociais pela pessoa, telefones "prováveis", parentes ou colegas
 * encontrados na internet, dado de saúde (receita da ótica) ou qualquer dado de terceiro que não esteja num contrato.
 */
import { createHash } from "node:crypto";
import { lerPreferencias, situacaoConsentimentos } from "./apoio-venda.ts";
import { mascararEmail, mascararTelefone } from "./lgpd.ts";
import { lerPerfisSociais } from "./perfis-sociais.ts";
import type { Consentimento360, Evento360, RegistroFonte, Vinculo360 } from "./tipos.ts";

export type TipoNoGrafo =
  | "titular"
  | "empresa_grupo"
  | "contato"
  | "interesse"
  | "imovel"
  | "compras"
  | "canal_social"
  | "consentimento"
  | "pessoa_relacionada"
  | "credito";
export type CategoriaLigacao =
  | "relacionamento"
  | "contato"
  | "interesse"
  | "imovel"
  | "compra"
  | "rede_social_propria"
  | "consentimento"
  | "pessoa"
  | "credito";

export interface NoGrafo {
  id: string;
  tipo: TipoNoGrafo;
  rotulo: string;
  detalhe: string | null;
  /** "ok", "atencao", "ruim" ou neutro, para cor na tela. */
  tom: "ok" | "atencao" | "ruim" | "neutro";
}
export interface LigacaoGrafo {
  id: string;
  de: string;
  para: string;
  rotulo: string;
  categoria: CategoriaLigacao;
  /** De onde veio: empresa e sistema, dossiê, fonte oficial. */
  fonte: string;
  em: string | null;
  baseLegal: string;
}
export interface GrafoRelacionamento {
  titularId: string;
  nos: NoGrafo[];
  ligacoes: LigacaoGrafo[];
  /** Quantos itens de cada categoria entraram, para os filtros da tela. */
  contagem: Record<CategoriaLigacao, number>;
  completo: boolean;
  geradoEm: string;
  avisos: string[];
}

const PAPEL: Record<string, string> = {
  locatario: "locatário",
  cliente_otica: "cliente da ótica",
  proprietario: "proprietário",
  fiador: "fiador",
  comprador: "comprador",
  cliente_construtora: "cliente da construtora",
  cliente: "cliente",
  fornecedor: "fornecedor",
};
const EVENTO_IMOVEL: Record<string, string> = {
  visita: "visitou",
  proposta: "fez proposta",
  locacao_inicio: "alugou",
  locacao_fim: "encerrou locação",
  compra: "comprou",
  obra_entrega: "recebeu obra",
  pedido_site: "pediu informação",
};
const CANAIS_SOCIAIS: [RegExp, string][] = [
  [/instagram/i, "Instagram"],
  [/facebook|messenger/i, "Facebook"],
  [/tiktok/i, "TikTok"],
  [/youtube/i, "YouTube"],
  [/linkedin/i, "LinkedIn"],
  [/google.?(business|meu.?neg)/i, "Google (perfil da empresa)"],
];
const FINALIDADE: Record<string, string> = {
  atendimento: "Atendimento",
  marketingProprio: "Marketing próprio",
  compartilhamentoGrupo: "Compartilhamento no grupo",
  analiseCredito: "Análise de crédito",
};
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const curto = (s: string, n = 48) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const vazioContagem = (): Record<CategoriaLigacao, number> => ({
  relacionamento: 0,
  contato: 0,
  interesse: 0,
  imovel: 0,
  compra: 0,
  rede_social_propria: 0,
  consentimento: 0,
  pessoa: 0,
  credito: 0,
});

export function montarGrafoRelacionamento(e: {
  titularId: string;
  titularNome: string;
  registros: RegistroFonte[];
  eventos: Evento360[];
  vinculos: Vinculo360[];
  consentimentos: Consentimento360[];
  completo: boolean;
  agora: Date;
}): GrafoRelacionamento {
  const registros = e.registros.filter((r) => !r.anonimizadoEm);
  const ids = new Set(registros.map((r) => r.id));
  const eventos = e.eventos.filter((x) => ids.has(x.registroId));
  const nos = new Map<string, NoGrafo>();
  const ligacoes: LigacaoGrafo[] = [];
  const contagem = vazioContagem();
  const T = `p:${e.titularId}`;
  const no = (n: NoGrafo) => {
    if (!nos.has(n.id)) nos.set(n.id, n);
    return n.id;
  };
  const ligar = (l: Omit<LigacaoGrafo, "id">) => {
    ligacoes.push({ ...l, id: `${l.de}>${l.para}>${l.categoria}>${ligacoes.length}` });
    contagem[l.categoria]++;
  };
  no({ id: T, tipo: "titular", rotulo: e.titularNome, detalhe: null, tom: "neutro" });

  // Empresas do grupo e papéis.
  const empresas = new Map<
    string,
    { nome: string; sistemas: Set<string>; desde: string | null; papeis: Set<string> }
  >();
  for (const r of registros) {
    const atual = empresas.get(r.empresaId) ?? {
      nome: r.empresaNome,
      sistemas: new Set(),
      desde: null,
      papeis: new Set(),
    };
    atual.sistemas.add(r.sistema);
    for (const v of e.vinculos.filter((x) => x.registroId === r.id && !x.ate)) {
      atual.papeis.add(PAPEL[v.papel] ?? v.papel);
      if (!atual.desde || v.desde < atual.desde) atual.desde = v.desde;
    }
    empresas.set(r.empresaId, atual);
  }
  for (const [empresaId, emp] of empresas) {
    const id = no({ id: `e:${empresaId}`, tipo: "empresa_grupo", rotulo: emp.nome, detalhe: null, tom: "neutro" });
    ligar({
      de: T,
      para: id,
      rotulo: emp.papeis.size ? [...emp.papeis].join(", ") : "cadastro",
      categoria: "relacionamento",
      fonte: `${emp.nome} · ${[...emp.sistemas].join(", ")}`,
      em: emp.desde,
      baseLegal: "Relação de cliente com a empresa (execução de contrato ou procedimentos preliminares).",
    });
  }

  // Contatos informados pela própria pessoa, por cadastro (origem visível; nada inferido).
  const vistos = new Set<string>();
  for (const r of registros) {
    for (const [tipo, valores] of [
      ["telefone", r.telefones],
      ["e-mail", r.emails],
    ] as const) {
      for (const v of valores) {
        // Id por hash: o valor do contato nunca vai no id (que aparece em URL, log de tela e exportação).
        const chave = createHash("sha256").update(`${tipo}:${v.toLowerCase()}`).digest("hex").slice(0, 16);
        const id = no({
          id: `c:${chave}`,
          tipo: "contato",
          rotulo: e.completo ? v : tipo === "telefone" ? mascararTelefone(v) : mascararEmail(v),
          detalhe: tipo,
          tom: "neutro",
        });
        if (vistos.has(`${chave}@${r.empresaId}`)) continue;
        vistos.add(`${chave}@${r.empresaId}`);
        ligar({
          de: T,
          para: id,
          rotulo: `${tipo} informado`,
          categoria: "contato",
          fonte: `${r.empresaNome} · ${r.sistema}`,
          em: null,
          baseLegal: "Informado pelo titular no cadastro; uso conforme o consentimento de cada finalidade.",
        });
      }
    }
  }

  // Interesses declarados.
  for (const p of lerPreferencias(eventos)) {
    const id = no({
      id: `i:${p.id}`,
      tipo: "interesse",
      rotulo: curto(p.texto),
      detalhe: p.categoriaRotulo,
      tom: "neutro",
    });
    ligar({
      de: T,
      para: id,
      rotulo: p.categoriaRotulo,
      categoria: "interesse",
      fonte: `Declarado (${p.origemRotulo}) · registrado por ${p.registradaPor}`,
      em: p.registradaEm,
      baseLegal: "Informação dada pelo titular para o atendimento.",
    });
  }

  // Perfis em redes sociais que o próprio titular informou e autorizou para atendimento.
  for (const p of lerPerfisSociais(eventos)) {
    const id = no({
      id: `rs:${p.id}`,
      tipo: "canal_social",
      rotulo: `${p.redeNome}: ${e.completo ? `@${p.usuario}` : `@${p.usuario.slice(0, 2)}***`}`,
      detalhe: "informado pelo titular",
      tom: "neutro",
    });
    ligar({
      de: T,
      para: id,
      rotulo: "perfil informado",
      categoria: "rede_social_propria",
      fonte: `Declarado ao atendimento · registrado por ${p.registradoPor}`,
      em: p.registradoEm,
      baseLegal: "Informado e autorizado pelo titular para contato e atendimento; não é usado para crédito.",
    });
  }

  // Imóveis citados nos eventos e compras por empresa.
  const compras = new Map<string, { qtd: number; total: number; ultima: string; empresa: string }>();
  const sociais = new Map<string, { qtd: number; ultima: string; empresa: string }>();
  for (const x of eventos) {
    const empresaNome = empresas.get(x.empresaId)?.nome ?? "empresa do grupo";
    if (x.tipo === "compra" && !x.referencia) {
      const c = compras.get(x.empresaId) ?? { qtd: 0, total: 0, ultima: x.ocorridoEm, empresa: empresaNome };
      c.qtd++;
      c.total += x.valorCentavos ?? 0;
      if (x.ocorridoEm > c.ultima) c.ultima = x.ocorridoEm;
      compras.set(x.empresaId, c);
    }
    if (x.referencia && EVENTO_IMOVEL[x.tipo]) {
      const id = no({
        id: `m:${x.empresaId}:${x.referencia}`,
        tipo: "imovel",
        rotulo: `Imóvel ${curto(x.referencia, 24)}`,
        detalhe: x.resumo ? curto(x.resumo, 80) : null,
        tom: "neutro",
      });
      ligar({
        de: T,
        para: id,
        rotulo: EVENTO_IMOVEL[x.tipo] ?? x.tipo,
        categoria: "imovel",
        fonte: `${empresaNome}${x.canal ? ` · ${x.canal}` : ""}`,
        em: x.ocorridoEm,
        baseLegal: "Histórico de atendimento e contrato com a empresa.",
      });
    }
    const social = CANAIS_SOCIAIS.find(([re]) => x.canal && re.test(x.canal));
    if (social) {
      const chave = `${social[1]}@${x.empresaId}`;
      const s = sociais.get(chave) ?? { qtd: 0, ultima: x.ocorridoEm, empresa: empresaNome };
      s.qtd++;
      if (x.ocorridoEm > s.ultima) s.ultima = x.ocorridoEm;
      sociais.set(chave, s);
    }
  }
  for (const [empresaId, c] of compras) {
    const id = no({
      id: `b:${empresaId}`,
      tipo: "compras",
      rotulo: `${c.qtd} compra(s) · ${reais(c.total)}`,
      detalhe: c.empresa,
      tom: "ok",
    });
    ligar({
      de: T,
      para: id,
      rotulo: "comprou",
      categoria: "compra",
      fonte: c.empresa,
      em: c.ultima,
      baseLegal: "Histórico de compras com a empresa.",
    });
  }
  for (const [chave, s] of sociais) {
    const [rede] = chave.split("@");
    const id = no({
      id: `s:${chave}`,
      tipo: "canal_social",
      rotulo: `${rede}: ${s.qtd} interação(ões)`,
      detalhe: `com o perfil de ${s.empresa}`,
      tom: "neutro",
    });
    ligar({
      de: T,
      para: id,
      rotulo: "falou com a empresa por",
      categoria: "rede_social_propria",
      fonte: `Canal oficial de ${s.empresa}`,
      em: s.ultima,
      baseLegal: "Mensagem ou comentário enviado pelo titular ao perfil da empresa (atendimento solicitado).",
    });
  }

  // Consentimentos por finalidade.
  const situacao = situacaoConsentimentos(e.consentimentos, registros);
  for (const [f, s] of Object.entries(situacao)) {
    const id = no({
      id: `k:${f}`,
      tipo: "consentimento",
      rotulo: FINALIDADE[f] ?? f,
      detalhe: s === "concedido" ? "concedido" : s === "sem_registro" ? "sem registro" : s,
      tom: s === "concedido" ? "ok" : s === "sem_registro" ? "neutro" : "ruim",
    });
    ligar({
      de: T,
      para: id,
      rotulo: s.replace("_", " "),
      categoria: "consentimento",
      fonte: "Cliente 360",
      em: null,
      baseLegal: "Registro de consentimento por finalidade (LGPD, art. 8º).",
    });
  }

  const avisos: string[] = [];
  if (!e.completo) avisos.push("Contatos mascarados: abrir completo exige a permissão de dados completos.");
  if (situacao.atendimento === "revogado" || situacao.atendimento === "negado")
    avisos.push("O titular recusou atendimento: não faça contato ativo.");
  return {
    titularId: e.titularId,
    nos: [...nos.values()],
    ligacoes,
    contagem,
    completo: e.completo,
    geradoEm: e.agora.toISOString(),
    avisos,
  };
}
