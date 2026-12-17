import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const raiz = resolve(import.meta.dirname, "..");
const git = (args) => execFileSync("git", args, { cwd: raiz, encoding: "utf8" });
const commit = git(["rev-parse", "HEAD"]).trim();
const projeto = "avd-uisa-sistema-vision";
const auditoria = JSON.parse(
  readFileSync(join(raiz, "specs/023-microsoft-ia/evidencias/licencas-artefatos-linux.json")),
);
const lock = readFileSync(join(raiz, "servicos/microsoft-ia/requirements.lock"));
const conforme =
  auditoria.aprovacaoFinal === true &&
  !auditoria.bloqueiosConfirmados?.length &&
  auditoria.lockSHA256 === createHash("sha256").update(lock).digest("hex");
const caminhos = ["servicos/microsoft-ia", "specs/023-microsoft-ia/evidencias/licencas-artefatos-linux.json"];
const arquivos = git(["ls-tree", "-r", "--name-only", commit, "--", ...caminhos])
  .trim()
  .split("\n");
if (arquivos.some((f) => /(^|\/)\.env($|\.)|\.(p12|pfx|key|pem|pyc)$/i.test(f)))
  throw new Error("Arquivo sensível ou temporário rastreado no contexto.");
const plano = {
  projeto,
  commit,
  imagem: `us-central1-docker.pkg.dev/${projeto}/imob-facil/guimaraes-microsoft:ms-${commit.slice(0, 12)}`,
  inclui: caminhos,
  arquivos: arquivos.length,
  auditoriaAprovada: conforme,
  configuracao: "infra/gcp/producao/cloudbuild-microsoft.yaml",
  alteraServicos: false,
  alteraBanco: false,
  alteraTrafego: false,
};
if (!process.argv.includes("--executar")) console.log(JSON.stringify({ ...plano, executado: false }, null, 2));
else {
  if (!conforme) throw new Error("Auditoria final de licenças ainda não aprovada. Build bloqueado.");
  if (git(["status", "--porcelain"]).trim())
    throw new Error("Use uma cópia limpa do commit revisado antes de exportar.");
  const pasta = mkdtempSync(join(tmpdir(), "nossaguimaraes-microsoft-"));
  try {
    const arquivo = join(pasta, "fonte.tar"),
      fonte = join(pasta, "fonte");
    mkdirSync(fonte);
    execFileSync("git", ["archive", "--format=tar", `--output=${arquivo}`, commit, "--", ...caminhos], { cwd: raiz });
    execFileSync("tar", ["-xf", arquivo, "-C", fonte]);
    const r = JSON.parse(
      execFileSync(
        "gcloud",
        [
          "builds",
          "submit",
          fonte,
          `--project=${projeto}`,
          `--config=${join(raiz, plano.configuracao)}`,
          `--substitutions=_COMMIT=${commit},_IMAGEM=${plano.imagem}`,
          "--async",
          "--format=json",
        ],
        { cwd: raiz, encoding: "utf8" },
      ),
    );
    const registro = { ...plano, id: r.id, executado: true };
    mkdirSync(join(raiz, "output/producao"), { recursive: true });
    writeFileSync(join(raiz, "output/producao/build-microsoft.json"), `${JSON.stringify(registro, null, 2)}\n`);
    console.log(JSON.stringify(registro, null, 2));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}
