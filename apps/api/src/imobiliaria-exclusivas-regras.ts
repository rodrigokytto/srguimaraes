/**
 * Regras das funções exclusivas da Imobiliária (sem I/O):
 * - imóvel parado: dias no mercado × tempo que o bairro costuma levar para vender, interesse recente e preço
 *   pelo modelo hedônico do acervo (faixa de 80% e pesos explicados); sem amostra para o modelo, mediana do m²
 *   dos parecidos com aviso; sugere preço só quando o anúncio está acima da faixa (ou da mediana);
 * - captação pela demanda: quem procura (buscas do site e encomendas de clientes) × o que o acervo oferece;
 * - valorização antes de anunciar: custo das melhorias pelo catálogo da Resolve × espaço de preço até a
 *   estimativa do modelo hedônico (ou a mediana do bairro, com aviso); teto honesto, não promete valorização;
 * - negociação: versões alternadas de proposta e contraproposta, aceite com assinatura simples e hash.
 */
import { createHash } from "node:crypto";
import {
  AVISO_HEDONICO,
  areaHedonica,
  atendeFiltros,
  type CoeficienteExplicado,
  estimarHedonico,
  type FiltrosBusca,
  type Imovel,
  indicadoresMercado,
  type Lead,
  normalizarTexto,
  precoReferencia,
  type RegistroBusca,
  SEM_AMOSTRA_HEDONICO,
  STATUS_VISIVEIS,
  TIPOS_IMOVEL,
  treinarHedonico,
} from "@plataforma/mod-imobiliaria";

const DIA = 86_400_000;
const arred = (v: number) => (v >= 1_000_000 ? Math.round(v / 10_000) * 10_000 : Math.round(v / 1_000) * 1_000);
const quantil = (v: number[], q: number) => {
  const s = [...v].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  const b = Math.floor(i);
  return (s[b] as number) + ((s[Math.min(b + 1, s.length - 1)] as number) - (s[b] as number)) * (i - b);
};
const GRUPO: Record<string, string> = {
  casa: "casas",
  casa_condominio: "casas",
  sobrado: "casas",
  apartamento: "apartamentos",
  kitnet: "apartamentos",
  terreno: "terrenos",
};

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Estimativa do modelo hedônico com a faixa de 80% e os pesos que explicam o preço. */
export interface HedonicoExplicado {
  valorEstimado: number;
  faixa80: { min: number; max: number };
  precoM2: number;
  r2: number;
  amostra: number;
  /** Pesos do modelo (efeito de cada variável no preço), do maior para o menor. */
  pesos: CoeficienteExplicado[];
  metodo: string;
  aviso: string;
}

/**
 * Modelo hedônico de venda treinado no acervo da própria empresa SEM o imóvel avaliado (o preço dele não
 * puxa a própria estimativa). Null quando falta amostra (menos de 15 anúncios comparáveis) ou o tipo/bairro
 * não está no modelo.
 */
export function hedonicoDoImovel(i: Imovel, acervo: Imovel[]): HedonicoExplicado | null {
  const area = areaHedonica(i);
  if (!area) return null;
  const modelo = treinarHedonico(
    acervo.filter((x) => x.id !== i.id && x.empresaId === i.empresaId),
    "venda",
  );
  const est = modelo ? estimarHedonico(modelo, { ...i, area }) : null;
  if (!est) return null;
  return {
    valorEstimado: arred(est.valorEstimado),
    faixa80: { min: arred(est.faixa80.min), max: arred(est.faixa80.max) },
    precoM2: Math.round(est.precoM2),
    r2: Math.round(est.r2 * 1000) / 1000,
    amostra: est.amostra,
    pesos: [...est.coeficientes].sort((a, b) => Math.abs(b.efeitoPct) - Math.abs(a.efeitoPct)),
    metodo: est.metodo,
    aviso: est.aviso,
  };
}

const textoPesos = (h: HedonicoExplicado) =>
  h.pesos
    .slice(0, 3)
    .map((c) => c.texto)
    .join("; ");

