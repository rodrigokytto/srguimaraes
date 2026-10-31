import { indicadoresMercado } from "./mercado.ts";
import {
  atendeFiltros,
  bairroInformado,
  buscarImoveis,
  normalizarTexto,
  precoReferencia,
  validarPublicacao,
} from "./regras.ts";
import { type FiltrosBusca, type Imovel, type Lead, STATUS_VISIVEIS, type StatusLead, TIPOS_IMOVEL } from "./tipos.ts";

/**
 * Inteligência do site e do acervo: o que as pessoas procuram, o que falta no acervo,
 * o funil do site e o andamento dos pedidos. Funções puras, testadas sem banco.
 */

/** Uma busca feita no site (escrita ou pelos filtros). Sem dado pessoal: só o texto e os filtros. */
export interface RegistroBusca {
  id: string;
  tenantId: string;
  empresaId: string;
  texto: string | null;
  filtros: FiltrosBusca;
  total: number;
  criadoEm: Date;
}

const DIA = 86_400_000;
const TIPOS_COM_QUARTO = new Set(["casa", "casa_condominio", "sobrado", "apartamento", "kitnet"]);

export interface ItemLista {
  id: string;
  codigo: string;
  titulo: string;
  bairro: string;
}
const item = (i: Imovel): ItemLista => ({ id: i.id, codigo: i.codigo, titulo: i.titulo, bairro: i.bairro });

export interface ProblemaAcervo {
  chave: "poucas_fotos" | "descricao_curta" | "sem_quartos" | "parados" | "sem_preco" | "sem_area" | "sem_bairro";
  nome: string;
  porque: string;
  agente: string;
  quantidade: number;
  exemplos: ItemLista[];
}

/** Limite editorial para pedir conferência de informações; não mede posicionamento em buscas. */
export const DESCRICAO_MINIMA = 300;
/** Imóvel publicado há mais tempo que isso, sem vender, entra como "parado". */
export const DIAS_PARADO = 365;

export function problemasAcervo(imoveis: Imovel[], agora: Date): ProblemaAcervo[] {
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
  const limiteParado = agora.getTime() - DIAS_PARADO * DIA;
  const regras: Array<Omit<ProblemaAcervo, "quantidade" | "exemplos"> & { filtro: (i: Imovel) => boolean }> = [
    {
      chave: "sem_bairro",
      nome: "Bairro para conferir",
      porque:
        "Localidade ausente no cadastro. Confirme a localização com a equipe; nenhum bairro será atribuído automaticamente.",
      agente: "Revisão do cadastro pela equipe",
      filtro: (i) => !bairroInformado(i.bairro),
    },
    {
      chave: "poucas_fotos",
      nome: "Menos de 5 fotos",
      porque: "Confira se as fotos cobrem os ambientes e características; a quantidade sozinha não mede o resultado.",
      agente: "Redator de anúncios pede as fotos ao corretor",
      filtro: (i) => i.fotos.length < 5,
    },
    {
      chave: "descricao_curta",
      nome: "Descrição curta",
      porque: `Descrição com menos de ${DESCRICAO_MINIMA} caracteres: confira se faltam informações úteis do cadastro.`,
      agente: "Redator de anúncios propõe o texto para você aprovar",
      filtro: (i) => i.descricao.trim().length < DESCRICAO_MINIMA,
    },
    {
      chave: "sem_quartos",
      nome: "Sem número de quartos",
      porque: "Fica fora de quem filtra por quartos.",
      agente: "Redator de anúncios pede o dado ao corretor",
      filtro: (i) => TIPOS_COM_QUARTO.has(i.tipo) && i.quartos === 0,
    },
    {
      chave: "parados",
      nome: `Publicados há mais de ${DIAS_PARADO / 365 === 1 ? "1 ano" : `${DIAS_PARADO} dias`}`,
      porque: "Anúncio antigo: confirme disponibilidade, atualização do cadastro e condições com o proprietário.",
      agente: "Avaliador de preço compara com o bairro",
      filtro: (i) => (i.publicadoEm ?? i.criadoEm).getTime() < limiteParado,
    },
    {
      chave: "sem_preco",
      nome: "Sem preço",
      porque: 'Aparece como "sob consulta" e alguns portais recusam.',
      agente: "Redator de anúncios pede o valor ao corretor",
      filtro: (i) => precoReferencia(i) === null,
    },
    {
      chave: "sem_area",
      nome: "Sem área",
      porque: "Sem área não dá para comparar o preço do m².",
      agente: "Redator de anúncios pede a medida ao corretor",
      filtro: (i) => !(["terreno", "chacara", "sitio", "fazenda"].includes(i.tipo) ? i.areaTerreno : i.areaConstruida),
    },
  ];
  return regras.map(({ filtro, ...r }) => {
    const lista = visiveis.filter(filtro);
    return { ...r, quantidade: lista.length, exemplos: lista.slice(0, 8).map(item) };
  });
}

