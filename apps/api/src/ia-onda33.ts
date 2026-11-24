/**
 * IA real para as rotas da onda 32 (Imobiliária e Resolve).
 *
 * A onda 32 entregou rotas que se apresentavam como IA, mas decidiam por palavra-chave, pelo nome do arquivo
 * da foto ou por um "embedding" feito de códigos de caracteres, e respondiam sem login. Este módulo:
 * - exige sessão da equipe e permissão em todas essas rotas (`criarProtecao`);
 * - liga cada função ao serviço de IA da plataforma: Cérebro (modelo próprio ou Vertex), embeddings bge-m3 com
 *   reordenação e o leitor de imagem;
 * - diz na resposta qual motor respondeu (`motor`, `iaReal`). Sem o serviço configurado, cai na regra e avisa,
 *   em vez de fingir.
 *
 * Nada de CPF, telefone ou e-mail vai para o modelo: os prompts levam só os dados do imóvel ou o texto do problema.
 */

import { createHash } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Proteção das rotas (sessão + permissão + empresa)
// =============================================================================================================

export interface EscopoEquipe {
  tenantId: string;
  empresaId: string;
  usuarioId: string;
  site: string;
}

export interface DepsProtecao {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
}

/** Monta o embrulho das rotas: sem sessão, 401; sem permissão, 403; dados inválidos, 400. */
export function criarProtecao(deps: DepsProtecao | undefined) {
  const escopo = async (req: FastifyRequest, permissoes: readonly string[] | null): Promise<EscopoEquipe> => {
    const s = deps ? await deps.sessao(req.headers.authorization) : null;
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (permissoes && !s.permissoes.includes("*") && !permissoes.some((p) => s.permissoes.includes(p)))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = deps ? await deps.site(s.site) : null;
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, site: s.site };
  };
  return (
    permissoes: readonly string[] | null,
    fn: (e: EscopoEquipe, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>,
  ) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(await escopo(req, permissoes), req, reply);
      } catch (e) {
        if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        throw e;
      }
    };
}

// =============================================================================================================
// Serviços de IA usados aqui
// =============================================================================================================

export interface RespostaModelo {
  texto: string;
  bloqueado?: boolean;
  exigeAprovacao?: boolean;
}

export interface IaOnda33 {
  /** Cérebro da plataforma: escolhe o modelo da tarefa (próprio primeiro, Vertex como reserva). */
  executar?: (p: { tenantId: string; empresaId: string; tarefa: string; prompt: string }) => Promise<RespostaModelo>;
  /** Embeddings auto-hospedados (bge-m3). */
  embeddings?: (textos: string[]) => Promise<number[][]>;
  /** Reordenação (bge-reranker-v2-m3). */
  reordenar?: (consulta: string, documentos: string[]) => Promise<Array<{ indice: number; nota: number }>>;
  /** Leitor de imagem (modelo de visão próprio ou Vertex). */
  leitorFotos?: { descricao: string; ler: (instrucao: string, dados: Uint8Array, mime: string) => Promise<string> };
  /** Baixa a foto do acervo para o leitor (só https, só imagem, tamanho limitado). */
  baixarImagem?: (url: string) => Promise<{ dados: Uint8Array; mime: string } | null>;
}