/** Início no mercado: a captação original (importação) ou a publicação. */
export function inicioNoMercado(i: Imovel): Date | null {
  if (i.dataCaptacaoOriginal) {
    const d = new Date(i.dataCaptacaoOriginal);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return i.publicadoEm;
}

export interface ImovelParado {
  codigo: string;
  titulo: string;
  bairro: string;
  precoAtual: number;
  diasNoMercado: number;
  tempoReferenciaDias: number;
  origemReferencia: "bairro" | "cidade" | "configuracao";
  amostraReferencia: number;
  interesse30d: { pedidos: number; visitas: number; propostas: number };
  visualizacoes: number;
  mercado: { precoM2: number; medianaBairroM2: number; diferencaPct: number; amostra: number } | null;
  /** De onde vem a leitura do preço: modelo hedônico, mediana do m² do bairro (com aviso) ou nenhuma. */
  metodoPreco: "hedonico" | "mediana_bairro" | "sem_base";
  hedonico: HedonicoExplicado | null;
  aviso: string | null;
  precoSugerido: number | null;
  reducaoSugeridaPct: number | null;
  gravidade: "alta" | "media";
  motivos: string[];
}

/**
 * Tempo de referência: percentil 75 dos dias que imóveis do mesmo grupo levaram para vender (do início no
 * mercado até a última atualização com status vendido), no bairro com 4+ casos, senão na cidade, senão o
 * valor configurado pela imobiliária.
 */
export function imoveisParados(
  imoveis: Imovel[],
  leads: Lead[],
  agora: Date,
  config: { diasReferencia: number; reducaoMaximaPct: number },
): ImovelParado[] {
  const vendidos = imoveis
    .filter((i) => i.status === "vendido" && i.finalidades.includes("venda"))
    .map((i) => {
      const ini = inicioNoMercado(i);
      return ini ? { i, dias: Math.round((i.atualizadoEm.getTime() - ini.getTime()) / DIA) } : null;
    })
    .filter((x): x is { i: Imovel; dias: number } => !!x && x.dias > 0 && x.dias < 3650);
  const mercado = indicadoresMercado(imoveis);
  const desde = agora.getTime() - 30 * DIA;
  const saida: ImovelParado[] = [];
  for (const i of imoveis) {
    if (i.status !== "publicado" || !i.finalidades.includes("venda")) continue;
    const preco = precoReferencia(i, "venda");
    const ini = inicioNoMercado(i);
    if (!preco || !ini) continue;
    const dias = Math.floor((agora.getTime() - ini.getTime()) / DIA);
    const grupo = GRUPO[i.tipo];
    const doGrupo = vendidos.filter((v) => GRUPO[v.i.tipo] === grupo);
    const doBairro = doGrupo.filter((v) => normalizarTexto(v.i.bairro) === normalizarTexto(i.bairro));
    let referencia = config.diasReferencia;
    let origem: ImovelParado["origemReferencia"] = "configuracao";
    let amostra = 0;
    if (doBairro.length >= 4) {
      referencia = Math.round(
        quantil(
          doBairro.map((v) => v.dias),
          0.75,
        ),
      );
      origem = "bairro";
      amostra = doBairro.length;
    } else if (doGrupo.length >= 4) {
      referencia = Math.round(
        quantil(
          doGrupo.map((v) => v.dias),
          0.75,
        ),
      );
      origem = "cidade";
      amostra = doGrupo.length;
    }
    if (dias <= referencia) continue;
    const meus = leads.filter((l) => l.imovelId === i.id && l.criadoEm.getTime() >= desde);
    const interesse = {
      pedidos: meus.length,
      visitas: meus.filter((l) => l.tipo === "visita" || l.status === "visita_agendada").length,
      propostas: meus.filter((l) => l.proposta).length,
    };
    const m = mercado.get(i.id) ?? null;
    const motivos = [
      `${dias} dias no mercado; parecidos ${origem === "bairro" ? "no bairro" : origem === "cidade" ? "na cidade" : "(referência configurada)"} vendem em até ${referencia} dias${amostra ? ` (75% de ${amostra} vendas)` : ""}.`,
    ];
    if (interesse.pedidos === 0) motivos.push("Nenhum pedido de informação ou visita nos últimos 30 dias.");
    else
      motivos.push(
        `${interesse.pedidos} pedido(s), ${interesse.visitas} visita(s) e ${interesse.propostas} proposta(s) em 30 dias.`,
      );
    let precoSugerido: number | null = null;
    let reducao: number | null = null;
    const piso = preco * (1 - config.reducaoMaximaPct / 100);
    const sugerir = (alvo: number) => {
      precoSugerido = arred(Math.max(alvo, piso));
      if (precoSugerido >= preco) precoSugerido = null;
      else reducao = Math.round(((preco - precoSugerido) / preco) * 1000) / 10;
    };
    const h = hedonicoDoImovel(i, imoveis);
    let metodoPreco: ImovelParado["metodoPreco"] = "sem_base";
    let aviso: string | null = null;
    if (h) {
      metodoPreco = "hedonico";
      const faixa = `${reais(h.faixa80.min)} a ${reais(h.faixa80.max)}`;
      const base = `estimativa ${reais(h.valorEstimado)} pelo modelo hedônico de ${h.amostra} anúncios do acervo (R² ${h.r2.toLocaleString("pt-BR")})`;
      if (preco > h.faixa80.max) {
        sugerir(h.valorEstimado);
        motivos.push(`O preço está acima da faixa de 80% (${faixa}); ${base}. Pesos: ${textoPesos(h)}.`);
      } else if (preco < h.faixa80.min)
        motivos.push(
          `O preço está abaixo da faixa de 80% (${faixa}); ${base}: revisar fotos, descrição e divulgação antes de mexer no preço.`,
        );
      else
        motivos.push(
          `O preço está dentro da faixa de 80% (${faixa}); ${base}: revisar fotos, descrição e divulgação antes de mexer no preço.`,
        );
      aviso = h.aviso;
    } else if (m) {
      metodoPreco = "mediana_bairro";
      aviso = `${SEM_AMOSTRA_HEDONICO}: comparação pela mediana do m² de ${m.amostra} parecidos no bairro. ${AVISO_HEDONICO}`;
      if (m.diferencaPct > 0) {
        const area = grupo === "terrenos" ? i.areaTerreno : i.areaConstruida;
        if (area) sugerir(m.medianaBairro * area);
        motivos.push(`O m² está ${m.diferencaPct}% acima da mediana de ${m.amostra} parecidos no bairro.`);
      } else
        motivos.push(
          `O preço do m² está ${Math.abs(m.diferencaPct)}% ${m.diferencaPct < 0 ? "abaixo" : "igual"} à mediana do bairro: revisar fotos, descrição e divulgação antes de mexer no preço.`,
        );
    } else {
      aviso = `${SEM_AMOSTRA_HEDONICO} e sem parecidos suficientes no bairro.`;
      motivos.push("Sem parecidos suficientes no bairro para comparar o preço.");
    }
    saida.push({
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro,
      precoAtual: preco,
      diasNoMercado: dias,
      tempoReferenciaDias: referencia,
      origemReferencia: origem,
      amostraReferencia: amostra,
      interesse30d: interesse,
      visualizacoes: i.visualizacoes,
      mercado: m
        ? { precoM2: m.precoM2, medianaBairroM2: m.medianaBairro, diferencaPct: m.diferencaPct, amostra: m.amostra }
        : null,
      metodoPreco,
      hedonico: h,
      aviso,
      precoSugerido,
      reducaoSugeridaPct: reducao,
      gravidade: dias > referencia * 1.5 || interesse.pedidos === 0 ? "alta" : "media",
      motivos,
    });
  }
  return saida.sort((a, b) => b.diasNoMercado / b.tempoReferenciaDias - a.diasNoMercado / a.tempoReferenciaDias);
}

// ---------------------------------------------------------------- captação pela demanda

export interface DemandaCaptacao {
  chave: string;
  frase: string;
  filtros: FiltrosBusca;
  encomendas: number;
  buscas: number;
  oferta: number;
  prioridade: number;
  ultimaEm: string;
  acao: string;
}

/** Perfil comparável: finalidade, grupo de tipo, bairro, quartos mínimos e faixa de preço (arredondada). */
function perfil(f: FiltrosBusca): { chave: string; filtros: FiltrosBusca } | null {
  const tipos = (f.tipos ?? []).slice().sort();
  const bairros = (f.bairros ?? []).map((b) => normalizarTexto(b)).sort();
  if (!tipos.length && !bairros.length && !f.precoMax && !f.quartosMin) return null;
  const faixa = f.precoMax ? Math.ceil(f.precoMax / 50_000) * 50_000 : undefined;
  const filtros: FiltrosBusca = {
    finalidade: f.finalidade,
    tipos: tipos.length ? (tipos as FiltrosBusca["tipos"]) : undefined,
    bairros: f.bairros?.length ? f.bairros : undefined,
    quartosMin: f.quartosMin || undefined,
    precoMax: faixa,
    ordem: "relevancia",
    pagina: 1,
    porPagina: 12,
  };
  return {
    chave: JSON.stringify([f.finalidade ?? "", tipos, bairros, f.quartosMin ?? 0, faixa ?? 0]),
    filtros,
  };
}

function descrever(f: FiltrosBusca): string {
  const p: string[] = [];
  p.push(f.tipos?.length ? f.tipos.map((t) => TIPOS_IMOVEL[t].nome.toLowerCase()).join(" ou ") : "imóvel");
  if (f.finalidade) p.push(f.finalidade === "venda" ? "à venda" : "para alugar");
  if (f.bairros?.length) p.push(`no ${f.bairros.join(", ")}`);
  if (f.quartosMin) p.push(`com ${f.quartosMin}+ quartos`);
  if (f.precoMax) p.push(`até R$ ${(f.precoMax / 1000).toLocaleString("pt-BR")} mil`);
  return p.join(" ");
}

/**
 * Agrupa encomendas (cliente identificado, pesa 3) e buscas do site (anônimas, pesa 1) dos últimos `dias`
 * pelo mesmo perfil e mostra só onde o acervo publicado atende menos de 3 imóveis.
 */
export function demandaParaCaptacao(
  buscas: RegistroBusca[],
  leads: Lead[],
  imoveis: Imovel[],
  agora: Date,
  dias = 60,
): DemandaCaptacao[] {
  const desde = agora.getTime() - dias * DIA;
  const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status) && i.status !== "reservado");
  const grupos = new Map<string, { filtros: FiltrosBusca; encomendas: Set<string>; buscas: number; ultima: Date }>();
  const somar = (f: FiltrosBusca, quando: Date, encomenda: string | null) => {
    const p = perfil(f);
    if (!p) return;
    const g = grupos.get(p.chave) ?? { filtros: p.filtros, encomendas: new Set<string>(), buscas: 0, ultima: quando };
    if (encomenda) g.encomendas.add(encomenda);
    else g.buscas++;
    if (quando > g.ultima) g.ultima = quando;
    grupos.set(p.chave, g);
  };
  for (const b of buscas) if (b.criadoEm.getTime() >= desde && b.total < 3) somar(b.filtros, b.criadoEm, null);
  for (const l of leads)
    if (
      l.tipo === "encomenda" &&
      l.encomenda &&
      l.criadoEm.getTime() >= desde &&
      !["ganho", "perdido"].includes(l.status)
    )
      // Conta a pessoa uma vez por perfil (pelo telefone normalizado), sem expor o telefone.
      somar(l.encomenda, l.criadoEm, createHash("sha256").update(l.telefone.replace(/\D/g, "")).digest("hex"));
  return [...grupos]
    .map(([chave, g]) => {
      const oferta = visiveis.filter((i) => atendeFiltros(i, g.filtros)).length;
      const prioridade = g.encomendas.size * 3 + g.buscas;
      return {
        chave: createHash("sha256").update(chave).digest("hex").slice(0, 16),
        frase: descrever(g.filtros),
        filtros: g.filtros,
        encomendas: g.encomendas.size,
        buscas: g.buscas,
        oferta,
        prioridade,
        ultimaEm: g.ultima.toISOString(),
        acao:
          oferta === 0
            ? `Captar: ${g.encomendas.size} cliente(s) com encomenda e ${g.buscas} busca(s) sem nenhum imóvel no acervo.`
            : `Captar mais: só ${oferta} imóvel(is) atende(m) ${g.encomendas.size + g.buscas} procura(s).`,
      };
    })
    .filter((d) => d.oferta < 3 && (d.encomendas > 0 || d.buscas >= 3))
    .sort((a, b) => b.prioridade - a.prioridade || b.ultimaEm.localeCompare(a.ultimaEm))
    .slice(0, 30);
}

