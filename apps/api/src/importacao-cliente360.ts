/**
 * Carga em lote no Cliente 360: um cadastro por linha (JSONL), no contrato `entradaRegistro`.
 *
 * Cada linha passa por `ServicoCliente360.identificar`, o mesmo caminho dos leads do site: grava o
 * `registro_fonte`, as identidades, vínculos e consentimentos e unifica na mesma transação. Gravar direto
 * em `pessoas.registro_fonte` deixaria cadastros sem pessoa, sem consentimento e fora da unificação.
 *
 * Nada de dado pessoal sai daqui: o resumo traz só contagens, motivos e números de linha.
 */
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { type Banco, comTenant } from "@plataforma/db";
import { ArmazemPessoasPostgres, entradaRegistro, ServicoCliente360 } from "@plataforma/mod-pessoas";

/** Números de linha guardados por motivo de rejeição (o restante entra só na contagem). */
const LINHAS_POR_MOTIVO = 20;

export type LeituraLinha =
  | { ok: true; entrada: ReturnType<typeof entradaRegistro.parse> }
  | { ok: false; motivo: string };

export interface ResumoImportacao {
  linhas: number;
  gravados: number;
  novosCadastros: number;
  atualizados: number;
  julgamentos: number;
  /** Pessoas distintas devolvidas pela unificação durante o lote (antes de fusões posteriores). */
  pessoasRetornadas: number;
  eventos: Record<string, number>;
  rejeitados: Record<string, { quantidade: number; linhas: number[] }>;
  porSistema: Record<string, { lidos: number; gravados: number; rejeitados: number }>;
}

/**
 * Lê um arquivo JSONL linha a linha. O iterador é criado na hora: assim o readline guarda as linhas até
 * serem consumidas. Sem isso, um arquivo lido por inteiro enquanto a transação da simulação abre perdia
 * as linhas e o laço esperava para sempre (sessão parada em "idle in transaction").
 */
export function lerArquivoJsonl(caminho: string): AsyncIterable<string> {
  const leitor = createInterface({ input: createReadStream(caminho, "utf8"), crlfDelay: Number.POSITIVE_INFINITY });
  const iterador = leitor[Symbol.asyncIterator]();
  return { [Symbol.asyncIterator]: () => iterador };
}

/** Valida uma linha do arquivo. O motivo nunca repete valores da linha, só o caminho do campo. */
export function lerLinhaImportacao(texto: string): LeituraLinha {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: "json_invalido" };
  }
  const r = entradaRegistro.safeParse(bruto);
  if (r.success) {
    if (!/\p{L}/u.test(r.data.nome)) return { ok: false, motivo: "nome_sem_identificacao" };
    return { ok: true, entrada: r.data };
  }
  const problema = r.error.issues[0];
  const caminho = problema?.path.length ? problema.path.join(".") : (problema?.code ?? "desconhecido");
  const chaves = problema && "keys" in problema && Array.isArray(problema.keys) ? problema.keys.join(",") : "";
  return { ok: false, motivo: `campo_invalido:${chaves || caminho}` };
}

function sistemaDaLinha(texto: string): string {
  try {
    const v = JSON.parse(texto) as { sistema?: unknown };
    return typeof v.sistema === "string" && v.sistema.trim() ? v.sistema.trim().slice(0, 40) : "(sem sistema)";
  } catch {
    return "(sem sistema)";
  }
}

/** Regras do Cliente 360 que recusam um cadastro sem ser falha de infraestrutura. */
function motivoDeRegra(erro: unknown): string | null {
  if (!(erro instanceof Error)) return null;
  if (erro.name === "ErroDadoSaude" || erro.name === "ErroCliente360") return `regra:${erro.name}`;
  return null;
}

