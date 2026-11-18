import { ArrowRight, ChevronDown, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { ServicoResolve } from "../../lib/catalogoServicosStorage";
import "./LojaResolveMinimalista.css";

interface LojaResolveMinimalistaProps {
  servicos: ServicoResolve[];
  busca: string;
  categoriaAtiva: string;
  calcItens: Array<{ id: string; qtd: number }>;
  onBuscaChange: (valor: string) => void;
  onCategoriaChange: (categoria: string) => void;
  onAlternarServico: (servico: ServicoResolve) => void;
  onVerOrcamento: () => void;
  servicoPodeSerAdicionado: (servico: ServicoResolve) => boolean;
  carregandoCatalogo: boolean;
  erroCatalogo: boolean;
  onTentarCatalogo: () => void;
}

const CATEGORIAS_MINIMALISTAS = [
  { id: "todas", label: "Todos os serviços" },
  { id: "decks_madeira", label: "Decks de madeira" },
  { id: "marcenaria", label: "Marcenaria" },
  { id: "materiais_madeira", label: "Materiais de madeira" },
  { id: "outros", label: "Serviços sob medida" },
  { id: "eletrica", label: "Elétrica" },
  { id: "hidraulica", label: "Hidráulica" },
  { id: "climatizacao", label: "Climatização" },
  { id: "poco_bomba", label: "Água e bombas" },
  { id: "seguranca", label: "Segurança" },
  { id: "montagem", label: "Montagem" },
  { id: "alvenaria", label: "Obras e reparos" },
  { id: "telhados_calhas", label: "Telhados e calhas" },
  { id: "limpeza_pressao", label: "Limpeza" },
  { id: "pintura", label: "Pintura" },
  { id: "diarias", label: "Diárias" },
  { id: "sinapi_obras", label: "Obras SINAPI" },
  { id: "sinapi_materiais", label: "Insumos SINAPI" },
];

function formatarReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function descricaoCurta(servico: ServicoResolve): string {
  const descricao = servico.descricao.trim();
  if (descricao.length <= 150) return descricao;
  return `${descricao.slice(0, 147).trimEnd()}…`;
}

export default function LojaResolveMinimalista({
  servicos,
  busca,
  categoriaAtiva,
  calcItens,
  onBuscaChange,
  onCategoriaChange,
  onAlternarServico,
  onVerOrcamento,
  servicoPodeSerAdicionado,
  carregandoCatalogo,
  erroCatalogo,
  onTentarCatalogo,
}: LojaResolveMinimalistaProps) {
  const chaveFiltro = JSON.stringify([busca, categoriaAtiva]);
  const [exibicao, setExibicao] = useState({ chave: chaveFiltro, limite: 12 });
  const limite = exibicao.chave === chaveFiltro ? exibicao.limite : 12;
  const servicosVisiveis = servicos.slice(0, limite);
  const quantidadeSelecionada = calcItens.reduce((total, item) => total + item.qtd, 0);

  return (
    <div className="resolve-minimalista" data-testid="loja-resolve-minimalista">
      <header className="resolve-minimalista__header">
        <a className="resolve-minimalista__marca" href="/loja-resolve1" aria-label="Resolve Casa Nova">
          <img src="/assets/logo-resolve.png" alt="Resolve Casa Nova" />
        </a>
        <nav className="resolve-minimalista__nav" aria-label="Navegação principal">
          <a href="#catalogo">Serviços</a>
          <a href="#contato">Contato</a>
        </nav>
        {calcItens.length > 0 && (
          <button
            className="resolve-minimalista__header-cart"
            type="button"
            aria-label="Ver orçamento"
            onClick={onVerOrcamento}
          >
            <ShoppingBag size={16} aria-hidden="true" />
            <span>Ver orçamento</span>
            <span className="resolve-minimalista__count">{quantidadeSelecionada}</span>
          </button>
        )}
      </header>

      <main>
        <section className="resolve-minimalista__hero" aria-labelledby="resolve-minimalista-titulo">
          <div className="resolve-minimalista__hero-copy">
            <p className="resolve-minimalista__eyebrow">Resolve Casa Nova · Tangará da Serra</p>
            <h1 id="resolve-minimalista-titulo">Sua casa em boas mãos.</h1>
            <p className="resolve-minimalista__intro">
              Serviços de manutenção e pequenos reparos para sua casa ou negócio, com orçamento claro desde o início.
            </p>
            <a className="resolve-minimalista__hero-link" href="#catalogo">
              Escolher um serviço <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="resolve-minimalista__hero-note">
            <span>Serviços em Tangará da Serra</span>
            <strong>Manutenção, instalação e reparos</strong>
            <small>Escolha o que precisa e monte seu orçamento.</small>
          </div>
        </section>

        <section
          className="resolve-minimalista__catalogo"
          id="catalogo"
          aria-labelledby="resolve-minimalista-catalogo-titulo"
        >
          <div className="resolve-minimalista__catalogo-heading">
            <div>
              <p className="resolve-minimalista__eyebrow">Catálogo de serviços</p>
              <h2 id="resolve-minimalista-catalogo-titulo">Encontre o que você precisa</h2>
            </div>
            <p className="resolve-minimalista__catalogo-caption">Preços unitários para uma primeira estimativa.</p>
          </div>

          <div className="resolve-minimalista__controls">
            <label className="resolve-minimalista__search">
              <span>Buscar serviços</span>
              <span className="resolve-minimalista__search-field">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  value={busca}
                  onChange={(evento) => onBuscaChange(evento.target.value)}
                  placeholder="Ex.: chuveiro, ar-condicionado ou bomba"
                  aria-label="Buscar serviços"
                />
              </span>
            </label>
            <label className="resolve-minimalista__category">
              <span>Categoria</span>
              <span className="resolve-minimalista__select-wrap">
                <select value={categoriaAtiva} onChange={(evento) => onCategoriaChange(evento.target.value)}>
                  {CATEGORIAS_MINIMALISTAS.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
          </div>

          {carregandoCatalogo && (
            <p className="resolve-minimalista__catalogo-status" role="status">
              Carregando catálogo complementar…
            </p>
          )}
          {erroCatalogo && (
            <div className="resolve-minimalista__catalogo-status" role="status">
              <p>Não foi possível carregar o catálogo complementar. Os serviços principais continuam disponíveis.</p>
              <button type="button" onClick={onTentarCatalogo}>
                Tentar novamente
              </button>
            </div>
          )}
          {servicosVisiveis.length > 0 ? (
            <div className="resolve-minimalista__grid">
              {servicosVisiveis.map((servico) => {
                const selecionado = calcItens.some((item) => item.id === servico.id);
                const podeAdicionar = servicoPodeSerAdicionado(servico);
                return (
                  <article className="resolve-minimalista__card" key={servico.id}>
                    <div className="resolve-minimalista__card-topline">
                      <span>{servico.categoriaNome}</span>
                      {servico.unidade && <small>{servico.unidade}</small>}
                    </div>
                    <h3>{servico.titulo}</h3>
                    <p>{descricaoCurta(servico)}</p>
                    <div className="resolve-minimalista__card-footer">
                      <div>
                        <span className="resolve-minimalista__price-label">A partir de</span>
                        <strong>{formatarReais(servico.preco)}</strong>
                      </div>
                      {podeAdicionar ? (
                        <button
                          className={
                            selecionado
                              ? "resolve-minimalista__button resolve-minimalista__button--selected"
                              : "resolve-minimalista__button"
                          }
                          type="button"
                          onClick={() => onAlternarServico(servico)}
                        >
                          {selecionado ? "Remover do orçamento" : "Adicionar ao orçamento"}
                        </button>
                      ) : (
                        <span className="resolve-minimalista__unavailable">Consulte a equipe</span>
                      )}
                    </div>
                    <details className="resolve-minimalista__details">
                      <summary>Mais detalhes</summary>
                      <p>{servico.descricao}</p>
                      <ul>
                        {servico.incluso.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </details>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="resolve-minimalista__empty">
              <p>
                {carregandoCatalogo
                  ? "Consultando catálogo…"
                  : erroCatalogo
                    ? "Consulte os serviços principais ou tente carregar o catálogo novamente."
                    : "Nenhum serviço encontrado."}
              </p>
              <button type="button" onClick={() => onBuscaChange("")}>
                Limpar busca
              </button>
            </div>
          )}
          {servicos.length > servicosVisiveis.length && (
            <div className="resolve-minimalista__more">
              <p>
                {servicosVisiveis.length} de {servicos.length} serviços
              </p>
              <button type="button" onClick={() => setExibicao({ chave: chaveFiltro, limite: limite + 12 })}>
                Ver mais serviços
              </button>
            </div>
          )}
        </section>

        <section
          className="resolve-minimalista__contact"
          id="contato"
          aria-labelledby="resolve-minimalista-contato-titulo"
        >
          <div>
            <p className="resolve-minimalista__eyebrow">Precisa de orientação?</p>
            <h2 id="resolve-minimalista-contato-titulo">Conte o que precisa resolver.</h2>
          </div>
          <a href="https://wa.me/5565999883320" target="_blank" rel="noreferrer">
            Falar pelo WhatsApp <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>

        <footer className="resolve-minimalista__footer">
          <span>Resolve Casa Nova · Tangará da Serra</span>
          <Link to="/loja-resolve">Ver versão original</Link>
        </footer>
      </main>

      {calcItens.length > 0 && (
        <div className="resolve-minimalista__budget-bar" role="status">
          <div>
            <strong>
              {quantidadeSelecionada} {quantidadeSelecionada === 1 ? "item" : "itens"} no orçamento
            </strong>
            <span>Revise os serviços antes de solicitar atendimento.</span>
          </div>
          <button type="button" onClick={onVerOrcamento}>
            Ver orçamento
          </button>
        </div>
      )}
    </div>
  );
}