// ---------------------------------------------------------------- valorização antes de anunciar

export interface AnaliseValorizacao {
  custoCentavos: number;
  itensAOrcar: number;
  precoAtual: number | null;
  mercado: { precoM2: number; medianaBairroM2: number; diferencaPct: number; amostra: number } | null;
  /** Mediana do m² dos parecidos do bairro × área (referência simples; null sem 4+ parecidos). */
  tetoPeloBairro: number | null;
  /** Teto usado na leitura: estimativa do modelo hedônico ou, sem modelo, a mediana do bairro. */
  teto: number | null;
  metodoTeto: "hedonico" | "mediana_bairro" | "sem_base";
  hedonico: HedonicoExplicado | null;
  espacoAteOTeto: number | null;
  aviso: string | null;
  leitura: string;
}

/**
 * Não estima valorização por melhoria (não há base para isso): mostra o custo e o espaço de preço até o que
 * imóveis com os mesmos atributos pedem no acervo (estimativa do modelo hedônico, com faixa de 80% e pesos).
 * Sem amostra para o modelo, usa a mediana do m² dos parecidos do bairro e avisa.
 */
export function analisarValorizacao(
  imovel: Imovel,
  todos: Imovel[],
  itens: { quantidade: number; precoUnitarioCentavos: number | null }[],
): AnaliseValorizacao {
  const custo = itens.reduce((s, i) => s + (i.precoUnitarioCentavos ?? 0) * i.quantidade, 0);
  const aOrcar = itens.filter((i) => i.precoUnitarioCentavos === null).length;
  const preco = precoReferencia(imovel, "venda");
  const m = indicadoresMercado(todos).get(imovel.id) ?? null;
  const area = GRUPO[imovel.tipo] === "terrenos" ? imovel.areaTerreno : imovel.areaConstruida;
  const tetoBairro = m && area ? arred(m.medianaBairro * area) : null;
  const h = hedonicoDoImovel(imovel, todos);
  const teto = h ? h.valorEstimado : tetoBairro;
  const metodoTeto: AnaliseValorizacao["metodoTeto"] = h
    ? "hedonico"
    : tetoBairro !== null
      ? "mediana_bairro"
      : "sem_base";
  const referencia = h
    ? `a estimativa do modelo hedônico (faixa de 80%: ${reais(h.faixa80.min)} a ${reais(h.faixa80.max)})`
    : "a mediana do bairro";
  const espaco = teto !== null && preco ? Math.max(0, teto - preco) : null;
  const custoReais = custo / 100;
  let leitura: string;
  if (teto === null || !preco)
    leitura = "Sem parecidos suficientes no acervo: a decisão fica com o corretor e o proprietário.";
  else if (espaco === 0)
    leitura = `O preço já está em ${referencia} ou acima: as melhorias ajudam a vender mais rápido, mas não há espaço para subir o preço.`;
  else if (custoReais > 0 && (espaco ?? 0) >= custoReais * 2)
    leitura = `Há espaço de até ${reais(espaco ?? 0)} até ${referencia}, mais que o dobro do custo: vale apresentar ao proprietário.`;
  else
    leitura = `O espaço até ${referencia} (${reais(espaco ?? 0)}) é pequeno perto do custo: priorize só o que impede a venda.`;
  if (h) leitura += ` Pesos do modelo: ${textoPesos(h)}.`;
  return {
    custoCentavos: custo,
    itensAOrcar: aOrcar,
    precoAtual: preco ?? null,
    mercado: m
      ? { precoM2: m.precoM2, medianaBairroM2: m.medianaBairro, diferencaPct: m.diferencaPct, amostra: m.amostra }
      : null,
    tetoPeloBairro: tetoBairro,
    teto,
    metodoTeto,
    hedonico: h,
    espacoAteOTeto: espaco,
    aviso: h
      ? h.aviso
      : tetoBairro !== null
        ? `${SEM_AMOSTRA_HEDONICO}: teto pela mediana do m² de ${m?.amostra ?? 0} parecidos no bairro. ${AVISO_HEDONICO}`
        : `${SEM_AMOSTRA_HEDONICO} e sem parecidos suficientes no bairro.`,
    leitura: aOrcar ? `${leitura} ${aOrcar} item(ns) ainda sem preço no catálogo: a Resolve orça na visita.` : leitura,
  };
}

