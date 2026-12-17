import assert from "node:assert/strict";
import { test } from "node:test";
import { prepararTroca } from "./promover-revisao-exata.mjs";

const origem = "guimaraes-teste-credito-atual",
  destino = "guimaraes-teste-integrada";
const nome = "projects/avd-uisa-sistema-vision/locations/us-central1/services/guimaraes-teste";
const estado = () => ({
  name: nome,
  etag: "versao-opaca",
  reconciling: false,
  traffic: [
    { type: "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION", revision: origem, percent: 100, tag: "credito" },
    { type: "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION", revision: destino, percent: 0, tag: "ux" },
    { type: "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION", revision: "guimaraes-teste-outra", tag: "outra-frente" },
  ],
  trafficStatuses: [{ revision: `${nome}/revisions/${origem}`, percent: 100 }],
  template: { segredoNaoCopiar: "valor-ficticio" },
});
test("troca somente tráfego e preserva tags, sem copiar ambiente ou credenciais", () => {
  const atual = estado(),
    plano = prepararTroca(atual, origem, destino);
  assert.deepEqual(
    plano.traffic.map((t) => [t.tag, t.percent]),
    [
      ["credito", 0],
      ["ux", 100],
      ["outra-frente", 0],
    ],
  );
  assert.equal(plano.etag, "versao-opaca");
  assert.equal(plano.name, nome);
  assert.equal(JSON.stringify(plano).includes("segredoNaoCopiar"), false);
  assert.equal(atual.traffic[0].percent, 100);
});
test("recusa promoção quando outra frente alterou a versão ativa", () => {
  const atual = estado();
  atual.trafficStatuses[0].revision = "guimaraes-teste-publicada-em-paralelo";
  assert.throws(() => prepararTroca(atual, origem, destino), /Publicação paralela/);
});
test("recusa serviço em alteração, ausência de etag e destino não preparado", () => {
  for (const atual of [
    { ...estado(), reconciling: true },
    { ...estado(), etag: "" },
  ])
    assert.throws(() => prepararTroca(atual, origem, destino));
  assert.throws(() => prepararTroca(estado(), origem, "guimaraes-teste-inexistente"), /Candidata/);
});
test("não promove outro serviço nem aceita alvo latest", () => {
  assert.throws(() => prepararTroca({ ...estado(), name: "outro" }, origem, destino));
  assert.throws(() => prepararTroca(estado(), origem, "latest"));
});
