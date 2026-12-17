import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { aplicarMigracoes, verificarMigracoes } from "../apps/api/src/migracoes.ts";
import { pastasMigracoes } from "../apps/api/src/pastas-migracoes.ts";
import { conectar } from "../packages/db/src/conexao.ts";

const raiz = resolve(import.meta.dirname, ".."),
  bindir = process.env.PG_BINDIR ?? execFileSync("pg_config", ["--bindir"], { encoding: "utf8" }).trim(),
  dir = mkdtempSync("/tmp/guimaraes-historico-"),
  socket = join(dir, "socket"),
  dados = join(dir, "dados"),
  relatorio = process.argv[2];
if (!relatorio) throw Error("Informe o JSON da inspeção somente leitura do histórico real de produção.");
const historico = JSON.parse(readFileSync(relatorio, "utf8")).migracoesDetalhadas;
if (!Array.isArray(historico) || !historico.length) throw Error("Histórico real ausente.");
const versao = execFileSync(join(bindir, "postgres"), ["--version"], { encoding: "utf8" });
if (!/PostgreSQL\) 16\./.test(versao)) throw Error("Ensaio exige Postgres 16.");
mkdirSync(socket, { mode: 0o700 });
let pool,
  ligado = false;
const pg = (bin, args) => execFileSync(join(bindir, bin), args, { stdio: "pipe" });
const nomes = { tenant: "00000000-0000-4000-8000-000000000001", empresa: "00000000-0000-4000-8000-000000000011" };
try {
  pg("initdb", ["-D", dados, "--username=postgres", "--auth-local=trust", "--auth-host=reject", "--no-instructions"]);
  pg("pg_ctl", ["-D", dados, "-l", join(dir, "postgres.log"), "-o", `-k ${socket} -h '' -p 54583`, "start"]);
  ligado = true;
  pool = conectar(`postgresql://postgres@localhost:54583/postgres?host=${socket}`).pool;
  const pastas = [];
  const legadasSemChecksum = [];
  for (const { nome, sha256 } of historico) {
    if (!sha256) {
      legadasSemChecksum.push(nome);
      continue;
    }
    if (!/^[a-z][a-z0-9_]*\/\d{4}_[a-z0-9_]+\.sql$/.test(nome)) throw Error("Nome de migration inválido no histórico.");
    const [modulo, arquivo] = nome.split("/"),
      caminho =
        modulo === "acesso" ? `apps/api/migrations/acesso/${arquivo}` : `packages/mod-${modulo}/migrations/${arquivo}`;
    let conteudo,
      etapa = 1;
    for (const ref of ["origin/codex/credito-reais-referencias-20261022", "origin/plataforma-unificada", "HEAD"]) {
      try {
        const c = execFileSync("git", ["show", `${ref}:${caminho}`], {
          cwd: raiz,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        });
        if (createHash("sha256").update(c).digest("hex") === sha256) {
          conteudo = c;
          etapa = ref.includes("credito-reais") ? 0 : ref === "HEAD" ? 2 : 1;
          break;
        }
      } catch {}
    }
    if (!conteudo) throw Error(`Não há arquivo original com checksum de produção: ${nome}`);
    const pasta = join(dir, "historico", String(etapa), modulo);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, arquivo), conteudo);
    if (!pastas.some((p) => p.modulo === modulo && p.etapa === etapa)) pastas.push({ modulo, dir: pasta, etapa });
  }
  // Ordem do runner da linha publicada, seguida dos módulos adicionais do job parcial.
  const ordem = [
    "core",
    "pessoas",
    "crm",
    "imobiliaria",
    "dados",
    "fiscal",
    "integracoes",
    "automacao",
    "portal",
    "otica",
    "construtora",
    "ia",
    "c360",
    "leiloes",
    "oportunidades",
    "acesso",
    "canais",
    "documentos",
    "credito",
  ];
  pastas.sort((a, b) => a.etapa - b.etapa || ordem.indexOf(a.modulo) - ordem.indexOf(b.modulo));
  const aplicadasHistoricas = await aplicarMigracoes(pool, pastas, () => {});
  for (const nome of legadasSemChecksum)
    await pool.query("insert into public.migracao_aplicada(nome,sha256) values($1,null)", [nome]);
  const antes = await pool.query("select nome,sha256 from public.migracao_aplicada order by nome");
  if (antes.rows.length !== historico.length) throw Error("Histórico reproduzido diverge da produção.");
  // Registro fictício de contrato técnico: nenhuma linha de cliente real é copiada.
  await pool.query(
    "insert into integracoes.registro(tenant_id,tipo,id,empresa_id,payload) values($1,'radar_anuncio','ensaio-contrato',$2,$3)",
    [
      nomes.tenant,
      nomes.empresa,
      JSON.stringify({ historico: [{ em: "2026-10-22T12:00:00Z", preco: 100000 }], preco: 100000 }),
    ],
  );
  const mercadoJaMigrado = historico.some((m) => m.nome === "leiloes/0006_mercado_guimaraes_rls.sql");
  if (mercadoJaMigrado)
    await pool.query(
      "insert into leiloes.registro(tenant_id,tipo,id,empresa_id,payload) select tenant_id,tipo,id,empresa_id,payload from integracoes.registro where id='ensaio-contrato'",
    );
  // Imita o papel real: proprietário de estruturas, sem SUPERUSER/BYPASSRLS.
  await pool.query("create role ensaio_migrador nosuperuser nobypassrls");
  await pool.query("grant usage,create on schema core,leiloes,integracoes,crm,imobiliaria to ensaio_migrador");
  await pool.query("grant all on core.consentimentos,integracoes.registro,public.migracao_aplicada to ensaio_migrador");
  // A tabela de oportunidade histórica pertence ao administrador na simulação. O migrador
  // precisa apenas de REFERENCES para criar a FK nova, sem ganhar leitura de dados pessoais.
  await pool.query("grant references on crm.oportunidade to ensaio_migrador");
  await pool.query("alter table core.consentimentos owner to ensaio_migrador");
  await pool.query("alter table public.migracao_aplicada owner to ensaio_migrador");
  await pool.query("grant create on schema public to ensaio_migrador");
  await pool.query("grant create on database postgres to ensaio_migrador");
  const scoped = await pool.connect();
  await scoped.query("set role ensaio_migrador");
  const papelMigrador = (await scoped.query("select rolsuper,rolbypassrls from pg_roles where rolname=current_user"))
    .rows[0];
  if (papelMigrador.rolsuper || papelMigrador.rolbypassrls) throw Error("Ensaio deve respeitar RLS como produção.");
  const migrador = { connect: async () => ({ query: (...a) => scoped.query(...a), release: () => {} }) };
  const novas = [];
  let aplicadas;
  try {
    aplicadas = await aplicarMigracoes(migrador, pastasMigracoes(), (m) => novas.push(m));
  } finally {
    await scoped.query("reset role");
    scoped.release();
  }
  const verificadas = await verificarMigracoes(pool, pastasMigracoes());
  const depois = await pool.query("select nome,sha256 from public.migracao_aplicada order by nome");
  for (const r of antes.rows)
    if (depois.rows.find((d) => d.nome === r.nome)?.sha256 !== r.sha256) throw Error("Checksum histórico alterado.");
  const copia = await pool.query(
    "select payload from leiloes.registro where tipo='radar_anuncio' and id='ensaio-contrato'",
  );
  const origem = await pool.query(
    "select payload from integracoes.registro where tipo='radar_anuncio' and id='ensaio-contrato'",
  );
  if (JSON.stringify(copia.rows) !== JSON.stringify(origem.rows) || copia.rows.length !== 1)
    throw Error("Cópia de mercado não preservou o histórico.");
  await pool.query("create role ensaio_runtime nosuperuser nobypassrls");
  await pool.query("grant usage on schema leiloes to ensaio_runtime");
  await pool.query("grant select on leiloes.registro to ensaio_runtime");
  const c = await pool.connect();
  let rls;
  try {
    await c.query("begin");
    await c.query("set local role ensaio_runtime");
    await c.query("select set_config('app.tenant_id',$1,true)", ["00000000-0000-4000-8000-000000000002"]);
    rls = (await c.query("select count(*)::int as n from leiloes.registro")).rows[0].n === 0;
    await c.query("rollback");
  } finally {
    c.release();
  }
  const tabela = await pool.query(
    "select relrowsecurity,relforcerowsecurity from pg_class where oid='leiloes.registro'::regclass",
  );
  if (!rls || !tabela.rows[0].relforcerowsecurity) throw Error("RLS não isola o novo repositório.");
  console.log(
    JSON.stringify(
      {
        ok: true,
        postgres: versao.trim(),
        historicoReal: historico.length,
        legadasSemChecksum,
        aplicadasHistoricas,
        pendentesAplicadas: aplicadas,
        migracoesVerificadas: verificadas,
        novas,
        checksumsHistoricosPreservados: true,
        mercadoHistoricoPreservadoSemApagarOrigem: true,
        copiaMercadoExecutadaNestaSimulacao: !mercadoJaMigrado,
        migradorSemBypassRls: true,
        rlsIsolaTenant: rls,
        rlsForcado: true,
        segundaExecucao: await aplicarMigracoes(pool, pastasMigracoes(), () => {}),
      },
      null,
      2,
    ),
  );
} finally {
  await pool?.end();
  if (ligado) pg("pg_ctl", ["-D", dados, "stop", "-m", "fast"]);
  rmSync(dir, { recursive: true, force: true });
}
