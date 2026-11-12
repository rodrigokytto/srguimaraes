import { type FormEvent, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import { ComparacaoDocumentalItens } from "./ComparacaoDocumentalItens";

type Estado = Awaited<ReturnType<typeof api.construtora.compras.decisaoRegional.query>>;
export function DecisaoPropostasRegionais({ solicitacaoId }: { solicitacaoId: string }) {
  const ambiente = useAmbiente();
  const pode = temPermissao(ambiente, "construtora.orcar");
  const podeIa = pode && temPermissao(ambiente, "ia.usar");
  const [estado, setEstado] = useState<Estado | null>(null),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [mensagem, setMensagem] = useState(""),
    [selecionado, setSelecionado] = useState("");
  async function carregar() {
    const r = await api.construtora.compras.decisaoRegional.query({ solicitacaoId });
    setEstado(r);
    return r;
  }
  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await acao();
      const r = await carregar();
      const a = r.analises.find((x) => x.assinatura === r.assinaturaAtual);
      setSelecionado(a?.recomendadoId ?? "");
      setMensagem(sucesso);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const analise = estado?.analises.find((a) => a.assinatura === estado.assinaturaAtual);
  const aprovacoes = estado?.aprovacoes.filter((a) => a.assinatura === estado.assinaturaAtual) ?? [];
  async function analisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    await executar(
      () =>
        api.construtora.compras.analisarComparacaoRegional.mutate({
          solicitacaoId,
          pesos: { custo: Number(f.get("custo")), prazo: Number(f.get("prazo")), anexos: Number(f.get("anexos")) },
        }),
      "Recomendação validada. A decisão continua com a equipe.",
    );
  }
  async function aprovar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!analise) return;
    const f = new FormData(evento.currentTarget);
    await executar(
      () =>
        api.construtora.compras.aprovarComparacaoRegional.mutate({
          analiseId: analise.id,
          conviteId: selecionado,
          justificativa: String(f.get("justificativa")),
          documentosConferidos: true,
          equivalenciaConfirmada: true,
          freteConfirmado: true,
        }),
      "Aprovação registrada. Gere o pedido interno somente após conferir os dados.",
    );
  }
  return (
    <details className="ci-comparacao">
      <summary>Recomendação com IA e aprovação da equipe</summary>
      <p>
        A IA lê PDFs e imagens anexados, compara itens, quantidades, marcas, impostos, pagamento, total, frete e prazo
        com o cadastro e usa as evidências na recomendação. Consulte os documentos abaixo e solicite a leitura de cada
        anexo. A equipe deve conferir as transcrições, a equivalência técnica e o custo final antes de aprovar. Nenhuma
        compra é enviada automaticamente.
      </p>
      <button type="button" disabled={ocupado} onClick={() => void executar(async () => {}, "Situação atualizada.")}>
        Consultar análise e pedidos
      </button>
      {erro && <p role="alert">{erro}</p>}
      <p role="status">{ocupado ? "Processando…" : mensagem}</p>
      {estado && !estado.iaDisponivel && <p>Modelo indisponível. A comparação manual permanece disponível.</p>}
      {!estado && <p>Use “Consultar análise e pedidos” para carregar anexos, leituras e divergências.</p>}
      {estado && (
        <section aria-label="Evidências dos anexos">
          <h3>Leitura documental e divergências</h3>
          <p>
            As páginas e os trechos são transcritos pela IA e precisam ser conferidos no arquivo original. Ausência de
            divergência detectada não certifica o documento.
          </p>
          {estado.leituraDisponivel === false && (
            <p>
              Leitor privado indisponível. Mantenha a conferência manual e não considere o documento validado pela IA.
            </p>
          )}
          {(estado.documentos ?? []).length === 0 && <p>Nenhum anexo recebido nesta solicitação.</p>}
          {(estado.documentos ?? []).map((d) => (
            <article key={`${d.conviteId}:${d.anexoId}`}>
              <h4>
                {d.fornecedorNome} — {d.nome}
              </h4>
              {podeIa && (!d.leitura || (d.leitura.politica ?? 1) < 2) && (
                <button
                  type="button"
                  disabled={ocupado || !estado.leituraDisponivel}
                  onClick={() =>
                    void executar(
                      () =>
                        api.construtora.compras.lerAnexoProposta.mutate({ conviteId: d.conviteId, anexoId: d.anexoId }),
                      "Leitura registrada. Confira as evidências e faça nova análise das propostas.",
                    )
                  }
                >
                  {d.leitura ? "Atualizar leitura de" : "Ler"} {d.nome} com IA
                </button>
              )}
              {!d.leitura && <p>Não lido pela IA. Não há evidência documental confirmada.</p>}
              {d.leitura && (
                <>
                  <p>
                    Modelo {d.leitura.modeloId} · Leitura em {new Date(d.leitura.lidaEm).toLocaleString("pt-BR")} ·
                    Arquivo vinculado por hash.
                  </p>
                  {d.leitura.evidencias.campos.length === 0 && (
                    <p>
                      Nenhum valor utilizável foi identificado. Confira legibilidade, moeda e conteúdo; solicite um
                      documento claro ao fornecedor.
                    </p>
                  )}
                  {d.leitura.revisaoManual && (
                    <p>
                      <strong>Leitura retirada da recomendação automática pela equipe.</strong> Motivo:{" "}
                      {d.leitura.revisaoManual.justificativa}. O arquivo e a extração permanecem no histórico; a
                      conferência passa a ser manual.
                    </p>
                  )}
                  {pode && !d.leitura.revisaoManual && (
                    <details>
                      <summary>Corrigir leitura incorreta ou documento substituído</summary>
                      <p>
                        Não altera o cadastro nem apaga o arquivo. Retira esta extração do ranking e exige conferência
                        manual, com justificativa registrada.
                      </p>
                      <form
                        onSubmit={(evento) => {
                          evento.preventDefault();
                          const f = new FormData(evento.currentTarget);
                          void executar(
                            () =>
                              api.construtora.compras.revisarLeituraProposta.mutate({
                                leituraId: d.leitura!.id,
                                justificativa: String(f.get("motivo")),
                              }),
                            "Extração encaminhada à conferência manual. Faça nova análise antes de aprovar.",
                          );
                        }}
                      >
                        <label>
                          Justificativa da revisão de {d.nome}
                          <textarea name="motivo" minLength={20} maxLength={1500} required disabled={ocupado} />
                        </label>
                        <button type="submit" disabled={ocupado}>
                          Retirar esta leitura da recomendação
                        </button>
                      </form>
                    </details>
                  )}
                  <ul>
                    {d.leitura.evidencias.campos.map((c) => (
                      <li key={`${c.campo}:${c.pagina}:${c.trecho}`}>
                        <strong>
                          {c.campo === "total" ? "Total" : c.campo === "frete" ? "Frete" : "Prazo"}:{" "}
                          {c.campo === "prazo" ? `${c.valor} dias` : reais(c.valor)}
                        </strong>{" "}
                        · página {c.pagina}
                        <blockquote>{c.trecho}</blockquote>
                        {c.campo === "prazo" && (
                          <span>
                            Tipo:{" "}
                            {c.tipoDias === "uteis"
                              ? "dias úteis"
                              : c.tipoDias === "corridos"
                                ? "dias corridos"
                                : "não informado"}{" "}
                            · Referência:{" "}
                            {c.referencia === "aprovacao"
                              ? "após aprovação"
                              : c.referencia === "pagamento"
                                ? "após pagamento"
                                : "não confirmada"}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {d.confronto?.divergencias.map((v) => (
                    <p role="alert" key={`${v.campo}:${v.pagina}:${v.trecho}`}>
                      <strong>Divergência de {v.campo}</strong>: cadastro{" "}
                      {v.campo === "prazo" ? `${v.cadastrado} dias corridos após aprovação` : reais(v.cadastrado)} ·
                      documento {v.campo === "prazo" ? `${v.extraido} dias` : reais(v.extraido)}. {v.motivo}. Página{" "}
                      {v.pagina}. Corrija com o fornecedor antes de recomendar ou aprovar.
                    </p>
                  ))}
                  {d.confronto?.pendencias.map((p) => (
                    <p key={p}>Conferência pendente: {p}.</p>
                  ))}
                  {d.confronto && d.confronto.divergencias.length === 0 && (
                    <p>Nenhuma divergência detectada nos campos extraídos. Isso não substitui a conferência humana.</p>
                  )}
                </>
              )}
            </article>
          ))}
        </section>
      )}
      {estado && <ComparacaoDocumentalItens estado={estado} ocupado={ocupado} pode={pode} executar={executar} />}
      {podeIa && (
        <form onSubmit={analisar}>
          <fieldset disabled={ocupado || estado?.iaDisponivel === false}>
            <legend>Critérios da recomendação — pesos devem somar 100</legend>
            <div className="ci-grid-campos">
              <label className="ci-campo">
                Peso do custo total (%)
                <input name="custo" type="number" min="1" max="100" defaultValue="60" required />
              </label>
              <label className="ci-campo">
                Peso do prazo (%)
                <input name="prazo" type="number" min="0" max="100" defaultValue="25" required />
              </label>
              <label className="ci-campo">
                Peso da evidência documental (%)
                <input name="anexos" type="number" min="0" max="100" defaultValue="15" required />
              </label>
            </div>
            <p>
              Menor custo e prazo recebem maior nota proporcional. A pontuação documental exige anexos lidos, itens
              associados e condições identificadas sem divergência. Quantidades, marcas, impostos e pagamento ausentes
              permanecem pendentes. Propostas com divergências detectadas não são recomendadas.
            </p>
            <button type="submit">Analisar propostas com IA</button>
          </fieldset>
        </form>
      )}
      {estado && !analise && estado.analises.length > 0 && (
        <p>As propostas, anexos ou a data mudaram. Faça nova análise antes de aprovar.</p>
      )}
      {analise && (
        <section aria-label="Recomendação validada da IA">
          <h3>
            Recomendada para conferência:{" "}
            {analise.linhas.find((l) => l.conviteId === analise.recomendadoId)?.fornecedorNome}
          </h3>
          <p>
            Modelo: {analise.modeloId} · Provedor: {analise.provedorId} · Tempo: {(analise.duracaoMs / 1000).toFixed(1)}{" "}
            s · Custo registrado: {analise.custoCentavos === null ? "não informado" : reais(analise.custoCentavos)}
          </p>
          <p>
            Critérios: custo {analise.pesos.custo}%, prazo {analise.pesos.prazo}%, evidência documental{" "}
            {analise.pesos.anexos}%. A recomendação segue a maior nota calculada e foi conferida contra a resposta do
            modelo.
          </p>
          {analise.linhas.filter((l) => l.elegivel).length === 1 && (
            <p>Apenas uma proposta elegível: não há concorrência suficiente para afirmar economia.</p>
          )}
          <ul>
            {analise.linhas.map((l) => (
              <li key={l.conviteId}>
                <strong>{l.fornecedorNome}</strong>:{" "}
                {l.elegivel ? `${l.nota.toFixed(2)} pontos` : `Não elegível — ${l.pendencias.join(", ")}`} ·{" "}
                {l.totalCentavos === null ? "Valor ausente" : reais(l.totalCentavos)} ·{" "}
                {l.prazoDias === null ? "Prazo ausente" : `${l.prazoDias} dias`} · {l.anexos} anexos
                {l.alertasDocumentais?.length > 0 && <p>Conferência pendente: {l.alertasDocumentais.join("; ")}.</p>}
              </li>
            ))}
          </ul>
          {pode && estado?.pedidos.length === 0 && (
            <form key={`${analise.id}:${selecionado}`} onSubmit={aprovar}>
              <fieldset disabled={ocupado}>
                <legend>Aprovação da equipe</legend>
                <label className="ci-campo">
                  Proposta escolhida
                  <select value={selecionado} onChange={(e) => setSelecionado(e.target.value)} required>
                    <option value="">Selecione</option>
                    {analise.linhas
                      .filter((l) => l.elegivel)
                      .map((l) => (
                        <option value={l.conviteId} key={l.conviteId}>
                          {l.fornecedorNome}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="ci-campo">
                  Justificativa da decisão
                  <textarea name="justificativa" minLength={10} maxLength={1500} required />
                </label>
                <label>
                  <input type="checkbox" required /> Baixei e conferi os anexos atuais desta proposta.
                </label>
                <br />
                <label>
                  <input type="checkbox" required /> Confirmei quantidades, unidades, marcas e equivalência dos itens.
                </label>
                <br />
                <label>
                  <input type="checkbox" required /> Confirmei impostos, condições de pagamento, frete, descarga,
                  adicionais e custo final, inclusive no FOB.
                </label>
                <br />
                <button type="submit">Registrar aprovação da equipe</button>
              </fieldset>
            </form>
          )}
        </section>
      )}
      {aprovacoes.map((a) => (
        <section key={a.id}>
          <p>
            Aprovação registrada por {a.autor} em {new Date(a.aprovadaEm).toLocaleString("pt-BR")}. Justificativa:{" "}
            {a.justificativa}
          </p>
          {pode && estado?.pedidos.length === 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                void executar(
                  () => api.construtora.compras.gerarPedidoRegional.mutate({ aprovacaoId: a.id, confirmado: true }),
                  "Pedido interno gerado. Nenhum envio, pagamento ou faturamento foi realizado.",
                )
              }
            >
              Gerar pedido interno aprovado
            </button>
          )}
        </section>
      ))}
      {estado?.pedidos.map((p) => (
        <section key={p.id} aria-label="Pedido interno aprovado">
          <h3>Pedido interno {p.id.slice(0, 12)}</h3>
          <p>
            {p.fornecedorNome} · {reais(p.totalCentavos)} · {p.proposta.prazoDias} dias · Frete{" "}
            {reais(p.proposta.freteCentavos)} ({p.proposta.tipoFrete})
          </p>
          <p>
            Proposta versão {p.proposta.versao} · {p.anexos.length} anexos vinculados. Aprovado e gerado pela equipe.
            Sem envio ao fornecedor, pagamento ou NF automática.
          </p>
        </section>
      ))}
    </details>
  );
}
