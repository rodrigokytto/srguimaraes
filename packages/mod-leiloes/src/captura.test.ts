import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { anuncioCapturado, lerAnuncioColado, removerContatos } from "./captura.ts";
import { ConstrutorasRegiao, resumirConstrutoras } from "./construtoras.ts";
import { RadarMercado } from "./mercado.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
// Texto como sai de um Ctrl+A/Ctrl+C numa página de anúncio (dados fictícios).
const colado = `Início › Imóveis à venda › Casa
Casa à venda no bairro Jardim Europa, Tangará da Serra - MT
Valor de venda: R$ 685.000,00   Condomínio R$ 250,00
3 quartos (1 suíte) · 2 banheiros · 2 vagas · 180 m² construída · 360 m² terreno
Fale com Corretor Fictício (65) 90000-0001 · contato@exemplo.com.br · CRECI 12345-F
Imóveis semelhantes: Casa 2 quartos R$ 320.000`;

describe("captura assistida", () => {
  it("remove contatos e documentos antes de ler", () => {
    const t = removerContatos(colado);
    expect(t).not.toMatch(/99999|@exemplo|12345/);
    expect(t).toMatch(/685\.000,00/);
  });

  it("sugere os campos do anúncio e avisa o que faltou", () => {
    const { campos, avisos } = lerAnuncioColado({
      texto: colado,
      url: "https://www.exemplo.com.br/imovel/casa-jardim-europa/123?utm_source=x#fotos",
      concorrente: "Grupo Moradda",
    });
    expect(campos).toMatchObject({
      url: "https://www.exemplo.com.br/imovel/casa-jardim-europa/123",
      tipo: "casa",
      operacao: "venda",
      preco: 685_000,
      area: 180,
      baseArea: "construida",
      quartos: 3,
      suites: 1,
      banheiros: 2,
      vagas: 2,
      condominioMensal: 250,
      cidade: "Tangará da Serra",
      bairro: "Jardim Europa",
    });
    expect(avisos).toEqual([]);
    expect(JSON.stringify(campos)).not.toMatch(/99999|@exemplo|Fictício/);
    const lote = lerAnuncioColado({
      texto: "Lote à venda 300 m² preço a combinar",
      url: "https://x.com.br/lote-1",
      concorrente: "TGA Imóveis",
    });
    expect(lote.campos).toMatchObject({ tipo: "terreno", area: 300, baseArea: "terreno", quartos: null });
    expect(lote.avisos.join(" ")).toMatch(/preço/);
  });

  it("salva como fonte captura, com o concorrente, e expira em 30 dias", async () => {
    let agora = new Date("2026-10-23T12:00:00Z");
    const radar = new RadarMercado({ repositorio: new RegistrosMemoria(), fontes: [], agora: () => agora });
    const { campos } = lerAnuncioColado({
      texto: colado,
      url: "https://www.exemplo.com.br/imovel/1",
      concorrente: "Grupo Moradda",
    });
    const a = anuncioCapturado(campos, agora);
    expect(a).toMatchObject({ fonte: "captura", concorrente: "Grupo Moradda", preco: 685_000 });
    expect(a.titulo).toMatch(/· Grupo Moradda$/);
    expect((await radar.importar(T, E, "captura", [a], "corretor")).aceitos).toBe(1);
    expect((await radar.ativos(T, E)).anuncios.map((x) => x.fonte)).toEqual(["captura"]);
    agora = new Date("2026-11-23T12:00:01Z");
    expect((await radar.ativos(T, E)).anuncios).toEqual([]);
    expect(() => anuncioCapturado({ ...campos, url: "http://inseguro.com.br/x" }, agora)).toThrow();
  });
});

describe("construtoras da região", () => {
  it("resume financiamento MCMV dos últimos 12 meses e ordena empreendimentos recentes", async () => {
    const f = (ano: number, mes: number, faixa: string, unidades: number, valor: number) => ({
      cidade: "Tangará da Serra",
      ano,
      mes,
      faixa,
      unidades,
      valorFinanciado: valor * unidades,
      valorSubsidio: 0,
    });
    const coleta = {
      financiamentos: [f(2024, 1, "3", 10, 200_000), f(2025, 9, "3", 10, 240_000), f(2026, 6, "4", 5, 330_000)],
      empreendimentos: [
        {
          id: "mcmv:1",
          origem: "mcmv" as const,
          construtora: "Construtora Exemplo LTDA",
          nome: "Residencial Antigo",
          cidade: "Tangará da Serra",
          endereco: null,
          situacao: "Concluído",
          modalidade: "FAR",
          unidades: 100,
          valorPorUnidade: 57_000,
          assinadoEm: "2012-12-21",
          quartos: null,
          area: null,
          url: null,
        },
        {
          id: "mcmv:2",
          origem: "mcmv" as const,
          construtora: "Construtora Exemplo LTDA",
          nome: "Edifício Novo",
          cidade: "Tangará da Serra",
          endereco: null,
          situacao: "Não Concluído",
          modalidade: "FAR",
          unidades: 192,
          valorPorUnidade: 163_000,
          assinadoEm: "2024-10-23",
          quartos: null,
          area: null,
          url: null,
        },
      ],
      referencias: [
        { fonte: "mcmv_sintetico", arquivo: "mcmv_financ_sintetico_20260724_v2.zip", referencia: "2026-07-24" },
      ],
    };
    const r = resumirConstrutoras({ ...coleta, coletadoEm: "2026-10-23T00:00:00Z" }, new Date("2026-10-23T00:00:00Z"));
    expect(r?.janela.ate).toBe("2026-06");
    // Janela jul/2025–jun/2026: entram set/2025 e jun/2026, não jan/2024.
    expect(r?.porCidade[0]).toMatchObject({ unidades12m: 15, financiamentoMedio12m: 270_000 });
    expect(r?.empreendimentos[0]?.nome).toBe("Edifício Novo");
    expect(r?.construtoras[0]).toMatchObject({ unidades: 292, emAndamento: 1 });
    const c = new ConstrutorasRegiao({ repositorio: new RegistrosMemoria() });
    await c.gravar(T, E, coleta);
    expect((await c.consultar(T, E))?.empreendimentos).toHaveLength(2);
    expect(await c.consultar(T, "00000000-0000-4000-8000-000000000099")).toBeNull();
  });
});
