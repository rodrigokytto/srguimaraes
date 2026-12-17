export const ROTULOS_CLEAN_GAMA: Record<string, string> = {
  "Boletos Híbridos & CNAB Febraban": "Boletos & Cobrança Bancária",
  "Conciliação Bancária OFX & Extratos": "Conciliação Bancária",
  "Fluxo de Caixa Diário / Projetado": "Fluxo de Caixa",
  "DRE Contábil & EBITDA (28.4%)": "DRE & Indicadores EBITDA",
  "Consolidação Multi-Empresa": "Consolidação Holding Gama",
  "Notas Fiscais de Serviço e Produto": "Notas Fiscais & Serviços",
  "Centros de Custo & Plano de Contas": "Centros de Custo & Plano",
  "Empresas & Instâncias (53 ativas)": "Empresas & Holding Gama",
};

/**
 * Regras do menu modular, sem React: em que seção, domínio e módulo cada endereço cai, o que cada usuário
 * enxerga e qual tela abrir ao trocar de módulo. Os dados vêm de navigation.config.ts.
 */

import {
  DEFAULT_MODULE,
  ENTRY_ORDER,
  INICIO_SECTIONS,
  MENU_DOMAINS,
  MODULES,
  NAV_SECTIONS,
  type NavSection,
  PREFIXO,
} from "./navigation.config";

/**
 * A Guimarães não trabalha com locação: o domínio "Operação e locação" vira "Operação & Pós-venda" e as telas de
 * garantias/reajustes de aluguel e de cobrança DIMOB de locação ficam fora do menu.
 */
/** Rótulos de telas que, na Guimarães, não podem carregar o número/marca do grupo Guimarães Construtora. */
export const ROTULOS_GUIMARAES: Record<string, string> = {
  "Empresas & Instâncias (53 ativas)": "Empresas da Guimarães (3 ativas)",
};

export const ROTULOS_DOMINIOS_GUIMARAES: Record<string, string> = {
  "Operação e locação": "Operação & Pós-venda",
};

export const DOMINIO_OUTROS = "Outros";

export type DominioMontado = { label: string; secoes: NavSection[] };
export type ModuloMontado = {
  label: string;
  icon: (typeof MODULES)[number]["icon"];
  inicial: string;
  dominios: DominioMontado[];
};
export type MenuMontado = { inicio: NavSection[]; modulos: ModuloMontado[]; outros: NavSection[] };

/** Quem pode ver o quê. Sem ambiente (protótipo estático ou carregando) tudo aparece, como no menu antigo. */
export type Acesso = { permissoes: string[]; modulos: string[] } | null;

export const caminhoCompleto = (s: NavSection) => `${PREFIXO}${s.path ?? ""}`;

export function podeVer(acesso: Acesso, s: NavSection): boolean {
  if (!acesso) return true;
  // Key User com escopo restrito exclusivamente ao módulo de Imóveis:
  if (acesso.permissoes.includes("keyuser.imoveis.apenas")) {
    return s.label === "Imóveis" || s.path === "/imoveis";
  }
  const tem = acesso.permissoes.includes("*") || acesso.permissoes.includes(s.permissao);
  if (!tem) return false;
  // Módulo desligado nesta instalação (MODULOS_HABILITADOS): a tela some do menu em vez de dar erro.
  const modulo = s.permissao.split(".")[0] ?? "";
  return modulo === "acesso" || acesso.modulos.includes(modulo);
}

function normalizar(caminho: string): string {
  const semBarra = caminho.replace(/\/+$/, "");
  if (semBarra === PREFIXO) return "";
  return semBarra.startsWith(`${PREFIXO}/`) ? semBarra.slice(PREFIXO.length) : semBarra;
}

