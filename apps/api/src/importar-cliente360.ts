/**
 * Carga em lote no Cliente 360 a partir de um arquivo JSONL (um cadastro por linha).
 *
 *   IMPORTACAO_DATABASE_URL  conexão com o banco da plataforma (papel de runtime, sujeito ao RLS)
 *   IMPORTACAO_TENANT_ID     tenant de destino (UUID)
 *   IMPORTACAO_ARQUIVO       caminho do arquivo .jsonl
 *   IMPORTACAO_MODO          "simular" (padrão: mede e desfaz) ou "gravar"
 *   IMPORTACAO_CONFIRMADA=1  obrigatório para gravar
 *   IMPORTACAO_AUTOR         quem responde pela carga (vai para a trilha do Cliente 360)
 *
 * Imprime só contagens e números de linha: nunca conexão, credencial ou dado de pessoa.
 */
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { conectar } from "@plataforma/db";
import { executarImportacao, type ModoImportacao } from "./importacao-cliente360.ts";

/** Erro de configuração: a mensagem é segura de exibir (não cita conexão nem dado de pessoa). */
class ErroConfiguracao extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function configuracao() {
  const url = process.env.IMPORTACAO_DATABASE_URL;
  const tenantId = process.env.IMPORTACAO_TENANT_ID?.toLowerCase();
  const arquivo = process.env.IMPORTACAO_ARQUIVO;
  const modo = (process.env.IMPORTACAO_MODO ?? "simular") as ModoImportacao;
  const autor = process.env.IMPORTACAO_AUTOR?.trim();
  if (!url || !arquivo) throw new ErroConfiguracao("Informe IMPORTACAO_DATABASE_URL e IMPORTACAO_ARQUIVO.");
  if (!tenantId || !UUID.test(tenantId) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(tenantId))
    throw new ErroConfiguracao("IMPORTACAO_TENANT_ID precisa ser o UUID real do tenant.");
  if (modo !== "simular" && modo !== "gravar")
    throw new ErroConfiguracao('IMPORTACAO_MODO deve ser "simular" ou "gravar".');
  if (modo === "gravar" && process.env.IMPORTACAO_CONFIRMADA !== "1")
    throw new ErroConfiguracao("Gravação exige IMPORTACAO_CONFIRMADA=1.");
  if (!autor || autor.length < 3) throw new ErroConfiguracao("Informe IMPORTACAO_AUTOR (quem responde pela carga).");
  return { url, tenantId, arquivo, modo, autor: `importacao:${autor}` };
}

let pool: ReturnType<typeof conectar>["pool"] | undefined;
try {
  const cfg = configuracao();
  const conexao = conectar(cfg.url);
  pool = conexao.pool;
  const linhas = createInterface({ input: createReadStream(cfg.arquivo, "utf8"), crlfDelay: Number.POSITIVE_INFINITY });
  const inicio = Date.now();
  const resultado = await executarImportacao({
    banco: conexao.banco,
    tenantId: cfg.tenantId,
    linhas,
    modo: cfg.modo,
    autor: cfg.autor,
    aoProgredir: (r) =>
      console.error(
        JSON.stringify({
          progresso: { linhas: r.linhas, gravados: r.gravados, segundos: (Date.now() - inicio) / 1000 },
        }),
      ),
  });
  console.log(JSON.stringify({ ok: true, segundos: (Date.now() - inicio) / 1000, ...resultado }, null, 2));
  if (resultado.modo === "simular") console.error("SIMULAÇÃO: nada foi gravado.");
} catch (erro) {
  // A mensagem de erro do driver pode citar a conexão: só o nome e um texto genérico saem daqui.
  const nome = erro instanceof ErroConfiguracao ? "configuracao" : erro instanceof Error ? erro.name : "Erro";
  const mensagem =
    erro instanceof ErroConfiguracao ? erro.message : "Importação interrompida. Confira acesso, conexão e o arquivo.";
  console.error(JSON.stringify({ ok: false, erro: nome, mensagem }));
  process.exitCode = 1;
} finally {
  await pool?.end();
}
