import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./inteligencia-construtora.css";

const GrafoCadastroInicial = lazy(() => import("./GrafoCadastroInicial"));
type Lote = Parameters<typeof api.leiloes.mercado.cadastroInicial.importar.mutate>[0]["registros"];
const papeis = {
  comprador: "Comprador",
  locador: "Locador",
  construiu: "Construiu imóvel",
  executora: "Executora de empreendimento",
};
export default function CadastroInicial() {
  const r = useCarregar(() => api.leiloes.mercado.cadastroInicial.listar.query({ site: SITE }), []);
  const [visao, setVisao] = useState<"tabela" | "grafo">("tabela");
  const [arquivo, setArquivo] = useState("");
  const [texto, setTexto] = useState("");
  const [termo, setTermo] = useState("");
  const [cidade, setCidade] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const previa = useMemo(() => {
    try {
      const dados = JSON.parse(texto);
      return Array.isArray(dados) && dados.length > 0 && dados.length <= 200 ? (dados as Lote) : null;
    } catch {
      return null;
    }
  }, [texto]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo o cadastro inicial e suas fontes…" />;
  const d = r.dados;
  const registros = d.registros.filter(
    (i) =>
      (!cidade || i.cidade === cidade) &&
      i.nome.toLocaleLowerCase("pt-BR").includes(termo.trim().toLocaleLowerCase("pt-BR")),
  );
  async function importar() {
    if (!previa || ocupado) return;
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      const res = await api.leiloes.mercado.cadastroInicial.importar.mutate({ site: SITE, registros: previa });
      setMensagem(`${res.novos} novos e ${res.atualizados} atualizados. Os registros continuam a confirmar.`);
      setTexto("");
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao" aria-label="Cadastro inicial de fontes públicas">
      <h2>Cadastro inicial de fontes públicas</h2>
      <p>
        Registros pesquisados na região, com evidência e pendências. Encontrar uma empresa em fonte pública não confirma
        que ela é cliente do grupo, proprietária, compradora ou que concluiu uma obra.
      </p>
      <p>
        Janela de pesquisa: {d.janela.de} a {d.janela.ate}. {d.ativosNaJanela} registros com evidência na janela ·{" "}
        {d.registros.length} no histórico.
      </p>
      <p>
        O primeiro lote aceita empresas. Pessoas físicas aguardam fontes homologadas e finalidade definida. Contato e
        consentimento não são presumidos.
      </p>
      <Link to="/plataforma/construtora/inteligencia">Explorar o grafo da construtora</Link>
      <div className="plat-acoes">
        <label>
          Buscar cadastro inicial
          <input className="plat-campo" value={termo} onChange={(e) => setTermo(e.target.value)} />
        </label>
        <label>
          Cidade do evento
          <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
            <option value="">Toda a região</option>
            {[...new Set(d.registros.map((i) => i.cidade))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="plat-filtros">
        <button type="button" aria-pressed={visao === "tabela"} onClick={() => setVisao("tabela")}>
          Lista de cadastros
        </button>
        <button type="button" aria-pressed={visao === "grafo"} onClick={() => setVisao("grafo")}>
          Grafo dos cadastros
        </button>
      </div>
      {visao === "grafo" && (
        <Suspense fallback={<Carregando texto="Organizando o grafo…" />}>
          <GrafoCadastroInicial registros={registros} />
        </Suspense>
      )}
      {!registros.length ? (
        <p>Nenhum registro neste recorte. Importe um lote pesquisado com evidências.</p>
      ) : (
        <div className="ict-tabela">
          <table>
            <caption>{registros.length} registros para qualificação</caption>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Papel pesquisado</th>
                <th>Evidência</th>
                <th>Qualificação</th>
              </tr>
            </thead>
            <tbody>
              {registros.map((i) => (
                <tr key={i.id}>
                  <td>
                    {i.nome}
                    <small>
                      {i.cnpj ?? "CNPJ a confirmar"} · {i.cidade}
                    </small>
                  </td>
                  <td>
                    {papeis[i.papelPesquisado]}
                    <small>A confirmar · não é cliente comprovado</small>
                  </td>
                  <td>
                    {i.evidencia}
                    <small>
                      {i.dataEvidencia} · {i.tipoEvidencia.replaceAll("_", " ")}
                    </small>
                    <a href={i.fonteUrl} target="_blank" rel="noreferrer">
                      Abrir evidência
                    </a>
                  </td>
                  <td>
                    <ul>
                      {i.pendencias.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    <small>Consentimento não comprovado · {i.historico.length} revisão(ões)</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details>
        <summary>Importar lote pesquisado</summary>
        <p>
          Selecione o arquivo da pesquisa com até 200 empresas. Cada registro deve conter fonte, data e evidência. A
          importação preserva revisões e não ativa campanhas.
        </p>
        <label>
          Arquivo da pesquisa
          <input
            type="file"
            accept="application/json,.json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setErro("");
              setTexto("");
              setArquivo("");
              if (!f) return;
              if (f.size > 1000000) {
                setErro("Arquivo acima de 1 MB. Divida a pesquisa em lotes menores.");
                return;
              }
              try {
                const conteudo = await f.text();
                const dados = JSON.parse(conteudo);
                if (!Array.isArray(dados)) throw Error("Formato inesperado");
                setTexto(conteudo);
                setArquivo(f.name);
              } catch {
                setErro("Não foi possível ler a pesquisa. Use um arquivo de lote válido.");
              }
            }}
          />
        </label>
        {arquivo && <p>Arquivo: {arquivo}</p>}
        {previa && <p>{previa.length} registro(s) no lote. Campos e datas serão conferidos ao salvar.</p>}
        {erro && <p role="alert">{erro}</p>}
        <button type="button" className="plat-botao" disabled={!previa || ocupado} onClick={importar}>
          {ocupado ? "Salvando…" : "Salvar cadastro inicial"}
        </button>
      </details>
      {mensagem && <p role="status">{mensagem}</p>}
    </section>
  );
}
