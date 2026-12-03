/**
 * Resumo de erro interno para o log, sem dado pessoal.
 *
 * A mensagem do erro fica de fora: mensagens do Postgres e de validação podem trazer valores
 * (nome, telefone, CPF). Vão só o tipo do erro, o código (SQLSTATE do Postgres, por exemplo) e
 * as primeiras linhas da pilha, que têm arquivo e linha do código, nunca dados.
 */
export interface ResumoErro {
  tipo: string;
  codigoCausa?: string;
  pilha: string[];
}

function codigoDe(erro: unknown): string | undefined {
  const codigo = (erro as { code?: unknown } | null)?.code;
  return typeof codigo === "string" && /^[A-Za-z0-9_]{1,40}$/.test(codigo) ? codigo : undefined;
}

export function resumirErroInterno(erro: unknown, linhas = 6): ResumoErro {
  // O tRPC embrulha o erro original em `cause`; o que interessa é a causa mais funda.
  let atual: unknown = erro;
  for (let i = 0; i < 5; i++) {
    const causa = (atual as { cause?: unknown } | null)?.cause;
    if (!causa || causa === atual) break;
    atual = causa;
  }
  const tipo = atual instanceof Error ? atual.name : typeof atual;
  const pilha =
    atual instanceof Error && typeof atual.stack === "string"
      ? atual.stack
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l.startsWith("at "))
          .slice(0, linhas)
      : [];
  const codigoCausa = codigoDe(atual);
  return codigoCausa ? { tipo, codigoCausa, pilha } : { tipo, pilha };
}
