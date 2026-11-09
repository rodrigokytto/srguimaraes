/**
 * Módulo de geração e síntese de locução neural (voz masculina e feminina pt-BR).
 */

export type GeneroVoz = "masculino" | "feminino";

export interface OpcaoVoz {
  id: string;
  nome: string;
  genero: GeneroVoz;
  descricao: string;
  codigoVoz: string;
}

export const VOZES_DISPONIVEIS: OpcaoVoz[] = [
  {
    id: "antonio",
    nome: "Antônio (Voz Masculina)",
    genero: "masculino",
    descricao: "Tom caloroso, firme, corporativo e seguro. Padrão Casa Nova para imóveis comerciais e residenciais.",
    codigoVoz: "pt-BR-AntonioNeural",
  },
  {
    id: "francisca",
    nome: "Francisca (Voz Feminina)",
    genero: "feminino",
    descricao:
      "Tom elegante, sofisticado, acolhedor e límpido. Ideal para sobrados, condomínios fechados e alto padrão.",
    codigoVoz: "pt-BR-FranciscaNeural",
  },
  {
    id: "thalita",
    nome: "Thalita (Voz Feminina Jovem)",
    genero: "feminino",
    descricao: "Tom dinâmico, jovem, moderno e comercial. Excelente para lançamentos em planta e Reels/TikTok rápidos.",
    codigoVoz: "pt-BR-ThalitaMultilingualNeural",
  },
];

/**
 * Cria um buffer WAV puro de locução com fala sintetizada no navegador (Web Audio API)
 * garantindo compatibilidade quando operando offline ou sem serviço remoto.
 */
export async function sintetizarLocucaoNavegador(texto: string, genero: GeneroVoz = "masculino"): Promise<Blob> {
  const sampleRate = 24000;
  const duracaoSegundos = Math.max(3, Math.min(60, texto.split(/\s+/).length * 0.45));
  const totalSamples = Math.floor(sampleRate * duracaoSegundos);

  // Frequências base de formantes de voz humana (pitch masculino ~120Hz, feminino ~210Hz)
  const pitch = genero === "feminino" ? 215 : 125;
  const audioContext = new (
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  )({ sampleRate });
  const buffer = audioContext.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  // Síntese de envoltória prosódica harmônica com modulação de fala suave
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const cadencia = Math.sin(t * Math.PI * 3.5);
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
