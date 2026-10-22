import { z } from "zod";
import { type AlertaReceita, conferirReceita, noPasso, normalizarEixo, paraPasso } from "./optica.ts";

/*
 * Leitura de receita por IA: a foto vira um RASCUNHO para o atendente conferir. Nada é gravado aqui.
 * A imagem não é guardada nem registrada em log; o leitor real (apps/api) chama o modelo direto,
 * fora do Cérebro, para que a receita não entre em rastros, memória ou avaliações de IA.
 */

export interface ArquivoReceita {
  dados: Uint8Array;
  mime: "image/jpeg" | "image/png" | "image/webp";
}

/** Quem lê a imagem: um modelo de visão que devolve o JSON pedido em INSTRUCAO_LEITURA_RECEITA. */
export interface LeitorReceita {
  /** Ex.: "Qwen3-VL 8B (Apache-2.0) no servidor do grupo". Aparece na tela, sem segredo. */
  readonly descricao: string;
  ler(arquivo: ArquivoReceita): Promise<unknown>;
}

export const INSTRUCAO_LEITURA_RECEITA = `Você transcreve receitas oftalmológicas brasileiras (óculos) a partir de uma imagem.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"legivel": true|false,
 "dataExame": "AAAA-MM-DD" ou null,
 "validade": "AAAA-MM-DD" ou null,
 "profissional": {"nome": texto ou null, "registro": "CRM-UF 0000" / "CBO..." ou null},
 "olhoDireito": {"esferico": número ou null, "cilindrico": número ou null, "eixo": número ou null, "adicao": número ou null, "dnp": número ou null, "altura": número ou null},
 "olhoEsquerdo": { mesmos campos },
 "perto": {"olhoDireito": {"esferico": número ou null}, "olhoEsquerdo": {"esferico": número ou null}} ou null,
 "dnpTotal": número ou null,
 "ilegiveis": [nomes dos campos que você não conseguiu ler]}
Regras:
- Transcreva exatamente o que está escrito. Nunca invente, deduza ou corrija valores: se não leu, use null e liste em "ilegiveis".
- OD = olho direito, OE = olho esquerdo. "Esf"/"Esférico", "Cil"/"Cilíndrico", "Eixo", "Ad"/"Adição", "DNP", "DP", "Altura".
- Use ponto como separador decimal e sinal negativo para graus negativos. "Plano", "PL" ou "0" = 0.
- Se a receita trouxer longe e perto em vez de adição, preencha "perto" e deixe "adicao" null.
- Se trouxer só a DP total (ex.: "DP 64"), preencha "dnpTotal".
- Não inclua nome, documento ou endereço do paciente em nenhum campo.`;

const numero = z.preprocess((v) => {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const t = v.trim().toLowerCase().replace(/[−–]/g, "-").replace(",", ".").replace(/[°º]/g, "");
    if (/^(pl|plano|neutro)$/.test(t)) return 0;
    const n = Number(t.replace(/[^0-9.+-]/g, ""));
    return Number.isFinite(n) && /\d/.test(t) ? n : null;
  }
  return null;
}, z.number().nullable());
const olhoLido = z
  .object({
    esferico: numero.optional(),
    cilindrico: numero.optional(),
    eixo: numero.optional(),
    adicao: numero.optional(),
    dnp: numero.optional(),
    altura: numero.optional(),
  })
  .partial()
  .passthrough();
const data = z.preprocess(
  (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : null),
  z.string().nullable(),
);
export const leituraBruta = z
  .object({
    legivel: z.boolean().optional(),
    dataExame: data.optional(),
    validade: data.optional(),
    profissional: z
      .object({ nome: z.string().nullable().optional(), registro: z.string().nullable().optional() })
      .nullable()
      .optional(),
    olhoDireito: olhoLido.nullable().optional(),
    olhoEsquerdo: olhoLido.nullable().optional(),
    perto: z
      .object({
        olhoDireito: z.object({ esferico: numero.optional() }).partial().nullable().optional(),
        olhoEsquerdo: z.object({ esferico: numero.optional() }).partial().nullable().optional(),
      })
      .nullable()
      .optional(),
    dnpTotal: numero.optional(),
    ilegiveis: z.array(z.string()).optional(),
  })
  .passthrough();

/** Tira o JSON da resposta do modelo, mesmo quando vem entre crases ou com texto em volta. */
export function extrairJson(saida: unknown): unknown {
  if (typeof saida !== "string") return saida;
  const t = saida
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  const inicio = t.indexOf("{");
  const fim = t.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) throw new Error("O leitor não devolveu um JSON.");
  return JSON.parse(t.slice(inicio, fim + 1));
}

export interface OlhoRascunho {
  esferico: number | null;
  cilindrico: number | null;
  eixo: number | null;
  adicao: number | null;
  dnp: number | null;
  altura: number | null;
}
export interface RascunhoReceita {
  legivel: boolean;
  dataExame: string | null;
  validade: string | null;
  profissional: { nome: string | null; registro: string | null };
  olhoDireito: OlhoRascunho;
  olhoEsquerdo: OlhoRascunho;
  /** Campos que o leitor não conseguiu ler ou que vieram fora do formato: o atendente preenche. */
  pendentes: string[];
  alertas: AlertaReceita[];
  /** O que foi ajustado na normalização (ex.: adição calculada a partir de longe e perto). */
  ajustes: string[];
}

const vazio = (): OlhoRascunho => ({
  esferico: null,
  cilindrico: null,
  eixo: null,
  adicao: null,
  dnp: null,
  altura: null,
});

