import { describe, expect, it } from "vitest";
import { imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { simularFinanciamento } from "./financiamento.ts";
import {
  atendeFiltros,
  buscarImoveis,
  formatarBairro,
  gerarCodigo,
  gerarSlug,
  paraPublico,
  precoReferencia,
  recomendarImoveis,
  similares,
  validarPublicacao,
} from "./regras.ts";
import { gerarFeedVrsync, lerFeedVrsync } from "./vrsync.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const acervo = imoveisDemonstracao(agora);
const porCodigo = (c: string) => acervo.find((i) => i.codigo === c)!;

describe("códigos, slugs e bairros", () => {
  it("segue o padrão de código da imobiliária", () => {
    expect(gerarCodigo("casa", 2615)).toBe("CA2615");
    expect(gerarCodigo("apartamento", 7)).toBe("AP0007");
  });

  it("gera URL amigável sem acento", () => {
    const i = porCodigo("CA2648");
    expect(gerarSlug(i)).toBe("casa-venda-jardim-italia-tangara-da-serra-ca2648");
    expect(gerarSlug({ ...i, finalidades: ["venda", "aluguel"] })).toContain("venda-e-aluguel");
  });

  it("padroniza nomes de bairro vindos em caixa alta", () => {
    expect(formatarBairro("VILA ALTA III")).toBe("Vila Alta III");
    expect(formatarBairro("parque do bosque")).toBe("Parque do Bosque");
    expect(formatarBairro("JARDIM BURITIS ii")).toBe("Jardim Buritis II");
  });
});

describe("busca do site", () => {
  it("não mostra rascunhos e mostra reservados", () => {
    const r = buscarImoveis(acervo, { porPagina: 48 });
    const status = new Set(r.itens.map((i) => i.status));
    expect(status.has("rascunho")).toBe(false);
    expect(status.has("reservado")).toBe(true);
  });

  it("filtra por finalidade, tipo, bairro (sem acento) e quartos", () => {
    const r = buscarImoveis(acervo, {
      finalidade: "venda",
      tipos: ["casa"],
      bairros: ["parque do bosque"],
      quartosMin: 3,
    });
    expect(r.itens.map((i) => i.codigo).sort()).toEqual(["CA2615", "CA2623"]);
  });

  it('faixa de preço usa o valor da finalidade e ignora "sob consulta"', () => {
    const aluguel = buscarImoveis(acervo, { finalidade: "aluguel", precoMax: 2000, porPagina: 48 });
    expect(aluguel.itens.every((i) => (i.precoAluguel ?? 0) <= 2000 && (i.precoAluguel ?? 0) > 0)).toBe(true);
    expect(aluguel.itens.some((i) => i.codigo === "SA2705")).toBe(false); // sala sem valor
    // Barracão está à venda e para alugar: entra pelo aluguel de 4 mil, não pela venda de 850 mil.
    expect(buscarImoveis(acervo, { finalidade: "aluguel", precoMin: 3500 }).itens.map((i) => i.codigo)).toContain(
      "BA2699",
    );
  });

  it("código digitado vai direto ao topo", () => {
    expect(buscarImoveis(acervo, { texto: "ap 2690", finalidade: "venda" }).itens[0]?.codigo).toBe("AP2690");
    expect(buscarImoveis(acervo, { texto: "garden" }).itens[0]?.codigo).toBe("CC2568");
  });

  it("ordena por preço e pagina", () => {
    const r = buscarImoveis(acervo, { finalidade: "venda", ordem: "menor_preco", porPagina: 3 });
    const precos = r.itens.map((i) => precoReferencia(i, "venda")!);
    expect(precos).toEqual([...precos].sort((a, b) => a - b));
    expect(r.paginas).toBe(Math.ceil(r.total / 3));
    expect(
      buscarImoveis(acervo, { finalidade: "venda", ordem: "menor_preco", porPagina: 3, pagina: 2 }).itens[0]?.codigo,
    ).not.toBe(r.itens[0]?.codigo);
  });

  it("facetas de bairro ignoram o próprio filtro de bairro", () => {
    const r = buscarImoveis(acervo, { finalidade: "venda", bairros: ["Vila Alta"] });
    expect(r.total).toBe(1);
    expect(r.facetas.bairros.length).toBeGreaterThan(5);
    expect(r.facetas.bairros[0]).toEqual({ nome: "Parque do Bosque", total: 2 });
  });

  it("nunca devolve endereço, proprietário ou corretor", () => {
    const i = { ...porCodigo("CA2615"), enderecoPrivado: "Rua X, 10", corretorId: "c1" };
    const p = paraPublico(i) as Record<string, unknown>;
    expect(p.enderecoPrivado).toBeUndefined();
    expect(p.corretorId).toBeUndefined();
    expect(p.tenantId).toBeUndefined();
    expect(buscarImoveis([i], {}).itens[0]).not.toHaveProperty("enderecoPrivado");
  });

  it("encomenda casa com imóvel novo pelo mesmo filtro", () => {
    expect(
      atendeFiltros(porCodigo("CA2672"), { finalidade: "venda", precoMax: 400000, aceitaFinanciamento: true }),
    ).toBe(true);
    expect(atendeFiltros(porCodigo("CA2672"), { finalidade: "aluguel" })).toBe(false);
  });

  it("similares: mesma finalidade, preço próximo, sem o próprio imóvel", () => {
    const lista = similares(porCodigo("CA2615"), acervo);
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.some((i) => i.codigo === "CA2615")).toBe(false);
    expect(lista.every((i) => i.finalidades.includes("venda"))).toBe(true);
    expect(lista[0]?.codigo).toBe("CA2623");
  });

  it("recomenda com pontuação e motivos auditáveis, sem dados pessoais", () => {
    const lista = recomendarImoveis(porCodigo("CA2615"), acervo);
    expect(lista.length).toBeGreaterThan(0);
    expect(lista[0]).toMatchObject({
      imovel: expect.any(Object),
      pontuacao: expect.any(Number),
      diferencaPrecoPct: expect.anything(),
    });
    expect(lista[0]!.motivos.length).toBeGreaterThan(0);
    expect(JSON.stringify(lista)).not.toContain("telefone");
    expect(JSON.stringify(lista)).not.toContain("enderecoPrivado");
  });
});