// ---------------------------------------------------------------- negociação

export type LadoNegociacao = "comprador" | "proprietario";
export interface VersaoProposta {
  numero: number;
  lado: LadoNegociacao;
  valor: number;
  forma: "a_vista" | "financiamento" | "permuta" | "outro";
  condicoes: string;
  validaAte: string;
  assinadoPor: string;
  em: string;
}

/**
 * Sinal (arras) cobrado pelo provedor de cobrança da imobiliária (Asaas): Pix copia e cola, QR Code e fatura
 * vêm do provedor, nunca montados aqui. A confirmação chega só pelo webhook do provedor (token validado).
 */
export interface SinalPixNegociacao {
  valorReais: number;
  status: "pendente" | "confirmado" | "cancelado";
  provedor: "asaas";
  /** Id da cobrança no provedor. */
  cobrancaId: string;
  pixCopiaECola: string;
  /** Imagem do QR Code devolvida pelo provedor (data URL); vazia se o provedor não devolveu. */
  qrCodeUrl: string;
  faturaUrl: string;
  ambiente: "homologacao" | "producao";
  vencimento: string;
  geradoEm: string;
  geradoPor: string;
  confirmadoEm?: string | null;
  confirmadoPor?: string | null;
  pagamento?: { valorReais: number; data: string; evento: string } | null;
}

