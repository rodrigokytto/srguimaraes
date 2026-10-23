import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { prepararArquivos, revisar, validarResposta } from "./vertex.mjs";

test("não envia arquivos com nomes de credenciais nem binários ao modelo", () => {
  const r = prepararArquivos(
    [".env", ".env.producao", "certificado.pem", "pasta/secrets.json", "foto.png", "src/a.ts"].map((filename) => ({
      filename,
      patch: filename.endsWith(".png") ? undefined : "+const x=1;",
    })),
  );
  assert.equal(r.omitidos, 5);
  assert.deepEqual(
    r.aceitos.map((a) => a.caminho),
    ["src/a.ts"],
  );
});
test("recusa diff grande em vez de produzir revisão silenciosamente parcial", () => {
  assert.throws(() => prepararArquivos(Array.from({ length: 101 }, () => ({ filename: "a" }))));
  assert.throws(() => prepararArquivos([{ filename: "a", patch: "x".repeat(160_001) }]));
});
test("recusa caminho inventado, link e menção vindos do modelo", () => {
  const a = { caminho: "src/a.ts", prioridade: "alta", descricao: "A consulta não filtra o tenant." };
  assert.deepEqual(validarResposta({ achados: [a] }, ["src/a.ts"]), [a]);
  for (const mudanca of [
    { caminho: "outro.ts" },
    { descricao: "Acesse https://externo.exemplo" },
    { descricao: "Solicite acesso ao @administrador" },
  ]) {
    assert.throws(() => validarResposta({ achados: [{ ...a, ...mudanca }] }, ["src/a.ts"]));
  }
});

for (const mudou of [false, true]) {
  test(`fluxo completo: ${mudou ? "recusa SHA alterado sem publicar" : "publica comentário do SHA examinado"}`, async (t) => {
    const pasta = await mkdtemp(join(tmpdir(), "revisor-vertex-"));
    const evento = join(pasta, "evento.json");
    await writeFile(evento, JSON.stringify({ inputs: { numero_pr: "24" } }));
    const original = globalThis.fetch;
    const chamadas = [];
    t.after(async () => {
      globalThis.fetch = original;
      await rm(pasta, { recursive: true });
    });
    const pr = {
      base: { ref: "main", repo: { full_name: "rrodrigogon-byte/Imob_facil" } },
      head: { sha: "abc123", repo: { full_name: "rrodrigogon-byte/Imob_facil" } },
      state: "open",
      draft: false,
      changed_files: 1,
    };
    const respostas = [
      pr,
      [{ filename: "a.ts", patch: "+const x = 1;" }],
      {
        candidates: [{ finishReason: "STOP", content: { parts: [{ text: '{"achados":[]}' }] } }],
        usageMetadata: { totalTokenCount: 20 },
      },
      mudou ? { ...pr, head: { ...pr.head, sha: "outro" } } : pr,
      { id: 1 },
    ];
    globalThis.fetch = async (url, opcoes) => {
      chamadas.push({ url, opcoes });
      return { ok: true, json: async () => respostas.shift() };
    };
    const env = {
      GITHUB_REPOSITORY: "rrodrigogon-byte/Imob_facil",
      GITHUB_EVENT_NAME: "workflow_dispatch",
      GITHUB_EVENT_PATH: evento,
      GITHUB_TOKEN: "token-ficticio-github",
      VERTEX_ACCESS_TOKEN: "token-ficticio-vertex",
    };
    if (mudou) {
      await assert.rejects(revisar(env), /PR mudou/);
      assert.equal(chamadas.length, 4);
    } else {
      await revisar(env);
      assert.equal(chamadas.length, 5);
      const comentario = JSON.parse(chamadas[4].opcoes.body).body;
      assert.match(comentario, /Commit: abc123/);
      assert.match(comentario, /não executa testes/);
      assert.equal(comentario.includes("token-ficticio"), false);
    }
    assert.match(chamadas[2].url, /^https:\/\/aiplatform.googleapis.com\//);
    assert.equal(chamadas[2].opcoes.body.includes("token-ficticio"), false);
  });
}

test("falha HTTP informa apenas serviço e status, sem ler corpo sensível", async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), "revisor-http-"));
  const evento = join(pasta, "evento.json");
  await writeFile(evento, JSON.stringify({ inputs: { numero_pr: "26" } }));
  const original = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = original;
    await rm(pasta, { recursive: true });
  });
  globalThis.fetch = async () => ({
    ok: false,
    status: 403,
    json: async () => {
      throw new Error("Corpo não deve ser lido");
    },
  });
  await assert.rejects(
    revisar({
      GITHUB_REPOSITORY: "rrodrigogon-byte/Imob_facil",
      GITHUB_TOKEN: "ficticio",
      VERTEX_ACCESS_TOKEN: "ficticio",
      GITHUB_EVENT_NAME: "workflow_dispatch",
      GITHUB_EVENT_PATH: evento,
    }),
    { message: "GitHub recusou a solicitação (HTTP 403)." },
  );
});
