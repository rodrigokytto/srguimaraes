import { GoogleAuth } from "google-auth-library";
import type { z } from "zod";
import { type previaLocucaoSchema, vozesEstudio } from "./estudio-vozes.ts";

type Entrada = z.infer<typeof previaLocucaoSchema>;
type Fala = { inicio: number; fim: number; texto: string };
const taxa = 24000;
const tons = {
  acolhedor: "Apresente com gentileza e proximidade.",
  elegante: "Apresente com elegância discreta e dicção cuidadosa.",
  dinamico: "Apresente com energia natural, sem atropelar as palavras.",
  calmo: "Apresente com calma e pausas respiratórias.",
};

export function normalizarFalaImobiliaria(texto: string) {
  return texto
    .normalize("NFC")
    .replace(/\b(?:m²|m2)(?![\p{L}\p{N}])/giu, "metros quadrados")
    .replace(/\bMT\b/g, "Mato Grosso")
    .replace(/\bTGA\b/g, "Tangará da Serra")
    .replace(/R\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2})(?!\d))?/g, (_, inteiros: string, decimal?: string) => {
      const reais = Number(inteiros.replaceAll(".", ""));
      const centavos = Number(decimal ?? 0);
      const valor = reais ? `${reais} ${reais === 1 ? "real" : "reais"}` : "";
      const fracao = centavos ? `${centavos} ${centavos === 1 ? "centavo" : "centavos"}` : "";
      return [valor, fracao].filter(Boolean).join(" e ") || "zero reais";
    })
    .replace(/\b1\s+(suíte|vaga)\b/gi, "uma $1")
    .replace(/\b1\s+(quarto|banheiro)\b/gi, "um $1")
    .replace(/\b2\s+(suítes|vagas)\b/gi, "duas $1")
    .replace(
      /\b(CA|AP|TE)(\d{4})\b/g,
      (_, prefixo: string, numero: string) => `código ${[...prefixo, ...numero].join(" ")}`,
    )
    .replace(/\s*[;—–]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function pcmWav(wav: Buffer) {
  if (wav.length < 44 || wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE")
    throw Error("O serviço retornou uma locução inválida.");
  let formato = false;
  for (let i = 12; i + 8 <= wav.length; ) {
    const nome = wav.toString("ascii", i, i + 4);
    const tamanho = wav.readUInt32LE(i + 4);
    const inicio = i + 8;
    if (inicio + tamanho > wav.length) break;
    if (nome === "fmt " && tamanho >= 16) {
      formato =
        wav.readUInt16LE(inicio) === 1 &&
        wav.readUInt16LE(inicio + 2) === 1 &&
        wav.readUInt32LE(inicio + 4) === taxa &&
        wav.readUInt16LE(inicio + 14) === 16;
    }
    if (nome === "data" && formato && tamanho >= taxa * 0.4 && tamanho % 2 === 0) {
      const pcm = wav.subarray(inicio, inicio + tamanho);
      if (pcm.some((byte) => byte !== 0)) return pcm;
    }
    i = inicio + tamanho + (tamanho % 2);
  }
  throw Error("O serviço retornou uma locução inválida.");
}

function montarWav(pcm: Buffer[]) {
  const dados = Buffer.concat(pcm);
  const cabecalho = Buffer.alloc(44);
  cabecalho.write("RIFF", 0);
  cabecalho.writeUInt32LE(36 + dados.length, 4);
  cabecalho.write("WAVEfmt ", 8);
  cabecalho.writeUInt32LE(16, 16);
  cabecalho.writeUInt16LE(1, 20);
  cabecalho.writeUInt16LE(1, 22);
  cabecalho.writeUInt32LE(taxa, 24);
  cabecalho.writeUInt32LE(taxa * 2, 28);
  cabecalho.writeUInt16LE(2, 32);
  cabecalho.writeUInt16LE(16, 34);
  cabecalho.write("data", 36);
  cabecalho.writeUInt32LE(dados.length, 40);
  return Buffer.concat([cabecalho, dados]);
}

export type SintetizarLocucao = (entrada: Entrada, sincronizar: boolean) => Promise<{ wav: Buffer; falas: Fala[] }>;

export function criarLocucaoEstudio(
  autenticar: () => Promise<{ projeto: string; authorization: string }>,
  buscar: typeof fetch = fetch,
): SintetizarLocucao {
  return async (entrada, sincronizar) => {
    const perfil = vozesEstudio[entrada.voz];
    const regional = entrada.voz.startsWith("mato-grosso")
      ? "Use sotaque mato-grossense natural, com referência a falantes de Tangará da Serra no Centro-Oeste do Brasil. Preserve a dicção, sem caricatura."
      : "Use português brasileiro.";
    const prompt = [
      "Narre somente o texto fornecido, na íntegra. Preserve nomes, números, valores e unidades. Não acrescente nem resuma nada.",
      regional,
      perfil.direcao,
      entrada.tom ? tons[entrada.tom] : "",
      entrada.velocidade < 1
        ? "Ritmo mais pausado."
        : entrada.velocidade > 1
          ? "Ritmo ligeiramente mais ágil."
          : "Ritmo conversacional.",
    ].join(" ");
    const texto = normalizarFalaImobiliaria(entrada.texto);
    const porFrase = sincronizar || Buffer.byteLength(texto, "utf8") > 4000;
    const partes = porFrase
      ? [...new Intl.Segmenter("pt-BR", { granularity: "sentence" }).segment(texto)].map(({ segment }) =>
          segment.trim(),
        )
      : [texto];
    if (partes.length > 24 || partes.some((parte) => Buffer.byteLength(parte, "utf8") > 4000))
      throw Error("Encurte a locução e divida frases longas com pontuação.");
    const { projeto, authorization } = await autenticar();
    const arquivos: Buffer[] = [];
    const falas: Fala[] = [];
    let cursor = 0;
    const prazo = AbortSignal.timeout(110000);
    for (const parte of partes) {
      const resposta = await buscar("https://texttospeech.googleapis.com/v1/text:synthesize", {
        method: "POST",
        signal: AbortSignal.any([prazo, AbortSignal.timeout(50000)]),
        headers: { authorization, "x-goog-user-project": projeto, "content-type": "application/json" },
        body: JSON.stringify({
          input: { text: parte, prompt },
          voice: { languageCode: "pt-BR", name: perfil.locutor, modelName: "gemini-2.5-pro-tts" },
          audioConfig: { audioEncoding: "LINEAR16", sampleRateHertz: taxa },
        }),
      });
      if (!resposta.ok) throw Error("O serviço de locução não respondeu. Tente novamente.");
      const { audioContent } = (await resposta.json()) as { audioContent?: string };
      if (!audioContent || audioContent.length > 12_000_000) throw Error("O serviço retornou uma locução inválida.");
      const pcm = pcmWav(Buffer.from(audioContent, "base64"));
      const fim = cursor + pcm.length / (taxa * 2);
      falas.push({ inicio: cursor, fim, texto: parte });
      arquivos.push(pcm);
      if (porFrase) arquivos.push(Buffer.alloc(taxa * 2 * 0.22));
      cursor = fim + 0.22;
      if (cursor > 130) throw Error("Encurte a locução para caber no filme.");
    }
    return { wav: montarWav(arquivos), falas };
  };
}

export function locucaoGoogle() {
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  return criarLocucaoEstudio(async () => {
    const [projeto, cliente] = await Promise.all([auth.getProjectId(), auth.getClient()]);
    const authorization = (await cliente.getRequestHeaders()).get("authorization");
    if (!authorization) throw Error("Identidade do serviço de locução indisponível.");
    return { projeto, authorization };
  });
}
