import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Hammer,
  HardHat,
  MapPin,
  Paintbrush,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  SunMedium,
  Umbrella,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { ServicoResolve } from "../../lib/catalogoServicosStorage";
import type { BairroTga } from "../../lib/cepsTangara";
import { obterFotoServico } from "./fotosServicos";
import "./LojaResolveModerna.css";

interface LojaResolveModernaProps {
  servicos: ServicoResolve[];
  busca: string;
  categoriaAtiva: string;
  calcItens: Array<{ id: string; qtd: number }>;
  bairros?: BairroTga[];
  bairroSelecionado?: BairroTga;
  onBairroChange?: (bairroId: string) => void;
  onBuscaChange: (valor: string) => void;
  onCategoriaChange: (categoria: string) => void;
  onAlternarServico: (servico: ServicoResolve) => void;
  onVerOrcamento: () => void;
  servicoPodeSerAdicionado?: (servico: ServicoResolve) => boolean;
  carregandoCatalogo: boolean;
  erroCatalogo: boolean;
  onTentarCatalogo: () => void;
}

export const CATEGORIAS_MODERNAS = [
  { id: "todas", label: "Todos os serviços", icone: Sparkles },
  { id: "climatizacao", label: "Ar-Condicionado & Climatização", icone: SunMedium },
  { id: "eletrica", label: "Elétrica & Padrão Energisa", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & SAMAE", icone: Droplets },
  { id: "telhados_calhas", label: "Telhados & Calhas", icone: Umbrella },
  { id: "poco_bomba", label: "Poço & Bombas", icone: Flame },
  { id: "decks_madeira", label: "Decks & Piscinas", icone: Hammer },
  { id: "marcenaria", label: "Marcenaria & Móveis", icone: Building2 },
  { id: "pintura", label: "Pintura & Texturas", icone: Paintbrush },
  { id: "limpeza_pressao", label: "Limpeza VAP & Caixas", icone: Sparkles },
  { id: "seguranca", label: "Cercas & CFTV", icone: ShieldCheck },
  { id: "montagem", label: "Fechaduras & Montagem", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: CheckCircle2 },
  { id: "sinapi_obras", label: "Obras SINAPI-MT", icone: HardHat },
] as const;

function formatarReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function descricaoLimpa(descricao: string): string {
  const limpa = descricao.replace(/· Código:.*$/i, "").trim();
  if (limpa.length <= 130) return limpa;
  return `${limpa.slice(0, 127).trimEnd()}…`;
}

export default function LojaResolveModerna({
  servicos,
  busca,
  categoriaAtiva,
  calcItens,
  bairros,
  bairroSelecionado,
  onBairroChange,
  onBuscaChange,
  onCategoriaChange,
  onAlternarServico,
  onVerOrcamento,
  servicoPodeSerAdicionado = () => true,
  carregandoCatalogo,
  erroCatalogo,
  onTentarCatalogo,
}: LojaResolveModernaProps) {
  const chaveFiltro = JSON.stringify([busca, categoriaAtiva]);
  const [limiteExibicao, setLimiteExibicao] = useState({ chave: chaveFiltro, limite: 12 });
  const limite = limiteExibicao.chave === chaveFiltro ? limiteExibicao.limite : 12;
  const servicosVisiveis = servicos.slice(0, limite);
  const quantidadeSelecionada = calcItens.reduce((total, item) => total + item.qtd, 0);

  // Calcular valor preliminar dos itens no orçamento
  const valorTotalPreliminar = useMemo(() => {
    return calcItens.reduce((total, item) => {
      const srv = servicos.find((s) => s.id === item.id);
      return total + (srv?.preco ?? 0) * item.qtd;
    }, 0);
  }, [calcItens, servicos]);

  // Contagem de serviços por categoria
  const contagemPorCategoria = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const s of servicos) {
      mapa.set(s.categoria, (mapa.get(s.categoria) ?? 0) + 1);
    }
    return mapa;
  }, [servicos]);

  return (
    <div className="resolve-moderna" data-testid="loja-resolve-moderna">
      {/* 1. Barra de versão e navegação */}
      <div className="resolve-moderna__topbar">
        <div className="resolve-moderna__topbar-brand">
          <span>Resolve Guimarães Tangará</span>
          <span className="resolve-moderna__topbar-tag">Versão 2 · Moderna</span>
        </div>
        <div className="resolve-moderna__topbar-switch">
          <span>Alternar layout:</span>
          <Link to="/loja-resolve1">Minimalista (/loja-resolve1)</Link>
          <Link to="/loja-resolve">Clássica (/loja-resolve)</Link>
        </div>
      </div>

      {/* 2. Header moderno sticky estilo QuintoAndar */}
      <header className="resolve-moderna__header">
        <div className="resolve-moderna__header-esquerda">
          <Link to="/loja-resolve2" className="resolve-moderna__marca" aria-label="Resolve Guimarães">
            <img src="/assets/logo-resolve.png" alt="Resolve Guimarães" />
          </Link>
          {bairroSelecionado && (
            <div className="resolve-moderna__local-pill">
              <MapPin size={15} aria-hidden="true" />
              <span>{bairroSelecionado.nome}</span>
            </div>
          )}
        </div>

        <nav className="resolve-moderna__nav" aria-label="Navegação do catálogo">
          <a href="#catalogo">Catálogo</a>
          <a href="#como-funciona">Como funciona</a>
          <a href="#garantia">Garantia 90 dias</a>
          <a
            href="https://wa.me/5565996604681?text=Ol%C3%A1!%20Vim%20pela%20Loja%20Resolve%20Casa%20Nova."
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp Plantão
          </a>
        </nav>

        {calcItens.length > 0 && (
          <button
            className="resolve-moderna__header-cart"
            type="button"
            onClick={onVerOrcamento}
            aria-label="Revisar orçamento"
          >
            <ShoppingBag size={17} aria-hidden="true" />
            <span>Orçamento</span>
            <span className="resolve-moderna__header-badge">{quantidadeSelecionada}</span>
          </button>
        )}
      </header>

      {/* 3. Hero acolhedor estilo Airbnb */}
      <section className="resolve-moderna__hero">
        <span className="resolve-moderna__hero-eyebrow">
          <Sparkles size={14} aria-hidden="true" /> Manutenção & Reformas em Tangará da Serra
        </span>
        <h1 className="resolve-moderna__hero-titulo">Cuidar da sua casa nunca foi tão simples.</h1>
        <p className="resolve-moderna__hero-subtitulo">
          Instalações, reparos e reformas com técnicos locais verificados, tabela de preços transparente SINAPI e
          garantia formal de 90 dias.
        </p>

        {/* Barra de Pesquisa Flutuante Segmentada (Airbnb) */}
        <div className="resolve-moderna__searchbar-wrapper">
          <div className="resolve-moderna__searchbar">
            {/* Bloco 1: Busca textual */}
            <div className="resolve-moderna__search-bloco">
              <span className="resolve-moderna__search-label">Serviço ou reparo</span>
              <div className="resolve-moderna__search-input-wrap">
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => onBuscaChange(e.target.value)}
                  placeholder="Ex.: ar split, chuveiro, pintura..."
                  aria-label="Buscar serviço"
                />
              </div>
            </div>

            {/* Bloco 2: Categoria */}
            <div className="resolve-moderna__search-bloco">
              <span className="resolve-moderna__search-label">Categoria</span>
              <div className="resolve-moderna__search-input-wrap">
                <select
                  value={categoriaAtiva}
                  onChange={(e) => onCategoriaChange(e.target.value)}
                  aria-label="Selecionar categoria"
                >
                  {CATEGORIAS_MODERNAS.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bloco 3: Bairro de Tangará */}
            <div className="resolve-moderna__search-bloco">
              <span className="resolve-moderna__search-label">Bairro em Tangará</span>
              <div className="resolve-moderna__search-input-wrap">
                <select
                  value={bairroSelecionado?.id ?? "centro"}
                  onChange={(e) => onBairroChange?.(e.target.value)}
                  aria-label="Selecionar bairro em Tangará da Serra"
                >
                  {(bairros ?? []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nome} {b.taxaDeslocamento > 0 ? `(+R$ ${b.taxaDeslocamento})` : "(Centro)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Botão de ação */}
            <button
              className="resolve-moderna__search-btn"
              type="button"
              onClick={() => {
                const el = document.getElementById("catalogo");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Search size={16} aria-hidden="true" />
              <span>Ver Serviços</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Carrossel de Pills de Categorias (Estilo Airbnb) */}
      <section className="resolve-moderna__categorias-container">
        <div className="resolve-moderna__categorias-scroll">
          {CATEGORIAS_MODERNAS.map((cat) => {
            const Icone = cat.icone;
            const ativa = categoriaAtiva === cat.id;
            const contagem = cat.id === "todas" ? servicos.length : (contagemPorCategoria.get(cat.id) ?? 0);
            return (
              <button
                key={cat.id}
                type="button"
                className={
                  ativa ? "resolve-moderna__cat-pill resolve-moderna__cat-pill--ativa" : "resolve-moderna__cat-pill"
                }
                onClick={() => onCategoriaChange(cat.id)}
              >
                <Icone size={16} aria-hidden="true" />
                <span>{cat.label}</span>
                {contagem > 0 && <span className="resolve-moderna__cat-count">{contagem}</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Catálogo com Cards Fotográficos Estilo QuintoAndar */}
      <main className="resolve-moderna__catalogo" id="catalogo">
        <div className="resolve-moderna__catalogo-header">
          <div>
            <h2 className="resolve-moderna__catalogo-titulo">Serviços Disponíveis em Tangará da Serra</h2>
            <p className="resolve-moderna__catalogo-sub">
              Preços tabelados com base oficial SINAPI-MT e materiais de primeira linha.
            </p>
          </div>
          {carregandoCatalogo && (
            <span style={{ fontSize: 13, color: "var(--resolve-cor-texto-mutado)" }}>
              Carregando catálogo complementar…
            </span>
          )}
        </div>

        {erroCatalogo && (
          <div style={{ padding: 16, background: "#fee2e2", borderRadius: 12, marginBottom: 20 }}>
            <span>Não foi possível carregar alguns itens adicionais.</span>
            <button
              type="button"
              onClick={onTentarCatalogo}
              style={{ marginLeft: 12, fontWeight: 600, color: "#991b1b" }}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {servicosVisiveis.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <h3>Nenhum serviço encontrado para essa busca.</h3>
            <p style={{ color: "var(--resolve-cor-texto-mutado)" }}>
              Tente limpar os filtros ou selecionar outra categoria.
            </p>
            <button
              type="button"
              className="resolve-moderna__search-btn"
              onClick={() => {
                onBuscaChange("");
                onCategoriaChange("todas");
              }}
              style={{ margin: "16px auto" }}
            >
              Limpar busca e ver todos
            </button>
          </div>
        ) : (
          <div className="resolve-moderna__grid">
            {servicosVisiveis.map((servico) => {
              const selecionado = calcItens.some((item) => item.id === servico.id);
              const podeAdicionar = servicoPodeSerAdicionado(servico);
              const foto = obterFotoServico(servico.id, servico.categoria);

              return (
                <article className="resolve-moderna__card" key={servico.id} data-servico-id={servico.id}>
                  {/* Foto de alta qualidade (16:10) */}
                  <div className="resolve-moderna__card-midia">
                    <img
                      className="resolve-moderna__card-img"
                      src={foto.url}
                      alt={foto.alt}
                      loading="lazy"
                      onError={(e) => {
                        // Fallback suave caso haja falha de carregamento externo
                        (e.target as HTMLImageElement).src =
                          "https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80";
                      }}
                    />
                    <span className="resolve-moderna__card-badge-categoria">{servico.categoriaNome}</span>
                    <span className="resolve-moderna__card-badge-garantia">
                      <ShieldCheck size={13} aria-hidden="true" /> 90d
                    </span>
                  </div>

                  {/* Corpo do card */}
                  <div className="resolve-moderna__card-corpo">
                    <h3 className="resolve-moderna__card-titulo">{servico.titulo}</h3>
                    <p className="resolve-moderna__card-descricao">{descricaoLimpa(servico.descricao)}</p>

                    {/* Itens inclusos de destaque */}
                    <div className="resolve-moderna__card-incluso">
                      <div className="resolve-moderna__card-item-incluso">
                        <Check size={14} aria-hidden="true" />
                        <span>Mão de obra com teste de conformidade</span>
                      </div>
                      <div className="resolve-moderna__card-item-incluso">
                        <Check size={14} aria-hidden="true" />
                        <span>Garantia formal de 90 dias e Nota Fiscal</span>
                      </div>
                      {servico.tempoEstimado && (
                        <div className="resolve-moderna__card-item-incluso">
                          <Clock size={13} color="var(--resolve-cor-texto-mutado)" aria-hidden="true" />
                          <span>Duração média: {servico.tempoEstimado}</span>
                        </div>
                      )}
                    </div>

                    {/* Rodapé com Preço e Botão QuintoAndar */}
                    <div className="resolve-moderna__card-rodape">
                      <div className="resolve-moderna__card-preco-wrap">
                        <span className="resolve-moderna__card-preco-label">A partir de</span>
                        <span className="resolve-moderna__card-preco-valor">{formatarReais(servico.preco)}</span>
                        {servico.unidade && (
                          <span className="resolve-moderna__card-preco-unidade">
                            por {servico.unidade.toLowerCase()}
                          </span>
                        )}
                      </div>

                      {podeAdicionar && (
                        <button
                          type="button"
                          className={
                            selecionado
                              ? "resolve-moderna__card-btn resolve-moderna__card-btn--selecionado"
                              : "resolve-moderna__card-btn"
                          }
                          onClick={() => onAlternarServico(servico)}
                          aria-label={
                            selecionado
                              ? `Remover ${servico.titulo} do orçamento`
                              : `Adicionar ${servico.titulo} ao orçamento`
                          }
                        >
                          {selecionado ? (
                            <>
                              <Check size={15} aria-hidden="true" />
                              <span>No orçamento</span>
                            </>
                          ) : (
                            <span>+ Adicionar</span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Botão carregar mais */}
        {servicos.length > limite && (
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <button
              type="button"
              className="resolve-moderna__card-btn"
              style={{ padding: "12px 28px", fontSize: 15 }}
              onClick={() =>
                setLimiteExibicao((prev) => ({
                  chave: chaveFiltro,
                  limite: prev.limite + 12,
                }))
              }
            >
              Carregar mais serviços ({servicos.length - limite} restantes)
            </button>
          </div>
        )}
      </main>

      {/* 6. Como funciona a Resolve (3 Pilares QuintoAndar) */}
      <section className="resolve-moderna__como-funciona" id="como-funciona">
        <div className="resolve-moderna__como-funciona-inner">
          <span className="resolve-moderna__hero-eyebrow">Segurança e Agilidade</span>
          <h2 style={{ fontSize: 28, fontWeight: 800, margin: "8px 0 12px" }}>Como funciona a Resolve Guimarães?</h2>
          <p style={{ color: "var(--resolve-cor-texto-mutado)", maxWidth: 640, margin: "0 auto" }}>
            Transparência do primeiro clique até a conclusão do serviço na sua residência ou empresa.
          </p>

          <div className="resolve-moderna__como-funciona-grid">
            <div className="resolve-moderna__passo-card">
              <div className="resolve-moderna__passo-numero">1</div>
              <h3>Escolha no Catálogo</h3>
              <p>Adicione os serviços que você precisa e veja a estimativa clara de valores antes de chamar.</p>
            </div>
            <div className="resolve-moderna__passo-card">
              <div className="resolve-moderna__passo-numero">2</div>
              <h3>Agende pelo WhatsApp</h3>
              <p>
                Nosso plantão confirma o horário de atendimento no seu bairro em Tangará da Serra com técnico próprio.
              </p>
            </div>
            <div className="resolve-moderna__passo-card">
              <div className="resolve-moderna__passo-numero">3</div>
              <h3>Garantia e Nota Fiscal</h3>
              <p>Serviço executado com excelência, nota fiscal emitida e garantia de 90 dias em contrato.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Floating Dock / Barra Inferior Fixa (Sticky Cart) */}
      {calcItens.length > 0 && (
        <section className="resolve-moderna__floating-dock" aria-label="Orçamento rápido">
          <div className="resolve-moderna__dock-info">
            <span className="resolve-moderna__dock-count">{quantidadeSelecionada}</span>
            <span className="resolve-moderna__dock-label">
              Estimativa: <span className="resolve-moderna__dock-valor">{formatarReais(valorTotalPreliminar)}</span>
            </span>
          </div>
          <button type="button" className="resolve-moderna__dock-btn" onClick={onVerOrcamento}>
            <span>Ver Orçamento Completo</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      )}

      {/* 8. Rodapé Moderno */}
      <footer className="resolve-moderna__footer" id="garantia">
        <div className="resolve-moderna__footer-inner">
          <div className="resolve-moderna__footer-top">
            <div className="resolve-moderna__footer-marca">
              <img src="/assets/logo-resolve.png" alt="Resolve Guimarães" />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Tangará da Serra · MT</span>
            </div>
            <div className="resolve-moderna__footer-links-versoes">
              <span>Opções de visualização da loja:</span>
              <Link to="/loja-resolve2" style={{ textDecoration: "underline" }}>
                Moderna com fotos (/loja-resolve2)
              </Link>
              <span>·</span>
              <Link to="/loja-resolve1">Minimalista (/loja-resolve1)</Link>
              <span>·</span>
              <Link to="/loja-resolve">Clássica (/loja-resolve)</Link>
            </div>
          </div>

          <div className="resolve-moderna__footer-bottom">
            <span>
              © {new Date().getFullYear()} Resolve Guimarães · Unidade oficial do Grupo Guimarães Construtora.
            </span>
            <span>Plantão WhatsApp: (65) 99660-4681 · Atendimento das 07h às 19h</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