/** Seção que o endereço acende: a de caminho mais longo que casa (exato ou como prefixo de sub-rota). */
export function secaoDaRota(caminho: string): NavSection | undefined {
  const alvo = normalizar(caminho);
  const alvoSemQuery = alvo.split("?")[0] ?? alvo;
  let melhor: { secao: NavSection; tamanho: number } | undefined;
  for (const secao of NAV_SECTIONS) {
    for (const base of [secao.path ?? "", ...(secao.outrosCaminhos ?? [])]) {
      const baseSemQuery = base.split("?")[0] ?? base;
      const matchExato = alvo === base || (base.includes("?") && (alvo === base || alvo.startsWith(`${base}&`)));
      const matchPath =
        baseSemQuery === ""
          ? alvoSemQuery === ""
          : alvoSemQuery === baseSemQuery || alvoSemQuery.startsWith(`${baseSemQuery}/`);
      if (matchExato) {
        if (!melhor || base.length + 1000 > melhor.tamanho) {
          melhor = { secao, tamanho: base.length + 1000 };
        }
      } else if (alvo.includes("?") && base.includes("?")) {
        const queryAlvo = new URLSearchParams(alvo.split("?")[1]);
        const queryBase = new URLSearchParams(base.split("?")[1]);
        const areaAlvo = queryAlvo.get("area");
        const areaBase = queryBase.get("area");
        if (areaAlvo && areaBase && areaAlvo === areaBase) {
          if (!melhor || base.length + 100 > melhor.tamanho) {
            melhor = { secao, tamanho: base.length + 100 };
          }
        }
      } else if (matchPath && !base.includes("?")) {
        if (!melhor || baseSemQuery.length > melhor.tamanho) {
          melhor = { secao, tamanho: baseSemQuery.length };
        }
      }
    }
  }
  return melhor?.secao;
}

export function dominioDaSecao(label: string): string | undefined {
  return MENU_DOMAINS.find((d) =>
    d.sections.some((s) => s === label || (ROTULOS_CLEAN_GAMA[s] && ROTULOS_CLEAN_GAMA[s] === label)),
  )?.label;
}

export function moduloDoDominio(label: string): string | undefined {
  return MODULES.find((m) => m.domains.includes(label))?.label;
}

export function moduloDaRota(caminho: string): string | undefined {
  const secao = secaoDaRota(caminho);
  const dominio = secao && dominioDaSecao(secao.label);
  return dominio && moduloDoDominio(dominio);
}

