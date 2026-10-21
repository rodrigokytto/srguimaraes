#!/usr/bin/env node
// Hook do Claude Code (PostToolUse): formata com o Biome o arquivo que o agente acabou de editar.
// Recebe o evento em JSON pela entrada padrão. Nunca bloqueia o agente.
import { spawnSync } from "node:child_process";

let entrada = "";
process.stdin.on("data", (parte) => {
  entrada += parte;
});
process.stdin.on("end", () => {
  try {
    const arquivo = JSON.parse(entrada)?.tool_input?.file_path;
    if (typeof arquivo === "string" && /\.(ts|tsx|js|mjs|cjs|json|jsonc|css)$/.test(arquivo)) {
      spawnSync(
        "node_modules/.bin/biome",
        ["check", "--write", "--no-errors-on-unmatched", "--files-ignore-unknown=true", arquivo],
        { stdio: "ignore" },
      );
    }
  } catch {
    // Evento inesperado: não atrapalha o agente.
  }
});
