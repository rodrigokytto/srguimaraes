import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buscarTelas,
  caminhoCompleto,
  DOMINIO_OUTROS,
  entradaSemHoje,
  moduloAtivo,
  moduloDaRota,
  montarMenu,
  registrarRecente,
  secaoDaRota,
  telaInicial,
} from "./navegacao";
import { DEFAULT_MODULE, ENTRY_ORDER, INICIO_SECTIONS, MENU_DOMAINS, MODULES, NAV_SECTIONS } from "./navigation.config";

/** Rotas filhas de /plataforma declaradas em App.tsx (a fonte das rotas, que este trabalho não muda). */
function rotasDaPlataforma(): string[] {
  const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  const inicio = app.indexOf('path="/plataforma"');
  const fim = app.indexOf('path="/painel"');
  const trecho = app.slice(inicio + 1, fim);
  return [...trecho.matchAll(/path="([^"]+)"/g)].map((m) => `/plataforma/${m[1]}`);
}

/** Regra do menu antigo (Plataforma.tsx até 28/10/2026), para provar que nenhuma permissão mudou. Rotas novas registram sua permissão esperada. */
const PERMISSAO_ANTIGA: [string, string][] = [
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
  ["/obras", "construtora.ler"],
  ["/sinapi", "construtora.ler"],
  ["/aprovacoes", "construtora.ler"],
  ["/loja-resolve", "portal.gerenciar"],
  ["/resolve", "portal.gerenciar"],
  ["/erp", "portal.gerenciar"],
  ["/portal-clientes", "portal.gerenciar"],
  ["/financeiro", "portal.gerenciar"],
  ["/erp", "portal.gerenciar"],
  ["/atendimento", "canais.ler"],
  ["/documentos", "documentos.ler"],
  ["/corban", "portal.financeiro"],
  ["/boletos", "portal.financeiro"],
  ["/credito", "portal.financeiro"],
  ["/analise-credito", "credito.ler"],
  ["/oportunidades", "leiloes.ler"],
  ["/locacao-regua-dimob", "portal.financeiro"],
  ["/dimob", "portal.financeiro"],
  ["/rateio-comissoes", "portal.financeiro"],
  ["/sketchup-video-obras", "construtora.ler"],
  ["/open-finance-conciliacao", "credito.ler"],
  ["/telemetria", "integracoes.ler"],
  // Consulta CPF passou a ser o dossiê de crédito (25/11/2026): exige a permissão da mesa.
  ["/consulta-cpf", "credito.ler"],
  ["/consorcios", "imobiliaria.ler"],
];
const permissaoAntiga = (para: string) =>
  PERMISSAO_ANTIGA.find(([trecho]) => para.includes(trecho))?.[1] ?? "imobiliaria.ler";

/** Os 32 itens do menu antigo. */
const MENU_ANTIGO = [
  "/plataforma",
  "/plataforma/agentes",
  "/plataforma/captacao",
  "/plataforma/cliente-360",
  "/plataforma/operacao-imobiliaria",
  "/plataforma/demanda",
  "/plataforma/grafo",
  "/plataforma/mercado",
  "/plataforma/privacidade",
  "/plataforma/portal-clientes",
  "/plataforma/atendimento",
  "/plataforma/site",
  "/plataforma/funil",
  "/plataforma/agenda",
  "/plataforma/clientes",
  "/plataforma/pedidos",
  "/plataforma/imoveis",
  "/plataforma/importar",
  "/plataforma/negocios",
  "/plataforma/oportunidades",
  "/plataforma/conhecimento",
  "/plataforma/cerebro",
  "/plataforma/automacoes",
  "/plataforma/usuarios",
  "/plataforma/dados",
  "/plataforma/fiscal",
  "/plataforma/integracoes",
  "/plataforma/documentos",
  "/plataforma/otica",
  "/plataforma/construtora",
  "/plataforma/credito",
  "/plataforma/analise-credito",
  "/plataforma/estudio-videos",
];

const ADMIN = null;
const modulosTodos = [
  "core",
  "pessoas",
  "crm",
  "ia",
  "imobiliaria",
  "dados",
  "fiscal",
  "integracoes",
  "automacao",
  "portal",
  "otica",
  "construtora",
  "canais",
  "documentos",
  "credito",
  "leiloes",
];
const acesso = (...permissoes: string[]) => ({ permissoes, modulos: modulosTodos });

