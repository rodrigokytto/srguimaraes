import { ArrowRight, Check, Compass, SlidersHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CartaoImovel } from "../components/CartaoImovel";
import { api, type Entradas, mensagemErro, type Saidas, SITE } from "../lib/api";
import { resumoComparacao } from "../lib/comparacao";
import { urlDosFiltros } from "../lib/filtrosUrl";
import { reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { formatarReais, lerReais } from "../portal/moeda";
import "./descobrir.css";

type Preferencias = Entradas["publico"]["descobrir"]["preferencias"];
type Resultado = Saidas["publico"]["descobrir"];
export default function Descobrir() {
  useSeo({
    titulo: "Sua seleção de imóveis · Guimarães Construtora",
    descricao:
      "Encontre imóveis pelo que importa para você: orçamento, bairro e prioridades. Critérios claros, alternativas e apoio de IA sobre o acervo publicado.",
  });
  const [finalidade, setFinalidade] = useState<"venda" | "aluguel">("venda");
  const [tipo, setTipo] = useState("");
  const [bairro, setBairro] = useState("");
  const [quartos, setQuartos] = useState("0");
  const [orcamento, setOrcamento] = useState("");
  const [itens, setItens] = useState<string[]>([]);
  const [financiamento, setFinanciamento] = useState(false);
  const [objetivo, setObjetivo] = useState<Preferencias["objetivo"]>("equilibrio");
  const resultadoRef = useRef<HTMLElement>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  useEffect(() => {
    if (resultado)
      resultadoRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
  }, [resultado]);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const opcoes = useCarregar(() => api.imobiliaria.publico.buscar.query({ site: SITE, filtros: { porPagina: 1 } }), []);
  const limpar = () => {
    setResultado(null);
    setErro(null);
  };
  function formatarOrcamento() {
    if (!orcamento.trim()) return;
    try {
      setOrcamento(formatarReais(lerReais(orcamento)));
    } catch {
      /* valida ao enviar */
    }
  }
  async function selecionar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setResultado(null);
    try {
      const max = orcamento.trim() ? lerReais(orcamento) / 100 : undefined;
      if (max !== undefined && max <= 0) throw Error("Informe um orçamento maior que zero ou deixe o campo vazio.");
      const preferencias: Preferencias = {
        finalidade,
        objetivo,
        ...(tipo ? { tipos: [tipo as NonNullable<Preferencias["tipos"]>[number]] } : {}),
        ...(bairro ? { bairros: [bairro] } : {}),
        ...(max ? { precoMax: max } : {}),
        ...(Number(quartos) ? { quartosMin: Number(quartos) } : {}),
        ...(itens.length ? { caracteristicas: itens } : {}),
        ...(finalidade === "venda" && financiamento ? { aceitaFinanciamento: true } : {}),
      };
      setOcupado(true);
      setResultado(await api.imobiliaria.publico.descobrir.mutate({ site: SITE, preferencias }));
    } catch (e) {
      setErro(e instanceof Error && !("shape" in e) ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="descobrir">
      <header className="descobrir-capa">
        <div className="conteudo">
          <Link to="/" className="descobrir-voltar">
            ← Guimarães Construtora
          </Link>
          <span className="descobrir-selo">
            <Compass size={16} aria-hidden="true" /> SEU PRÓXIMO CAPÍTULO
          </span>
          <h1>
            O imóvel certo começa
            <br />
            pelo que importa para você.
          </h1>
          <p>Conte suas prioridades. Nós cruzamos o acervo, explicamos a seleção e mostramos o próximo passo.</p>
          <div className="descobrir-etapas">
            <span>01 Suas prioridades</span>
            <span>02 Uma seleção explicada</span>
            <span>03 Visita com mais clareza</span>
          </div>
        </div>
      </header>
      <div className="conteudo descobrir-corpo">
        <form className="descobrir-form" onSubmit={selecionar} onChange={limpar} aria-label="Suas prioridades">
          <fieldset disabled={ocupado}>
            <legend>
              <SlidersHorizontal size={20} aria-hidden="true" /> Monte sua seleção
            </legend>
            <p>Não precisamos de nome, telefone ou cadastro para começar.</p>
            {opcoes.carregando && <p className="descobrir-nota">Consultando bairros e características do acervo…</p>}
            {opcoes.erro && (
              <p role="alert">
                Não foi possível carregar os bairros e itens agora. Você pode pesquisar por tipo e orçamento ou{" "}
                <button type="button" onClick={opcoes.recarregar}>
                  tentar novamente
                </button>
                .
              </p>
            )}
            <div className="descobrir-finalidades">
              {(
                [
                  ["venda", "Quero comprar"],
                  ["aluguel", "Quero alugar"],
                ] as const
              ).map(([v, n]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={finalidade === v}
                  onClick={() => {
                    setFinalidade(v);
                    setOrcamento("");
                    limpar();
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="descobrir-campos">
              <label>
                Tipo de imóvel
                <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  <option value="">Todos os tipos</option>
                  {Object.entries(TIPOS).map(([v, n]) => (
                    <option key={v} value={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Bairro
                <select value={bairro} onChange={(e) => setBairro(e.target.value)}>
                  <option value="">Considerar todos os bairros</option>
                  {opcoes.dados?.facetas.bairros
                    .filter((b) => b.nome.trim())
                    .map((b) => (
                      <option key={b.nome}>{b.nome}</option>
                    ))}
                </select>
              </label>
              <label>
                {finalidade === "venda" ? "Orçamento máximo (R$)" : "Aluguel máximo por mês (R$)"}
                <input
                  inputMode="decimal"
                  value={orcamento}
                  placeholder={finalidade === "venda" ? "Ex.: R$ 500.000,00" : "Ex.: R$ 2.500,00"}
                  onChange={(e) => setOrcamento(e.target.value)}
                  onBlur={formatarOrcamento}
                />
              </label>
              <label>
                Quartos
                <select value={quartos} onChange={(e) => setQuartos(e.target.value)}>
                  <option value="0">Sem preferência</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} ou mais
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {finalidade === "aluguel" && (
              <p className="descobrir-nota">
                O limite considera o aluguel anunciado. Condomínio, IPTU e demais despesas serão destacados quando
                informados.
              </p>
            )}
            <p className="descobrir-subtitulo">
              O que não pode faltar? <small>Até 3 itens</small>
            </p>
            <div className="descobrir-prioridades">
              {(opcoes.dados?.facetas.caracteristicas ?? []).slice(0, 10).map((c) => (
                <label key={c.nome}>
                  <input
                    type="checkbox"
                    checked={itens.includes(c.nome)}
                    disabled={!itens.includes(c.nome) && itens.length >= 3}
                    onChange={() =>
                      setItens((atual) =>
                        atual.includes(c.nome) ? atual.filter((x) => x !== c.nome) : [...atual, c.nome],
                      )
                    }
                  />
                  {c.nome}
                </label>
              ))}
            </div>
            {finalidade === "venda" && (
              <label className="descobrir-check">
                <input type="checkbox" checked={financiamento} onChange={(e) => setFinanciamento(e.target.checked)} />
                Somente anúncios que informam aceitar financiamento
              </label>
            )}
            <label>
              Como prefere explorar?
              <select value={objetivo} onChange={(e) => setObjetivo(e.target.value as Preferencias["objetivo"])}>
                <option value="equilibrio">Seleção equilibrada, com apoio de IA quando disponível</option>
                <option value="menor_preco">Menor preço anunciado primeiro</option>
              </select>
            </label>
            <button className="botao descobrir-enviar" disabled={ocupado} type="submit">
              <Sparkles size={19} aria-hidden="true" />
              {ocupado ? "Cruzando suas prioridades…" : "Criar minha seleção"}
              <ArrowRight size={19} aria-hidden="true" />
            </button>
            <p className="descobrir-nota">
              As prioridades desta busca ajudam a melhorar o acervo. A IA pode organizar opções elegíveis. Ela não muda
              seu orçamento nem inventa imóveis. Quando indisponível, a seleção usa as mesmas regras verificáveis.
            </p>
          </fieldset>
        </form>
        <aside className="descobrir-guia">
          <span className="descobrir-selo">MAIS CLAREZA, MENOS TENTATIVA</span>
          <h2>Uma boa escolha tem motivos.</h2>
          <ul>
            <li>
              <Check aria-hidden="true" />
              Preferências que você pode conferir
            </li>
            <li>
              <Check aria-hidden="true" />
              Imóveis do acervo publicado
            </li>
            <li>
              <Check aria-hidden="true" />
              Custos conhecidos e informações a confirmar
            </li>
            <li>
              <Check aria-hidden="true" />
              Alternativas sem aumentar seu orçamento
            </li>
          </ul>
          <Link to="/financiamento">Precisa planejar entrada e parcela? →</Link>
          <Link to="/quanto-vale">Vai vender antes de comprar? →</Link>
        </aside>
      </div>
      <section
        ref={resultadoRef}
        className="conteudo descobrir-resultados"
        aria-label="Sua seleção"
        aria-live="polite"
        aria-busy={ocupado}
      >
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        {resultado && (
          <>
            <div className="secao-topo">
              <div>
                <span className="descobrir-selo">
                  {resultado.origem === "ia" ? "ORGANIZADA COM APOIO DE IA" : "SELEÇÃO POR CRITÉRIOS"}
                </span>
                <h2>
                  {resultado.total
                    ? `${resultado.total.toLocaleString("pt-BR")} ${resultado.total === 1 ? "imóvel atende" : "imóveis atendem"} às suas prioridades`
                    : "Ainda não encontramos essa combinação."}
                </h2>
              </div>
              <Link to={`/imoveis?${urlDosFiltros(resultado.filtros)}`}>Explorar a busca completa →</Link>
            </div>
            <p>{resultado.aviso}</p>
            <p className="descobrir-nota">
              Consulta em {new Date(resultado.consultadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.
              Quantidade de anúncios, não promessa de disponibilidade na visita.
            </p>
            <div className="descobrir-grade">
              {resultado.cartoes.map((i) => {
                const motivos = resultado.selecao.find((s) => s.codigo === i.codigo)?.motivos ?? [];
                const custos = resumoComparacao(i);
                return (
                  <div className="descobrir-resultado" key={i.id}>
                    <CartaoImovel imovel={i} finalidade={resultado.filtros.finalidade} />
                    <div className="descobrir-motivos">
                      <h3>Por que está nesta seleção</h3>
                      <ul>
                        {(motivos.length ? motivos : ["Atende à finalidade e aos filtros escolhidos"]).map((m) => (
                          <li key={m}>
                            <Check size={14} aria-hidden="true" />
                            {m}
                          </li>
                        ))}
                      </ul>
                      {resultado.filtros.finalidade === "aluguel" && custos.custoLocacao !== null && (
                        <p>
                          Aluguel + condomínio + IPTU mensal: <strong>{reais(custos.custoLocacao)}</strong>
                        </p>
                      )}
                      {custos.pendencias.length > 0 && (
                        <p className="descobrir-nota">
                          Confirmar: {custos.pendencias.join(", ")}. Ausência de informação não significa custo zero.
                        </p>
                      )}
                      <Link to={`/imovel/${i.slug}#visita`}>Conhecer e solicitar visita →</Link>
                    </div>
                  </div>
                );
              })}
            </div>
            {resultado.alternativas.length > 0 && (
              <div className="descobrir-alternativas">
                <h3>Você decide o que pode mudar</h3>
                {resultado.alternativas.map((a) => (
                  <Link key={a.rotulo} to={`/imoveis?${urlDosFiltros(a.filtros)}`}>
                    <span>{a.rotulo}</span>
                    <strong>{a.total.toLocaleString("pt-BR")} opções →</strong>
                  </Link>
                ))}
              </div>
            )}
            {!resultado.total && (
              <Link className="botao" to={`/encomendar?${urlDosFiltros(resultado.filtros)}`}>
                Encomendar o imóvel com estas prioridades
              </Link>
            )}
            <div className="descobrir-proximos">
              <h3>Sua próxima conversa fica mais objetiva.</h3>
              <p>
                Antes da visita, confirme disponibilidade, área construída e do terreno, matrícula, condições de
                financiamento e despesas recorrentes. Para documentação ou negociação, a equipe continua com você.
              </p>
              <Link to="/favoritos">Guardar e comparar favoritos →</Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