/** Acha o primeiro objeto ou lista JSON na resposta do modelo (que às vezes vem com texto ou ``` em volta). */
export function extrairJson<T>(texto: string): T | null {
  const limpo = texto.replace(/```(?:json)?/gi, "");
  const inicios = [limpo.indexOf("{"), limpo.indexOf("[")].filter((i) => i >= 0);
  if (inicios.length === 0) return null;
  const ini = Math.min(...inicios);
  const fim = Math.max(limpo.lastIndexOf("}"), limpo.lastIndexOf("]"));
  if (fim <= ini) return null;
  try {
    return JSON.parse(limpo.slice(ini, fim + 1)) as T;
  } catch {
    return null;
  }
}

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// =============================================================================================================
// 1. Busca semântica no acervo real
// =============================================================================================================

export interface ImovelBusca {
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  quartos: number;
  precoVenda?: number;
  precoAluguel?: number;
  descricao: string;
  caracteristicas: string[];
  atualizadoEm?: string;
}

export interface ResultadoBusca {
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  quartos: number;
  precoVenda: number | null;
  precoAluguel: number | null;
  /** 0 a 100: semelhança com o pedido (cosseno dos embeddings ou sobreposição de palavras). */
  nota: number;
  motivos: string[];
}

export interface RespostaBusca {
  consulta: string;
  motor: string;
  iaReal: boolean;
  acervoAvaliado: number;
  resultados: ResultadoBusca[];
}

export const textoImovel = (i: ImovelBusca) =>
  [i.titulo, i.tipo, `bairro ${i.bairro}`, `${i.quartos} quartos`, i.caracteristicas.join(", "), i.descricao]
    .filter(Boolean)
    .join(". ")
    .slice(0, 2000);

export function cosseno(a: number[], b: number[]): number {
  let p = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    p += (a[i] ?? 0) * (b[i] ?? 0);
    na += (a[i] ?? 0) ** 2;
    nb += (b[i] ?? 0) ** 2;
  }
  return na && nb ? p / Math.sqrt(na * nb) : 0;
}

/** Sobreposição de palavras (sem acento), usada quando não há serviço de embeddings. */
export function notaLexica(consulta: string, documento: string): number {
  const termos = new Set(
    normalizar(consulta)
      .split(" ")
      .filter((t) => t.length > 2),
  );
  if (termos.size === 0) return 0;
  const doc = new Set(normalizar(documento).split(" "));
  let acertos = 0;
  for (const t of termos)
    if (doc.has(t) || [...doc].some((d) => d.startsWith(t.slice(0, 5)) && t.length >= 5)) acertos++;
  return acertos / termos.size;
}

/** Motivos verificáveis do resultado (o que do pedido aparece no imóvel). */
export function motivosDaBusca(consulta: string, i: ImovelBusca): string[] {
  const c = normalizar(consulta);
  const m: string[] = [];
  if (i.bairro && c.includes(normalizar(i.bairro))) m.push(`No bairro ${i.bairro}`);
  if (i.tipo && c.includes(normalizar(i.tipo))) m.push(`Tipo ${i.tipo}`);
  const q = c.match(/(\d+)\s*(quartos?|dormitorios?|suites?)/);
  if (q && i.quartos >= Number(q[1])) m.push(`${i.quartos} quartos`);
  for (const car of i.caracteristicas) if (c.includes(normalizar(car))) m.push(car);
  return m.slice(0, 5);
}

const cacheVetores = new Map<string, number[]>();
const LIMITE_CACHE = 3000;
const chaveVetor = (t: string) => createHash("sha256").update(t).digest("hex");

async function vetores(ia: IaOnda33, textos: string[]): Promise<number[][]> {
  const faltam = textos.filter((t) => !cacheVetores.has(chaveVetor(t)));
  for (let i = 0; i < faltam.length; i += 32) {
    const lote = faltam.slice(i, i + 32);
    const vs = await ia.embeddings!(lote);
    lote.forEach((t, j) => {
      if (cacheVetores.size >= LIMITE_CACHE) cacheVetores.delete(cacheVetores.keys().next().value as string);
      cacheVetores.set(chaveVetor(t), vs[j] ?? []);
    });
  }
  return textos.map((t) => cacheVetores.get(chaveVetor(t)) ?? []);
}

export async function buscarNoAcervo(
  ia: IaOnda33,
  consulta: string,
  acervo: ImovelBusca[],
  limite: number,
): Promise<RespostaBusca> {
  const textos = acervo.map(textoImovel);
  let notas: number[];
  let motor: string;
  let iaReal = false;
  try {
    if (!ia.embeddings) throw new Error("sem embeddings");
    const [vc, ...vd] = await vetores(ia, [consulta, ...textos]);
    notas = vd.map((v) => Math.max(0, cosseno(vc ?? [], v)));
    motor = "embeddings bge-m3 (auto-hospedado)";
    iaReal = true;
  } catch {
    notas = textos.map((t) => notaLexica(consulta, t));
    motor = "palavras do pedido (serviço de embeddings não configurado)";
  }
  let ordem = notas.map((nota, i) => ({ i, nota })).sort((a, b) => b.nota - a.nota);
  if (iaReal && ia.reordenar && ordem.length > 1) {
    const topo = ordem.slice(0, Math.min(20, ordem.length));
    try {
      const r = await ia.reordenar(
        consulta,
        topo.map((o) => textos[o.i] ?? ""),
      );
      ordem = [...r.map((x) => ({ i: topo[x.indice]?.i ?? 0, nota: x.nota })), ...ordem.slice(topo.length)];
      motor += " + reordenação bge-reranker";
    } catch {
      // sem reordenação: fica a ordem dos embeddings
    }
  }
  const resultados = ordem
    .filter((o) => o.nota > 0)
    .slice(0, limite)
    .map(({ i, nota }) => {
      const im = acervo[i]!;
      return {
        codigo: im.codigo,
        titulo: im.titulo,
        tipo: im.tipo,
        bairro: im.bairro,
        quartos: im.quartos,
        precoVenda: im.precoVenda ?? null,
        precoAluguel: im.precoAluguel ?? null,
        nota: Math.round(Math.min(1, nota) * 1000) / 10,
        motivos: motivosDaBusca(consulta, im),
      };
    });
  return { consulta, motor, iaReal, acervoAvaliado: acervo.length, resultados };
}

// =============================================================================================================
// 2. Curadoria das fotos do imóvel (modelo de visão)
// =============================================================================================================

export const COMODOS = [
  "Fachada",
  "Sala",
  "Cozinha",
  "Quarto",
  "Suíte",
  "Banheiro",
  "Área de lazer",
  "Piscina",
  "Garagem",
  "Área externa",
  "Planta",
  "Outro",
] as const;
export type Comodo = (typeof COMODOS)[number];

export const INSTRUCAO_FOTO = `Você avalia fotos de anúncio imobiliário. Responda somente com JSON, sem texto em volta:
{"comodo": um de ${JSON.stringify(COMODOS)}, "nota": inteiro de 0 a 100 para a qualidade da foto no anúncio (luz, foco, enquadramento, arrumação), "boaParaCapa": true ou false, "problemas": lista com no máximo 3 problemas curtos em português}`;

export interface FotoAvaliada {
  url: string;
  comodo: Comodo;
  /** Nula quando a foto não passou pelo modelo de visão: sem visão, não há nota de qualidade. */
  nota: number | null;
  boaParaCapa: boolean;
  problemas: string[];
  origem: "modelo de visão" | "legenda ou nome do arquivo";
}

export interface RespostaFotos {
  motor: string;
  iaReal: boolean;
  fotos: FotoAvaliada[];
  capaSugerida: string | null;
  notaMedia: number | null;
  avisos: string[];
}

const ORDEM_GALERIA: Record<Comodo, number> = {
  Fachada: 1,
  Piscina: 2,
  "Área de lazer": 3,
  Sala: 4,
  Cozinha: 5,
  Suíte: 6,
  Quarto: 7,
  Banheiro: 8,
  Garagem: 9,
  "Área externa": 10,
  Planta: 11,
  Outro: 12,
};

/** Cômodo pela legenda ou pelo nome do arquivo: só o rótulo, sem nota de qualidade. */
export function comodoPorTexto(texto: string): Comodo {
  const t = normalizar(texto);
  const regras: Array<[Comodo, string[]]> = [
    ["Fachada", ["fachada", "frente"]],
    ["Piscina", ["piscina"]],
    ["Área de lazer", ["lazer", "gourmet", "churrasq"]],
    ["Sala", ["sala", "estar"]],
    ["Cozinha", ["cozinha"]],
    ["Suíte", ["suite"]],
    ["Quarto", ["quarto", "dormit"]],
    ["Banheiro", ["banheiro", "lavabo"]],
    ["Garagem", ["garagem", "vaga"]],
    ["Planta", ["planta"]],
    ["Área externa", ["quintal", "jardim", "externa"]],
  ];
  return regras.find(([, ps]) => ps.some((p) => t.includes(p)))?.[0] ?? "Outro";
}

export function lerAvaliacaoFoto(
  texto: string,
): Pick<FotoAvaliada, "comodo" | "nota" | "boaParaCapa" | "problemas"> | null {
  const j = extrairJson<{ comodo?: string; nota?: number; boaParaCapa?: boolean; problemas?: unknown }>(texto);
  if (!j || typeof j !== "object") return null;
  const comodo = (COMODOS as readonly string[]).includes(String(j.comodo)) ? (j.comodo as Comodo) : "Outro";
  const nota = Number.isFinite(Number(j.nota)) ? Math.max(0, Math.min(100, Math.round(Number(j.nota)))) : null;
  const problemas = Array.isArray(j.problemas)
    ? j.problemas
        .filter((p): p is string => typeof p === "string")
        .map((p) => p.slice(0, 120))
        .slice(0, 3)
    : [];
  return { comodo, nota, boaParaCapa: j.boaParaCapa === true, problemas };
}

export async function avaliarFotos(
  ia: IaOnda33,
  fotos: Array<{ url: string; legenda?: string }>,
  maximo = 12,
): Promise<RespostaFotos> {
  const avisos: string[] = [];
  const lote = fotos.slice(0, maximo);
  if (fotos.length > maximo) avisos.push(`Analisadas as ${maximo} primeiras de ${fotos.length} fotos.`);
  const comVisao = !!(ia.leitorFotos && ia.baixarImagem);
  if (!comVisao)
    avisos.push("Leitor de imagem não configurado: cômodo pela legenda ou pelo nome do arquivo, sem nota.");
  const avaliadas: FotoAvaliada[] = [];
  for (const f of lote) {
    const porTexto = (): FotoAvaliada => {
      const comodo = comodoPorTexto(`${f.legenda ?? ""} ${f.url.split("/").pop() ?? ""}`);
      return {
        url: f.url,
        comodo,
        nota: null,
        boaParaCapa: comodo === "Fachada" || comodo === "Piscina",
        problemas: [],
        origem: "legenda ou nome do arquivo",
      };
    };
    if (!comVisao) {
      avaliadas.push(porTexto());
      continue;
    }
    try {
      const img = await ia.baixarImagem!(f.url);
      if (!img) throw new Error("foto indisponível");
      const lido = lerAvaliacaoFoto(await ia.leitorFotos!.ler(INSTRUCAO_FOTO, img.dados, img.mime));
      if (!lido) throw new Error("resposta sem JSON");
      avaliadas.push({ url: f.url, ...lido, origem: "modelo de visão" });
    } catch {
      avisos.push(`Não consegui analisar uma foto com o modelo de visão; ficou a legenda ou o nome do arquivo.`);
      avaliadas.push(porTexto());
    }
  }
  avaliadas.sort((a, b) => ORDEM_GALERIA[a.comodo] - ORDEM_GALERIA[b.comodo] || (b.nota ?? 0) - (a.nota ?? 0));
  const notas = avaliadas.map((a) => a.nota).filter((n): n is number => n !== null);
  const capa =
    [...avaliadas].filter((a) => a.boaParaCapa).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0]?.url ??
    avaliadas[0]?.url ??
    null;
  const usouVisao = avaliadas.some((a) => a.origem === "modelo de visão");
  return {
    motor: usouVisao ? `modelo de visão (${ia.leitorFotos!.descricao})` : "legenda ou nome do arquivo",
    iaReal: usouVisao,
    fotos: avaliadas,
    capaSugerida: capa,
    notaMedia: notas.length ? Math.round(notas.reduce((s, n) => s + n, 0) / notas.length) : null,
    avisos: [...new Set(avisos)],
  };
}

// =============================================================================================================
// 3. Roteiro de vídeo para redes sociais (Cérebro)
// =============================================================================================================

export interface RoteiroVideo {
  titulo: string;
  duracaoSegundos: 30 | 60;
  gancho: string;
  cenas: Array<{ inicio: number; fim: number; imagem: string; locucao: string }>;
  chamadaFinal: string;
  hashtags: string[];
}

export function promptRoteiro(i: ImovelBusca, duracao: 30 | 60, cidade: string): string {
  return `Escreva o roteiro de um vídeo vertical de ${duracao} segundos (Reels/TikTok) para anunciar este imóvel em ${cidade}.
Use só os dados abaixo; não invente metragem, preço ou característica que não esteja aqui.
Imóvel: ${textoImovel(i)}
${i.precoVenda ? `Preço de venda: R$ ${i.precoVenda.toLocaleString("pt-BR")}` : ""}${i.precoAluguel ? ` Aluguel: R$ ${i.precoAluguel.toLocaleString("pt-BR")}` : ""}
Responda somente com JSON: {"titulo": "...", "gancho": "frase dos 3 primeiros segundos", "cenas": [{"inicio": 0, "fim": 5, "imagem": "o que filmar", "locucao": "o que falar"}], "chamadaFinal": "...", "hashtags": ["#..."]}
As cenas cobrem de 0 a ${duracao} segundos, sem buraco. No máximo 8 hashtags.`;
}

export function lerRoteiro(texto: string, duracao: 30 | 60): RoteiroVideo | null {
  const j = extrairJson<Partial<RoteiroVideo>>(texto);
  if (!j || typeof j.titulo !== "string" || !Array.isArray(j.cenas) || j.cenas.length === 0) return null;
  const cenas = j.cenas
    .map((c) => ({
      inicio: Math.max(0, Math.min(duracao, Number(c?.inicio) || 0)),
      fim: Math.max(0, Math.min(duracao, Number(c?.fim) || 0)),
      imagem: String(c?.imagem ?? "").slice(0, 300),
      locucao: String(c?.locucao ?? "").slice(0, 400),
    }))
    .filter((c) => c.fim > c.inicio && (c.imagem || c.locucao))
    .slice(0, 12);
  if (cenas.length === 0) return null;
  return {
    titulo: j.titulo.slice(0, 140),
    duracaoSegundos: duracao,
    gancho: String(j.gancho ?? "").slice(0, 200),
    cenas,
    chamadaFinal: String(j.chamadaFinal ?? "").slice(0, 200),
    hashtags: (Array.isArray(j.hashtags) ? j.hashtags : [])
      .filter((h): h is string => typeof h === "string")
      .map((h) => (h.startsWith("#") ? h : `#${h}`).replace(/\s+/g, ""))
      .slice(0, 8),
  };
}

