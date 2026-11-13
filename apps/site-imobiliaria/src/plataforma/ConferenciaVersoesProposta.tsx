import { type FormEvent, useId, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import { AnexosOriginaisComparacao } from "./AnexosOriginaisComparacao";
import "./comparacao-versoes-proposta.css";

type Entrada = Parameters<typeof api.construtora.compras.compararVersoesProposta.query>[0];
type Dados = Awaited<ReturnType<typeof api.construtora.compras.compararVersoesProposta.query>>;
const valor = (v: string | number | null, unidade: string) =>
  v === null
    ? "Não informado"
    : typeof v === "number" && unidade === "centavos"
      ? reais(v)
      : `${v}${unidade === "dias" ? " dias" : ""}`;
export function ConferenciaVersoesProposta({
  conviteId,
  versaoVigente,
  versoes,
  podeEditar,
  podeUsarIa,
  baixar,
}: {
  conviteId: string;
  versaoVigente: number;
  versoes: number[];
  podeEditar: boolean;
  podeUsarIa: boolean;
  baixar: (conviteId: string, anexoId: string) => Promise<void>;
}) {
  const listaId = useId();
  const [dados, setDados] = useState<Dados | null>(null),
    [selecao, setSelecao] = useState<Entrada | null>(null);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [confirmado, setConfirmado] = useState(false);
  async function executar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function comparar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = new FormData(evento.currentTarget);
    const i = { conviteId, anterior: Number(form.get("anterior")), atual: Number(form.get("atual")) };
    setDados(null);
    setSelecao(null);
    setConfirmado(false);
    await executar(async () => {
      const r = await api.construtora.compras.compararVersoesProposta.query(i);
      setDados(r);
      setSelecao(i);
    });
  }
  async function baixarPdf() {
    if (!selecao) return;
    await executar(async () => {
      const pdf = await api.construtora.compras.baixarComparacaoVersoesPdf.query(selecao);
      const bytes = Uint8Array.from(atob(pdf.conteudoBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = pdf.nome;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  async function analisar() {
    if (!selecao) return;
    await executar(async () => {
      await api.construtora.compras.analisarVersoesProposta.mutate(selecao);
      setDados(await api.construtora.compras.compararVersoesProposta.query(selecao));
      setConfirmado(false);
    });
  }
  async function aprovar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!selecao || !dados?.analise || !confirmado) return;
    const justificativa = String(new FormData(evento.currentTarget).get("justificativa") ?? "");
    await executar(async () => {
      await api.construtora.compras.aprovarConferenciaVersoes.mutate({
        ...selecao,
        analiseId: dados.analise!.id,
        justificativa,
        confirmado: true,
      });
      setDados(await api.construtora.compras.compararVersoesProposta.query(selecao));
      setConfirmado(false);
    });
  }
  return (
    <details className="cv-propostas" aria-busy={ocupado}>
      <summary>Comparar duas versões lado a lado</summary>
      {versaoVigente < 2 ? (
        <p>A comparação ficará disponível quando o fornecedor enviar outra versão.</p>
      ) : (
        <>
          <p>
            Escolha duas versões do mesmo fornecedor. Você pode digitar versões de outras páginas do histórico. A
            conferência não altera documentos nem gera pedido.
          </p>
          <form onSubmit={comparar} aria-label="Selecionar versões para comparar">
            <fieldset disabled={ocupado} className="cv-selecao">
              <legend>Versões da proposta</legend>
              <label>
                Versão anterior
                <input
                  name="anterior"
                  type="number"
                  min="1"
                  max={versaoVigente - 1}
                  step="1"
                  defaultValue={versaoVigente - 1}
                  list={listaId}
                  required
                />
              </label>
              <label>
                Versão posterior
                <input
                  name="atual"
                  type="number"
                  min="2"
                  max={versaoVigente}
                  step="1"
                  defaultValue={versaoVigente}
                  list={listaId}
                  required
                />
              </label>
              <datalist id={listaId}>
                {[...new Set([...versoes, versaoVigente])]
                  .sort((a, b) => a - b)
                  .map((v) => (
                    <option key={v} value={v}>
                      Versão {v}
                    </option>
                  ))}
              </datalist>
              <button type="submit" className="ci-btn-principal">
                {ocupado ? "Conferindo…" : "Comparar versões"}
              </button>
            </fieldset>
          </form>
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <>
          <h4>
            Comparação V{dados.anterior.versao} → V{dados.atual.versao}
          </h4>
          <p>
            Versão vigente: {dados.versaoVigente ?? "não informada"}. {dados.alteracoes.length} campos alterados.
            Valores calculados a partir dos registros recebidos.
          </p>
          <button type="button" className="ci-btn-secundario" disabled={ocupado} onClick={() => void baixarPdf()}>
            Baixar comparação em PDF
          </button>
          <table>
            <caption>Condições e itens registrados em cada versão</caption>
            <thead>
              <tr>
                <th scope="col">Informação</th>
                <th scope="col">Versão {dados.anterior.versao}</th>
                <th scope="col">Versão {dados.atual.versao}</th>
              </tr>
            </thead>
            <tbody>
              {dados.campos.map((c) => (
                <tr key={c.codigo} className={c.anterior !== c.atual ? "cv-alterada" : undefined}>
                  <th scope="row">
                    {c.campo}
                    {c.anterior !== c.atual && (
                      <>
                        <br />
                        <span className="cv-selo">Alterado</span>
                      </>
                    )}
                    {dados.analise?.destaques.includes(c.codigo) && (
                      <>
                        <br />
                        <span className="cv-selo">Destaque da IA</span>
                      </>
                    )}
                  </th>
                  <td>{valor(c.anterior, c.unidade)}</td>
                  <td>
                    {valor(c.atual, c.unidade)}
                    {c.delta !== null && c.delta !== 0 && (
                      <small>
                        {c.delta > 0 ? "Aumento" : "Redução"} de {valor(Math.abs(c.delta), c.unidade)}
                      </small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>Anexos por versão</h4>
          <p>
            Adicionado ou retirado indica mudança na lista da proposta. Os arquivos anteriores continuam no histórico. A
            assinatura identifica o arquivo, sem certificar seu conteúdo.
          </p>
          {!dados.anexos.length && <p>Nenhum anexo nas duas versões.</p>}
          {dados.anexos.length > 0 && (
            <AnexosOriginaisComparacao
              key={`${conviteId}:${dados.anterior.versao}:${dados.atual.versao}`}
              conviteId={conviteId}
              versoes={[
                {
                  numero: dados.anterior.versao,
                  anexos: dados.anexos.flatMap((a) => (a.anterior ? [a.anterior] : [])),
                },
                { numero: dados.atual.versao, anexos: dados.anexos.flatMap((a) => (a.atual ? [a.atual] : [])) },
              ]}
              baixar={(id) => void executar(() => baixar(conviteId, id))}
            />
          )}
          {dados.anexos.map((a) => (
            <article key={a.codigo} className="cv-anexo">
              <strong>
                {a.estado === "mantido"
                  ? "Mantido"
                  : a.estado === "adicionado"
                    ? "Adicionado"
                    : a.estado === "retirado"
                      ? "Retirado da versão posterior"
                      : "Conteúdo alterado"}
              </strong>
              {dados.analise?.destaques.includes(a.codigo) && <span className="cv-selo">Destaque da IA</span>}
              <div className="cv-par">
                {[
                  { anexo: a.anterior, versao: dados.anterior.versao },
                  { anexo: a.atual, versao: dados.atual.versao },
                ].map(({ anexo, versao }) => (
                  <div key={versao}>
                    <p>Versão {versao}</p>
                    {anexo ? (
                      <>
                        <button
                          type="button"
                          className="ci-btn-secundario"
                          disabled={ocupado}
                          onClick={() => void executar(() => baixar(conviteId, anexo.id))}
                        >
                          Baixar V{versao}: {anexo.nome}
                        </button>
                        <p className="cv-assinatura">SHA-256: {anexo.hash}</p>
                      </>
                    ) : (
                      <p>Não consta nesta versão</p>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
          <section aria-label="IA e conferência das versões">
            <h4>IA com evidências e conferência da equipe</h4>
            <p>
              A IA destaca mudanças já calculadas. Não valida o conteúdo dos anexos nem autoriza a compra. Para
              interpretar documentos, use a leitura e revisão de anexos da comparação de fornecedores.
            </p>
            {podeEditar && podeUsarIa && (
              <button
                type="button"
                className="ci-btn-principal"
                disabled={ocupado || !dados.iaDisponivel}
                onClick={() => void analisar()}
              >
                Destacar alterações com IA
              </button>
            )}
            {!dados.iaDisponivel && <p>IA indisponível. A comparação dos registros permanece disponível.</p>}
            {dados.analise && (
              <p>
                Modelo: {dados.analise.modeloId} · Provedor: {dados.analise.provedorId} ·{" "}
                {new Date(dados.analise.em).toLocaleString("pt-BR")}. Evidências: versões {dados.anterior.versao} e{" "}
                {dados.atual.versao}, campos e assinaturas exibidos acima.
              </p>
            )}
            {!dados.podeAprovar && (
              <p role="status">
                Consulta histórica: aprovação indisponível porque a versão não é vigente, há correção pendente ou o
                convite foi revogado.
              </p>
            )}
            {dados.aprovacao ? (
              <p role="status">
                Conferência aprovada pela equipe em {new Date(dados.aprovacao.em).toLocaleString("pt-BR")}.
                Justificativa: {dados.aprovacao.justificativa}. A aprovação comercial e a geração do pedido continuam na
                comparação de fornecedores.
              </p>
            ) : (
              podeEditar &&
              dados.analise &&
              dados.podeAprovar && (
                <form onSubmit={aprovar}>
                  <fieldset disabled={ocupado}>
                    <legend>Conferência humana das alterações</legend>
                    <label>
                      Justificativa da conferência
                      <textarea name="justificativa" minLength={10} maxLength={1500} required />
                    </label>
                    <label className="cv-confirmacao">
                      <input
                        type="checkbox"
                        checked={confirmado}
                        onChange={(e) => setConfirmado(e.currentTarget.checked)}
                        required
                      />
                      Conferi as duas versões e seus anexos; esta ação não autoriza compra.
                    </label>
                    <button type="submit" className="ci-btn-principal" disabled={!confirmado || ocupado}>
                      Aprovar conferência das alterações
                    </button>
                  </fieldset>
                </form>
              )
            )}
          </section>
        </>
      )}
    </details>
  );
}
