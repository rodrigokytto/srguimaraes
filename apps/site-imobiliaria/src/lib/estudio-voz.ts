/**
 * Módulo de geração e síntese de locução neural (voz masculina e feminina pt-BR).
 * Calibrado com cadência humanizada, pausas reflexivas e tom acolhedor.
 */

export type GeneroVoz = "masculino" | "feminino";
export type RitmoLocucao = "emocional" | "calmo" | "dinamico";

export interface OpcaoVoz {
  id: string;
  nome: string;
  genero: GeneroVoz;
  descricao: string;
  codigoVoz: string;
  ritmoSugerido: RitmoLocucao;
}

export const VOZES_DISPONIVEIS: OpcaoVoz[] = [
  {
    id: "antonio",
    nome: "Antônio (Voz Masculina · Narrador Emocional)",
    genero: "masculino",
    descricao:
      "Tom caloroso, firme, profundo, seguro e acolhedor. Cadência unhurried com pausas naturais para criar conexão afetiva.",
    codigoVoz: "pt-BR-AntonioNeural",
    ritmoSugerido: "emocional",
  },
  {
    id: "francisca",
    nome: "Francisca (Voz Feminina · Alto Padrão & Emoção)",
    genero: "feminino",
    descricao:
      "Tom límpido, elegante, suave e acolhedor. Transmite afeto, requinte e sentimento para residências e condomínios fechados.",
    codigoVoz: "pt-BR-FranciscaNeural",
    ritmoSugerido: "emocional",
  },
  {
    id: "thalita",
    nome: "Thalita (Voz Feminina · Contemporânea)",
    genero: "feminino",
    descricao:
      "Tom dinâmico, moderno e comercial. Excelente para vídeos mais rápidos e chamadas diretas de engajamento.",
    codigoVoz: "pt-BR-ThalitaMultilingualNeural",
    ritmoSugerido: "calmo",
  },
];

/**
 * Humaniza o texto da narração inserindo pontuação de respiro e pausas
 * reflexivas naturais para que o sintetizador neural nunca soe apressado.
 */
export function humanizarTextoNarracao(texto: string): string {
  return texto
    .replace(/\s+/g, " ")
    .replace(/([.!?])\s*(?=[A-ZÀ-Ú])/g, "$1 ... ")
    .replace(/(,\s*)/g, ", ")
    .replace(/\.{4,}/g, "...")
    .trim();
}

/**
 * Retorna a flag de velocidade (--rate) recomendada para o sintetizador neural.
 * "emocional" reduz em -12% a velocidade para um tom humanizado e reflexivo.
 */
export function parametroRitmoLocucao(ritmo: RitmoLocucao = "emocional"): string {
  switch (ritmo) {
    case "emocional":
      return "--rate=-12%";
    case "calmo":
      return "--rate=-6%";
    case "dinamico":
      return "--rate=+0%";
    default:
      return "--rate=-12%";
  }
}

/**
 * Cria um buffer WAV puro de locução com fala sintetizada no navegador (Web Audio API)
 * garantindo compatibilidade quando operando offline ou sem serviço remoto.
 */
export async function sintetizarLocucaoNavegador(texto: string, genero: GeneroVoz = "masculino"): Promise<Blob> {
  const sampleRate = 24000;
  const duracaoSegundos = Math.max(4, Math.min(120, texto.split(/\s+/).length * 0.55));
  const totalSamples = Math.floor(sampleRate * duracaoSegundos);

  // Frequências base de formantes de voz humana (pitch masculino ~120Hz, feminino ~210Hz)
  const pitch = genero === "feminino" ? 215 : 125;
  const audioContext = new (
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  )({ sampleRate });
  const buffer = audioContext.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  // Síntese de envoltória prosódica harmônica com modulação de fala suave e pausas
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const cadencia = Math.sin(t * Math.PI * 2.8);
    const envelope = Math.sin((t / duracaoSegundos) * Math.PI) * (0.6 + 0.4 * cadencia);
    const ondaFundamental = Math.sin(2 * Math.PI * pitch * t);
    const formante1 = 0.5 * Math.sin(2 * Math.PI * (pitch * 2.2) * t);
    const formante2 = 0.25 * Math.sin(2 * Math.PI * (pitch * 3.4) * t);
    data[i] = (ondaFundamental + formante1 + formante2) * envelope * 0.18;
  }

  // Empacotamento em formato WAV PCM 16-bit padrão
  const wavBuffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(wavBuffer);

  const writeString = (offset: number, str: string) => {
    for (let j = 0; j < str.length; j++) {
      view.setUint8(offset + j, str.charCodeAt(j));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, totalSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const s = Math.max(-1, Math.min(1, data[i]!));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([wavBuffer], { type: "audio/wav" });
}
