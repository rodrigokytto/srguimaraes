/** Carga autorizada: cada cadastro e sua origem confirmam numa transação curta e retomável. */
import { type Banco, comTenant, RegistrosPostgres, sql } from "@plataforma/db";
import { ArmazemPessoasPostgres, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { z } from "zod";
import { prepararColaboradorUisa } from "./importacao-uisa.ts";

const esquemaCarga = z.object({
  tenantId: z.uuid(),
  empresaId: z.uuid(),
  sha256Original: z.string().regex(/^[a-f0-9]{64}$/),
  colunas: z.array(z.string()).min(3).max(100),
  linhas: z
    .array(
      z.object({
        linha: z.number().int().positive(),
        operacional: z.object({ colunas: z.array(z.string()), valores: z.array(z.string()) }),
      }),
    )
    .min(1)
    .max(10_000),
});

interface ResumoCarga {
  modo: "simular" | "gravar";
  cadastros: number;
  novosCadastros: number;
  pessoasDistintas: number;
  registrosOperacionais: number;
  pendencias: number;
  consentimentosCriados: 0;
  contatosInventados: 0;
}
class Desfazer extends Error {
  readonly resumo: ResumoCarga;
  constructor(resumo: ResumoCarga) {
    super("Simulação operacional desfeita.");
    this.resumo = resumo;
  }
}

export async function executarCargaOperacionalUisa(
  banco: Banco,
  bruto: unknown,
  modo: "simular" | "gravar",
  progresso?: (cadastros: number) => void,
): Promise<ResumoCarga> {
  const carga = esquemaCarga.parse(bruto);
  const ids = new Set<string>();
  // Validação completa antes de abrir uma transação de gravação.
  const preparados = carga.linhas.map((l) => {
    if (JSON.stringify(l.operacional.colunas) !== JSON.stringify(carga.colunas))
      throw new Error("Layout divergente na carga.");
    const r = prepararColaboradorUisa({ ...l.operacional, empresaId: carga.empresaId });
    if (ids.has(r.entrada.idExterno)) throw new Error("ID de origem repetido na carga.");
    ids.add(r.entrada.idExterno);
    return { linha: l.linha, ...r };
  });
  const processar = async (bancoCarga: Banco): Promise<ResumoCarga> => {
    const pessoas = new Set<string>();
    let novos = 0,
      pendencias = 0;
    for (const [i, l] of preparados.entries()) {
      const resultado = await comTenant(bancoCarga, carga.tenantId, async (tx) => {
        await tx.execute(sql`set local lock_timeout='10s'`);
        await tx.execute(sql`set local statement_timeout='120s'`);
        // Reservar os dois módulos antes de gravar evita ordem inversa entre os locks do lote.
        for (const modulo of ["integracoes", "pessoas"])
          await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${modulo}:${carga.tenantId}`},0))`);
        const servico = new ServicoCliente360({
          armazem: new ArmazemPessoasPostgres(tx),
          identificacaoPorDocumento: true,
        });
        const origens = new RegistrosPostgres(tx, "integracoes");
        const r = await servico.identificar(carga.tenantId, l.entrada, "importacao:operacional-uisa-autorizada");
        await origens.transacao(carga.tenantId, (t) =>
          t.salvar("uisa_cadastro_operacional_v1", `${carga.empresaId}:${l.entrada.idExterno}`, carga.empresaId, {
            finalidade: "migracao_operacional",
            usoComercialAutorizado: false,
            sistema: "uisa_gt",
            idExterno: l.entrada.idExterno,
            registroId: r.registroId,
            pessoaId: r.pessoaId,
            sha256Original: carga.sha256Original,
            linhaOriginal: l.linha,
            operacional: l.operacional,
            pendencias: l.pendencias,
          }),
        );
        const pessoa = await tx.execute(sql`select documento,status from pessoas.pessoa where id=${r.pessoaId}::uuid`);
        if (pessoa.rows[0]?.documento !== l.entrada.documento || pessoa.rows[0]?.status !== "ativa")
          throw new Error("Documento divergente; registro desfeito.");
        return r;
      });
      pessoas.add(resultado.pessoaId);
      novos += Number(resultado.novoCadastro);
      pendencias += l.pendencias.length;
      progresso?.(i + 1);
    }
    return comTenant(bancoCarga, carga.tenantId, async (tx) => {
      const origens = new RegistrosPostgres(tx, "integracoes");
      const resumo: ResumoCarga = {
        modo,
        cadastros: preparados.length,
        novosCadastros: novos,
        pessoasDistintas: pessoas.size,
        registrosOperacionais: preparados.length,
        pendencias,
        consentimentosCriados: 0,
        contatosInventados: 0,
      };
      const conferido = await tx.execute(sql`select count(*)::int cadastros,
        count(distinct r.pessoa_id)::int pessoas,
        count(*) filter(where p.id is null or p.status<>'ativa' or p.documento is distinct from r.documento)::int divergencias,
        (select count(*)::int from pessoas.consentimento c where c.registro_id in
          (select id from pessoas.registro_fonte where sistema='uisa_gt' and empresa_id=${carga.empresaId}::uuid)) consentimentos
        from pessoas.registro_fonte r left join pessoas.pessoa p on p.id=r.pessoa_id and p.tenant_id=r.tenant_id
        where r.sistema='uisa_gt' and r.empresa_id=${carga.empresaId}::uuid
        and r.id_externo in (${sql.join(
          preparados.map((l) => sql`${l.entrada.idExterno}`),
          sql`, `,
        )})`);
      const cobertura = conferido.rows[0];
      const documentos = new Set(preparados.map((l) => l.entrada.documento));
      if (
        !cobertura ||
        Number(cobertura.cadastros) !== preparados.length ||
        Number(cobertura.pessoas) !== documentos.size ||
        Number(cobertura.divergencias) !== 0 ||
        Number(cobertura.consentimentos) !== 0
      )
        throw new Error("Conferência da carga divergente; interrompa e confira os registros já confirmados.");
      resumo.pessoasDistintas = Number(cobertura.pessoas);
      await origens.transacao(carga.tenantId, (t) =>
        t.salvar("uisa_lote_operacional_v1", carga.sha256Original, carga.empresaId, {
          finalidade: "migracao_operacional",
          sha256Original: carga.sha256Original,
          origem: "https://gestaoterceiros.uisa.com.br/gt/grid_colaborador_geral/index.php",
          colunas: carga.colunas,
          resumo,
          em: new Date().toISOString(),
        }),
      );
      return resumo;
    });
  };
  if (modo === "gravar") return processar(banco);
  // Simulações integrais pertencem à cópia local: o chamador CLI recusa o banco real.
  try {
    await banco.transaction(async (tx) => {
      const resumo = await processar(tx as unknown as Banco);
      throw new Desfazer(resumo);
    });
  } catch (erro) {
    if (erro instanceof Desfazer) return erro.resumo;
    throw erro;
  }
  throw new Error("Simulação sem resultado.");
}