export interface Negociacao {
  id: string;
  imovelCodigo: string;
  imovelTitulo: string;
  precoAnunciado: number | null;
  leadId: string;
  status: "aguardando_proprietario" | "aguardando_comprador" | "aceita" | "recusada" | "expirada";
  versoes: VersaoProposta[];
  aceite: { lado: LadoNegociacao; assinadoPor: string; em: string; versao: number; hashSha256: string } | null;
  sinal?: SinalPixNegociacao | null;
  /** Valor do sinal combinado pela equipe ao criar a negociação (o comprador não escolhe o valor). */
  sinalPrevistoReais?: number | null;
  tokens: Record<LadoNegociacao, string>;
  criadaEm: string;
  criadaPor: string;
  atualizadaEm: string;
}

export const vezDe = (n: Negociacao): LadoNegociacao | null =>
  n.status === "aguardando_proprietario" ? "proprietario" : n.status === "aguardando_comprador" ? "comprador" : null;

export function hashAceite(n: Negociacao, v: VersaoProposta, lado: LadoNegociacao, nome: string, em: string) {
  return createHash("sha256")
    .update(JSON.stringify([n.id, n.imovelCodigo, v.numero, v.lado, v.valor, v.forma, v.condicoes, lado, nome, em]))
    .digest("hex");
}

