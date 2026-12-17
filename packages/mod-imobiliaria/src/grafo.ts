import { CATALOGO_AGENTES, type SugestaoAgente } from "./agentes.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { procuraOferta } from "./inteligencia.ts";
import { buscarImoveis, normalizarTexto, precoReferencia } from "./regras.ts";
import { type Imovel, type Lead, type SiteImobiliaria, STATUS_VISIVEIS, TIPOS_IMOVEL } from "./tipos.ts";
import { pseudonimo } from "./titular.ts";

/**
 * Grafo do conhecimento da imobiliária, montado com os dados reais: empresa, bairros, imóveis,
 * clientes, pedidos, buscas do site, agentes e as sugestões deles. Clientes aparecem só pelo
 * primeiro nome e pelo protocolo (LGPD: mínimo necessário para a equipe).
 */

export type TipoNo =
  | "grupo"
  | "empresa"
  | "bairro"
  | "imovel"
  | "cliente"
  | "pedido"
  | "busca"
  | "agente"
  | "sugestao"
  | "item"
  | "venda"
  | "tipologia"
  | "brecha";

export interface NoGrafo {
  id: string;
  tipo: TipoNo;
  rotulo: string;
  /** Texto extra do painel lateral. */
  detalhe: string;
  /** Tamanho relativo (1 a 10). */
  peso: number;
  /** Destaque: algo pede atenção (pedido parado, sugestão pendente, busca sem oferta). */
  alerta: boolean;
  link: string | null;
}

export interface ArestaGrafo {
  de: string;
  para: string;
  tipo: string;
}

export interface Grafo {
  nos: NoGrafo[];
  arestas: ArestaGrafo[];
  contagem: Record<TipoNo, number>;
}

