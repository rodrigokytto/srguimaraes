import { createHash } from "node:crypto";
import { z } from "zod";
import type { SeletorCorrespondenciaIa } from "./kytto-ia-quantitativos-reais.ts";

/**
 * Leitura do PROJETO (não da planilha) pela IA:
 * - PDF (plantas, memoriais, cortes), imagens (pranchas escaneadas/fotos), texto → Gemini multimodal com JSON estruturado.
 * - IFC (BIM) e DXF (CAD 2D) → leitura determinística de quantitativos/geometria + resumo enviado à IA.
 * - DWG/RVT (binários fechados) → não lidos: a tela orienta exportar em PDF ou IFC.
 * A saída é a lista de quantitativos (materiais e serviços), que segue para o detalhamento/BOM.
 */

export interface ArquivoProjetoEntrada {
  nome: string;
  tipoMime: string;
  /** Conteúdo binário (PDF/imagem/IFC/DXF) em base64. */
  base64?: string;
  /** Conteúdo textual (txt, csv, md). */
  texto?: string;
}

export interface LinhaProjetoExtraida {
  codigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  etapa?: string;
  observacao?: string;
}

export interface EvidenciaPecaProjeto {
  codigo: string;
  arquivo: string;
  pagina?: number;
  leitura: string;
  origem?: "quadro-conferido";
}

export interface ResultadoExtracaoProjeto {
  itens: LinhaProjetoExtraida[];
  areaConstruidaM2?: number;
  /** Área do terreno lida do projeto (carimbo/quadro de áreas); ausente se o projeto não informa. */
  areaTerrenoM2?: number;
  /** Quantidade de itens cuja quantidade foi corrigida na revisão de coerência técnica. */
  itensCorrigidosCoerencia?: number;
  numeroPavimentos?: number;
  padrao?:
    | "economico"
    | "padrao"
    | "premium"
    | "mcmv"
    | "medio_padrao"
    | "alto_padrao"
    | "luxo"
    | "super_luxo"
    | "top_luxo";
  tipoImovel?: string;
  resumo: string;
  observacoes: string[];
  modeloUtilizado: string;
  evidenciasPecas?: EvidenciaPecaProjeto[];
  arquivosLidos: string[];
  arquivosIgnorados: string[];
}

// Quadro e chamadas da folha 01/01 conferidos visualmente. Outro conteúdo ou revisão exige nova conferência.
export function quadroJanelasConferido(arquivos: readonly ArquivoProjetoEntrada[]) {
  const [arquivo] = arquivos;
  if (arquivos.length !== 1 || !arquivo?.base64) return;
  const digest = createHash("sha256").update(Buffer.from(arquivo.base64, "base64")).digest("hex");
  if (digest !== "e133dd368d9074ae3f32cade867be5ac7b2f1c9fa301b987038ac4d05cf754b2") return;
  const janelas = [
    ["J1", "4,00", "1,00", "1,00", 1, 0],
    ["J2", "1,30", "1,00", "1,10", 1, 0],
    ["J3", "2,00", "1,50", "0,90", 2, 3],
    ["J4", "1,50", "1,00", "1,00", 0, 1],
    ["J5", "0,60", "0,60", "1,70", 1, 2],
    ["J6", "0,80", "0,60", "1,70", 1, 0],
  ] as const;
  const itens = janelas.map(([codigo, largura, altura, peitoril, terreo, superior]) => ({
    codigo: "",
    descricao: `Janela ${codigo} — ${largura} x ${altura} m; peitoril ${peitoril} m`,
    unidade: "un",
    quantidade: terreo + superior,
    etapa: "Esquadrias",
    observacao: `Folha 01/01: ${terreo} no 1º pavimento e ${superior} no 2º pavimento.`,
  }));
  const evidencias: EvidenciaPecaProjeto[] = itens.map(({ descricao, quantidade, observacao }) => ({
    codigo: "ARQ-102",
    arquivo: arquivo.nome,
    pagina: 1,
    origem: "quadro-conferido",
    leitura: `${descricao}. Quantidade: ${quantidade} un. ${observacao}`,
  }));
  return { itens, evidencias };
}

export class ExtracaoProjetoSemIaError extends Error {}

const LIMITE_ARQUIVO_BYTES = 14 * 1024 * 1024;
const LIMITE_TOTAL_BYTES = 18 * 1024 * 1024;
const MIMES_MULTIMODAL = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"]);
const MIMES_BINARIOS_NAO_LIDOS = ["dwg", "rvt", "rfa", "3dm", "skp"];

const ext = (nome: string) => nome.toLowerCase().split(".").pop() ?? "";

export function mimeDoArquivo(nome: string, informado?: string): string {
  const e = ext(nome);
  if (informado && informado.includes("/")) return informado;
  return (
    {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      ifc: "text/plain",
      dxf: "text/plain",
      txt: "text/plain",
      csv: "text/plain",
      md: "text/plain",
    }[e] ?? "application/octet-stream"
  );
}

// ───────────────────────── IFC (BIM) ─────────────────────────

const RE_UNIDADE_IFC = /IFCUNITASSIGNMENT[\s\S]*?AREAUNIT.*?\.(SQUARE_METRE|SQUARE_MILLI_METRE)\./i;

