import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** Gera argumentos revisáveis. Nunca executa gcloud nem modifica a nuvem. */
export function planejar(c) {
  const exigir = (ok, campo) => {
    if (!ok) throw new Error(`Configuração inválida: ${campo}`);
  };
  exigir(/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(c.projeto ?? ""), "projeto");
  exigir(/^[a-z]+-[a-z]+\d$/.test(c.regiao ?? ""), "regiao");
  exigir(
    /^[a-z][a-z0-9-]{2,40}$/.test(c.servico ?? "") && c.servico !== "guimaraes-teste",
    "servico distinto do piloto",
  );
  exigir(
    /^[a-z0-9.-]+-docker\.pkg\.dev\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+@sha256:[a-f0-9]{64}$/.test(c.imagem ?? ""),
    "imagem com digest imutável",
  );
  exigir(/^[a-f0-9]{40}$/.test(c.commit ?? ""), "commit revisado");
  exigir(c.servicoExistente === true, "destino previamente provisionado e privado");
  exigir(
    c.backupRestauradoEm && Number.isFinite(Date.parse(c.backupRestauradoEm)) && c.dadosRevisados === true,
    "backup restaurado e dados revisados",
  );
  exigir(/^[a-z][a-z0-9_]{2,62}$/.test(c.papelRuntime ?? ""), "papelRuntime");
  exigir(/^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(c.contaRuntime ?? ""), "contaRuntime");
  exigir(
    /^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(c.contaMigracao ?? "") &&
      c.contaMigracao !== c.contaRuntime,
    "contaMigracao distinta",
  );
  exigir(new RegExp(`^${c.projeto}:${c.regiao}:[a-z0-9-]+$`).test(c.cloudSql ?? ""), "cloudSql");
  const url = new URL(c.urlPublica);
  exigir(
    url.protocol === "https:" &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password &&
      !url.hostname.endsWith(".invalid"),
    "urlPublica HTTPS definitiva",
  );
  for (const chave of ["bancoRuntime", "bancoMigracao", "painel"])
    exigir(/^[a-zA-Z0-9_-]+:[1-9]\d*$/.test(c.segredos?.[chave] ?? ""), `segredos.${chave} com versão numérica`);
  exigir(c.segredos.bancoRuntime !== c.segredos.bancoMigracao, "credenciais de banco distintas");
  exigir(
    c.documentosGcs == null || /^gs:\/\/[a-z0-9][a-z0-9._-]{1,61}[a-z0-9](\/[A-Za-z0-9._/-]*)?$/.test(c.documentosGcs),
    "documentosGcs (gs://bucket-privado/prefixo)",
  );
  exigir(
    Array.isArray(c.trafegoAnterior) &&
      c.trafegoAnterior.length > 0 &&
      c.trafegoAnterior.every(
        (t) =>
          typeof t.revisionName === "string" &&
          t.revisionName.startsWith(`${c.servico}-`) &&
          Number.isInteger(t.percent) &&
          t.percent > 0,
      ) &&
      c.trafegoAnterior.reduce((n, t) => n + t.percent, 0) === 100,
    "tráfego anterior explícito somando 100%",
  );
  const base = [`--project=${c.projeto}`, `--region=${c.regiao}`, "--quiet"];
  const sufixo = `r${c.commit.slice(0, 12)}`,
    revisao = `${c.servico}-${sufixo}`;
  const job = `${c.servico}-migrar`;
  const jobBase = [
    "run",
    "jobs",
    "deploy",
    job,
    ...base,
    `--image=${c.imagem}`,
    `--service-account=${c.contaMigracao}`,
    `--set-cloudsql-instances=${c.cloudSql}`,
    "--tasks=1",
    "--parallelism=1",
    "--max-retries=0",
    "--task-timeout=600s",
    "--command=node",
    `--set-secrets=MIGRACAO_DATABASE_URL=${c.segredos.bancoMigracao}`,
  ];
  const ambiente = {
    AMBIENTE_IMPLANTACAO: "producao",
    NODE_ENV: "production",
    IMOB_REPOSITORIO: "postgres",
    GRUPO_REPOSITORIO: "postgres",
    MIGRACOES_MODO: "verificar",
    SITE_URL_PUBLICA: url.origin,
    PORTAL_ORIGENS_PERMITIDAS: url.origin,
    IMOB_NAO_INDEXAR: "1",
    // Atendimento sobe sem integração ativa (WhatsApp "não configurado"). A central de documentos só entra
    // com bucket privado próprio (documentosGcs), e a mesa de crédito depende dela: as duas entram juntas.
    MODULOS_HABILITADOS: `core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes${c.documentosGcs ? ",documentos,credito" : ""}`,
    ...(c.documentosGcs ? { DOCUMENTOS_GCS: c.documentosGcs } : {}),
    AUTOMACAO_AGENDADA: "0",
  };
  return {
    versao: 1,
    commit: c.commit,
    revisao,
    somentePreparacao: true,
    avisos: [
      "Não executado. Compare o tráfego atual com trafegoAnterior antes de qualquer etapa.",
      "Bootstrap é uma operação separada e explícita. Não executá-lo sobre dados existentes sem revisão.",
      "A primeira implantação exige serviço privado previamente provisionado. Publicação/IAM/domínio são etapas próprias.",
      "O rollback troca a aplicação; não reverte dados ou migrations. Ensaiar compatibilidade no banco restaurado.",
    ],
    trafegoAnterior: c.trafegoAnterior,
    ambiente,
    etapas: [
      {
        nome: "conferirDestino",
        argumentos: [
          "run",
          "services",
          "describe",
          c.servico,
          ...base,
          "--format=json(status.traffic,status.latestReadyRevisionName)",
        ],
      },
      { nome: "configurarMigracao", argumentos: [...jobBase, "--args=/app/dist/migrar.mjs"] },
      { nome: "executarMigracao", argumentos: ["run", "jobs", "execute", job, ...base, "--wait"] },
      {
        nome: "configurarPermissoes",
        argumentos: [
          ...jobBase,
          "--args=/app/dist/permissoes-banco.mjs",
          `--set-env-vars=RUNTIME_DB_ROLE=${c.papelRuntime}`,
        ],
      },
      { nome: "executarPermissoes", argumentos: ["run", "jobs", "execute", job, ...base, "--wait"] },
      {
        nome: "candidataSemTrafego",
        argumentos: [
          "run",
          "deploy",
          c.servico,
          ...base,
          `--image=${c.imagem}`,
          `--service-account=${c.contaRuntime}`,
          `--set-cloudsql-instances=${c.cloudSql}`,
          "--no-traffic",
          `--tag=${sufixo}`,
          `--revision-suffix=${sufixo}`,
          "--env-vars-file=ambiente.json",
          `--set-secrets=DATABASE_URL=${c.segredos.bancoRuntime},PAINEL_SEGREDO=${c.segredos.painel}`,
          "--startup-probe=httpGet.path=/saude/pronto,httpGet.port=8080,periodSeconds=5,timeoutSeconds=3,failureThreshold=20",
          "--liveness-probe=httpGet.path=/saude,httpGet.port=8080,periodSeconds=10,timeoutSeconds=3,failureThreshold=3",
          "--memory=512Mi",
          "--cpu=1",
          "--max-instances=3",
          "--concurrency=40",
        ],
      },
      {
        nome: "promoverAposAceite",
        argumentos: ["run", "services", "update-traffic", c.servico, ...base, `--to-revisions=${revisao}=100`],
      },
      {
        nome: "retornarVersaoAnterior",
        argumentos: [
          "run",
          "services",
          "update-traffic",
          c.servico,
          ...base,
          `--to-revisions=${c.trafegoAnterior.map((t) => `${t.revisionName}=${t.percent}`).join(",")}`,
        ],
      },
    ],
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [arquivo, destino] = process.argv.slice(2);
  if (!arquivo || !destino) throw new Error("Uso: node scripts/preparar-producao.mjs configuracao.json pasta-saida");
  const plano = planejar(JSON.parse(readFileSync(arquivo, "utf8")));
  mkdirSync(destino, { recursive: true });
  const serializado = `${JSON.stringify(plano, null, 2)}\n`;
  writeFileSync(resolve(destino, "plano.json"), serializado);
  writeFileSync(resolve(destino, "ambiente.json"), `${JSON.stringify(plano.ambiente, null, 2)}\n`);
  writeFileSync(
    resolve(destino, "integridade.sha256"),
    `${createHash("sha256").update(serializado).digest("hex")}  plano.json\n`,
  );
  console.log("Plano gerado para revisão. Nenhum comando remoto foi executado.");
}