export interface ResumoAcervo {
  total: number;
  conciliacao: {
    cadastrados: number;
    visiveis: number;
    publicados: number;
    reservados: number;
    foraDoSite: number;
    somenteVenda: number;
    somenteAluguel: number;
    vendaEAluguel: number;
  };
  venda: number;
  aluguel: number;
  valorAnunciado: number;
  bairros: number;
  ate400mil: number;
  abaixoDoBairro: number;
  acimaDoBairro: number;
  comComparacao: number;
  tipos: { tipo: string; nome: string; quantidade: number }[];
  itens: { nome: string; quantidade: number }[];
}

export function resumoAcervo(imoveis: Imovel[]): ResumoAcervo {
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
  const mercado = indicadoresMercado(imoveis);
  const contar = <K extends string>(chaves: K[]) => {
    const m = new Map<K, number>();
    for (const k of chaves) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const precosVenda = visiveis
    .filter((i) => i.finalidades.includes("venda"))
    .map((i) => precoReferencia(i, "venda") ?? 0);
  const valores = [...mercado.values()];
  return {
    total: visiveis.length,
    conciliacao: {
      cadastrados: imoveis.length,
      visiveis: visiveis.length,
      publicados: visiveis.filter((i) => i.status === "publicado").length,
      reservados: visiveis.filter((i) => i.status === "reservado").length,
      foraDoSite: imoveis.length - visiveis.length,
      somenteVenda: visiveis.filter((i) => i.finalidades.includes("venda") && !i.finalidades.includes("aluguel"))
        .length,
      somenteAluguel: visiveis.filter((i) => i.finalidades.includes("aluguel") && !i.finalidades.includes("venda"))
        .length,
      vendaEAluguel: visiveis.filter((i) => i.finalidades.includes("venda") && i.finalidades.includes("aluguel"))
        .length,
    },
    venda: visiveis.filter((i) => i.finalidades.includes("venda")).length,
    aluguel: visiveis.filter((i) => i.finalidades.includes("aluguel")).length,
    valorAnunciado: precosVenda.reduce((a, b) => a + b, 0),
    bairros: new Set(visiveis.map((i) => normalizarTexto(i.bairro))).size,
    ate400mil: precosVenda.filter((p) => p > 0 && p <= 400_000).length,
    abaixoDoBairro: valores.filter((v) => v.diferencaPct <= -10).length,
    acimaDoBairro: valores.filter((v) => v.diferencaPct >= 20).length,
    comComparacao: valores.length,
    tipos: contar(visiveis.map((i) => i.tipo)).map(([tipo, quantidade]) => ({
      tipo,
      nome: TIPOS_IMOVEL[tipo].nome,
      quantidade,
    })),
    itens: contar(visiveis.flatMap((i) => i.caracteristicas))
      .slice(0, 8)
      .map(([nome, quantidade]) => ({ nome, quantidade })),
  };
}

export interface LinhaProcura {
  frase: string;
  buscas: number;
  oferta: number;
  ultimaEm: Date;
  situacao: "falta" | "pouca" | "boa";
  acao: string;
  filtros: FiltrosBusca;
}

/** Chave estável de uma busca: o texto normalizado, ou os filtros quando não houve texto. */
function chaveBusca(b: RegistroBusca): string {
  if (b.texto?.trim()) return normalizarTexto(b.texto).replace(/\s+/g, " ").trim();
  const { pagina: _p, porPagina: _pp, ordem: _o, ...f } = b.filtros as Record<string, unknown>;
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(f)
        .filter(([, v]) => v !== undefined)
        .sort(),
    ),
  );
}

function descreverFiltros(f: FiltrosBusca): string {
  const partes: string[] = [];
  if (f.tipos?.length) partes.push(f.tipos.map((t) => TIPOS_IMOVEL[t].nome.toLowerCase()).join(" ou "));
  else partes.push("imóvel");
  if (f.finalidade) partes.push(f.finalidade === "venda" ? "à venda" : "para alugar");
  if (f.bairros?.length) partes.push(`no ${f.bairros.join(", ")}`);
  if (f.quartosMin) partes.push(`${f.quartosMin}+ quartos`);
  if (f.caracteristicas?.length) partes.push(`com ${f.caracteristicas.join(", ").toLowerCase()}`);
  if (f.precoMax) partes.push(`até R$ ${Math.round(f.precoMax / 1000)} mil`);
  if (f.texto) partes.push(`"${f.texto}"`);
  return partes.join(" ");
}

