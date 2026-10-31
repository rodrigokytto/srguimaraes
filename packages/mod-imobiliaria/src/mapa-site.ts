import { chaveBairro, referenciaBairroTga } from "./geografia-tga.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { normalizarTexto } from "./regras.ts";
import { type Finalidade, type Imovel, type Lead, STATUS_VISIVEIS, type TipoImovel } from "./tipos.ts";

interface Entrada {
  tenantId: string;
  empresaId: string;
  agora: Date;
  dias: number;
  imoveis: Imovel[];
  buscas: RegistroBusca[];
  leads: Lead[] | null;
  finalidade?: Finalidade;
  tipo?: TipoImovel;
}
export interface RegiaoMapaSite {
  chave: string;
  bairro: string;
  centro: [number, number] | null;
  fonteCentro: string | null;
  fonteCentroUrl: string | null;
  codigoBairroIbge: string | null;
  ofertas: number;
  buscas: number;
  semResultado: number;
  pedidos: number | null;
  imoveis: { id: string; codigo: string; titulo: string }[];
  criterios: {
    finalidade: string | null;
    tipos: string[];
    precoMin: number | null;
    precoMax: number | null;
    buscas: number;
  }[];
}
const cidadeTga = (cidade: string) => normalizarTexto(cidade) === "tangara da serra";