/** Calcula o checksum CRC-16-CCITT (Polinômio 0x1021) do BR Code Pix conforme o Bacen. */
export function calcularCrc16Pix(payloadSemCrc: string): string {
  const polinomio = 0x1021;
  let crc = 0xffff;
  for (let i = 0; i < payloadSemCrc.length; i++) {
    crc ^= payloadSemCrc.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ polinomio) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function montarCampoTlv(tag: string, valor: string): string {
  const tamanho = valor.length.toString().padStart(2, "0");
  return `${tag}${tamanho}${valor}`;
}

/** Gera o payload oficial do Pix Copia e Cola (BR Code EMV) com validação CRC16. */
export function gerarPayloadPixCopiaECola(params: {
  chavePix: string;
  nomeRecebedor: string;
  cidadeRecebedor: string;
  valorReais: number;
  txid: string;
}): { payloadCompleto: string; crc16: string } {
  let payload = montarCampoTlv("00", "01");
  const gui = montarCampoTlv("00", "br.gov.bcb.pix");
  const chave = montarCampoTlv("01", params.chavePix);
  payload += montarCampoTlv("26", `${gui}${chave}`);
  payload += montarCampoTlv("52", "0000");
  payload += montarCampoTlv("53", "986");
  payload += montarCampoTlv("54", params.valorReais.toFixed(2));
  payload += montarCampoTlv("58", "BR");
  const nomeLimpo = params.nomeRecebedor
    .substring(0, 25)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  payload += montarCampoTlv("59", nomeLimpo);
  const cidadeLimpa = params.cidadeRecebedor
    .substring(0, 15)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  payload += montarCampoTlv("60", cidadeLimpa);
  const txidCampo = montarCampoTlv("05", params.txid.substring(0, 25));
  payload += montarCampoTlv("62", txidCampo);
  const payloadParaCrc = `${payload}6304`;
  const crc = calcularCrc16Pix(payloadParaCrc);
  return { payloadCompleto: `${payloadParaCrc}${crc}`, crc16: crc };
}

/** Valor do sinal: o informado pela equipe ou o previsto na negociação. Sem valor, null (não inventa percentual). */
export function valorDoSinal(n: Negociacao, informado?: number | null): number | null {
  const v = informado ?? n.sinalPrevistoReais ?? null;
  return v && v > 0 ? Math.round(v * 100) / 100 : null;
}

/** Referência externa da cobrança no provedor: site (para achar o tenant) + negociação. Sem dado pessoal. */
export const referenciaSinal = (site: string, negociacaoId: string) => `imob-sinal:${site}:${negociacaoId}`;
export function lerReferenciaSinal(ref: string): { site: string; negociacaoId: string } | null {
  const m = /^imob-sinal:([A-Za-z0-9_-]{1,60}):([0-9a-f-]{36})$/.exec(ref);
  return m ? { site: m[1] as string, negociacaoId: m[2] as string } : null;
}

/**
 * Aplica o aviso de pagamento do provedor. Idempotente: o sinal já confirmado não muda. Lança Error se a
 * cobrança do aviso não é a desta negociação.
 */
export function confirmarSinalPeloProvedor(
  n: Negociacao,
  pagamento: { cobrancaId: string; valorReais: number; data: string; evento: string },
  agora: Date,
): { negociacao: Negociacao; novo: boolean } {
  if (!n.sinal) throw new Error("Esta negociação não tem cobrança de sinal.");
  if (n.sinal.cobrancaId !== pagamento.cobrancaId) throw new Error("Cobrança não pertence a esta negociação.");
  if (n.sinal.status === "confirmado") return { negociacao: n, novo: false };
  // Pagamento parcial ou com valor divergente não confirma o sinal (o valor vem do provedor, nunca presumido).
  if (!Number.isFinite(pagamento.valorReais) || pagamento.valorReais + 0.005 < n.sinal.valorReais)
    throw new Error("Valor pago menor que o sinal cobrado: o sinal continua pendente.");
  const em = agora.toISOString();
  return {
    negociacao: {
      ...n,
      sinal: {
        ...n.sinal,
        status: "confirmado",
        confirmadoEm: em,
        confirmadoPor: "asaas_webhook",
        pagamento: { valorReais: pagamento.valorReais, data: pagamento.data, evento: pagamento.evento },
      },
      atualizadaEm: em,
    },
    novo: true,
  };
}

/** Aplica uma resposta do lado da vez. Lança Error com mensagem para o usuário. */
export function responder(
  n: Negociacao,
  lado: LadoNegociacao,
  r:
    | { acao: "aceitar"; nome: string }
    | { acao: "recusar"; nome: string }
    | {
        acao: "contrapropor";
        nome: string;
        valor: number;
        forma: VersaoProposta["forma"];
        condicoes: string;
        validadeDias: number;
      },
  agora: Date,
): Negociacao {
  if (["aceita", "recusada", "expirada"].includes(n.status)) throw new Error("Esta negociação já foi encerrada.");
  if (vezDe(n) !== lado) throw new Error("Agora é a vez da outra parte responder.");
  const ultima = n.versoes[n.versoes.length - 1] as VersaoProposta;
  const em = agora.toISOString();
  if (ultima.validaAte < em.slice(0, 10)) {
    return { ...n, status: "expirada", atualizadaEm: em };
  }
  if (r.acao === "aceitar")
    return {
      ...n,
      status: "aceita",
      sinal: n.sinal ?? null,
      aceite: {
        lado,
        assinadoPor: r.nome,
        em,
        versao: ultima.numero,
        hashSha256: hashAceite(n, ultima, lado, r.nome, em),
      },
      atualizadaEm: em,
    };
  if (r.acao === "recusar") return { ...n, status: "recusada", atualizadaEm: em };
  if (n.versoes.length >= 10) throw new Error("Limite de 10 versões: conversem com o corretor.");
  const validaAte = new Date(agora.getTime() + r.validadeDias * DIA).toISOString().slice(0, 10);
  const nova: VersaoProposta = {
    numero: ultima.numero + 1,
    lado,
    valor: r.valor,
    forma: r.forma,
    condicoes: r.condicoes,
    validaAte,
    assinadoPor: r.nome,
    em,
  };
  return {
    ...n,
    versoes: [...n.versoes, nova],
    status: lado === "comprador" ? "aguardando_proprietario" : "aguardando_comprador",
    atualizadaEm: em,
  };
}
