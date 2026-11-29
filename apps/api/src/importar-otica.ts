/**
 * Migração das lojas da ótica (implantação): produtos, estoque por loja e clientes a partir de CSV.
 *
 *   IMPORTACAO_DATABASE_URL  conexão com o banco da plataforma (papel de runtime, sujeito ao RLS)
 *   IMPORTACAO_TENANT_ID     tenant de destino (UUID)
 *   OTICA_EMPRESA_ID         empresa ótica do tenant (a mesma do servidor; sem ela, o id estável por tenant)
 *   IMPORTACAO_PASTA         pasta com produtos.csv, estoque.csv e/ou clientes.csv (os ausentes são pulados)
 *   IMPORTACAO_EMPRESA_CLIENTE  "uuid:Nome" da empresa ótica no Cliente 360 (obrigatório para clientes.csv)
 *   IMPORTACAO_MODO          "simular" (padrão: só valida e mostra o relatório) ou "gravar"
 *   IMPORTACAO_CONFIRMADA=1  obrigatório para gravar
 *   IMPORTACAO_AUTOR         quem responde pela carga (fica no autor dos registros)
 *
 * Colunas (cabeçalho na primeira linha, separador ";" ou ","):
 *   produtos.csv  codigo;descricao;marca;tipo(armacao|lente);categoria;preco_venda;custo
 *   estoque.csv   codigo_loja;codigo_produto;quantidade        (saldo final da loja; reimportar não duplica)
 *   clientes.csv  id_externo;codigo_loja;nome;documento;nascimento(AAAA-MM-DD);email;telefone
 *
 * As lojas precisam estar no cadastro da ótica (código da loja); o relatório lista as que faltam.
 * Imprime só contagens, motivos e números de linha: nunca conexão, credencial ou dado de pessoa.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { conectar, RegistrosPostgres } from "@plataforma/db";
import { empresaOticaPadrao, importarOtica, ServicoOtica } from "@plataforma/mod-otica";
import { executarImportacao } from "./importacao-cliente360.ts";

class ErroConfiguracao extends Error {}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function configuracao() {
  const url = process.env.IMPORTACAO_DATABASE_URL;
  const tenantId = process.env.IMPORTACAO_TENANT_ID?.toLowerCase();
  const pasta = process.env.IMPORTACAO_PASTA;
  const modo = process.env.IMPORTACAO_MODO ?? "simular";
  const autor = process.env.IMPORTACAO_AUTOR?.trim();
  if (!url || !pasta) throw new ErroConfiguracao("Informe IMPORTACAO_DATABASE_URL e IMPORTACAO_PASTA.");
  if (!tenantId || !UUID.test(tenantId))
    throw new ErroConfiguracao("IMPORTACAO_TENANT_ID precisa ser o UUID do tenant.");
  if (modo !== "simular" && modo !== "gravar")
    throw new ErroConfiguracao('IMPORTACAO_MODO deve ser "simular" ou "gravar".');
  if (modo === "gravar" && process.env.IMPORTACAO_CONFIRMADA !== "1")
    throw new ErroConfiguracao("Gravação exige IMPORTACAO_CONFIRMADA=1.");
  if (!autor || autor.length < 3) throw new ErroConfiguracao("Informe IMPORTACAO_AUTOR (quem responde pela carga).");
  const [idCliente, ...nome] = (process.env.IMPORTACAO_EMPRESA_CLIENTE ?? "").split(":");
  const empresaCliente =
    idCliente && UUID.test(idCliente) && nome.join(":").trim()
      ? { id: idCliente, nome: nome.join(":").trim() }
      : undefined;
  const ler = (arquivo: string) =>
    existsSync(join(pasta, arquivo)) ? readFileSync(join(pasta, arquivo), "utf8") : undefined;
  return {
    url,
    tenantId,
    empresaId: process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenantId),
    modo: modo as "simular" | "gravar",
    autor: `importacao:${autor}`,
    empresaCliente,
    arquivos: { produtos: ler("produtos.csv"), estoque: ler("estoque.csv"), clientes: ler("clientes.csv") },
  };
}

let pool: ReturnType<typeof conectar>["pool"] | undefined;
try {
  const cfg = configuracao();
  const conexao = conectar(cfg.url);
  pool = conexao.pool;
  const servico = new ServicoOtica(new RegistrosPostgres(conexao.banco, "otica"));
  const { relatorio, clientes360 } = await importarOtica({
    servico,
    tenantId: cfg.tenantId,
    empresaId: cfg.empresaId,
    empresaCliente: cfg.empresaCliente,
    arquivos: cfg.arquivos,
    modo: cfg.modo,
    autor: cfg.autor,
  });
  // Clientes pelo mesmo caminho da carga do Cliente 360 (identificar, unificar, consentimentos).
  const clientes = clientes360.length
    ? await executarImportacao({
        banco: conexao.banco,
        tenantId: cfg.tenantId,
        linhas: clientes360.map((c) => JSON.stringify(c)),
        modo: cfg.modo,
        autor: cfg.autor,
      })
    : null;
  console.log(JSON.stringify({ ok: true, relatorio, cliente360: clientes?.resumo ?? null }, null, 2));
  if (cfg.modo === "simular") console.error("SIMULAÇÃO: nada foi gravado.");
} catch (e) {
  console.error(e instanceof ErroConfiguracao ? e.message : "Falha na importação (detalhe só no servidor).");
  process.exitCode = 1;
} finally {
  await pool?.end();
}
