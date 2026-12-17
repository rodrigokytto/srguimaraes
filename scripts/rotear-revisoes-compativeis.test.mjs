import assert from "node:assert/strict";
import { test } from "node:test";
import { prepararRoteamento } from "./rotear-revisoes-compativeis.mjs";

const nome = "projects/avd-uisa-sistema-vision/locations/us-central1/services/guimaraes-teste";
const origem = "guimaraes-teste-anterior",
  retorno = "guimaraes-teste-retorno",
  destino = "guimaraes-teste-nova";
const alvo = (tag, revision, percent = 0) => ({
  tag,
  revision,
  percent,
  type: "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION",
});
function fixture() {
  return {
    atual: {
      name: nome,
      etag: "v1",
      traffic: [alvo("antiga", origem, 100), alvo("retorno-mfa", retorno), alvo("acesso-mfa", destino)],
      trafficStatuses: [{ revision: origem, percent: 100 }],
    },
    plano: {
      origem,
      destino,
      retorno,
      tagPrincipal: "acesso-mfa",
      tagsEsperadas: { antiga: origem, "retorno-mfa": retorno, "acesso-mfa": destino },
    },
  };
}
test("preserva aliases, elimina leitor antigo e não altera configuração ou entrada", () => {
  const { atual, plano } = fixture(),
    antes = structuredClone(atual);
  const r = prepararRoteamento(atual, plano);
  assert.deepEqual(Object.keys(r).sort(), ["etag", "name", "traffic"]);
  assert.deepEqual(
    r.traffic.map((t) => t.tag),
    atual.traffic.map((t) => t.tag),
  );
  assert.ok(r.traffic.every((t) => [destino, retorno].some((n) => t.revision.endsWith(n))));
  assert.equal(r.traffic.find((t) => t.percent === 100).tag, "acesso-mfa");
  assert.deepEqual(atual, antes);
});
test("retorno também remove todos os caminhos para a versão com problema", () => {
  const { atual, plano } = fixture();
  const novo = prepararRoteamento(atual, plano);
  const r = prepararRoteamento(
    { ...novo, trafficStatuses: [{ revision: destino, percent: 100 }] },
    {
      ...plano,
      origem: destino,
      destino: retorno,
      tagPrincipal: "retorno-mfa",
      tagsEsperadas: { antiga: destino, "retorno-mfa": destino, "acesso-mfa": destino },
    },
  );
  assert.ok(r.traffic.every((t) => t.revision.endsWith(retorno)));
  assert.equal(r.traffic.find((t) => t.percent === 100).tag, "retorno-mfa");
});
for (const [nomeTeste, mudar] of [
  [
    "conciliação pendente",
    (a) => {
      a.reconciling = true;
    },
  ],
  [
    "sem etag",
    (a) => {
      delete a.etag;
    },
  ],
  [
    "revisão dinâmica",
    (a) => {
      a.traffic[0].type = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST";
    },
  ],
  [
    "produção concorrente",
    (a) => {
      a.trafficStatuses[0].revision = destino;
    },
  ],
  [
    "tag adicionada",
    (a) => {
      a.traffic.push(alvo("nova", origem));
    },
  ],
  [
    "tag redirecionada",
    (a) => {
      a.traffic[0].revision = retorno;
    },
  ],
  [
    "candidata ausente",
    (a) => {
      a.traffic.pop();
    },
  ],
])
  test(`recusa ${nomeTeste}`, () => {
    const { atual, plano } = fixture();
    mudar(atual);
    assert.throws(() => prepararRoteamento(atual, plano));
  });
test("aceita status duplicado por alias da mesma revisão", () => {
  const { atual, plano } = fixture();
  atual.trafficStatuses.push({ revision: origem, percent: 100, tag: "antiga" });
  assert.equal(prepararRoteamento(atual, plano).traffic.length, 3);
});

test("payload usa nome curto aceito pelo Cloud Run, sem caminho de recurso", () => {
  const { atual, plano } = fixture();
  for (const t of prepararRoteamento(atual, plano).traffic) assert.match(t.revision, /^guimaraes-teste-[a-z0-9-]+$/);
});

test("promoção completa não deixa leitor de contingência publicamente roteado", () => {
  const { atual, plano } = fixture();
  const r = prepararRoteamento(atual, plano);
  assert.ok(r.traffic.every((t) => t.revision === destino));
  assert.equal(r.traffic.find((t) => t.tag === "retorno-mfa").revision, destino);
});

test("permite retorno completo compatível em tag específica da parcela", () => {
  const { atual, plano } = fixture();
  atual.traffic.find((t) => t.tag === "retorno-mfa").tag = "retorno-g04";
  plano.tagRetorno = "retorno-g04";
  plano.tagsEsperadas["retorno-g04"] = plano.tagsEsperadas["retorno-mfa"];
  delete plano.tagsEsperadas["retorno-mfa"];
  const r = prepararRoteamento(atual, plano);
  const volta = prepararRoteamento(
    { ...r, trafficStatuses: [{ revision: destino, percent: 100 }] },
    {
      ...plano,
      origem: destino,
      destino: retorno,
      tagPrincipal: "retorno-g04",
      tagsEsperadas: { antiga: destino, "retorno-g04": destino, "acesso-mfa": destino },
    },
  );
  assert.ok(volta.traffic.every((t) => t.revision === retorno));
});
test("recusa tag de retorno que não pode pertencer ao serviço", () => {
  const { atual, plano } = fixture();
  plano.tagRetorno = "https://outro.exemplo";
  assert.throws(() => prepararRoteamento(atual, plano));
});