describe("configuração do menu", () => {
  it("cada seção vive em um único domínio e cada domínio em um único módulo", () => {
    const rotulos = NAV_SECTIONS.map((s) => s.label);
    expect(new Set(rotulos).size).toBe(rotulos.length);
    for (const s of NAV_SECTIONS) {
      const lugares = MENU_DOMAINS.filter((d) => d.sections.includes(s.label)).length;
      expect(lugares + (INICIO_SECTIONS.includes(s.label) ? 1 : 0), s.label).toBe(1);
    }
    for (const d of MENU_DOMAINS) {
      expect(MODULES.filter((m) => m.domains.includes(d.label)).length, d.label).toBe(1);
      for (const l of d.sections) expect(rotulos, `${d.label} › ${l}`).toContain(l);
    }
    for (const m of MODULES) {
      for (const d of m.domains) expect(MENU_DOMAINS.map((x) => x.label)).toContain(d);
      const secoes = m.domains.flatMap((d) => MENU_DOMAINS.find((x) => x.label === d)?.sections ?? []);
      expect(secoes, `tela inicial de ${m.label}`).toContain(m.inicial);
    }
    expect(MODULES.map((m) => m.label)).toContain(DEFAULT_MODULE);
    expect([...ENTRY_ORDER].sort()).toEqual(MODULES.map((m) => m.label).sort());
  });

  it("nenhum domínio passa de 8 seções", () => {
    for (const d of MENU_DOMAINS) expect(d.sections.length, d.label).toBeLessThanOrEqual(8);
  });

  it("a permissão de cada tela é a mesma do menu antigo", () => {
    for (const s of NAV_SECTIONS) expect(s.permissao, s.label).toBe(permissaoAntiga(caminhoCompleto(s)));
  });

  it('"Outros" fica vazio para quem vê tudo', () => {
    expect(montarMenu(ADMIN).outros).toEqual([]);
    expect(montarMenu(acesso("*")).outros).toEqual([]);
    expect(DOMINIO_OUTROS).toBe("Outros");
  });
});

describe("rotas", () => {
  it.each(["/plataforma/resolve/parceiro", "/plataforma/portal-parceiro"])(
    "portal do parceiro %s ativa a seção de prestadores sem mudar permissão",
    (rota) => {
      const secao = secaoDaRota(rota);
      expect(secao?.label).toBe("Prestadores & Parceiros MT");
      expect(secao?.permissao).toBe("portal.gerenciar");
      expect(moduloDaRota(rota)).toBe("Resolve");
    },
  );

  it("toda rota da plataforma em App.tsx acende exatamente uma seção mapeada", () => {
    const rotas = rotasDaPlataforma();
    expect(rotas.length).toBeGreaterThanOrEqual(42);
    for (const rota of [...rotas, "/plataforma"]) {
      const secao = secaoDaRota(rota.replace(/:[a-z]+/g, "x1"));
      expect(secao, rota).toBeDefined();
      if (!secao) continue;
      const noInicio = INICIO_SECTIONS.includes(secao.label);
      expect(noInicio || !!moduloDaRota(rota.replace(/:[a-z]+/g, "x1")), rota).toBe(true);
    }
  });

  it("nenhum item do menu antigo se perdeu", () => {
    const menu = montarMenu(ADMIN);
    const novos = [...menu.inicio, ...menu.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes))];
    const caminhos = novos.map(caminhoCompleto);
    for (const antigo of MENU_ANTIGO) expect(caminhos, antigo).toContain(antigo);
    expect(caminhos).toContain("/plataforma/mercado-regiao");
    expect(new Set(caminhos).size).toBe(caminhos.length);
  });

  it("endereço direto ativa o módulo e o domínio certos", () => {
    const casos: [string, string, string, string][] = [
      ["/plataforma/pedidos", "Pedidos", "Atendimento", "Imobiliária"],
      ["/plataforma/imoveis/abc", "Imóveis", "Acervo e publicação", "Imobiliária"],
      ["/plataforma/mercado-regiao", "Mercado da região", "Gestão e mercado", "Imobiliária"],
      ["/plataforma/leiloes", "Radar de oportunidades", "Gestão e mercado", "Imobiliária"],
      ["/plataforma/cliente-360/123", "Cliente 360", "Clientes", "Relacionamento"],
      ["/plataforma/cliente-360/inicial", "Painel do Cliente 360", "Clientes", "Relacionamento"],
      ["/plataforma/cliente-360/qualificacao-regional", "Qualificação regional", "Clientes", "Relacionamento"],
      ["/plataforma/clientes-360/123", "Cliente 360", "Clientes", "Relacionamento"],
      ["/plataforma/clientes", "Contatos do site", "Atendimento", "Imobiliária"],
      ["/plataforma/analise-credito", "Análise de crédito", "Crédito", "Crédito e financeiro"],
      ["/plataforma/credito", "Mesa de crédito", "Crédito", "Crédito e financeiro"],
      ["/plataforma/consorcios", "Gestão da carteira", "Carteira & Gestão", "Consórcios"],
      ["/plataforma/consorcios?tab=simulador", "Simulador multi-marcas", "Simulações & Marcas", "Consórcios"],
      ["/plataforma/construtora/suprimentos", "Suprimentos", "Mercado e suprimentos", "Construtora"],
      ["/plataforma/construtora", "Obras", "Obras", "Construtora"],
      ["/plataforma/otica/", "Ótica", "Ótica", "Ótica"],
      ["/plataforma/loja-resolve", "Loja Resolve (E-commerce Balcão)", "Front & Canais Digitais", "Resolve"],
      ["/plataforma/privacidade", "Privacidade e PLD", "Acesso e conformidade", "Administração e TI"],
    ];
    for (const [rota, secao, dominio, modulo] of casos) {
      const s = secaoDaRota(rota);
      expect(s?.label, rota).toBe(secao);
      expect(MENU_DOMAINS.find((d) => d.sections.includes(secao))?.label, rota).toBe(dominio);
      expect(moduloDaRota(rota), rota).toBe(modulo);
    }
    expect(secaoDaRota("/plataforma")?.label).toBe("Hoje");
    expect(moduloDaRota("/plataforma")).toBeUndefined();
  });
});