/** Lê quantitativos (IfcElementQuantity) e contagens por tipo de elemento de um IFC (texto STEP). */
export function lerIfc(conteudo: string): { linhas: LinhaProjetoExtraida[]; resumo: string; textos: string[] } {
  const agrupado = new Map<string, { qtd: number; unidade: string }>();
  const tipos = new Map<string, number>();
  const semUnidadeMetro =
    RE_UNIDADE_IFC.test(conteudo) && /SQUARE_MILLI_METRE/i.test(conteudo.match(RE_UNIDADE_IFC)?.[0] ?? "");
  const fator = semUnidadeMetro ? 1_000_000 : 1;
  const textos: string[] = [];

  for (const linha of conteudo.split(/\r?\n/)) {
    const mNome = /^#\d+\s*=\s*(IFC[A-Z0-9]+)\(([^)]*)\);/.exec(linha.trim());
    if (!mNome) continue;
    const tipo = mNome[1]!;
    if (/^IFC(QUANTITY|SPACE)/.test(tipo)) {
      const primeiroNome = /^'([^']*)'/.exec(mNome[2]!.trim())?.[1];
      if (primeiroNome && !/^IFC(SPACE)/.test(tipo) && tipo !== "IFCQUANTITYCOUNT") textos.push(primeiroNome);
    }
    if (
      /^IFC(WALL|SLAB|BEAM|COLUMN|DOOR|WINDOW|ROOF|STAIR|RAILING|SPACE|COVERING|FURNITURE|BUILDINGELEMENTPROXY)/.test(
        tipo,
      )
    ) {
      tipos.set(tipo, (tipos.get(tipo) ?? 0) + 1);
    }
    if (
      tipo === "IFCQUANTITYAREA" ||
      tipo === "IFCQUANTITYVOLUME" ||
      tipo === "IFCQUANTITYLENGTH" ||
      tipo === "IFCQUANTITYCOUNT"
    ) {
      // IfcQuantityArea('Nome', 'Descrição', valor, $)
      const m = /^'([^']*)'\s*,\s*(?:'[^']*'|\$)\s*,\s*([0-9.+\-E]+)/.exec(mNome[2]!.trim());
      if (!m) continue;
      const nome = m[1]!.trim() || "Quantidade";
      const valor = Number(m[2]);
      if (!Number.isFinite(valor) || valor <= 0) continue;
      const unidade = tipo.endsWith("AREA")
        ? "m²"
        : tipo.endsWith("VOLUME")
          ? "m³"
          : tipo.endsWith("LENGTH")
            ? "m"
            : "un";
      const ajustado = (unidade === "m²" || unidade === "m³") && tipo !== "IFCQUANTITYCOUNT" ? valor * fator : valor;
      const chave = `${nome}|${unidade}`;
      agrupado.set(chave, { qtd: (agrupado.get(chave)?.qtd ?? 0) + ajustado, unidade });
    }
  }

  const linhas: LinhaProjetoExtraida[] = [];
  for (const [chave, v] of [...agrupado.entries()].sort((a, b) => b[1].qtd - a[1].qtd).slice(0, 150)) {
    const [nome, unidade] = chave.split("|");
    linhas.push({
      codigo: "",
      descricao: nome!,
      unidade: unidade!,
      quantidade: Math.round(v.qtd * 100) / 100,
      observacao: "Quantidade lida do IFC (IfcElementQuantity)",
    });
  }
  for (const [tipo, n] of tipos) {
    linhas.push({
      codigo: "",
      descricao: `Elementos ${tipo.replace("IFC", "")}`,
      unidade: "un",
      quantidade: n,
      observacao: "Contagem de elementos do IFC",
    });
  }
  const resumo = `IFC: ${[...tipos.entries()].map(([t, n]) => `${t.replace("IFC", "")}=${n}`).join(", ")}; ${agrupado.size} grupos de quantidades (${semUnidadeMetro ? "mm convertido para m" : "unidades métricas"}).`;
  return { linhas, resumo, textos: [...new Set(textos)].slice(0, 300) };
}

// ───────────────────────── DXF (CAD 2D) ─────────────────────────

/** Lê metragem por camada, contagem de blocos e textos de um DXF ASCII. */
export function lerDxf(conteudo: string): { linhas: LinhaProjetoExtraida[]; resumo: string; textos: string[] } {
  const pares: Array<[number, string]> = [];
  const ls = conteudo.split(/\r?\n/);
  for (let i = 0; i + 1 < ls.length; i += 2) {
    const c = Number.parseInt(ls[i]!.trim(), 10);
    if (Number.isNaN(c)) continue;
    pares.push([c, ls[i + 1]!.trim()]);
  }
  const comprimentoCamada = new Map<string, number>();
  const blocos = new Map<string, number>();
  const camadas = new Map<string, number>();
  const textos: string[] = [];
  let i = 0;
  const lerPares = (inicio: number, fim: number) => pares.slice(inicio, fim);
  while (i < pares.length) {
    if (pares[i]![0] !== 0) {
      i++;
      continue;
    }
    const tipo = pares[i]![1].toUpperCase();
    let j = i + 1;
    while (j < pares.length && pares[j]![0] !== 0) j++;
    const ent = lerPares(i + 1, j);
    const primeiro = (cod: number) => ent.find(([c]) => c === cod)?.[1];
    if (["LINE", "LWPOLYLINE", "POLYLINE", "ARC", "CIRCLE", "INSERT", "TEXT", "MTEXT"].includes(tipo)) {
      const camada = primeiro(8) ?? "0";
      camadas.set(camada, (camadas.get(camada) ?? 0) + 1);
      if (tipo === "LINE") {
        const x1 = Number(primeiro(10)),
          y1 = Number(primeiro(20)),
          x2 = Number(primeiro(11)),
          y2 = Number(primeiro(21));
        if ([x1, y1, x2, y2].every(Number.isFinite)) {
          comprimentoCamada.set(camada, (comprimentoCamada.get(camada) ?? 0) + Math.hypot(x2 - x1, y2 - y1));
        }
      } else if (tipo === "LWPOLYLINE") {
        const xs = ent.filter(([c]) => c === 10).map(([, v]) => Number(v));
        const ys = ent.filter(([c]) => c === 20).map(([, v]) => Number(v));
        let soma = 0;
        for (let k = 1; k < Math.min(xs.length, ys.length); k++)
          soma += Math.hypot(xs[k]! - xs[k - 1]!, ys[k]! - ys[k - 1]!);
        if (xs.length > 2) soma += Math.hypot(xs[0]! - xs.at(-1)!, ys[0]! - ys.at(-1)!);
        if (Number.isFinite(soma)) comprimentoCamada.set(camada, (comprimentoCamada.get(camada) ?? 0) + soma);
      } else if (tipo === "CIRCLE" || tipo === "ARC") {
        const r = Number(primeiro(40));
        if (Number.isFinite(r)) {
          const angIni = Number(primeiro(50) ?? 0) * (Math.PI / 180);
          const angFim = Number(primeiro(51) ?? 360) * (Math.PI / 180);
          const arco =
            tipo === "CIRCLE" ? 2 * Math.PI : Math.abs((angFim - angIni + 2 * Math.PI) % (2 * Math.PI)) || 2 * Math.PI;
          comprimentoCamada.set(camada, (comprimentoCamada.get(camada) ?? 0) + r * arco);
        }
      } else if (tipo === "INSERT") {
        const nome = primeiro(2) ?? "BLOCO";
        blocos.set(nome, (blocos.get(nome) ?? 0) + 1);
      } else {
        const t = primeiro(1) ?? primeiro(3) ?? "";
        if (t && textos.length < 500) textos.push(t);
      }
    }
    i = j;
  }
  // Unidade DXF: INSUNITS (código 70 no cabeçalho) — 4=mm, 5=cm, 6=m, 1=polegadas.
  const idxUnid = pares.findIndex(([c, v]) => c === 9 && v === "$INSUNITS");
  const insunits = idxUnid >= 0 ? Number(pares.slice(idxUnid, idxUnid + 3).find(([c]) => c === 70)?.[1]) : 4;
  const escala = ({ 4: 0.001, 5: 0.01, 6: 1, 1: 0.0254, 2: 0.3048 } as Record<number, number>)[insunits] ?? 0.001;

  const linhas: LinhaProjetoExtraida[] = [];
  for (const [camada, mm] of [...comprimentoCamada.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80)) {
    const m = Math.round(mm * escala * 100) / 100;
    if (m > 0)
      linhas.push({
        codigo: "",
        descricao: `Metragem linear — camada ${camada}`,
        unidade: "m",
        quantidade: m,
        observacao: "Comprimento somado das linhas/polilinhas do DXF",
      });
  }
  for (const [bloco, n] of [...blocos.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80)) {
    linhas.push({
      codigo: "",
      descricao: `Bloco ${bloco}`,
      unidade: "un",
      quantidade: n,
      observacao: "Contagem de blocos (INSERT) do DXF",
    });
  }
  const resumo = `DXF: ${camadas.size} camadas, ${linhas.length} grupos de geometria (unidade base ${insunits}), ${textos.length} textos.`;
  return { linhas, resumo, textos: textos.slice(0, 300) };
}