// =============================================================================================================
// 4. Resolve: orçamento express (Cérebro escolhe os itens; o preço vem da tabela)
// =============================================================================================================

export interface ItemTabela {
  codigo: string;
  descricao: string;
  unidade: string;
  custoMaterialCentavos: number;
  custoMaoObraCentavos: number;
  categoria: string;
}

export interface EscolhaItens {
  itens: Array<{ codigo: string; quantidade: number }>;
  diagnostico: string;
  severidade: "Baixa" | "Média" | "Alta" | "Urgente";
  perguntas: string[];
}

export function promptOrcamento(descricao: string, tabela: ItemTabela[]): string {
  return `Você é o orçamentista da Resolve (pequenos reparos residenciais). Escolha, na tabela abaixo, os itens que resolvem o problema descrito pelo cliente.
Use somente códigos da tabela. Se nenhum item serve, devolva "itens": [] e pergunte o que falta.
Tabela (código | serviço | unidade):
${tabela.map((t) => `${t.codigo} | ${t.descricao} | ${t.unidade}`).join("\n")}
Problema descrito: """${descricao.slice(0, 1500)}"""
Responda somente com JSON: {"itens": [{"codigo": "...", "quantidade": número}], "diagnostico": "uma frase", "severidade": "Baixa" | "Média" | "Alta" | "Urgente", "perguntas": ["o que perguntar ao cliente para fechar o orçamento"]}`;
}