/** Filtra por permissão ANTES de agrupar; domínio ou módulo sem itens visíveis não aparece. */
export function montarMenu(acesso: Acesso, siteChave?: string | null): MenuMontado {
  const ehGama =
    siteChave === "domus" ||
    siteChave === "gama" ||
    (typeof window !== "undefined" &&
      (window.location.hostname.toLowerCase().includes("gama") ||
        window.location.hostname.toLowerCase().includes("domus")));

  const ehGuimaraes =
    siteChave === "guimaraes" ||
    (typeof window !== "undefined" &&
      (window.location.hostname.toLowerCase().includes("guimaraes") ||
        window.location.hostname.toLowerCase().includes("srguimaraes")));

  const modulosFonte = ehGama
    ? MODULES.filter((m) => !["Ótica", "Construtora", "Resolve"].includes(m.label))
    : ehGuimaraes
      ? MODULES.filter((m) => !["Ótica", "Resolve"].includes(m.label))
      : MODULES;

  const dominiosExcluidosGama = new Set([
    "Loja Online & E-commerce",
    "Compras & Estoque",
    "Operação & Ordens de Serviço",
    "Catálogo, Preços & Suprimentos",
    "Front & Canais Digitais",
    "Financeiro & Faturamento Resolve",
    "Obras",
    "Mercado e suprimentos",
    "IA de engenharia",
    "Ótica",
  ]);

  const visiveis = NAV_SECTIONS.filter((s) => {
    if (!ehGama && (s.path?.startsWith("/consorcios") || s.path === "/erp?area=consorcios")) return false;
    if (
      ehGuimaraes &&
      (s.permissao.startsWith("otica.") || s.label.toLowerCase().includes("ótica") || s.path?.includes("/otica"))
    ) {
      return false;
    }
    // A Guimarães só compra, vende e constrói: nada de locação, garantias de aluguel ou DIMOB de locação.
    if (ehGuimaraes) {
      const p = (s.path ?? "").toLowerCase();
      const l = s.label.toLowerCase();
      if (p.includes("locacao") || l.includes("garantias e reajustes") || l.includes("dimob")) return false;
    }
    // A Guimarães não opera a linha Resolve (serviços/loja): só a empresa Resolve vê esse módulo e suas telas.
    if (
      ehGuimaraes &&
      (s.permissao.startsWith("resolve.") ||
        s.label.toLowerCase().includes("resolve") ||
        (s.path ?? "").toLowerCase().includes("resolve"))
    ) {
      return false;
    }
    if (ehGama) {
      if (s.permissao.startsWith("otica.") || s.permissao.startsWith("construtora.")) return false;
      const l = s.label.toLowerCase();
      const p = (s.path ?? "").toLowerCase();
      if (
        s.path === "/agentes" ||
        s.label === "Agentes e processos" ||
        p === "/agentes" ||
        l === "agentes e processos"
      ) {
        return false;
      }
      if (l.includes("ótica") || l.includes("otica") || l.includes("construtora") || l.includes("resolve"))
        return false;
      if (p.includes("/otica") || p.includes("/construtora") || p.includes("resolve")) return false;
      if (l === "obras" || l.includes("sinapi") || l.includes("sketchup") || l.includes("comprador inteligente"))
        return false;
      if (s.path === "/estudio-videos" || s.label === "Estúdio de vídeos" || l.includes("estúdio")) return false;
      if (
        l.includes("usina") ||
        l.includes("concreto") ||
        l.includes("almoxarifado") ||
        l.includes("kardex") ||
        l.includes("ficha técnica") ||
        l.includes("fichas técnicas") ||
        l.includes("perdas e inventário") ||
        l.includes("conferência cega") ||
        l.includes("mdf-e") ||
        l.includes("pós-obra") ||
        l.includes("e-commerce") ||
        l.includes("cupons") ||
        l.includes("entregas & deslocamento") ||
        l.includes("catálogo & serviços") ||
        l.includes("gestão de pedidos") ||
        l.includes("bloco k") ||
        l.includes("Guimarães") ||
        l.includes("marido de aluguel") ||
        l.includes("tef") ||
        l.includes("maquininhas") ||
        l.includes("sincronização por eventos") ||
        l.includes("sha-256") ||
        l.includes("robô & automação") ||
        l.includes("simulador tributário") ||
        l.includes("icms-st") ||
        l.includes("md-e sefaz") ||
        l.includes("auditoria & trilha") ||
        l.includes("painel de gestão avançado") ||
        l.includes("desempenho da equipe") ||
        l.includes("telemetria & circuitos") ||
        l.includes("servidor mcp")
      ) {
        return false;
      }
      if (
        p.includes("loja_online") ||
        p.includes("compras_estoque") ||
        p.includes("recuperacao_avec") ||
        p.includes("sped_bloco_k")
      ) {
        return false;
      }
    }
    return podeVer(acesso, s);
  }).map((s) => {
    const rotuloGama = ehGama ? ROTULOS_CLEAN_GAMA[s.label] : undefined;
    if (rotuloGama) {
      return { ...s, label: rotuloGama };
    }
    const rotuloGuimaraes = ehGuimaraes ? ROTULOS_GUIMARAES[s.label] : undefined;
    if (rotuloGuimaraes) {
      return { ...s, label: rotuloGuimaraes };
    }
    return s;
  });
  const porLabel = new Map(visiveis.map((s) => [s.label, s]));
  const mapeadas = new Set([
    ...INICIO_SECTIONS,
    ...MENU_DOMAINS.flatMap((d) => d.sections),
    ...Object.values(ROTULOS_CLEAN_GAMA),
    ...Object.values(ROTULOS_GUIMARAES),
  ]);
  const modulos: ModuloMontado[] = [];
  for (const m of modulosFonte) {
    const dominios: DominioMontado[] = [];
    const dominiosLista =
      ehGama && m.label === "ERP"
        ? [
            "Visão Geral & Hoje",
            "Consórcios & Soluções Financeiras",
            "Gestão Financeira & Caixa",
            "Controladoria, DRE & BI",
            "Fiscal & Tributário MT",
            "Clientes & WhatsApp",
            "Administração da Plataforma",
          ]
        : m.domains;

    for (const nome of dominiosLista) {
      if (
        ehGama &&
        (dominiosExcluidosGama.has(nome) ||
          nome.toLowerCase().includes("resolve") ||
          nome.toLowerCase().includes("estúdio"))
      )
        continue;
      // A Guimarães não vende por e-commerce nem opera o Resolve: esses domínios do ERP não entram no menu dela.
      if (ehGuimaraes && (nome === "Loja Online & E-commerce" || nome.toLowerCase().includes("resolve"))) continue;
      const d = MENU_DOMAINS.find((x) => x.label === nome);
      const secoes = (d?.sections ?? []).flatMap((l) => {
        const clean = ehGama ? (ROTULOS_CLEAN_GAMA[l] ?? l) : ehGuimaraes ? (ROTULOS_GUIMARAES[l] ?? l) : l;
        return porLabel.get(clean) ?? porLabel.get(l) ?? [];
      });
      const rotuloDominio = (ehGuimaraes && ROTULOS_DOMINIOS_GUIMARAES[nome]) || nome;
      if (secoes.length) dominios.push({ label: rotuloDominio, secoes });
    }
    if (dominios.length) modulos.push({ label: m.label, icon: m.icon, inicial: m.inicial, dominios });
  }
  return {
    inicio: INICIO_SECTIONS.flatMap((l) => porLabel.get(l) ?? []),
    modulos,
    // Rede de segurança: tela visível que não está em nenhum domínio. Precisa ficar vazia.
    outros: visiveis.filter((s) => !mapeadas.has(s.label)),
  };
}

