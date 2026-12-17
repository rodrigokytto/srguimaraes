// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: operação direta, sem execução ou cache pelo Turborepo.
import { randomBytes, randomUUID } from "node:crypto";

const alvo = process.env.ALVO_URL ?? "";
if (
  process.env.VALIDACAO_PUBLICACAO_CONFIRMADA !== "1" ||
  !/^https:\/\/(?:(?:[a-z0-9-]+---)?guimaraes-teste-nedqnqyahq-uc\.a\.run\.app|nossaguimaraes\.kytto\.com\.br|guimaraes\.kytto\.com\.br)$/.test(
    alvo,
  )
)
  throw new Error("Destino de validação não autorizado.");
let token,
  cookie,
  clienteId,
  dossie,
  etapa = "saude";
const fluxos = [];
async function chamar(caminho, dados, equipe = false, cliente = false) {
  const r = await fetch(alvo + caminho, {
    method: dados === undefined ? "GET" : "POST",
    redirect: "error",
    headers: {
      ...(dados === undefined ? {} : { "content-type": "application/json", "x-portal-request": "1" }),
      ...(equipe ? { authorization: `Bearer ${token}` } : {}),
      ...(cliente ? { cookie } : {}),
    },
    body: dados === undefined ? undefined : JSON.stringify(dados),
    signal: AbortSignal.timeout(30000),
  });
  const json = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`HTTP_${r.status}`);
  return { json, resposta: r };
}
const staff = (c, d) => chamar(`/api/gestao-portal${c}?site=guimaraes`, d, true);
try {
  const s = await chamar("/saude");
  for (const modulo of ["leiloes", "oportunidades", "otica", "portal", "construtora"])
    if (!s.json.modulos.includes(modulo)) throw new Error("Modulo_ausente");
  await chamar("/saude/pronto");
  fluxos.push("saude e módulos preservados");
  for (const p of ["/", "/imoveis", "/quanto-vale", "/plataforma/credito"]) {
    const r = await fetch(alvo + p, { redirect: "error", signal: AbortSignal.timeout(30000) });
    if (!r.ok || !(await r.text()).includes("/assets/")) throw new Error("Pagina_indisponivel");
  }
  fluxos.push("páginas públicas e plataforma");
  for (const p of ["/api/gestao-portal/credito?site=guimaraes", "/api/cliente/resumo"])
    if ((await fetch(alvo + p, { redirect: "error" })).status !== 401) throw new Error("Acesso_sem_sessao");
  fluxos.push("acessos sem sessão negados");
  etapa = "login equipe";
  const login = await chamar("/painel/entrar", {
    site: "guimaraes",
    usuario: "admin",
    senha: process.env.IMOB_SENHA_PAINEL,
  });
  token = login.json.token;
  if (!token) throw new Error("Sessao_ausente");
  await staff("/credito");
  fluxos.push("autenticação e leitura da mesa");
  const l = await fetch(
    `${alvo}/trpc/leiloes.admin.painel?input=${encodeURIComponent(JSON.stringify({ site: "guimaraes" }))}`,
    { headers: { authorization: `Bearer ${token}` }, redirect: "error" },
  );
  if (!l.ok) throw new Error("Radar_indisponivel");
  fluxos.push("radar do Claude disponível");
  etapa = "portal fictício";
  const chave = `verificacao-${randomUUID()}`;
  const c = (
    await staff("/clientes", {
      nome: "Teste técnico de implantação — desativar após validação",
      login: chave,
      papel: "comprador",
    })
  ).json;
  clienteId = c.cliente.id;
  const senha = randomBytes(24).toString("base64url");
  await chamar("/api/cliente/ativar", { site: "guimaraes", codigo: c.codigo, senha });
  const cl = await chamar("/api/cliente/entrar", { site: "guimaraes", login: chave, senha });
  const ck = cl.resposta.headers.get("set-cookie") ?? "";
  if (!ck.includes("Secure") || !ck.includes("HttpOnly") || !ck.includes("SameSite=Strict"))
    throw new Error("Cookie_inseguro");
  cookie = ck.split(";")[0];
  const p = (await chamar("/api/cliente/resumo", undefined, false, true)).json;
  if (p.cliente.id !== clienteId) throw new Error("Isolamento_do_cliente");
  fluxos.push("ativação, sessão segura e isolamento do cliente");
  etapa = "mesa fictícia";
  dossie = (
    await staff("/credito", {
      clienteId,
      produto: "imobiliario",
      referencia: "TESTE TÉCNICO FICTÍCIO — SEM OPERAÇÃO BANCÁRIA",
      responsavel: "Validação técnica de implantação",
      prazo: "2026-12-31",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    })
  ).json;
  const sim = (await staff(`/credito/${dossie.id}/simular`, { taxaAnual: 10, prazoMeses: 360, sistema: "sac" })).json;
  if (!(sim.simulacao.primeiraParcela > 0)) throw new Error("Simulacao_invalida");
  const comando = async (d) => {
    dossie = (await staff(`/credito/${dossie.id}`, { ...d, versao: dossie.versao })).json;
  };
  for (const doc of dossie.documentos)
    await comando({
      acao: "documento",
      item: doc.tipo,
      situacao: "dispensado",
      evidencia: "Dossiê exclusivamente fictício para teste técnico, sem documentos ou operação real.",
    });
  await comando({
    acao: "parecer",
    evidencia: "Parecer exclusivamente fictício para testar o impedimento de autoaprovação.",
  });
  const bloqueio = await fetch(`${alvo}/api/gestao-portal/credito/${dossie.id}?site=guimaraes`, {
    method: "POST",
    redirect: "error",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-portal-request": "1" },
    body: JSON.stringify({
      versao: dossie.versao,
      acao: "revisar",
      resultado: "aprovar",
      evidencia: "Tentativa fictícia que deve ser bloqueada por separação de funções.",
    }),
  });
  if (bloqueio.status !== 400) throw new Error("Autoaprovacao_nao_bloqueada");
  const painel = (await chamar("/api/cliente/resumo", undefined, false, true)).json;
  if (JSON.stringify(painel.creditos).includes("Parecer exclusivamente fictício"))
    throw new Error("Nota_interna_exposta");
  fluxos.push("dossiê, simulação, conferência, bloqueio de autoaprovação e privacidade");
} catch {
  process.exitCode = 1;
  console.error(JSON.stringify({ ok: false, etapa, diagnostico: "Verificação interrompida sem valores sensíveis." }));
} finally {
  try {
    if (dossie) {
      const lista = (await staff("/credito")).json;
      const d = lista.find((x) => x.id === dossie.id);
      if (d && d.situacao !== "cancelada")
        await staff(`/credito/${d.id}`, {
          versao: d.versao,
          acao: "cancelar",
          evidencia: "Encerramento do dossiê fictício criado exclusivamente para verificação técnica da implantação.",
        });
    }
    if (cookie) await chamar("/api/cliente/sair", {}, false, true);
    if (clienteId) await staff(`/clientes/${clienteId}/desativar`, {});
    fluxos.push("dossiê fictício cancelado, sessão revogada e cliente de teste desativado");
  } catch {
    process.exitCode = 1;
    console.error(
      JSON.stringify({
        ok: false,
        etapa: "encerramento dos registros fictícios",
        diagnostico: "Revisar o teste pelo histórico da equipe.",
      }),
    );
  }
  if (!process.exitCode) console.log(JSON.stringify({ ok: true, fluxos, operacoesBancariasReais: false }));
}
