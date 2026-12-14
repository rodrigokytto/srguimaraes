import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { api, HOST_CASA_NOVA, HOST_GUIMARAES, mensagemErro, SITE, type SitePublico } from "./api";

export const MARCA_CASA_NOVA_PADRAO: SitePublico = {
  chave: "casanova",
  marca: {
    nome: "Casa Nova Imóveis",
    nomeCurto: "Casa Nova",
    creci: "CRECI J 6949",
    slogan: "Venda e locação de imóveis em Tangará da Serra",
    logoUrl: "/marcas/casanova/logo.png",
    logoClaroUrl: "/marcas/casanova/logo-branco.png",
    cores: {
      primaria: "#0080A9",
      primariaEscura: "#005F7E",
      grafite: "#374850",
      fundo: "#F4F7F8",
      destaque: "#F2A93B",
    },
  },
  contatos: {
    telefoneFixo: "+556533251310",
    whatsappVendas: "+5565999025800",
    whatsappLocacao: "+5565999871239",
    whatsappPlantao: "+5565999025800",
    email: "contato@casanovaimoveistga.com.br",
    endereco: "R. Antônio Hortolani, 663-W, Sala 01, Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    mapaUrl: "https://goo.gl/maps/7FuRcAA85R5CzkG48",
    instagram: "https://www.instagram.com/casanovaimoveistga",
    facebook: "https://facebook.com/casanovaimoveistga",
    horario: "Segunda a sexta, 8h às 18h · Sábado, 8h às 12h",
  },
  financiamento: { taxaReferenciaAnual: 11.5, prazoMaximoMeses: 420, entradaMinimaPct: 20 },
  institucional: {
    quemSomos:
      "A Casa Nova Imóveis atende Tangará da Serra com venda e locação de casas, apartamentos, terrenos, salas comerciais e áreas rurais. Cuidamos de toda a negociação: avaliação, anúncio, visitas, documentação e financiamento.",
    diferenciais: [
      "Atendimento no WhatsApp todos os dias",
      "Correspondente bancário para o seu financiamento",
      "Avaliação gratuita para quem quer vender ou alugar",
      "Contratos e vistorias com fotos, tudo digital",
    ],
  },
  urlPublica: "https://casanova.kytto.com.br",
};

export const MARCA_GAMA_PATRIMONIAL: SitePublico = {
  chave: "domus",
  marca: {
    nome: "Gama Patrimonial",
    nomeCurto: "Gama",
    creci: "",
    slogan: "Decisões que viram patrimônio",
    logoUrl: "/marcas/gama/gama-logo-principal.svg",
    logoClaroUrl: "/marcas/gama/gama-logo-dourado-metal.svg",
    cores: {
      primaria: "#121212",
      primariaEscura: "#000000",
      grafite: "#2B2B2B",
      fundo: "#F7F3EA",
      destaque: "#C6A15B",
    },
  },
  contatos: {
    telefoneFixo: "+556533251310",
    whatsappVendas: "+5565999025800",
    whatsappLocacao: "+5565999871239",
    whatsappPlantao: "+5565999025800",
    email: "contato@gamapatrimonial.com.br",
    endereco: "",
    cidade: "Tangará da Serra",
    uf: "MT",
    mapaUrl: null,
    instagram: null,
    facebook: null,
    horario: null,
  },
  financiamento: { taxaReferenciaAnual: 11.5, prazoMaximoMeses: 420, entradaMinimaPct: 20 },
  institucional: {
    quemSomos:
      "A Gama Patrimonial cuida da compra e venda de imóveis como quem cuida de patrimônio: avaliação criteriosa, anúncio bem apresentado, visitas acompanhadas, documentação conferida e financiamento orientado do início ao fim.",
    diferenciais: [
      "Atendimento exclusivo e transparente",
      "Consultoria patrimonial personalizada",
      "Avaliação criteriosa e documentação conferida",
      "Experiência digital do primeiro contato à entrega das chaves",
    ],
  },
  urlPublica: "https://gamapatrimonial.com.br",
};

