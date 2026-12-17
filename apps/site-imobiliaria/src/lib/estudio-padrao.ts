import type { Roteiro } from "@plataforma/api/estudio";
import { cronogramaCenas } from "@plataforma/api/estudio-tempos";

export type PadraoFilme =
  | "whatsapp"
  | "reels"
  | "post"
  | "tiktok"
  | "horizontal"
  | "tour-completo"
  | "super-tour"
  | "livre";
export type FonteFilme = { largura: number; altura: number; duracao?: number; fps?: number; codec?: string };
export type AvisoQualidade = { codigo: "resolucao" | "repeticao" | "codec" | "fluidez"; texto: string };

export function aplicarPadrao<T extends Roteiro>(p: T, padrao: PadraoFilme): T {
  if (padrao === "livre") return { ...p, edicao: { ...p.edicao, padrao } };
  const formato: Roteiro["formato"] =
    padrao === "post" ? "quadrado" : padrao === "horizontal" ? "horizontal" : "vertical";
  return {
    ...p,
    formato,
    duracao:
      padrao === "whatsapp"
        ? 23
        : padrao === "tiktok"
          ? 30
          : padrao === "post"
            ? 30
            : padrao === "horizontal"
              ? 60
              : padrao === "tour-completo"
                ? 60
                : padrao === "super-tour"
                  ? 120
                  : 47,
    chamada: "Seu sonho tem endereço.",
    edicao: { ...p.edicao, padrao, legendas: padrao === "tiktok" },
    cenas: p.cenas.map((c) => ({ ...c, enquadramento: "preencher", movimento: "aproximar" })),
  };
}

export function parametrosEntrega(padrao: PadraoFilme = "livre") {
  return {
    bitrate:
      padrao === "whatsapp"
        ? 2200000
        : padrao === "reels"
          ? 8500000
          : padrao === "tiktok"
            ? 7500000
            : padrao === "post"
              ? 6000000
              : padrao === "horizontal"
                ? 9000000
                : padrao === "super-tour"
                  ? 9500000
                  : padrao === "tour-completo"
                    ? 8500000
                    : 5000000,
    transicao: padrao === "super-tour" ? 0.6 : 0.45,
  };
}

export function formatarContato(contato: string) {
  const n = contato.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  return n.length === 11
    ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
    : n.length === 10
      ? `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`
      : contato;
}

export function avaliarFonte(
  f: FonteFilme,
  formato: Roteiro["formato"],
  enquadramento: "inteiro" | "preencher",
  segundos: number,
): AvisoQualidade[] {
  const [w, h] = formato === "vertical" ? [1080, 1920] : formato === "quadrado" ? [1080, 1080] : [1920, 1080];
  const escala =
    enquadramento === "preencher" ? Math.max(w / f.largura, h / f.altura) : Math.min(w / f.largura, h / f.altura);
  const avisos: AvisoQualidade[] = [];
  if (!Number.isFinite(escala) || escala > 1.5)
    avisos.push({
      codigo: "resolucao",
      texto:
        "Esta mídia precisa ser ampliada e pode perder nitidez. Envie uma perspectiva maior ou use o enquadramento inteiro.",
    });
  if (f.duracao !== undefined && f.duracao + 0.1 < segundos)
    avisos.push({
      codigo: "repeticao",
      texto: `Clipe de ${f.duracao.toFixed(1)}s em cena de ${segundos.toFixed(1)}s. O último quadro será mantido; adicione mais cenas para preservar o movimento.`,
    });
  if (f.codec && !f.codec.startsWith("avc1") && !f.codec.startsWith("avc3"))
    avisos.push({
      codigo: "codec",
      texto: "Este clipe pode não abrir em todos os navegadores. Prefira MP4 com vídeo H.264.",
    });
  if (f.fps !== undefined && f.fps < 23)
    avisos.push({
      codigo: "fluidez",
      texto:
        "Clipe abaixo de 23 quadros por segundo. A exportação em 30 fps não recupera movimentos que faltam na origem.",
    });
  return avisos;
}

export function selecionarCenasAutomaticas<T extends Roteiro>(p: T): T {
  const maximo = Math.max(
    1,
    Math.min(
      p.edicao?.padrao === "whatsapp" ? 5 : p.edicao?.padrao === "super-tour" ? 15 : 9,
      Math.floor((p.duracao - 4) / 3),
    ),
  );
  if (p.cenas.length <= maximo) return p;
  return {
    ...p,
    cenas: Array.from({ length: maximo }, (_, i) => p.cenas[Math.round((i * (p.cenas.length - 1)) / (maximo - 1))]!),
  };
}