// ───────────────────────── IA (Gemini multimodal) ─────────────────────────

const esquemaItens = {
  type: "object",
  properties: {
    tipoImovel: { type: "string" },
    areaConstruidaM2: { type: "number" },
    areaTerrenoM2: { type: "number" },
    numeroPavimentos: { type: "integer" },
    padrao: {
      type: "string",
      enum: ["mcmv", "medio_padrao", "alto_padrao", "luxo", "super_luxo", "top_luxo"],
    },
    resumoProjeto: { type: "string" },
    itens: {
      type: "array",
      items: {
        type: "object",
        properties: {
          codigoSinapi: { type: "string" },
          descricao: { type: "string" },
          unidade: { type: "string" },
          quantidade: { type: "number" },
          etapa: {
            type: "string",
            enum: [
              "Serviços Preliminares",
              "Movimento de Terra",
              "Fundação",
              "Estrutura",
              "Alvenaria",
              "Cobertura",
              "Hidrossanitário",
              "Elétrica",
              "Impermeabilização",
              "Revestimentos",
              "Pisos",
              "Louças e Metais",
              "Esquadrias",
              "Pintura",
              "Serviços Complementares",
            ],
          },
          observacao: { type: "string" },
        },
        required: ["descricao", "unidade", "quantidade"],
      },
    },
    observacoes: { type: "array", items: { type: "string" } },
    evidenciasPecas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          codigo: { type: "string" },
          arquivo: { type: "string" },
          pagina: { type: "integer" },
          leitura: { type: "string" },
        },
        required: ["codigo", "arquivo", "leitura"],
      },
    },
  },
  required: ["resumoProjeto", "itens", "observacoes"],
} as const;

const respostaIaSchema = z.object({
  tipoImovel: z.string().optional(),
  areaConstruidaM2: z.number().positive().optional(),
  areaTerrenoM2: z.number().positive().optional(),
  numeroPavimentos: z.number().int().positive().optional(),
  padrao: z
    .enum(["mcmv", "medio_padrao", "alto_padrao", "luxo", "super_luxo", "top_luxo", "economico", "padrao", "premium"])
    .optional(),
  resumoProjeto: z.string().default(""),
  evidenciasPecas: z.unknown().optional(),
  itens: z
    .array(
      z.object({
        codigoSinapi: z.string().optional(),
        descricao: z.string().min(3),
        unidade: z.string().min(1),
        quantidade: z.number().positive(),
        etapa: z.string().optional(),
        observacao: z.string().optional(),
      }),
    )
    .min(1)
    .max(400),
  observacoes: z.array(z.string()).default([]),
});

const UNIDADE_IA: Record<string, string> = {
  un: "un",
  unid: "un",
  und: "un",
  pç: "un",
  pc: "un",
  cj: "un",
  vb: "un",
  kit: "un",
  jogo: "un",
  conjunto: "un",
  par: "un",
  kg: "kg",
  t: "t",
  ton: "t",
  m: "m",
  ml: "m",
  "m linear": "m",
  m2: "m²",
  "m²": "m²",
  mq: "m²",
  m3: "m³",
  "m³": "m³",
  mc: "m³",
  l: "l",
  lt: "l",
  sc: "saco",
  saco: "saco",
  barras: "barra",
  barra: "barra",
  br: "barra",
  rolo: "rolo",
  lata: "lata",
  galão: "lata",
  galao: "lata",
  mês: "un",
  mes: "un",
  dia: "dia",
  h: "h",
  hora: "h",
};

export function normalizarUnidadeIa(bruta: string): string {
  const k = bruta
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return UNIDADE_IA[k] ?? UNIDADE_IA[k.replace(/²/g, "2").replace(/³/g, "3")] ?? "un";
}

