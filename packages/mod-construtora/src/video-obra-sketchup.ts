import { z } from "zod";

/**
 * Módulo de Pipeline de Vídeo 3D de Obra & Lançamento a partir de SketchUp (.skp) e BIM
 * Guimarães Engenharia & Construção
 *
 * Funcionalidades:
 * - Decomposição de modelos 3D em 4 fases sequenciais de engenharia:
 *   1. Terraplanagem e Fundação (Radier, Sapatas, Estacas);
 *   2. Superestrutura (Pilares, Vigas e Lajes maciças/protendidas);
 *   3. Envoltória (Alvenaria de vedação, Esquadrias e Cobertura);
 *   4. Acabamentos, Pintura e Paisagismo final;
 * - Geração de roteiro cinematográfico estruturado com marcações de tempo e câmera orbital 360°;
 * - Geração de texto para áudio de narração técnica (TTS) com locução em português;
 * - Metadados de renderização (resolução 1080p/4K, taxa de quadros 60fps, iluminação solar MT).
 */

export const CenaEvolucao3dSchema = z.object({
  faseNumero: z.number().int().min(1).max(4),
  faseNome: z.string(),
  duracaoSegundos: z.number().positive(),
  cameraConfig: z.object({
    tipoMovimento: z.enum(["orbital_360", "drone_flythrough", "zoom_in_detalhe", "timelapse_fixo"]),
    posicaoInicial: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    posicaoFinal: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    anguloFov: z.number().default(60),
  }),
  camadasAtivasSkp: z.array(z.string()), // Tags/Layers do SketchUp ativadas nesta cena
  textoNarracaoTts: z.string(),
  avancoFisicoPercentualInicio: z.number(),
  avancoFisicoPercentualFim: z.number(),
  legendaSobreposta: z.string(),
});
export type CenaEvolucao3d = z.infer<typeof CenaEvolucao3dSchema>;

export interface RoteiroVideoObraSketchup {
  projetoId: string;
  nomeObra: string;
  arquivoOrigemSkp: string;
  duracaoTotalSegundos: number;
  resolucao: "1080p_full_hd" | "4k_ultra_hd";
  taxaQuadrosFps: number;
  cenas: CenaEvolucao3d[];
  configuracaoSolarMatoGrosso: {
    latitude: number; // -14.62
    longitude: number; // -57.49 (Tangará da Serra)
    horaSimulada: string; // "10:30" (Luz dourada do cerrado)
  };
  narracaoCompletaTexto: string;
}

/**
 * Cria o roteiro completo de evolução de obra em vídeo 3D a partir do modelo SketchUp
 */
