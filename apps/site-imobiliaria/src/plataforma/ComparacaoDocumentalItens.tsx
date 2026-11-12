import { api } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";

type Estado = Awaited<ReturnType<typeof api.construtora.compras.decisaoRegional.query>>;
export function ComparacaoDocumentalItens({
  estado,
  ocupado,
  pode,
  executar,
}: {
  estado: Estado;
  ocupado: boolean;
  pode: boolean;
  executar: (acao: () => Promise<unknown>, sucesso: string) => Promise<void>;
}) {
  return (
    <section aria-label="Comparação documental por item">
      <h3>Itens, impostos e pagamento com evidências</h3>
      <p>
        Não convertemos unidades nem presumimos equivalência de marcas. Tributos são declarações do fornecedor, sem
        cálculo fiscal automático. Texto de pagamento diferente exige revisão, mesmo quando parecer equivalente.
      </p>
      {(estado.documentos ?? [])
        .filter((d) => d.leitura && !d.leitura.revisaoManual && d.leitura.evidencias.itens?.length)
        .map((d) => (
          <details key={d.anexoId}>
            <summary>
              Associar itens de {d.nome} — {d.fornecedorNome}
            </summary>
            <p>
              Itens com descrição idêntica são associados automaticamente. Confira o original antes de associar
              descrições diferentes. Associar não confirma equivalência nem aprova compra.
            </p>
            {d.leitura!.evidencias.itens!.map((item, indice) => (
              <form
                key={`${d.leitura!.id}:${item.pagina}:${item.trecho}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void executar(
                    () =>
                      api.construtora.compras.vincularItemProposta.mutate({
                        leituraId: d.leitura!.id,
                        itemDocumento: indice,
                        itemSolicitado: Number(f.get("item")),
                      }),
                    "Associação registrada. Confira as diferenças e faça nova análise.",
                  );
                }}
              >
                <p>
                  {item.descricao} · página {item.pagina}
                </p>
                <blockquote>{item.trecho}</blockquote>
                <label>
                  Item solicitado para {item.descricao}
                  <select
                    name="item"
                    required
                    disabled={ocupado || !pode}
                    defaultValue={
                      d.leitura!.vinculosItens?.find((v) => v.itemDocumento === indice)?.itemSolicitado ?? ""
                    }
                  >
                    <option value="">Selecione após conferir</option>
                    {(estado.itensSolicitados ?? []).map((s, n) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: itens imutáveis da solicitação, sem reordenação
                      <option key={`${n}:${s.descricao}`} value={n}>
                        {n + 1}. {s.descricao} · {s.quantidade} {s.unidade}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" disabled={ocupado || !pode}>
                  Confirmar associação do item
                </button>
              </form>
            ))}
          </details>
        ))}
      {(estado.comparacaoDetalhada ?? []).map((c) => (
        <article key={c.conviteId}>
          <h4>{c.fornecedorNome}</h4>
          {c.itens.map((i) => (
            <details key={i.indice}>
              <summary>
                Item {i.indice + 1}: {i.solicitado.descricao} —{" "}
                {i.divergencias.length
                  ? "divergência"
                  : i.pendencias.length
                    ? "conferência pendente"
                    : "campos compatíveis"}
              </summary>
              <p>
                Solicitado: {i.solicitado.quantidade} {i.solicitado.unidade}
              </p>
              <p>
                Oferta: {i.oferta?.quantidade ?? i.solicitado.quantidade} {i.oferta?.unidade ?? i.solicitado.unidade} ·{" "}
                {i.oferta?.marca ?? "marca não informada"} ·{" "}
                {i.oferta ? reais(i.oferta.precoUnitarioCentavos) : "preço não informado"} por unidade.
              </p>
              {i.oferta?.quantidade === undefined && (
                <p>Quantidade baseada na solicitação; não declarada separadamente na proposta anterior.</p>
              )}
              <p>
                Impostos cadastrados:{" "}
                {i.oferta?.tributacao?.situacao === "incluidos"
                  ? "incluídos"
                  : i.oferta?.tributacao?.situacao === "acrescidos"
                    ? "acrescidos"
                    : "não informados"}
                {i.oferta?.tributacao?.valorCentavos !== undefined
                  ? ` · ${reais(i.oferta.tributacao.valorCentavos)}`
                  : ""}
                .
              </p>
              {i.evidencias.map((v) => (
                <div key={`${v.hash}:${v.pagina}:${v.trecho}`}>
                  <p>
                    Documento: {v.arquivo} · página {v.pagina} · {v.quantidade ?? "quantidade não identificada"}{" "}
                    {v.unidade ?? "unidade não identificada"} · {v.marca ?? "marca não identificada"} ·{" "}
                    {v.precoUnitarioCentavos === undefined ? "preço não identificado" : reais(v.precoUnitarioCentavos)}
                  </p>
                  <blockquote>{v.trecho}</blockquote>
                </div>
              ))}
              {i.divergencias.map((v) => (
                <p role="alert" key={v}>
                  {v}
                </p>
              ))}
              {i.pendencias.map((v) => (
                <p key={v}>Pendente: {v}</p>
              ))}
            </details>
          ))}
          <p>Pagamento cadastrado: {c.pagamento.cadastrado}</p>
          {c.pagamento.evidencias.map((p) => (
            <div key={`${p.hash}:${p.pagina}`}>
              <p>
                {p.arquivo} · página {p.pagina}
              </p>
              <blockquote>{p.trecho}</blockquote>
            </div>
          ))}
          {c.divergencias.map((v) => (
            <p role="alert" key={v}>
              {v}
            </p>
          ))}
          {c.pendencias.map((v) => (
            <p key={v}>Pendente: {v}</p>
          ))}
        </article>
      ))}
    </section>
  );
}