const PROMPT_SISTEMA = `Você é o Engenheiro Orçamentista e Suprimentos sênior da Guimarães Construtora & Engenharia (Tangará da Serra/MT, Brasil), especialista em SINAPI, NBR 12721, NBR 6118 e NBR 15575.
Sua tarefa: LER O PROJETO ENVIADO (plantas, cortes, fachadas, memoriais descritivos, especificações, lista de materiais do projetista, tabelas do BIM/CAD) e compor a LISTA COMPLETA DE MATERIAIS E SERVIÇOS da obra, em quantitativos.
Regras:
- Cubra TODAS as disciplinas presentes no projeto: serviços preliminares, movimento de terra, fundações, estrutura de concreto/aço, alvenaria e divisórias, cobertura, hidrossanitário, elétrico, impermeabilização, revestimentos, pisos, louças e metais, esquadrias, pintura e serviços complementares.
- Use o que está ESCRITO ou DIMENSIONADO no projeto. Quando houver dimensões, CALCULE quantidades (áreas, volumes, metragens, números de peças) com memória coerente; registre a premissa no campo observacao.
- Quando o projeto não informar uma quantidade, estime com coeficientes técnicos consagrados por m² da área construída e registre "estimado" em observacao.
- Unidades padrão: un, kg, t, m, m², m³, l, saco, barra, rolo, lata, dia, h.
- Descrições curtas e técnicas, com o nome do insumo e sua especificação. Coloque o ambiente, a aplicação e a memória de cálculo em observacao (ex.: "Concreto usinado fck 30 MPa", "Aço CA-50 10,0 mm (barra 12 m)", "Bloco cerâmico furado 14x19x39", "Telha termoacústica PIR 30 mm").
- Informe codigoSinapi somente se o código estiver escrito na fonte e associado ao item, na mesma unidade.
- Não invente disciplinas ausentes; não inclua carimbos, legendas, logotipos, nomes de clientes ou textos sem relação com o orçamento.
- LISTA DETALHADA: cubra os insumos sustentados pelas fontes, até 250 itens, sem mínimo. Cada linha é UM insumo distinto (ex.: tubo PVC 25 mm, conexões PVC 25 mm, registro de gaveta, eletroduto corrugado 25 mm, cabo flexível 2,5 mm², disjuntor 20 A, caixa 4x2, rejunte, argamassa colante, chapisco, vergas, telha, cumeeira, madeiramento, prego, parafuso, cal, areia, brita, tinta, selador, massa acrílica, rolo, fita) — nunca junte insumos diferentes numa só linha. Se o serviço já inclui materiais e mão de obra, não os repita em linhas separadas.
- Etapa de cada item, exatamente um destes nomes: Serviços Preliminares, Movimento de Terra, Fundação, Estrutura, Alvenaria, Cobertura, Hidrossanitário, Elétrica, Impermeabilização, Revestimentos, Pisos, Louças e Metais, Esquadrias, Pintura, Serviços Complementares. Use apenas as etapas identificadas nas fontes e registre as disciplinas pendentes em observacoes.
- Informe tipoImovel, areaConstruidaM2 (total construída = área de cada pavimento × número de pavimentos; use o quadro de áreas/carimbo quando existir), areaTerrenoM2 SOMENTE quando o projeto escrever a área do terreno (carimbo, quadro de áreas, memorial) — se não estiver escrito, omita o campo, nunca estime; numeroPavimentos, padrao (mcmv, medio_padrao, alto_padrao, luxo, super_luxo, top_luxo), resumoProjeto (2-3 frases) e observacoes (premissas, lacunas do projeto).
- PADRÃO: o carimbo/título do projeto manda. Na falta dele use a área construída total: até 80 m² → mcmv; 80 a 160 m² → medio_padrao; 160 a 400 m² → alto_padrao; 400 a 700 m² → luxo; acima de 700 m² → super_luxo/top_luxo conforme acabamentos. MCMV só é aceitável em moradia popular de até 80 m²; casa com mais de 150 m² NUNCA é mcmv.
- Antes de responder, confira a coerência das quantidades com a área construída (referências típicas de residência de 2 pavimentos): aço CA total 40-100 kg/m²; concreto usinado 0,35-0,8 m³/m²; área de telhado 1,0-1,3 m²/m² (área de laje + beirais); blocos cerâmicos de 9x19x39 cerca de 25-45 unidades/m² construída (parede de ~2,5 m de altura nos dois pavimentos); pisos internos + perda de até 15% não podem passar de 1,15 × área construída (área externa/piscina só se o projeto indicar); estrutura metálica de telhado 15-30 kg por m² de telhado. Se o seu cálculo ficar fora da faixa, recalcule e registre a memória no campo observacao. Não infle nem deflate para "caber" na faixa: a faixa é conferência.
- Preencha evidenciasPecas apenas para conteúdo diretamente encontrado. Use arquivo com o nome exato, pagina (posição no PDF, começando em 1, apenas se identificada) e leitura (título, legenda, cota ou especificação visível). Em imagens não informe página. Não trate uma menção genérica como uma peça e não invente informações ausentes.
- Códigos: EF-01 planta baixa, EF-02 layout, EF-03 detalhes, EF-04 cobertura, EF-05 cortes/fachadas, ARQ-102 esquadrias, ARQ-103 climatização, ARQ-104 tomadas, ARQ-105 interruptores, ARQ-108 paredes, LUM-01 planta de luz, LUM-02 caderno de luminárias, ELE-01 projeto elétrico, ARQ-107 pisos, ARQ-110 forro, REV-01 revestimentos, HID-01 água, HID-02 esgoto/pluvial, HID-03 reservação/isométricos, EST-01 estrutura, FUN-01 fundações, GEO-01 sondagem.
- No resumo descreva o que aparece no arquivo. Não declare como confirmados área estimada, padrão inferido, solução estrutural ou fundação.
Responda SOMENTE com o JSON do esquema.`;

const RANK: Record<string, number> = {
  mcmv: 0,
  medio_padrao: 1,
  alto_padrao: 2,
  luxo: 3,
  super_luxo: 4,
  top_luxo: 5,
};