export async function importarLote(
  servico: ServicoCliente360,
  tenantId: string,
  linhas: Iterable<string> | AsyncIterable<string>,
  autor: string,
  aoProgredir?: (resumo: ResumoImportacao) => void,
): Promise<ResumoImportacao> {
  const resumo: ResumoImportacao = {
    linhas: 0,
    gravados: 0,
    novosCadastros: 0,
    atualizados: 0,
    julgamentos: 0,
    pessoasRetornadas: 0,
    eventos: {},
    rejeitados: {},
    porSistema: {},
  };
  const pessoas = new Set<string>();
  let numero = 0;

  const rejeitar = (motivo: string, sistema: string) => {
    const r = resumo.rejeitados[motivo] ?? { quantidade: 0, linhas: [] };
    resumo.rejeitados[motivo] = r;
    r.quantidade++;
    if (r.linhas.length < LINHAS_POR_MOTIVO) r.linhas.push(numero);
    resumo.porSistema[sistema]!.rejeitados++;
  };

  for await (const texto of linhas) {
    numero++;
    if (!texto.trim()) continue;
    resumo.linhas++;
    const sistema = sistemaDaLinha(texto);
    resumo.porSistema[sistema] ??= { lidos: 0, gravados: 0, rejeitados: 0 };
    resumo.porSistema[sistema].lidos++;

    const lida = lerLinhaImportacao(texto);
    if (!lida.ok) {
      rejeitar(lida.motivo, sistema);
      continue;
    }
    try {
      const r = await servico.identificar(tenantId, lida.entrada, autor);
      resumo.gravados++;
      resumo.porSistema[sistema].gravados++;
      if (r.novoCadastro) resumo.novosCadastros++;
      else resumo.atualizados++;
      resumo.julgamentos += r.julgamentos;
      pessoas.add(r.pessoaId);
      for (const e of r.eventos) resumo.eventos[e.tipo] = (resumo.eventos[e.tipo] ?? 0) + 1;
    } catch (erro) {
      const motivo = motivoDeRegra(erro);
      // Falha de banco ou de código interrompe o lote: reimportar é seguro (idempotente).
      if (!motivo) throw erro;
      rejeitar(motivo, sistema);
    }
    resumo.pessoasRetornadas = pessoas.size;
    if (aoProgredir && resumo.linhas % 500 === 0) aoProgredir(resumo);
  }
  resumo.pessoasRetornadas = pessoas.size;
  return resumo;
}

export type ModoImportacao = "simular" | "gravar";

interface SituacaoFinal {
  pessoasPorStatus: Record<string, number>;
  julgamentosPorDecisao: Record<string, number>;
  cadastrosPorSistema: Record<string, number>;
}

export interface ResultadoImportacao {
  modo: ModoImportacao;
  tenantId: string;
  resumo: ResumoImportacao;
  /** Retrato do Cliente 360 do tenant ao fim da carga (na simulação, antes de desfazer). */
  situacaoFinal: SituacaoFinal;
}

/** Sinal interno para desfazer a transação da simulação depois de medir o resultado. */
class DesfazerSimulacao extends Error {
  readonly resultado: ResultadoImportacao;
  constructor(resultado: ResultadoImportacao) {
    super("Simulação desfeita.");
    this.resultado = resultado;
  }
}

async function contar(banco: Banco, tenantId: string): Promise<SituacaoFinal> {
  return comTenant(banco, tenantId, async (tx) => {
    const agrupar = async (consulta: string) => {
      const r = (await tx.execute(consulta)) as unknown as { rows: { chave: string | null; total: number | string }[] };
      return Object.fromEntries(r.rows.map((l) => [l.chave ?? "(vazio)", Number(l.total)]));
    };
    return {
      pessoasPorStatus: await agrupar(
        "select status as chave, count(*) as total from pessoas.pessoa group by status order by status",
      ),
      julgamentosPorDecisao: await agrupar(
        "select decisao as chave, count(*) as total from pessoas.julgamento_par group by decisao order by decisao",
      ),
      cadastrosPorSistema: await agrupar(
        "select sistema as chave, count(*) as total from pessoas.registro_fonte group by sistema order by sistema",
      ),
    };
  });
}

/**
 * Roda a carga. Em "simular", tudo acontece numa única transação que é desfeita no fim, depois de medir
 * o resultado: a unificação é a real, mas nada fica gravado. Em "gravar", cada cadastro confirma na sua
 * própria transação (a mesma do `identificar`), então uma interrupção pode ser retomada reimportando.
 */
export async function executarImportacao(opcoes: {
  banco: Banco;
  tenantId: string;
  linhas: Iterable<string> | AsyncIterable<string>;
  modo: ModoImportacao;
  autor: string;
  aoProgredir?: (resumo: ResumoImportacao) => void;
}): Promise<ResultadoImportacao> {
  const { banco, tenantId, linhas, modo, autor, aoProgredir } = opcoes;
  if (modo === "gravar") {
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(banco) });
    const resumo = await importarLote(servico, tenantId, linhas, autor, aoProgredir);
    return { modo, tenantId, resumo, situacaoFinal: await contar(banco, tenantId) };
  }
  try {
    await banco.transaction(async (tx) => {
      const externo = tx as unknown as Banco;
      const servico = new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(externo) });
      const resumo = await importarLote(servico, tenantId, linhas, autor, aoProgredir);
      throw new DesfazerSimulacao({ modo, tenantId, resumo, situacaoFinal: await contar(externo, tenantId) });
    });
  } catch (erro) {
    if (erro instanceof DesfazerSimulacao) return erro.resultado;
    throw erro;
  }
  throw new Error("A simulação terminou sem resultado.");
}
