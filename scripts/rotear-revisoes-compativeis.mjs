import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SERVICO = "projects/avd-uisa-sistema-vision/locations/us-central1/services/guimaraes-teste";
const curta = (nome) => nome?.split("/").at(-1);
const revisaoValida = (nome) => /^guimaraes-teste-[a-z0-9-]+$/.test(nome ?? "");
/** Mantém os nomes públicos, retirando de circulação leitores incompatíveis. */
export function prepararRoteamento(atual, plano) {
  const { origem, destino, retorno, tagPrincipal, tagsEsperadas } = plano;
  const tagRetorno = plano.tagRetorno ?? "retorno-mfa";
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(tagRetorno)) throw Error("Tag de retorno inválida.");
  if (atual.name !== SERVICO || !atual.etag || atual.reconciling)
    throw Error("Serviço indisponível para alteração segura.");
  if (![origem, destino, retorno].every(revisaoValida) || origem === destino)
    throw Error("Revisões exatas e distintas são obrigatórias.");
  const traffic = atual.traffic ?? [];
  if (
    !traffic.length ||
    traffic.some((t) => t.type !== "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION" || !revisaoValida(curta(t.revision)))
  )
    throw Error("Todos os destinos devem indicar revisões exatas.");
  if (
    traffic.reduce((n, t) => n + (t.percent ?? 0), 0) !== 100 ||
    traffic.some((t) => (t.percent ?? 0) > 0 && curta(t.revision) !== origem)
  )
    throw Error("Tráfego de origem mudou.");
  const ativos = (atual.trafficStatuses ?? []).filter((t) => (t.percent ?? 0) > 0);
  if (!ativos.length || ativos.some((t) => curta(t.revision) !== origem))
    throw Error("Estado de tráfego não corresponde à origem.");
  const tags = Object.fromEntries(traffic.filter((t) => t.tag).map((t) => [t.tag, curta(t.revision)]));
  if (
    Object.keys(tags).length !== traffic.filter((t) => t.tag).length ||
    !tagsEsperadas ||
    JSON.stringify(Object.entries(tags).sort()) !== JSON.stringify(Object.entries(tagsEsperadas).sort())
  )
    throw Error("As associações públicas mudaram; revisar inventário.");
  const voltando = destino === retorno && tagPrincipal === tagRetorno && tags[tagRetorno] === origem;
  if ((!voltando && tags[tagPrincipal] !== destino) || (!voltando && tags[tagRetorno] !== retorno))
    throw Error("Candidata e retorno precisam estar preparados nas tags exatas.");
  const novos = traffic
    .filter((t) => t.tag)
    .map((t) => ({
      type: "TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION",
      revision: destino,
      tag: t.tag,
      percent: t.tag === tagPrincipal ? 100 : 0,
    }));
  if (novos.reduce((n, t) => n + t.percent, 0) !== 100) throw Error("Plano sem destino principal.");
  return { name: atual.name, etag: atual.etag, traffic: novos };
}
async function principal() {
  const arquivo = process.argv.find((a) => a.startsWith("--plano="))?.slice(8);
  if (!arquivo) throw Error("Informe --plano com inventário e revisões conferidos.");
  const plano = JSON.parse(readFileSync(arquivo, "utf8"));
  const tagRetorno = plano.tagRetorno ?? "retorno-mfa";
  const token = execFileSync("gcloud", ["auth", "print-access-token"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const url = `https://run.googleapis.com/v2/${SERVICO}`;
  async function get(endereco, autenticado = true) {
    const r = await fetch(endereco, { headers: autenticado ? headers : {}, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw Error(`Conferência recusada: HTTP ${r.status}.`);
    return r.json();
  }
  const atual = await get(url);
  const payload = prepararRoteamento(atual, plano);
  for (const [revisao, imagem, marcador, tag] of [
    [plano.destino, plano.imagemDestino, plano.protecaoDestino, plano.tagPrincipal],
    [plano.retorno, plano.imagemRetorno, plano.protecaoRetorno ?? "segundo-fator-falha-fechada-v1", tagRetorno],
  ]) {
    if (
      !/@sha256:[a-f0-9]{64}$/.test(imagem ?? "") ||
      !["segundo-fator-v1", "segundo-fator-falha-fechada-v1"].includes(marcador)
    )
      throw Error("Digest e proteção explícitos são obrigatórios.");
    const rev = await get(`${url}/revisions/${revisao}`);
    if (rev.containers?.[0]?.image !== imagem) throw Error("Imagem da revisão diverge do plano.");
    const alvo = atual.trafficStatuses?.find((t) => t.tag === tag && curta(t.revision) === revisao);
    const uri = alvo?.uri;
    if (!uri && revisao === plano.retorno && plano.destino === plano.retorno && plano.tagPrincipal === tagRetorno) {
      if (!rev.conditions?.some((c) => c.type === "Ready" && c.state === "CONDITION_SUCCEEDED"))
        throw Error("Retorno isolado ainda não está pronto.");
      continue;
    }
    if (!uri || new URL(uri).hostname !== `${tag}---guimaraes-teste-nedqnqyahq-uc.a.run.app`)
      throw Error("Endereço da candidata não corresponde à tag.");
    const saude = await get(`${uri}/saude`, false);
    if (!Array.isArray(saude.protecoesLogin) || !saude.protecoesLogin.includes(marcador))
      throw Error("Proteção esperada ausente na candidata.");
  }
  const executar = process.argv.includes("--executar");
  const validar = process.argv.includes("--validar-api");
  if (!executar && !validar) {
    console.log(
      JSON.stringify({
        executado: false,
        origem: plano.origem,
        destino: plano.destino,
        tagsPreservadas: payload.traffic.length,
      }),
    );
    return;
  }
  const r = await fetch(`${url}?updateMask=traffic${validar && !executar ? "&validateOnly=true" : ""}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });
  if ([409, 412].includes(r.status)) throw Error("Concorrência detectada; nenhuma atualização forçada.");
  if (!r.ok) throw Error(`Roteamento recusado: HTTP ${r.status}.`);
  const operacao = await r.json();
  if (operacao.error) throw Error("Operação recusada; conferir estado antes de continuar.");
  console.log(
    JSON.stringify({
      solicitado: executar,
      somenteValidacao: !executar,
      origem: plano.origem,
      destino: plano.destino,
      tagsPreservadas: payload.traffic.length,
      operacao: operacao.name,
      em: new Date().toISOString(),
    }),
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal();
