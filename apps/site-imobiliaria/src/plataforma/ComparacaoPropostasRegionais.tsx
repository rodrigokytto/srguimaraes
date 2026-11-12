import type { ReactNode } from "react";
import type { api } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import "./comparacao-propostas-regionais.css";

type Dados = Awaited<ReturnType<typeof api.construtora.compras.solicitacoesRegionais.query>>;
export type ConviteComparacao = Dados["convites"][number];
type Props = {
  solicitacaoId: string;
  itens: Dados["solicitacoes"][number]["itens"];
  convites: ConviteComparacao[];
  ocupado: boolean;
  baixar: (conviteId: string, anexoId: string) => Promise<void>;
  hoje?: string;
};
const data = (valor: string) => valor.split("-").reverse().join("/");

export function ComparacaoPropostasRegionais({
  solicitacaoId,
  itens,
  convites,
  ocupado,
  baixar,
  hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date()),
}: Props) {
  const participantes = convites.filter((c) => c.solicitacaoId === solicitacaoId);
  const recebidas = participantes.filter((c) => c.proposta).length;
  if (!participantes.length) return null;
  const linhas: { nome: string; valor: (c: ConviteComparacao) => ReactNode }[] = [
    {
      nome: "Situação",
      valor: (c) => (
        <>
          <p>{c.proposta ? "Proposta recebida — conferir condições" : "Aguardando proposta"}</p>
          {c.estado === "revogado" && <p>Acesso revogado — histórico preservado</p>}
          {c.proposta && c.proposta.validadeAte < hoje && <p>Proposta vencida — solicitar atualização</p>}
        </>
      ),
    },
    {
      nome: "Total informado",
      valor: (c) => (c.proposta ? <strong>{reais(c.proposta.totalCentavos)}</strong> : "Não informado"),
    },
    ...itens.map((item, indice) => ({
      nome: `${item.descricao} · ${item.quantidade} ${item.unidade}`,
      valor: (c: ConviteComparacao) => {
        const oferta = c.proposta?.itens[indice];
        return oferta ? (
          <>
            {reais(oferta.precoUnitarioCentavos)} / {oferta.unidade ?? item.unidade}
            <p>
              Quantidade: {oferta.quantidade ?? item.quantidade} {oferta.unidade ?? item.unidade}
              {oferta.quantidade === undefined ? " (base solicitada; proposta anterior)" : ""}
            </p>
            <p>
              Impostos:{" "}
              {oferta.tributacao?.situacao === "incluidos"
                ? "incluídos"
                : oferta.tributacao?.situacao === "acrescidos"
                  ? "acrescidos ao total"
                  : "não informados"}
              {oferta.tributacao?.valorCentavos !== undefined ? ` · ${reais(oferta.tributacao.valorCentavos)}` : ""}
            </p>
            <p>{oferta.marca}</p>
          </>
        ) : (
          "Não informado"
        );
      },
    })),
    {
      nome: "Frete",
      valor: (c) =>
        c.proposta ? (
          <>
            {reais(c.proposta.freteCentavos)} ({c.proposta.tipoFrete})
            {c.proposta.tipoFrete === "FOB" && <p>Comprador organiza — conferir transporte e custo final.</p>}
          </>
        ) : (
          "Não informado"
        ),
    },
    { nome: "Descarga", valor: (c) => (c.proposta ? reais(c.proposta.descargaCentavos) : "Não informado") },
    {
      nome: "Adicionais não inclusos",
      valor: (c) => (c.proposta ? reais(c.proposta.adicionaisCentavos) : "Não informado"),
    },
    { nome: "Desconto", valor: (c) => (c.proposta ? reais(c.proposta.descontoCentavos) : "Não informado") },
    {
      nome: "Prazo após aprovação",
      valor: (c) => (c.proposta ? `${c.proposta.prazoDias} dias corridos` : "Não informado"),
    },
    { nome: "Validade", valor: (c) => (c.proposta ? data(c.proposta.validadeAte) : "Não informado") },
    { nome: "Pagamento", valor: (c) => c.proposta?.pagamento ?? "Não informado" },
    { nome: "Observações, garantia e restrições", valor: (c) => c.proposta?.observacoes || "Não informado" },
    {
      nome: "Versão e recebimento",
      valor: (c) =>
        c.proposta
          ? `Versão ${c.proposta.versao} · ${new Date(c.proposta.recebidaEm).toLocaleString("pt-BR")}`
          : "Não informado",
    },
    {
      nome: "Documentos recebidos",
      valor: (c) =>
        c.anexos.length ? (
          <ul>
            {c.anexos.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void baixar(c.id, a.id)}
                  aria-label={`Baixar ${a.nome} — ${c.fornecedorNome}`}
                >
                  Baixar {a.nome}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          "Nenhum anexo recebido"
        ),
    },
  ];
  return (
    <details className="ci-comparacao">
      <summary>
        Comparar propostas · {recebidas} recebidas de {participantes.length} fornecedores convidados
      </summary>
      <p>
        Compare especificações e condições antes de decidir. O total informado soma itens, impostos declarados como
        acrescidos, frete, descarga e adicionais, descontando o desconto. Não confirma estoque, equivalência técnica nem
        aprovação de compra.
      </p>
      {recebidas === 1 && <p>Apenas uma proposta recebida; ainda não há concorrência de preços nesta solicitação.</p>}
      {recebidas === 0 && <p>Aguardando propostas para comparar valores e condições.</p>}
      <p id={`comparacao-ajuda-${solicitacaoId}`}>
        No celular, deslize a tabela. Pelo teclado, use Tab para entrar e as setas para deslocar. Os documentos podem
        ser baixados abaixo.
      </p>
      <section
        className="ci-comparacao-rolagem"
        aria-label="Comparação de propostas desta solicitação"
        aria-describedby={`comparacao-ajuda-${solicitacaoId}`}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa receber foco para deslocamento por teclado
        tabIndex={0}
      >
        <table>
          <caption>Valores declarados pelos fornecedores da mesma solicitação</caption>
          <thead>
            <tr>
              <th scope="col">Critério</th>
              {participantes.map((c) => (
                <th scope="col" key={c.id}>
                  {c.fornecedorNome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, indice) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: critérios e itens imutáveis da solicitação
              <tr key={`${indice}-${linha.nome}`}>
                <th scope="row">{linha.nome}</th>
                {participantes.map((c) => (
                  <td key={c.id}>{linha.valor(c)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </details>
  );
}
