/**
 * Carrega o Pannellum 2.5.6 (MIT, arquivos distribuídos em /vendor/pannellum, licença em /licencas/pannellum-MIT.txt)
 * só quando um tour é aberto, para não pesar nas outras páginas.
 */
export interface VisualizadorPannellum {
  getYaw(): number;
  getPitch(): number;
  getScene(): string;
  loadScene(id: string): void;
  on(evento: "scenechange", fn: (id: string) => void): void;
  destroy(): void;
}
interface Pannellum {
  viewer(elemento: HTMLElement, configuracao: unknown): VisualizadorPannellum;
}
declare global {
  interface Window {
    pannellum?: Pannellum;
  }
}

let carregando: Promise<Pannellum> | null = null;

export function carregarPannellum(): Promise<Pannellum> {
  if (window.pannellum) return Promise.resolve(window.pannellum);
  if (carregando) return carregando;
  carregando = new Promise<Pannellum>((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/vendor/pannellum/pannellum.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "/vendor/pannellum/pannellum.js";
    js.async = true;
    js.onload = () => (window.pannellum ? resolve(window.pannellum) : reject(new Error("Pannellum não carregou.")));
    js.onerror = () => {
      carregando = null;
      reject(new Error("Não foi possível carregar o visualizador 360°."));
    };
    document.head.appendChild(js);
  });
  return carregando;
}

export interface ComodoTour {
  id: string;
  nome: string;
  fotoId: string | null;
  x: number | null;
  y: number | null;
}
export interface PontoTour {
  de: string;
  para: string;
  yaw: number;
  pitch: number;
}

/** Configuração de várias cenas: cada cômodo com foto é uma cena; cada ponto vira um hotspot de navegação. */
export function configuracaoTour(
  comodos: ComodoTour[],
  pontos: PontoTour[],
  inicial: string | null,
  urlFoto: (fotoId: string) => string,
) {
  const comFoto = comodos.filter((c) => c.fotoId);
  const nome = new Map(comFoto.map((c) => [c.id, c.nome]));
  const scenes: Record<string, unknown> = {};
  for (const c of comFoto)
    scenes[c.id] = {
      title: c.nome,
      type: "equirectangular",
      panorama: urlFoto(c.fotoId as string),
      hotSpots: pontos
        .filter((p) => p.de === c.id && nome.has(p.para))
        .map((p) => ({
          pitch: p.pitch,
          yaw: p.yaw,
          type: "scene",
          text: `Ir para ${nome.get(p.para)}`,
          sceneId: p.para,
        })),
    };
  return {
    default: {
      firstScene: inicial && nome.has(inicial) ? inicial : comFoto[0]?.id,
      autoLoad: true,
      sceneFadeDuration: 600,
    },
    scenes,
  };
}
