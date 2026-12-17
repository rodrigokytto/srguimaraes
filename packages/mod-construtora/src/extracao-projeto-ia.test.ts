import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ExtracaoProjetoSemIaError,
  extrairProjetoComIa,
  lerDxf,
  lerIfc,
  normalizarUnidadeIa,
} from "./extracao-projeto-ia.ts";

const IFC = `ISO-10303-21;
#1= IFCPROJECT('0abc$',#2,'Torre',$,$,$,$,$,$);
#2= IFCUNITASSIGNMENT((#3));
#3= IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.);
#10= IFCWALL('W1',$,$,$,$,$,$,$,$);
#11= IFCWALL('W2',$,$,$,$,$,$,$,$);
#20= IFCQUANTITYAREA('NetSideArea','Area lateral',145.5,$);
#21= IFCQUANTITYVOLUME('NetVolume','Volume',38.25,$);
#22= IFCQUANTITYLENGTH('Length','Comprimento',120,$);
#23= IFCDOOR('D1',$,$,$,$,$,$,$,$);
END-ISO-10303-21;`;

const DXF = `0
SECTION
2
HEADER
9
$INSUNITS
70
6
0
ENDSEC
0
SECTION
2
ENTITIES
0
LINE
8
PAREDES
10
0
20
0
11
3
21
4
0
LWPOLYLINE
8
PAREDES
10
0
20
0
10
2
20
0
10
2
20
1.5
0
INSERT
8
ESQUADRIAS
2
PORTA_80
0
ENDSEC
0
EOF`;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("extração do projeto pela IA", () => {
  it("lê quantitativos do IFC e contagens de elementos", () => {
    const r = lerIfc(IFC);
    const area = r.linhas.find((l) => l.descricao === "NetSideArea");
    expect(area).toMatchObject({ unidade: "m²", quantidade: 145.5 });
    expect(r.linhas.find((l) => l.unidade === "m³")?.quantidade).toBe(38.25);
    expect(r.linhas.some((l) => l.descricao === "Elementos WALL" && l.quantidade === 2)).toBe(true);
  });

  it("lê metragem por camada e blocos do DXF respeitando a unidade (metros)", () => {
    const r = lerDxf(DXF);
    const paredes = r.linhas.find((l) => l.descricao.includes("PAREDES"));
    expect(paredes?.unidade).toBe("m");
    expect(paredes?.quantidade).toBeCloseTo(5 + 6, 2);
    expect(r.linhas.find((l) => l.descricao === "Bloco PORTA_80")?.quantidade).toBe(1);
  });

  it("normaliza unidades da IA", () => {
    expect(normalizarUnidadeIa("M2")).toBe("m²");
    expect(normalizarUnidadeIa("m³")).toBe("m³");
    expect(normalizarUnidadeIa("pç")).toBe("un");
    expect(normalizarUnidadeIa("sc")).toBe("saco");
  });

  it("compõe a lista pela IA (Gemini simulado) com JSON estruturado", async () => {
    const resposta = {
      tipoImovel: "Casa térrea",
      areaConstruidaM2: 120,
      numeroPavimentos: 1,
      padrao: "medio_padrao",
      resumoProjeto: "Residência térrea de 120 m² com 3 quartos.",
      itens: [
        { descricao: "Concreto usinado fck 25 MPa", unidade: "m³", quantidade: 34 },
        { descricao: "Aço CA-50 10 mm (barra 12 m)", unidade: "un", quantidade: 60 },
        { descricao: "Concreto usinado fck 25 MPa", unidade: "m³", quantidade: 2 },
        ...Array.from({ length: 58 }, (_, k) => ({
          descricao: `Material complementar ${k}`,
          unidade: "un",
          quantidade: 10,
        })),
      ],
      observacoes: ["Quantidades de elétrica estimadas por m²"],
    };
    const chamada = vi.fn(
      async () =>
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(resposta) }] } }] }), {
          status: 200,
        }),
    );
    vi.stubGlobal("fetch", chamada);
    const r = await extrairProjetoComIa({
      apiKey: "chave-teste",
      nomeProjeto: "Casa Teste",
      arquivos: [
        { nome: "projeto.pdf", tipoMime: "application/pdf", base64: Buffer.from("%PDF-1.4 teste").toString("base64") },
      ],
    });
    expect(chamada).toHaveBeenCalledTimes(1);
    expect(r.areaConstruidaM2).toBe(120);
    expect(r.padrao).toBe("medio_padrao");
    expect(r.itens).toHaveLength(60);
    expect(r.itens.find((i) => i.descricao.startsWith("Concreto"))?.quantidade).toBe(36);
    expect(r.modeloUtilizado).toBe("gemini-2.5-flash");
    expect(r.arquivosLidos).toEqual(["projeto.pdf"]);
  });

  it("não lê DWG e explica o motivo", async () => {
    await expect(
      extrairProjetoComIa({ apiKey: "x", arquivos: [{ nome: "planta.dwg", tipoMime: "" }] }),
    ).rejects.toBeInstanceOf(ExtracaoProjetoSemIaError);
  });

  it("sem chave da IA, não inventa resultado", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("GOOGLE_API_KEY", "");
    await expect(
      extrairProjetoComIa({ apiKey: undefined, arquivos: [{ nome: "a.txt", tipoMime: "text/plain", texto: "oi" }] }),
    ).rejects.toBeInstanceOf(ExtracaoProjetoSemIaError);
  });
});