/** O que as pessoas procuram × quantos imóveis atendem hoje. */
export function procuraOferta(buscas: RegistroBusca[], imoveis: Imovel[], limite = 12): LinhaProcura[] {
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
  const grupos = new Map<string, RegistroBusca[]>();
  for (const b of buscas) {
    const k = chaveBusca(b);
    if (k === "{}") continue; // abriu a lista sem filtro nenhum
    grupos.set(k, [...(grupos.get(k) ?? []), b]);
  }
  return [...grupos.values()]
    .sort((a, b) => b.length - a.length)
    .slice(0, limite)
    .map((lista) => {
      const ultima = lista.reduce((a, b) => (a.criadoEm > b.criadoEm ? a : b));
      const oferta = buscarImoveis(visiveis, { ...ultima.filtros, pagina: 1, porPagina: 1 }).total;
      const situacao: LinhaProcura["situacao"] =
        oferta === 0 ? "falta" : oferta < Math.max(3, lista.length / 3) ? "pouca" : "boa";
      const acao =
        situacao === "falta"
          ? "Nenhum imóvel atende: pedir captação aos corretores"
          : situacao === "pouca"
            ? "Pouca oferta: captar e avisar quem encomendou"
            : "Boa oferta: destacar na página inicial e nos portais";
      return {
        frase: ultima.texto?.trim() || descreverFiltros(ultima.filtros),
        buscas: lista.length,
        oferta,
        ultimaEm: ultima.criadoEm,
        situacao,
        acao,
        filtros: ultima.filtros,
      };
    });
}

export interface EtapaFunil {
  etapa: string;
  quantidade: number;
  taxa: string | null;
}

const ETAPAS_DEPOIS_DA_VISITA: StatusLead[] = ["visita_agendada", "proposta", "ganho"];

/** Funil do site no período: buscas → imóveis vistos → pedidos → visitas → propostas → negócios. */
export function funilSite(buscas: RegistroBusca[], visualizacoes: number, leads: Lead[]): EtapaFunil[] {
  const pedidos = leads.filter((l) => l.tipo !== "anunciar");
  const visitas = pedidos.filter((l) => ETAPAS_DEPOIS_DA_VISITA.includes(l.status)).length;
  const propostas = pedidos.filter(
    (l) => l.tipo === "proposta" || l.status === "proposta" || l.status === "ganho",
  ).length;
  const ganhos = pedidos.filter((l) => l.status === "ganho").length;
  const etapas: [string, number][] = [
    ["Buscas no site", buscas.length],
    ["Imóveis vistos", visualizacoes],
    ["Pedidos (visita, proposta, contato)", pedidos.length],
    ["Visitas agendadas", visitas],
    ["Propostas", propostas],
    ["Negócios fechados", ganhos],
  ];
  return etapas.map(([etapa, quantidade]) => {
    return {
      etapa,
      quantidade,
      taxa: null,
    };
  });
}

export interface EtapaProcesso {
  chave: string;
  nome: string;
  quem: "agente" | "pessoa" | "sistema";
  responsavel: string;
  quantidade: number;
  atrasados: number;
  prazo: string;
}

export interface Processo {
  chave: string;
  nome: string;
  resumo: string;
  etapas: EtapaProcesso[];
  /** Etapa com mais pedidos atrasados (ou null quando está tudo em dia). */
  gargalo: string | null;
}

const HORA = 3_600_000;

