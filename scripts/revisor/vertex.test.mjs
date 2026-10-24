import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { LIMITES, prepararArquivos, revisar, revisarLote, sanearDescricao, validarResposta } from "./vertex.mjs";

test("não envia arquivos com nomes de credenciais nem binários ao modelo", () => {
  const r = prepararArquivos(
    [".env", ".env.producao", "certificado.pem", "pasta/secrets.json", "foto.png", "src/a.ts"].map((filename) => ({
      filename,
      patch: filename.endsWith(".png") ? undefined : "+const x=1;",
    })),
  );
  assert.deepEqual(r.omitidos, { sensivel: 4, semDiff: 1, gerado: 0, grande: 0, foraDosLotes: 0 });
  assert.deepEqual(
    r.lotes.flat().map((a) => a.caminho),
    ["src/a.ts"],
  );
});

test("PR grande vira lotes; travas de dependência e diffs enormes ficam fora, sempre contados", () => {
  const arquivos = [
    ...Array.from({ length: 150 }, (_, n) => ({ filename: `src/a${n}.ts`, patch: `+${"x".repeat(2_000)}` })),
    { filename: "pnpm-lock.yaml", patch: "+lock" },
    { filename: "specs/x/evidencias/prova.json", patch: "+{}" },
    { filename: "src/enorme.ts", patch: `+${"y".repeat(LIMITES.bytesPorArquivo + 1)}` },
  ];
  const r = prepararArquivos(arquivos);
  assert.equal(r.examinados, 150);
  assert.ok(r.lotes.length > 1);
  for (const lote of r.lotes) assert.ok(Buffer.byteLength(JSON.stringify(lote)) <= LIMITES.bytesPorLote);
  assert.deepEqual(r.omitidos, { sensivel: 0, semDiff: 0, gerado: 2, grande: 1, foraDosLotes: 0 });
  const curto = prepararArquivos(arquivos, { ...LIMITES, lotes: 1 });
  assert.equal(curto.lotes.length, 1);
  assert.equal(curto.examinados + curto.omitidos.foraDosLotes, 150);
});