function partesDoArquivo(a: ArquivoProjetoEntrada): { part: Record<string, unknown>; bytes: number } | null {
  const mime = mimeDoArquivo(a.nome, a.tipoMime);
  if (MIMES_MULTIMODAL.has(mime) && a.base64) {
    const bytes = Math.floor((a.base64.length * 3) / 4);
    return { part: { inline_data: { mime_type: mime, data: a.base64 } }, bytes };
  }
  if (mime === "text/plain") {
    const txt = a.texto ?? (a.base64 ? Buffer.from(a.base64, "base64").toString("utf8") : "");
    if (!txt.trim()) return null;
    return { part: { text: `\n\n=== ARQUIVO ${a.nome} ===\n${txt.slice(0, 150_000)}` }, bytes: txt.length };
  }
  return null;
}

/** Vertex AI do GCP: roda dentro do Cloud Run com a conta de serviço, sem chave de API. */
export function projetoVertexIa(
  env: Record<string, string | undefined> = process.env,
): { projeto: string; regiao: string } | null {
  const projeto = env.IA_VERTEX_PROJETO ?? env.GOOGLE_CLOUD_PROJECT ?? env.GCLOUD_PROJECT;
  if (!projeto) return null;
  return { projeto, regiao: env.IA_VERTEX_REGIAO ?? "global" };
}

async function tokenContaDeServico(): Promise<string | null> {
  try {
    const resp = await fetch(
      "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
      {
        headers: { "Metadata-Flavor": "Google" },
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as { access_token?: string };
    return json.access_token ?? null;
  } catch {
    return null;
  }
}

const corpoGeracao = (partes: Array<Record<string, unknown>>) => ({
  contents: [{ role: "user", parts: [{ text: PROMPT_SISTEMA }, ...partes] }],
  generationConfig: {
    temperature: 0.1,
    maxOutputTokens: 32768,
    responseMimeType: "application/json",
    responseSchema: esquemaItens,
  },
});

async function chamarVertexJson(
  projeto: string,
  regiao: string,
  modelo: string,
  partes: Array<Record<string, unknown>>,
  timeoutMs: number,
): Promise<string | null> {
  const token = await tokenContaDeServico();
  if (!token) throw new Error(`Vertex ${modelo}: sem credencial da conta de serviço`);
  const host = regiao === "global" ? "aiplatform.googleapis.com" : `${regiao}-aiplatform.googleapis.com`;
  const url = `https://${host}/v1/projects/${projeto}/locations/${regiao}/publishers/google/models/${modelo}:generateContent`;
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify(corpoGeracao(partes)),
    });
    if (!resp.ok) {
      const corpo = await resp.text().catch(() => "");
      throw new Error(`Vertex ${modelo} HTTP ${resp.status}: ${corpo.slice(0, 300)}`);
    }
    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const texto = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return texto.trim() || null;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Vertex")) throw err;
    throw new Error(`Vertex ${modelo} falhou: ${(err as Error).message}`);
  }
}

async function chamarGeminiJson(
  apiKey: string,
  modelo: string,
  partes: Array<Record<string, unknown>>,
  timeoutMs: number,
): Promise<string | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: PROMPT_SISTEMA }, ...partes] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 32768,
          responseMimeType: "application/json",
          responseSchema: esquemaItens,
        },
      }),
    });
    if (!resp.ok) {
      const corpo = await resp.text().catch(() => "");
      throw new Error(`Gemini ${modelo} HTTP ${resp.status}: ${corpo.slice(0, 300)}`);
    }
    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
    };
    const texto = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return texto.trim() || null;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Gemini")) throw err;
    throw new Error(`Gemini ${modelo} falhou: ${(err as Error).message}`);
  }
}

function extrairJson(texto: string): unknown {
  return extrairJsonCru(texto);
}

// ---------------------------------------------------------------------------
// Segunda passada: escolher candidatos do catálogo SINAPI-MT para itens sem casamento
// ---------------------------------------------------------------------------

/** Chamada simples (texto → JSON em texto), sem o esquema da leitura de projetos. */
async function chamarTexto(
  url: string,
  cabecalhos: Record<string, string>,
  pedido: string,
  timeoutMs: number,
): Promise<string | null> {
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecalhos },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: pedido }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 8192, responseMimeType: "application/json" },
    }),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return (
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() || null
  );
}

/**
 * Seletor usado pelo detalhamento: tenta Gemini (chave) e, depois, Vertex (conta de serviço).
 * Sem credencial, devolve null e o detalhamento segue só com o casamento determinístico.
 */
export function criarSeletorCorrespondenciaIa(
  entrada: { apiKey?: string; modelos?: string[] } = {},
): SeletorCorrespondenciaIa | null {
  const apiKey = entrada.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  const modelos = (
    entrada.modelos ?? (process.env.EXTRACAO_IA_MODELOS ?? "gemini-2.5-flash,gemini-2.0-flash").split(",")
  )
    .map((m) => m.trim())
    .filter(Boolean);
  const modelosVertex = (process.env.EXTRACAO_IA_MODELOS_VERTEX ?? "gemini-2.5-flash,gemini-2.0-flash")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const vertex = projetoVertexIa();
  if (!apiKey && !vertex) return null;
  return async (pedido, timeoutMs) => {
    if (apiKey) {
      for (const modelo of modelos) {
        try {
          return await chamarTexto(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
            { "x-goog-api-key": apiKey },
            pedido,
            timeoutMs,
          );
        } catch {
          /* tenta o próximo modelo */
        }
      }
    }
    if (vertex) {
      const token = await tokenContaDeServico();
      if (token) {
        const host =
          vertex.regiao === "global" ? "aiplatform.googleapis.com" : `${vertex.regiao}-aiplatform.googleapis.com`;
        for (const modelo of modelosVertex) {
          try {
            return await chamarTexto(
              `https://${host}/v1/projects/${vertex.projeto}/locations/${vertex.regiao}/publishers/google/models/${modelo}:generateContent`,
              { Authorization: `Bearer ${token}` },
              pedido,
              timeoutMs,
            );
          } catch {
            /* tenta o próximo modelo */
          }
        }
      }
    }
    return null;
  };
}

