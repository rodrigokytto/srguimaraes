import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./plataforma.css";
import {
  Bot,
  Brain,
  Building2,
  CalendarDays,
  ExternalLink,
  FileInput,
  FileText,
  FolderLock,
  Gavel,
  Glasses,
  Globe,
  HardHat,
  Inbox,
  KanbanSquare,
  Landmark,
  LogOut,
  Menu,
  MessageCircle,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  ShieldCheck,
  Sun,
  UserRound,
  Users,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, guardarTokenPainel, SITE } from "../lib/api";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { useSessaoPainel } from "../lib/useSessaoPainel";
import { Entrar } from "../painel/Painel";

function lerMenu(): boolean {
  try {
    return localStorage.getItem("plataforma-menu") === "recolhido";
  } catch {
    return false;
  }
}

export function Plataforma() {
  const [logado, setLogado] = useSessaoPainel();
  useSeo({ titulo: "Plataforma do grupo" });
  if (!logado) return <Entrar titulo="Plataforma do grupo" aoEntrar={() => setLogado(true)} />;
  return <Moldura aoSair={() => setLogado(false)} />;
}

function Moldura({ aoSair }: { aoSair: () => void }) {
  const site = useSite();
  const navegar = useNavigate();
  const local = useLocation();
  const conteudo = useRef<HTMLElement>(null);
  const [recolhido, setRecolhido] = useState(lerMenu);
  const [abertoCelular, setAbertoCelular] = useState(false);
  const [contagem, setContagem] = useState<{ pendentes: number; pedidos: number } | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a cada troca de tela fecha o menu do celular e recarrega os selos.
  useEffect(() => {
    if (!local.pathname.startsWith("/plataforma")) return;
    setAbertoCelular(false);
    conteudo.current?.focus();
    let vivo = true;
    Promise.all([
      api.imobiliaria.admin.plataforma.sugestoes.listar.query({ site: SITE, status: ["pendente"] }),
      api.imobiliaria.admin.pedidos.listar.query({ site: SITE, status: ["novo"] }),
    ])
      .then(([s, p]) => vivo && setContagem({ pendentes: s.length, pedidos: p.length }))
      .catch(() => vivo && setContagem(null));
    return () => {
      vivo = false;
    };
  }, [local.pathname]);

  const alternarMenu = () => {
    const novo = !recolhido;
    setRecolhido(novo);
    try {
      localStorage.setItem("plataforma-menu", novo ? "recolhido" : "aberto");
    } catch {
      /* sem armazenamento: vale nesta visita */
    }
  };
  const sair = () => {
    guardarTokenPainel(null);
    aoSair();
    navegar("/plataforma");
  };

  return (
    <div className="plat">
      <a href="#conteudo-plataforma" className="pular">
        Ir para o conteúdo
      </a>
      <nav
        id="menu-plataforma"
        aria-label="Menu da plataforma"
        onKeyDown={(e) => {
          if (e.key === "Escape") setAbertoCelular(false);
        }}
        className={`plat-menu ${recolhido ? "recolhido" : ""} ${abertoCelular ? "aberto-celular" : ""}`}
      >
        <Link to="/plataforma" className="plat-marca" title={site.marca.nome}>
          <span className="plat-marca-icone">
            <img src="/marcas/casanova/icone.png" alt="" />
          </span>
          <span className="plat-marca-texto">
            <strong>Plataforma do grupo</strong>
            <span>{site.marca.nome}</span>
          </span>
        </Link>
        <Item para="/plataforma" fim icone={<Sun aria-hidden="true" />} recolhido={recolhido}>
          Hoje
        </Item>
        <Item
          para="/plataforma/agentes"
          icone={<Bot aria-hidden="true" />}
          selo={contagem?.pendentes}
          recolhido={recolhido}
        >
          Agentes e processos
        </Item>
        <Item para="/plataforma/cliente-360" icone={<UserRound aria-hidden="true" />} recolhido={recolhido}>
          Cliente 360
        </Item>
        <Item para="/plataforma/grafo" icone={<Network aria-hidden="true" />} recolhido={recolhido}>
          Grafo
        </Item>
        <Item para="/plataforma/privacidade" icone={<ShieldCheck aria-hidden="true" />} recolhido={recolhido}>
          Privacidade e PLD
        </Item>
        <Item para="/plataforma/portal-clientes" icone={<Landmark aria-hidden="true" />} recolhido={recolhido}>
          Portal e financeiro
        </Item>
        <Item para="/plataforma/atendimento" icone={<MessageCircle aria-hidden="true" />} recolhido={recolhido}>
          Atendimento WhatsApp
        </Item>
        <div className="plat-secao">Imobiliária</div>
        <Item para="/plataforma/site" icone={<Globe aria-hidden="true" />} recolhido={recolhido}>
          Site e portais
        </Item>
        <Item para="/plataforma/funil" icone={<KanbanSquare aria-hidden="true" />} recolhido={recolhido}>
          Funil de atendimento
        </Item>
        <Item para="/plataforma/agenda" icone={<CalendarDays aria-hidden="true" />} recolhido={recolhido}>
          Agenda de visitas
        </Item>
        <Item para="/plataforma/clientes" icone={<Users aria-hidden="true" />} recolhido={recolhido}>
          Contatos do site
        </Item>
        <Item
          para="/plataforma/pedidos"
          icone={<Inbox aria-hidden="true" />}
          selo={contagem?.pedidos}
          seloVerde
          recolhido={recolhido}
        >
          Pedidos
        </Item>
        <Item para="/plataforma/imoveis" icone={<Building2 aria-hidden="true" />} recolhido={recolhido}>
          Imóveis
        </Item>
        <Item para="/plataforma/importar" icone={<FileInput aria-hidden="true" />} recolhido={recolhido}>
          Feed e importação
        </Item>
        <div className="plat-secao">Oportunidades</div>
        <Item para="/plataforma/oportunidades" icone={<Gavel aria-hidden="true" />} recolhido={recolhido}>
          Radar de oportunidades
        </Item>
        <Item para="/plataforma/leiloes" icone={<Gavel aria-hidden="true" />} recolhido={recolhido}>
          Leilões e vendas de banco
        </Item>
        <a href="/" target="_blank" rel="noreferrer" title={recolhido ? "Ver o site" : undefined}>
          <ExternalLink aria-hidden="true" />
          <span className="rotulo">Ver o site</span>
        </a>
        <div className="plat-secao">Cérebro e documentos</div>
        <Item para="/plataforma/cerebro" icone={<Brain aria-hidden="true" />} recolhido={recolhido}>
          Cérebro e IA
        </Item>
        <Item para="/plataforma/automacoes" icone={<Bot aria-hidden="true" />} recolhido={recolhido}>
          Automações e execuções
        </Item>
        <Item para="/plataforma/usuarios" icone={<Users aria-hidden="true" />} recolhido={recolhido}>
          Usuários e permissões
        </Item>
        <Item para="/plataforma/dados" icone={<Network aria-hidden="true" />} recolhido={recolhido}>
          Dados e grafo
        </Item>
        <Item para="/plataforma/fiscal" icone={<FileText aria-hidden="true" />} recolhido={recolhido}>
          NFS-e e recibos
        </Item>
        <Item para="/plataforma/integracoes" icone={<Plug aria-hidden="true" />} recolhido={recolhido}>
          Integrações
        </Item>
        <Item para="/plataforma/documentos" icone={<FolderLock aria-hidden="true" />} recolhido={recolhido}>
          Documentos
        </Item>
        <div className="plat-secao">Ótica</div>
        <Item para="/plataforma/otica" icone={<Glasses aria-hidden="true" />} recolhido={recolhido}>
          Ótica
        </Item>
        <div className="plat-secao">Construtora</div>
        <Item para="/plataforma/construtora" icone={<HardHat aria-hidden="true" />} recolhido={recolhido}>
          Obras
        </Item>
        <div className="plat-secao">Crédito</div>
        <Item para="/plataforma/credito" icone={<Landmark aria-hidden="true" />} recolhido={recolhido}>
          Mesa de crédito
        </Item>
        <div className="plat-rodape">
          <button
            type="button"
            className="plat-item"
            onClick={alternarMenu}
            aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
          >
            {recolhido ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
            <span className="rotulo">Recolher menu</span>
          </button>
          <button type="button" className="plat-item" onClick={sair}>
            <LogOut aria-hidden="true" />
            <span className="rotulo">Sair</span>
          </button>
        </div>
      </nav>
      <main className="plat-conteudo" id="conteudo-plataforma" tabIndex={-1} ref={conteudo}>
        <button
          type="button"
          className="plat-botao sec peq plat-botao-menu"
          onClick={() => setAbertoCelular(!abertoCelular)}
          aria-controls="menu-plataforma"
          aria-expanded={abertoCelular}
        >
          <Menu aria-hidden="true" /> Menu
        </button>
        <Outlet />
      </main>
    </div>
  );
}

function Item(props: {
  para: string;
  icone: ReactNode;
  children: ReactNode;
  fim?: boolean;
  selo?: number;
  seloVerde?: boolean;
  recolhido: boolean;
}) {
  return (
    <NavLink
      to={props.para}
      end={props.fim}
      className={({ isActive }) => (isActive ? "ativo" : "")}
      title={props.recolhido ? String(props.children) : undefined}
    >
      {props.icone}
      <span className="rotulo">{props.children}</span>
      {!!props.selo && <span className={`plat-selo ${props.seloVerde ? "verde" : ""}`}>{props.selo}</span>}
    </NavLink>
  );
}
