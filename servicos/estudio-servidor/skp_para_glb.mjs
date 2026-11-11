// Converte SKP em GLB instanciado PRESERVANDO: nome de cada material (para PBR), tag (layer) e nome da
// definição de cada nó (em extras), e as câmeras das cenas. Base: openskp (MIT).
import fs from "node:fs";
import { buildInstancedScene, parseSkp, toInstancedGLB } from "openskp";

const [, , entrada, saida] = process.argv;
const buf = fs.readFileSync(entrada);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const modelo = parseSkp(ab);
const cena = buildInstancedScene(ab, { frontSideOnly: true, respectEdgeVisibility: true });

// 1) Nome dos materiais: casa a cor + textura do material glTF com o material do SketchUp.
const chave = (r, g, b) => `${Math.round(r)},${Math.round(g)},${Math.round(b)}`;
const porCor = new Map();
for (const m of modelo.materials) {
  const k = chave(m.color.r, m.color.g, m.color.b);
  if (!porCor.has(k)) porCor.set(k, []);
  porCor.get(k).push(m);
}
const texNome = cena.textures.map((t) => t.name ?? t.sourceName ?? null);
cena.gltfMaterials.forEach((mat, i) => {
  const f = mat.pbrMetallicRoughness?.baseColorFactor ?? [0.8, 0.8, 0.8, 1];
  const cand = porCor.get(chave(f[0] * 255, f[1] * 255, f[2] * 255)) ?? [];
  const comTex = mat.pbrMetallicRoughness?.baseColorTexture;
  const escolhido = (comTex && cand.find((m) => m.texture)) || cand.find((m) => !m.texture) || cand[0];
  mat.name = escolhido ? escolhido.name : `Cor_${i}`;
  mat.extras = {
    origem: escolhido ? "sketchup" : "sem_correspondencia",
    textura: comTex ? texNome[comTex.index] : null,
  };
});

// 2) GLB instanciado com texturas.
const glb = toInstancedGLB(cena, { textures: true });

// 3) Reescreve o JSON acrescentando extras por nó (mesma ordem DFS do exportador) e as câmeras.
const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
const nJson = dv.getUint32(12, true);
const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + nJson)));
const extras = [];
(function dfs(n) {
  extras.push({ layer: n.layer, definicao: n.definitionName, nomeGerado: n.nameIsGenerated });
  for (const c of n.children) dfs(c);
})(cena.sceneHierarchy);
if (extras.length !== json.nodes.length) throw Error(`nós divergentes: ${extras.length} x ${json.nodes.length}`);
for (const [i, n] of json.nodes.entries()) n.extras = extras[i];
json.scenes[0].extras = {
  cameras: modelo.pages.map((p) => ({
    nome: p.name,
    eye: p.eye,
    target: p.target,
    up: p.up,
    fov: p.fov,
    paralela: p.parallel,
  })),
  unidades: modelo.units,
  tags: modelo.layers.map((l) => l.name),
};
const texto = new TextEncoder().encode(JSON.stringify(json));
const alinhado = Math.ceil(texto.length / 4) * 4;
const bin = glb.subarray(20 + nJson);
const out = new Uint8Array(20 + alinhado + bin.length);
const ov = new DataView(out.buffer);
out.set(glb.subarray(0, 12));
ov.setUint32(8, out.length, true);
ov.setUint32(12, alinhado, true);
ov.setUint32(16, 0x4e4f534a, true);
out.fill(32, 20, 20 + alinhado);
out.set(texto, 20);
out.set(bin, 20 + alinhado);
fs.writeFileSync(saida, out);
const semNome = cena.gltfMaterials.filter((m) => m.extras.origem !== "sketchup").length;
console.log(
  JSON.stringify({
    nos: json.nodes.length,
    malhas: json.meshes.length,
    materiais: cena.gltfMaterials.length,
    semNome,
    texturas: cena.textures.length,
    MB: (out.length / 1e6).toFixed(1),
  }),
);
