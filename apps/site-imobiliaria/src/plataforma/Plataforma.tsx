import { ProvedorAmbiente, temPermissao, useAmbiente } from "../lib/ambiente";
import ProtecaoInterface from "../pwa/FalhaInterface";
import InstalacaoPwa from "../pwa/InstalacaoPwa";
import { GuardiaoEdicoes } from "../pwa/ProtecaoSaida";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./plataforma.css";
import "./ux-movel.css";
import {
  Briefcase,
  Calculator,
  ClipboardCheck,
  HardHat,
  Home,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AssistenteFlutuanteIaGuimaraes } from "../components/AssistenteFlutuanteIaGuimaraes";
import { api, guardarTokenPainel, lerTokenPainel, MODO_ESTATICO, SITE } from "../lib/api";
import { ehGamaPatrimonial, ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { ehPedidoResolve } from "../lib/resolveStorage";
import { useSeo } from "../lib/seo";
import { useSessaoPainel } from "../lib/useSessaoPainel";
import { Entrar } from "../painel/Painel";
import {
  BotaoBusca,
  BuscaTelas,
  CartaoUsuario,
  Dominio,
  gravarGuardado,
  ItemMenu,
  lerGuardado,
  Recentes,
  SeletorModulo,
  type Selos,
  type SessaoUsuario,
} from "./MenuModular";
import {
  caminhoCompleto,
  DOMINIO_OUTROS,
  dominioDaSecao,
  entradaSemHoje,
  type ModuloMontado,
  moduloAtivo,
  montarMenu,
  ROTULOS_GUIMARAES,
  registrarRecente,
  secaoDaRota,
  telaInicial,
} from "./navegacao";
import { INICIO_SECTIONS, type NavSection } from "./navigation.config";

const CHAVE_MODULO = "plataforma-modulo";
const CHAVE_FECHADOS = "plataforma-dominios-fechados";
const CHAVE_RECENTES = "plataforma-recentes";
const CHAVE_FAVORITOS = "plataforma-favoritos";

function lerMenu(): boolean {
  try {
    const salvo = localStorage.getItem("plataforma-menu");
    if (salvo === "recolhido") return true;
    if (salvo === "aberto") return false;
  } catch {
    /* sem armazenamento */
  }
  // Padrão: menu lateral recolhido (ícone + rótulo em tooltip), para não espremer o conteúdo.
  return true;
}

export function Plataforma() {
  const [logado, setLogado] = useSessaoPainel();
  const site = useSite();
  const local = useLocation();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const ehGama = !ehGuimaraes && ehGamaPatrimonial(site);
  const titulo = ehGuimaraes
    ? "Guimarães Construtora · Plataforma"
    : ehGama
      ? "Gama Patrimonial · Plataforma"
      : "Plataforma do grupo";
  useSeo({ titulo });
  const ehRotaEngenhariaGuimaraes =
    ehGuimaraes &&
    (local.pathname.startsWith("/plataforma/construtora") ||
      local.pathname.includes("/construtora") ||
      local.pathname.includes("/predios") ||
      local.pathname.includes("/engenharia") ||
      local.pathname.includes("/obras") ||
      local.pathname.includes("/sinapi") ||
      local.pathname.includes("/sketchup") ||
      local.pathname.includes("/aprovacoes") ||
      local.pathname.includes("/integracoes-ia") ||
      local.pathname.includes("/integracoes") ||
      local.pathname.includes("/cerebro") ||
      local.pathname.includes("/ti/ia") ||
      local.pathname.includes("/propostas-orcamentos"));
  if (!logado && !ehRotaEngenhariaGuimaraes) return <Entrar titulo={titulo} aoEntrar={() => setLogado(true)} />;
  return (
    <ProvedorAmbiente>
      <Moldura aoSair={() => setLogado(false)} />
    </ProvedorAmbiente>
  );
}

function Moldura({ aoSair }: { aoSair: () => void }) {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const ehGama = !ehGuimaraes && ehGamaPatrimonial(site);
  const logoIcone = ehGuimaraes
    ? "/marcas/guimaraes/simbolo.svg"
    : ehGama
      ? "/marcas/gama/simbolo.svg"
      : "/marcas/guimaraes/icone.png";
  const navegar = useNavigate();
  const local = useLocation();
  const conteudo = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const ambiente = useAmbiente();
  const [celular, setCelular] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 900;
  });
  const [recolhido, setRecolhido] = useState(lerMenu);
  const [hoverMenu, setHoverMenu] = useState(false);
  const [abertoCelular, setAbertoCelular] = useState(false);

  useEffect(() => {
    const conferir = () => {
      setCelular(window.innerWidth <= 900);
    };
    window.addEventListener("resize", conferir);
    window.addEventListener("orientationchange", conferir);
    return () => {
      window.removeEventListener("resize", conferir);
      window.removeEventListener("orientationchange", conferir);
    };
  }, []);

  useEffect(() => {
    if (celular) {
      setAbertoCelular(false);
    }
  }, [celular]);
  const [contagem, setContagem] = useState<{ pendentes: number; pedidos: number } | null>(null);

  const acesso = useMemo(
    () => (ambiente ? { permissoes: ambiente.permissoes, modulos: ambiente.modulos } : null),
    [ambiente],
  );
  const menuMontado = useMemo(
    () => montarMenu(acesso, ehGuimaraes ? "guimaraes" : ehGama ? "gama" : site.chave),
    [acesso, ehGuimaraes, ehGama, site.chave],
  );
  const [guardado, setGuardado] = useState<string | null>(() => lerGuardado<string | null>(CHAVE_MODULO, null));
  const ativo = moduloAtivo(menuMontado, local.pathname + local.search, guardado);
  const [fechados, setFechados] = useState<string[]>(() => lerGuardado<string[]>(CHAVE_FECHADOS, []));
  const [recentes, setRecentes] = useState<string[]>(() => lerGuardado<string[]>(CHAVE_RECENTES, []));
  const [favoritos, setFavoritos] = useState<string[]>(() => lerGuardado<string[]>(CHAVE_FAVORITOS, []));
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [usuario, setUsuario] = useState<SessaoUsuario>(() =>
    ehGuimaraes ? { nome: "Engenharia Guimarães", perfil: "engenheiro_chefe" } : null,
  );
  // Breadcrumb só aponta telas que existem no menu da empresa: na Guimarães, uma URL herdada da linha Resolve
  // (ex.: /erp?area=resolve_servicos) mostra a seção visível do caminho, não o rótulo antigo.
  const secaoDaRotaAtual = useMemo(() => secaoDaRota(local.pathname + local.search), [local.pathname, local.search]);
  const rotulosVisiveis = useMemo(
    () => new Set(menuMontado.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes.map((s) => s.label)))),
    [menuMontado],
  );
  const rotuloAtual = secaoDaRotaAtual
    ? ehGuimaraes
      ? (ROTULOS_GUIMARAES[secaoDaRotaAtual.label] ?? secaoDaRotaAtual.label)
      : secaoDaRotaAtual.label
    : null;
  // Memoizado: um objeto novo a cada render fazia o efeito de "Recentes" rodar sem parar (loop infinito
  // que travava a navegação entre telas da Construtora).
  const secaoAtual = useMemo(
    () =>
      secaoDaRotaAtual && rotuloAtual && (rotulosVisiveis.size === 0 || rotulosVisiveis.has(rotuloAtual))
        ? { ...secaoDaRotaAtual, label: rotuloAtual }
        : secaoDaRota(local.pathname),
    [local.pathname, rotuloAtual, secaoDaRotaAtual, rotulosVisiveis],
  );
  const dominioAtual = secaoAtual ? dominioDaSecao(secaoAtual.label) : undefined;
  const ultimoDominioRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (dominioAtual && dominioAtual !== ultimoDominioRef.current) {
      ultimoDominioRef.current = dominioAtual;
      // Ao transicionar para um novo domínio pela primeira vez, expande se estiver fechado
      setFechados((prev) => prev.filter((l) => l !== dominioAtual));
    }
  }, [dominioAtual]);

  // Trava estrita de segurança RBAC para Key User: acesso liberado exclusivamente para a tela de Imóveis
  useEffect(() => {
    if (!ambiente) return;
    if (ambiente.permissoes.includes("keyuser.imoveis.apenas") && !ambiente.permissoes.includes("*")) {
      const p = local.pathname.replace(/\/+$/, "");
      const permitida =
        p === "/plataforma/imoveis" ||
        p.startsWith("/plataforma/imoveis/") ||
        p === "/painel/imoveis" ||
        p.startsWith("/painel/imoveis/");
      if (!permitida) {
        navegar("/plataforma/imoveis", { replace: true });
      }
    }
  }, [ambiente, local.pathname, navegar]);

  // Quem abre /plataforma sem poder usar o Hoje vai para a tela inicial do primeiro módulo que enxerga.
  useEffect(() => {
    if (!ambiente || !["/plataforma", "/plataforma/"].includes(local.pathname)) return;
    const destino = entradaSemHoje(menuMontado, guardado);
    if (destino) navegar(destino, { replace: true });
  }, [ambiente, local.pathname, menuMontado, guardado, navegar]);

  // O módulo vem da URL; a última escolha fica guardada para a próxima visita.
  useEffect(() => {
    if (ambiente && ativo && ativo.label !== guardado) {
      setGuardado(ativo.label);
      gravarGuardado(CHAVE_MODULO, ativo.label);
    }
  }, [ambiente, ativo, guardado]);

  const rotuloRecente = secaoAtual && !INICIO_SECTIONS.includes(secaoAtual.label) ? secaoAtual.label : null;
  useEffect(() => {
    if (!rotuloRecente) return;
    setRecentes((lista) => {
      if (lista[0] === rotuloRecente) return lista;
      const nova = registrarRecente(lista, rotuloRecente);
      gravarGuardado(CHAVE_RECENTES, nova);
      return nova;
    });
  }, [rotuloRecente]);

  useEffect(() => {
    if (MODO_ESTATICO) return;
    let vivo = true;
    fetch("/painel/sessao", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo) return;
        if (d?.usuario) {
          setUsuario({ nome: d.usuario.nome, perfil: d.usuario.perfil });
        } else if (ehGuimaraes) {
          setUsuario({ nome: "Engenharia Guimarães", perfil: "engenheiro_chefe" });
        }
      })
      .catch(() => {
        if (vivo && ehGuimaraes) setUsuario({ nome: "Engenharia Guimarães", perfil: "engenheiro_chefe" });
      });
    return () => {
      vivo = false;
    };
  }, [ehGuimaraes]);

  // Busca global: ⌘K no Mac, Ctrl+K nos demais.
  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setBuscaAberta(true);
      }
    };
    document.addEventListener("keydown", atalho);
    return () => document.removeEventListener("keydown", atalho);
  }, []);

  const escolherModulo = useCallback(
    (m: ModuloMontado) => {
      setGuardado(m.label);
      gravarGuardado(CHAVE_MODULO, m.label);
      navegar(telaInicial(m));
    },
    [navegar],
  );
  const alternarDominio = (label: string) =>
    setFechados((lista) => {
      const nova = lista.includes(label) ? lista.filter((l) => l !== label) : [...lista, label];
      gravarGuardado(CHAVE_FECHADOS, nova);
      return nova;
    });
  const alternarFavorito = (label: string) =>
    setFavoritos((lista) => {
      const nova = lista.includes(label) ? lista.filter((l) => l !== label) : [...lista, label];
      gravarGuardado(CHAVE_FAVORITOS, nova);
      return nova;
    });
  const irPara = (s: NavSection) => {
    setBuscaAberta(false);
    navegar(caminhoCompleto(s));
  };
  const visiveis = new Map(
    [
      ...menuMontado.inicio,
      ...menuMontado.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes)),
      ...menuMontado.outros,
    ].map((s) => [s.label, s] as const),
  );
  const listaFavoritos = favoritos.flatMap((l) => visiveis.get(l) ?? []);
  const listaRecentes = recentes
    .filter((l) => l !== secaoAtual?.label && !favoritos.includes(l))
    .flatMap((l) => visiveis.get(l) ?? [])
    .slice(0, 4);
  // No celular o menu é uma gaveta inteira: o modo recolhido só vale na tela larga.
  const menuRecolhido = recolhido && !hoverMenu && !celular;
  const selos: Selos = contagem ? { sugestoes: contagem.pendentes, pedidos: contagem.pedidos } : {};

  // Tablets de toque, inclusive iPad em paisagem, usam menu sobreposto.
  // Também fecha ao mudar somente o painel/query, sem trocar o caminho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave da navegação dispara o fechamento mesmo sem ser lida no efeito.
  useEffect(() => {
    setAbertoCelular(false);
    setHoverMenu(false);
  }, [local.key, local.pathname]);
  // Trocar apenas a aba preserva o foco no controle usado pelo teclado.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o caminho determina a troca de página.
  useEffect(() => {
    conteudo.current?.focus();
  }, [local.pathname]);

  const rotaPlataforma = local.pathname.startsWith("/plataforma");
  useEffect(() => {
    if (!rotaPlataforma) return;
    if (!ambiente || !temPermissao(ambiente, "imobiliaria.lead.ler") || !temPermissao(ambiente, "imobiliaria.ler")) {
      setContagem(null);
      return;
    }
    let vivo = true;
    const carregarContagem = () => {
      Promise.all([
        api.imobiliaria.admin.plataforma.sugestoes.listar.query({ site: SITE, status: ["pendente"] }),
        api.imobiliaria.admin.pedidos.listar.query({ site: SITE, status: ["novo"] }),
      ])
        .then(([s, p]) => {
          if (!vivo) return;
          const pedidosImobiliaria = p.filter((item) => !ehPedidoResolve(item));
          setContagem({ pendentes: s.length, pedidos: pedidosImobiliaria.length });
        })
        .catch(() => vivo && setContagem(null));
    };
    carregarContagem();
    const intervalo = setInterval(carregarContagem, 60_000);
    return () => {
      vivo = false;
      clearInterval(intervalo);
    };
  }, [ambiente, rotaPlataforma]);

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

  // Abre ao passar o mouse (e ao focar pelo teclado) sobrepondo o conteúdo, sem empurrá-lo.
  const timerSair = useRef<number | undefined>(undefined);
  const timerAbrir = useRef<number | undefined>(undefined);
  // O cursor que só atravessa a faixa recolhida não abre o menu: é preciso pousar sobre ele.
  const abrirNoHover = (e?: { type?: string }) => {
    if (celular || !recolhido) return;
    window.clearTimeout(timerSair.current);
    window.clearTimeout(timerAbrir.current);
    if (e?.type === "focus") {
      setHoverMenu(true);
      return;
    }
    timerAbrir.current = window.setTimeout(() => {
      // Ponteiro só de passagem não abre: é preciso continuar sobre o menu.
      if (menu.current?.matches(":hover")) setHoverMenu(true);
    }, 200);
  };
  const fecharNoHover = () => {
    window.clearTimeout(timerAbrir.current);
    if (!hoverMenu || celular || !recolhido) return;
    window.clearTimeout(timerSair.current);
    timerSair.current = window.setTimeout(() => setHoverMenu(false), 180);
  };
  const sairDoMenuPeloFoco = (e: { relatedTarget: EventTarget | null }) => {
    const destino = e.relatedTarget as Node | null;
    if (destino && menu.current?.contains(destino)) return;
    fecharNoHover();
  };

  const alternarMenu = () => {
    const estaRecolhidoAgora = recolhido && !hoverMenu;
    const novo = !estaRecolhidoAgora;
    setRecolhido(novo);
    setHoverMenu(false);
    try {
      localStorage.setItem("plataforma-menu", novo ? "recolhido" : "aberto");
    } catch {
      /* sem armazenamento: vale nesta visita */
    }
  };
  const sair = () => {
    if (!window.dispatchEvent(new Event("guimaraes-antes-sair", { cancelable: true }))) return;
    guardarTokenPainel(null);
    aoSair();
    navegar("/plataforma");
  };

  return (
    <div className="plat plat-app" data-site={site.chave} data-marca={ehGama ? "gama" : undefined}>
      {!MODO_ESTATICO && <GuardiaoEdicoes />}
      <a href="#conteudo-plataforma" className="pular">
        Ir para o conteúdo
      </a>
      {recolhido && hoverMenu && !celular && <div className="plat-menu-espaco" aria-hidden="true" />}
      <nav
        id="menu-plataforma"
        ref={menu}
        aria-hidden={celular && !abertoCelular ? true : undefined}
        aria-label="Menu da plataforma"
        // Fechado por padrão; abre ao passar o mouse/foco e fecha após navegar ou sair.
        onMouseEnter={abrirNoHover}
        onMouseLeave={fecharNoHover}
        onFocusCapture={abrirNoHover}
        onBlurCapture={sairDoMenuPeloFoco}
        onClick={(e) => {
          const el = e.target as HTMLElement;
          if (el.closest("a") && !el.closest(".plat-modulo")) {
            setTimeout(() => {
              setAbertoCelular(false);
              setHoverMenu(false);
            }, 60);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setAbertoCelular(false);
            setHoverMenu(false);
            setRecolhido(true);
          }
        }}
        className={`plat-menu ${menuRecolhido ? "recolhido" : ""} ${recolhido && hoverMenu && !celular ? "flutuante" : ""} ${abertoCelular ? "aberto-celular" : ""}`}
      >
        {celular && (
          <button type="button" className="plat-botao sec" onClick={() => setAbertoCelular(false)}>
            Fechar menu
          </button>
        )}
        <Link
          to="/plataforma"
          className="plat-marca"
          title={
            ehGuimaraes
              ? "Guimarães Construtora & Engenharia"
              : ehGama
                ? "Gama Patrimonial"
                : ativo?.label === "ERP"
                  ? "ERP Central Kytto"
                  : ativo?.label === "Resolve"
                    ? "Resolve · Serviços & Reformas"
                    : ativo?.label === "Construtora"
                      ? "Guimarães Construtora"
                      : ativo?.label === "Ótica"
                        ? "Ótica Kytto"
                        : ativo?.label === "Consórcios"
                          ? "Soluções Financeiras & Consórcios"
                          : site.marca.nome
          }
        >
          <span
            className="plat-marca-icone"
            style={
              ehGuimaraes
                ? {
                    background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
                    border: "1.5px solid rgba(224, 83, 26, 0.45)",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
                    padding: "4px",
                  }
                : ehGama
                  ? {
                      background: "linear-gradient(135deg, #1e2430 0%, #11151c 100%)",
                      border: "1.5px solid rgba(198, 161, 91, 0.5)",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
                    }
                  : undefined
            }
          >
            {ehGuimaraes ? (
              <img
                src="/marcas/guimaraes/simbolo.svg"
                alt="Guimarães Construtora"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : ehGama ? (
              <svg
                role="img"
                aria-label="Gama Patrimonial"
                viewBox="0 0 100 100"
                width="22"
                height="22"
                style={{ display: "block" }}
              >
                <title>Gama Patrimonial</title>
                <defs>
                  <linearGradient id="gamaOuroIconeSide" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F7E7C4" />
                    <stop offset="50%" stopColor="#C6A15B" />
                    <stop offset="100%" stopColor="#9E7835" />
                  </linearGradient>
                </defs>
                <g transform="translate(14, 8) scale(0.9)">
                  <path d="M18 12H86V34H40V88H18Z" fill="#FFFFFF" />
                  <path d="M52 88V54A11 11 0 0 1 74 54V88Z" fill="url(#gamaOuroIconeSide)" />
                </g>
              </svg>
            ) : (
              <img
                src={logoIcone}
                alt={site.marca.nome}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            )}
          </span>
          <span className="plat-marca-texto">
            <strong>
              {ehGuimaraes ? "Guimarães Construtora" : ehGama ? "Gama Patrimonial" : "Plataforma do grupo"}
            </strong>
            <span>
              {ehGuimaraes
                ? ativo?.label === "Construtora"
                  ? "Engenharia, Obras & Projetos"
                  : ativo?.label === "ERP"
                    ? "Gestão Integrada & Suprimentos"
                    : ativo?.label === "Imobiliária"
                      ? "Incorporação & Vendas"
                      : "Engenharia de Alto Padrão"
                : ehGama
                  ? ativo?.label === "ERP"
                    ? "Gestão Imobiliária & Soluções ERP"
                    : ativo?.label === "Consórcios"
                      ? "Soluções & Consórcios BACEN"
                      : "Gestão Imobiliária & Crédito"
                  : ativo?.label === "ERP"
                    ? "ERP Central Kytto"
                    : ativo?.label === "Resolve"
                      ? "Resolve · Serviços & Reformas"
                      : ativo?.label === "Construtora"
                        ? "Guimarães Construtora"
                        : ativo?.label === "Ótica"
                          ? "Ótica Kytto"
                          : ativo?.label === "Consórcios"
                            ? "Soluções Financeiras & Consórcios"
                            : site.marca.nome}
            </span>
          </span>
        </Link>
        <SeletorModulo menu={menuMontado} ativo={ativo} selos={selos} aoEscolher={escolherModulo} />
        <div className="plat-inicio">
          {menuMontado.inicio.map((s) => (
            <ItemMenu key={s.label} secao={s} recolhido={menuRecolhido} selos={selos} atual={secaoAtual?.label} />
          ))}
          <BotaoBusca recolhido={menuRecolhido} aoAbrir={() => setBuscaAberta(true)} />
          {listaFavoritos.length > 0 && (
            <>
              {!menuRecolhido && <div className="plat-bloco-titulo">Favoritos</div>}
              {listaFavoritos.map((s) => (
                <ItemMenu key={s.label} secao={s} recolhido={menuRecolhido} selos={selos} atual={secaoAtual?.label} />
              ))}
            </>
          )}
        </div>
        <div className="plat-dominios">
          {ativo?.dominios.map((d) => (
            <Dominio
              key={d.label}
              dominio={d}
              fechado={fechados.includes(d.label)}
              aoAlternar={() => alternarDominio(d.label)}
              recolhido={menuRecolhido}
              selos={selos}
              atual={secaoAtual?.label}
            />
          ))}
          {menuMontado.outros.length > 0 && (
            <Dominio
              dominio={{ label: DOMINIO_OUTROS, secoes: menuMontado.outros }}
              fechado={false}
              aoAlternar={() => {}}
              recolhido={menuRecolhido}
              selos={selos}
              atual={secaoAtual?.label}
            />
          )}
        </div>
        <div className="plat-rodape">
          <Recentes secoes={listaRecentes} recolhido={menuRecolhido} selos={selos} atual={secaoAtual?.label} />
          <CartaoUsuario
            usuario={usuario}
            sobreposto={celular}
            recolhido={menuRecolhido}
            aoAlternarMenu={() => (celular ? setAbertoCelular(false) : alternarMenu())}
            aoSair={sair}
            rodape={
              ambiente && (
                <small className="plat-versao" title={ambiente.revisao}>
                  Versão{" "}
                  {!ambiente.commit || ambiente.commit === "nao-informado" || ambiente.commit === "desconhecida"
                    ? "sem identificação do commit"
                    : ambiente.commit.slice(0, 8)}{" "}
                  · {ambiente.revisao ?? "produção"}
                </small>
              )
            }
          />
        </div>
      </nav>
      <BuscaTelas
        menu={menuMontado}
        aberta={buscaAberta}
        favoritos={favoritos}
        aoFechar={() => setBuscaAberta(false)}
        aoIr={irPara}
        aoAlternarFavorito={alternarFavorito}
      />
      {celular && abertoCelular && (
        <button
          type="button"
          className="plat-fundo-menu"
          tabIndex={-1}
          aria-label="Fechar menu"
          onClick={() => setAbertoCelular(false)}
        />
      )}
      <main
        className="plat-conteudo"
        id="conteudo-plataforma"
        tabIndex={-1}
        ref={conteudo}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setHoverMenu(false);
            setRecolhido(true);
            if (celular && abertoCelular) setAbertoCelular(false);
          }
        }}
        onClick={() => {
          if (!celular && (!recolhido || hoverMenu)) {
            setHoverMenu(false);
            setRecolhido(true);
          }
          if (celular && abertoCelular) {
            setAbertoCelular(false);
          }
        }}
      >
        <section className="plat-barra-app" aria-label="Navegação da plataforma">
          <button
            type="button"
            className="plat-botao sec peq plat-botao-menu"
            ref={botaoMenu}
            onClick={(e) => {
              e.stopPropagation();
              if (celular) setAbertoCelular(!abertoCelular);
              else alternarMenu();
            }}
            aria-controls="menu-plataforma"
            aria-expanded={celular ? abertoCelular : !menuRecolhido}
          >
            <Menu aria-hidden="true" size={16} />{" "}
            {celular ? "Menu" : menuRecolhido ? "Abrir menu lateral" : "Recolher menu lateral"}
          </button>
          <div className="plat-barra-contexto">
            <span>{ativo?.label ?? "Plataforma"}</span>
            <strong>{secaoAtual?.label ?? "Início"}</strong>
          </div>
          <button
            type="button"
            className="plat-botao sec plat-busca-rapida"
            aria-label="Buscar uma tela"
            onClick={() => setBuscaAberta(true)}
          >
            <Search aria-hidden="true" />
            <span>Buscar</span>
          </button>
        </section>
        {!MODO_ESTATICO && !local.pathname.startsWith("/plataforma/captacao") && (
          <InstalacaoPwa compacto campoDisponivel={!!ambiente && temPermissao(ambiente, "crm.ficha.captar")} />
        )}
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
          <ProtecaoInterface
            rota={local.pathname}
            campoDisponivel={!!ambiente && temPermissao(ambiente, "crm.ficha.captar")}
          >
            <Outlet />
          </ProtecaoInterface>
        )}
        <AssistenteFlutuanteIaGuimaraes />
        {celular && (
          <nav className="plat-bottom-nav" aria-label="Navegação móvel rápida para iPhone">
            <Link
              to="/plataforma"
              className={`plat-bottom-item ${local.pathname === "/plataforma" || local.pathname === "/plataforma/" ? "ativo" : ""}`}
              title="Hoje"
            >
              <Home size={19} />
              <span>Hoje</span>
            </Link>
            {ehGuimaraes ? (
              <>
                <Link
                  to="/construtora"
                  className={`plat-bottom-item ${local.pathname.includes("construtora") && !local.pathname.includes("rdo") && !local.pathname.includes("ia-hub") ? "ativo" : ""}`}
                  title="Obras"
                >
                  <HardHat size={19} />
                  <span>Obras</span>
                </Link>
                <Link
                  to="/plataforma/propostas-orcamentos-erp"
                  className={`plat-bottom-item ${local.pathname.includes("orcamentos") ? "ativo" : ""}`}
                  title="Orçamentos"
                >
                  <Calculator size={19} />
                  <span>Orçamentos</span>
                </Link>
                <Link
                  to="/construtora/ia-hub"
                  className={`plat-bottom-item ${local.pathname.includes("ia-hub") ? "ativo" : ""}`}
                  title="IA Hub"
                >
                  <Sparkles size={19} />
                  <span>IA Hub</span>
                </Link>
                <Link
                  to="/plataforma/construtora/rdo"
                  className={`plat-bottom-item ${local.pathname.includes("rdo") ? "ativo" : ""}`}
                  title="RDO"
                >
                  <ClipboardCheck size={19} />
                  <span>RDO</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/plataforma/pedidos"
                  className={`plat-bottom-item ${local.pathname.includes("pedidos") ? "ativo" : ""}`}
                  title="Pedidos"
                >
                  <ShoppingBag size={19} />
                  <span>Pedidos</span>
                </Link>
                <Link
                  to="/plataforma/cadastros-base"
                  className={`plat-bottom-item ${local.pathname.includes("cadastros-base") ? "ativo" : ""}`}
                  title="Cadastros"
                >
                  <Users size={19} />
                  <span>Cadastros</span>
                </Link>
                <Link
                  to="/plataforma/erp"
                  className={`plat-bottom-item ${local.pathname.includes("erp") ? "ativo" : ""}`}
                  title="ERP Kytto"
                >
                  <Briefcase size={19} />
                  <span>ERP Gestão</span>
                </Link>
                <Link
                  to="/plataforma/atendimento"
                  className={`plat-bottom-item ${local.pathname.includes("atendimento") ? "ativo" : ""}`}
                  title={ehGama ? "Atendimento" : "Guimaraes"}
                >
                  <MessageCircle size={19} />
                  <span>{ehGama ? "Atendimento" : "Guimaraes"}</span>
                </Link>
              </>
            )}
            <button
              type="button"
              className={`plat-bottom-item ${abertoCelular ? "ativo" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setAbertoCelular(!abertoCelular);
              }}
              title="Menu Completo"
              aria-label="Menu completo"
            >
              <Menu size={19} />
              <span>Menu</span>
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}
