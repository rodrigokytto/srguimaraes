import assert from "node:assert/strict";
import test from "node:test";
import { planejar } from "./preparar-producao.mjs";

const config = () => ({
  projeto: "projeto-ficticio",
  regiao: "us-central1",
  servico: "casa-prd",
  imagem: `us-central1-docker.pkg.dev/projeto-ficticio/imagens/casa@sha256:${"a".repeat(64)}`,
  commit: "b".repeat(40),
  servicoExistente: true,
  backupRestauradoEm: "2026-10-21",
  dadosRevisados: true,
  papelRuntime: "casa_app",
  contaRuntime: "app@projeto-ficticio.iam.gserviceaccount.com",
  contaMigracao: "migrar@projeto-ficticio.iam.gserviceaccount.com",
  cloudSql: "projeto-ficticio:us-central1:casa-prd",
  urlPublica: "https://casa.example.org",
  segredos: { bancoRuntime: "db-app:1", bancoMigracao: "db-migrar:2", painel: "painel:3" },
  trafegoAnterior: [{ revisionName: "casa-prd-anterior", percent: 100 }],
});
test("preserva piloto e exige configuração verificável", () => {
  for (const alteracao of [
    { servico: "guimaraes-teste" },
    { imagem: "imagem:latest" },
    { servicoExistente: false },
    { dadosRevisados: false },
    { trafegoAnterior: [] },
    { segredos: { ...config().segredos, painel: "painel:latest" } },
  ])
    assert.throws(() => planejar({ ...config(), ...alteracao }));
});
test("separa migração, candidata sem tráfego, promoção e rollback", () => {
  const p = planejar(config());
  assert.equal(p.somentePreparacao, true);
  assert(p.etapas.find((e) => e.nome === "candidataSemTrafego").argumentos.includes("--no-traffic"));
  assert(
    p.etapas
      .find((e) => e.nome === "retornarVersaoAnterior")
      .argumentos.includes("--to-revisions=casa-prd-anterior=100"),
  );
  assert(!JSON.stringify(p).includes("--allow-unauthenticated"));
  assert(!JSON.stringify(p.ambiente).includes("MIGRACAO_DATABASE_URL"));
});