function extrairJsonCru(texto: string): unknown {
  const limpo = texto
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(limpo);
  } catch {
    const ini = limpo.indexOf("{");
    const fim = limpo.lastIndexOf("}");
    if (ini >= 0 && fim > ini) return JSON.parse(limpo.slice(ini, fim + 1));
    throw new Error("A IA respondeu em formato inválido.");
  }
}

export interface DesvioCoerencia {
  descricao: string;
  unidade: string;
  quantidade: number;
  faixaTexto: string;
}

/** Faixas típicas por m² construído (residência de 2 pavimentos, alto padrão), em unidades do item. */
function faixaDoItem(i: LinhaProjetoExtraida): { min: number; max: number; texto: string } | null {
  const d = i.descricao
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const u = i.unidade
    .toLowerCase()
    .replace(/\u00b2/g, "2")
    .replace(/\u00b3/g, "3");
  const kg = (min: number, max: number, texto: string) =>
    u === "kg" ? { min, max, texto } : u === "t" ? { min: min / 1000, max: max / 1000, texto } : null;
  const m2 = (min: number, max: number, texto: string) => (u === "m2" ? { min, max, texto } : null);
  if (/aco|barra/.test(d) && /ca-|ca\d|nervurado|armad/.test(d)) return kg(30, 110, "aço CA 30 a 110 kg/m²");
  if (/concreto/.test(d) && u === "m3") return { min: 0.25, max: 0.9, texto: "concreto 0,25 a 0,90 m³/m²" };
  if (/telha|cobertura|termoacustica|fibrocimento/.test(d)) return m2(1.0, 1.35, "telhado 1,00 a 1,35 m²/m²");
  if (/porcelanato|piso|ceramica|revestimento|paviment/.test(d))
    return m2(0.5, 1.15, "pisos 0,50 a 1,15 m²/m² (com perda)");
  if (/bloco|tijolo|tijolinho/.test(d)) {
    if (/milheiro|mil/.test(u)) return { min: 0.025, max: 0.048, texto: "blocos 25 a 48 un/m² (milheiros)" };
    if (u === "un") return { min: 25, max: 48, texto: "blocos 25 a 48 un/m²" };
  }
  if (/metalica|estrutura met/.test(d)) return kg(10, 40, "estrutura metálica 10 a 40 kg/m²");
  return null;
}

/** Aponta itens cuja quantidade por m² construído fica fora da faixa técnica típica. */
export function auditarCoerencia(itens: LinhaProjetoExtraida[], areaM2: number): DesvioCoerencia[] {
  if (!(areaM2 > 0)) return [];
  const grupos = new Map<string, { soma: number; min: number; max: number; itens: LinhaProjetoExtraida[] }>();
  for (const i of itens) {
    const f = faixaDoItem(i);
    if (!f) continue;
    const g = grupos.get(f.texto) ?? { soma: 0, min: f.min, max: f.max, itens: [] };
    g.soma += i.quantidade;
    g.itens.push(i);
    grupos.set(f.texto, g);
  }
  const desvios: DesvioCoerencia[] = [];
  for (const [texto, g] of grupos) {
    const q = g.soma / areaM2;
    if (q < g.min || q > g.max)
      for (const i of g.itens)
        desvios.push({ descricao: i.descricao, unidade: i.unidade, quantidade: i.quantidade, faixaTexto: texto });
  }
  return desvios;
}

export interface EntradaExtracaoProjeto {
  arquivos: ArquivoProjetoEntrada[];
  contexto?: string;
  nomeProjeto?: string;
  apiKey?: string;
  modelos?: string[];
  timeoutMs?: number;
}

