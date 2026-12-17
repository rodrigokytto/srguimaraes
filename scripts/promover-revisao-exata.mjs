import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SERVICO = "projects/avd-uisa-sistema-vision/locations/us-central1/services/guimaraes-teste";
const curta = (nome) => nome?.split("/").at(-1);
/** Payload mínimo: etag impede que uma atualização paralela seja sobrescrita. */
export function prepararTroca(atual, origem, destino) {
  if (atual.name !== SERVICO || !atual.etag || atual.reconciling)
    throw Error("Serviço indisponível para promoção segura.");
  if (![origem, destino].every((n) => /^guimaraes-teste-[a-z0-9-]+$/.test(n)) || origem === destino)
    throw Error("Revisões exatas e distintas são obrigatórias.");
  const ativos = (atual.trafficStatuses ?? []).filter((t) => (t.percent ?? 0) > 0);
  if (ativos.length !== 1 || curta(ativos[0].revision) !== origem || ativos[0].percent !== 100)
    throw Error("Publicação paralela detectada; confira a nova versão antes de tentar novamente.");
  const traffic = structuredClone(atual.traffic ?? []).map((t) => ({ ...t, percent: 0 }));
  const candidata = traffic.find(
    (t) => curta(t.revision) === destino && t.type === "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION",
  );
  if (!candidata) throw Error("Candidata não preparada no serviço.");
  candidata.percent = 100;
  return { name: atual.name, etag: atual.etag, traffic };
}
async function principal() {
  const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.slice(nome.length + 3);
  const origem = valor("origem"),
    destino = valor("destino");
  if (!origem || !destino) throw Error("Informe --origem e --destino com revisões exatas.");
  let token;
  try {
    token = execFileSync("gcloud", ["auth", "print-access-token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    throw Error("Identidade temporária indisponível; confira a autenticação do CLI.");
  }
  const url = `https://run.googleapis.com/v2/${SERVICO}`;
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const leitura = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  if (!leitura.ok) throw Error(`Falha ao conferir serviço: HTTP ${leitura.status}.`);
  const plano = prepararTroca(await leitura.json(), origem, destino);
  if (!process.argv.includes("--executar")) {
    console.log(
      JSON.stringify({ executado: false, origem, destino, tags: plano.traffic.map((t) => t.tag).filter(Boolean) }),
    );
    return;
  }
  const resposta = await fetch(`${url}?updateMask=traffic`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(plano),
    signal: AbortSignal.timeout(30_000),
  });
  if ([409, 412].includes(resposta.status))
    throw Error("Publicação paralela mudou o etag; nenhuma atualização forçada.");
  if (!resposta.ok) throw Error(`Promoção não concluída: HTTP ${resposta.status}.`);
  const operacao = await resposta.json();
  if (operacao.error) throw Error("A operação de promoção retornou erro; confira o estado real do serviço.");
  console.log(JSON.stringify({ solicitada: true, origem, destino, operacao: operacao.name }));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal();
