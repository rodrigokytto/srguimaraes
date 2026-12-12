import { Heart, Menu, MessageCircle, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useFavoritos } from "../lib/favoritos";
import { linkWhatsApp, telefone } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { Logo } from "./Logo";

/**
 * Menu principal. No computador cabem só os atalhos de busca e anúncio: com os 9 itens o botão do WhatsApp ficava
 * fora da tela. "A imobiliária" e "Área do cliente" ficam no menu do celular, no ícone de conta e no rodapé.
 */
const LINKS: { para: string; texto: string; soMenuCelular?: boolean }[] = [
  { para: "/imoveis?finalidade=venda", texto: "Comprar" },
  { para: "/imoveis?finalidade=aluguel", texto: "Alugar" },
  { para: "/consorcios", texto: "Consórcios" },
  { para: "/descobrir", texto: "Minha seleção" },
  { para: "/financiamento", texto: "Financiamento" },
  { para: "/quanto-vale", texto: "Quanto vale?" },
  { para: "/anunciar", texto: "Anunciar" },
  { para: "/loja-resolve", texto: "Serviços" },
  { para: "/a-imobiliaria", texto: "A imobiliária", soMenuCelular: true },
  { para: "/cliente", texto: "Área do cliente", soMenuCelular: true },
];

export function Cabecalho() {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const ehGama = !ehGuimaraes && (site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama"));
  const { lista } = useFavoritos();
  const [aberto, setAberto] = useState(false);
  const local = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: fecha o menu quando a rota ou os filtros mudam.
  useEffect(() => setAberto(false), [local.pathname, local.search]);
  const whats = linkWhatsApp(site.contatos.whatsappPlantao, `Olá! Vim pelo site da ${site.marca.nome}.`);
  const ativo = (para: string) => {
    const [caminho, busca] = para.split("?");
    return local.pathname === caminho && (!busca || local.search.includes(busca));
  };

  const linksVisiveis = LINKS.filter((l) => {
    if (ehGuimaraes && l.para.includes("aluguel")) return false;
    if (ehGama && (l.para.includes("resolve") || l.texto === "Serviços")) return false;
    if (!ehGama && l.para.includes("consorcio")) return false;
    return true;
  }).map((l) => {
    if (ehGuimaraes && l.para === "/a-imobiliaria") {
      return { ...l, texto: "A construtora" };
    }
    return l;
  });

  return (
    <header className="cabecalho">
      <div className="faixa-topo">
        <div className="conteudo faixa-topo-linha">
          <span>{site.marca.creci}</span>
          <span className="so-desktop">
            Vendas {telefone(site.contatos.telefoneFixo || site.contatos.whatsappVendas)}
            {site.contatos.whatsappLocacao
              ? ` · Locação ${telefone(site.contatos.whatsappLocacao)}`
              : ehGuimaraes
                ? ` · Construção & Obras ${telefone(site.contatos.whatsappPlantao)}`
                : ""}
          </span>
        </div>
      </div>
      <div className="conteudo cabecalho-linha">
        <Link to="/" className="cabecalho-logo">
          <Logo />
        </Link>
        <nav
          className={`menu ${aberto ? "aberto" : ""}`}
          aria-label="Principal"
          id="menu-publico"
          onKeyDown={(e) => {
            if (e.key === "Escape") setAberto(false);
          }}
        >
          {linksVisiveis.map((l) => (
            <NavLink
              key={l.para}
              to={l.para}
              className={() =>
                [ativo(l.para) ? "ativo" : "", l.soMenuCelular ? "so-menu-celular" : ""].join(" ").trim()
              }
            >
              {l.texto}
            </NavLink>
          ))}
        </nav>
        <div className="cabecalho-acoes">
          <Link to="/cliente" className="icone-botao so-desktop" aria-label="Área do cliente" title="Área do cliente">
            <UserRound aria-hidden="true" />
          </Link>
          <Link to="/favoritos" className="icone-botao" aria-label={`Favoritos (${lista.length})`}>
            <Heart aria-hidden="true" />
            {lista.length > 0 && <span className="contador">{lista.length}</span>}
          </Link>
          {whats && (
            <a className="botao botao-whats so-desktop" href={whats} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" /> WhatsApp
            </a>
          )}
          <button
            type="button"
            className="icone-botao so-celular"
            aria-controls="menu-publico"
            aria-expanded={aberto}
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
            onClick={() => setAberto(!aberto)}
          >
            {aberto ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
