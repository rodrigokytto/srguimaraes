/**
 * Regras do atendimento WhatsApp — lógica pura, sem banco e sem rede, testada isoladamente.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const JANELA_ATENDIMENTO_MS = 24 * 3_600_000;

/** Estados da conversa. "bot" só existe quando há IA configurada e o canal está com o bot ligado. */
export const ESTADOS_CONVERSA = ["bot", "na_fila", "em_atendimento", "aguardando_cliente", "encerrada"] as const;
export type EstadoConversa = (typeof ESTADOS_CONVERSA)[number];

/** Estados do envio na fila de saída. "enviando" é interno (reservado por um processador). */
export const ESTADOS_ENVIO = ["pendente", "enviando", "enviado", "entregue", "lido", "falhou"] as const;
export type EstadoEnvio = (typeof ESTADOS_ENVIO)[number];

/** Status que a Meta devolve pelo webhook. */
export type StatusMeta = "sent" | "delivered" | "read" | "failed";

/**
 * A janela de atendimento de 24 h abre a cada mensagem do cliente. Dentro dela vale texto livre;
 * fora, a Meta só aceita template aprovado.
 */
export function janelaAberta(ultimaEntradaEm: string | null | undefined, agora: Date): boolean {
  if (!ultimaEntradaEm) return false;
  return agora.getTime() - new Date(ultimaEntradaEm).getTime() < JANELA_ATENDIMENTO_MS;
}

export function janelaFechaEm(ultimaEntradaEm: string | null | undefined): string | null {
  if (!ultimaEntradaEm) return null;
  return new Date(new Date(ultimaEntradaEm).getTime() + JANELA_ATENDIMENTO_MS).toISOString();
}

/**
 * Status chegam fora de ordem (o "read" pode chegar antes do "delivered"). O estado só avança:
 * enviado < entregue < lido. "failed" vale sobre "enviado", mas não desfaz entrega/leitura confirmadas.
 */
const ORDEM: Record<EstadoEnvio, number> = { pendente: 0, enviando: 1, enviado: 2, entregue: 3, lido: 4, falhou: 5 };
export function aplicarStatus(atual: EstadoEnvio, recebido: StatusMeta): EstadoEnvio {
  const novo: EstadoEnvio =
    recebido === "sent" ? "enviado" : recebido === "delivered" ? "entregue" : recebido === "read" ? "lido" : "falhou";
  if (novo === "falhou") return atual === "entregue" || atual === "lido" ? atual : "falhou";
  if (atual === "falhou") return novo; // a Meta confirmou depois de um erro informado antes
  return ORDEM[novo] > ORDEM[atual] ? novo : atual;
}

