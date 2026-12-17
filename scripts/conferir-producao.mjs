#!/usr/bin/env node
/**
 * Conferência de um servidor publicado, sem login e sem dado de pessoa.
 *
 * Uso:
 *   node scripts/conferir-producao.mjs https://guimaraes.kytto.com.br
 *   node scripts/conferir-producao.mjs https://candidata---guimaraes-teste-xxxx.a.run.app --commit <sha>
 *
 * O workflow de deploy roda este script contra a revisão nova (sem tráfego) antes de passar o tráfego para ela.
 * Sai com código 1 se alguma conferência falhar. Só faz GET.
 */

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith("--")) ?? "").replace(/\/+$/, "");
const iCommit = args.indexOf("--commit");
const commitEsperado = iCommit >= 0 ? args[iCommit + 1] : undefined;

if (!/^https?:\/\//.test(base)) {
  console.error("Informe a URL: node scripts/conferir-producao.mjs https://... [--commit <sha>]");
  process.exit(2);
}

const resultados = [];
const anotar = (nome, ok, detalhe = "") => resultados.push({ nome, ok, detalhe });

async function obter(caminho, { tentativas = 3 } = {}) {
  let ultimoErro;
  for (let i = 0; i < tentativas; i++) {
    try {
      const r = await fetch(`${base}${caminho}`, {
        redirect: "manual",
        signal: AbortSignal.timeout(20_000),
        headers: { "user-agent": "conferir-producao/1.0" },
      });
      return { status: r.status, texto: await r.text() };
    } catch (e) {
      ultimoErro = e;
      await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
    }
  }
  return { status: 0, texto: String(ultimoErro?.message ?? ultimoErro) };
}

// 1. Saúde e commit
{
  const r = await obter("/saude", { tentativas: 6 });
  let corpo = null;
  try {
    corpo = JSON.parse(r.texto);
  } catch {}
  anotar("GET /saude responde ok", r.status === 200 && corpo?.ok === true, `HTTP ${r.status}`);
  if (commitEsperado) {
    const commit = String(corpo?.commit ?? "");
    anotar("commit da revisão é o esperado", commit.startsWith(commitEsperado), commit.slice(0, 12) || "sem commit");
  }
  if (corpo?.modulos) anotar("módulo consulta360 fora do ar", !corpo.modulos.includes("consulta360"));
}

// 2. Rotas antigas da Consulta CPF continuam desligadas
for (const caminho of [
  "/api/consulta360/dossie/33000167000101",
  "/api/cpf-360/fontes-catalogo",
  "/api/gestao-portal/consulta-cpf/bureaus-pagos/saldo",
]) {
  const r = await obter(caminho);
  anotar(`GET ${caminho} responde 410`, r.status === 410, `HTTP ${r.status}`);
}

// 3. Rotas da equipe pedem login
for (const caminho of [
  "/api/gestao-portal/consulta-cpf/telemetria-integracoes",
  "/api/gestao-portal/eda/status",
  "/api/gestao-portal/eda/rede/simulacao",
  "/api/gestao-portal/bases-dados/catalogo",
  "/api/gestao-portal/telemetria/historico-sla",
  "/api/gestao-portal/atendimento/waha/observabilidade",
  "/trpc/credito.fontes.catalogo",
  // Ondas 33 a 36 (pacote 10)
  "/api/nossa-gente/colaboradores/perfil-360",
  "/api/construtora/obras-sinapi-cronograma/detalhes",
  "/api/armazenamento-seguro/recuperar-copia-dados",
]) {
  const r = await obter(caminho);
  anotar(`GET ${caminho} pede login`, r.status === 401, `HTTP ${r.status}`);
}

// 3b. Rotas com dado fixo que saíram do código na onda 11 (#303): não existem mais (404) ou respondem 410.
// A conta digital real é a subconta Asaas (/api/admin/financeiro/conta-digital) e o barramento é o outbox do ERP.
for (const caminho of ["/api/erp/conta-digital/saldo-extrato", "/api/eventos/barramento-interno/eventos"]) {
  const r = await obter(caminho);
  anotar(`GET ${caminho} saiu do ar`, r.status === 404 || r.status === 410, `HTTP ${r.status}`);
}

// 4. Ferramenta de agente da diligência
{
  const r = await obter("/agentes/ferramentas");
  anotar(
    "ferramenta credito_diligencia_dossie listada",
    r.status === 200 && r.texto.includes("credito_diligencia_dossie"),
  );
}

// 5. Documentos internos fora do site público (até 26/11/2026 ficavam em /documentos)
for (const caminho of [
  "/documentos/Contrato_Compliance_Sigilo_Kytto_Guimaraes.pdf",
  "/documentos/MANUAL_PROCESSO_COMPLETO_E_OPERACAO_KYTTO_PRD.pdf",
]) {
  const r = await obter(caminho);
  anotar(`${caminho} não é público`, !r.texto.startsWith("%PDF"), `HTTP ${r.status}`);
}

// 6. Telas e JavaScript publicado
{
  const pagina = await obter("/plataforma/consulta-cpf");
  anotar("tela /plataforma/consulta-cpf abre", pagina.status === 200, `HTTP ${pagina.status}`);
  const home = await obter("/");
  anotar("página inicial abre", home.status === 200, `HTTP ${home.status}`);

  const vistos = new Set();
  const fila = [...pagina.texto.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  let js = "";
  while (fila.length && vistos.size < 400) {
    const caminho = fila.shift();
    if (vistos.has(caminho)) continue;
    vistos.add(caminho);
    const r = await obter(caminho, { tentativas: 2 });
    if (r.status !== 200) continue;
    js += `\n/* ${caminho} */\n${r.texto}`;
    for (const m of r.texto.matchAll(/["'`](?:\.\/|\/assets\/)([\w.-]+\.js)["'`]/g)) fila.push(`/assets/${m[1]}`);
  }
  anotar("JavaScript do site lido", vistos.size > 1, `${vistos.size} arquivos`);
  anotar('tela nova tem "Fontes deste servidor"', js.includes("Fontes deste servidor"));
  for (const proibido of ["NADA_CONSTA", "NADA CONSTA", "Laudo Pericial 360", "Consultar Base ao Vivo", "RISCO AA"]) {
    anotar(`JavaScript sem "${proibido}"`, !js.includes(proibido));
  }
}

const falhas = resultados.filter((r) => !r.ok);
for (const r of resultados) console.log(`${r.ok ? "ok   " : "FALHA"}  ${r.nome}${r.detalhe ? ` (${r.detalhe})` : ""}`);
console.log(`\n${resultados.length - falhas.length} de ${resultados.length} conferências ok em ${base}`);
process.exit(falhas.length ? 1 : 0);