export function gerarRoteiroVideoObraSkp(params: {
  projetoId: string;
  nomeObra: string;
  arquivoOrigemSkp: string;
  duracaoAlvoSegundos?: number; // Padrão 60 segundos
  resolucao?: "1080p_full_hd" | "4k_ultra_hd";
}): RoteiroVideoObraSketchup {
  const duracao = params.duracaoAlvoSegundos ?? 60;
  const duracaoPorCena = Number((duracao / 4).toFixed(1));

  const cenas: CenaEvolucao3d[] = [
    {
      faseNumero: 1,
      faseNome: "1. Fundação e Infraestrutura",
      duracaoSegundos: duracaoPorCena,
      cameraConfig: {
        tipoMovimento: "drone_flythrough",
        posicaoInicial: { x: -30, y: -40, z: 25 },
        posicaoFinal: { x: 0, y: -20, z: 12 },
        anguloFov: 65,
      },
      camadasAtivasSkp: ["Terreno_Natural", "Terraplanagem", "Fundacao_Radier", "Drenagem"],
      textoNarracaoTts: `Iniciamos a implantação do ${params.nomeObra} com a regularização topográfica e a concretagem das fundações em radier e sapatas armadas, garantindo solidez estrutural e perfeita estanqueidade.`,
      avancoFisicoPercentualInicio: 0,
      avancoFisicoPercentualFim: 25,
      legendaSobreposta: "Fase 01: Terraplanagem & Fundação Estrutural",
    },
    {
      faseNumero: 2,
      faseNome: "2. Superestrutura de Concreto Armado",
      duracaoSegundos: duracaoPorCena,
      cameraConfig: {
        tipoMovimento: "orbital_360",
        posicaoInicial: { x: 20, y: -25, z: 15 },
        posicaoFinal: { x: -20, y: 25, z: 15 },
        anguloFov: 60,
      },
      camadasAtivasSkp: ["Terreno_Natural", "Fundacao_Radier", "Pilares", "Vigas", "Lajes"],
      textoNarracaoTts: `A superestrutura ganha forma com pilares e vigas em concreto FCK 25MPa e aço CA-50 rigorosamente ensaiados em laboratório, seguindo as diretrizes da ABNT NBR 6118.`,
      avancoFisicoPercentualInicio: 25,
      avancoFisicoPercentualFim: 55,
      legendaSobreposta: "Fase 02: Estrutura em Concreto Armado FCK 25MPa",
    },
    {
      faseNumero: 3,
      faseNome: "3. Alvenaria, Cobertura e Instalações",
      duracaoSegundos: duracaoPorCena,
      cameraConfig: {
        tipoMovimento: "zoom_in_detalhe",
        posicaoInicial: { x: -10, y: -15, z: 8 },
        posicaoFinal: { x: -2, y: -5, z: 4 },
        anguloFov: 55,
      },
      camadasAtivasSkp: [
        "Terreno_Natural",
        "Fundacao_Radier",
        "Pilares",
        "Vigas",
        "Lajes",
        "Alvenaria",
        "Cobertura",
        "Instalacoes_Hidraulicas_Eletricas",
      ],
      textoNarracaoTts: `Na sequência, erguem-se as alvenarias de vedação com isolamento termoacústico, cobertura em telhas termoacústicas e todo o cabeamento elétrico e rede de tubulação Tigre.`,
      avancoFisicoPercentualInicio: 55,
      avancoFisicoPercentualFim: 85,
      legendaSobreposta: "Fase 03: Alvenaria, Telhado & Instalações Embutidas",
    },
    {
      faseNumero: 4,
      faseNome: "4. Acabamentos, Pintura e Entrega",
      duracaoSegundos: duracaoPorCena,
      cameraConfig: {
        tipoMovimento: "orbital_360",
        posicaoInicial: { x: 0, y: -35, z: 20 },
        posicaoFinal: { x: 30, y: 0, z: 10 },
        anguloFov: 60,
      },
      camadasAtivasSkp: [
        "Terreno_Natural",
        "Fundacao_Radier",
        "Pilares",
        "Vigas",
        "Lajes",
        "Alvenaria",
        "Cobertura",
        "Instalacoes_Hidraulicas_Eletricas",
        "Esquadrias_Aluminio",
        "Pintura_Textura",
        "Piso_Porcelanato",
        "Paisagismo",
      ],
      textoNarracaoTts: `Concluímos com o assentamento de porcelanato retificado, esquadrias de alumínio, pintura acrílica premium e paisagismo completo. O ${params.nomeObra} está pronto para morar e viver os melhores momentos da sua família.`,
      avancoFisicoPercentualInicio: 85,
      avancoFisicoPercentualFim: 100,
      legendaSobreposta: "Fase 04: Acabamentos Nobres, Paisagismo & Chaves na Mão",
    },
  ];

  const narracaoCompleta = cenas.map((c) => c.textoNarracaoTts).join(" ");

  return {
    projetoId: params.projetoId,
    nomeObra: params.nomeObra,
    arquivoOrigemSkp: params.arquivoOrigemSkp,
    duracaoTotalSegundos: duracao,
    resolucao: params.resolucao || "1080p_full_hd",
    taxaQuadrosFps: 60,
    cenas,
    configuracaoSolarMatoGrosso: {
      latitude: -14.622,
      longitude: -57.491, // Tangará da Serra
      horaSimulada: "10:30",
    },
    narracaoCompletaTexto: narracaoCompleta,
  };
}
