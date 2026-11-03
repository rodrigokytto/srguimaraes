type Cobranca = { chave?: string; natureza: string; situacao: string; valorCentavos: number; saldoCentavos: number };
/** Projeção do resumo já autorizado; não consulta banco nem atesta recebimento externo. */
export function resumirSaudeLocacao(cobrancas: Cobranca[]) {
  const mensais = cobrancas.filter((c) => c.natureza === "receber" && c.chave?.startsWith("locacao:"));
  return {
    mensalidades: mensais.length,
    liquidadas: mensais.filter((c) => c.situacao === "paga").length,
    parciais: mensais.filter((c) => c.situacao === "parcial").length,
    vencidas: mensais.filter((c) => c.situacao === "vencida").length,
    canceladas: mensais.filter((c) => c.situacao === "cancelada").length,
    saldoInternoCentavos: mensais.filter((c) => c.situacao !== "cancelada").reduce((s, c) => s + c.saldoCentavos, 0),
  };
}