describe("permissões e entrada", () => {
  it("filtra antes de agrupar: módulo e domínio sem tela visível somem", () => {
    const menu = montarMenu(acesso("otica.ler", "pessoas.ler", "crm.comercial.ler"));
    expect(menu.modulos.map((m) => m.label)).toEqual(["Relacionamento", "Ótica"]);
    expect(menu.modulos[0]?.dominios.map((d) => d.label)).toEqual(["Clientes", "Comercial e conversas"]);
    expect(menu.inicio).toEqual([]);
  });

  it("módulo desligado na instalação esconde as telas dele", () => {
    const menu = montarMenu({ permissoes: ["*"], modulos: ["imobiliaria", "pessoas"] }, "casanova");
    expect(menu.modulos.map((m) => m.label)).toEqual(["Imobiliária", "Relacionamento", "Administração e TI"]);
  });

  it("na Gama Patrimonial (domus) os módulos Ótica, Construtora e Resolve são removidos", () => {
    const menuGama = montarMenu(ADMIN, "domus");
    const nomesModulos = menuGama.modulos.map((m) => m.label);
    expect(nomesModulos).not.toContain("Ótica");
    expect(nomesModulos).not.toContain("Construtora");
    expect(nomesModulos).not.toContain("Resolve");
    expect(nomesModulos).toContain("Imobiliária");
    expect(nomesModulos).toContain("Consórcios");
    expect(nomesModulos).toContain("Relacionamento");
    expect(nomesModulos).toContain("Crédito e financeiro");
    expect(nomesModulos).toContain("Administração e TI");

    const todasSecoesGama = menuGama.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes));
    const labelsGama = todasSecoesGama.map((s) => s.label);
    const pathsGama = todasSecoesGama.map((s) => s.path);
    expect(labelsGama).not.toContain("Agentes e processos");
    expect(pathsGama).not.toContain("/agentes");
  });

  it("na Guimarães o módulo Resolve e todas as telas Resolve ficam fora do menu", () => {
    const menuGuimaraes = montarMenu(ADMIN, "guimaraes");
    const nomesModulos = menuGuimaraes.modulos.map((m) => m.label);
    expect(nomesModulos).not.toContain("Resolve");
    expect(nomesModulos).not.toContain("Ótica");
    expect(nomesModulos).toContain("Imobiliária");
    expect(nomesModulos).toContain("Construtora");

    const secoes = [
      ...menuGuimaraes.inicio,
      ...menuGuimaraes.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes)),
    ];
    for (const s of secoes) {
      expect(s.label.toLowerCase(), s.label).not.toContain("resolve");
      expect((s.path ?? "").toLowerCase(), s.label).not.toContain("resolve");
      expect(s.permissao.startsWith("resolve."), s.label).toBe(false);
    }
    expect(secoes.some((s) => (s.path ?? "").includes("resolve_servicos"))).toBe(false);
  });

  it("na Guimarães não existe locação: garantias de aluguel e DIMOB saem e o domínio vira Operação & Pós-venda", () => {
    const menuGuimaraes = montarMenu(ADMIN, "guimaraes");
    const secoes = [
      ...menuGuimaraes.inicio,
      ...menuGuimaraes.modulos.flatMap((m) => m.dominios.flatMap((d) => d.secoes)),
    ];
    for (const s of secoes) {
      expect(s.label, s.label).not.toBe("Garantias e reajustes");
      expect((s.path ?? "").toLowerCase(), s.label).not.toContain("locacao");
      expect(s.label.toLowerCase(), s.label).not.toContain("dimob");
    }
    const dominios = menuGuimaraes.modulos.flatMap((m) => m.dominios.map((d) => d.label));
    expect(dominios).toContain("Operação & Pós-venda");
    expect(dominios).not.toContain("Operação e locação");
    // O restante do grupo continua com a operação de locação intacta.
    const dominiosCasaNova = montarMenu(ADMIN, "casanova").modulos.flatMap((m) => m.dominios.map((d) => d.label));
    expect(dominiosCasaNova).toContain("Operação e locação");
  });

  it("a empresa Resolve continua vendo o módulo Resolve", () => {
    const menuResolve = montarMenu(ADMIN, "resolve");
    expect(menuResolve.modulos.map((m) => m.label)).toContain("Resolve");
    const secoesResolve = menuResolve.modulos
      .filter((m) => m.label === "Resolve")
      .flatMap((m) => m.dominios.flatMap((d) => d.secoes));
    expect(secoesResolve.length).toBeGreaterThan(0);
    expect(secoesResolve.map((s) => s.label)).toContain("Ordens de Serviço (OS 360)");
  });

  it("quem não usa o Hoje entra na tela inicial do primeiro módulo visível", () => {
    const atendente = montarMenu(acesso("canais.ler", "canais.atender"));
    expect(entradaSemHoje(atendente, null)).toBe("/plataforma/atendimento");
    const credito = montarMenu(acesso("credito.ler", "documentos.ler"));
    expect(entradaSemHoje(credito, null)).toBe("/plataforma/analise-credito");
    const ia = montarMenu(acesso("ia.ler", "automacao.ler"));
    expect(entradaSemHoje(ia, null)).toBe("/plataforma/cerebro");
    expect(entradaSemHoje(montarMenu(ADMIN), null)).toBeUndefined();
    // Ótica e construtora também veem o Relacionamento, mas entram no próprio módulo.
    const otica = montarMenu(acesso("otica.ler", "pessoas.ler", "crm.comercial.ler"));
    expect(entradaSemHoje(otica, null)).toBe("/plataforma/otica");
    const obra = montarMenu(acesso("construtora.ler", "crm.comercial.ler"));
    expect(entradaSemHoje(obra, null)).toBe("/plataforma/construtora");
  });

  it("módulo ativo vem da URL, depois do guardado, depois do inicial", () => {
    const menu = montarMenu(ADMIN);
    expect(moduloAtivo(menu, "/plataforma/otica", "Construtora")?.label).toBe("Ótica");
    expect(moduloAtivo(menu, "/plataforma", "Construtora")?.label).toBe("Construtora");
    expect(moduloAtivo(menu, "/plataforma", "Inexistente")?.label).toBe("Imobiliária");
    const so = montarMenu(acesso("construtora.ler"));
    expect(moduloAtivo(so, "/plataforma", "Imobiliária")?.label).toBe("Construtora");
  });

  it("tela inicial respeita a permissão", () => {
    const menu = montarMenu(acesso("fiscal.ler"));
    const m = menu.modulos.find((x) => x.label === "Crédito e financeiro");
    expect(m && telaInicial(m)).toBe("/plataforma/fiscal");
    const admin = montarMenu(ADMIN, "casanova").modulos.map((x) => telaInicial(x));
    expect(admin).toEqual([
      "/plataforma/pedidos",
      "/plataforma/cliente-360",
      "/plataforma/credito",
      "/plataforma/construtora",
      "/plataforma/otica",
      "/plataforma/erp?area=resolve_servicos&tab=operacao_dia",
      "/plataforma/erp",
      "/plataforma/integracoes",
    ]);
  });

  it("recentes guardam os últimos sem repetir", () => {
    expect(registrarRecente(["A", "B", "C"], "B")).toEqual(["B", "A", "C"]);
    expect(registrarRecente(["1", "2", "3", "4", "5"], "6")).toEqual(["6", "1", "2", "3", "4"]);
  });
});

describe("busca de telas", () => {
  it("prioriza o nome da tela antes de domínio e módulo", () => {
    expect(buscarTelas(montarMenu(ADMIN), "supriment")[0]?.label).toBe("Suprimentos");
    expect(buscarTelas(montarMenu(ADMIN), "otica")[0]?.label).toBe("Ótica");
  });
  it("busca somente entre telas já autorizadas", () => {
    expect(buscarTelas(montarMenu(acesso("otica.ler")), "crédito")).toEqual([]);
  });
});

describe("registrarRecente (menu sem loop)", () => {
  it("mantém a mesma referência quando o rótulo já é o primeiro", async () => {
    const { registrarRecente } = await import("./navegacao");
    const lista = ["Obras", "RDO"];
    expect(registrarRecente(lista, "Obras")).toBe(lista);
    const nova = registrarRecente(lista, "Suprimentos");
    expect(nova).toEqual(["Suprimentos", "Obras", "RDO"]);
    expect(nova).not.toBe(lista);
  });
});
