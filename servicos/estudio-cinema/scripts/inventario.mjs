// Inventário do SketchUp: versão, unidades, tags, cenas (câmeras), materiais e componentes.
import fs from "node:fs";
import { buildScene, extractThumbnail, parseSkp, toGLB } from "openskp";

const [, , entrada, saidaDir] = process.argv;
const buf = fs.readFileSync(entrada);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const m = parseSkp(ab);
const defs = [...m.definitions.values()];
const contagem = new Map();
const visitar = (d, mult) => {
  for (const inst of d.instances ?? []) {
    const filho = m.definitions.get(inst.definitionId ?? inst.definition ?? inst.defId);
    if (!filho) continue;
    contagem.set(filho.name, (contagem.get(filho.name) ?? 0) + mult);
  }
};
visitar(m.root, 1);
const inv = {
  versao: m.version,
  unidades: m.units,
  tags: m.layers.map((l) => l.name),
  cenas: m.pages.map((p) => ({
    nome: p.name,
    eye: p.eye,
    target: p.target,
    up: p.up,
    fov: p.fov,
    paralela: p.parallel,
    tagsOcultas: p.hiddenLayers,
  })),
  materiais: m.materials.map((x) => ({
    nome: x.name,
    cor: x.color,
    transparencia: x.transparency,
    textura: x.texture
      ? {
          nome: x.texture.name ?? x.texture.filename,
          w: x.texture.width,
          h: x.texture.height,
          bytes: x.texture.data?.length,
        }
      : null,
  })),
  definicoes: defs.length,
  componentesNoTopo: [...contagem.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80),
  nomesDefinicoes: defs.map((d) => d.name).filter(Boolean),
};
fs.mkdirSync(saidaDir, { recursive: true });
fs.writeFileSync(`${saidaDir}/inventario.json`, JSON.stringify(inv, null, 2));
const th = extractThumbnail(ab);
if (th?.data) fs.writeFileSync(`${saidaDir}/miniatura.${th.mime === "image/png" ? "png" : "jpg"}`, th.data);
const cena = buildScene(ab);
const glb = toGLB(cena, { textures: true });
fs.writeFileSync(`${saidaDir}/modelo.glb`, glb);
console.log(
  JSON.stringify(
    {
      versao: inv.versao,
      unidades: inv.unidades,
      tags: inv.tags.length,
      cenas: inv.cenas.map((c) => c.nome),
      materiais: inv.materiais.length,
      definicoes: inv.definicoes,
      glbMB: (glb.length / 1e6).toFixed(1),
    },
    null,
    1,
  ),
);
