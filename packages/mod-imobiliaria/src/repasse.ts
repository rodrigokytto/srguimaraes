/** Prévia determinística: não cria pagamento nem calcula tributos. Valores em centavos. */
export function calcularRepasse(entrada: {
  recebimentosConfirmadosCentavos: number;
  baseAdministracaoCentavos: number;
  taxaAdministracaoPontosBase: number;
  despesasAutorizadasCentavos: number;
  proprietarios: { id: string; participacaoPontosBase: number }[];
}) {
  const inteiro = (v: number) => Number.isSafeInteger(v) && v >= 0;
  const {
    recebimentosConfirmadosCentavos: recebido,
    baseAdministracaoCentavos: base,
    taxaAdministracaoPontosBase: taxa,
    despesasAutorizadasCentavos: despesas,
    proprietarios,
  } = entrada;
  if (![recebido, base, taxa, despesas].every(inteiro) || taxa > 10000 || base > recebido)
    throw new Error("Valores inválidos ou base superior ao recebimento confirmado.");
  if (
    !proprietarios.length ||
    new Set(proprietarios.map((p) => p.id)).size !== proprietarios.length ||
    proprietarios.some((p) => !p.id.trim() || !inteiro(p.participacaoPontosBase) || p.participacaoPontosBase > 10000) ||
    proprietarios.reduce((s, p) => s + BigInt(p.participacaoPontosBase), 0n) !== 10000n
  )
    throw new Error("Informe proprietários únicos com participações totalizando 100%.");
  const administracao = Number((BigInt(base) * BigInt(taxa) + 5000n) / 10000n);
  const saldo = BigInt(recebido) - BigInt(administracao) - BigInt(despesas);
  if (saldo < 0n) throw new Error("Deduções superiores ao recebimento: repasse bloqueado.");
  const partes = proprietarios.map((p, ordem) => {
    const produto = saldo * BigInt(p.participacaoPontosBase);
    return { id: p.id, ordem, valor: produto / 10000n, resto: produto % 10000n };
  });
  let restantes = saldo - partes.reduce((s, p) => s + p.valor, 0n);
  for (const p of [...partes].sort((a, b) => (a.resto === b.resto ? a.ordem - b.ordem : a.resto > b.resto ? -1 : 1))) {
    if (restantes === 0n) break;
    p.valor += 1n;
    restantes -= 1n;
  }
  return {
    recebidoCentavos: recebido,
    administracaoCentavos: administracao,
    despesasCentavos: despesas,
    liquidoCentavos: Number(saldo),
    proprietarios: partes.map((p) => ({ id: p.id, valorCentavos: Number(p.valor) })),
  };
}
