import { formatarBairro, noBairro, normalizarTexto } from "./regras.ts";
import type { DadosImovel, Finalidade, TipoImovel } from "./tipos.ts";

/**
 * Conversor do acervo dos sites Widesys (usados por várias imobiliárias de MT,
 * inclusive a Casa Nova). Entrada: o que se lê de cada página de imóvel
 * (dados estruturados do anúncio + ficha técnica + descrição + fotos).
 */
export interface AnuncioWidesys {
  url: string;
  nome?: string;
  codigo?: string;
  data?: string;
  preco?: number;
  funcao?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  props?: { n: string; v: unknown; u?: string }[];
  ficha: Record<string, string>;
  descricao: string;
  /** Chaves das fotos no armazenamento (images/widesys/produtos/....jpg). */
  fotos: string[];
}

export interface ImovelConvertido {
  codigo: string;
  publicadoEm: string | null;
  urlOrigem: string;
  dados: DadosImovel;
}

const TIPO_FICHA: Record<string, TipoImovel> = {
  casa: "casa",
  "casa em condominio": "casa_condominio",
  sobrado: "sobrado",
  apartamento: "apartamento",
  "kitinete / conjugados": "kitnet",
  terreno: "terreno",
  chacara: "chacara",
  sitio: "sitio",
  barracao: "barracao",
  "sala comercial": "sala_comercial",
  "sala comercial terrea": "sala_comercial",
  "predio comercial": "predio_comercial",
  outros: "outro",
};

const UF: Record<string, string> = {
  "mato grosso": "MT",
  "mato grosso do sul": "MS",
  "santa catarina": "SC",
  goias: "GO",
  parana: "PR",
  "sao paulo": "SP",
};

