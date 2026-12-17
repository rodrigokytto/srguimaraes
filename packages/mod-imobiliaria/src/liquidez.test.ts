import { type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { calcularLiquidez, MINIMO_EVENTOS_MODELO, TEXTO_PRELIMINAR } from "./liquidez.ts";
import { RepositorioMemoria } from "./repositorio.ts";
import type { Imovel } from "./tipos.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const DIA = 86_400_000;

/** Gerador pseudoaleatório determinístico (mulberry32). */
function gerador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const modelo = imoveisDemonstracao(agora).find((i) => i.tipo === "casa" && i.status === "publicado")!;
const id = (prefixo: string, n: number) => `00000000-0000-4000-${prefixo}-${String(n).padStart(12, "0")}`;

/** 24 casas publicadas com preço por m² seguindo uma fórmula (amostra suficiente para o modelo hedônico). */
function acervo(): Imovel[] {
  return Array.from({ length: 24 }, (_, n) => {
    const area = 80 + ((n * 41) % 160);
    const quartos = 1 + (n % 4);
    const vagas = n % 3;
    const ruido = [0.97, 1.02, 1.0, 0.99, 1.03][n % 5]!;
    return {
      ...modelo,
      id: id("b000", n),
      codigo: `CA80${String(n).padStart(2, "0")}`,
      slug: `casa-liquidez-${n}`,
      bairro: n % 2 ? "Jardim A" : "Jardim B",
      areaConstruida: area,
      quartos,
      suites: 0,
      vagas,
      precoVenda: Math.round(4000 * 1.04 ** quartos * 1.07 ** vagas * ruido * area),
      publicadoEm: new Date(agora.getTime() - (20 + n * 5) * DIA),
      status: "publicado" as const,
    };
  });
}

describe("score de liquidez", () => {
  it("com poucos negócios fechados usa a estimativa preliminar e diz isso", () => {
    const r = calcularLiquidez({ imoveis: acervo(), leads: [], agora });
    expect(r.itens).toHaveLength(24);
    expect(r.metodos.venda.metodo).toBe("estimativa_preliminar");
    expect(r.metodos.venda.observacao).toBe(TEXTO_PRELIMINAR);
    const item = r.itens[0]!;
    expect(item.metodo).toBe("estimativa_preliminar");
    expect(item.probabilidade.d30).toBeLessThan(item.probabilidade.d60);
    expect(item.probabilidade.d60).toBeLessThan(item.probabilidade.d90);
    expect(item.fatores.map((f) => f.fator)).toEqual(
      expect.arrayContaining(["preco", "dias_no_mercado", "fotos", "visualizacoes", "pedidos", "visitas"]),
    );
    expect(item.fatores.find((f) => f.fator === "preco")!.texto).toMatch(/modelo hedônico/);
  });

  it("preço acima da faixa reduz a probabilidade; o score muda quando o preço muda", () => {
    const base = acervo();
    const antes = calcularLiquidez({ imoveis: base, leads: [], agora }).itens.find((i) => i.codigo === "CA8005")!;
    const caro = base.map((i) => (i.codigo === "CA8005" ? { ...i, precoVenda: i.precoVenda! * 1.5 } : i));
    const depois = calcularLiquidez({ imoveis: caro, leads: [], agora }).itens.find((i) => i.codigo === "CA8005")!;
    expect(depois.probabilidade.d90).toBeLessThan(antes.probabilidade.d90);
    expect(depois.score).toBeLessThan(antes.score);
    const fator = depois.fatores.find((f) => f.fator === "preco")!;
    expect(fator.efeito).toBe("reduz");
    expect(fator.texto).toMatch(/acima da faixa de 80%/);
  });

  it("procura do radar entra quando há buscas no contexto", () => {
    const imoveis = acervo();
    const buscas = [1, 2, 3].map((n) => ({
      id: `b${n}`,
      tenantId: DEMO_TENANT,
      empresaId: modelo.empresaId,
      texto: null,
      filtros: { tipos: ["casa" as const], bairros: ["Jardim A"] },
      total: 12,
      criadoEm: agora,
    }));
    const sem = calcularLiquidez({ imoveis, leads: [], agora }).itens.find((i) => i.codigo === "CA8001")!;
    const com = calcularLiquidez({ imoveis, leads: [], agora, buscas }).itens.find((i) => i.codigo === "CA8001")!;
    expect(sem.fatores.some((f) => f.fator === "procura")).toBe(false);
    expect(com.fatores.find((f) => f.fator === "procura")!.efeito).toBe("aumenta");
    expect(com.probabilidade.d30).toBeGreaterThan(sem.probabilidade.d30);
  });

  it("com 200 ou mais negócios fechados ajusta a regressão logística e valida com Brier", () => {
    const r = gerador(17);
    const vendidos: Imovel[] = Array.from({ length: 420 }, (_, n) => {
      const fotos = 2 + Math.floor(r() * 18);
      // Mais fotos, venda mais rápida: hazard mensal de 10% a 45%.
      const hazard = 0.1 + (fotos / 20) * 0.35;
      let meses = 0;
      while (r() > hazard && meses < 24) meses++;
      const publicadoEm = new Date(agora.getTime() - (400 + n) * DIA);
      return {
        ...modelo,
        id: id("c000", n),
        codigo: `CA6${String(n).padStart(3, "0")}`,
        fotos: Array.from({ length: fotos }, (_, k) => ({ url: `https://exemplo.test/f${k}.jpg`, ordem: k })),
        status: "vendido" as const,
        publicadoEm,
        atualizadoEm: new Date(publicadoEm.getTime() + (meses * 30 + 15) * DIA),
      };
    });
    const res = calcularLiquidez({ imoveis: [...acervo(), ...vendidos], leads: [], agora });
    expect(res.metodos.venda.eventos).toBeGreaterThanOrEqual(MINIMO_EVENTOS_MODELO);
    expect(res.metodos.venda.metodo).toBe("modelo");
    const v = res.metodos.venda.validacao!;
    expect(v.linhas).toBeGreaterThan(0);
    expect(v.brier).toBeLessThan(v.brierReferencia);
    expect(res.itens.every((i) => i.metodo === "modelo" && i.observacao === null)).toBe(true);
    const fotos = res.itens[0]!.fatores.find((f) => f.fator === "fotos")!;
    expect(fotos).toBeDefined();
  });
});

function montar() {
  const outraEmpresa = {
    ...siteGuimaraes(),
    chave: "outra",
    hosts: ["outra.exemplo.test"],
    empresaId: "00000000-0000-4000-8000-0000000000e2",
  };
  const repo = new RepositorioMemoria({ sites: [siteGuimaraes(), outraEmpresa], imoveis: acervo() });
  let n = 0;
  const imob = criarModuloImobiliaria({
    repositorio: repo,
    agora: () => agora,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
  });
  const ctx = (tenantId: string | null, permissoes: string[] = []): ContextoPlataforma => ({
    tenantId,
    usuarioId: null,
    permissoes: new Set(permissoes),
    db: null,
    eventos: null as never,
    servicos: new RegistroServicos(),
  });
  const c = criarChamador(imob.router);
  return {
    visitante: c(ctx(null)),
    semPermissao: c(ctx(DEMO_TENANT, [])),
    leitor: c(ctx(DEMO_TENANT, ["imobiliaria.ler"])),
    outroCliente: c(ctx("00000000-0000-4000-8000-000000000099", ["*"])),
  };
}

describe("procedimentos de liquidez", () => {
  it("leitor do acervo vê o imóvel e a lista dos menos líquidos", async () => {
    const { leitor } = montar();
    const alvo = acervo()[3]!;
    const r = await leitor.admin.imoveis.liquidez({ site: "guimaraes", id: alvo.id });
    expect(r.item.codigo).toBe(alvo.codigo);
    expect(r.metodo.metodo).toBe("estimativa_preliminar");
    const lista = await leitor.admin.imoveis.menosLiquidos({ site: "guimaraes", limite: 5 });
    expect(lista.itens).toHaveLength(5);
    expect(lista.itens[0]!.score).toBeLessThanOrEqual(lista.itens[4]!.score);
  });

  it("recusa sem sessão, sem permissão e de outro cliente", async () => {
    const { visitante, semPermissao, outroCliente } = montar();
    const alvo = acervo()[0]!;
    await expect(visitante.admin.imoveis.liquidez({ site: "guimaraes", id: alvo.id })).rejects.toThrow(/sessão|Tenant/);
    await expect(semPermissao.admin.imoveis.menosLiquidos({ site: "guimaraes" })).rejects.toThrow(/Permissão/);
    await expect(outroCliente.admin.imoveis.menosLiquidos({ site: "guimaraes" })).rejects.toThrow(/outro cliente/);
  });

  it("isola por empresa: o imóvel de uma empresa não aparece pela outra", async () => {
    const { leitor } = montar();
    const alvo = acervo()[0]!;
    await expect(leitor.admin.imoveis.liquidez({ site: "outra", id: alvo.id })).rejects.toThrow(/não encontrado/);
    expect((await leitor.admin.imoveis.menosLiquidos({ site: "outra" })).itens).toHaveLength(0);
  });
});