export function lerEscolhaItens(texto: string, tabela: ItemTabela[]): EscolhaItens | null {
  const j = extrairJson<Partial<EscolhaItens>>(texto);
  if (!j || !Array.isArray(j.itens)) return null;
  const codigos = new Set(tabela.map((t) => t.codigo));
  const itens = j.itens
    .map((x) => ({ codigo: String(x?.codigo ?? ""), quantidade: Math.round(Number(x?.quantidade) || 1) }))
    .filter((x) => codigos.has(x.codigo) && x.quantidade >= 1 && x.quantidade <= 500)
    .slice(0, 10);
  const sev = ["Baixa", "Média", "Alta", "Urgente"].includes(String(j.severidade))
    ? (j.severidade as EscolhaItens["severidade"])
    : "Média";
  return {
    itens,
    diagnostico: String(j.diagnostico ?? "").slice(0, 300),
    severidade: sev,
    perguntas: (Array.isArray(j.perguntas) ? j.perguntas : [])
      .filter((p): p is string => typeof p === "string")
      .map((p) => p.slice(0, 200))
      .slice(0, 4),
  };
}

export function precificar(
  escolha: EscolhaItens["itens"],
  tabela: ItemTabela[],
  bdiPct: number,
  deslocamentoCentavos: number,
) {
  const porCodigo = new Map(tabela.map((t) => [t.codigo, t]));
  const itens = escolha.map(({ codigo, quantidade }) => {
    const t = porCodigo.get(codigo)!;
    const custoDireto = (t.custoMaterialCentavos + t.custoMaoObraCentavos) * quantidade;
    const bdi = Math.round(custoDireto * (bdiPct / 100));
    return {
      codigo,
      descricao: t.descricao,
      unidade: t.unidade,
      quantidade,
      custoDiretoCentavos: custoDireto,
      bdiCentavos: bdi,
      totalCentavos: custoDireto + bdi,
    };
  });
  const subtotal = itens.reduce((s, i) => s + i.totalCentavos, 0);
  return { itens, deslocamentoCentavos, totalCentavos: subtotal + (itens.length ? deslocamentoCentavos : 0) };
}

