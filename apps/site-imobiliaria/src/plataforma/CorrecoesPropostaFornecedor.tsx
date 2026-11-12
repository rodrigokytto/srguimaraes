import { type FormEvent, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";

type Convite = Awaited<ReturnType<typeof api.construtora.compras.solicitacoesRegionais.query>>["convites"][number];
type Historico = Awaited<ReturnType<typeof api.construtora.compras.historicoPropostaFornecedor.query>>;
export function CorrecoesPropostaFornecedor({
  convite,
  podeEditar,
  atualizar,
  baixar,
}: {
  convite: Convite;
  podeEditar: boolean;
  atualizar: () => Promise<void>;
  baixar: (conviteId: string, anexoId: string) => Promise<void>;
}) {
  const [historico, setHistorico] = useState<Historico | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [id, setId] = useState(() => crypto.randomUUID());
  async function consultar() {
    setOcupado(true);
    try {
      setHistorico(await api.construtora.compras.historicoPropostaFornecedor.query({ conviteId: convite.id }));
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function solicitar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!convite.proposta) return;
    const d = new FormData(evento.currentTarget);
    setOcupado(true);
    setMensagem("");
    try {
      const r = await api.construtora.compras.solicitarCorrecaoFornecedor.mutate({
        id,
        conviteId: convite.id,
        versao: convite.proposta.versao,
        mensagem: String(d.get("mensagem") ?? ""),
        prazoResposta: String(d.get("prazo") ?? ""),
      });
      setMensagem(
        r.envio === "enviado"
          ? "Correção registrada e aceita pelo servidor de e-mail. Aguarde a nova versão e confira novamente antes de aprovar."
          : "Correção registrada; envio sem confirmação. Confira com a equipe antes de repetir qualquer envio.",
      );
      setId(crypto.randomUUID());
      await atualizar();
      setHistorico(await api.construtora.compras.historicoPropostaFornecedor.query({ conviteId: convite.id }));
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <details>
      <summary>Correções e histórico das versões</summary>
      {mensagem && <p role="status">{mensagem}</p>}
      {convite.correcao && (
        <p>
          Correção da versão {convite.correcao.versao}:{" "}
          {convite.correcao.estado === "pendente"
            ? "aguardando resposta do fornecedor"
            : "respondida; nova conferência necessária"}
          . Prazo: {convite.correcao.prazoResposta}. Envio:{" "}
          {convite.correcao.envio === "enviado"
            ? "aceito pelo servidor"
            : convite.correcao.envio === "envio_incerto"
              ? "sem confirmação"
              : "em processamento"}
          .
        </p>
      )}
      {podeEditar && convite.estado !== "revogado" && convite.proposta && convite.correcao?.estado !== "pendente" && (
        <form onSubmit={solicitar}>
          <p>
            Descreva os itens e divergências que o fornecedor deve corrigir. Não inclua propostas de concorrentes. O
            envio renova o acesso individual e suspende a recomendação desta proposta até o reenvio. Pedidos já gerados
            não são alterados.
          </p>
          <label>
            Correções solicitadas
            <textarea name="mensagem" required minLength={10} maxLength={3000} />
          </label>
          <label>
            Prazo para reenviar
            <input type="date" name="prazo" required />
          </label>
          <label>
            <input type="checkbox" required />
            Conferi as divergências e autorizo enviar esta solicitação ao fornecedor.
          </label>
          <button type="submit" disabled={ocupado}>
            Solicitar correção por e-mail
          </button>
        </form>
      )}
      <button type="button" disabled={ocupado} onClick={() => void consultar()}>
        Consultar histórico das propostas
      </button>
      {historico?.correcoes.map((c) => (
        <article key={c.id}>
          <h4>Correção da versão {c.versao}</h4>
          <p>{c.mensagem}</p>
          <p>
            Solicitada em {new Date(c.em).toLocaleString("pt-BR")} ·{" "}
            {c.respondidaVersao ? `Respondida na versão ${c.respondidaVersao}` : "Aguardando resposta"}
          </p>
        </article>
      ))}
      {historico?.versoes.map((v) => (
        <details key={v.versao}>
          <summary>
            Versão {v.versao} · {reais(v.totalCentavos)} · {new Date(v.recebidaEm).toLocaleString("pt-BR")}
          </summary>
          <p>
            Frete: {reais(v.freteCentavos)} ({v.tipoFrete}) · Descarga: {reais(v.descargaCentavos)} · Adicionais:{" "}
            {reais(v.adicionaisCentavos)} · Desconto: {reais(v.descontoCentavos)}
          </p>
          <p>
            Prazo: {v.prazoDias} dias · Validade: {v.validadeAte} · Pagamento: {v.pagamento}
          </p>
          <ul>
            {v.itens.map((i, n) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: posição imutável da versão histórica
              <li key={`${v.versao}-${n}-${i.marca}`}>
                Item {n + 1}: {i.quantidade ?? "quantidade não declarada"} {i.unidade ?? ""} · {i.marca} ·{" "}
                {reais(i.precoUnitarioCentavos)} por unidade · Impostos: {i.tributacao?.situacao ?? "não informados"}
                {i.tributacao?.valorCentavos !== undefined ? ` (${reais(i.tributacao.valorCentavos)})` : ""}
              </li>
            ))}
          </ul>
          <p>{v.observacoes}</p>
          {v.anexos.map((a) => (
            <button type="button" key={a.id} onClick={() => void baixar(convite.id, a.id)}>
              Baixar anexo da versão {v.versao}: {a.nome}
            </button>
          ))}
        </details>
      ))}
    </details>
  );
}