test("achado com @, < > ou link é saneado; caminho inventado é descartado sem derrubar a revisão", () => {
  const a = { caminho: "src/a.ts", prioridade: "alta", descricao: "A consulta não filtra o tenant." };
  assert.deepEqual(validarResposta({ achados: [a] }, ["src/a.ts"]), { achados: [a], descartados: 0 });
  const r = validarResposta(
    {
      achados: [
        { ...a, descricao: "Importa @plataforma/mod-crm e usa Map<string, X> sem checar tenant." },
        { ...a, descricao: "Veja https://externo.exemplo e ![img](x) para detalhes do problema." },
        { ...a, caminho: "outro.ts" },
        { ...a, prioridade: "critica" },
        { ...a, descricao: "curto" },
      ],
    },
    ["src/a.ts"],
  );
  assert.equal(r.descartados, 3);
  assert.equal(r.achados.length, 2);
  for (const x of r.achados) assert.doesNotMatch(x.descricao, /@|https?:|!\[/);
  assert.match(r.achados[0].descricao, /＠plataforma/);
  assert.equal(sanearDescricao("linha 1\nlinha 2"), "linha 1 linha 2");
  assert.throws(() => validarResposta({ outra: 1 }, ["src/a.ts"]));
});

test("resposta cortada pelo limite de saída divide o lote; inválida tenta de novo", async () => {
  const lote = ["a.ts", "b.ts", "c.ts", "d.ts"].map((caminho) => ({ caminho, patch: "+x" }));
  const chamadas = [];
  const chamar = async (l) => {
    chamadas.push(l.length);
    if (l.length > 2) return { cortado: true, tokens: 1 };
    if (l[0].caminho === "c.ts" && chamadas.filter((n) => n === 2).length === 2) return { invalido: true, tokens: 1 };
    return {
      resposta: {
        achados: [{ caminho: l[0].caminho, prioridade: "media", descricao: "Defeito concreto no arquivo." }],
      },
      tokens: 1,
    };
  };
  const r = await revisarLote(lote, "token", chamar);
  assert.equal(r.semResposta, 0);
  assert.deepEqual(r.achados.map((a) => a.caminho).sort(), ["a.ts", "c.ts"]);
  assert.ok(chamadas.length >= 4);
  const nada = await revisarLote([lote[0]], "token", async () => ({ cortado: true, tokens: 0 }));
  assert.equal(nada.semResposta, 1);
});

test("erro HTTP do Vertex num lote sobe como falha real", async () => {
  await assert.rejects(
    revisarLote([{ caminho: "a.ts", patch: "+x" }], "token", async () => {
      throw new Error("Vertex recusou a solicitação (HTTP 403).");
    }),
    /HTTP 403/,
  );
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
      assert.match(comentario, /Cobertura: 1 de 1 arquivo/);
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

test("fluxo completo com PR grande: pagina arquivos, revisa por lotes e publica cobertura sem link nem menção", async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), "revisor-grande-"));
  const evento = join(pasta, "evento.json");
  await writeFile(evento, JSON.stringify({ inputs: { numero_pr: "37" } }));
  const original = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = original;
    await rm(pasta, { recursive: true });
  });
  const pr = {
    base: { ref: "main", repo: { full_name: "rrodrigogon-byte/Imob_facil" } },
    head: { sha: "def456", repo: { full_name: "rrodrigogon-byte/Imob_facil" } },
    state: "open",
    draft: false,
    changed_files: 151,
  };
  const arquivos = [
    ...Array.from({ length: 150 }, (_, n) => ({ filename: `src/a${n}.ts`, patch: `+${"x".repeat(3_000)}` })),
    { filename: "pnpm-lock.yaml", patch: "+lock" },
  ];
  let vertex = 0;
  let comentario = "";
  globalThis.fetch = async (url, opcoes = {}) => {
    const u = new URL(url);
    let corpo;
    if (u.hostname === "aiplatform.googleapis.com") {
      vertex++;
      const lote = JSON.parse(JSON.parse(opcoes.body).contents[0].parts[0].text);
      // Um lote volta quebrado nas duas tentativas; os outros respondem com achado contendo @ e <.
      const quebrado = lote[0].caminho === "src/a0.ts";
      corpo = {
        candidates: [
          {
            finishReason: "STOP",
            content: {
              parts: [
                {
                  text: quebrado
                    ? "não é json"
                    : JSON.stringify({
                        achados: [
                          {
                            caminho: lote[0].caminho,
                            prioridade: "alta",
                            descricao: "Usa @plataforma/db e Map<string, X> sem comTenant; veja https://x.exemplo",
                          },
                        ],
                      }),
                },
              ],
            },
          },
        ],
        usageMetadata: { totalTokenCount: 10 },
      };
    } else if (u.pathname.endsWith("/files")) {
      const pagina = Number(u.searchParams.get("page"));
      corpo = arquivos.slice((pagina - 1) * 100, pagina * 100);
    } else if (u.pathname.endsWith("/comments")) {
      comentario = JSON.parse(opcoes.body).body;
      corpo = { id: 1 };
    } else corpo = pr;
    return { ok: true, json: async () => corpo };
  };
  await revisar({
    GITHUB_REPOSITORY: "rrodrigogon-byte/Imob_facil",
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_EVENT_PATH: evento,
    GITHUB_TOKEN: "token-ficticio-github",
    VERTEX_ACCESS_TOKEN: "token-ficticio-vertex",
  });
  assert.ok(vertex > 2);
  assert.match(comentario, /Commit: def456/);
  assert.match(comentario, /Cobertura: \d+ de 151 arquivo/);
  assert.match(comentario, /sem resposta válida do modelo/);
  assert.match(comentario, /gerado\(s\) ou trava de dependência/);
  assert.doesNotMatch(comentario, /https?:|(^|[^\\])@|token-ficticio/);
});