/**
 * Módulo ativo: o da URL; se a URL não pertence a um módulo (o Hoje, por exemplo), o último escolhido; depois o
 * módulo inicial; e, se o usuário não enxerga nenhum desses, o primeiro visível na ordem de entrada.
 */
export function moduloAtivo(menu: MenuMontado, caminho: string, guardado: string | null): ModuloMontado | undefined {
  const visivel = (l: string | null | undefined) => (l ? menu.modulos.find((m) => m.label === l) : undefined);
  return (
    visivel(moduloDaRota(caminho)) ??
    visivel(guardado) ??
    visivel(DEFAULT_MODULE) ??
    ENTRY_ORDER.map(visivel).find(Boolean) ??
    menu.modulos[0]
  );
}

/** Tela que abre ao escolher o módulo: a inicial aprovada ou, sem permissão para ela, a primeira visível. */
export function telaInicial(modulo: ModuloMontado): string {
  const secoes = modulo.dominios.flatMap((d) => d.secoes);
  const alvo = secoes.find((s) => s.label === modulo.inicial) ?? secoes[0];
  return alvo ? caminhoCompleto(alvo) : PREFIXO;
}

/** Destino de quem abre /plataforma sem poder usar o Hoje. */
export function entradaSemHoje(menu: MenuMontado, guardado: string | null): string | undefined {
  if (menu.inicio.some((s) => s.label === "Hoje")) return undefined;
  const m = moduloAtivo(menu, PREFIXO, guardado);
  return m ? telaInicial(m) : undefined;
}

/** Lista curta de labels, sem repetição, mais recente primeiro. */
export function registrarRecente(lista: string[], label: string, limite = 5): string[] {
  // Mesma referência quando nada muda: evita re-render/efeito em loop no menu (travava a navegação).
  if (lista[0] === label) return lista;
  return [label, ...lista.filter((l) => l !== label)].slice(0, limite);
}

const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Nome da tela tem precedência sobre domínio/módulo; a lista recebida já está filtrada por acesso. */
export function buscarTelas(menu: MenuMontado, termo: string, limite = 12): NavSection[] {
  const todas = [...menu.inicio, ...menu.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes)), ...menu.outros];
  const t = semAcento(termo.trim());
  if (!t) return todas.slice(0, limite);
  const prioridade = (s: NavSection) => {
    const nome = semAcento(s.label);
    return nome === t ? 0 : nome.startsWith(t) ? 1 : nome.includes(t) ? 2 : 3;
  };
  return todas
    .filter((s) => {
      const dominio = dominioDaSecao(s.label) ?? "";
      return semAcento(`${s.label} ${dominio} ${moduloDoDominio(dominio) ?? ""}`).includes(t);
    })
    .sort((a, b) => prioridade(a) - prioridade(b))
    .slice(0, limite);
}
