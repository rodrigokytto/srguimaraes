import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const require = createRequire(import.meta.url),
  raiz = fileURLToPath(new URL("../", import.meta.url)),
  destino = join(raiz, "public/ocr");
mkdirSync(destino, { recursive: true });
const pacote = dirname(require.resolve("tesseract.js/package.json"));
const core = dirname(require.resolve("tesseract.js-core/package.json", { paths: [pacote] }));
copyFileSync(join(pacote, "dist/worker.min.js"), join(destino, "worker.min.js"));
for (const f of readdirSync(core).filter((f) => /\.wasm(?:\.js)?$/.test(f)))
  copyFileSync(join(core, f), join(destino, f));

for (const [nome, pasta] of [
  ["tesseract-js", pacote],
  ["tesseract-core", core],
])
  copyFileSync(join(pasta, nome === "tesseract-js" ? "LICENSE.md" : "LICENSE"), join(destino, `${nome}-LICENSE.txt`));

if (
  createHash("sha256")
    .update(readFileSync(join(destino, "por.traineddata")))
    .digest("hex") !== "c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb"
)
  throw Error("Modelo português diferente do arquivo homologado.");

// Expõe o mesmo leitor do PWA para o app de campo, sem importação de CDN.
await build({
  configFile: false,
  root: raiz,
  publicDir: false,
  build: {
    emptyOutDir: false,
    outDir: destino,
    lib: { entry: join(raiz, "src/lib/ocr-local.ts"), formats: ["es"], fileName: () => "campo.js" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});

// Garantir aliases dos vídeos 3D da Construtora e SketchUp a partir dos masters oficiais
const pastaVideos = join(raiz, "public/videos");
try {
  const masterFinal = join(pastaVideos, "CasaNova_Novo_Video_Multicanal_EfeitosEspeciais_76s.mp4");
  const masterTaruma = join(pastaVideos, "CasaNova_Tour_Longo_Completo_76s.mp4");
  const masterBuritis = join(pastaVideos, "CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4");
  if (existsSync(masterFinal)) {
    copyFileSync(masterFinal, join(pastaVideos, "video_obra_sketchup_final.mp4"));
  }
  if (existsSync(masterTaruma)) {
    copyFileSync(masterTaruma, join(pastaVideos, "obra_taruma_prime_sketchup.mp4"));
  }
  if (existsSync(masterBuritis)) {
    copyFileSync(masterBuritis, join(pastaVideos, "obra_buritis_europa_sketchup.mp4"));
  }
} catch {
  /* cópia de conveniência para build */
}