/** "R$ 1.380.000,00" → 1380000 */
export function lerValorBR(texto: string | undefined): number | undefined {
  if (!texto) return undefined;
  const m = texto.replace(/\s/g, "").match(/[\d.]+(,\d+)?/);
  if (!m) return undefined;
  const n = Number(m[0].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** "116 M²" → 116; "Área total (4.421) M²" → 4421 */
function lerArea(texto: string | undefined): number | undefined {
  if (!texto) return undefined;
  const total = texto.match(/Área total\D*\(?([\d.,]+)\)?/i);
  if (total) return lerValorBR(total[1]);
  const m = texto.match(/([\d.,]+)\s*m/i);
  return m ? lerValorBR(m[1]) : undefined;
}

/** "10 FRENTE x 25 ESQUERDO" → 250 */
function areaPorMedidas(texto: string | undefined): number | undefined {
  if (!texto) return undefined;
  const nums = [
    ...texto.replace(/\s+/g, " ").matchAll(/(\d+(?:[.,]\d+)?)\s*(?:m\s*)?(?:frente|fundos?|esquerdo|direito|x)/gi),
  ].map((m) => Number(m[1]!.replace(",", ".")));
  return nums.length >= 2 ? Math.round(nums[0]! * nums[1]!) : undefined;
}

function inteiro(v: unknown): number | undefined {
  const n = Number(String(v ?? "").match(/\d+/)?.[0]);
  return Number.isFinite(n) && n > 0 && n < 100 ? n : undefined;
}

function tipoDoAnuncio(a: AnuncioWidesys): TipoImovel {
  for (const chave of Object.keys(a.ficha)) {
    const t = TIPO_FICHA[normalizarTexto(chave)];
    if (t && chave !== "Terreno") return t;
  }
  const nome = normalizarTexto(a.nome ?? "");
  if (/^(- )?predio|^predio/.test(nome)) return "predio_comercial";
  if (/condominio/.test(nome) && /^casa/.test(nome)) return "casa_condominio";
  if (/^casa/.test(nome)) return "casa";
  if (/^sobrado/.test(nome)) return "sobrado";
  if (/^apartamento/.test(nome)) return "apartamento";
  if (/^kit/.test(nome)) return "kitnet";
  if (/^(chacara|pesqueiro)/.test(nome)) return "chacara";
  if (/^sitio/.test(nome)) return "sitio";
  if (/^fazenda/.test(nome)) return "fazenda";
  if (/^barracao/.test(nome)) return "barracao";
  if (/^sala/.test(nome)) return "sala_comercial";
  if (/^(terreno|area)/.test(nome) || a.ficha.Terreno) return "terreno";
  return "outro";
}

/** Linhas inteiras em caixa alta viram frases normais ("02 QUARTOS" → "02 quartos"). */
function suavizarCaixaAlta(texto: string): string {
  return texto
    .split("\n")
    .map((linha) => {
      const letras = linha.replace(/[^A-Za-zÀ-ÿ]/g, "");
      if (letras.length < 4 || letras !== letras.toUpperCase()) return linha;
      const baixa = linha.toLowerCase();
      return baixa.replace(/^(\s*[-*•]?\s*\d*\s*)([a-zà-ÿ])/, (_, a: string, b: string) => a + b.toUpperCase());
    })
    .join("\n");
}

/** Tira o rodapé de contato que se repete em todo anúncio (o site já mostra os contatos). */
function limparDescricao(texto: string): string {
  return suavizarCaixaAlta(
    texto
      .replace(/Fale com a gente e agende sua visita:?[^\n]*/gi, "")
      .replace(/^\s*CRECI\s*J?-?\s*\d+\s*$/gim, "")
      .replace(/^\s*\*?Casa Nova Im[óo]veis\*?\s*$/gim, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  );
}

const ITENS: [RegExp, string][] = [
  [/piscina/i, "Piscina"],
  [/churrasqueira/i, "Churrasqueira"],
  [/(espa[çc]o|[áa]rea) gourmet/i, "Espaço gourmet"],
  [/ar[- ]condicionado|split/i, "Ar-condicionado"],
  [/energia solar|placas? solar|fotovoltaic/i, "Energia solar"],
  [/port[ãa]o (eletr[ôo]nico|autom[áa]tico)/i, "Portão eletrônico"],
  [/cerca el[ée]trica/i, "Cerca elétrica"],
  [/c[âa]meras?|monitoramento/i, "Câmeras"],
  [/mobiliad/i, "Mobiliado"],
  [/planejad/i, "Móveis planejados"],
  [/closet/i, "Closet"],
  [/varanda|sacada/i, "Varanda"],
  [/ed[íi]cula/i, "Edícula"],
  [/po[çc]o artesiano|po[çc]o semi/i, "Poço artesiano"],
  [/quintal/i, "Quintal"],
  [/escrit[óo]rio|home office/i, "Escritório"],
  [/portaria|condom[íi]nio fechado/i, "Condomínio fechado"],
  [/asfalt/i, "Rua asfaltada"],
  [/escritura|documenta[çc][ãa]o ok|registrad/i, "Documentação em dia"],
  [/(com|-|\*)\s*jardim\b|jardim (frontal|gramado|nos fundos|na frente)/i, "Jardim"],
  [/lavanderia|[áa]rea de servi[çc]o/i, "Lavanderia"],
  [/\b(rio|c[óo]rrego|represa|nascente)\b|tanques? de peixe/i, "Água na propriedade"],
];

function tituloDe(
  tipo: TipoImovel,
  d: Pick<DadosImovel, "quartos" | "suites" | "bairro" | "cidade" | "areaTerreno" | "areaConstruida">,
  nomeTipo: string,
): string {
  const onde = d.bairro && !/nao informado/i.test(normalizarTexto(d.bairro)) ? ` ${noBairro(d.bairro)}` : "";
  const fora = normalizarTexto(d.cidade) !== "tangara da serra" ? ` em ${d.cidade}` : "";
  if (["terreno", "chacara", "sitio", "fazenda"].includes(tipo) && d.areaTerreno) {
    const area =
      d.areaTerreno >= 10_000
        ? `${(d.areaTerreno / 10_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ha`
        : `${Math.round(d.areaTerreno).toLocaleString("pt-BR")} m²`;
    return `${nomeTipo} de ${area}${onde}${fora}`.slice(0, 120);
  }
  if (d.quartos) {
    const s = (n: number) => (n > 1 ? "s" : "");
    const suites = d.suites
      ? d.suites === d.quartos
        ? `${d.quartos} suíte${s(d.quartos)}`
        : `${d.quartos} quarto${s(d.quartos)} e ${d.suites} suíte${s(d.suites)}`
      : `${d.quartos} quarto${s(d.quartos)}`;
    return `${nomeTipo} com ${suites}${onde}${fora}`.slice(0, 120);
  }
  if (d.areaConstruida) return `${nomeTipo} de ${Math.round(d.areaConstruida)} m²${onde}${fora}`.slice(0, 120);
  return `${nomeTipo}${onde}${fora}`.slice(0, 120);
}

const NOME_TIPO: Record<TipoImovel, string> = {
  casa: "Casa",
  casa_condominio: "Casa em condomínio",
  sobrado: "Sobrado",
  apartamento: "Apartamento",
  kitnet: "Kitnet",
  terreno: "Terreno",
  chacara: "Chácara",
  sitio: "Sítio",
  fazenda: "Fazenda",
  sala_comercial: "Sala comercial",
  barracao: "Barracão",
  predio_comercial: "Prédio comercial",
  outro: "Imóvel",
};

export function converterAnuncioWidesys(
  a: AnuncioWidesys,
  urlFoto: (chave: string) => string,
): ImovelConvertido | null {
  const codigo = (a.codigo ?? a.ficha["Referência"] ?? "").trim().toUpperCase();
  if (!codigo) return null;
  const tipo = tipoDoAnuncio(a);
  const texto = `${a.descricao}\n${Object.values(a.ficha).join("\n")}`;
  const textoNorm = normalizarTexto(texto);

  const finalidades: Finalidade[] = [];
  // O site antigo publica "R$ 0,01" quando o preço é sob consulta: abaixo de R$ 100 não é preço.
  const preco = (v: number | undefined) => (v !== undefined && v >= 100 ? v : undefined);
  const venda = preco(lerValorBR(a.ficha["Valor Venda"]) ?? (a.funcao === "Sell" ? a.preco : undefined));
  const aluguel = preco(lerValorBR(a.ficha["Valor Aluguel"]) ?? (a.funcao === "LeaseOut" ? a.preco : undefined));
  if (a.url.includes("imoveis-venda") || a.ficha["Valor Venda"]) finalidades.push("venda");
  if (a.url.includes("imoveis-locacao") || a.ficha["Valor Aluguel"]) finalidades.push("aluguel");
  if (!finalidades.length) finalidades.push("venda");

  const prop = (nome: string) => a.props?.find((p) => normalizarTexto(p.n) === normalizarTexto(nome))?.v;
  const quartosTexto = textoNorm.match(/(\d{1,2})\s*(?:dormitorios?|quartos?)/);
  const suitesTexto =
    textoNorm.match(/(\d{1,2})\s*suites?/) ?? (/sendo (uma|1) suite/.test(textoNorm) ? ["", "1"] : null);
  // Sem "Dormitórios" na ficha, as suítes contam como quartos (toda suíte é um quarto).
  const quartos =
    inteiro(a.ficha["Dormitórios"]) ??
    inteiro(quartosTexto?.[1]) ??
    inteiro(a.ficha["Suíte(s)"]) ??
    inteiro(prop("Suítes")) ??
    0;
  const suites = Math.min(
    quartos || 99,
    inteiro(a.ficha["Suíte(s)"]) ?? inteiro(prop("Suítes")) ?? inteiro(suitesTexto?.[1]) ?? 0,
  );
  const banheiros = inteiro(a.ficha["Banheiro(s)"]) ?? inteiro(textoNorm.match(/(\d{1,2})\s*banheiros?/)?.[1]) ?? 0;
  const vagas = inteiro(a.ficha["Vagas(s)"]) ?? inteiro(prop("Vagas de garagem")) ?? 0;

  const areaConstruida =
    lerArea(a.ficha["Área construída"]) ?? lerArea(a.ficha["Área Útil (m²)"]) ?? lerArea(a.ficha["Área privativa"]);
  const areaTerreno =
    lerArea(a.ficha["Área total"]) ??
    (a.ficha.Terreno && /Área total/i.test(a.ficha.Terreno) ? lerArea(a.ficha.Terreno) : undefined) ??
    inteiro(prop("Área total")) ??
    areaPorMedidas(a.ficha.Terreno) ??
    areaPorMedidas(a.descricao);

  const [bairroEnd, cidadeEnd, estadoEnd] = (a.ficha["Endereço Principal"] ?? "")
    .split(",")
    .map((s) => s.trim())
    .slice(-3);
  const temBairro = a.bairro && normalizarTexto(a.bairro) !== normalizarTexto(a.cidade ?? "");
  const cidadeBruta = a.cidade || (estadoEnd ? cidadeEnd : undefined) || "Tangará da Serra";
  const cidade = formatarBairro(cidadeBruta || "Tangará da Serra")
    .replace(/^Cuiaba$/, "Cuiabá")
    .replace(/^Varzea Grande$/, "Várzea Grande")
    .replace(/^Nortelandia$/, "Nortelândia");
  const bairro = formatarBairro((estadoEnd ? bairroEnd : temBairro ? a.bairro : undefined) ?? "não informado")
    .replace(/^Não Informado$/, "Não informado")
    .replace(/\bLl\b/g, "II")
    .replace(/^Jd\. /, "Jardim ");
  const uf = (a.uf && a.uf.length === 2 ? a.uf : UF[normalizarTexto(estadoEnd ?? "")]) ?? "MT";

  const rural = ["chacara", "sitio", "fazenda", "terreno", "outro"].includes(tipo);
  const caracteristicas = ITENS.filter(
    ([re, nome]) => re.test(a.descricao) && (nome !== "Água na propriedade" || rural),
  ).map(([, nome]) => nome);
  const descricao = limparDescricao(a.descricao);
  const base = { quartos, suites, bairro, cidade, areaTerreno, areaConstruida };

  return {
    codigo,
    publicadoEm: a.data ? `${a.data}T12:00:00.000Z` : null,
    urlOrigem: a.url,
    dados: {
      tipo,
      finalidades,
      titulo: tituloDe(tipo, base, NOME_TIPO[tipo]),
      descricao:
        descricao.length >= 60
          ? descricao
          : `${descricao}\n\n${NOME_TIPO[tipo]} ${noBairro(bairro)}, ${cidade}. Fale com a equipe para mais detalhes e para agendar uma visita.`.trim(),
      bairro,
      cidade,
      uf,
      precoVenda: finalidades.includes("venda") ? venda : undefined,
      precoAluguel: finalidades.includes("aluguel") ? aluguel : undefined,
      quartos,
      suites,
      banheiros,
      vagas,
      areaConstruida,
      areaTerreno,
      caracteristicas,
      fotos: a.fotos.slice(0, 60).map((chave, ordem) => ({ url: urlFoto(chave), ordem })),
      destaque: false,
      aceitaFinanciamento: /financ|minha casa|mcmv|fgts/.test(textoNorm),
      aceitaPermuta: /permuta|troca|estuda (terreno|carro|veiculo|imovel)|aceita (terreno|carro|veiculo)/.test(
        textoNorm,
      ),
      mcmv: /minha casa,? minha vida|mcmv/.test(textoNorm),
    },
  };
}