export const MARCA_GUIMARAES_CONSTRUTORA: SitePublico = {
  chave: "guimaraes",
  marca: {
    nome: "Guimarães Construtora",
    nomeCurto: "Guimarães",
    creci: "CREA-MT / CAU",
    slogan: "Solidez que constrói. Confiança que realiza.",
    logoUrl: "/marcas/guimaraes/logo.svg",
    logoClaroUrl: "/marcas/guimaraes/logo-branco.svg",
    cores: {
      primaria: "#E0531A", // Laranja Terracota Meandro Oficial
      primariaEscura: "#0B192C", // Azul Noturno Profundo / Navy Escuro
      grafite: "#1E293B", // Grafite Titânio
      fundo: "#F8FAFC", // Concreto Claro
      destaque: "#C5A059", // Ouro Champagne
    },
  },
  contatos: {
    telefoneFixo: "+556533251310",
    whatsappVendas: "+5565999025800",
    whatsappLocacao: "",
    whatsappPlantao: "+5565999025800",
    email: "contato@srguimaraes.com.br",
    endereco: "Avenida Brasil, Centro Empresarial",
    cidade: "Tangará da Serra",
    uf: "MT",
    mapaUrl: null,
    instagram: "https://www.instagram.com/guimaraesconstrutora",
    facebook: null,
    horario: "Segunda a sexta, 7h30 às 18h · Sábado, 8h às 12h",
  },
  financiamento: { taxaReferenciaAnual: 10.5, prazoMaximoMeses: 420, entradaMinimaPct: 15 },
  institucional: {
    quemSomos:
      "A Guimarães Construtora atua com excelência em construção civil, obras de engenharia e compra e venda de imóveis em Tangará da Serra e região. Da concepção do projeto à entrega das chaves, entregamos solidez técnica, acabamento superior e total segurança para o seu patrimônio.",
    diferenciais: [
      "Construção civil e engenharia de precisão com acompanhamento de obras em tempo real",
      "Compra e venda exclusiva de imóveis, terrenos e loteamentos com segurança jurídica total",
      "Consultoria técnica especializada do projeto arquitetônico à entrega das chaves",
      "Solidez estrutural comprovada e conformidade técnica rigorosa com CREA-MT e CAU",
    ],
  },
  urlPublica: "https://srguimaraes.com.br",
};

export function obterMarcaPadrao(): SitePublico {
  if (HOST_CASA_NOVA) return MARCA_CASA_NOVA_PADRAO;
  if (
    HOST_GUIMARAES ||
    SITE.includes("guimaraes") ||
    SITE.includes("srguimaraes") ||
    (typeof window !== "undefined" &&
      (window.location.hostname.includes("guimaraes") || window.location.hostname.includes("srguimaraes")))
  ) {
    return MARCA_GUIMARAES_CONSTRUTORA;
  }
  if (
    SITE.includes("gama") ||
    SITE.includes("domus") ||
    (typeof window !== "undefined" &&
      (window.location.hostname.includes("gama") || window.location.hostname.includes("domus")))
  ) {
    return MARCA_GAMA_PATRIMONIAL;
  }
  if (
    SITE === "casanova" ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "casanova.kytto.com.br" || window.location.hostname === "nossacasa.kytto.com.br"))
  ) {
    return MARCA_CASA_NOVA_PADRAO;
  }
  return MARCA_GUIMARAES_CONSTRUTORA;
}

export const ContextoMarca = createContext<SitePublico>(obterMarcaPadrao());
const Contexto = ContextoMarca;

