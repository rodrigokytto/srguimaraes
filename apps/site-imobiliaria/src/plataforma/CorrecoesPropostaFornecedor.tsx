import { type FormEvent, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import { type ComparacaoVersoes, ComparacaoVersoesProposta } from "./ComparacaoVersoesProposta";
import { ConferenciaVersoesProposta } from "./ConferenciaVersoesProposta";

type Convite = Awaited<ReturnType<typeof api.construtora.compras.solicitacoesRegionais.query>>["convites"][number];
type Consulta = Parameters<typeof api.construtora.compras.historicoPropostaFornecedor.query>[0];
type Filtros = Pick<Consulta, "limite" | "de" | "ate" | "versao" | "anexos" | "estadoCorrecao">;
type Historico = Awaited<ReturnType<typeof api.construtora.compras.historicoPropostaFornecedor.query>>;
type Cursor = NonNullable<Historico["proximaVersoes"]>;
type Paginas = { versoes: (Cursor | undefined)[]; correcoes: (Cursor | undefined)[] };
const primeirasPaginas = (): Paginas => ({ versoes: [undefined], correcoes: [undefined] });
export function CorrecoesPropostaFornecedor({
  convite,
  podeEditar,
  podeUsarIa,
  atualizar,
  baixar,
}: {
  convite: Convite;
  podeEditar: boolean;
  podeUsarIa: boolean;
  atualizar: () => Promise<void>;
  baixar: (conviteId: string, anexoId: string) => Promise<void>;
}) {
  const [historico, setHistorico] = useState<Historico | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [id, setId] = useState(() => crypto.randomUUID());
  const [filtros, setFiltros] = useState<Filtros>({});
  const [paginas, setPaginas] = useState<Paginas>(primeirasPaginas);
  const [comparacao, setComparacao] = useState<ComparacaoVersoes | null>(null);
  const [comparando, setComparando] = useState(false);
  const [erroComparacao, setErroComparacao] = useState("");
  async function comparar() {
    setComparando(true);
    setErroComparacao("");
    try {
      setComparacao(await api.construtora.compras.compararVersoesPropostaFornecedor.query({ conviteId: convite.id }));
    } catch (e) {
      setErroComparacao(mensagemErro(e));
    } finally {
      setComparando(false);
    }
  }
  async function consultar(novosFiltros: Filtros = filtros, novasPaginas: Paginas = primeirasPaginas()) {
    setOcupado(true);
    try {
      const resultado = await api.construtora.compras.historicoPropostaFornecedor.query({
        conviteId: convite.id,
        ...novosFiltros,
        cursorVersoes: novasPaginas.versoes.at(-1),
        cursorCorrecoes: novasPaginas.correcoes.at(-1),
      });
      setHistorico(resultado);
      setFiltros(novosFiltros);
      setPaginas(novasPaginas);
      setMensagem("Histórico atualizado.");
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  function filtrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const d = new FormData(evento.currentTarget);
    void consultar({
      limite: Number(d.get("limite")),
      de: String(d.get("de") || "") || undefined,
      ate: String(d.get("ate") || "") || undefined,
      versao: d.get("versao") ? Number(d.get("versao")) : undefined,
      anexos: String(d.get("anexos")) as Filtros["anexos"],
      estadoCorrecao: String(d.get("estado")) as Filtros["estadoCorrecao"],
    });
  }
  function navegar(lista: keyof Paginas, proximo?: Cursor | null) {
    const pilha = proximo ? [...paginas[lista], proximo] : paginas[lista].slice(0, -1);
    void consultar(filtros, { ...paginas, [lista]: pilha });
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
      const mensagemEnvio =
        r.envio === "enviado"
          ? "Correção registrada e aceita pelo servidor de e-mail. Aguarde a nova versão e confira novamente antes de aprovar."
          : "Correção registrada; envio sem confirmação. Confira com a equipe antes de repetir qualquer envio.";
      setId(crypto.randomUUID());
      await atualizar();
      await consultar();
      setMensagem(mensagemEnvio);
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <details aria-busy={ocupado}>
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
          <button className="ci-btn-principal" type="submit" disabled={ocupado}>
            Solicitar correção por e-mail
          </button>
        </form>
      )}
      <button className="ci-btn-secundario" type="button" disabled={ocupado} onClick={() => void consultar()}>
        Consultar histórico das propostas
      </button>
      {convite.proposta && (
        <ConferenciaVersoesProposta
          key={`${convite.id}:${convite.proposta.versao}`}
          conviteId={convite.id}
          versaoVigente={convite.proposta.versao}
          versoes={historico?.versoes.map((v) => v.versao) ?? []}
          podeEditar={podeEditar}
          podeUsarIa={podeUsarIa}
          baixar={baixar}
        />
      )}
      <form onSubmit={filtrar} aria-label="Filtros do histórico">
        <fieldset disabled={ocupado}>
          <legend>Filtrar histórico da Guimarães Construtora</legend>
          <p>Datas no horário de Tangará da Serra. Os filtros não removem versões nem anexos.</p>
          <label>
            Data inicial
            <input name="de" type="date" />
          </label>
          <label>
            Data final
            <input name="ate" type="date" />
          </label>
          <label>
            Número da versão
            <input name="versao" type="number" min="1" step="1" placeholder="Todas" />
          </label>
          <label>
            Anexos da versão
            <select name="anexos" defaultValue="todos">
              <option value="todos">Todos</option>
              <option value="com">Com anexos</option>
              <option value="sem">Sem anexos</option>
            </select>
          </label>
          <label>
            Situação da correção
            <select name="estado" defaultValue="todos">
              <option value="todos">Todas</option>
              <option value="pendente">Aguardando resposta</option>
              <option value="respondida">Respondida</option>
            </select>
          </label>
          <label>
            Resultados por página
            <select name="limite" defaultValue="20">
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
          <button className="ci-btn-principal" type="submit">
            Aplicar filtros
          </button>
          <button
            className="ci-btn-secundario"
            type="button"
            onClick={(evento) => {
              evento.currentTarget.form?.reset();
              void consultar({});
            }}
          >
            Limpar filtros
          </button>
        </fieldset>
      </form>
      {historico && (
        <>
          <h4>Solicitações de correção</h4>
          <p role="status">
            Página {paginas.correcoes.length} · {historico.correcoes.length} correções nesta página
          </p>
          {!historico.correcoes.length && <p>Nenhuma correção encontrada para os filtros aplicados.</p>}
          <nav aria-label="Páginas de correções">
            <button
              className="ci-btn-secundario"
              type="button"
              disabled={ocupado || paginas.correcoes.length === 1}
              onClick={() => navegar("correcoes")}
            >
              Página anterior de correções
            </button>
            <button
              className="ci-btn-secundario"
              type="button"
              disabled={ocupado || !historico.proximaCorrecoes}
              onClick={() => navegar("correcoes", historico.proximaCorrecoes)}
            >
              Próxima página de correções
            </button>
          </nav>
        </>
      )}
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
      {historico && (
        <>
          <h4>Versões da proposta</h4>
          <p role="status">
            Página {paginas.versoes.length} · {historico.versoes.length} versões nesta página
          </p>
          {!historico.versoes.length && <p>Nenhuma versão encontrada para os filtros aplicados.</p>}
          <nav aria-label="Páginas de versões">
            <button
              className="ci-btn-secundario"
              type="button"
              disabled={ocupado || paginas.versoes.length === 1}
              onClick={() => navegar("versoes")}
            >
              Página anterior de versões
            </button>
            <button
              className="ci-btn-secundario"
              type="button"
              disabled={ocupado || !historico.proximaVersoes}
              onClick={() => navegar("versoes", historico.proximaVersoes)}
            >
              Próxima página de versões
            </button>
          </nav>
        </>
      )}
      {(convite.proposta?.versao ?? 0) >= 2 && (
        <div className="ci-versoes-acoes">
          <button
            type="button"
            className="ci-btn-secundario"
            disabled={comparando}
            onClick={() => (comparacao ? setComparacao(null) : void comparar())}
          >
            {comparando ? "Carregando comparação…" : comparacao ? "Fechar comparação" : "Comparar V1 e V2"}
          </button>
          {erroComparacao && <p role="alert">{erroComparacao}</p>}
          {comparacao && <ComparacaoVersoesProposta comparacao={comparacao} baixar={(id) => baixar(convite.id, id)} />}
        </div>
      )}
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
            <button
              className="ci-btn-secundario"
              type="button"
              key={a.id}
              onClick={() => void baixar(convite.id, a.id)}
            >
              Baixar anexo da versão {v.versao}: {a.nome}
            </button>
          ))}
        </details>
      ))}
    </details>
  );
}
