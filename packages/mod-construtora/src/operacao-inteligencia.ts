/** Apenas totais operacionais da empresa autorizada; nenhum cliente, fornecedor ou documento individual. */
export function resumirOperacao(
  obras: { id: string }[],
  orcamentos: { obraId: string; versao: number; status: string; custoDiretoCentavos: number }[],
  compras: { obraId: string; status: string; valorCentavos: number; documento: unknown }[],
  medicoes: { obraId: string; status: string; valorCentavos: number }[],
) {
  return obras.map((o) => {
    const orcamento = orcamentos
      .filter((x) => x.obraId === o.id && x.status === "aprovado")
      .sort((a, b) => b.versao - a.versao)[0];
    const recebidas = compras.filter((x) => x.obraId === o.id && x.status === "recebido");
    const recebidoDocumentadoCentavos = recebidas.filter((x) => !!x.documento).reduce((s, x) => s + x.valorCentavos, 0);
    return {
      obraId: o.id,
      orcamentoCentavos: orcamento?.custoDiretoCentavos ?? null,
      recebidoDocumentadoCentavos,
      recebimentosSemDocumento: recebidas.filter((x) => !x.documento).length,
      pedidosCentavos: compras
        .filter((x) => x.obraId === o.id && x.status === "pedido")
        .reduce((s, x) => s + x.valorCentavos, 0),
      medidoAprovadoCentavos: medicoes
        .filter((x) => x.obraId === o.id && (x.status === "aprovada" || x.status === "paga"))
        .reduce((s, x) => s + x.valorCentavos, 0),
      consumoOrcamentoPct:
        orcamento && orcamento.custoDiretoCentavos > 0
          ? Math.round((recebidoDocumentadoCentavos / orcamento.custoDiretoCentavos) * 1000) / 10
          : null,
    };
  });
}
