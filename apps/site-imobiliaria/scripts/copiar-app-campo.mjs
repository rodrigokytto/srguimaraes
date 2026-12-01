// Publica o app de campo do tablet também na web, em /app-campo/, a partir do mesmo código que vai no APK
// (apps/android/campo-tablet/www). Assim o tablet sem o APK usa a mesma versão, na mesma origem da API.
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const origem = fileURLToPath(new URL("../../android/campo-tablet/www/", import.meta.url));
const destino = fileURLToPath(new URL("../public/app-campo/", import.meta.url));
if (!existsSync(origem)) throw new Error(`App de campo não encontrado em ${origem}`);
rmSync(destino, { recursive: true, force: true });
cpSync(origem, destino, { recursive: true });