/** Direção editorial explícita: aplicada somente pelo botão, preservando textos editados até essa ação. */
/** Direção editorial fidedigna: preserva engenharia, volumes reais e conformidade técnica da construtora. */
export function direcaoVisualEditorial(imagem: boolean, nomeMarca = "Guimarães Construtora") {
  const fidelidade = `Use a referência como projeto arquitetônico e de engenharia obrigatório para a ${nomeMarca}. Preserve volumes, proporções, implantação, portas, janelas e materiais identificáveis. Não invente piscina, interiores, etapas executadas ou áreas ausentes na referência. Não adicione pessoas, veículos, textos, marcas ou logotipos. Resultado fidedigno ao projeto executivo.`;
  return imagem
    ? `Fotografia arquitetônica e de engenharia editorial. ${fidelidade} Melhore iluminação, contraste e acabamento: texturas naturais de concreto, madeira nobre, vidro e pedra, sombras de contato, reflexos coerentes e iluminação indireta. Luz natural com preenchimento limpo. Verticais rigorosamente corrigidas, nitidez de engenharia e cores fiéis. Não redesenhe o projeto.`
    : `Plano arquitetônico contínuo, movimento suave e cinematográfico de câmera, perspectiva coerente com a obra. ${fidelidade} Formas, esquadrias e acabamentos devem permanecer 100% estáveis durante todo o vídeo. Sem deformação, cortes bruscos ou alterações de layout. Luz natural e movimento com início e fim suaves.`;
}

/** Direção editorial explícita: aplicada somente pelo botão, preservando textos editados até essa ação. */
export function direcaoVisualGuimaraes(imagem: boolean) {
  return direcaoVisualEditorial(imagem, "Guimarães Construtora");
}

export function selecionarCamerasVisuais(cameras: { eye: number[]; target: number[] }[]) {
  const visitas = cameras
    .map((c, i) => ({
      i,
      inclinacao:
        Math.abs(c.target[2]! - c.eye[2]!) / Math.max(0.001, Math.hypot(...c.target.map((v, j) => v - c.eye[j]!))),
    }))
    .filter((c) => c.inclinacao < 0.65)
    .map((c) => c.i);
  const validas = visitas.length ? visitas : cameras.map((_, i) => i);
  return validas.length <= 3 ? validas : [validas[0]!, validas[Math.round((validas.length - 1) / 2)]!, validas.at(-1)!];
}

/** Melhora a direção sem substituir mídias, textos comerciais ou alegações do projeto. */
export function aplicarCinema<T extends Roteiro>(p: T, nomeMarca?: string): T {
  return {
    ...p,
    edicao: {
      ...p.edicao,
      padrao: p.edicao?.padrao ?? "livre",
      acabamento: "cinema",
      gerarAoImportar: false,
      simularConstrucao: false,
      legendas: p.edicao?.legendas ?? false,
    },
    cenas: p.cenas.map((c) => ({
      ...c,
      ritmo: c.ritmo ?? "equilibrado",
      tratamento: c.tratamento ?? "preservar",
      prompt: c.prompt || direcaoVisualEditorial(false, nomeMarca),
    })),
  };
}

export function impedimentosCinema(p: Roteiro, fontes: { id: string; avisos: AvisoQualidade[] }[]) {
  const problemas: string[] = [];
  const tempos = cronogramaCenas(p);
  if (!p.cenas.length) problemas.push("Inclua referências antes de produzir.");
  if (tempos.some((t) => t.duracao < 1 || t.duracao > 8))
    problemas.push("Organize cenas de 1 a 8 segundos: inclua mais referências ou ajuste o ritmo.");
  for (const [i, c] of p.cenas.entries()) {
    const revisao = fontes.find((f) => f.id === c.id);
    if (!revisao) problemas.push(`Cena ${i + 1}: revise a qualidade da referência.`);
    else
      for (const a of revisao.avisos)
        if (["resolucao", "repeticao", "fluidez"].includes(a.codigo)) problemas.push(`Cena ${i + 1}: ${a.texto}`);
  }
  return problemas;
}
