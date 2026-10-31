/**
 * Carga em lote a partir de um arquivo JSONL (um registro por linha).
 *
 *   IMPORTACAO_TIPO          "cadastros" (padrão: Cliente 360), "vinculos" (vínculo empregatício na mesa de crédito;
 *                            exige os cadastros da mesma origem já importados) ou "cnpj" (completa as empresas
 *                            já cadastradas com o cadastro público do CNPJ; não usa arquivo)
 *   IMPORTACAO_DATABASE_URL  conexão com o banco da plataforma (papel de runtime, sujeito ao RLS)
 *   IMPORTACAO_TENANT_ID     tenant de destino (UUID)
 *   IMPORTACAO_ARQUIVO       caminho do arquivo .jsonl
 *   IMPORTACAO_MODO          "simular" (padrão: mede e desfaz) ou "gravar"
 *   IMPORTACAO_CONFIRMADA=1  obrigatório para gravar
 *   IMPORTACAO_AUTOR         quem responde pela carga (vai para a trilha do Cliente 360)
 *
 * Imprime só contagens e números de linha: nunca conexão, credencial ou dado de pessoa.
 */
import { conectar, RegistrosPostgres } from "@plataforma/db";
import { consultarCnpjPublico } from "@plataforma/mod-integracoes";
import { ArmazemPessoasPostgres, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { enriquecerCnpjs } from "./enriquecimento-cnpj.ts";
import { executarImportacao, lerArquivoJsonl, type ModoImportacao } from "./importacao-cliente360.ts";
import { importarVinculos } from "./importacao-vinculos.ts";

/** Erro de configuração: a mensagem é segura de exibir (não cita conexão nem dado de pessoa). */
class ErroConfiguracao extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function configuracao() {
  const url = process.env.IMPORTACAO_DATABASE_URL;
  const tenantId = process.env.IMPORTACAO_TENANT_ID?.toLowerCase();
  const arquivo = process.env.IMPORTACAO_ARQUIVO;
  const modo = (process.env.IMPORTACAO_MODO ?? "simular") as ModoImportacao;
  const autor = process.env.IMPORTACAO_AUTOR?.trim();
  const tipo = process.env.IMPORTACAO_TIPO ?? "cadastros";
  if (tipo !== "cadastros" && tipo !== "vinculos" && tipo !== "cnpj")
    throw new ErroConfiguracao('IMPORTACAO_TIPO deve ser "cadastros", "vinculos" ou "cnpj".');
  if (!url || (!arquivo && tipo !== "cnpj"))
    throw new ErroConfiguracao("Informe IMPORTACAO_DATABASE_URL e IMPORTACAO_ARQUIVO.");
  if (!tenantId || !UUID.test(tenantId) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(tenantId))
    throw new ErroConfiguracao("IMPORTACAO_TENANT_ID precisa ser o UUID real do tenant.");
  if (modo !== "simular" && modo !== "gravar")
    throw new ErroConfiguracao('IMPORTACAO_MODO deve ser "simular" ou "gravar".');
  if (modo === "gravar" && process.env.IMPORTACAO_CONFIRMADA !== "1")
    throw new ErroConfiguracao("Gravação exige IMPORTACAO_CONFIRMADA=1.");
  if (!autor || autor.length < 3) throw new ErroConfiguracao("Informe IMPORTACAO_AUTOR (quem responde pela carga).");
  return { url, tenantId, arquivo, modo, tipo, autor: `importacao:${autor}` };
}

let pool: ReturnType<typeof conectar>["pool"] | undefined;
try {
  const cfg = configuracao();
  const conexao = conectar(cfg.url);
  pool = conexao.pool;
  const inicio = Date.now();
  const progresso = (r: { linhas: number; gravados: number }) =>
    console.error(
      JSON.stringify({ progresso: { linhas: r.linhas, gravados: r.gravados, segundos: (Date.now() - inicio) / 1000 } }),
    );
  if (cfg.tipo === "cnpj") {
    const resumo = await enriquecerCnpjs({
      pessoas: new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(conexao.banco) }),
      tenantId: cfg.tenantId,
      modo: cfg.modo,
      consultar: (cnpj) => consultarCnpjPublico(cnpj),
      autor: cfg.autor,
      pausaMs: 400,
    });
    console.log(
      JSON.stringify(
        { ok: true, tipo: "cnpj", modo: cfg.modo, segundos: (Date.now() - inicio) / 1000, resumo },
        null,
        2,
      ),
    );
    if (cfg.modo === "simular") console.error("SIMULAÇÃO: consultou a fonte pública, mas nada foi gravado.");
  } else if (cfg.tipo === "vinculos") {
    const resumo = await importarVinculos({
      pessoas: new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(conexao.banco) }),
      credito: new RegistrosPostgres(conexao.banco, "credito"),
      tenantId: cfg.tenantId,
      linhas: lerArquivoJsonl(cfg.arquivo as string),
      modo: cfg.modo,
      aoProgredir: progresso,
    });
    console.log(
      JSON.stringify(
        { ok: true, tipo: "vinculos", modo: cfg.modo, segundos: (Date.now() - inicio) / 1000, resumo },
        null,
        2,
      ),
    );
    if (cfg.modo === "simular") console.error("SIMULAÇÃO: nada foi gravado.");
  } else {
    const resultado = await executarImportacao({
      banco: conexao.banco,
      tenantId: cfg.tenantId,
      linhas: lerArquivoJsonl(cfg.arquivo as string),
      modo: cfg.modo,
      autor: cfg.autor,
      aoProgredir: progresso,
    });
    console.log(JSON.stringify({ ok: true, segundos: (Date.now() - inicio) / 1000, ...resultado }, null, 2));
    if (resultado.modo === "simular") console.error("SIMULAÇÃO: nada foi gravado.");
  }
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