/** Espera entre tentativas automáticas: 30 s, 2 min, 10 min, 30 min, 2 h. Depois disso, só reprocesso manual. */
const ESPERAS_MS = [30_000, 120_000, 600_000, 1_800_000, 7_200_000];
export const MAXIMO_TENTATIVAS = ESPERAS_MS.length;
export function proximaTentativa(tentativas: number, agora: Date): string | null {
  const espera = ESPERAS_MS[tentativas - 1];
  return espera === undefined ? null : new Date(agora.getTime() + espera).toISOString();
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pedido de descadastro de mensagens ativas: a mensagem é só a palavra (com ou sem pontuação). */
const PALAVRAS_OPTOUT = new Set(["parar", "pare", "sair", "stop", "cancelar", "descadastrar", "nao quero mais"]);
export function pedidoOptOut(texto: string): boolean {
  return PALAVRAS_OPTOUT.has(normalizar(texto));
}

/** Pedido explícito para falar com uma pessoa da equipe. */
const PEDIDO_HUMANO = [
  /\b(falar|conversar|atendimento) (com )?(um |uma |o |a )?(atendente|humano|pessoa|corretor|vendedor|alguem|gente de verdade)\b/,
  /\b(quero|preciso|chama|chamar|passa|passar)( (um|uma|o|a|pra|para))*( (um|uma|o|a))? (atendente|humano|pessoa|corretor|vendedor)\b/,
  /^(atendente|humano|pessoa)$/,
];
export function pedidoHumano(texto: string): boolean {
  const t = normalizar(texto);
  return PEDIDO_HUMANO.some((r) => r.test(t));
}

/**
 * Receita oftalmológica (dado de saúde) no atendimento: o texto fica só na conversa, nunca vai para
 * a IA, para eventos ou para agentes de outros módulos. Detecta graus/medidas típicos ou a palavra receita
 * acompanhada de olho/grau.
 */
export function pareceReceita(texto: string): boolean {
  const t = normalizar(texto);
  const medidas = /\b(od|oe|ao)\b.*\b(esf|esferico|cil|cilindrico|eixo|adicao|dnp)\b/.test(t);
  const graus = /[+-]\s?\d{1,2}[.,]\d{2}\b/.test(texto) && /\b(od|oe|esf|cil|eixo|grau|graus)\b/.test(t);
  const receita = /\breceita\b/.test(t) && /\b(oculos|olho|olhos|grau|graus|oftalmo|lente|lentes|dioptria)\b/.test(t);
  return medidas || graus || receita;
}

/** Telefone para log e tela de quem não precisa do número inteiro: +55 65 *****-1234. */
export function mascararTelefone(telefone: string): string {
  const d = telefone.replace(/\D/g, "");
  if (d.length < 8) return "***";
  return `+${d.slice(0, 2)} ${d.slice(2, 4)} *****-${d.slice(-4)}`;
}

/** Texto de mensagem em log: nunca o conteúdo, só o tamanho. */
export function mascararTexto(texto: string | null | undefined): string {
  return texto ? `[${texto.length} caracteres]` : "[vazio]";
}

/** Chave estável de um telefone para guardar descadastro sem repetir o número. */
export function chaveTelefone(e164: string): string {
  return createHash("sha256")
    .update(`canais:${e164.replace(/\D/g, "")}`)
    .digest("hex")
    .slice(0, 32);
}

/** wa_id da Meta (só dígitos, com DDI) em E.164. */
export function paraE164(waId: string): string {
  let limpo = waId.replace(/\D/g, "");
  if (limpo.startsWith("0")) {
    limpo = limpo.replace(/^0+/, "");
  }
  if (!limpo.startsWith("55") && limpo.length <= 11) {
    limpo = `55${limpo}`;
  }
  return `+${limpo}`;
}

/**
 * Assinatura do webhook: X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(corpo bruto, app secret).
 * Comparação em tempo constante; qualquer formato inesperado é recusado.
 */
export function assinaturaValida(
  corpoBruto: Buffer | string,
  cabecalho: string | undefined,
  appSecret: string,
): boolean {
  if (!cabecalho || !appSecret) return false;
  const m = /^sha256=([0-9a-f]{64})$/i.exec(cabecalho.trim());
  if (!m?.[1]) return false;
  const esperado = createHmac("sha256", appSecret).update(corpoBruto).digest();
  const recebido = Buffer.from(m[1], "hex");
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}

/** Comparação em tempo constante de textos (token de verificação). */
export function textoIgual(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y) && a.length === b.length;
}

export type SituacaoSla = "cumprido" | "dentro" | "vencendo" | "estourado" | "nao_se_aplica";
/** SLA de primeira resposta humana ou do bot, contado da primeira mensagem do cliente. */
export function situacaoSla(
  c: { abertaEm: string; primeiraRespostaEm: string | null; estado: EstadoConversa },
  slaMinutos: number,
  agora: Date,
): SituacaoSla {
  const limite = new Date(c.abertaEm).getTime() + slaMinutos * 60_000;
  if (c.primeiraRespostaEm) return new Date(c.primeiraRespostaEm).getTime() <= limite ? "cumprido" : "estourado";
  if (c.estado === "encerrada") return "nao_se_aplica";
  const resta = limite - agora.getTime();
  if (resta < 0) return "estourado";
  return resta <= slaMinutos * 60_000 * 0.2 ? "vencendo" : "dentro";
}

/** Protocolo de atendimento: ATD-AAAA-NNNNNN, sequencial por tenant e ano. */
export function formatarProtocolo(ano: number, numero: number): string {
  return `ATD-${ano}-${String(numero).padStart(6, "0")}`;
}

/** Variáveis {{1}}, {{2}}… do corpo de um template. */
export function variaveisTemplate(corpo: string): number {
  const nums = [...corpo.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
  return nums.length ? Math.max(...nums) : 0;
}

export function preencherTemplate(corpo: string, variaveis: string[]): string {
  return corpo.replace(/\{\{(\d+)\}\}/g, (_, n: string) => variaveis[Number(n) - 1] ?? "");
}