// =============================================================================================================
// 5. Resolve: triagem da mensagem do cliente (Cérebro moderado + regra de segurança)
// =============================================================================================================

export const CATEGORIAS_TRIAGEM = [
  "eletrica",
  "hidraulica",
  "climatizacao",
  "alvenaria_pintura",
  "serralheria",
] as const;
export const URGENCIAS = ["baixa", "normal", "alta", "emergencia"] as const;

export interface TriagemModelo {
  categoria: (typeof CATEGORIAS_TRIAGEM)[number];
  urgencia: (typeof URGENCIAS)[number];
  resposta: string;
}

export function promptTriagem(mensagem: string): string {
  return `Você faz a triagem de pedidos de reparo residencial da Resolve, em Tangará da Serra (MT).
Classifique a mensagem do cliente e escreva uma resposta curta e educada pedindo o que falta para orçar (bairro, foto, melhor período).
Não prometa preço nem horário. Não peça CPF nem dados de pagamento.
Mensagem do cliente: """${mensagem.slice(0, 1500)}"""
Responda somente com JSON: {"categoria": um de ${JSON.stringify(CATEGORIAS_TRIAGEM)}, "urgencia": um de ${JSON.stringify(URGENCIAS)}, "resposta": "texto para o cliente"}`;
}

export function lerTriagem(texto: string): TriagemModelo | null {
  const j = extrairJson<Partial<TriagemModelo>>(texto);
  if (!j || typeof j.resposta !== "string" || !j.resposta.trim()) return null;
  return {
    categoria: (CATEGORIAS_TRIAGEM as readonly string[]).includes(String(j.categoria))
      ? (j.categoria as TriagemModelo["categoria"])
      : "hidraulica",
    urgencia: (URGENCIAS as readonly string[]).includes(String(j.urgencia))
      ? (j.urgencia as TriagemModelo["urgencia"])
      : "normal",
    resposta: j.resposta.slice(0, 1200),
  };
}
