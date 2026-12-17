import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import AlertaMercado, { useRelogioMercado } from "./AlertaMercado";
import { Carregando, Erro } from "./comum";
import "./radar-mercado.css";

const dinheiro = (v: number | null) =>
  v === null
    ? "Não informado"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const data = (s: string) => new Date(s).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
export default function RadarMercado() {
  const agora = useRelogioMercado();
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "integracoes.verificar");
  const r = useCarregar(() => api.leiloes.mercado.consultar.query({ site: SITE }), []);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  const [ordem, setOrdem] = useState("prioridade");
  const [tipo, setTipo] = useState("");
  const [cidade, setCidade] = useState(""),
    [operacao, setOperacao] = useState(""),
    [busca, setBusca] = useState(""),
    [fonte, setFonte] = useState(""),
    [soOportunidades, setSoOportunidades] = useState(false),
    [pagina, setPagina] = useState(0),
    [selecionado, setSelecionado] = useState<string | null>(null);
  const [json, setJson] = useState(""),
    [origem, setOrigem] = useState<"parceiro" | "facebook">("parceiro"),
    [autorizado, setAutorizado] = useState(false);
  const executar = async (f: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await f();
      setAviso(sucesso);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const importar = (e: FormEvent) => {
    e.preventDefault();
    let anuncios: unknown;
    try {
      anuncios = JSON.parse(json);
      if (!Array.isArray(anuncios) || anuncios.length > 1000) throw Error();
    } catch {
      setErro("Informe um array JSON válido com até 1.000 anúncios.");
      return;
    }
    void executar(
      () =>
        api.leiloes.mercado.importar.mutate({
          site: SITE,
          fonte: origem,
          autorizado: true,
          anuncios: anuncios as unknown[],
        }),
      "Lote autorizado recebido. Confira a cobertura, os comparativos e o estado do grafo.",
    );
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando o radar salvo…" />;
  const d = r.dados;
  const visiveis = d.analises.filter(
    (a) =>
      (!tipo || a.anuncio.tipo === tipo) &&
      (!cidade || normalizar(a.anuncio.cidade) === normalizar(cidade)) &&
      (!operacao || a.anuncio.operacao === operacao) &&
      (!fonte || a.anuncio.fonte === fonte) &&
      (!soOportunidades || a.oportunidade) &&
      normalizar(`${a.anuncio.titulo} ${a.anuncio.bairro} ${a.anuncio.referencia}`).includes(normalizar(busca)),
  );
  visiveis.sort((a, b) =>
    ordem === "preco"
      ? a.anuncio.preco - b.anuncio.preco
      : ordem === "recentes"
        ? b.anuncio.observadoEm.localeCompare(a.anuncio.observadoEm)
        : Number(b.oportunidade) - Number(a.oportunidade) ||
          (a.quedaPrecoPct ?? 0) - (b.quedaPrecoPct ?? 0) ||
          Number(a.anuncio.fonte === "acervo") - Number(b.anuncio.fonte === "acervo") ||
          (a.diferencaPct ?? 999) - (b.diferencaPct ?? 999),
  );
  const detalhe = d.analises.find((a) => `${a.anuncio.fonte}:${a.anuncio.referencia}` === selecionado);
  const historico = detalhe
    ? d.anuncios.find((a) => a.fonte === detalhe.anuncio.fonte && a.referencia === detalhe.anuncio.referencia)
        ?.historico
    : [];
  const externas = d.anuncios.filter((a) => a.fonte !== "acervo").length;
  return (
    <section className="radar-mercado" aria-label="Radar imobiliário regional">
      <header className="grupo-topo">
        <div>
          <span className="grupo-eyebrow">Inteligência de mercado · TGA e região</span>
          <h2>Radar imobiliário regional</h2>
          <p>Preços anunciados, comparativos com a Guimarães Construtora e sinais para revisão da equipe.</p>
        </div>
        <button
          type="button"
          className="plat-botao"
          disabled={!pode || ocupado}
          onClick={() =>
            executar(
              () => api.leiloes.mercado.coletar.mutate({ site: SITE }),
              "Consulta diária concluída. Confira as falhas por fonte e a projeção no grafo abaixo.",
            )
          }
        >
          {ocupado ? "Processando…" : "Coletar e analisar hoje"}
        </button>
      </header>
      <div className="conexoes-resumo">
        <div>
          <strong>{d.anuncios.length}</strong>
          <span>Anúncios observados</span>
        </div>
        <div>
          <strong>{externas}</strong>
          <span>Referências externas</span>
        </div>
        <div>
          <strong>{d.analises.filter((a) => a.oportunidade).length}</strong>
          <span>Sinais para revisar</span>
        </div>
      </div>
      <p className="grupo-ajuda">
        {d.naoReobservados} anúncio(s) não reapareceram na última coleta bem-sucedida e foram excluídos dos
        comparativos; histórico preservado. Rotina diária em America/Cuiaba. Uma coleta concluída por fonte/dia.
        Cobertura limitada às fontes abaixo: não representa todos os imóveis da região. Ausência ou anúncio removido não
        confirma venda. Comparações usam preços anunciados, nunca transações confirmadas.
      </p>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      <p role="status">{aviso}</p>
      <details className="grupo-cartao">
        <summary>Fontes, cobertura e saúde da coleta</summary>
        <ul>
          {d.fontes.map((f) => (
            <li key={f.id}>
              <strong>{f.nome}</strong> ·{" "}
              {f.modo === "coleta_diaria"
                ? "Coleta diária disponível"
                : f.id === "facebook"
                  ? "Automação aguarda acesso autorizado da Meta; importação autorizada disponível"
                  : "Importação de arquivo autorizado"}{" "}
              · {d.anuncios.filter((a) => a.fonte === f.id).length} anúncios
            </li>
          ))}
        </ul>
        <p>Cidades do recorte: {d.cidades.join(", ")}.</p>
        <p>
          Grafo: {d.grafo?.estado ?? "Ainda não sincronizado"}.{" "}
          <Link to="/plataforma/dados">Abrir análise no grafo</Link>
        </p>
        {pode && temPermissao(ambiente, "dados.importar") && (
          <button
            type="button"
            className="plat-botao"
            disabled={ocupado}
            onClick={() =>
              executar(
                () => api.leiloes.mercado.sincronizarGrafo.mutate({ site: SITE }),
                "Projeção solicitada; confira o estado do grafo.",
              )
            }
          >
            Reparar projeção no grafo
          </button>
        )}
        {d.execucoes.length ? (
          <ul>
            {[...d.execucoes]
              .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm))
              .slice(0, 8)
              .map((e) => (
                <li key={e.id}>
                  {e.fonte} · {data(e.iniciadaEm)} · <strong>{e.estado}</strong> · {e.recebidos ?? 0} no recorte{" "}
                  {e.detalhe ?? ""}
                </li>
              ))}
          </ul>
        ) : (
          <p>Nenhuma execução registrada. Inicie a primeira coleta para conferir os dados reais.</p>
        )}
      </details>
      <div className="radar-filtros">
        <label>
          Buscar anúncio
          <input
            type="search"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPagina(0);
            }}
            placeholder="Bairro, código ou título"
          />
        </label>
        <label>
          Cidade
          <select
            value={cidade}
            onChange={(e) => {
              setCidade(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas do recorte</option>
            {d.cidades.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Tipo de imóvel
          <select
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todos</option>
            {["casa", "apartamento", "terreno", "rural", "comercial", "galpao", "outro"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Operação
          <select
            value={operacao}
            onChange={(e) => {
              setOperacao(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas</option>
            <option value="venda">Venda convencional</option>
            <option value="locacao">Locação</option>
            <option value="leilao">Venda especial / leilão</option>
          </select>
        </label>
        <label>
          Ordenar
          <select
            value={ordem}
            onChange={(e) => {
              setOrdem(e.target.value);
              setPagina(0);
            }}
          >
            <option value="prioridade">Oportunidades e quedas de preço</option>
            <option value="preco">Menor preço anunciado</option>
            <option value="recentes">Referências recentes</option>
          </select>
        </label>
        <label>
          Fonte
          <select
            value={fonte}
            onChange={(e) => {
              setFonte(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas</option>
            {d.fontes.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="radar-check">
        <input
          type="checkbox"
          checked={soOportunidades}
          onChange={(e) => {
            setSoOportunidades(e.target.checked);
            setPagina(0);
          }}
        />
        Somente sinais de oportunidade (revisão humana)
      </label>
      <p>{visiveis.length} anúncios nesta seleção.</p>
      {!visiveis.length && (
        <div className="grupo-cartao">
          <h3>{d.anuncios.length ? "Nenhum anúncio com estes filtros" : "Seu radar ainda não tem dados"}</h3>
          <p>
            Execute a coleta do acervo e da fonte pública ou importe um lote autorizado. Locação externa e Marketplace
            precisam de uma fonte autorizada; não serão preenchidos com exemplos.
          </p>
        </div>
      )}
      <div className="radar-lista">
        {visiveis.slice(pagina * 24, (pagina + 1) * 24).map((a) => (
          <article className="grupo-cartao" key={`${a.anuncio.fonte}:${a.anuncio.referencia}`}>
            <div className="grupo-eyebrow">
              {a.anuncio.fonte} · {a.anuncio.operacao} · {a.anuncio.tipo}
            </div>
            <h3>{a.anuncio.titulo}</h3>
            <p>
              {a.anuncio.bairro || "Bairro não informado"} · {a.anuncio.cidade}
            </p>
            <strong className="radar-preco">
              {dinheiro(a.anuncio.preco)}
              {a.anuncio.operacao === "locacao" ? "/mês" : ""}
            </strong>
            <p>
              {a.anuncio.area
                ? `${a.anuncio.area.toLocaleString("pt-BR")} m² · área ${a.anuncio.baseArea ?? "sem base informada"}`
                : "Área não informada"}{" "}
              · {a.precoM2 === null ? "Sem R$/m²" : `${dinheiro(a.precoM2)}/m²`}
            </p>
            <p>
              {a.medianaM2 === null
                ? "Sem amostra suficiente"
                : `${a.diferencaPct! > 0 ? "+" : ""}${a.diferencaPct}% versus acervo · ${a.amostra} comparáveis`}
            </p>
            {a.quedaPrecoPct !== null && (
              <p className="radar-sinal">
                Queda observada de {Math.abs(a.quedaPrecoPct)}% no preço anunciado. Conferir fonte.
              </p>
            )}
            <AlertaMercado alerta={a.alerta} agora={agora} />
            {a.possiveisDuplicados.length > 0 && (
              <p>Possível anúncio duplicado: {a.possiveisDuplicados.length}. Não fundido automaticamente.</p>
            )}
            <p className="grupo-ajuda">Referência: {data(a.anuncio.observadoEm)}</p>
            <button
              type="button"
              className="plat-botao"
              onClick={() => setSelecionado(`${a.anuncio.fonte}:${a.anuncio.referencia}`)}
            >
              Ver análise e histórico
            </button>{" "}
            <a href={a.anuncio.url} target="_blank" rel="noreferrer">
              Consultar fonte
            </a>
          </article>
        ))}
      </div>
      {visiveis.length > 24 && (
        <nav aria-label="Páginas do radar">
          <button type="button" disabled={!pagina} onClick={() => setPagina(pagina - 1)}>
            Anterior
          </button>{" "}
          <span>
            Página {pagina + 1} de {Math.ceil(visiveis.length / 24)}
          </span>{" "}
          <button type="button" disabled={(pagina + 1) * 24 >= visiveis.length} onClick={() => setPagina(pagina + 1)}>
            Próxima
          </button>
        </nav>
      )}
      {detalhe && (
        <section className="grupo-cartao" aria-label="Análise do anúncio">
          <div className="grupo-topo">
            <h3>{detalhe.anuncio.titulo}</h3>
            <button type="button" className="plat-botao" onClick={() => setSelecionado(null)}>
              Fechar análise
            </button>
          </div>
          <p>{detalhe.motivo}</p>
          {detalhe.grafoId && (
            <Link to={`/plataforma/dados?raiz=${detalhe.grafoId}`}>
              Explorar esta análise e seus comparáveis no grafo
            </Link>
          )}
          <p>
            Mediana do acervo: {dinheiro(detalhe.medianaM2)}/m² · amostra {detalhe.amostra}. Método: mesmo
            bairro/cidade, tipo, operação, base de área, tamanho ±30% e referência de até 30 dias.
          </p>
          <p>Estado de conservação, documentação e localização exata não foram avaliados. Não é laudo de avaliação.</p>
          <h4>Comparáveis usados</h4>
          {detalhe.comparaveis.length ? (
            <ul>
              {detalhe.comparaveis.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : (
            <p>Nenhum par elegível.</p>
          )}
          <h4>Histórico de preços observados</h4>
          <ul>
            {historico?.map((h) => (
              <li key={`${h.em}:${h.preco}`}>
                {data(h.em)} · {dinheiro(h.preco)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {pode && (
        <details className="grupo-cartao">
          <summary>Importar anúncios autorizados · parceiros e Marketplace</summary>
          <p>
            Não informe contas, senhas, cookies, contatos de vendedores ou dados pessoais. Esta importação não ativa
            coleta automática do Facebook. Use somente dados que você tem autorização de tratar.
          </p>
          <form onSubmit={importar}>
            <label>
              Origem
              <select value={origem} onChange={(e) => setOrigem(e.target.value as "parceiro" | "facebook")}>
                <option value="parceiro">Parceiro autorizado</option>
                <option value="facebook">Facebook · arquivo autorizado</option>
              </select>
            </label>
            <label>
              Anúncios em JSON
              <textarea
                rows={8}
                value={json}
                onChange={(e) => setJson(e.target.value)}
                required
                placeholder='[{"id":"codigo","fonte":"parceiro","referencia":"codigo","titulo":"Casa","url":"https://parceiro.com/imovel/codigo","cidade":"Tangará da Serra","uf":"MT","bairro":"Centro","tipo":"casa","operacao":"venda","preco":250000,"area":100,"baseArea":"construida","observadoEm":"DATA_ISO_REAL"}]'
              />
            </label>
            <p>
              Valores em reais; área em m²; tipo: casa, apartamento, terreno, rural, comercial, galpao ou outro;
              operação: venda, locacao ou leilao. Links públicos HTTPS sem parâmetros. Data ISO real da observação.
              Máximo 1.000 anúncios, sem propriedades extras.
            </p>
            <label className="radar-check">
              <input type="checkbox" required checked={autorizado} onChange={(e) => setAutorizado(e.target.checked)} />
              Confirmo a autorização para importar este lote e que não contém dados pessoais.
            </label>
            <button type="submit" className="plat-botao" disabled={ocupado || !autorizado || !json.trim()}>
              Validar e importar lote
            </button>
          </form>
        </details>
      )}
    </section>
  );
}
