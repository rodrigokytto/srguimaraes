import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { basename, join, resolve } from "node:path";
import { setTimeout as esperar } from "node:timers/promises";

const raiz = resolve(import.meta.dirname, "..");
let bindir = process.env.PG_BINDIR;
if (!bindir) {
  try {
    bindir = execFileSync("pg_config", ["--bindir"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error("Postgres local não encontrado. Instale os binários ou configure PG_BINDIR.");
  }
}
const dir = mkdtempSync("/tmp/nossaguimaraes-prd-"),
  dados = join(dir, "dados"),
  socket = join(dir, "socket");
mkdirSync(socket, { mode: 0o700 });
let ligado = false,
  servidor;
const logApp = [];
const rodar = (bin, args, env = {}) =>
  execFileSync(bin, args, { cwd: raiz, env: { ...process.env, ...env }, stdio: "inherit" });
const pg = (bin, args) => rodar(join(bindir, bin), args);
const banco = `nossaguimaraes_teste_${process.pid}`;
const url = `postgresql://postgres@localhost:54582/${banco}?host=${socket}`;
const envBase = {
  MIGRACAO_DATABASE_URL: url,
  IMOB_MIGRATIONS_DIR: join(raiz, "packages/mod-imobiliaria/migrations"),
  GRUPO_MIGRATIONS_DIR: join(dir, "migrations"),
};
try {
  pg("initdb", ["-D", dados, "--username=postgres", "--auth-local=trust", "--auth-host=reject", "--no-instructions"]);
  pg("pg_ctl", ["-D", dados, "-l", join(dir, "postgres.log"), "-o", `-k ${socket} -h '' -p 54582`, "start"]);
  ligado = true;
  pg("createdb", ["-h", socket, "-p", "54582", "-U", "postgres", banco]);
  rodar("pnpm", ["--filter", "@plataforma/api", "exec", "vitest", "run", "src/producao.integracao.test.ts"], {
    POSTGRES_TESTE_URL: url,
  });
  // Banco separado: o ensaio do CRM cria suas próprias políticas e papéis restritos.
  const bancoCrm = `${banco}_crm`,
    urlCrm = new URL(url);
  urlCrm.pathname = `/${bancoCrm}`;
  pg("createdb", ["-h", socket, "-p", "54582", "-U", "postgres", bancoCrm]);
  rodar("pnpm", ["--filter", "@plataforma/mod-crm", "exec", "vitest", "run", "src/negocios-postgres.test.ts"], {
    TESTES_NEGOCIOS_POSTGRES_URL: urlCrm.toString(),
  });
  // Executa as mesmas duas compilações sem depender do encerramento do daemon do monorepo.
  rodar("pnpm", ["--filter", "@plataforma/api", "build"]);
  rodar("pnpm", ["--filter", "@plataforma/site-imobiliaria", "build"]);
  const imagem = join(dir, "imagem");
  cpSync(join(raiz, "apps/api/dist"), join(imagem, "dist"), {
    recursive: true,
    // O runtime resolve apenas fontes .cjs; cópias locais numeradas e mapas não pertencem à imagem validada.
    filter: (arquivo) => !arquivo.includes("/standard-fonts/") || !/ \d+\./.test(basename(arquivo)),
  });
  cpSync(join(raiz, "packages/mod-imobiliaria/dados"), join(imagem, "dados"), { recursive: true });
  cpSync(join(raiz, "packages/mod-integracoes/dados"), join(imagem, "dados"), { recursive: true });
  // Cada ensaio serve a própria cópia: recompilações não removem os arquivos da sessão em execução.
  cpSync(join(raiz, "apps/site-imobiliaria/dist"), join(imagem, "site"), { recursive: true });
  // Imita a estrutura de migrations da imagem final sem mudar os arquivos do projeto.
  for (const modulo of [
    "core",
    "pessoas",
    "crm",
    "dados",
    "fiscal",
    "integracoes",
    "automacao",
    "portal",
    "otica",
    "construtora",
    "canais",
    "documentos",
    "credito",
    "financeiro",
    "ia",
    "leiloes",
    "acesso",
  ]) {
    const origem =
      modulo === "acesso" ? join(raiz, "apps/api/migrations/acesso") : join(raiz, `packages/mod-${modulo}/migrations`);
    cpSync(origem, join(envBase.GRUPO_MIGRATIONS_DIR, modulo), { recursive: true });
  }
  rodar(process.execPath, [join(imagem, "dist/migrar.mjs")], envBase);
  pg("psql", [
    "-h",
    socket,
    "-p",
    "54582",
    "-U",
    "postgres",
    "-d",
    banco,
    "-c",
    "CREATE ROLE plataforma_app LOGIN NOSUPERUSER NOBYPASSRLS",
  ]);
  rodar(process.execPath, [join(imagem, "dist/permissoes-banco.mjs")], {
    ...envBase,
    RUNTIME_DB_ROLE: "plataforma_app",
  });
  rodar(process.execPath, [join(imagem, "dist/bootstrap.mjs")], {
    ...envBase,
    BOOTSTRAP_CONFIRMADO: "1",
    SITE_URL_PUBLICA: "https://casa.exemplo.invalid",
    IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
    IMOB_USUARIO_PAINEL: "admin",
  });
  // Segunda inicialização deve preservar marca/acervo/usuários, mesmo com nova configuração.
  const assinatura = () =>
    execFileSync(
      join(bindir, "psql"),
      [
        "-h",
        socket,
        "-p",
        "54582",
        "-U",
        "postgres",
        "-d",
        banco,
        "-At",
        "-c",
        "select md5(config::text) from imobiliaria.site order by chave",
      ],
      { encoding: "utf8" },
    );
  const antes = assinatura();
  rodar(process.execPath, [join(imagem, "dist/bootstrap.mjs")], {
    ...envBase,
    BOOTSTRAP_CONFIRMADO: "1",
    SITE_URL_PUBLICA: "https://outra-url-ficticia.invalid",
    IMOB_SENHA_PAINEL: "Senha-nova-nao-deve-substituir",
    IMOB_USUARIO_PAINEL: "admin",
  });
  if (assinatura() !== antes) throw new Error("Bootstrap alterou configuração existente.");
  // Ensaio real, exclusivamente no cluster descartável criado acima. A aplicação passa a usar a cópia
  // restaurada: backup existente não conta como prova de que o runtime recuperado funciona.
  const inicioRestauracao = performance.now();
  const consultar = (nomeBanco, sql) =>
    execFileSync(
      join(bindir, "psql"),
      ["-h", socket, "-p", "54582", "-U", "postgres", "-d", nomeBanco, "-At", "-v", "ON_ERROR_STOP=1", "-c", sql],
      { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    ).trim();
  const tabelasSql = `SELECT schemaname, tablename FROM pg_tables
    WHERE schemaname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2`;
  const identificador = (nome) => `"${nome.replaceAll('"', '""')}"`;
  const impressao = (nomeBanco) => {
    const tabelas = consultar(nomeBanco, tabelasSql).split("\n").filter(Boolean);
    const dadosTabelas = tabelas.map((linha) => {
      const [schema, tabela] = linha.split("|");
      const nome = `${identificador(schema)}.${identificador(tabela)}`;
      return `${linha}|${consultar(nomeBanco, `SELECT count(*), coalesce(md5(string_agg(md5(row_to_json(t)::text), '' ORDER BY md5(row_to_json(t)::text))), md5('')) FROM ${nome} t`)}`;
    });
    const politicas = consultar(
      nomeBanco,
      `SELECT schemaname, tablename, policyname, permissive,
      roles, cmd, coalesce(qual, ''), coalesce(with_check, '') FROM pg_policies ORDER BY 1, 2, 3`,
    );
    const protecoes = consultar(
      nomeBanco,
      `SELECT n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity,
      pg_get_userbyid(c.relowner), coalesce(c.relacl::text, '') FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2`,
    );
    const sequencias = consultar(
      nomeBanco,
      `SELECT schemaname, sequencename, sequenceowner, data_type,
      start_value, min_value, max_value, increment_by, cycle, cache_size FROM pg_sequences ORDER BY 1, 2`,
    )
      .split("\n")
      .filter(Boolean)
      .map((linha) => {
        const [schema, nome] = linha.split("|");
        return `${linha}|${consultar(nomeBanco, `SELECT last_value, is_called FROM ${identificador(schema)}.${identificador(nome)}`)}`;
      });
    return {
      tabelas: tabelas.length,
      hash: createHash("sha256")
        .update(JSON.stringify({ dadosTabelas, politicas, protecoes, sequencias }))
        .digest("hex"),
    };
  };
  const original = impressao(banco);
  if (!original.tabelas) throw new Error("Ensaio de restauração sem tabelas não é válido.");
  const copia = join(dir, "backup-local.dump");
  pg("pg_dump", ["-h", socket, "-p", "54582", "-U", "postgres", "-Fc", "-f", copia, banco]);
  const bancoRestaurado = `${banco}_restaurado`;
  pg("createdb", ["-h", socket, "-p", "54582", "-U", "postgres", bancoRestaurado]);
  pg("pg_restore", ["-h", socket, "-p", "54582", "-U", "postgres", "--exit-on-error", "-d", bancoRestaurado, copia]);
  const recuperado = impressao(bancoRestaurado);
  if (JSON.stringify(original) !== JSON.stringify(recuperado))
    throw new Error("Restauração divergiu em dados, políticas RLS, proprietários ou concessões.");
  const urlRestaurada = new URL(url);
  urlRestaurada.pathname = `/${bancoRestaurado}`;
  envBase.MIGRACAO_DATABASE_URL = urlRestaurada.toString();
  const restauracaoLocal = {
    bancoSeparado: true,
    dadosEProtecoesConferidos: true,
    tabelas: recuperado.tabelas,
    sha256: recuperado.hash,
    duracaoMs: Math.round(performance.now() - inicioRestauracao),
    escopo: "cluster-local-descartavel-com-dados-ficticios",
  };
  // Reserva uma porta livre logo antes de iniciar: testes de outros checkouts não compartilham o servidor.
  const portaHttp = await new Promise((resolver, rejeitar) => {
    const reserva = createServer();
    reserva.once("error", rejeitar);
    reserva.listen(0, "127.0.0.1", () => {
      const endereco = reserva.address();
      if (!endereco || typeof endereco === "string")
        return reserva.close(() => rejeitar(Error("Porta local indisponível.")));
      reserva.close((erro) => (erro ? rejeitar(erro) : resolver(endereco.port)));
    });
  });
  const runtime = urlRestaurada.toString().replace("postgres@", "plataforma_app@"),
    endereco = `http://localhost:${portaHttp}`;
  // Respostas externas determinísticas somente neste processo de teste local. A imagem não inclui fixtures.
  servidor = spawn(
    process.execPath,
    [
      "--import",
      join(raiz, "e2e/fixtures/bcb-credito.mjs"),
      "--import",
      join(raiz, "e2e/fixtures/empresas-tga.mjs"),
      join(imagem, "dist/servidor.mjs"),
    ],
    {
      cwd: raiz,
      env: {
        ...process.env,
        ...envBase,
        DATABASE_URL: runtime,
        MIGRACAO_DATABASE_URL: "",
        AMBIENTE_IMPLANTACAO: "producao",
        NODE_ENV: "production",
        MIGRACOES_MODO: "verificar",
        IMOB_REPOSITORIO: "postgres",
        GRUPO_REPOSITORIO: "postgres",
        SITE_URL_PUBLICA: "https://casa.exemplo.invalid",
        PAINEL_SEGREDO: "segredo-apenas-ficticio-smoke-prd-local-2026",
        PORT: String(portaHttp),
        GUIMARAES_PASSKEY_ORIGEM: endereco,
        SITE_DIR: join(imagem, "site"),
        IA_CATALOGO_MODELOS: join(raiz, "vendor/modelos.tsv"),
        MODULOS_HABILITADOS:
          "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes",
        IMOB_ESTADO_GCS: "",
        IMOB_ACERVO: "",
        AUTOMACAO_AGENDADA: "0",
        // Sem bucket: Documentos é homologado no runner local dedicado; produção exige armazenamento privado.
        DOCUMENTOS_GCS: "",
        LEILOES_CARGA_INICIAL: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  servidor.stdout.on("data", (b) => logApp.push(b));
  servidor.stderr.on("data", (b) => logApp.push(b));
  let pronto = false;
  for (let i = 0; i < 100; i++) {
    if (servidor.exitCode !== null) throw new Error("Servidor de produção encerrou antes da prontidão.");
    try {
      const r = await fetch(`${endereco}/saude/pronto`, { signal: AbortSignal.timeout(2000) });
      const j = await r.json();
      if (r.ok && j.persistente) {
        pronto = true;
        break;
      }
    } catch {}
    await esperar(200);
  }
  if (!pronto) throw new Error("Servidor de produção não ficou pronto.");
  const navegadorExecutado = !process.argv.includes("--sem-navegador");
  // Permite repetir somente a jornada afetada após uma falha, mantendo o banco real isolado.
  const indiceFiltro = process.argv.indexOf("--grep");
  const filtro = indiceFiltro >= 0 ? process.argv[indiceFiltro + 1] : undefined;
  if (navegadorExecutado)
    rodar(
      "pnpm",
      ["exec", "playwright", "test", "--config", "playwright.prd.config.ts", ...(filtro ? ["--grep", filtro] : [])],
      {
        E2E_PRD_URL: endereco,
        E2E_PRD_LOCAL_CONFIRMADO: "1",
      },
    );
  const registro = {
    ok: true,
    postgresReal: true,
    runtimeRestrito: true,
    imagemEstruturaValidada: true,
    bootstrapPreservaConfiguracao: true,
    restauracaoLocal,
    modo: "production",
    portalDesktopCelular: navegadorExecutado,
    filtroJornadas: filtro ?? null,
    em: new Date().toISOString(),
  };
  mkdirSync(join(raiz, "output/producao"), { recursive: true });
  writeFileSync(join(raiz, "output/producao/smoke-local.json"), `${JSON.stringify(registro, null, 2)}\n`);
  console.log(JSON.stringify(registro));
} finally {
  if (servidor && servidor.exitCode === null) {
    servidor.kill("SIGTERM");
    for (let i = 0; i < 40 && servidor.exitCode === null; i++) await esperar(100);
    if (servidor.exitCode === null) servidor.kill("SIGKILL");
  }
  mkdirSync(join(raiz, "output/producao"), { recursive: true });
  writeFileSync(join(raiz, "output/producao/smoke-local-app.log"), Buffer.concat(logApp));
  if (ligado) pg("pg_ctl", ["-D", dados, "-m", "fast", "stop"]);
  rmSync(dir, { recursive: true, force: true });
}
