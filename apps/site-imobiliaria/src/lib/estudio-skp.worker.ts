import { buildInstancedScene, parseSkp, toInstancedGLB } from "openskp";

/** A conversão roda isolada da interface, sem enviar o projeto a conversores externos. */
self.onmessage = (evento: MessageEvent<ArrayBuffer>) => {
  try {
    const bytes = evento.data;
    if (bytes.byteLength > 500 * 1024 * 1024) throw Error("Modelo acima de 500 MB.");
    const modelo = parseSkp(bytes);
    const cena = buildInstancedScene(bytes);
    if (!cena.meshResources.length || !cena.bounds) throw Error("O arquivo não contém geometria renderizável.");
    const glb = toInstancedGLB(cena, { textures: true });
    const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength),
      n = dv.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + n)));
    const cameras = modelo.pages.filter((p) => p.eye && p.target && p.up).slice(0, 20);
    json.scenes[0].extras = {
      ...json.scenes[0].extras,
      origemSketchup: {
        versao: modelo.version,
        componentes: modelo.definitions.size,
        materiais: modelo.materials.length,
        cameras,
      },
    };
    const texto = new TextEncoder().encode(JSON.stringify(json)),
      alinhado = Math.ceil(texto.length / 4) * 4;
    const bin = glb.subarray(20 + n),
      saida = new Uint8Array(20 + alinhado + bin.length),
      v = new DataView(saida.buffer);
    saida.set(glb.subarray(0, 12));
    v.setUint32(8, saida.length, true);
    v.setUint32(12, alinhado, true);
    v.setUint32(16, 0x4e4f534a, true);
    saida.fill(32, 20, 20 + alinhado);
    saida.set(texto, 20);
    saida.set(bin, 20 + alinhado);
    if (saida.byteLength > 500 * 1024 * 1024)
      throw Error("O modelo convertido excede 500 MB. Divida o projeto em partes.");
    self.postMessage(
      {
        glb: saida.buffer,
        componentes: modelo.definitions.size,
        materiais: modelo.materials.length,
        cameras: cameras.length,
      },
      { transfer: [saida.buffer] },
    );
  } catch (e) {
    self.postMessage({ erro: e instanceof Error ? e.message : "Não foi possível ler a geometria deste SketchUp." });
  }
};
