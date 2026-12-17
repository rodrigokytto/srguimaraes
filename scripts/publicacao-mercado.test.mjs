import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const roteiro = readFileSync(new URL("../infra/gcp/producao/publicar-mercado-autonomo.sh", import.meta.url), "utf8");
function ensaio({ antiga = false, backupFalha = false }) {
  const pasta = mkdtempSync(join(tmpdir(), "publicacao-mercado-")),
    repo = join(pasta, "repo"),
    bin = join(pasta, "bin"),
    log = join(pasta, "chamadas");
  mkdirSync(join(repo, "infra/gcp/producao"), { recursive: true });
  mkdirSync(bin);
  const git = (...args) =>
    execFileSync("git", args, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  try {
    writeFileSync(join(repo, "infra/gcp/producao/publicar-mercado-autonomo.sh"), roteiro);
    writeFileSync(
      join(repo, "infra/gcp/producao/trocar-para-unificada.sh"),
      '#!/usr/bin/env bash\necho "PROMOCAO $*" >> "$LOG_TESTE"\n',
    );
    git("init", "-b", "main");
    git("config", "user.name", "Teste Publicação");
    git("config", "user.email", "teste@example.invalid");
    git("add", ".");
    git("commit", "-m", "base");
    const anterior = git("rev-parse", "HEAD");
    writeFileSync(join(repo, "manifesto.json"), "{}\n");
    git("add", ".");
    git("commit", "-m", "evidencias da main");
    const atual = git("rev-parse", "HEAD");
    git("remote", "add", "origin", repo);
    git("branch", "mercado-autonomo");
    writeFileSync(
      join(bin, "gcloud"),
      `#!/usr/bin/env bash
set -eu
echo "$*" >> "$LOG_TESTE"
case "$1 $2 $3" in
  'run services describe') echo '{"status":{"traffic":[{"percent":100,"revisionName":"guimaraes-teste-00085-gux"}]}}' ;;
  'run revisions describe') echo 'us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/guimaraes-producao@sha256:abc' ;;
  'artifacts docker tags') echo "portal-$COMMIT_TESTE" ;;
  'sql backups create') ${backupFalha ? "exit 1" : "echo 'backup concluido'"} ;;
  'sql backups list') echo '[{"id":"teste","status":"SUCCESSFUL"}]' ;;
  *) exit 90 ;;
esac
`,
      { mode: 0o755 },
    );
    writeFileSync(join(bin, "curl"), '#!/usr/bin/env bash\necho \'{"ok":true,"persistente":true}\'\n', { mode: 0o755 });
    const r = spawnSync(
      "bash",
      ["infra/gcp/producao/publicar-mercado-autonomo.sh", "promover", "guimaraes-teste-00087-mig"],
      {
        cwd: repo,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          BRANCH: "main",
          LOG_TESTE: log,
          COMMIT_TESTE: (antiga ? anterior : atual).slice(0, 12),
        },
      },
    );
    return { status: r.status, saida: r.stdout + r.stderr, log: readFileSync(log, "utf8") };
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}
test("recusa imagem anterior ao merge completo da main sem tocar backup ou tráfego", () => {
  const r = ensaio({ antiga: true });
  assert.equal(r.status, 3, r.saida);
  assert.match(r.saida, /não contém a main completa/);
  assert.doesNotMatch(r.log, /sql backups|PROMOCAO/);
});
test("backup falho impede promoção mesmo com main preservada", () => {
  const r = ensaio({ backupFalha: true });
  assert.notEqual(r.status, 0, r.saida);
  assert.match(r.log, /sql backups create/);
  assert.doesNotMatch(r.log, /PROMOCAO/);
});
test("só promove depois de conferir backup bem-sucedido", () => {
  const r = ensaio({});
  assert.equal(r.status, 0, r.saida);
  assert.match(r.log, /sql backups list/);
  assert.ok(r.log.indexOf("sql backups list") < r.log.indexOf("PROMOCAO promover"));
});
test("publicação não chama ativação dos canais automaticamente", () => {
  const tudo = roteiro.slice(roteiro.indexOf("  tudo)"));
  assert.doesNotMatch(tudo, /\n\s+ligar\s*\n/);
  assert.match(tudo, /canais não ativados/);
});

test("coletor empresarial inicia com remoção simples de tipos usada pelo Node 22 do CI", () => {
  const fonte = readFileSync(new URL("../packages/mod-integracoes/src/prospeccao.ts", import.meta.url), "utf8");
  assert.doesNotThrow(() => stripTypeScriptTypes(fonte, { mode: "strip" }));
});