/** Demanda por bairro do imóvel, nunca a localização de quem acessa. Sem geocodificação ou PII. */
export function mapaTerritorialSite(e: Entrada) {
  const desde = new Date(e.agora.getTime() - e.dias * 86400000);
  const escopo = (x: { tenantId: string; empresaId: string }) =>
    x.tenantId === e.tenantId && x.empresaId === e.empresaId;
  const periodo = (d: Date) => d >= desde && d <= e.agora;
  const regioes = new Map<string, RegiaoMapaSite>();
  const coordenadas = new Map<string, [number, number][]>();
  const regiao = (nome: string) => {
    const chave = chaveBairro(nome);
    let r = regioes.get(chave);
    if (!r) {
      r = {
        chave,
        bairro: nome.trim(),
        centro: null,
        fonteCentro: null,
        fonteCentroUrl: null,
        codigoBairroIbge: null,
        ofertas: 0,
        buscas: 0,
        semResultado: 0,
        pedidos: e.leads === null ? null : 0,
        imoveis: [],
        criterios: [],
      };
      regioes.set(chave, r);
    }
    return r;
  };
  const acervo = e.imoveis.filter((i) => escopo(i) && cidadeTga(i.cidade) && i.uf.toUpperCase() === "MT");
  // Referência espacial do próprio bairro, inclusive quando o filtro deixa a oferta em zero.
  for (const i of acervo) {
    if (!i.bairro.trim()) continue;
    const lat = i.latitude,
      lon = i.longitude;
    if (
      lat === undefined ||
      lon === undefined ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -15 ||
      lat > -14 ||
      lon < -59.2 ||
      lon > -57
    )
      continue;
    const chave = chaveBairro(i.bairro);
    coordenadas.set(chave, [...(coordenadas.get(chave) ?? []), [lat, lon]]);
  }
  const atende = (i: Imovel) =>
    (!e.finalidade || i.finalidades.includes(e.finalidade)) && (!e.tipo || i.tipo === e.tipo);
  const filtrados = acervo.filter(atende);
  let ofertasSemReferencia = 0;
  for (const i of filtrados.filter((i) => STATUS_VISIVEIS.includes(i.status))) {
    const r = regiao(i.bairro || "Sem bairro informado");
    r.ofertas++;
    if (!coordenadas.has(r.chave)) ofertasSemReferencia++;
    if (r.imoveis.length < 12) r.imoveis.push({ id: i.id, codigo: i.codigo, titulo: i.titulo });
  }
  let buscasSemRegiao = 0,
    buscasLocalizadasPorBairro = 0;
  const vistas = new Set<string>();
  for (const b of e.buscas) {
    if (!escopo(b) || !periodo(b.criadoEm) || vistas.has(b.id)) continue;
    vistas.add(b.id);
    const f = b.filtros;
    if (e.finalidade && f.finalidade && f.finalidade !== e.finalidade) continue;
    if (e.tipo && f.tipos?.length && !f.tipos.includes(e.tipo)) continue;
    if (f.cidade && !cidadeTga(f.cidade)) continue;
    const bairros = [...new Map((f.bairros ?? []).filter((n) => n.trim()).map((n) => [chaveBairro(n), n])).values()];
    // Não atribui buscas amplas a todos os tipos/finalidades ou a uma cidade presumida.
    if (!f.cidade || !bairros.length || (e.finalidade && !f.finalidade) || (e.tipo && !f.tipos?.length)) {
      buscasSemRegiao++;
      continue;
    }
    buscasLocalizadasPorBairro++;
    for (const bairro of bairros) {
      const r = regiao(bairro);
      r.buscas++;
      const criterio = {
        finalidade: f.finalidade ?? null,
        tipos: [...(f.tipos ?? [])].sort(),
        precoMin: f.precoMin ?? null,
        precoMax: f.precoMax ?? null,
      };
      const existente = r.criterios.find(
        (c) =>
          c.finalidade === criterio.finalidade &&
          JSON.stringify(c.tipos) === JSON.stringify(criterio.tipos) &&
          c.precoMin === criterio.precoMin &&
          c.precoMax === criterio.precoMax,
      );
      if (existente) existente.buscas++;
      else r.criterios.push({ ...criterio, buscas: 1 });
      if (b.total === 0) r.semResultado++;
    }
  }
  let pedidosSemRegiao = 0;
  const porId = new Map(filtrados.map((i) => [i.id, i]));
  const pedidosVistos = new Set<string>();
  for (const l of e.leads ?? []) {
    if (!escopo(l) || !periodo(l.criadoEm) || pedidosVistos.has(l.id)) continue;
    pedidosVistos.add(l.id);
    const i = l.imovelId ? porId.get(l.imovelId) : undefined;
    if (!i) {
      pedidosSemRegiao++;
      continue;
    }
    const r = regiao(i.bairro || "Sem bairro informado");
    r.pedidos = (r.pedidos ?? 0) + 1;
  }
  for (const r of regioes.values()) {
    r.criterios = r.criterios.sort((a, b) => b.buscas - a.buscas).slice(0, 8);
    const pontos = coordenadas.get(r.chave);
    const referencia = referenciaBairroTga(r.bairro);
    r.codigoBairroIbge = referencia?.codigoIbge ?? null;
    if (pontos?.length) {
      r.fonteCentro = "Coordenadas aproximadas do acervo";
      r.centro = [0, 1].map(
        (n) => Math.round((pontos.reduce((a, p) => a + p[n]!, 0) / pontos.length) * 1000) / 1000,
      ) as [number, number];
    } else if (referencia) {
      r.centro = [...referencia.centro];
      r.fonteCentro = referencia.fonte;
      r.fonteCentroUrl = referencia.url;
    }
  }
  const lista = [...regioes.values()].sort(
    (a, b) => b.buscas - a.buscas || b.ofertas - a.ofertas || a.bairro.localeCompare(b.bairro, "pt-BR"),
  );
  ofertasSemReferencia = lista.filter((r) => !r.centro).reduce((a, r) => a + r.ofertas, 0);
  return {
    cidade: "Tangará da Serra",
    uf: "MT",
    dias: e.dias,
    desde: desde.toISOString(),
    ate: e.agora.toISOString(),
    regioes: lista,
    bairrosComCentro: lista.filter((r) => r.centro).length,
    bairrosSemCentro: lista.filter((r) => !r.centro).length,
    ofertasSemReferencia,
    buscasSemRegiao,
    buscasLocalizadasPorBairro,
    pedidosSemRegiao,
    pedidosDisponiveis: e.leads !== null,
    origemVisitantesDisponivel: false as const,
    referencia:
      "Referências aproximadas do acervo ou de bairros IBGE/Censo 2022 e OpenStreetMap. Não representam localização de visitantes nem endereço exato de imóveis.",
  };
}
