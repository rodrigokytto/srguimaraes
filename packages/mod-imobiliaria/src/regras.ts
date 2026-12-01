import {
  type FiltrosBusca,
  type Finalidade,
  filtrosBusca,
  type Imovel,
  type ImovelPublico,
  STATUS_VISIVEIS,
  TIPOS_IMOVEL,
  type TipoImovel,
} from "./tipos.ts";

/** Minúsculas, sem acento e com espaços simples — para comparar bairros e textos. */
export function normalizarTexto(valor: string): string {
  return valor.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** "Jardim Itália" → "Jardim Itália"; "VILA ALTA III" → "Vila Alta III". Mantém siglas romanas. */
export function formatarBairro(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((p) => {
      if (/^(i{1,3}|iv|v|vi{1,3}|ix|x)$/i.test(p)) return p.toUpperCase();
      if (["de", "da", "do", "das", "dos", "e"].includes(p)) return p;
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join(" ")
    .replace(/^./, (c) => c.toUpperCase());
}

/** Valores de ausência são pendências cadastrais, não localidades para a vitrine. */
export function bairroInformado(bairro: string): boolean {
  return !["", "nao informado", "nao informada", "nao cadastrado", "sem bairro"].includes(normalizarTexto(bairro));
}

/** "no Jardim Itália", "na Vila Alta", "em Tangará" — preposição certa antes do bairro. */
export function noBairro(bairro: string): string {
  const n = normalizarTexto(bairro);
  if (
    /^(vila|zona|linha|estrada|avenida|av\.|rua|comunidade|reserva|chacara|area|regiao|rodovia|fazenda|praca)\b/.test(n)
  )
    return `na ${bairro}`;
  if (
    /^(jardim|jd\.?|parque|centro|condominio|residencial|loteamento|setor|bairro|alto|distrito|assentamento|acentamento|recanto|conjunto|portal|morada)\b/.test(
      n,
    )
  )
    return `no ${bairro}`;
  return `em ${bairro}`;
}

/** Código no padrão da imobiliária: prefixo do tipo + número (CA2615). */
export function gerarCodigo(tipo: TipoImovel, sequencial: number): string {
  return `${TIPOS_IMOVEL[tipo].prefixo}${String(sequencial).padStart(4, "0")}`;
}

/** URL amigável: casa-venda-parque-do-bosque-tangara-da-serra-ca2615 */
export function gerarSlug(imovel: Pick<Imovel, "tipo" | "finalidades" | "bairro" | "cidade" | "codigo">): string {
  const finalidades =
    imovel.finalidades.includes("venda") && imovel.finalidades.includes("aluguel")
      ? "venda-e-aluguel"
      : (imovel.finalidades[0] ?? "");
  return normalizarTexto(
    `${TIPOS_IMOVEL[imovel.tipo].nome} ${finalidades} ${imovel.bairro} ${imovel.cidade} ${imovel.codigo}`,
  )
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Preço usado para filtrar e ordenar. Zero ou vazio é "sob consulta" (devolve null).
 * Sem finalidade escolhida, vale o de venda e, na falta dele, o de aluguel.
 */
export function precoReferencia(
  imovel: Pick<Imovel, "precoVenda" | "precoAluguel" | "finalidades">,
  fin?: Finalidade,
): number | null {
  const valido = (v: number | undefined) => (v && v > 0 ? v : null);
  if (fin === "venda") return valido(imovel.precoVenda);
  if (fin === "aluguel") return valido(imovel.precoAluguel);
  return valido(imovel.precoVenda) ?? valido(imovel.precoAluguel);
}

/** Remove o que não pode sair da imobiliária (endereço, proprietário, corretor). */
export function paraPublico(imovel: Imovel): ImovelPublico {
  const {
    tenantId: _t,
    enderecoPrivado: _e,
    proprietarioPessoaId: _p,
    corretorId: _c,
    visualizacoes: _v,
    ...publico
  } = imovel;
  return publico;
}

/** O imóvel atende aos filtros? (usado na busca e no casamento com encomendas). */
export function atendeFiltros(imovel: Imovel, entrada: FiltrosBusca): boolean {
  const f = filtrosBusca.parse(entrada);
  if (f.finalidade && !imovel.finalidades.includes(f.finalidade)) return false;
  if (f.tipos?.length && !f.tipos.includes(imovel.tipo)) return false;
  if (f.cidade && normalizarTexto(f.cidade) !== normalizarTexto(imovel.cidade)) return false;
  if (f.bairros?.length) {
    const bairros = f.bairros.map(normalizarTexto);
    if (!bairros.includes(normalizarTexto(imovel.bairro))) return false;
  }
  if (f.precoMin !== undefined || f.precoMax !== undefined) {
    const preco = precoReferencia(imovel, f.finalidade);
    if (preco === null) return false;
    if (f.precoMin !== undefined && preco < f.precoMin) return false;
    if (f.precoMax !== undefined && preco > f.precoMax) return false;
  }
  if (f.quartosMin && imovel.quartos < f.quartosMin) return false;
  if (f.suitesMin && imovel.suites < f.suitesMin) return false;
  if (f.vagasMin && imovel.vagas < f.vagasMin) return false;
  if (f.areaMin) {
    const area = imovel.areaConstruida ?? imovel.areaTerreno ?? 0;
    if (area < f.areaMin) return false;
  }
  if (f.aceitaFinanciamento && !imovel.aceitaFinanciamento) return false;
  if (f.mcmv && !imovel.mcmv) return false;
  if (f.caracteristicas?.length) {
    const tem = imovel.caracteristicas.map(normalizarTexto);
    if (!f.caracteristicas.every((c) => tem.includes(normalizarTexto(c)))) return false;
  }
  if (f.texto?.trim()) {
    const termos = normalizarTexto(f.texto).split(" ").filter(Boolean);
    const alvo = normalizarTexto(
      [imovel.codigo, imovel.titulo, imovel.bairro, imovel.nomeCondominio ?? "", TIPOS_IMOVEL[imovel.tipo].nome].join(
        " ",
      ),
    );
    if (!termos.every((t) => alvo.includes(t))) return false;
  }
  return true;
}

function pontuacaoRelevancia(imovel: Imovel): number {
  let p = 0;
  if (imovel.destaque) p += 100;
  if (imovel.status === "publicado") p += 20;
  p += Math.min(imovel.fotos.length, 15);
  if (precoReferencia(imovel) !== null) p += 5;
  if (imovel.descricao.length > 200) p += 3;
  return p;
}

export interface ResultadoBusca {
  itens: ImovelPublico[];
  total: number;
  pagina: number;
  paginas: number;
  facetas: {
    bairros: { nome: string; total: number }[];
    tipos: { tipo: TipoImovel; nome: string; total: number }[];
    faixaPreco: { min: number; max: number } | null;
    caracteristicas: { nome: string; total: number }[];
  };
}

/**
 * Busca do site. Roda em memória sobre os imóveis visíveis — suficiente para o
 * acervo de uma imobiliária (milhares de imóveis); com mais volume, mover para SQL.
 */
export function buscarImoveis(imoveis: Imovel[], entrada: FiltrosBusca, limiteInterno?: number): ResultadoBusca {
  const f = filtrosBusca.parse(entrada);
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));

  // Código exato vai direto ao topo, mesmo que outros filtros não batam.
  const codigo = f.texto ? f.texto.trim().toUpperCase().replace(/\s/g, "") : "";
  const porCodigo = codigo ? visiveis.find((i) => i.codigo === codigo) : undefined;

  const encontrados = visiveis.filter((i) => i !== porCodigo && atendeFiltros(i, f));
  const ordenar = (a: Imovel, b: Imovel): number => {
    const pa = precoReferencia(a, f.finalidade);
    const pb = precoReferencia(b, f.finalidade);
    switch (f.ordem) {
      case "menor_preco":
        return (pa ?? Number.MAX_SAFE_INTEGER) - (pb ?? Number.MAX_SAFE_INTEGER);
      case "maior_preco":
        return (pb ?? -1) - (pa ?? -1);
      case "recentes":
        return (b.publicadoEm?.getTime() ?? 0) - (a.publicadoEm?.getTime() ?? 0);
      case "maior_area":
        return (b.areaConstruida ?? b.areaTerreno ?? 0) - (a.areaConstruida ?? a.areaTerreno ?? 0);
      default:
        return (
          pontuacaoRelevancia(b) - pontuacaoRelevancia(a) ||
          (b.publicadoEm?.getTime() ?? 0) - (a.publicadoEm?.getTime() ?? 0)
        );
    }
  };
  const lista = [...(porCodigo ? [porCodigo] : []), ...encontrados.sort(ordenar)];

  // Facetas contam sobre a busca sem o próprio filtro, para o usuário ver as alternativas.
  const baseBairros = visiveis.filter((i) => atendeFiltros(i, { ...f, bairros: undefined }));
  const baseTipos = visiveis.filter((i) => atendeFiltros(i, { ...f, tipos: undefined }));
  const contarBairros = new Map<string, { nome: string; total: number }>();
  for (const i of baseBairros) {
    if (!bairroInformado(i.bairro)) continue;
    const chave = normalizarTexto(i.bairro);
    const atual = contarBairros.get(chave) ?? { nome: formatarBairro(i.bairro), total: 0 };
    atual.total += 1;
    contarBairros.set(chave, atual);
  }
  const contarTipos = new Map<TipoImovel, number>();
  for (const i of baseTipos) contarTipos.set(i.tipo, (contarTipos.get(i.tipo) ?? 0) + 1);
  const precos = lista.map((i) => precoReferencia(i, f.finalidade)).filter((p): p is number => p !== null);

  const inicio = (f.pagina - 1) * f.porPagina;
  return {
    itens: lista
      .slice(inicio, inicio + (limiteInterno ? Math.min(1000, Math.max(1, limiteInterno)) : f.porPagina))
      .map(paraPublico),
    total: lista.length,
    pagina: f.pagina,
    paginas: Math.max(1, Math.ceil(lista.length / f.porPagina)),
    facetas: {
      bairros: [...contarBairros.values()].sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR")),
      tipos: [...contarTipos.entries()]
        .map(([tipo, total]) => ({ tipo, nome: TIPOS_IMOVEL[tipo].nome, total }))
        .sort((a, b) => b.total - a.total),
      faixaPreco: precos.length ? { min: Math.min(...precos), max: Math.max(...precos) } : null,
      caracteristicas: contarCaracteristicas(
        visiveis.filter((i) => atendeFiltros(i, { ...f, caracteristicas: undefined })),
      ),
    },
  };
}

function contarCaracteristicas(lista: Imovel[]): { nome: string; total: number }[] {
  const contagem = new Map<string, number>();
  for (const i of lista) for (const c of i.caracteristicas) contagem.set(c, (contagem.get(c) ?? 0) + 1);
  return [...contagem.entries()]
    .map(([nome, total]) => ({ nome, total }))
    .filter((c) => c.total >= 2)
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);
}

/**
 * Imóveis parecidos: mesma finalidade e tipo, preço até 30% acima ou abaixo;
 * bairro igual pesa mais. Usado em "você também pode gostar".
 */
export function similares(base: Imovel, imoveis: Imovel[], limite = 4): ImovelPublico[] {
  const precoBase = precoReferencia(base);
  return imoveis
    .filter((i) => i.id !== base.id && STATUS_VISIVEIS.includes(i.status))
    .filter((i) => i.finalidades.some((f) => base.finalidades.includes(f)))
    .map((i) => {
      let p = 0;
      if (i.tipo === base.tipo) p += 4;
      if (normalizarTexto(i.bairro) === normalizarTexto(base.bairro)) p += 3;
      const preco = precoReferencia(i);
      if (precoBase && preco) {
        const diff = Math.abs(preco - precoBase) / precoBase;
        if (diff <= 0.3) p += 3 - diff * 5;
      }
      if (Math.abs(i.quartos - base.quartos) <= 1) p += 1;
      return { i, p };
    })
    .filter((x) => x.p >= 3)
    .sort((a, b) => b.p - a.p)
    .slice(0, limite)
    .map((x) => paraPublico(x.i));
}

export interface RecomendacaoImovel {
  imovel: ImovelPublico;
  pontuacao: number;
  motivos: string[];
  diferencaPrecoPct: number | null;
}

/**
 * Ranking explicável para conversão: combina sinais estruturados (tipo, bairro,
 * preço, quartos, área e características) sem perfil pessoal ou caixa-preta.
 * Quando pgvector estiver homologado, este contrato poderá receber um sinal
 * semântico adicional, mantendo os motivos e os guardrails atuais.
 */
export function recomendarImoveis(base: Imovel, imoveis: Imovel[], limite = 6): RecomendacaoImovel[] {
  const precoBase = precoReferencia(base);
  const caracteristicasBase = new Set(base.caracteristicas.map(normalizarTexto));
  return imoveis
    .filter((i) => i.id !== base.id && STATUS_VISIVEIS.includes(i.status))
    .filter((i) => i.finalidades.some((f) => base.finalidades.includes(f)))
    .map((i) => {
      const motivos: string[] = [];
      let pontuacao = 0;
      if (i.tipo === base.tipo) {
        pontuacao += 30;
        motivos.push("mesmo tipo de imóvel");
      }
      if (normalizarTexto(i.bairro) === normalizarTexto(base.bairro)) {
        pontuacao += 24;
        motivos.push(`mesmo bairro: ${formatarBairro(i.bairro)}`);
      }
      if (i.finalidades.some((f) => base.finalidades.includes(f))) {
        pontuacao += 18;
        motivos.push("mesma finalidade");
      }
      const preco = precoReferencia(i);
      const diferencaPrecoPct = precoBase && preco ? Math.round(((preco - precoBase) / precoBase) * 1000) / 10 : null;
      if (diferencaPrecoPct !== null && Math.abs(diferencaPrecoPct) <= 50) {
        pontuacao += Math.max(0, 18 - Math.abs(diferencaPrecoPct) / 4);
        motivos.push(
          `preço ${diferencaPrecoPct <= 0 ? "até" : "a"} ${Math.abs(diferencaPrecoPct)}% ${diferencaPrecoPct <= 0 ? "menor" : "maior"}`,
        );
      }
      if (Math.abs(i.quartos - base.quartos) <= 1) {
        pontuacao += 8;
        motivos.push("quantidade de quartos próxima");
      }
      const areaBase = base.areaConstruida ?? base.areaTerreno;
      const area = i.areaConstruida ?? i.areaTerreno;
      if (areaBase && area && Math.abs(area - areaBase) / areaBase <= 0.35) {
        pontuacao += 6;
        motivos.push("área semelhante");
      }
      const comuns = i.caracteristicas.filter((c) => caracteristicasBase.has(normalizarTexto(c)));
      if (comuns.length) {
        pontuacao += Math.min(10, comuns.length * 2);
        motivos.push(`também tem ${comuns.slice(0, 2).join(" e ")}`);
      }
      return { imovel: paraPublico(i), pontuacao: Math.round(pontuacao * 10) / 10, motivos, diferencaPrecoPct };
    })
    .filter((r) => r.pontuacao >= 25)
    .sort((a, b) => b.pontuacao - a.pontuacao || a.imovel.codigo.localeCompare(b.imovel.codigo))
    .slice(0, Math.max(1, Math.min(20, limite)));
}

export interface ValidacaoPublicacao {
  ok: boolean;
  erros: string[];
  avisos: string[];
}

/** O que precisa estar preenchido para o imóvel ir ao site e aos portais. */
export function validarPublicacao(imovel: Imovel): ValidacaoPublicacao {
  const erros: string[] = [];
  const avisos: string[] = [];
  if (imovel.fotos.length === 0) erros.push("Inclua pelo menos uma foto.");
  else if (imovel.fotos.length < 5)
    avisos.push("Confira se as fotos mostram os ambientes e características principais.");
  if (!bairroInformado(imovel.bairro))
    avisos.push(
      "Bairro não informado: confirme com a equipe antes de preencher. Fora da vitrine de bairros até a revisão.",
    );
  if (imovel.descricao.trim().length < 60) erros.push("Escreva uma descrição com pelo menos 60 caracteres.");
  if (imovel.finalidades.includes("venda") && precoReferencia(imovel, "venda") === null) {
    avisos.push('Venda sem preço: o site mostrará "sob consulta" e os portais podem recusar o anúncio.');
  }
  if (imovel.finalidades.includes("aluguel") && precoReferencia(imovel, "aluguel") === null) {
    avisos.push('Aluguel sem valor: o site mostrará "sob consulta" e os portais podem recusar o anúncio.');
  }
  const construido = !["terreno", "chacara", "sitio", "fazenda"].includes(imovel.tipo);
  if (construido && !imovel.areaConstruida) avisos.push("Informe a área construída.");
  if (!construido && !imovel.areaTerreno) avisos.push("Informe a área do terreno.");
  if (imovel.latitude === undefined) avisos.push("Sem localização aproximada, o imóvel não aparece no mapa.");
  return { ok: erros.length === 0, erros, avisos };
}

/** Número de protocolo legível para o cliente: CN-2610-4821 */
export function gerarProtocolo(prefixo: string, agora: Date, aleatorio?: () => number): string {
  const dia = `${String(agora.getDate()).padStart(2, "0")}${String(agora.getMonth() + 1).padStart(2, "0")}`;
  const sufixo = aleatorio ? Math.floor(aleatorio() * 9000) + 1000 : (agora.getTime() % 9000) + 1000;
  return `${prefixo}-${dia}-${String(sufixo)}`;
}
