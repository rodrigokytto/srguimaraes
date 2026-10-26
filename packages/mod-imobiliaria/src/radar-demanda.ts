import { createHash } from "node:crypto";
import type { RegistroBusca } from "./inteligencia.ts";
import { atendeFiltros, normalizarTexto } from "./regras.ts";
import { type FiltrosBusca, type Imovel, type Lead, type SiteImobiliaria, TIPOS_IMOVEL } from "./tipos.ts";

const DIA = 86400000;
export const CIDADES_RADAR = [
  "Tangará da Serra",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Campo Novo do Parecis",
  "Sapezal",
  "Diamantino",
  "Arenápolis",
] as const;
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const digest = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);
/** Somente critérios estruturados; texto livre não é reinterpretado nem transferido ao grafo. */
function criterios(f: FiltrosBusca, padrao: string): FiltrosBusca | null {
  if (f.texto?.trim()) return null;
  const lista = (a: string[] | undefined) => (a?.length ? [...new Set(a.map(normalizarTexto))].sort() : undefined);
  const base = {
    finalidade: f.finalidade,
    tipos: f.tipos?.length ? [...new Set(f.tipos)].sort() : undefined,
    bairros: lista(f.bairros),
    cidade: f.cidade?.trim() || padrao,
    precoMin: f.precoMin,
    precoMax: f.precoMax,
    quartosMin: f.quartosMin,
    suitesMin: f.suitesMin,
    vagasMin: f.vagasMin,
    areaMin: f.areaMin,
    aceitaFinanciamento: f.aceitaFinanciamento,
    mcmv: f.mcmv,
    caracteristicas: lista(f.caracteristicas),
  };
  const municipio = CIDADES_RADAR.find((c) => normalizarTexto(c) === normalizarTexto(base.cidade));
  if (!municipio) return null;
  base.cidade = municipio;
  if (!Object.entries(base).some(([k, v]) => k !== "cidade" && v !== undefined && v !== false)) return null;
  return Object.fromEntries(Object.entries(base).filter(([, v]) => v !== undefined)) as FiltrosBusca;
}
function rotulo(f: FiltrosBusca) {
  return [
    f.tipos?.map((t) => TIPOS_IMOVEL[t].nome).join(" / ") || "Imóvel",
    f.finalidade === "venda" ? "à venda" : f.finalidade === "aluguel" ? "para locação" : "finalidade a confirmar",
    f.bairros?.length ? f.bairros.join(" / ") : "bairro a confirmar",
    f.precoMax !== undefined ? `até ${reais(f.precoMax)}` : "orçamento a confirmar",
    f.quartosMin ? `${f.quartosMin}+ quartos` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
export type NoDemanda = {
  id: string;
  tipo: string;
  rotulo: string;
  detalhe: string;
  peso: number;
  alerta: boolean;
  link: string | null;
};
/** Projeção sem efeito externo. Números de busca são eventos, nunca estimativa de pessoas. */
export function radarDemanda(e: {
  site: SiteImobiliaria;
  agora: Date;
  dias: number;
  buscas: RegistroBusca[];
  leads: Lead[];
  imoveis: Imovel[];
  cidade?: string;
}) {
  const atual = +e.agora - e.dias * DIA,
    anterior = atual - e.dias * DIA;
  const doEscopo = (x: { tenantId: string; empresaId: string }) =>
    x.tenantId === e.site.tenantId && x.empresaId === e.site.empresaId;
  const cidadeIgual = (a: string, b: string) => normalizarTexto(a) === normalizarTexto(b);
  const grupos = new Map<
    string,
    {
      id: string;
      filtros: FiltrosBusca;
      buscas: number;
      buscasAnteriores: number;
      encomendasAbertas: number;
      ultimaEm: Date;
      dias: Set<string>;
    }
  >();
  let semCriterios = 0;
  function grupo(f: FiltrosBusca, quando: Date) {
    const chave = JSON.stringify(f);
    let g = grupos.get(chave);
    if (!g) {
      g = {
        id: `demanda:${digest(chave)}`,
        filtros: f,
        buscas: 0,
        buscasAnteriores: 0,
        encomendasAbertas: 0,
        ultimaEm: quando,
        dias: new Set(),
      };
      grupos.set(chave, g);
    }
    if (quando > g.ultimaEm) g.ultimaEm = quando;
    return g;
  }
  const vistos = new Set<string>();
  for (const b of e.buscas) {
    const t = +b.criadoEm;
    if (!doEscopo(b) || !Number.isFinite(t) || t < anterior || t > +e.agora || vistos.has(b.id)) continue;
    vistos.add(b.id);
    const f = criterios(b.filtros, e.site.contatos.cidade);
    if (!f) {
      if (t >= atual) semCriterios++;
      continue;
    }
    if (e.cidade && !cidadeIgual(f.cidade!, e.cidade)) continue;
    const g = grupo(f, b.criadoEm);
    if (t >= atual) {
      g.buscas++;
      g.dias.add(b.criadoEm.toISOString().slice(0, 10));
    } else g.buscasAnteriores++;
  }
  const pedidosVistos = new Set<string>();
  for (const l of e.leads) {
    const t = +l.criadoEm;
    if (
      !doEscopo(l) ||
      !Number.isFinite(t) ||
      t < atual ||
      t > +e.agora ||
      pedidosVistos.has(l.id) ||
      l.tipo !== "encomenda" ||
      ["ganho", "perdido"].includes(l.status) ||
      !l.encomenda
    )
      continue;
    pedidosVistos.add(l.id);
    const f = criterios(l.encomenda, e.site.contatos.cidade);
    if (!f) {
      semCriterios++;
      continue;
    }
    if (e.cidade && !cidadeIgual(f.cidade!, e.cidade)) continue;
    const g = grupo(f, l.criadoEm);
    g.encomendasAbertas++;
    g.dias.add(l.criadoEm.toISOString().slice(0, 10));
  }
  const disponiveis = e.imoveis.filter((i) => doEscopo(i) && i.status === "publicado");
  const segmentos = [...grupos.values()]
    .map((g) => {
      const oferta = disponiveis.filter((i) => atendeFiltros(i, g.filtros));
      const ativo = g.buscas + g.encomendasAbertas > 0;
      const componentes = [
        { regra: "Encomendas abertas no período", pontos: Math.min(30, g.encomendasAbertas * 10) },
        { regra: "Eventos de busca no período", pontos: Math.min(20, g.buscas * 2) },
        {
          regra: "Lacuna de oferta publicada",
          pontos: ativo ? (oferta.length === 0 ? 25 : oferta.length < 3 ? 15 : 0) : 0,
        },
        {
          regra: "Mais eventos que no período anterior",
          pontos: g.buscasAnteriores > 0 && g.buscas > g.buscasAnteriores ? 10 : 0,
        },
        { regra: "Sinal atual nos últimos sete dias", pontos: ativo && +g.ultimaEm >= +e.agora - 7 * DIA ? 15 : 0 },
      ];
      const pontuacao = componentes.reduce((s, c) => s + c.pontos, 0);
      return {
        id: g.id,
        rotulo: rotulo(g.filtros),
        cidade: g.filtros.cidade!,
        filtros: g.filtros,
        buscas: g.buscas,
        buscasAnteriores: g.buscasAnteriores,
        encomendasAbertas: g.encomendasAbertas,
        variacaoPct: g.buscasAnteriores
          ? Math.round(((g.buscas - g.buscasAnteriores) / g.buscasAnteriores) * 100)
          : null,
        diasComSinal: g.dias.size,
        ultimaEm: g.ultimaEm,
        oferta: oferta.length,
        imoveis: oferta.slice(0, 8).map((i) => ({ id: i.id, codigo: i.codigo, cidade: i.cidade })),
        pontuacao,
        componentes,
        evidencias: [
          `${g.buscas} eventos de busca; ${g.encomendasAbertas} pedidos de encomenda abertos no período.`,
          `${oferta.length} imóveis publicados atendem a todos os critérios estruturados. Reservados não compõem a oferta livre.`,
          `${g.buscasAnteriores} eventos na janela anterior de mesma duração.`,
        ],
        cobertura:
          g.encomendasAbertas > 0 && g.buscas > 0 && g.dias.size >= 3
            ? "Duas origens com recorrência temporal"
            : "Amostra limitada; validar com a equipe",
        proximaAcao: !ativo
          ? "Sem sinal atual: acompanhar"
          : oferta.length === 0
            ? "Captar imóvel compatível e validar a necessidade antes de estudar construção"
            : g.encomendasAbertas > 0
              ? "Revisar encomendas e opções compatíveis no atendimento autorizado"
              : "Conferir o perfil procurado e a qualidade dos anúncios",
        limite:
          "Buscas e pedidos não representam compradores únicos, capacidade financeira ou vendas. Estudo de produto depende de validação comercial e técnica.",
      };
    })
    .sort((a, b) => b.pontuacao - a.pontuacao || b.buscas - a.buscas || a.id.localeCompare(b.id));
  const nos = new Map<string, NoDemanda>();
  const arestas: { de: string; para: string; tipo: string }[] = [];
  const add = (n: NoDemanda) => nos.set(n.id, n);
  const mostrados = segmentos.slice(0, 30);
  for (const s of mostrados) {
    const c = `cidade:${normalizarTexto(s.cidade)}`;
    add({
      id: c,
      tipo: "cidade",
      rotulo: s.cidade,
      detalhe: "Município informado nos critérios ou cidade padrão do site.",
      peso: 7,
      alerta: false,
      link: null,
    });
    add({
      id: s.id,
      tipo: "demanda",
      rotulo: s.rotulo,
      detalhe: s.evidencias.join(" ") + " " + s.limite,
      peso: 3 + s.pontuacao / 20,
      alerta: s.oferta === 0 && s.pontuacao > 0,
      link: "/plataforma/demanda",
    });
    arestas.push({ de: s.id, para: c, tipo: "procura no município" });
    for (const i of s.imoveis) {
      const id = `imovel:${i.id}`;
      add({
        id,
        tipo: "imovel",
        rotulo: i.codigo,
        detalhe: "Oferta publicada compatível com todos os critérios; não é recomendação financeira.",
        peso: 3,
        alerta: false,
        link: `/plataforma/imoveis/${i.id}`,
      });
      arestas.push({ de: s.id, para: id, tipo: "compatível com a oferta publicada" });
    }
  }
  return {
    calculadoEm: e.agora,
    janela: { desde: new Date(atual), ate: e.agora, anteriorDesde: new Date(anterior), dias: e.dias },
    segmentos: segmentos.slice(0, 100),
    totalSegmentos: segmentos.length,
    cobertura: {
      semCriterios,
      limiteSegmentos: 100,
      segmentosNoGrafo: mostrados.length,
      identidadeVisitante: "Não coletada: não é possível deduplicar pessoas entre buscas.",
      metodo:
        "Critérios estruturados iguais; listas ordenadas; IDs de evento repetidos eliminados. Cidade ausente usa o município configurado no site. Texto livre não é interpretado.",
    },
    grafo: { nos: [...nos.values()], arestas },
  };
}