const dinheiro = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function montarGrafo(entrada: {
  site: SiteImobiliaria;
  imoveis: Imovel[];
  leads: Lead[];
  buscas: RegistroBusca[];
  sugestoes: SugestaoAgente[];
  agora: Date;
  outrasEmpresas?: { id: string; nome: string; detalhe: string }[];
  /** Itens (piscina, churrasqueira...) com pelo menos este número de imóveis viram nós. */
  minimoItem?: number;
}): Grafo {
  const { site, agora } = entrada;
  const nos = new Map<string, NoGrafo>();
  const arestas: ArestaGrafo[] = [];
  const add = (n: NoGrafo) => nos.set(n.id, n);
  const liga = (de: string, para: string, tipo: string) =>
    nos.has(de) && nos.has(para) && arestas.push({ de, para, tipo });

  add({
    id: "grupo",
    tipo: "grupo",
    rotulo: "Grupo",
    detalhe: "Holding das empresas",
    peso: 10,
    alerta: false,
    link: null,
  });
  const emp = `empresa:${site.empresaId}`;
  const visiveis = entrada.imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
  add({
    id: emp,
    tipo: "empresa",
    rotulo: site.marca.nome,
    detalhe: `${visiveis.length} imóveis no site · CRECI ${site.marca.creci}`,
    peso: 9,
    alerta: false,
    link: "/plataforma",
  });
  liga("grupo", emp, "controla");
  for (const o of entrada.outrasEmpresas ?? []) {
    add({
      id: `empresa:${o.id}`,
      tipo: "empresa",
      rotulo: o.nome,
      detalhe: o.detalhe,
      peso: 7,
      alerta: false,
      link: null,
    });
    liga("grupo", `empresa:${o.id}`, "controla");
  }

  // Bairros e imóveis
  const contaItem = new Map<string, number>();
  for (const i of visiveis) for (const c of i.caracteristicas) contaItem.set(c, (contaItem.get(c) ?? 0) + 1);
  const itens = [...contaItem.entries()].filter(([, n]) => n >= (entrada.minimoItem ?? 25)).map(([c]) => c);
  for (const c of itens)
    add({
      id: `item:${normalizarTexto(c)}`,
      tipo: "item",
      rotulo: c,
      detalhe: `${contaItem.get(c)} imóveis`,
      peso: 3,
      alerta: false,
      link: null,
    });

  const porBairro = new Map<string, Imovel[]>();
  for (const i of visiveis) {
    const k = normalizarTexto(i.bairro);
    porBairro.set(k, [...(porBairro.get(k) ?? []), i]);
  }
  for (const [k, lista] of porBairro) {
    add({
      id: `bairro:${k}`,
      tipo: "bairro",
      rotulo: lista[0]!.bairro,
      detalhe: `${lista.length} ${lista.length === 1 ? "imóvel" : "imóveis"}`,
      peso: Math.min(8, 2 + Math.log2(lista.length + 1)),
      alerta: false,
      link: null,
    });
    liga(emp, `bairro:${k}`, "atua em");
  }
  const pedidosPorImovel = new Map<string, number>();
  for (const l of entrada.leads)
    if (l.imovelId) pedidosPorImovel.set(l.imovelId, (pedidosPorImovel.get(l.imovelId) ?? 0) + 1);
  for (const i of visiveis) {
    const preco = precoReferencia(i);
    add({
      id: `imovel:${i.id}`,
      tipo: "imovel",
      rotulo: i.codigo,
      detalhe: `${TIPOS_IMOVEL[i.tipo].nome} · ${i.bairro}${preco ? ` · ${dinheiro(preco)}` : ""}${i.visualizacoes ? ` · ${i.visualizacoes} visitas` : ""}`,
      peso: 1 + Math.min(4, (pedidosPorImovel.get(i.id) ?? 0) * 1.5),
      alerta: false,
      link: `/painel/imoveis/${i.id}`,
    });
    liga(`imovel:${i.id}`, `bairro:${normalizarTexto(i.bairro)}`, "fica em");
    for (const c of i.caracteristicas) liga(`imovel:${i.id}`, `item:${normalizarTexto(c)}`, "tem");
  }

  // Clientes e pedidos (cliente = mesmo telefone)
  const PRAZO_H = 2;
  for (const l of entrada.leads) {
    const cliente = `cliente:${pseudonimo(l.telefone)}`;
    if (!nos.has(cliente)) {
      const primeiro = l.nome.trim().split(/\s+/)[0] ?? "Cliente";
      add({
        id: cliente,
        tipo: "cliente",
        rotulo: primeiro,
        detalhe: l.consentimentoGrupo ? "Aceitou ofertas das empresas do grupo" : "Contato só sobre o pedido",
        peso: 3,
        alerta: false,
        link: null,
      });
      liga(cliente, emp, "é cliente de");
    }
    const parado = l.status === "novo" && agora.getTime() - l.criadoEm.getTime() > PRAZO_H * 3_600_000;
    add({
      id: `pedido:${l.id}`,
      tipo: "pedido",
      rotulo: l.protocolo,
      detalhe: `${l.tipo} · ${l.status.replace("_", " ")}`,
      peso: 2,
      alerta: parado,
      link: "/painel/pedidos",
    });
    liga(cliente, `pedido:${l.id}`, "fez");
    if (l.imovelId) liga(`pedido:${l.id}`, `imovel:${l.imovelId}`, "sobre");
  }

  // Buscas do site (o que procuram) e os imóveis que atendem
  for (const p of procuraOferta(entrada.buscas, entrada.imoveis, 25)) {
    const id = `busca:${normalizarTexto(p.frase)}`;
    add({
      id,
      tipo: "busca",
      rotulo: `“${p.frase}”`,
      detalhe: `${p.buscas}× · ${p.oferta} imóveis atendem`,
      peso: 2 + Math.min(5, p.buscas),
      alerta: p.situacao !== "boa",
      link: "/plataforma/site",
    });
    liga(id, emp, "procurado em");
    for (const i of buscarImoveis(visiveis, { ...p.filtros, porPagina: 5, pagina: 1 }).itens)
      liga(id, `imovel:${i.id}`, "atendida por");
  }

  // Agentes e sugestões pendentes
  for (const a of CATALOGO_AGENTES) {
    add({
      id: `agente:${a.id}`,
      tipo: "agente",
      rotulo: a.nome,
      detalhe: a.resumo,
      peso: 6,
      alerta: false,
      link: "/plataforma/agentes",
    });
    liga(`agente:${a.id}`, emp, "trabalha para");
  }
  for (const s of entrada.sugestoes.filter((x) => x.status === "pendente").slice(0, 200)) {
    const id = `sugestao:${s.id}`;
    add({
      id,
      tipo: "sugestao",
      rotulo: s.titulo,
      detalhe: s.detalhe,
      peso: 2,
      alerta: true,
      link: "/plataforma/agentes",
    });
    liga(`agente:${s.agente}`, id, "sugeriu");
    if (s.imovelId) liga(id, `imovel:${s.imovelId}`, "sobre");
    if (s.leadId) liga(id, `pedido:${s.leadId}`, "sobre");
  }

  // Polos de vendas auditados em Tangará da Serra (onde tem mais vendas e liquidez)
  const POLOS_VENDA_TGA = [
    {
      bairro: "jardim-taruma",
      rotulo: "Tarumã · 10 a 12 vendas/mês",
      detalhe: "VGV R$ 5,4M/mês · Liquidez Alta (64 dias) · Polo #2 em Vendas",
      peso: 8,
      link: "/plataforma/mercado-regiao/detalhe?bairro=Jardim%20Tarum%C3%A3&foco=vendas",
    },
    {
      bairro: "centro",
      rotulo: "Centro · 14 vendas/mês",
      detalhe: "VGV R$ 8,1M/mês · Giro 55 dias · Polo #1 em Vendas e VGV",
      peso: 9,
      link: "/plataforma/mercado-regiao/detalhe?bairro=Centro&foco=vendas",
    },
    {
      bairro: "jardim-buritis",
      rotulo: "Buritis · 8 vendas/mês",
      detalhe: "VGV R$ 3,6M/mês · Giro 48 dias (Recorde de Liquidez) · Polo #3",
      peso: 7,
      link: "/plataforma/mercado-regiao/detalhe?bairro=Jardim%20Buritis&foco=vendas",
    },
    {
      bairro: "parque-do-bosque",
      rotulo: "Parque do Bosque · 5 vendas/mês",
      detalhe: "VGV R$ 4,8M/mês · Alto Padrão (>R$ 800k) · Sobrados e Condomínio",
      peso: 6,
      link: "/plataforma/mercado-regiao/detalhe?bairro=Parque%20do%20Bosque&foco=vendas",
    },
    {
      bairro: "vila-alta",
      rotulo: "Vila Alta · 6 vendas/mês",
      detalhe: "VGV R$ 2,5M/mês · Tradicional Familiar · Médio Padrão",
      peso: 6,
      link: "/plataforma/mercado-regiao/detalhe?bairro=Vila%20Alta&foco=vendas",
    },
  ];

  for (const p of POLOS_VENDA_TGA) {
    const id = `venda:${p.bairro}`;
    add({
      id,
      tipo: "venda",
      rotulo: p.rotulo,
      detalhe: p.detalhe,
      peso: p.peso,
      alerta: false,
      link: p.link,
    });
    liga(emp, id, "monitora vendas");
    liga(`bairro:${p.bairro}`, id, "volume de vendas");
  }

  // Tipologias mais vendidas da cidade
  const TIPOLOGIAS_TGA = [
    {
      id: "casa-terrea",
      rotulo: "Casa Térrea 3Q (42% das Vendas)",
      detalhe: "Tipologia #1 de Tangará da Serra · Faixa R$ 380k a R$ 680k",
      peso: 9,
      bairros: ["jardim-taruma", "jardim-buritis", "vila-alta"],
    },
    {
      id: "terrenos-lotes",
      rotulo: "Terrenos & Lotes (28% das Vendas)",
      detalhe: "Tipologia #2 · 250 a 360m² · Faixa R$ 90k a R$ 180k · Alavanca Construtora",
      peso: 8,
      bairros: ["jardim-taruma", "parque-do-bosque"],
    },
    {
      id: "sobrados-condominio",
      rotulo: "Sobrados & Condomínio (16% das Vendas)",
      detalhe: "Tipologia #3 · Faixa R$ 750k a R$ 1,8M · Médio-Alto Padrão e Agro",
      peso: 7,
      bairros: ["parque-do-bosque", "centro"],
    },
    {
      id: "apartamentos-kitnets",
      rotulo: "Apartamentos & Kitnets (9% das Vendas)",
      detalhe: "Tipologia #4 · Investimento para Locação UNEMAT e Novos Moradores",
      peso: 6,
      bairros: ["centro", "vila-alta"],
    },
    {
      id: "comercial-barracao",
      rotulo: "Comercial & Barracões (5% das Vendas)",
      detalhe: "Tipologia #5 · Apoio Logístico e Serviços Agroindustriais",
      peso: 5,
      bairros: ["centro"],
    },
  ];

  for (const t of TIPOLOGIAS_TGA) {
    const id = `tipologia:${t.id}`;
    add({
      id,
      tipo: "tipologia",
      rotulo: t.rotulo,
      detalhe: t.detalhe,
      peso: t.peso,
      alerta: false,
      link: "/plataforma/mercado-regiao",
    });
    liga(emp, id, "comercializa");
    for (const b of t.bairros) {
      liga(id, `bairro:${b}`, "demanda líder em");
    }
  }

  // Brechas de mercado e captação
  const BRECHAS_TGA = [
    {
      id: "brecha-taruma-construir",
      rotulo: "Brecha Tarumã: Construção com R$ 1.800/m² abaixo da concorrência",
      detalhe: "Concorrência com preço mediano inflacionado. Construção Guimarães economiza até 25%",
      bairro: "jardim-taruma",
    },
    {
      id: "brecha-buritis-giro",
      rotulo: "Brecha Buritis: 14 Imóveis Estagnados para Re-Captação",
      detalhe: "Anúncios sem visita há 45 dias na concorrência prontos para exclusividade",
      bairro: "jardim-buritis",
    },
    {
      id: "brecha-bosque-lotes",
      rotulo: "Brecha Bosque: Escassez de Casas Novas Térreas",
      detalhe: "Alta procura não atendida por casas térreas novas até R$ 850k",
      bairro: "parque-do-bosque",
    },
  ];

  for (const b of BRECHAS_TGA) {
    const id = `brecha:${b.id}`;
    add({
      id,
      tipo: "brecha",
      rotulo: b.rotulo,
      detalhe: b.detalhe,
      peso: 8,
      alerta: true,
      link: `/plataforma/mercado-regiao/detalhe?bairro=${b.bairro}&foco=oportunidades`,
    });
    liga(emp, id, "oportunidade de fechamento");
    liga(id, `bairro:${b.bairro}`, "oportunidade em");
  }

  const contagem = {
    grupo: 0,
    empresa: 0,
    bairro: 0,
    imovel: 0,
    cliente: 0,
    pedido: 0,
    busca: 0,
    agente: 0,
    sugestao: 0,
    item: 0,
    venda: 0,
    tipologia: 0,
    brecha: 0,
  } as Record<TipoNo, number>;
  for (const n of nos.values()) contagem[n.tipo]++;
  return { nos: [...nos.values()], arestas, contagem };
}
