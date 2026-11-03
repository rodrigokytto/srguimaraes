import type { CapacidadesEstudio, Projeto } from "./estudio";

export type PreviaExportacao = { url: string; projetoId: string; renderId: string };
/** A URL temporária só pertence à exportação que foi carregada, nunca ao próximo projeto. */
export function previaDaExportacao(
  previa: PreviaExportacao | null,
  projeto: Projeto | null,
  selecionado: string | null,
) {
  return previa &&
    projeto &&
    projeto.id === selecionado &&
    previa.projetoId === projeto.id &&
    previa.renderId === projeto.render?.id &&
    projeto.render.estado === "pronto" &&
    projeto.render.arquivo
    ? previa.url
    : null;
}
/** O motor assíncrono do servidor é independente dos conectores usados na montagem do navegador. */
export function gpuDisponivel(caps: CapacidadesEstudio | null) {
  return (
    !!caps?.producaoGpu ||
    ["comfyui_archviz", "comfyui_wan"].every((id) => caps?.provedores.some((v) => v.id === id && v.configurado))
  );
}
