import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const raiz = resolve(import.meta.dirname, ".."),
  git = (args) => execFileSync("git", args, { cwd: raiz, encoding: "utf8" });
const commit = git(["rev-parse", "HEAD"]).trim();
const caminhos = [
  "Dockerfile",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "package.json",
  "tsconfig.base.json",
  "turbo.json",
  "apps",
  "packages",
  "vendor/modelos.tsv",
  "infra/gcp/producao/testar-imagem.sh",
];
const arquivos = git(["ls-tree", "-r", "--name-only", commit, "--", ...caminhos])
  .trim()
  .split("\n");
if (arquivos.some((f) => /(^|\/)\.env($|\.)|\.(p12|pfx|key|pem)$/i.test(f)))
  throw new Error("Arquivo de configuração/certificado sensível rastreado. Revise antes de exportar.");
const projeto = "avd-uisa-sistema-vision",
  imagem = `us-central1-docker.pkg.dev/${projeto}/imob-facil/guimaraes-producao:portal-${commit.slice(0, 12)}`;
const plano = {
  projeto,
  commit,
  imagem,
  arquivos: arquivos.length,
  inclui: caminhos,
  exclui: [".git", ".env", "credenciais e certificados", "docs", "output", "node_modules"],
  configuracao: "infra/gcp/producao/cloudbuild-imagem.yaml",
  alteraServicos: false,
  alteraBanco: false,
  alteraTrafego: false,
};
if (!process.argv.includes("--executar")) {
  console.log(JSON.stringify({ ...plano, executado: false }, null, 2));
} else {
  if (git(["status", "--porcelain"]).trim())
    throw new Error("Use uma cópia limpa do commit revisado antes de exportar.");
  const pasta = mkdtempSync(join(tmpdir(), "nossaguimaraes-imagem-"));
  try {
    const arquivo = join(pasta, "fonte.tar"),
      fonte = join(pasta, "fonte");
    mkdirSync(fonte);
    execFileSync("git", ["archive", "--format=tar", `--output=${arquivo}`, commit, "--", ...caminhos], { cwd: raiz });
    execFileSync("tar", ["-xf", arquivo, "-C", fonte]);
    const resultado = execFileSync(
      "gcloud",
      [
        "builds",
        "submit",
        fonte,
        `--project=${projeto}`,
        `--config=${join(raiz, plano.configuracao)}`,
        `--substitutions=_COMMIT=${commit},_IMAGEM=${imagem}`,
        "--async",
        "--format=json",
      ],
      { cwd: raiz, encoding: "utf8" },
    );
    const d = JSON.parse(resultado),
      registro = { ...plano, id: d.id, executado: true };
    mkdirSync(join(raiz, "output/producao"), { recursive: true });
    writeFileSync(join(raiz, "output/producao/build.json"), `${JSON.stringify(registro, null, 2)}\n`);
    console.log(JSON.stringify(registro, null, 2));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}