/** Monta os processos a partir dos pedidos reais. Prazo vencido = pedido parado na etapa além do combinado. */
export function processosImobiliaria(leads: Lead[], agora: Date): Processo[] {
  const parado = (l: Lead, horas: number) => agora.getTime() - l.atualizadoEm.getTime() > horas * HORA;
  const montar = (
    chave: string,
    nome: string,
    lista: Lead[],
    etapas: Array<Omit<EtapaProcesso, "quantidade" | "atrasados"> & { status: StatusLead[]; horas: number }>,
  ): Processo => {
    const prontas = etapas.map(({ status, horas, ...e }) => {
      const nela = lista.filter((l) => status.includes(l.status));
      return { ...e, quantidade: nela.length, atrasados: nela.filter((l) => parado(l, horas)).length };
    });
    const pior = [...prontas].sort((a, b) => b.atrasados - a.atrasados)[0];
    const abertos = lista.filter((l) => l.status !== "ganho" && l.status !== "perdido").length;
    const ganhos = lista.filter((l) => l.status === "ganho").length;
    return {
      chave,
      nome,
      resumo: `${abertos} em andamento · ${ganhos} concluídos`,
      etapas: prontas,
      gargalo: pior && pior.atrasados > 0 ? pior.chave : null,
    };
  };
  const venda = leads.filter((l) => ["interesse", "visita", "proposta", "contato", "simulacao"].includes(l.tipo));
  return [
    montar("venda", "Venda e locação pelo site", venda, [
      {
        chave: "novo",
        nome: "Pedido recebido",
        quem: "agente",
        responsavel: "Atendente do site",
        status: ["novo"],
        horas: 2,
        prazo: "responder em 2 h",
      },
      {
        chave: "atendimento",
        nome: "Em atendimento",
        quem: "pessoa",
        responsavel: "Corretor",
        status: ["em_atendimento"],
        horas: 72,
        prazo: "marcar visita em 3 dias",
      },
      {
        chave: "visita",
        nome: "Visita agendada",
        quem: "pessoa",
        responsavel: "Corretor",
        status: ["visita_agendada"],
        horas: 168,
        prazo: "retorno em 7 dias",
      },
      {
        chave: "proposta",
        nome: "Proposta",
        quem: "pessoa",
        responsavel: "Proprietário e jurídico",
        status: ["proposta"],
        horas: 120,
        prazo: "resposta em 5 dias",
      },
      {
        chave: "ganho",
        nome: "Negócio fechado",
        quem: "sistema",
        responsavel: "Contrato e assinatura",
        status: ["ganho"],
        horas: Infinity,
        prazo: "—",
      },
    ]),
    montar(
      "encomenda",
      "Imóvel sob encomenda",
      leads.filter((l) => l.tipo === "encomenda"),
      [
        {
          chave: "novo",
          nome: "Encomenda recebida",
          quem: "agente",
          responsavel: "Corretor de encomendas",
          status: ["novo"],
          horas: 24,
          prazo: "confirmar em 1 dia",
        },
        {
          chave: "procurando",
          nome: "Procurando imóvel",
          quem: "agente",
          responsavel: "Corretor de encomendas",
          status: ["em_atendimento"],
          horas: 720,
          prazo: "achar em 30 dias",
        },
        {
          chave: "visita",
          nome: "Visita",
          quem: "pessoa",
          responsavel: "Corretor",
          status: ["visita_agendada", "proposta"],
          horas: 168,
          prazo: "retorno em 7 dias",
        },
        {
          chave: "ganho",
          nome: "Negócio fechado",
          quem: "sistema",
          responsavel: "Contrato",
          status: ["ganho"],
          horas: Infinity,
          prazo: "—",
        },
      ],
    ),
    montar(
      "captacao",
      "Captação (quem quer anunciar)",
      leads.filter((l) => l.tipo === "anunciar"),
      [
        {
          chave: "novo",
          nome: "Pedido para anunciar",
          quem: "agente",
          responsavel: "Atendente do site",
          status: ["novo"],
          horas: 24,
          prazo: "ligar em 1 dia",
        },
        {
          chave: "avaliacao",
          nome: "Avaliação do imóvel",
          quem: "pessoa",
          responsavel: "Corretor",
          status: ["em_atendimento", "visita_agendada"],
          horas: 168,
          prazo: "avaliar em 7 dias",
        },
        {
          chave: "contrato",
          nome: "Autorização de venda",
          quem: "pessoa",
          responsavel: "Proprietário",
          status: ["proposta"],
          horas: 168,
          prazo: "assinar em 7 dias",
        },
        {
          chave: "ganho",
          nome: "Imóvel publicado",
          quem: "agente",
          responsavel: "Redator de anúncios",
          status: ["ganho"],
          horas: Infinity,
          prazo: "—",
        },
      ],
    ),
  ];
}

export interface SituacaoPortais {
  noFeed: number;
  foraDoFeed: { codigo: string; titulo: string; motivo: string }[];
  comAvisos: number;
}

/** Quem vai para ZAP, Viva Real e OLX: os visíveis que passam na validação de publicação. */
export function situacaoPortais(imoveis: Imovel[]): SituacaoPortais {
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
  const foraDoFeed: SituacaoPortais["foraDoFeed"] = [];
  let comAvisos = 0;
  let noFeed = 0;
  for (const i of visiveis) {
    const v = validarPublicacao(i);
    if (!v.ok) foraDoFeed.push({ codigo: i.codigo, titulo: i.titulo, motivo: v.erros.join(" ") });
    else {
      noFeed++;
      // A localização no mapa é opcional para os portais; conta só o que eles cobram.
      if (v.avisos.some((a) => !a.includes("localização"))) comAvisos++;
    }
  }
  return { noFeed, foraDoFeed, comAvisos };
}

/** Imóveis visíveis que atendem a uma encomenda e entraram depois dela (ou que ainda não foram oferecidos). */
export function compativeisComEncomenda(encomenda: Lead, imoveis: Imovel[]): Imovel[] {
  if (!encomenda.encomenda) return [];
  return imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status))
    .filter((i) => atendeFiltros(i, encomenda.encomenda!))
    .sort((a, b) => (b.publicadoEm?.getTime() ?? 0) - (a.publicadoEm?.getTime() ?? 0));
}
