import { ProvedorAmbiente, temPermissao, useAmbiente } from "../lib/ambiente";
import { GuardiaoEdicoes } from "../pwa/ProtecaoSaida";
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
  FileSearch,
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
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, guardarTokenPainel, MODO_ESTATICO, SITE } from "../lib/api";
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
  return (
    <ProvedorAmbiente>
      <Moldura aoSair={() => setLogado(false)} />
    </ProvedorAmbiente>
  );
}

function Moldura({ aoSair }: { aoSair: () => void }) {
  const site = useSite();
  const navegar = useNavigate();
  const local = useLocation();
  const conteudo = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const ambiente = useAmbiente();
  const [celular, setCelular] = useState(() => window.matchMedia("(max-width: 1100px), (any-pointer: coarse)").matches);
  const [recolhido, setRecolhido] = useState(lerMenu);
  const [abertoCelular, setAbertoCelular] = useState(false);
  const [contagem, setContagem] = useState<{ pendentes: number; pedidos: number } | null>(null);

  useEffect(() => {
    if (
      !ambiente ||
      temPermissao(ambiente, "imobiliaria.ler") ||
      !["/plataforma", "/plataforma/"].includes(local.pathname)
    )
      return;
    const destinos = [
      ["otica.ler", "/plataforma/otica"],
      ["construtora.ler", "/plataforma/construtora"],
      ["fiscal.ler", "/plataforma/fiscal"],
      ["pessoas.ler", "/plataforma/cliente-360"],
    ] as const;
    const destino = destinos.find(([permissao]) => temPermissao(ambiente, permissao));
    if (destino) navegar(destino[1], { replace: true });
  }, [ambiente, local.pathname, navegar]);

  // Tablets de toque, inclusive iPad em paisagem, usam menu sobreposto.
  // Também fecha ao mudar somente o painel/query, sem trocar o caminho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave da navegação dispara o fechamento mesmo sem ser lida no efeito.
  useEffect(() => {
    setAbertoCelular(false);
    conteudo.current?.focus();
  }, [local.key]);

  useEffect(() => {
    if (!local.pathname.startsWith("/plataforma")) return;
    if (!ambiente || !temPermissao(ambiente, "imobiliaria.lead.ler") || !temPermissao(ambiente, "imobiliaria.ler")) {
      setContagem(null);
      return;
    }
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
  }, [local.pathname, ambiente]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1100px), (any-pointer: coarse)");
    const mudar = () => {
      setCelular(media.matches);
      setAbertoCelular(false);
    };
    media.addEventListener("change", mudar);
    return () => media.removeEventListener("change", mudar);
  }, []);
  useEffect(() => {
    const nav = menu.current,
      main = conteudo.current;
    if (!nav || !main) return;
    nav.inert = celular && !abertoCelular;
    main.inert = celular && abertoCelular;
    if (!celular || !abertoCelular) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focaveis = () =>
      [...nav.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),[tabindex="0"]')].filter(
        (e) => e.getClientRects().length > 0,
      );
    focaveis()[0]?.focus();
    const teclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setAbertoCelular(false);
      }
      if (e.key !== "Tab") return;
      const lista = focaveis(),
        primeiro = lista[0],
        ultimo = lista.at(-1);
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo?.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro?.focus();
      }
    };
    document.addEventListener("keydown", teclado);
    return () => {
      document.removeEventListener("keydown", teclado);
      document.body.style.overflow = overflowAnterior;
      main.inert = false;
      nav.inert = false;
      botaoMenu.current?.focus();
    };
  }, [celular, abertoCelular]);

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
    if (!window.dispatchEvent(new Event("casanova-antes-sair", { cancelable: true }))) return;
    guardarTokenPainel(null);
    aoSair();
    navegar("/plataforma");
  };

  return (
    <div className="plat">
      {!MODO_ESTATICO && <GuardiaoEdicoes />}
      <a href="#conteudo-plataforma" className="pular">
        Ir para o conteúdo
      </a>
      <nav
        id="menu-plataforma"
        ref={menu}
        aria-hidden={celular && !abertoCelular ? true : undefined}
        aria-label="Menu da plataforma"
        onKeyDown={(e) => {
          if (e.key === "Escape") setAbertoCelular(false);
        }}
        className={`plat-menu ${recolhido ? "recolhido" : ""} ${abertoCelular ? "aberto-celular" : ""}`}
      >
        {celular && (
          <button type="button" className="plat-botao sec" onClick={() => setAbertoCelular(false)}>
            Fechar menu
          </button>
        )}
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
        <Item para="/plataforma/captacao" icone={<UserRound aria-hidden="true" />} recolhido={recolhido}>
          Captação pelo celular
        </Item>
        <Item para="/plataforma/cliente-360" icone={<UserRound aria-hidden="true" />} recolhido={recolhido}>
          Cliente 360
        </Item>
        <Item para="/plataforma/estudio-videos" icone={<Building2 aria-hidden="true" />} recolhido={recolhido}>
          Estúdio de vídeos
        </Item>
        <Item para="/plataforma/operacao-imobiliaria" icone={<Building2 aria-hidden="true" />} recolhido={recolhido}>
          Operação imobiliária
        </Item>
        <Item para="/plataforma/demanda" icone={<TrendingUp aria-hidden="true" />} recolhido={recolhido}>
          Radar de demanda
        </Item>
        <Item para="/plataforma/grafo" icone={<Network aria-hidden="true" />} recolhido={recolhido}>
          Grafo
        </Item>
        <Item para="/plataforma/mercado" icone={<TrendingUp aria-hidden="true" />} recolhido={recolhido}>
          Mercado do dia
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
        <Item para="/plataforma/negocios" icone={<Building2 aria-hidden="true" />} recolhido={recolhido}>
          Central de negócios
        </Item>
        <Item para="/plataforma/oportunidades" icone={<Gavel aria-hidden="true" />} recolhido={recolhido}>
          Radar de oportunidades
        </Item>
        <a href="/" target="_blank" rel="noreferrer" title={recolhido ? "Ver o site" : undefined}>
          <ExternalLink aria-hidden="true" />
          <span className="rotulo">Ver o site</span>
        </a>
        <div className="plat-secao">Cérebro e documentos</div>
        <Item para="/plataforma/conhecimento" icone={<Brain aria-hidden="true" />} recolhido={recolhido}>
          Base de documentos
        </Item>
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
        <div className="plat-secao">Crédito e construção</div>
        <Item para="/plataforma/construtora" icone={<HardHat aria-hidden="true" />} recolhido={recolhido}>
          Obras
        </Item>
        <Item para="/plataforma/credito" icone={<Landmark aria-hidden="true" />} recolhido={recolhido}>
          Mesa de crédito
        </Item>
        <Item para="/plataforma/analise-credito" icone={<FileSearch aria-hidden="true" />} recolhido={recolhido}>
          Análise de crédito
        </Item>
        <div className="plat-rodape">
          {ambiente && (
            <small className="plat-versao" title={ambiente.revisao}>
              Versão{" "}
              {ambiente.commit === "nao-informado" || ambiente.commit === "desconhecida"
                ? "sem identificação do commit"
                : ambiente.commit.slice(0, 8)}{" "}
              · {ambiente.revisao}
            </small>
          )}
          <button
            type="button"
            className="plat-item"
            onClick={() => (celular ? setAbertoCelular(false) : alternarMenu())}
            aria-label={celular ? "Fechar menu" : recolhido ? "Expandir menu" : "Recolher menu"}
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
      {celular && abertoCelular && (
        <button
          type="button"
          className="plat-fundo-menu"
          tabIndex={-1}
          aria-label="Fechar menu"
          onClick={() => setAbertoCelular(false)}
        />
      )}
      <main className="plat-conteudo" id="conteudo-plataforma" tabIndex={-1} ref={conteudo}>
        <button
          type="button"
          className="plat-botao sec peq plat-botao-menu"
          ref={botaoMenu}
          onClick={() => setAbertoCelular(!abertoCelular)}
          aria-controls="menu-plataforma"
          aria-expanded={abertoCelular}
        >
          <Menu aria-hidden="true" /> Menu
        </button>
        {!ambiente && (local.pathname.includes("/documentos") || local.pathname.includes("/analise-credito")) ? (
          <p role="status">Consultando módulos disponíveis…</p>
        ) : ambiente &&
          ((local.pathname.includes("/documentos") && !ambiente.modulos.includes("documentos")) ||
            (local.pathname.includes("/analise-credito") && !ambiente.modulos.includes("credito"))) ? (
          <section className="grupo-cartao" aria-label="Módulo aguardando ativação">
            <h1>{local.pathname.includes("/documentos") ? "Central de documentos" : "Análise de crédito"}</h1>
            <p>
              Ativação pendente: armazenamento privado de documentos e módulos Documentos/Crédito devem ser configurados
              juntos.
            </p>
            <p>A mesa de crédito do portal e suas propostas continuam disponíveis.</p>
            <Link to="/plataforma/credito">Abrir mesa de crédito</Link>
          </section>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

/** Permissão de leitura exigida por tela (primeiro trecho que casar com o endereço). */
const PERMISSAO_DA_TELA: [string, string][] = [
  ["/negocios", "crm.comercial.ler"],
  ["/conhecimento", "ia.documentos.ler"],
  ["/cerebro", "ia.ler"],
  ["/cliente-360", "pessoas.ler"],
  ["/captacao", "crm.ficha.captar"],
  ["/usuarios", "acesso.gerenciar"],
  ["/fiscal", "fiscal.ler"],
  ["/integracoes", "integracoes.ler"],
  ["/dados", "dados.ler"],
  ["/automacoes", "automacao.ler"],
  ["/otica", "otica.ler"],
  ["/construtora", "construtora.ler"],
  ["/portal-clientes", "portal.gerenciar"],
  ["/atendimento", "canais.ler"],
  ["/documentos", "documentos.ler"],
  ["/credito", "portal.financeiro"],
  ["/analise-credito", "credito.ler"],
  ["/oportunidades", "leiloes.ler"],
];
function Item(props: {
  para: string;
  icone: ReactNode;
  children: ReactNode;
  fim?: boolean;
  selo?: number;
  seloVerde?: boolean;
  recolhido: boolean;
}) {
  const ambiente = useAmbiente();
  // Item só aparece para quem tem a permissão de leitura da tela (o servidor confere de novo em cada chamada).
  const permissao = PERMISSAO_DA_TELA.find(([trecho]) => props.para.includes(trecho))?.[1] ?? "imobiliaria.ler";
  if (ambiente && !temPermissao(ambiente, permissao)) return null;
  // Módulo desligado nesta instalação (MODULOS_HABILITADOS): a tela some do menu em vez de dar erro.
  const modulo = permissao.split(".")[0] ?? "";
  if (ambiente && modulo !== "acesso" && !ambiente.modulos.includes(modulo)) return null;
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