/** Normaliza a resposta do modelo num rascunho conferível. Nunca preenche o que não foi lido. */
export function normalizarLeitura(saida: unknown, hoje: string): RascunhoReceita {
  const b = leituraBruta.parse(extrairJson(saida));
  const pendentes = new Set((b.ilegiveis ?? []).map((s) => s.slice(0, 40)));
  const ajustes: string[] = [];
  const olho = (
    lido: z.infer<typeof olhoLido> | null | undefined,
    nome: "OD" | "OE",
    perto?: number | null,
  ): OlhoRascunho => {
    const o = vazio();
    const l = lido ?? {};
    for (const campo of ["esferico", "cilindrico", "adicao"] as const) {
      const v = l[campo] ?? null;
      if (v === null) continue;
      if (Math.abs(v) > 30) {
        pendentes.add(`${nome} ${campo}`);
        continue;
      }
      if (noPasso(v)) o[campo] = v;
      else {
        o[campo] = paraPasso(v);
        ajustes.push(`${nome} ${campo}: ${v} lido, arredondado para ${paraPasso(v)} — confira.`);
      }
    }
    if (l.eixo !== null && l.eixo !== undefined) {
      if (l.eixo >= 0 && l.eixo <= 180) o.eixo = normalizarEixo(l.eixo);
      else pendentes.add(`${nome} eixo`);
    }
    if (l.dnp !== null && l.dnp !== undefined) {
      if (l.dnp >= 20 && l.dnp <= 45) o.dnp = l.dnp;
      else pendentes.add(`${nome} DNP`);
    }
    if (l.altura !== null && l.altura !== undefined) {
      if (l.altura >= 10 && l.altura <= 40) o.altura = l.altura;
      else pendentes.add(`${nome} altura`);
    }
    if (o.adicao === null && perto !== null && perto !== undefined && o.esferico !== null) {
      const ad = paraPasso(perto - o.esferico);
      if (ad > 0 && ad <= 4) {
        o.adicao = ad;
        ajustes.push(`${nome}: adição ${ad.toFixed(2)} calculada pela diferença entre perto e longe.`);
      }
    }
    // Sem cilíndrico escrito (só esférico), a lente é esférica: cilíndrico 0 e eixo 0 — desde que o eixo não tenha
    // vindo ilegível ou fora do intervalo, caso em que fica pendente para o atendente.
    const eixoLido = l.eixo !== null && l.eixo !== undefined;
    if ((l.cilindrico === null || l.cilindrico === undefined) && o.esferico !== null && !eixoLido) {
      o.cilindrico = 0;
      o.eixo = 0;
    } else if (o.cilindrico === 0 && !eixoLido) o.eixo = 0;
    for (const campo of ["esferico", "cilindrico", "eixo"] as const)
      if (o[campo] === null) pendentes.add(`${nome} ${campo}`);
    return o;
  };
  const od = olho(b.olhoDireito, "OD", b.perto?.olhoDireito?.esferico);
  const oe = olho(b.olhoEsquerdo, "OE", b.perto?.olhoEsquerdo?.esferico);
  if (od.dnp === null && oe.dnp === null && b.dnpTotal && b.dnpTotal >= 40 && b.dnpTotal <= 90) {
    od.dnp = Math.round((b.dnpTotal / 2) * 10) / 10;
    oe.dnp = od.dnp;
    ajustes.push(`DP total ${b.dnpTotal} mm dividida igualmente entre os olhos — meça a DNP de cada olho na loja.`);
  }
  for (const [nome, o] of [
    ["OD", od],
    ["OE", oe],
  ] as const)
    if (o.dnp === null) pendentes.add(`${nome} DNP`);
  const profissional = {
    nome: b.profissional?.nome?.trim().slice(0, 120) || null,
    registro: b.profissional?.registro?.trim().slice(0, 40) || null,
  };
  if (!profissional.nome) pendentes.add("profissional");
  if (!profissional.registro) pendentes.add("registro do profissional");
  const dataExame = b.dataExame ?? null;
  if (!dataExame) pendentes.add("data do exame");
  const completo = (o: OlhoRascunho) => o.esferico !== null && o.cilindrico !== null && o.eixo !== null;
  const alertas =
    completo(od) && completo(oe)
      ? conferirReceita({
          olhoDireito: od as never,
          olhoEsquerdo: oe as never,
          dataExame,
          validade: b.validade ?? null,
          hoje,
        })
      : [];
  return {
    legivel: b.legivel !== false && (completo(od) || completo(oe)),
    dataExame,
    validade: b.validade ?? null,
    profissional,
    olhoDireito: od,
    olhoEsquerdo: oe,
    pendentes: [...pendentes],
    alertas,
    ajustes,
  };
}

/** Confere o arquivo antes de mandar ao leitor: tipo pela assinatura e tamanho. */
export function conferirArquivo(dados: Uint8Array, mime: string): ArquivoReceita {
  if (dados.length < 1024) throw new Error("Arquivo pequeno demais para ser uma foto de receita.");
  if (dados.length > 8 * 1024 * 1024) throw new Error("A foto passa de 8 MB: tire outra com menos resolução.");
  const inicio = (bytes: number[]) => bytes.every((b, i) => dados[i] === b);
  const real = inicio([0xff, 0xd8, 0xff])
    ? "image/jpeg"
    : inicio([0x89, 0x50, 0x4e, 0x47])
      ? "image/png"
      : inicio([0x52, 0x49, 0x46, 0x46]) && dados[8] === 0x57 && dados[9] === 0x45
        ? "image/webp"
        : null;
  if (!real) throw new Error("Envie a receita como foto (JPEG, PNG ou WebP).");
  if (real !== mime) throw new Error("O tipo do arquivo não confere com o conteúdo.");
  return { dados, mime: real };
}