function aplicarVariaveisCores(s: SitePublico) {
  if (typeof document === "undefined") return;
  const raiz = document.documentElement.style;
  raiz.setProperty("--azul", s.marca.cores.primaria);
  raiz.setProperty("--azul-escuro", s.marca.cores.primariaEscura);
  raiz.setProperty("--grafite", s.marca.cores.grafite);
  raiz.setProperty("--nevoa", s.marca.cores.fundo);
  raiz.setProperty("--sol", s.marca.cores.destaque);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", s.marca.cores.primaria);

  const ehGuimaraes = s.chave === "guimaraes" || s.marca.nome.toLowerCase().includes("guimar");
  const ehGama = !ehGuimaraes && (s.chave === "domus" || s.marca.nome.toLowerCase().includes("gama"));

  if (ehGuimaraes) {
    document.documentElement.setAttribute("data-marca", "guimaraes");
    document.body.classList.remove("marca-gama");
    document.body.classList.add("marca-guimaraes");
    raiz.setProperty("--p-fundo", "#F8FAFC");
    raiz.setProperty("--p-cartao", "#FFFFFF");
    raiz.setProperty("--p-tinta", "#0F172A");
    raiz.setProperty("--p-texto2", "#334155");
    raiz.setProperty("--p-texto3", "#64748B");
    raiz.setProperty("--p-borda", "#E2E8F0");
    raiz.setProperty("--p-borda2", "#CBD5E1");
    raiz.setProperty("--p-verde", "#E0531A"); // Laranja Meandro Oficial
    raiz.setProperty("--p-verde-escuro", "#B83D0D");
    raiz.setProperty("--p-verde-claro", "#FFF7ED");
    raiz.setProperty("--p-menu", "#0B192C"); // Navy Noturno
    raiz.setProperty("--p-menu-ativo", "#1E293B");
    raiz.setProperty("--p-menu-hover", "#132238");
    raiz.setProperty("--p-menu-cartao", "#0F2038");
    raiz.setProperty("--p-menu-borda", "#233854");
    raiz.setProperty("--p-menu-texto", "#F8FAFC");
    raiz.setProperty("--p-menu-texto2", "#94A3B8");
    raiz.setProperty("--p-menu-texto3", "#64748B");
    raiz.setProperty("--p-menu-destaque", "#E0531A");
    raiz.setProperty("--p-selo", "#C5A059"); // Ouro Champagne
    raiz.setProperty("--p-selo-texto", "#0B192C");
  } else if (ehGama) {
    document.documentElement.setAttribute("data-marca", "gama");
    document.body.classList.remove("marca-guimaraes");
    document.body.classList.add("marca-gama");
    raiz.setProperty("--p-fundo", "#F7F3EA");
    raiz.setProperty("--p-cartao", "#FFFFFF");
    raiz.setProperty("--p-tinta", "#121212");
    raiz.setProperty("--p-texto2", "#3E3B36");
    raiz.setProperty("--p-texto3", "#6E685E");
    raiz.setProperty("--p-borda", "#E5DEC9");
    raiz.setProperty("--p-borda2", "#EFE9D9");
    raiz.setProperty("--p-verde", "#C6A15B");
    raiz.setProperty("--p-verde-escuro", "#A88440");
    raiz.setProperty("--p-verde-claro", "#FAF6EE");
    raiz.setProperty("--p-menu", "#121212");
    raiz.setProperty("--p-menu-ativo", "#22201D");
    raiz.setProperty("--p-menu-hover", "#1C1A17");
    raiz.setProperty("--p-menu-cartao", "#181715");
    raiz.setProperty("--p-menu-borda", "#363229");
    raiz.setProperty("--p-menu-texto", "#F7F3EA");
    raiz.setProperty("--p-menu-texto2", "#C4BEB1");
    raiz.setProperty("--p-menu-texto3", "#9E9685");
    raiz.setProperty("--p-menu-destaque", "#C6A15B");
    raiz.setProperty("--p-selo", "#C6A15B");
    raiz.setProperty("--p-selo-texto", "#121212");
  } else {
    document.documentElement.removeAttribute("data-marca");
    document.body.classList.remove("marca-gama");
    document.body.classList.remove("marca-guimaraes");
  }

  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (favicon) {
    favicon.href = ehGuimaraes ? "/marcas/guimaraes/favicon.svg" : ehGama ? "/marcas/gama/favicon.svg" : "/favicon.svg";
  }
  const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleIcon) {
    appleIcon.href = ehGuimaraes
      ? "/marcas/guimaraes/apple-touch-icon.png"
      : ehGama
        ? "/marcas/gama/apple-touch-icon.png"
        : "/apple-touch-icon.png";
  }
  const appTitle = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]');
  if (appTitle) {
    appTitle.content = ehGuimaraes ? "Guimarães Construtora" : ehGama ? "Gama Patrimonial" : "Casa Nova";
  }
}