describe("publicação", () => {
  it("exige foto e descrição; avisa o que melhora o anúncio", () => {
    const sem = { ...porCodigo("CA2615"), fotos: [], descricao: "curta" };
    const v = validarPublicacao(sem);
    expect(v.ok).toBe(false);
    expect(v.erros).toHaveLength(2);
    const ok = validarPublicacao(porCodigo("CA2615"));
    expect(ok.ok).toBe(true);
    expect(ok.avisos).toContain("Confira se as fotos mostram os ambientes e características principais.");
  });
});

describe("financiamento", () => {
  it("SAC: parcela cai; Price: parcela fixa", () => {
    const base = { valorImovel: 500000, entrada: 100000, prazoMeses: 360, taxaAnual: 12 };
    const sac = simularFinanciamento({ ...base, sistema: "sac" });
    const price = simularFinanciamento({ ...base, sistema: "price" });
    expect(sac.valorFinanciado).toBe(400000);
    expect(sac.primeiraParcela).toBeGreaterThan(sac.ultimaParcela);
    expect(price.primeiraParcela).toBeCloseTo(price.ultimaParcela, 2);
    // 12% a.a. efetivo = 0,9489% a.m.; SAC 1ª = 400000/360 + 400000 × i
    expect(sac.taxaMensal).toBeCloseTo(0.9489, 3);
    expect(sac.primeiraParcela).toBeCloseTo(1111.11 + 3795.59, 0);
    expect(price.totalJuros).toBeGreaterThan(sac.totalJuros);
    expect(sac.saldoPorAno).toHaveLength(30);
    expect(sac.saldoPorAno.at(-1)!.saldo).toBe(0);
  });

  it("avisa entrada baixa e parcela acima de 30% da renda", () => {
    const r = simularFinanciamento({
      valorImovel: 400000,
      entrada: 20000,
      prazoMeses: 360,
      taxaAnual: 11.5,
      rendaMensal: 8000,
    });
    expect(r.avisos).toHaveLength(2);
    expect(r.rendaMinima).toBeCloseTo(r.primeiraParcela / 0.3, 1);
    expect(() => simularFinanciamento({ valorImovel: 100, entrada: 100, prazoMeses: 120, taxaAnual: 10 })).toThrow();
  });
});

describe("feed VRSync para os portais", () => {
  const site = siteGuimaraes("https://guimaraesimoveistga.com.br");

  it("publica só imóveis visíveis e com foto, sem endereço", () => {
    const comEndereco = acervo.map((i) => ({ ...i, enderecoPrivado: "Rua Secreta, 99" }));
    const xml = gerarFeedVrsync(site, comEndereco, agora);
    expect(xml).toContain("<ListingID>CA2615</ListingID>");
    expect(xml).not.toContain("SO2710"); // rascunho
    expect(xml).not.toContain("Rua Secreta");
    expect(xml).toContain('displayAddress="Neighborhood"');
    expect(xml).toContain("<TransactionType>Sale/Rent</TransactionType>");
    expect(xml).toContain(
      "https://guimaraesimoveistga.com.br/imovel/casa-venda-parque-do-bosque-tangara-da-serra-ca2615",
    );
  });

  it("lê de volta o próprio feed (migração do sistema atual)", () => {
    const xml = gerarFeedVrsync(site, acervo, agora);
    const { imoveis, erros } = lerFeedVrsync(xml);
    expect(erros).toEqual([]);
    const casa = imoveis.find((i) => i.codigoOrigem === "CA2615")!;
    expect(casa.dados).toMatchObject({
      tipo: "casa",
      finalidades: ["venda"],
      precoVenda: 700000,
      quartos: 3,
      suites: 1,
      bairro: "Parque do Bosque",
    });
    expect(casa.dados.fotos).toHaveLength(4);
    const barracao = imoveis.find((i) => i.codigoOrigem === "BA2699")!;
    expect(barracao.dados.finalidades).toEqual(["venda", "aluguel"]);
    expect(barracao.dados.precoAluguel).toBe(4000);
    expect(casa.dados.descricao).toContain("Parque do Bosque");
  });
});