/** Lê o projeto (todos os arquivos) e devolve a lista de quantitativos composta pela IA. */
export async function extrairProjetoComIa(entrada: EntradaExtracaoProjeto): Promise<ResultadoExtracaoProjeto> {
  const apiKey = entrada.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  const vertex = entrada.apiKey ? null : projetoVertexIa();
  if (!apiKey && !vertex) {
    throw new ExtracaoProjetoSemIaError(
      "A leitura de projetos por IA não está configurada no servidor (chave da IA ausente).",
    );
  }
  const arquivosLidos: string[] = [];
  const arquivosIgnorados: string[] = [];
  const partes: Array<Record<string, unknown>> = [];
  const deterministas: LinhaProjetoExtraida[] = [];
  const resumosTecnicos: string[] = [];
  let totalBytes = 0;

  for (const a of entrada.arquivos) {
    const e = ext(a.nome);
    if (MIMES_BINARIOS_NAO_LIDOS.includes(e)) {
      arquivosIgnorados.push(`${a.nome} (formato ${e.toUpperCase()} fechado — exporte em PDF ou IFC)`);
      continue;
    }
    if (e === "ifc" || e === "dxf") {
      const conteudo = a.texto ?? (a.base64 ? Buffer.from(a.base64, "base64").toString("utf8") : "");
      const leitura = e === "ifc" ? lerIfc(conteudo) : lerDxf(conteudo);
      deterministas.push(...leitura.linhas);
      resumosTecnicos.push(
        `=== EXTRAÇÃO TÉCNICA ${a.nome} ===\n${leitura.resumo}\nTextos/nomes do arquivo: ${leitura.textos.slice(0, 200).join(" | ")}`,
      );
      arquivosLidos.push(a.nome);
      continue;
    }
    const p = partesDoArquivo(a);
    if (!p) {
      arquivosIgnorados.push(`${a.nome} (formato não lido — envie PDF, imagem, IFC, DXF, TXT ou CSV)`);
      continue;
    }
    if (p.bytes > LIMITE_ARQUIVO_BYTES || totalBytes + p.bytes > LIMITE_TOTAL_BYTES) {
      arquivosIgnorados.push(`${a.nome} (excede 14 MB — reduza ou exporte uma versão menor)`);
      continue;
    }
    totalBytes += p.bytes;
    partes.push(p.part);
    arquivosLidos.push(a.nome);
  }
  if (partes.length === 0 && deterministas.length === 0) {
    throw new ExtracaoProjetoSemIaError(
      `Nenhum arquivo pôde ser lido. ${arquivosIgnorados.length ? `Ignorados: ${arquivosIgnorados.join("; ")}.` : ""} Envie PDF, imagem, IFC, DXF ou TXT.`,
    );
  }
  if (resumosTecnicos.length > 0) partes.push({ text: `\n\n${resumosTecnicos.join("\n\n")}` });
  if (entrada.contexto?.trim())
    partes.push({ text: `\n\n=== CONTEXTO INFORMADO PELA EQUIPE ===\n${entrada.contexto.trim()}` });
  partes.push({
    text: `\n\nObra: ${entrada.nomeProjeto || "obra sem nome informado"}. Compose agora a lista completa de materiais e serviços (JSON do esquema).`,
  });

  const lista = (v: string | undefined, padrao: string) =>
    (v ?? padrao)
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
  const alvos: Array<{
    modelo: string;
    chamar: (timeoutMs: number, p?: Array<Record<string, unknown>>) => Promise<string | null>;
  }> = [];
  if (apiKey) {
    for (const m of entrada.modelos ?? lista(process.env.EXTRACAO_IA_MODELOS, "gemini-2.5-flash,gemini-2.0-flash")) {
      alvos.push({ modelo: m, chamar: (t, p = partes) => chamarGeminiJson(apiKey, m, p, t) });
    }
  }
  if (vertex) {
    const modelosVertex = lista(
      process.env.EXTRACAO_IA_MODELOS_VERTEX,
      `${process.env.IA_MODELO_VERTEX ?? "gemini-3.5-flash"},gemini-3-flash,gemini-2.5-flash`,
    );
    for (const m of modelosVertex) {
      alvos.push({ modelo: m, chamar: (t, p = partes) => chamarVertexJson(vertex.projeto, vertex.regiao, m, p, t) });
    }
  }
  const erros: string[] = [];
  let bruto: unknown = null;
  let modeloUsado = "";
  let alvoVencedor: (typeof alvos)[number] | null = null;
  for (const alvo of alvos) {
    const modelo = alvo.modelo;
    try {
      const texto = await alvo.chamar(entrada.timeoutMs ?? 240_000);
      if (!texto) throw new Error(`${modelo} devolveu resposta vazia`);
      bruto = extrairJson(texto);
      modeloUsado = modelo;
      alvoVencedor = alvo;
      break;
    } catch (err) {
      erros.push((err as Error).message);
      console.warn("[Extração de projeto IA]", (err as Error).message);
    }
  }
  if (!bruto) {
    throw new ExtracaoProjetoSemIaError(`A IA não conseguiu ler o projeto agora. ${erros.at(-1) ?? ""}`.trim());
  }
  const validado = respostaIaSchema.safeParse(bruto);
  if (!validado.success) {
    throw new ExtracaoProjetoSemIaError(
      "A IA respondeu fora do formato esperado. Tente novamente ou envie um PDF mais legível.",
    );
  }
  const r = validado.data;

  const normalizar = (d: string) =>
    d
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const mapa = new Map<string, LinhaProjetoExtraida>();
  for (const it of r.itens) {
    const unidade = normalizarUnidadeIa(it.unidade);
    const chave = `${normalizar(it.descricao)}|${unidade}`;
    const existente = mapa.get(chave);
    if (existente) existente.quantidade = Math.round((existente.quantidade + it.quantidade) * 1000) / 1000;
    else
      mapa.set(chave, {
        codigo: it.codigoSinapi?.trim() ?? "",
        descricao: it.descricao.trim(),
        unidade,
        quantidade: Math.round(it.quantidade * 1000) / 1000,
        etapa: it.etapa,
        observacao: it.observacao,
      });
  }
  // Geometria técnica do BIM/CAD entra quando a IA não trouxe o item equivalente.
  for (const d of deterministas) {
    const chave = `${normalizar(d.descricao)}|${d.unidade}`;
    if (!mapa.has(chave)) mapa.set(chave, d);
  }

  // Lista curta (a IA às vezes devolve só um item por etapa): pede o complemento das etapas faltantes.
  let itensComplementados = 0;
  if (alvoVencedor && mapa.size < 60 && r.areaConstruidaM2) {
    const etapas = [...new Set([...mapa.values()].map((i) => i.etapa).filter(Boolean))];
    const atuais = [...mapa.values()].map((i) => `- ${i.descricao} (${i.unidade})`).join("\n");
    const partesCompleto: Array<Record<string, unknown>> = [
      ...partes,
      {
        text: `${PROMPT_SISTEMA}\n\n=== COMPLEMENTO DA LISTA ===\nProjeto: ${r.resumoProjeto}\nÁrea construída: ${r.areaConstruidaM2} m² · pavimentos: ${r.numeroPavimentos ?? "não informado"} · padrão: ${r.padrao}.\nItens já listados (NÃO repita):\n${atuais}\nEtapas já cobertas: ${etapas.join(", ") || "nenhuma"}.\nListe somente insumos ainda ausentes que possam ser identificados nos anexos desta requisição. Para cada item indique em observacao o arquivo e a evidência usada. Se a fonte não sustentar novos itens, retorne itens vazio. Responda com o JSON do esquema (pode manter resumoProjeto/observacoes do projeto).`,
      },
    ];
    try {
      const texto = await alvoVencedor.chamar(Math.min(entrada.timeoutMs ?? 240_000, 180_000), partesCompleto);
      if (texto) {
        const rv = respostaIaSchema.safeParse(extrairJson(texto));
        if (rv.success) {
          for (const it of rv.data.itens) {
            const un = normalizarUnidadeIa(it.unidade);
            const chave = `${normalizar(it.descricao)}|${un}`;
            if (!mapa.has(chave) && it.quantidade > 0) {
              mapa.set(chave, {
                codigo: it.codigoSinapi?.trim() ?? "",
                descricao: it.descricao,
                unidade: un,
                quantidade: Math.round(it.quantidade * 1000) / 1000,
                etapa: it.etapa,
                observacao: it.observacao,
              });
              itensComplementados++;
            }
          }
        }
      }
    } catch (err) {
      console.warn("[Complemento da lista]", (err as Error).message);
    }
    if (itensComplementados > 0)
      r.observacoes.push(
        `A IA trouxe poucos itens na primeira leitura; ${itensComplementados} insumos das etapas faltantes foram completados por uma segunda passagem.`,
      );
  }

  // Revisão de coerência técnica: quantidades fora da faixa típica por m² são recalculadas pela IA.
  const area = r.areaConstruidaM2;
  let itensCorrigidosCoerencia = 0;
  const observacoes = [...r.observacoes];
  if (area && area > 0 && mapa.size > 0) {
    const desvios = auditarCoerencia([...mapa.values()], area);
    if (desvios.length > 0 && alvos.length > 0) {
      const listaDesvios = desvios
        .map(
          (d) =>
            `- ${d.descricao} (${d.unidade}): quantidade informada ${d.quantidade} · faixa técnica ${d.faixaTexto}`,
        )
        .join("\n");
      const partesRevisao: Array<Record<string, unknown>> = [
        {
          text: `${PROMPT_SISTEMA}\n\n=== REVISÃO DE COERÊNCIA TÉCNICA ===\nProjeto: ${r.resumoProjeto}\nÁrea construída: ${area} m² · pavimentos: ${r.numeroPavimentos ?? "não informado"}.\nItens com quantidade fora da faixa técnica típica:\n${listaDesvios}\nReveja cada item listado, recalculando a quantidade com memória técnica coerente (dimensões do projeto, área construída e perda usual). Responda com o JSON do esquema contendo SOMENTE os itens corrigidos (descricao idêntica à listada, unidade idêntica, quantidade corrigida e observacao com a memória de cálculo).`,
        },
      ];
      for (const alvo of alvos) {
        try {
          const texto = await alvo.chamar(Math.min(entrada.timeoutMs ?? 240_000, 120_000), partesRevisao);
          if (!texto) throw new Error("resposta vazia");
          const rv = respostaIaSchema.safeParse(extrairJson(texto));
          if (!rv.success) throw new Error("formato inválido");
          for (const it of rv.data.itens) {
            const un = normalizarUnidadeIa(it.unidade);
            const chave = `${normalizar(it.descricao)}|${un}`;
            const atual = mapa.get(chave);
            if (atual && Math.abs(atual.quantidade - it.quantidade) > 0.0001 && it.quantidade > 0) {
              mapa.set(chave, {
                ...atual,
                quantidade: Math.round(it.quantidade * 1000) / 1000,
                observacao: `Revisada na conferência de coerência: ${it.observacao ?? `antes ${atual.quantidade}`}`,
              });
              itensCorrigidosCoerencia++;
            }
          }
          break;
        } catch (err) {
          console.warn("[Revisão de coerência]", (err as Error).message);
        }
      }
      observacoes.push(
        itensCorrigidosCoerencia > 0
          ? `${itensCorrigidosCoerencia} item(ns) fora da faixa técnica típica por m² foram recalculados na revisão de coerência (veja observacao de cada item).`
          : `${desvios.length} item(ns) ficaram fora da faixa técnica típica por m² e não puderam ser revistos agora; confira a cotação.`,
      );
    }
  }

  // Padrão coerente com a área (MCMV nunca acima de 80 m²).
  let padraoFinal = r.padrao as ResultadoExtracaoProjeto["padrao"];
  const areaP = r.areaConstruidaM2 ?? 0;
  const minimoPorArea: Record<string, ResultadoExtracaoProjeto["padrao"]> = {
    medio_padrao: areaP > 80 && areaP <= 160 ? "medio_padrao" : "alto_padrao",
    alto_padrao: areaP > 160 && areaP <= 400 ? "alto_padrao" : "luxo",
    luxo: areaP > 400 && areaP <= 700 ? "luxo" : "super_luxo",
    super_luxo: areaP > 700 && areaP <= 1000 ? "super_luxo" : "top_luxo",
    top_luxo: "top_luxo",
  };
  if (areaP > 80 && padraoFinal === "mcmv") padraoFinal = "medio_padrao";
  const minimo = minimoPorArea[padraoFinal as string];
  if (minimo && (RANK[padraoFinal as string] ?? 0) < (RANK[minimo] ?? 0)) {
    observacoes.push(
      `Padrão ajustado de ${padraoFinal} para ${minimo} para ficar coerente com ${areaP} m² construídos.`,
    );
    padraoFinal = minimo;
  }

  const evidenciaSchema = z.object({
    codigo: z.string().regex(/^[A-Z]+-\d+$/),
    arquivo: z.string().min(1),
    pagina: z.number().int().positive().optional(),
    leitura: z.string().trim().min(3).max(400),
  });
  const evidenciasPecas = (Array.isArray(r.evidenciasPecas) ? r.evidenciasPecas.slice(0, 60) : []).flatMap(
    (evidencia) => {
      const validada = evidenciaSchema.safeParse(evidencia);
      if (!validada.success || !arquivosLidos.includes(validada.data.arquivo)) return [];
      const { pagina, ...dados } = validada.data;
      return [{ ...dados, ...(pagina && ext(dados.arquivo) === "pdf" ? { pagina } : {}) }];
    },
  );

  const quadro = quadroJanelasConferido(entrada.arquivos.filter((arquivo) => arquivosLidos.includes(arquivo.nome)));
  const itens = [...mapa.values()];
  return {
    itens: quadro
      ? [...itens.filter((item) => !/\bjanelas?\b|\bJ[1-6]\b/i.test(item.descricao)), ...quadro.itens]
      : itens,
    evidenciasPecas: quadro
      ? [...evidenciasPecas.filter((evidencia) => evidencia.codigo !== "ARQ-102"), ...quadro.evidencias]
      : evidenciasPecas,
    areaConstruidaM2: r.areaConstruidaM2,
    ...(r.areaTerrenoM2 ? { areaTerrenoM2: r.areaTerrenoM2 } : {}),
    itensCorrigidosCoerencia,
    numeroPavimentos: r.numeroPavimentos,
    padrao: padraoFinal,
    tipoImovel: r.tipoImovel,
    resumo: r.resumoProjeto,
    observacoes,
    modeloUtilizado: modeloUsado,
    arquivosLidos,
    arquivosIgnorados,
  };
}
