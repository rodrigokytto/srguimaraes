/** Entrada de manutenção privada; recebe a conexão do cofre e nunca imprime dados pessoais. */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { conectar } from "@plataforma/db";
import { executarCargaOperacionalUisa } from "./importacao-operacional-uisa.ts";

let pool: ReturnType<typeof conectar>["pool"] | undefined;
try {
  const caminho = process.env.UISA_INPUT;
  const url = process.env.IMPORTACAO_DATABASE_URL;
  const modo = process.env.UISA_MODO === "gravar" ? "gravar" : "simular";
  if (!caminho || !url || !process.env.UISA_INPUT_SHA256) throw new Error("Configuração incompleta.");
  if (modo === "simular" && !process.env.UISA_SIMULACAO_LOCAL)
    throw new Error("Simulação integral exige uma cópia local isolada.");
  if (modo === "simular" && (url.includes("cloudsql") || url.includes("guimaraes-pg")))
    throw new Error("Simulação integral proibida no banco de produção.");
  const arquivo = readFileSync(caminho);
  if (createHash("sha256").update(arquivo).digest("hex") !== process.env.UISA_INPUT_SHA256)
    throw new Error("Arquivo divergente.");
  const carga = JSON.parse(arquivo.toString("utf8"));
  if (carga.tenantId !== process.env.UISA_TENANT || carga.empresaId !== process.env.UISA_EMPRESA)
    throw new Error("Destino divergente.");
  if (modo === "gravar" && (!process.env.UISA_BACKUP || process.env.UISA_CONFIRMADA !== "4356:3806"))
    throw new Error("Gravação sem confirmação ou backup.");
  const conexao = conectar(`${url}${url.includes("?") ? "&" : "?"}application_name=guimaraes-uisa-migracao`, {
    maximoConexoes: 1,
  });
  pool = conexao.pool;
  const contar = async () => {
    const c = await pool!.connect();
    try {
      await c.query("begin read only");
      await c.query("select set_config('app.tenant_id',$1,true)", [carga.tenantId]);
      return (
        await c.query(
          `select
       (select count(*)::int from pessoas.pessoa where status='ativa') pessoas_ativas,
       (select count(*)::int from pessoas.consentimento) consentimentos,
       (select count(*)::int from pessoas.consentimento c join pessoas.registro_fonte r on r.id=c.registro_id where r.sistema='uisa_gt' and r.empresa_id=$1) consentimentos_origem,
       (select count(*)::int from pessoas.registro_fonte where sistema='uisa_gt' and empresa_id=$1) cadastros_origem,
       (select count(distinct pessoa_id)::int from pessoas.registro_fonte where sistema='uisa_gt' and empresa_id=$1) pessoas_origem,
       (select count(*)::int from integracoes.registro where tipo='uisa_cadastro_operacional_v1' and empresa_id=$1) operacionais,
       (select count(*)::int from pessoas.pessoa where id in ('5aee019f-0193-4330-8398-d1b4086d8fc1','c8c01b88-b435-4744-95c4-0498900afeb4')) codigos_excluidos`,
          [carga.empresaId],
        )
      ).rows[0];
    } finally {
      await c.query("rollback");
      c.release();
    }
  };
  const antes = await contar();
  console.log(JSON.stringify({ etapa: "inicio", modo, linhas: carga.linhas.length, antes }));
  const inicio = Date.now();
  const resumo = await executarCargaOperacionalUisa(conexao.banco, carga, modo, (cadastros) => {
    if (cadastros % 100 === 0)
      console.log(
        JSON.stringify({ etapa: "progresso", modo, cadastros, segundos: Math.round((Date.now() - inicio) / 1000) }),
      );
  });
  const depois = await contar();
  if (depois.consentimentos_origem !== 0 || depois.codigos_excluidos !== 0)
    throw new Error("Conferência posterior divergente.");
  if (modo === "simular" && JSON.stringify(antes) !== JSON.stringify(depois))
    throw new Error("Simulação não desfeita.");
  if (
    modo === "gravar" &&
    (depois.cadastros_origem !== 4356 || depois.operacionais !== 4356 || depois.pessoas_origem !== 3806)
  )
    throw new Error("Cobertura posterior incompleta.");
  console.log(JSON.stringify({ ok: true, resumo, antes, depois, segundos: Math.round((Date.now() - inicio) / 1000) }));
} catch (erro) {
  console.error(
    JSON.stringify({
      ok: false,
      erro: erro instanceof Error ? erro.name : "Erro",
      mensagem: "Carga operacional não concluída; nenhum dado pessoal ou credencial foi exibido.",
    }),
  );
  process.exitCode = 1;
} finally {
  await pool?.end();
}
