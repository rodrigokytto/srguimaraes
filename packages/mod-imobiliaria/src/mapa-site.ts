import { chaveBairro, referenciaBairroTga } from "./geografia-tga.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import { normalizarTexto } from "./regras.ts";
import { type Finalidade, type Imovel, type Lead, STATUS_VISIVEIS, TIPOS_IMOVEL, type TipoImovel } from "./tipos.ts";

export interface HistoricoVendasMapa {
  itens: { contratoId: string; imovelId: string; confirmadoEm: string; valorNegocioCentavos?: number }[];
  semVinculo: number;
}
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
  historico?: HistoricoVendasMapa | null;
  valoresVendasDisponiveis?: boolean;
  tipos?: TipoImovel[];
  inicio?: Date;
  fim?: Date;
  precoMin?: number;
  precoMax?: number;
  quartosMin?: number;
}
export interface RegiaoMapaSite {
  chave: string;
  bairro: string;
  centro: [number, number] | null;
  fonteCentro: string | null;
  fonteCentroUrl: string | null;
  codigoBairroIbge: string | null;
  contratosConfirmados: number | null;
  imoveisVendidos: number | null;
  valorConfirmadoCentavos: number | null;
  ofertas: number;
  novasPublicacoes: number;
  visualizacoesAcumuladas: number;
  precoVendaMediano: number | null;
  precoAluguelMediano: number | null;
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
  const ate = e.fim ?? e.agora;
  const desde = e.inicio ?? new Date(ate.getTime() - e.dias * 86400000);
  const anteriorDesde = new Date(desde.getTime() - (ate.getTime() - desde.getTime()));
  const comparacaoDisponivel = e.agora.getTime() - anteriorDesde.getTime() <= 180 * 86400000;
  const tipos = e.tipos?.length ? e.tipos : e.tipo ? [e.tipo] : [];
  const temPreco = e.precoMin !== undefined || e.precoMax !== undefined;
  const faixa = (n: number | undefined) =>
    n !== undefined &&
    n > 0 &&
    (e.precoMin === undefined || n >= e.precoMin) &&
    (e.precoMax === undefined || n <= e.precoMax);
  const valoresVenda = new Map<string, number[]>(),
    valoresAluguel = new Map<string, number[]>();
  const mediana = (valores: number[]) => {
    const v = valores.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
    return v.length ? (v[Math.floor((v.length - 1) / 2)]! + v[Math.floor(v.length / 2)]!) / 2 : null;
  };
  const distribuicao = new Map<
    TipoImovel,
    {
      tipo: TipoImovel;
      nome: string;
      ofertas: number;
      buscas: number;
      pedidos: number | null;
      contratosConfirmados: number | null;
    }
  >();
  const distribuido = (tipo: TipoImovel) => {
    let d = distribuicao.get(tipo);
    if (!d) {
      d = {
        tipo,
        nome: TIPOS_IMOVEL[tipo].nome,
        ofertas: 0,
        buscas: 0,
        pedidos: e.leads === null ? null : 0,
        contratosConfirmados: e.historico ? 0 : null,
      };
      distribuicao.set(tipo, d);
    }
    return d;
  };
  const escopo = (x: { tenantId: string; empresaId: string }) =>
    x.tenantId === e.tenantId && x.empresaId === e.empresaId;
  const periodo = (d: Date) => d >= desde && d <= ate;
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
        contratosConfirmados: e.historico ? 0 : null,
        imoveisVendidos: e.historico ? 0 : null,
        valorConfirmadoCentavos: e.historico && e.valoresVendasDisponiveis ? 0 : null,
        ofertas: 0,
        novasPublicacoes: 0,
        visualizacoesAcumuladas: 0,
        precoVendaMediano: null,
        precoAluguelMediano: null,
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
    (!e.finalidade || i.finalidades.includes(e.finalidade)) &&
    (!tipos.length || tipos.includes(i.tipo)) &&
    (e.quartosMin === undefined || i.quartos >= e.quartosMin) &&
    (!temPreco || (!!e.finalidade && faixa(e.finalidade === "venda" ? i.precoVenda : i.precoAluguel)));
  const filtrados = acervo.filter(atende);
  let ofertasSemReferencia = 0;
  for (const i of filtrados.filter((i) => STATUS_VISIVEIS.includes(i.status))) {
    const r = regiao(i.bairro || "Sem bairro informado");
    r.ofertas++;
    distribuido(i.tipo).ofertas++;
    r.novasPublicacoes += i.publicadoEm && periodo(i.publicadoEm) ? 1 : 0;
    r.visualizacoesAcumuladas += i.visualizacoes;
    if (i.finalidades.includes("venda") && i.precoVenda)
      valoresVenda.set(r.chave, [...(valoresVenda.get(r.chave) ?? []), i.precoVenda]);
    if (i.finalidades.includes("aluguel") && i.precoAluguel)
      valoresAluguel.set(r.chave, [...(valoresAluguel.get(r.chave) ?? []), i.precoAluguel]);
    if (!coordenadas.has(r.chave)) ofertasSemReferencia++;
    if (r.imoveis.length < 12) r.imoveis.push({ id: i.id, codigo: i.codigo, titulo: i.titulo });
  }
  let buscasSemRegiao = 0,
    buscasLocalizadasPorBairro = 0,
    buscasAnteriores = 0;
  const vistas = new Set<string>();
  for (const b of e.buscas) {
    if (!escopo(b) || b.criadoEm < anteriorDesde || b.criadoEm > ate || vistas.has(b.id)) continue;
    vistas.add(b.id);
    const f = b.filtros;
    if (e.finalidade && f.finalidade && f.finalidade !== e.finalidade) continue;
    if (tipos.length && f.tipos?.length && !f.tipos.some((t) => tipos.includes(t))) continue;
    if (e.quartosMin !== undefined && (f.quartosMin === undefined || f.quartosMin < e.quartosMin)) continue;
    // Exige faixa explícita sobreposta; busca sem preço não vira intenção nesta faixa.
    if (
      temPreco &&
      (!f.finalidade ||
        f.finalidade !== e.finalidade ||
        (f.precoMin === undefined && f.precoMax === undefined) ||
        (e.precoMin !== undefined && f.precoMax !== undefined && f.precoMax < e.precoMin) ||
        (e.precoMax !== undefined && f.precoMin !== undefined && f.precoMin > e.precoMax))
    )
      continue;
    if (f.cidade && !cidadeTga(f.cidade)) continue;
    const bairros = [...new Map((f.bairros ?? []).filter((n) => n.trim()).map((n) => [chaveBairro(n), n])).values()];
    // Não atribui buscas amplas a todos os tipos/finalidades ou a uma cidade presumida.
    if (!f.cidade || !bairros.length || (e.finalidade && !f.finalidade) || (tipos.length > 0 && !f.tipos?.length)) {
      if (periodo(b.criadoEm)) buscasSemRegiao++;
      continue;
    }
    if (!periodo(b.criadoEm)) {
      buscasAnteriores++;
      continue;
    }
    buscasLocalizadasPorBairro++;
    for (const tipo of new Set(f.tipos ?? [])) if (!tipos.length || tipos.includes(tipo)) distribuido(tipo).buscas++;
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
    const d = distribuido(i.tipo);
    d.pedidos = (d.pedidos ?? 0) + 1;
  }
  const contratos = new Set<string>(),
    vendidos = new Set<string>(),
    vendidosPorRegiao = new Map<string, Set<string>>();
  let contratosSemRegiao = 0,
    valorConfirmado = 0;
  const valoresIncompletos = new Set<string>();
  for (const c of e.historico?.itens ?? []) {
    const data = new Date(c.confirmadoEm);
    if (!Number.isFinite(data.getTime()) || !periodo(data) || contratos.has(c.contratoId)) continue;
    contratos.add(c.contratoId);
    const i = porId.get(c.imovelId);
    if (!i) {
      contratosSemRegiao++;
      continue;
    }
    vendidos.add(i.id);
    const r = regiao(i.bairro || "Sem bairro informado"),
      ids = vendidosPorRegiao.get(r.chave) ?? new Set<string>();
    ids.add(i.id);
    vendidosPorRegiao.set(r.chave, ids);
    r.contratosConfirmados = (r.contratosConfirmados ?? 0) + 1;
    r.imoveisVendidos = ids.size;
    const d = distribuido(i.tipo);
    d.contratosConfirmados = (d.contratosConfirmados ?? 0) + 1;
    if (
      e.valoresVendasDisponiveis &&
      c.valorNegocioCentavos !== undefined &&
      Number.isSafeInteger(c.valorNegocioCentavos) &&
      c.valorNegocioCentavos >= 0
    ) {
      r.valorConfirmadoCentavos = (r.valorConfirmadoCentavos ?? 0) + c.valorNegocioCentavos;
      valorConfirmado += c.valorNegocioCentavos;
      if (!Number.isSafeInteger(valorConfirmado) || !Number.isSafeInteger(r.valorConfirmadoCentavos))
        valoresIncompletos.add(r.chave);
    } else if (e.valoresVendasDisponiveis) valoresIncompletos.add(r.chave);
  }
  for (const r of regioes.values()) {
    if (valoresIncompletos.has(r.chave)) r.valorConfirmadoCentavos = null;
    r.precoVendaMediano = mediana(valoresVenda.get(r.chave) ?? []);
    r.precoAluguelMediano = mediana(valoresAluguel.get(r.chave) ?? []);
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
    ate: ate.toISOString(),
    anteriorDesde: anteriorDesde.toISOString(),
    comparacaoDisponivel,
    resumo: {
      contratosConfirmados: e.historico ? lista.reduce((a, r) => a + (r.contratosConfirmados ?? 0), 0) : null,
      imoveisVendidos: e.historico ? vendidos.size : null,
      valorConfirmadoCentavos:
        e.historico && e.valoresVendasDisponiveis && !valoresIncompletos.size ? valorConfirmado : null,
      ofertas: lista.reduce((a, r) => a + r.ofertas, 0),
      buscas: buscasLocalizadasPorBairro,
      buscasAnteriores: comparacaoDisponivel ? buscasAnteriores : null,
      novasPublicacoes: lista.reduce((a, r) => a + r.novasPublicacoes, 0),
      visualizacoesAcumuladas: lista.reduce((a, r) => a + r.visualizacoesAcumuladas, 0),
      precoVendaMediano: mediana([...valoresVenda.values()].flat()),
      precoAluguelMediano: mediana([...valoresAluguel.values()].flat()),
    },
    porTipo: [...distribuicao.values()].sort((a, b) => b.ofertas - a.ofertas || a.nome.localeCompare(b.nome, "pt-BR")),
    vendasDisponiveis: !!e.historico,
    contratosSemRegiao: e.historico ? contratosSemRegiao : null,
    contratosSemVinculo: e.historico?.semVinculo ?? null,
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