/** Carrega a marca do site (cores, logo, contatos) e aplica as cores como variáveis CSS com fallback resiliente. */
export function ProvedorMarca({ children }: { children: ReactNode }) {
  const marcaInicial = obterMarcaPadrao();
  const [site, setSite] = useState<SitePublico>(marcaInicial);

  useEffect(() => {
    // Aplica imediatamente as cores padrão para renderização instantânea sem flash
    aplicarVariaveisCores(marcaInicial);

    let ativo = true;
    api.imobiliaria.publico.site
      .query({ site: SITE })
      .then((s) => {
        if (!ativo || !s?.marca?.cores) return;
        if (HOST_CASA_NOVA && (s.chave !== "casanova" || s.marca.nome.toLowerCase().includes("gama"))) return;
        aplicarVariaveisCores(s);
        setSite(s);
      })
      .catch((e) => {
        // Se a chamada de rede falhar temporariamente (cold-start ou JSON inesperado),
        // preserva a marca padrão com segurança sem quebrar a tela do usuário!
        console.warn("[ProvedorMarca] Mantendo marca padrão após aviso de rede:", mensagemErro(e));
      });

    return () => {
      ativo = false;
    };
  }, [marcaInicial]);

  return <Contexto.Provider value={site}>{children}</Contexto.Provider>;
}

export function useSite(): SitePublico {
  const s = useContext(Contexto);
  return s || obterMarcaPadrao();
}

export function ehGamaPatrimonial(site?: SitePublico | null): boolean {
  if (HOST_CASA_NOVA) return false;
  if (typeof window !== "undefined") {
    const h = window.location.hostname.toLowerCase();
    if (h.includes("gamapatrimonial") || h.includes("domus")) return true;
  }
  if (SITE === "domus") return true;
  if (!site) return false;
  return site.chave === "domus" || (site.marca?.nome ? site.marca.nome.toLowerCase().includes("gama") : false);
}

export function ehGamaPatrimonialPorChave(chave?: string | null): boolean {
  if (HOST_CASA_NOVA) return false;
  if (typeof window !== "undefined") {
    const h = window.location.hostname.toLowerCase();
    if (h.includes("gamapatrimonial") || h.includes("domus")) return true;
  }
  if (SITE === "domus") return true;
  if (!chave) return false;
  return chave === "domus" || chave.toLowerCase().includes("gama");
}

export function ehGuimaraesConstrutora(site?: SitePublico | null): boolean {
  if (HOST_CASA_NOVA) return false;
  // O site do contexto manda mais que o padrão do build: a mesma imagem serve vários sites.
  const chaveDoSite = site?.chave?.toLowerCase();
  if (chaveDoSite) {
    if (chaveDoSite === "casanova" || chaveDoSite === "domus" || chaveDoSite === "gama") return false;
    if (chaveDoSite === "guimaraes" || chaveDoSite.includes("guimar")) return true;
  }
  if (site?.marca?.nome?.toLowerCase().includes("guimar")) return true;
  if (typeof window !== "undefined") {
    const h = window.location.hostname.toLowerCase();
    if (h.includes("guimaraes") || h.includes("srguimaraes")) return true;
    if (h.includes("gamapatrimonial") || h.includes("domus") || h.includes("casanova")) return false;
  }
  if (SITE.includes("guimaraes") || SITE.includes("srguimaraes")) return true;
  if (SITE === "casanova" || SITE === "domus") return false;
  if (!site) return true; // Padrão da plataforma Guimarães Construtora
  return site.chave === "guimaraes" || (site.marca?.nome ? site.marca.nome.toLowerCase().includes("guimar") : false);
}

export function ehGuimaraesConstrutoraPorChave(chave?: string | null): boolean {
  if (HOST_CASA_NOVA) return false;
  if (chave === "casanova" || chave === "domus" || chave === "gama") return false;
  if (!chave) return true;
  return chave === "guimaraes" || chave.toLowerCase().includes("guimar");
}

/** Carrega dados da API com estado de carregamento e erro. */
export function useCarregar<T>(carregar: () => Promise<T>, deps: unknown[]) {
  const [estado, setEstado] = useState<{ dados: T | null; erro: string | null; carregando: boolean }>({
    dados: null,
    erro: null,
    carregando: true,
  });
  const [versao, setVersao] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: o chamador declara explicitamente as dependências desta consulta.
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    carregar()
      .then((dados) => vivo && setEstado({ dados, erro: null, carregando: false }))
      .catch((e) => vivo && setEstado({ dados: null, erro: mensagemErro(e), carregando: false }));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versao]);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { ...estado, recarregar };
}

export const ehGuimaraes = ehGuimaraesConstrutora;
export const ehGuimaraesPorChave = ehGuimaraesConstrutoraPorChave;
